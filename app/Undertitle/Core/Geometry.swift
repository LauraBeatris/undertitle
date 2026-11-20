import CoreGraphics
import Foundation

nonisolated enum Geometry {
    /// Converts a window-server rect (origin at the top left of the primary display, y down)
    /// to AppKit's screen space (origin at the bottom left of the primary display, y up).
    /// Both spaces share the x axis, so displays to the left stay negative.
    static func appKitRect(fromWindowServer rect: CGRect, primaryDisplayHeight: CGFloat) -> CGRect {
        CGRect(x: rect.minX, y: primaryDisplayHeight - rect.maxY, width: rect.width, height: rect.height)
    }

    /// A whole-number label for a log line. Unlike `Int(_:)`, this never traps, whatever
    /// the value: sizes in a log can come straight from another process.
    static func label(_ value: CGFloat) -> String {
        String(format: "%.0f", Double(value))
    }
}
