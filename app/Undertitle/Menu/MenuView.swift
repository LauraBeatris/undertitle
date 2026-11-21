import SwiftUI

/// The menu bar menu: the switch, the size, and a plain answer to "is it working?".
/// System type throughout; the only Atkinson is the size preview, because that is the
/// type being chosen.
struct MenuView: View {
    @Bindable var model: AppModel

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            header
            separator
            textSize
            separator
            connection
            separator
            general
            separator
            MenuRow(title: "Quit Undertitle", shortcut: "⌘ Q") { NSApplication.shared.terminate(nil) }
                .keyboardShortcut("q")
                .padding(.top, 5)
        }
        .padding(5)
        .frame(width: 280)
        .onAppear { model.refreshLoginItem() }
    }

    private var general: some View {
        VStack(alignment: .leading, spacing: 0) {
            if !model.setup.isComplete {
                MenuRow(title: "Finish setting up…", shortcut: "") { model.showSetup() }
            }
            HStack {
                Text("Open at login")
                Spacer(minLength: 8)
                Toggle("Open at login", isOn: Binding(
                    get: { model.opensAtLogin },
                    set: { model.setOpensAtLogin($0) }
                ))
                .toggleStyle(.switch)
                .controlSize(.mini)
                .labelsHidden()
            }
            .font(.system(size: 13))
            .frame(height: 24)
            .padding(.horizontal, 9)
        }
        .padding(.vertical, 5)
    }

    private var header: some View {
        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 1) {
                Text("Undertitle").font(.system(size: 13, weight: .semibold))
                Text(MenuStatus.sentence(for: model))
                    .font(.system(size: 11))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 0)
            Toggle("Undertitle", isOn: $model.isEnabled)
                .toggleStyle(.switch)
                .controlSize(.mini)
                .labelsHidden()
        }
        .padding(.horizontal, 9)
        .padding(.top, 6)
        .padding(.bottom, 8)
    }

    private var textSize: some View {
        VStack(alignment: .leading, spacing: 6) {
            sectionLabel("Text size")
            HStack(spacing: 2) {
                ForEach(TextSize.allCases, id: \.self) { size in
                    SizeButton(size: size, isSelected: model.textSize == size) { model.textSize = size }
                }
            }
            .padding(2)
            .background(.primary.opacity(0.07), in: .rect(cornerRadius: 9))
        }
        .padding(.horizontal, 9)
        .padding(.top, 8)
        .padding(.bottom, 9)
    }

    private var connection: some View {
        VStack(alignment: .leading, spacing: 0) {
            sectionLabel("Connection")
                .padding(.horizontal, 9)
                .padding(.bottom, 4)
            StatusRow(
                title: "Extension",
                value: model.isExtensionConnected ? "Connected" : "Not connected",
                dot: model.isExtensionConnected ? .green : .orange
            )
            StatusRow(
                title: model.browserName ?? "Browser",
                value: MenuStatus.video(for: model),
                dot: model.isWindowFound ? .green : .secondary.opacity(0.5)
            )
        }
        .padding(.top, 8)
        .padding(.bottom, 5)
    }

    private var separator: some View {
        Rectangle().fill(.primary.opacity(0.1)).frame(height: 1).padding(.horizontal, 9)
    }

    private func sectionLabel(_ title: String) -> some View {
        Text(title).font(.system(size: 11, weight: .semibold)).foregroundStyle(.secondary)
    }
}

/// The words in the menu, apart from the views so they read in one place.
enum MenuStatus {
    static func sentence(for model: AppModel) -> String {
        if !model.isEnabled { return "Off. Floating videos are left alone." }
        if !model.isExtensionConnected { return "Waiting for the browser extension" }
        if !model.isVideoFloating { return "Waiting for a floating video" }
        if !model.isWindowFound { return "Looking for the floating video" }
        return model.isShowingLine ? "Showing lines over the floating video" : "Ready. No line on screen right now."
    }

    static func video(for model: AppModel) -> String {
        if model.isWindowFound { return "Video floating" }
        return model.isVideoFloating && model.isEnabled ? "Looking for the video" : "No video floating"
    }
}

private struct SizeButton: View {
    let size: TextSize
    let isSelected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text("Aa")
                .font(.custom(TextSize.fontName, fixedSize: previewSize))
                .foregroundStyle(isSelected ? .primary : .secondary)
                .frame(maxWidth: .infinity)
                .frame(height: 32)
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

private struct StatusRow: View {
    let title: String
    let value: String
    let dot: Color

    var body: some View {
        HStack(spacing: 8) {
            Circle().fill(dot).frame(width: 7, height: 7).frame(width: 12)
            Text(title)
            Spacer(minLength: 8)
            Text(value).foregroundStyle(.secondary)
        }
        .font(.system(size: 13))
        .frame(height: 24)
        .padding(.horizontal, 9)
        .accessibilityElement(children: .combine)
    }
}

private struct MenuRow: View {
    let title: String
    let shortcut: String
    let action: () -> Void
    @State private var isHovered = false

    var body: some View {
        Button(action: action) {
            HStack {
                Text(title)
                Spacer()
                Text(shortcut).foregroundStyle(isHovered ? .white.opacity(0.8) : .secondary)
            }
            .font(.system(size: 13))
            .foregroundStyle(isHovered ? .white : .primary)
            .frame(height: 24)
            .padding(.horizontal, 9)
            .background(isHovered ? Color.accentColor : .clear, in: .rect(cornerRadius: 6))
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .onHover { isHovered = $0 }
    }
}
