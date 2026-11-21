import AppKit
import SwiftUI

/// Setting up: what Undertitle does, then two steps that tick themselves as the app sees
/// them happen. The extension saying hello ticks the first; the first line on the strip
/// ticks the second.
struct SetupView: View {
    @Bindable var model: AppModel
    let close: () -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    static let extensionPage = URL(string: "https://undertitle.app/extension")!

    var body: some View {
        let setup = model.setup

        VStack(alignment: .leading, spacing: 0) {
            Picture()

            VStack(alignment: .leading, spacing: 0) {
                Text("Welcome to Undertitle")
                    .font(.system(size: 20, weight: .medium))
                Text("When a video floats in picture-in-picture, Undertitle keeps its subtitles under the picture.")
                    .font(.system(size: 13))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.top, 4)

                VStack(alignment: .leading, spacing: 20) {
                    StepRow(
                        number: 1,
                        state: setup.extensionStep,
                        title: "Add the browser extension",
                        detail: "It reads the player’s subtitles and hands them to this app. For Chrome, Dia, Arc, Brave and Edge.",
                        note: extensionNote(setup)
                    ) {
                        if setup.extensionStep == .current {
                            Button("Add the extension") { NSWorkspace.shared.open(Self.extensionPage) }
                                .buttonStyle(PrimaryButtonStyle())
                        }
                    }
                    StepRow(
                        number: 2,
                        state: setup.floatStep,
                        title: "Float a video",
                        detail: popOutDetail,
                        note: floatNote(setup)
                    ) { EmptyView() }
                }
                .padding(.top, 24)

                HStack {
                    Toggle("Open at login", isOn: Binding(
                        get: { model.opensAtLogin },
                        set: { model.setOpensAtLogin($0) }
                    ))
                    .toggleStyle(.switch)
                    .controlSize(.small)
                    .font(.system(size: 13))
                    Spacer()
                    if setup.isComplete {
                        Button("Done", action: close).buttonStyle(PrimaryButtonStyle())
                            .keyboardShortcut(.defaultAction)
                    } else {
                        Button("Finish later", action: close).buttonStyle(SecondaryButtonStyle())
                    }
                }
                .padding(.top, 28)
            }
            .padding(24)
        }
        .frame(width: 440)
        .fixedSize(horizontal: false, vertical: true)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.2), value: setup)
        .onAppear { model.refreshLoginItem() }
    }

    private var popOutDetail: String {
        switch PopOutTip.forBrowser(bundleID: model.defaultBrowserID) {
        case .switchTabs:
            "Turn the player’s subtitles on and press play. Then switch to another tab, and Dia floats the video by itself."
        case .button:
            "Turn the player’s subtitles on and press play. Then click Undertitle in the browser’s toolbar, or press ⌥⇧P."
        }
    }

    private func extensionNote(_ setup: SetupProgress) -> StepNote? {
        switch setup.extensionStep {
        case .current: StepNote(text: "Waiting for the extension. It checks in while a video page is open.", isWaiting: true)
        case .done: StepNote(text: "The extension is connected.", isWaiting: false)
        case .later: nil
        }
    }

    private func floatNote(_ setup: SetupProgress) -> StepNote? {
        switch setup.floatStep {
        case .current: StepNote(text: "Waiting for the first line", isWaiting: true)
        case .done: StepNote(text: "Your first line is on the strip. You’re set.", isWaiting: false)
        case .later: nil
        }
    }
}

/// The strip itself, the real view, over a stand-in for a floating video.
private struct Picture: View {
    @State private var content: StripContent = {
        let content = StripContent()
        content.text = "The words stay, even after the tab is gone."
        content.size = .medium
        content.windowSize = CGSize(width: 440, height: 196)
        return content
    }()

    var body: some View {
        StripView(content: content)
            .frame(width: 440, height: 196)
            .background(
                LinearGradient(
                    colors: [Color(red: 0.17, green: 0.20, blue: 0.27), Color(red: 0.05, green: 0.06, blue: 0.08)],
                    startPoint: .top, endPoint: .bottom
                )
            )
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("A floating video with a subtitle strip at its foot")
    }
}

private struct StepNote: Equatable {
    var text: String
    var isWaiting: Bool
}

private struct StepRow<Accessory: View>: View {
    let number: Int
    let state: SetupProgress.StepState
    let title: String
    let detail: String
    let note: StepNote?
    @ViewBuilder let accessory: () -> Accessory

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            StepMark(number: number, state: state)
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .foregroundStyle(state == .later ? .secondary : .primary)
                Text(detail)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                accessory()
                    .padding(.top, 10)
                if let note {
                    HStack(spacing: 6) {
                        if note.isWaiting { ProgressView().controlSize(.mini) }
                        Text(note.text)
                    }
                    .font(.system(size: 12))
                    .foregroundStyle(note.isWaiting ? .tertiary : .secondary)
                    .padding(.top, 6)
                    .transition(.opacity)
                }
            }
            .font(.system(size: 13))
            Spacer(minLength: 0)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Step \(number), \(title), \(Self.spoken(state))")
    }

    private static func spoken(_ state: SetupProgress.StepState) -> String {
        switch state {
        case .later: "not yet"
        case .current: "to do"
        case .done: "done"
        }
    }
}

/// The step's number in a circle: solid while it's the one to do, a tick once it's done.
private struct StepMark: View {
    let number: Int
    let state: SetupProgress.StepState

    var body: some View {
        ZStack {
            switch state {
            case .current:
                Circle().fill(.primary)
                Text("\(number)").foregroundStyle(Color(nsColor: .windowBackgroundColor))
            case .later:
                Circle().strokeBorder(.primary.opacity(0.18), lineWidth: 1)
                Text("\(number)").foregroundStyle(.secondary)
            case .done:
                Circle().fill(.green.opacity(0.16))
                Image(systemName: "checkmark").font(.system(size: 10, weight: .bold)).foregroundStyle(.green)
            }
        }
        .font(.system(size: 12, weight: .medium).monospacedDigit())
        .frame(width: 22, height: 22)
        .accessibilityHidden(true)
    }
}

/// The one "do this next" button: solid ink, the window's colour for the label.
struct PrimaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 13, weight: .medium))
            .tracking(-0.13)
            .foregroundStyle(Color(nsColor: .windowBackgroundColor))
            .padding(.horizontal, 14)
            .frame(height: 30)
            .background(.primary, in: .rect(cornerRadius: 7, style: .continuous))
            .opacity(configuration.isPressed ? 0.85 : 1)
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
            .contentShape(.rect)
    }
}

/// A quieter button: raised a step off the window by a fine ring and a crisp drop.
struct SecondaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        let shape = RoundedRectangle(cornerRadius: 7, style: .continuous)
        configuration.label
            .font(.system(size: 13, weight: .medium))
            .tracking(-0.13)
            .padding(.horizontal, 14)
            .frame(height: 30)
            .background {
                shape.fill(Color(nsColor: .controlBackgroundColor))
                    .shadow(color: .black.opacity(0.12), radius: 1, y: 1)
                    .overlay(shape.strokeBorder(.primary.opacity(0.1), lineWidth: 0.5))
            }
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
            .contentShape(.rect)
    }
}
