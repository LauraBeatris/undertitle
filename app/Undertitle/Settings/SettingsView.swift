import SwiftUI

/// Settings: the size, seen on the real strip, then the extension and opening at login.
/// The on/off switch stays in the menu, where it's one click away while a video floats.
struct SettingsView: View {
    @Bindable var model: AppModel

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    static let contact = "hello@undertitle.app"

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            StripPreview(text: "The words stay, even after the tab is gone.", size: model.textSize, height: 176)

            VStack(alignment: .leading, spacing: 0) {
                Text("Text size")
                    .font(.system(size: 13, weight: .medium))
                TextSizePicker(selection: $model.textSize, showsNames: true)
                    .padding(.top, 8)

                VStack(spacing: 0) {
                    extensionRow
                    Rectangle().fill(.primary.opacity(0.08)).frame(height: 1).padding(.leading, 14)
                    loginRow
                }
                .background { Card() }
                .padding(.top, 24)

                footer
                    .padding(.top, 20)
            }
            .padding(24)
        }
        .frame(width: 440)
        .fixedSize(horizontal: false, vertical: true)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.2), value: model.extensionStatus)
        .onAppear { model.refreshLoginItem() }
    }

    private var extensionRow: some View {
        let status = model.extensionStatus
        return VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("Browser extension")
                    HStack(spacing: 6) {
                        Circle().fill(Self.dot(for: status)).frame(width: 7, height: 7)
                        Text(status.title)
                    }
                    .foregroundStyle(.secondary)
                }
                Spacer(minLength: 0)
                if status == .notAdded {
                    Button("Add the extension", action: openExtensionPage).buttonStyle(PrimaryButtonStyle())
                } else {
                    Button("Add to a browser", action: openExtensionPage).buttonStyle(SecondaryButtonStyle())
                }
            }
            // Under the button, not beside it, so the sentence keeps the card's full width.
            Text(status.detail)
                .font(.system(size: 12))
                .foregroundStyle(.tertiary)
                .fixedSize(horizontal: false, vertical: true)
        }
        .font(.system(size: 13))
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
    }

    private var loginRow: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 3) {
                Text("Open at login")
                Text("Waits in the menu bar from the moment you sign in.")
                    .font(.system(size: 12))
                    .foregroundStyle(.tertiary)
            }
            Spacer(minLength: 0)
            Toggle("Open at login", isOn: Binding(
                get: { model.opensAtLogin },
                set: { model.setOpensAtLogin($0) }
            ))
            .toggleStyle(.switch)
            .controlSize(.small)
            .labelsHidden()
        }
        .font(.system(size: 13))
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
    }

    private var footer: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("Lines stay on this Mac. Undertitle sends nothing anywhere.")
                .foregroundStyle(.secondary)
            HStack(spacing: 5) {
                Text("Version \(Self.version)")
                Text("·").accessibilityHidden(true)
                Link(Self.contact, destination: URL(string: "mailto:\(Self.contact)")!)
                    .foregroundStyle(.secondary)
            }
            .foregroundStyle(.tertiary)
        }
        .font(.system(size: 12))
    }

    private func openExtensionPage() {
        NSWorkspace.shared.open(SetupView.extensionPage)
    }

    private static var version: String {
        Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "–"
    }

    private static func dot(for status: ExtensionStatus) -> Color {
        switch status {
        case .connected: .green
        case .away: .secondary.opacity(0.5)
        case .notAdded: .orange
        }
    }
}

/// The rows sit on one quiet card: a shade off the window, with a fine edge.
private struct Card: View {
    var body: some View {
        let shape = RoundedRectangle(cornerRadius: 10, style: .continuous)
        shape.fill(.primary.opacity(0.035))
            .overlay(shape.strokeBorder(.primary.opacity(0.08), lineWidth: 0.5))
    }
}
