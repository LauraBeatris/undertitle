import SwiftUI

/// The strip itself, the real view, over a stand-in for a floating video. Used at the top
/// of the app's windows.
struct StripPreview: View {
    var text: String
    var size: TextSize
    var width: CGFloat = 440
    var height: CGFloat = 196

    @State private var content = StripContent()

    var body: some View {
        StripView(content: content)
            .frame(width: width, height: height)
            .background(
                LinearGradient(
                    colors: [Color(red: 0.17, green: 0.20, blue: 0.27), Color(red: 0.05, green: 0.06, blue: 0.08)],
                    startPoint: .top, endPoint: .bottom
                )
            )
            .onChange(of: [text, size.rawValue], initial: true) {
                content.text = text
                content.size = size
                content.windowSize = CGSize(width: width, height: height)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("A floating video with a subtitle strip at its foot")
    }
}
