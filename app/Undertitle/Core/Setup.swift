/// How far the person has got with setting Undertitle up. Both facts only ever turn true:
/// once the extension has said hello, that step stays done even while no player tab is open.
nonisolated struct SetupProgress: Equatable, Sendable {
    var hasConnectedExtension = false
    var hasShownLine = false

    enum StepState: Equatable, Sendable {
        /// Not yet: an earlier step comes first.
        case later
        /// The step to do now.
        case current
        case done
    }

    /// A line on the strip proves everything works, so it also counts for the extension:
    /// the extension can't connect without the browser, and the line can't arrive without it.
    var extensionStep: StepState {
        hasConnectedExtension || hasShownLine ? .done : .current
    }

    var floatStep: StepState {
        if hasShownLine { return .done }
        return extensionStep == .done ? .current : .later
    }

    var isComplete: Bool { hasShownLine }
}

/// How to get a video into picture-in-picture, which depends on the browser.
nonisolated enum PopOutTip: Equatable, Sendable {
    /// Dia floats a playing video by itself when its tab is hidden, and that window lasts.
    case switchTabs
    /// Everywhere else: the extension's toolbar button or its shortcut.
    case button

    static func forBrowser(bundleID: String?) -> PopOutTip {
        guard let bundleID else { return .button }
        let dia = "company.thebrowser.dia"
        return bundleID == dia || bundleID.hasPrefix(dia + ".") ? .switchTabs : .button
    }
}
