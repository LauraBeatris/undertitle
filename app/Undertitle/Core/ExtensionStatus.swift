/// What settings says about the browser extension. It only connects while a video page is
/// open, so "not connected" right now is normal once it has been seen before.
nonisolated enum ExtensionStatus: Equatable, Sendable {
    /// Checking in now.
    case connected
    /// Seen before, but no video page is open, or the browser is closed.
    case away
    /// Never heard from.
    case notAdded

    init(isConnected: Bool, setup: SetupProgress) {
        if isConnected {
            self = .connected
        } else {
            self = setup.extensionStep == .done ? .away : .notAdded
        }
    }

    var title: String {
        switch self {
        case .connected: "Connected"
        case .away: "Not connected right now"
        case .notAdded: "Not added yet"
        }
    }

    var detail: String {
        switch self {
        case .connected: "It’s handing this app the player’s subtitles."
        case .away: "It checks in while a video page is open."
        case .notAdded: "It reads the player’s subtitles and hands them to this app."
        }
    }
}
