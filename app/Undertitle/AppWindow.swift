import AppKit
import SwiftUI

/// One of the app's windows: setting up, or settings. The app stays out of the Dock, so the
/// window brings the app forward itself. Each window is made once and kept, so it reopens
/// where the person left it.
final class AppWindow: NSObject, NSWindowDelegate {
    /// Called when the person closes the window, by its close button or by `close()`.
    var onClose: (() -> Void)?
    private let title: String
    private var window: NSWindow?

    init(title: String) {
        self.title = title
    }

    func show<Content: View>(@ViewBuilder content: () -> Content) {
        if window == nil {
            let window = NSWindow(contentViewController: NSHostingController(rootView: content()))
            window.styleMask = [.titled, .closable, .fullSizeContentView]
            // The picture runs up behind the close button, like a video would.
            window.titlebarAppearsTransparent = true
            window.titleVisibility = .hidden
            window.title = title
            window.standardWindowButton(.miniaturizeButton)?.isHidden = true
            window.standardWindowButton(.zoomButton)?.isHidden = true
            window.isMovableByWindowBackground = true
            window.isReleasedWhenClosed = false
            window.delegate = self
            window.center()
            self.window = window
        }
        NSApp.activate()
        window?.makeKeyAndOrderFront(nil)
    }

    func close() {
        window?.performClose(nil)
    }

    func windowWillClose(_ notification: Notification) {
        onClose?()
    }
}
