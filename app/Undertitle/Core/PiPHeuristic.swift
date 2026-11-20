import CoreGraphics

/// One window as the window server describes it. No title: that needs Screen Recording,
/// and we don't ask for it.
nonisolated struct WindowSnapshot: Equatable, Sendable {
    var id: UInt32
    var pid: Int32
    var ownerName: String
    var layer: Int
    /// Global points, origin at the top left of the primary display. Negative on a display
    /// above or to the left of it.
    var frame: CGRect
    var alpha: Double
    var isOnScreen: Bool
}

nonisolated enum ChromiumBrowsers {
    private static let bundleIDs: Set<String> = [
        "com.google.Chrome", "org.chromium.Chromium",
        "company.thebrowser.dia", "company.thebrowser.Browser",
        "com.brave.Browser", "com.microsoft.edgemac",
        "com.vivaldi.Vivaldi", "com.operasoftware.Opera",
    ]

    /// Matches release builds and their channels (`com.google.Chrome.canary`, `com.brave.Browser.beta`).
    static func contains(bundleID: String?) -> Bool {
        guard let bundleID else { return false }
        return bundleIDs.contains { bundleID == $0 || bundleID.hasPrefix($0 + ".") }
    }
}

/// Recognises a browser's picture-in-picture window from the window list alone.
///
/// The layer is the strong signal: a Chromium picture-in-picture window floats (layer 3),
/// while its popups, bubbles and dialogs sit at 0 and its menus at 101. Size and shape only
/// add confidence.
nonisolated enum PiPHeuristic {
    static let layers = 1...24
    static let minimumSize = CGSize(width: 160, height: 90)
    static let largestShareOfScreen = 0.8
    static let aspects = 1.2...2.5
    /// How close a window's size must be to the size the page reported to count as the same.
    static let sizeTolerance = 2.0

    /// - Parameters:
    ///   - isBrowser: the owner is a known Chromium browser.
    ///   - screen: the size of the display the window is on.
    ///   - expected: the size from the extension's `pip` frame, if it sent one.
    static func isCandidate(_ window: WindowSnapshot, isBrowser: Bool, screen: CGSize, expected: CGSize?) -> Bool {
        guard window.isOnScreen, window.alpha > 0, layers.contains(window.layer) else { return false }
        let size = window.frame.size
        guard size.width >= minimumSize.width, size.height >= minimumSize.height else { return false }
        guard size.width <= screen.width * largestShareOfScreen,
              size.height <= screen.height * largestShareOfScreen else { return false }
        guard aspects.contains(size.width / size.height) else { return false }
        // A browser we don't know by name still counts when its window is exactly the size
        // the page reported.
        return isBrowser || expected.map { distance(size, $0) <= sizeTolerance } == true
    }

    /// Chooses between candidates: the one closest to the reported size, or the first
    /// (frontmost) when the extension sent no size.
    static func pick(from candidates: [WindowSnapshot], expected: CGSize?) -> WindowSnapshot? {
        guard let expected else { return candidates.first }
        return candidates.min { distance($0.frame.size, expected) < distance($1.frame.size, expected) }
    }

    private static func distance(_ a: CGSize, _ b: CGSize) -> Double {
        max(abs(a.width - b.width), abs(a.height - b.height))
    }
}
