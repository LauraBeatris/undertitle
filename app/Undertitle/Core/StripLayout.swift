import CoreGraphics

/// The three text sizes. One weight; the type is Atkinson Hyperlegible Next Medium.
nonisolated enum TextSize: String, CaseIterable, Sendable {
    case small, medium, large

    static let fontName = "AtkinsonHyperlegibleNext-Medium"

    var pointSize: CGFloat {
        switch self {
        case .small: 14
        case .medium: 17
        case .large: 21
        }
    }

    var lineHeight: CGFloat {
        switch self {
        case .small: 18
        case .medium: 22
        case .large: 27
        }
    }

    /// Space between the text and the edge of the glass.
    var padding: CGSize {
        switch self {
        case .small: CGSize(width: 14, height: 6)
        case .medium: CGSize(width: 18, height: 8)
        case .large: CGSize(width: 22, height: 9)
        }
    }

    /// Corner radius once the strip holds more than one row.
    var multiRowRadius: CGFloat {
        switch self {
        case .small: 15
        case .medium: 18
        case .large: 22
        }
    }

    var oneRowHeight: CGFloat { lineHeight + 2 * padding.height }
}

/// Where the strip sits over the picture-in-picture window, and how big it may get.
nonisolated enum StripLayout {
    static let footInset: CGFloat = 18
    static let widestShareOfWindow: CGFloat = 0.88

    /// The strip never exceeds this, so it always stays inside the window.
    static func maxWidth(windowWidth: CGFloat) -> CGFloat {
        (windowWidth * widestShareOfWindow).rounded(.down)
    }

    /// 18 pt from the foot, less in a very short window so the strip doesn't ride up
    /// into the middle of the picture.
    static func footInset(windowHeight: CGFloat) -> CGFloat {
        min(footInset, (windowHeight * 0.1).rounded())
    }

    /// One row is fully round; more rows get a fixed radius.
    static func cornerRadius(height: CGFloat, size: TextSize) -> CGFloat {
        height <= size.oneRowHeight + 1 ? height / 2 : size.multiRowRadius
    }

    /// The strip's frame for a given glass size, centred over the foot of `window`.
    /// Works in whatever space `window` is in, as long as y points up (AppKit's does).
    static func frame(glass: CGSize, over window: CGRect) -> CGRect {
        CGRect(
            x: window.midX - glass.width / 2,
            y: window.minY + footInset(windowHeight: window.height),
            width: glass.width,
            height: glass.height
        )
    }

    /// The player's line, ready to show: its own row breaks kept, blank rows and stray
    /// whitespace dropped. `nil` when there is nothing to show, so no strip at all.
    static func displayText(for line: String) -> String? {
        let rows = line.split(whereSeparator: \.isNewline)
            .map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty }
        return rows.isEmpty ? nil : rows.joined(separator: "\n")
    }
}
