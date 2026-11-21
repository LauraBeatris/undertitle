import AppKit
import SwiftUI

/// The one window the app has: setting it up. The app stays out of the Dock, so the window
/// brings the app forward itself.
final class SetupWindow: NSObject, NSWindowDelegate {
    /// Called when the person closes the window, by its close button or by Done.
    var onClose: (() -> Void)?
    private var window: NSWindow?

    func show(model: AppModel) {
        if window == nil {
            let host = NSHostingController(rootView: SetupView(model: model) { [weak self] in
                self?.window?.performClose(nil)
            })
            let window = NSWindow(contentViewController: host)
            window.styleMask = [.titled, .closable, .fullSizeContentView]
            // The picture runs up behind the close button, like a video would.
            window.titlebarAppearsTransparent = true
            window.titleVisibility = .hidden
            window.title = "Set up Undertitle"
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

    func windowWillClose(_ notification: Notification) {
        onClose?()
    }
}
