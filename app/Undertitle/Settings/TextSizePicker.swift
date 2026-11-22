import SwiftUI

/// The three sizes as one segmented control. Each segment previews its size in Atkinson,
/// because that is the type being chosen. With `showsNames`, each also says its name.
struct TextSizePicker: View {
    @Binding var selection: TextSize
    var showsNames = false

    var body: some View {
        HStack(spacing: 2) {
            ForEach(TextSize.allCases, id: \.self) { size in
                SizeButton(size: size, isSelected: selection == size, showsName: showsNames) { selection = size }
            }
        }
        .padding(2)
        .background(.primary.opacity(0.07), in: .rect(cornerRadius: 9))
    }
}

private struct SizeButton: View {
    let size: TextSize
    let isSelected: Bool
    let showsName: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: 1) {
                Text("Aa")
                    .font(.custom(TextSize.fontName, fixedSize: previewSize))
                if showsName {
                    Text(size.rawValue.capitalized)
                        .font(.system(size: 11))
                }
            }
            .foregroundStyle(isSelected ? .primary : .secondary)
            .frame(maxWidth: .infinity)
            .frame(height: showsName ? 48 : 32)
            .background {
                if isSelected {
                    RoundedRectangle(cornerRadius: 7)
                        .fill(.background)
                        .shadow(color: .black.opacity(0.14), radius: 1, y: 1)
                }
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(size.rawValue.capitalized)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }

    /// A step smaller than the strip's sizes, so three fit the menu and still read as three.
    private var previewSize: CGFloat {
        switch size {
        case .small: 13
        case .medium: 16
        case .large: 20
        }
    }
}
