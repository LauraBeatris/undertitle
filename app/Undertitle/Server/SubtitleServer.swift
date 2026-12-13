import Foundation
import Network
import os

/// The local WebSocket the browser extension connects to. Loopback only, and only for
/// callers whose `Origin` is our extension (see `OriginPolicy`).
///
/// Everything runs on the main queue: a subtitle line every couple of seconds is no load.
final class SubtitleServer {
    enum Event {
        case opened(ConnectionID)
        case text(ConnectionID, String)
        case closed(ConnectionID)
    }

    var onEvent: ((Event) -> Void)?
    private(set) var isListening = false

    private var listener: NWListener?
    private var connections: [ConnectionID: NWConnection] = [:]
    private var nextID = 0
    private var retry: Task<Void, Never>?
    private let log = Logger(subsystem: Log.subsystem, category: "server")

    func start() {
        guard listener == nil else { return }
        do {
            let listener = try NWListener(using: Self.parameters())
            listener.stateUpdateHandler = { [weak self] state in
                MainActor.assumeIsolated { self?.listenerChanged(to: state) }
            }
            listener.newConnectionHandler = { [weak self] connection in
                MainActor.assumeIsolated { self?.accept(connection) }
            }
            listener.start(queue: .main)
            self.listener = listener
        } catch {
            log.error("Couldn't create the listener: \(error.localizedDescription, privacy: .public)")
            retryLater()
        }
    }

    func send(_ frame: OutgoingFrame, to id: ConnectionID) {
        guard let connection = connections[id] else { return }
        let metadata = NWProtocolWebSocket.Metadata(opcode: .text)
        let context = NWConnection.ContentContext(identifier: "frame", metadata: [metadata])
        connection.send(content: Data(frame.json.utf8), contentContext: context, completion: .idempotent)
    }

    func close(_ id: ConnectionID) {
        connections[id]?.cancel()
    }

    // MARK: - Listener

    private static func parameters() -> NWParameters {
        let webSocket = NWProtocolWebSocket.Options()
        webSocket.autoReplyPing = true
        webSocket.maximumMessageSize = 64 * 1024
        // The Origin check happens in the handshake, so a web page never gets an open socket.
        webSocket.setClientRequestHandler(.main) { _, headers in
            let origin = headers.first { $0.name.caseInsensitiveCompare("Origin") == .orderedSame }?.value
            return .init(status: OriginPolicy.allows(origin) ? .accept : .reject, subprotocol: nil)
        }

        let parameters = NWParameters.tcp
        parameters.defaultProtocolStack.applicationProtocols.insert(webSocket, at: 0)
        // Binding to 127.0.0.1 keeps the port off the network entirely.
        parameters.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: NWEndpoint.Port(rawValue: ProtocolV1.port)!)
        parameters.acceptLocalOnly = true
        parameters.allowLocalEndpointReuse = true
        return parameters
    }

    private func listenerChanged(to state: NWListener.State) {
        switch state {
        case .ready:
            isListening = true
            log.notice("Listening on 127.0.0.1:\(ProtocolV1.port, privacy: .public)")
        case .failed(let error), .waiting(let error):
            // Most likely another copy of the app holds the port.
            log.error("Listener stopped: \(error.localizedDescription, privacy: .public)")
            isListening = false
            listener?.cancel()
            listener = nil
            retryLater()
        default:
            break
        }
    }

    private func retryLater() {
        retry?.cancel()
        retry = Task { [weak self] in
            try? await Task.sleep(for: .seconds(5))
            guard !Task.isCancelled else { return }
            self?.start()
        }
    }

    // MARK: - Connections

    private func accept(_ connection: NWConnection) {
        nextID += 1
        let id = ConnectionID(rawValue: nextID)
        connections[id] = connection
        connection.stateUpdateHandler = { [weak self] state in
            MainActor.assumeIsolated { self?.connectionChanged(id, to: state) }
        }
        connection.start(queue: .main)
    }

    private func connectionChanged(_ id: ConnectionID, to state: NWConnection.State) {
        switch state {
        case .ready:
            // Ready means the WebSocket handshake passed the Origin check.
            log.notice("Extension connected (#\(id.rawValue, privacy: .public))")
            onEvent?(.opened(id))
            receive(on: id)
        case .failed, .cancelled:
            guard connections.removeValue(forKey: id) != nil else { return }
            log.notice("Connection #\(id.rawValue, privacy: .public) closed")
            onEvent?(.closed(id))
        default:
            break
        }
    }

    private func receive(on id: ConnectionID) {
        connections[id]?.receiveMessage { [weak self] data, context, _, error in
            let metadata = context?.protocolMetadata(definition: NWProtocolWebSocket.definition) as? NWProtocolWebSocket.Metadata
            let opcode = metadata?.opcode
            let failed = error != nil
            MainActor.assumeIsolated {
                guard let self, let connection = self.connections[id] else { return }
                if failed || opcode == .close {
                    connection.cancel()
                    return
                }
                if opcode == .text, let data, let text = String(data: data, encoding: .utf8) {
                    self.onEvent?(.text(id, text))
                }
                self.receive(on: id)
            }
        }
    }
}
