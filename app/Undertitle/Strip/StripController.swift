import AppKit
import SwiftUI
import os

/// A window that can't be clicked, focused or activated: it only draws.
final class StripPanel: NSPanel {
    init() {
        super.init(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        // Every click, drag and scroll goes to the browser underneath.
        ignoresMouseEvents = true
        hidesOnDeactivate = false
        isReleasedWhenClosed = false
        animationBehavior = .none
        // Picture-in-picture is on every Space and over full-screen apps; so is the strip.
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        alphaValue = 0
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

/// Keeps the strip glued to the picture-in-picture window and decides when it shows.
final class StripController {
    private let panel = StripPanel()
    private let content = StripContent()
    private var window: TrackedWindow?
    private var isDimmed = false
    private var undim: Task<Void, Never>?
    private var targetAlpha = 0.0
    private let log = Logger(subsystem: Log.subsystem, category: "geometry")

    /// Whether a line is on screen right now.
    private(set) var isShowingLine = false

    init() {
        let host = NSHostingView(rootView: StripView(content: content))
        // The panel's size is the picture-in-picture window's, never the content's.
        host.sizingOptions = []
        panel.contentView = host
        content.onGlassChange = { [weak self] in self?.logGeometry() }
        if NSFont(name: TextSize.fontName, size: 17) == nil {
            log.fault("The bundled font \(TextSize.fontName, privacy: .public) didn't load; lines will be set in the system font")
        }
    }

    /// - Parameters:
    ///   - window: the picture-in-picture window, or `nil` when there isn't one.
    ///   - line: the text to show, or `nil` for no strip at all.
    func update(window: TrackedWindow?, line: String?, size: TextSize) {
        guard let window else {
            // The video stopped floating: the strip goes with it, at once.
            self.window = nil
            undim?.cancel()
            isDimmed = false
            setAlpha(0, over: .zero)
            panel.orderOut(nil)
            isShowingLine = false
            return
        }

        let moved = window.frame != self.window?.frame
        let appeared = self.window == nil
        self.window = window

        content.size = size
        content.windowSize = window.frame.size
        // Keep the old line while fading out, so the glass doesn't collapse mid-fade.
        if let line { content.text = line }

        if moved {
            // The panel covers the whole window; SwiftUI places the glass at its foot.
            // A plain move (a drag) skips the relayout a resize needs.
            if window.frame.size == panel.frame.size {
                panel.setFrameOrigin(window.frame.origin)
            } else {
                panel.setFrame(window.frame, display: true)
            }
        }
        if appeared || moved {
            placeAbove(window)
        }
        updateDimming(pointerInside: window.pointerInside)

        isShowingLine = line != nil
        let alpha = line == nil ? 0 : isDimmed ? PointerFade.dimmedOpacity : 1
        setAlpha(alpha, over: fadeDuration(to: alpha))
        if moved || appeared { logGeometry() }
    }

    /// Puts the strip back directly above the window. Called after a click on the window,
    /// which can bring it forward.
    func reassertOrder() {
        guard let window else { return }
        placeAbove(window)
    }

    /// Same level as the window and directly in front of it, so anything the user puts
    /// above the video is above the strip too.
    private func placeAbove(_ window: TrackedWindow) {
        panel.level = NSWindow.Level(rawValue: window.layer)
        panel.order(.above, relativeTo: window.windowNumber)
    }

    // MARK: - Fading

    private func updateDimming(pointerInside: Bool) {
        if pointerInside {
            undim?.cancel()
            undim = nil
            isDimmed = true
        } else if isDimmed, undim == nil {
            undim = Task { [weak self] in
                try? await Task.sleep(for: PointerFade.returnDelay)
                guard !Task.isCancelled, let self else { return }
                self.undim = nil
                self.isDimmed = false
                guard self.isShowingLine else { return }
                self.setAlpha(1, over: PointerFade.fadeIn)
            }
        }
    }

    private func fadeDuration(to alpha: Double) -> Duration {
        if alpha == PointerFade.dimmedOpacity { return PointerFade.fadeOut }
        if targetAlpha == PointerFade.dimmedOpacity, alpha == 1 { return PointerFade.fadeIn }
        return PointerFade.lineFade
    }

    private func setAlpha(_ alpha: Double, over duration: Duration) {
        guard alpha != targetAlpha else { return }
        targetAlpha = alpha
        NSAnimationContext.runAnimationGroup { context in
            context.duration = duration / .seconds(1)
            context.timingFunction = CAMediaTimingFunction(name: .easeOut)
            panel.animator().alphaValue = alpha
        }
    }

    // MARK: - Log

    /// The strip's frame against the window's, for checking the glue without a screenshot.
    private func logGeometry() {
        guard let window else { return }
        let strip = StripLayout.frame(glass: content.glassSize, over: panel.frame)
        log.debug("""
            pip=\(Self.describe(window.frame), privacy: .public) \
            panel=\(Self.describe(self.panel.frame), privacy: .public) \
            strip=\(Self.describe(strip), privacy: .public) \
            alpha=\(self.targetAlpha, privacy: .public) level=\(self.panel.level.rawValue, privacy: .public)
            """)
    }

    private static func describe(_ rect: CGRect) -> String {
        "(\(Geometry.label(rect.minX)),\(Geometry.label(rect.minY)) \(Geometry.label(rect.width))x\(Geometry.label(rect.height)))"
    }
}
