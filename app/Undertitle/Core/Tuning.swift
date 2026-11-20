/// How the strip steps aside for the pointer.
nonisolated enum PointerFade {
    /// Low enough to read the browser's own controls through it.
    static let dimmedOpacity = 0.16
    static let fadeOut: Duration = .milliseconds(200)
    /// Wait this long after the pointer leaves before coming back.
    static let returnDelay: Duration = .milliseconds(400)
    static let fadeIn: Duration = .milliseconds(300)
    /// Appearing with the window, and when a line starts or ends.
    static let lineFade: Duration = .milliseconds(220)
}

/// How often to ask the window server where the picture-in-picture window is.
nonisolated enum PollPolicy {
    /// At rest, look for the pointer this often, and at the window every third time:
    /// one window call costs about half a millisecond, a pointer check next to nothing.
    static let pointerInterval: Duration = .milliseconds(33)
    static let pointerChecksPerWindowPoll = 3
    /// Keep the display rate this long after the last change.
    static let settle: Duration = .milliseconds(300)

    /// Display rate while the frame is changing, or while a button is down over the window
    /// (a drag may be starting). Slow otherwise.
    static func wantsDisplayRate(sinceLastChange: Duration?, pointerInside: Bool, buttonDown: Bool) -> Bool {
        if let sinceLastChange, sinceLastChange < settle { return true }
        return pointerInside && buttonDown
    }
}
