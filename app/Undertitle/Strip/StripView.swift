import AppKit
import SwiftUI

/// What the strip shows. The view only draws it; the controller decides when it is visible.
@Observable
final class StripContent {
    var text = ""
    var size = TextSize.medium
    /// The size of the picture-in-picture window the strip sits over.
    var windowSize = CGSize.zero
    /// The glass as SwiftUI laid it out, read back for the geometry log.
    var glassSize = CGSize.zero {
        didSet { if glassSize != oldValue { onGlassChange?() } }
    }
    @ObservationIgnored var onGlassChange: (() -> Void)?
}

/// The subtitle strip: the player's line on Liquid Glass, over the foot of the window.
struct StripView: View {
    let content: StripContent

    var body: some View {
        let size = content.size
        // The font's own line is a little shorter than the line height we want; make up
        // the difference between rows, and around them so one row is still exactly
        // line height plus padding.
        let extra = max(0, size.lineHeight - Self.naturalLineHeight(size))

        Text(content.text)
            .font(.custom(TextSize.fontName, fixedSize: size.pointSize))
            .lineSpacing(extra)
            .multilineTextAlignment(.center)
            .foregroundStyle(.white)
            // Long rows wrap; the type never shrinks.
            .fixedSize(horizontal: false, vertical: true)
            .padding(.horizontal, size.padding.width)
            .padding(.vertical, size.padding.height + extra / 2)
            // Clear glass, with a dark veil between it and the text. Regular glass re-renders
            // every time the picture behind it changes brightness, which over video is
            // constantly: about 5% of a core, against next to nothing for clear glass.
            .background(StripView.veil, in: StripShape(size: size))
            .glassEffect(.clear, in: StripShape(size: size))
            .onGeometryChange(for: CGSize.self, of: \.size) { content.glassSize = $0 }
            .frame(maxWidth: StripLayout.maxWidth(windowWidth: content.windowSize.width))
            .padding(.bottom, StripLayout.footInset(windowHeight: content.windowSize.height))
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
            // Video is dark more often than not, and the line is white: always the dark glass.
            .environment(\.colorScheme, .dark)
    }

    /// Dark enough to hold white type over a bright sky; thin enough that the glass still
    /// shows the picture moving underneath.
    private static let veil = Color(red: 0x26 / 255, green: 0x28 / 255, blue: 0x2C / 255).opacity(0.52)

    private static func naturalLineHeight(_ size: TextSize) -> CGFloat {
        guard let font = NSFont(name: TextSize.fontName, size: size.pointSize) else { return size.lineHeight }
        return ceil(font.ascender - font.descender + font.leading)
    }
}

/// A pill for one row, a rounded rectangle for more.
nonisolated struct StripShape: Shape {
    var size: TextSize

    func path(in rect: CGRect) -> Path {
        let radius = StripLayout.cornerRadius(height: rect.height, size: size)
        return Path(roundedRect: rect, cornerRadius: radius, style: .continuous)
    }
}
