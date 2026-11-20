import AppKit
import SwiftUI

@main
struct UndertitleApp: App {
    @State private var model = AppModel()

    var body: some Scene {
        MenuBarExtra {
            MenuView(model: model)
        } label: {
            Image(nsImage: MenuBarGlyph.image(isOn: model.isEnabled))
                .accessibilityLabel(model.isEnabled ? "Undertitle, on" : "Undertitle, off")
        }
        .menuBarExtraStyle(.window)
    }
}

/// A small screen with a subtitle line. The line goes when Undertitle is off.
enum MenuBarGlyph {
    static func image(isOn: Bool) -> NSImage {
        let image = NSImage(size: NSSize(width: 18, height: 14), flipped: true) { _ in
            let screen = NSBezierPath(roundedRect: NSRect(x: 0.75, y: 0.75, width: 16.5, height: 12.5), xRadius: 3.5, yRadius: 3.5)
            screen.lineWidth = 1.5
            NSColor.black.setStroke()
            screen.stroke()
            if isOn {
                NSColor.black.setFill()
                NSBezierPath(roundedRect: NSRect(x: 4, y: 8.25, width: 10, height: 2.5), xRadius: 1.25, yRadius: 1.25).fill()
            }
            return true
        }
        image.isTemplate = true
        return image
    }
}
