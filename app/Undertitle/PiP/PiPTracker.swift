import AppKit
import os

/// The picture-in-picture window, as the strip needs it.
struct TrackedWindow: Equatable {
    var windowNumber: Int
    var layer: Int
    var ownerName: String
    /// AppKit screen space: origin at the bottom left of the primary display.
    var frame: CGRect
    var alpha: Double
    var pointerInside: Bool
}

/// Finds the browser's picture-in-picture window and follows it.
///
/// The extension says when a video starts floating, so there is no constant scan: one look
/// at the window list to get the window's id, then that one window is polled, slowly at
/// rest and at the display's rate while it moves.
final class PiPTracker: NSObject {
    /// Called with every change, and with `nil` when the window is gone or not found yet.
    var onChange: ((TrackedWindow?) -> Void)?
    /// Called when a mouse button goes down or up over the window. A click can bring the
    /// window forward, so whatever floats above it should put itself back on top.
    var onClickInside: (() -> Void)?
    private(set) var current: TrackedWindow?

    private var isRunning = false
    private var expectedSize: CGSize?
    private var windowID: UInt32?
    private var lastSnapshot: WindowSnapshot?
    private var lastChange: ContinuousClock.Instant?
    private var searchStarted = ContinuousClock.now
    private var lastSearch: ContinuousClock.Instant?

    private var idleTimer: Timer?
    private var beat = 0
    private var displayLink: CADisplayLink?
    private var mouseMonitor: Any?
    private let log = Logger(subsystem: Log.subsystem, category: "tracker")

    /// Starts looking, or takes a new expected size while already running (the extension
    /// sends one on every resize).
    func start(expectedSize: CGSize?) {
        let sizeChanged = expectedSize != self.expectedSize
        self.expectedSize = expectedSize
        guard !isRunning else {
            // With a new size, another candidate may now be the better match.
            if sizeChanged, windowID != nil { search() }
            return
        }
        isRunning = true
        searchStarted = .now
        lastSearch = nil
        // A click on the window can start a drag or bring the window forward. Mouse-button
        // events need no permission, and unlike mouse-moved they are rare, so listening
        // costs nothing while the pointer wanders elsewhere.
        mouseMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .leftMouseUp]) { [weak self] _ in
            MainActor.assumeIsolated { self?.mouseButtonChanged() }
        }
        setDisplayRate(false)
        tick()
    }

    func stop() {
        guard isRunning else { return }
        isRunning = false
        idleTimer?.invalidate()
        idleTimer = nil
        displayLink?.invalidate()
        displayLink = nil
        if let mouseMonitor { NSEvent.removeMonitor(mouseMonitor) }
        mouseMonitor = nil
        windowID = nil
        lastSnapshot = nil
        lastChange = nil
        publish(nil)
    }

    // MARK: - Ticking

    @objc private func displayLinkFired(_ link: CADisplayLink) {
        tick()
    }

    private func tick() {
        guard isRunning else { return }
        let now = ContinuousClock.now

        guard let id = windowID else {
            // Not found yet. Look often at first (the window is fading in), then relax.
            let interval: Duration = now - searchStarted < .seconds(3) ? .milliseconds(100) : .milliseconds(500)
            if lastSearch.map({ now - $0 >= interval }) ?? true { search() }
            return
        }

        guard let snapshot = WindowList.window(id), snapshot.isOnScreen else {
            // Closed. The same window id comes back if the video floats again.
            log.debug("Window #\(id, privacy: .public) is gone")
            windowID = nil
            lastSnapshot = nil
            searchStarted = now
            lastSearch = now
            publish(nil)
            setDisplayRate(false)
            return
        }

        if snapshot != lastSnapshot {
            lastSnapshot = snapshot
            lastChange = now
        }
        let tracked = makeTracked(snapshot)
        publish(tracked)
        setDisplayRate(PollPolicy.wantsDisplayRate(
            sinceLastChange: lastChange.map { now - $0 },
            pointerInside: tracked.pointerInside,
            buttonDown: NSEvent.pressedMouseButtons != 0
        ))
    }

    private func idleBeat() {
        beat += 1
        if beat % PollPolicy.pointerChecksPerWindowPoll == 0 { tick() } else { checkPointer() }
    }

    private func mouseButtonChanged() {
        guard let current, current.frame.contains(NSEvent.mouseLocation) else { return }
        onClickInside?()
        tick()
    }

    /// Between window polls: has the pointer crossed the window's edge? Reading the mouse
    /// location is far cheaper than asking about the window, so it runs more often, and
    /// the strip starts stepping aside within a frame or two of the pointer arriving.
    private func checkPointer() {
        guard let current, current.frame.contains(NSEvent.mouseLocation) != current.pointerInside else { return }
        tick()
    }

    private func search() {
        lastSearch = .now
        let candidates = WindowList.onScreen().filter { window in
            guard window.pid != ProcessInfo.processInfo.processIdentifier else { return false }
            let bundleID = NSRunningApplication(processIdentifier: window.pid)?.bundleIdentifier
            return PiPHeuristic.isCandidate(
                window,
                isBrowser: ChromiumBrowsers.contains(bundleID: bundleID),
                screen: Self.screen(containing: window.frame),
                expected: expectedSize
            )
        }
        guard let found = PiPHeuristic.pick(from: candidates, expected: expectedSize), found.id != windowID else { return }
        log.debug("Found window #\(found.id, privacy: .public) owner=\(found.ownerName, privacy: .public) layer=\(found.layer, privacy: .public) among \(candidates.count, privacy: .public)")
        windowID = found.id
        lastSnapshot = found
        lastChange = .now
        publish(makeTracked(found))
        setDisplayRate(true)
    }

    private func publish(_ tracked: TrackedWindow?) {
        guard tracked != current else { return }
        current = tracked
        onChange?(tracked)
    }

    private func makeTracked(_ snapshot: WindowSnapshot) -> TrackedWindow {
        let frame = Geometry.appKitRect(fromWindowServer: snapshot.frame, primaryDisplayHeight: Self.primaryDisplayHeight)
        return TrackedWindow(
            windowNumber: Int(snapshot.id),
            layer: snapshot.layer,
            ownerName: snapshot.ownerName,
            frame: frame,
            alpha: snapshot.alpha,
            pointerInside: frame.contains(NSEvent.mouseLocation)
        )
    }

    // MARK: - Rate

    private func setDisplayRate(_ fast: Bool) {
        if fast {
            guard displayLink == nil else { return }
            idleTimer?.invalidate()
            idleTimer = nil
            // The link of the display the window is on, so a 120 Hz panel gets 120 updates.
            let screen = current.flatMap { tracked in NSScreen.screens.first { $0.frame.intersects(tracked.frame) } } ?? NSScreen.screens.first
            guard let screen else { return setDisplayRate(false) }
            let link = screen.displayLink(target: self, selector: #selector(displayLinkFired))
            link.add(to: .main, forMode: .common)
            displayLink = link
        } else {
            displayLink?.invalidate()
            displayLink = nil
            guard idleTimer == nil else { return }
            let timer = Timer(timeInterval: PollPolicy.pointerInterval / .seconds(1), repeats: true) { [weak self] _ in
                MainActor.assumeIsolated { self?.idleBeat() }
            }
            timer.tolerance = 0.01
            // Common modes, so the strip keeps following while a menu is open.
            RunLoop.main.add(timer, forMode: .common)
            idleTimer = timer
        }
    }

    // MARK: - Screens

    /// The primary display is the one with the menu bar, always first in the list. Its
    /// height is what flips window-server coordinates into AppKit's.
    private static var primaryDisplayHeight: CGFloat {
        NSScreen.screens.first?.frame.height ?? 0
    }

    private static func screen(containing windowServerRect: CGRect) -> CGSize {
        let rect = Geometry.appKitRect(fromWindowServer: windowServerRect, primaryDisplayHeight: primaryDisplayHeight)
        let screen = NSScreen.screens.first { $0.frame.intersects(rect) } ?? NSScreen.screens.first
        return screen?.frame.size ?? CGSize(width: 1728, height: 1117)
    }
}
