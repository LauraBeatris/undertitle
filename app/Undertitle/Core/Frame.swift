import CoreGraphics
import Foundation

/// The contract with the browser extension: protocol v1, one JSON object per WebSocket text frame.
nonisolated enum ProtocolV1 {
    static let version = 1
    /// MARKETING_VERSION, as the bundle carries it. The tests have no host app, so there it
    /// is the test runner's.
    static let appVersion = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0"
    static let port: UInt16 = 38917
    /// The extension pings every 20 s, so 45 s of silence means it is gone.
    static let silenceLimit: Duration = .seconds(45)
    /// A window side in points that could be real. A program on this Mac can still claim
    /// to be the extension, so a size outside this is treated as not sent: the video still
    /// counts as floating, and nothing downstream ever sees an absurd number.
    static let plausibleSide = 1.0...20_000.0
}

/// A frame the extension sent.
nonisolated enum IncomingFrame: Equatable, Sendable {
    case hello(protocolVersion: Int?, extensionVersion: String?)
    /// `size` is the picture-in-picture window in points; `nil` when the video has stopped floating.
    case pip(active: Bool, size: CGSize?)
    /// `text` is empty when the line clears; `"\n"` separates rows.
    case line(text: String, time: Double?)
    case ping

    /// Decodes one text frame. Returns `nil` for anything that isn't a known, well-formed frame:
    /// both sides ignore unknown types and unknown fields.
    static func decode(_ json: String) -> IncomingFrame? {
        guard let raw = try? JSONDecoder().decode(Raw.self, from: Data(json.utf8)) else { return nil }
        switch raw.type {
        case "hello":
            return .hello(protocolVersion: raw.protocol, extensionVersion: raw.extension)
        case "pip":
            guard let active = raw.active else { return nil }
            guard active else { return .pip(active: false, size: nil) }
            var size: CGSize?
            if let width = raw.width, let height = raw.height,
               ProtocolV1.plausibleSide.contains(width), ProtocolV1.plausibleSide.contains(height) {
                size = CGSize(width: width, height: height)
            }
            return .pip(active: true, size: size)
        case "line":
            guard let text = raw.text else { return nil }
            return .line(text: text, time: raw.t)
        case "ping":
            return .ping
        default:
            return nil
        }
    }

    private struct Raw: Decodable {
        var type: String
        var `protocol`: Int?
        var `extension`: String?
        var active: Bool?
        var width: Double?
        var height: Double?
        var text: String?
        var t: Double?
    }
}

/// A frame the app sends back.
nonisolated enum OutgoingFrame: Equatable, Sendable {
    case welcome
    case pong

    var json: String {
        switch self {
        case .welcome:
            #"{"type":"welcome","protocol":\#(ProtocolV1.version),"app":"\#(ProtocolV1.appVersion)"}"#
        case .pong:
            #"{"type":"pong"}"#
        }
    }
}

/// Who may open the socket. A browser sets `Origin` itself, so this keeps out every web
/// page and every extension but ours: any other one could put its own text on the strip.
nonisolated enum OriginPolicy {
    /// The extension as the Chrome Web Store publishes it. Every Chromium browser installs
    /// it under this id.
    static let storeExtension = "chrome-extension://hbjhlndglkflmnnjmkkcdjlfchlnpccb"

    /// An unpacked build of the extension gets an id of its own, so a debug build of the
    /// app lets any extension in. A release never does.
    #if DEBUG
    static let allowsUnpacked = true
    #else
    static let allowsUnpacked = false
    #endif

    static func allows(_ origin: String?, unpacked: Bool = allowsUnpacked) -> Bool {
        guard let origin = origin?.lowercased() else { return false }
        return origin == storeExtension || (unpacked && origin.hasPrefix("chrome-extension://"))
    }
}
