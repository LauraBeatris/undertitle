import CoreGraphics
import Testing

/// The windows the spike saw in a real browser, by layer and size.
@Suite struct PiPRecognition {
    static let screen = CGSize(width: 1728, height: 1117)

    static func window(id: UInt32 = 1, layer: Int, _ width: Double, _ height: Double, alpha: Double = 1, onScreen: Bool = true) -> WindowSnapshot {
        WindowSnapshot(id: id, pid: 100, ownerName: "Browser", layer: layer,
                       frame: CGRect(x: 1300, y: 800, width: width, height: height), alpha: alpha, isOnScreen: onScreen)
    }

    static func isCandidate(_ window: WindowSnapshot, isBrowser: Bool = true, expected: CGSize? = nil) -> Bool {
        PiPHeuristic.isCandidate(window, isBrowser: isBrowser, screen: screen, expected: expected)
    }

    @Test(arguments: [
        (382.0, 215.0),  // 16:9 video
        (373.0, 280.0),  // 4:3
        (382.0, 160.0),  // 2.39:1
        (480.0, 304.0),  // document picture-in-picture, with its title bar
        (640.0, 394.0),
    ])
    func `floating video windows are recognised`(width: Double, height: Double) {
        #expect(Self.isCandidate(Self.window(layer: 3, width, height)))
    }

    @Test(arguments: [
        (0, 1200.0, 1006.0),  // normal browser window
        (0, 480.0, 336.0),    // popup
        (0, 320.0, 154.0),    // permission bubble: video-shaped, but layer 0
        (0, 448.0, 145.0),    // alert
        (101, 74.0, 82.0),    // menu
        (25, 382.0, 215.0),   // status-item level
    ])
    func `other browser windows are rejected`(layer: Int, width: Double, height: Double) {
        #expect(!Self.isCandidate(Self.window(layer: layer, width, height)))
    }

    @Test func `too small, too big and the wrong shape are rejected`() {
        #expect(!Self.isCandidate(Self.window(layer: 3, 150, 85)))
        #expect(!Self.isCandidate(Self.window(layer: 3, 1500, 844)))
        #expect(!Self.isCandidate(Self.window(layer: 3, 300, 300)))
        #expect(!Self.isCandidate(Self.window(layer: 3, 600, 200)))
    }

    @Test func `a window still at alpha zero, or off screen, waits`() {
        #expect(!Self.isCandidate(Self.window(layer: 3, 382, 215, alpha: 0)))
        #expect(Self.isCandidate(Self.window(layer: 3, 382, 215, alpha: 0.17)))
        #expect(!Self.isCandidate(Self.window(layer: 3, 382, 215, onScreen: false)))
    }

    @Test func `an unknown app counts only at exactly the reported size`() {
        let window = Self.window(layer: 3, 382, 215)
        #expect(!Self.isCandidate(window, isBrowser: false))
        #expect(!Self.isCandidate(window, isBrowser: false, expected: CGSize(width: 480, height: 270)))
        #expect(Self.isCandidate(window, isBrowser: false, expected: CGSize(width: 381, height: 215)))
    }

    @Test func `the reported size chooses between candidates`() {
        let video = Self.window(id: 1, layer: 3, 382, 215)
        let document = Self.window(id: 2, layer: 3, 480, 304)
        #expect(PiPHeuristic.pick(from: [document, video], expected: CGSize(width: 382, height: 215)) == video)
        #expect(PiPHeuristic.pick(from: [video, document], expected: CGSize(width: 480, height: 270)) == document)
        // No size: the frontmost.
        #expect(PiPHeuristic.pick(from: [document, video], expected: nil) == document)
        #expect(PiPHeuristic.pick(from: [], expected: nil) == nil)
    }

    @Test(arguments: [
        ("com.google.Chrome", true), ("com.google.Chrome.canary", true), ("company.thebrowser.dia", true),
        ("company.thebrowser.Browser", true), ("com.brave.Browser.beta", true), ("com.microsoft.edgemac", true),
        ("com.apple.Safari", false), ("com.google.ChromeRemoteDesktop", false), ("app.undertitle.Undertitle", false),
    ])
    func `known Chromium browsers`(bundleID: String, expected: Bool) {
        #expect(ChromiumBrowsers.contains(bundleID: bundleID) == expected)
    }

    @Test func `an app with no bundle id is not a browser`() {
        #expect(!ChromiumBrowsers.contains(bundleID: nil))
    }
}
