import CoreGraphics

nonisolated struct ConnectionID: Hashable, Sendable {
    var rawValue: Int
}

/// What the strip should be doing, as far as the extension has told us.
nonisolated enum Presentation: Equatable, Sendable {
    /// No video is floating.
    case idle
    /// A video is floating. `size` is what the page reports for the window; `line` may be empty.
    case floating(size: CGSize?, line: String)
}

/// Everything the app knows from the socket: which extensions are connected, which one has a
/// floating video, and its current line. A value type with no clock of its own, so every rule
/// of the protocol can be tested by feeding it frames and instants.
nonisolated struct Hub: Sendable {
    typealias Instant = ContinuousClock.Instant

    private struct Peer {
        var lastFrame: Instant
        /// Set while this peer's video is floating.
        var floating: Floating?
    }

    private struct Floating {
        var since: Instant
        var size: CGSize?
        var line = ""
    }

    private var peers: [ConnectionID: Peer] = [:]

    var isExtensionConnected: Bool { !peers.isEmpty }

    /// The latest `pip` active true wins if two connections compete.
    var presentation: Presentation {
        let winner = peers.values.compactMap(\.floating).max { $0.since < $1.since }
        guard let winner else { return .idle }
        return .floating(size: winner.size, line: winner.line)
    }

    mutating func connected(_ id: ConnectionID, at now: Instant) {
        peers[id] = Peer(lastFrame: now)
    }

    mutating func disconnected(_ id: ConnectionID) {
        peers[id] = nil
    }

    /// Applies one frame and returns the reply to send, if any.
    mutating func received(_ frame: IncomingFrame, from id: ConnectionID, at now: Instant) -> OutgoingFrame? {
        guard var peer = peers[id] else { return nil }
        defer { peers[id] = peer }
        peer.lastFrame = now

        switch frame {
        case .hello:
            return .welcome
        case .ping:
            return .pong
        case .pip(active: true, let size):
            // Sent again on every resize: keep the line, and take over from any other peer.
            peer.floating = Floating(since: now, size: size, line: peer.floating?.line ?? "")
            return nil
        case .pip(active: false, _):
            peer.floating = nil
            return nil
        case .line(let text, _):
            // Lines only count between `pip` active true and false.
            peer.floating?.line = text
            return nil
        }
    }

    /// Any frame counts as a sign of life, including ones we don't understand.
    mutating func heard(from id: ConnectionID, at now: Instant) {
        peers[id]?.lastFrame = now
    }

    /// When the quietest peer runs out of time, or `nil` with nobody connected.
    var nextDeadline: Instant? {
        peers.values.map { $0.lastFrame + ProtocolV1.silenceLimit }.min()
    }

    /// Drops every peer that has been silent for the limit and returns them, so the caller
    /// can close their sockets.
    mutating func expire(at now: Instant) -> [ConnectionID] {
        let stale = peers.filter { now - $0.value.lastFrame >= ProtocolV1.silenceLimit }.map(\.key)
        for id in stale { peers[id] = nil }
        return stale
    }
}
