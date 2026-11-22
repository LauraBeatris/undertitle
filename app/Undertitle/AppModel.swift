import AppKit
import Observation
import os

/// The whole app: the socket on one side, the strip on the other, and the two settings.
@Observable
final class AppModel {
    var isEnabled: Bool {
        didSet {
            UserDefaults.standard.set(isEnabled, forKey: Keys.isEnabled)
            refresh()
        }
    }

    var textSize: TextSize {
        didSet {
            UserDefaults.standard.set(textSize.rawValue, forKey: Keys.textSize)
            refresh()
        }
    }

    // What the menu reports.
    private(set) var isExtensionConnected = false
    private(set) var isVideoFloating = false
    private(set) var isWindowFound = false
    private(set) var isShowingLine = false
    private(set) var browserName: String?

    // Setting up.
    private(set) var setup: SetupProgress {
        didSet {
            UserDefaults.standard.set(setup.hasConnectedExtension, forKey: Keys.extensionConnected)
            UserDefaults.standard.set(setup.hasShownLine, forKey: Keys.lineShown)
        }
    }
    private(set) var opensAtLogin = LoginItem.isEnabled
    var extensionStatus: ExtensionStatus { ExtensionStatus(isConnected: isExtensionConnected, setup: setup) }
    /// The browser links open in, which decides the pop-out tip.
    let defaultBrowserID: String? = NSWorkspace.shared.urlForApplication(toOpen: URL(string: "https://undertitle.app")!)
        .flatMap { Bundle(url: $0)?.bundleIdentifier }

    @ObservationIgnored private let setupWindow = AppWindow(title: "Set up Undertitle")
    @ObservationIgnored private let settingsWindow = AppWindow(title: "Undertitle Settings")
    @ObservationIgnored private var hub = Hub()
    @ObservationIgnored private let server = SubtitleServer()
    @ObservationIgnored private let tracker = PiPTracker()
    @ObservationIgnored private let strip = StripController()
    @ObservationIgnored private var expiry: Task<Void, Never>?
    @ObservationIgnored private let log = Logger(subsystem: Log.subsystem, category: "frames")

    private enum Keys {
        static let isEnabled = "isEnabled"
        static let textSize = "textSize"
        static let extensionConnected = "setup.extensionConnected"
        static let lineShown = "setup.lineShown"
        static let setupSeen = "setup.seen"
    }

    init() {
        let defaults = UserDefaults.standard
        isEnabled = defaults.object(forKey: Keys.isEnabled) as? Bool ?? true
        textSize = defaults.string(forKey: Keys.textSize).flatMap(TextSize.init) ?? .medium
        setup = SetupProgress(
            hasConnectedExtension: defaults.bool(forKey: Keys.extensionConnected),
            hasShownLine: defaults.bool(forKey: Keys.lineShown)
        )

        server.onEvent = { [weak self] in self?.handle($0) }
        tracker.onChange = { [weak self] _ in self?.refresh() }
        tracker.onClickInside = { [weak self] in self?.strip.reassertOrder() }
        setupWindow.onClose = { UserDefaults.standard.set(true, forKey: Keys.setupSeen) }
        server.start()

        // The window opens by itself only until the person has closed it once. After that the
        // menu offers it while setup is unfinished, so a launch at login never pops it up.
        NotificationCenter.default.addObserver(forName: NSApplication.didFinishLaunchingNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self, !self.setup.isComplete, !UserDefaults.standard.bool(forKey: Keys.setupSeen) else { return }
                self.showSetup()
            }
        }
    }

    // MARK: - Setup

    func showSetup() {
        setupWindow.show {
            SetupView(model: self) { [weak self] in self?.setupWindow.close() }
        }
    }

    // MARK: - Settings

    func showSettings() {
        settingsWindow.show { SettingsView(model: self) }
    }

    func setOpensAtLogin(_ isOn: Bool) {
        do {
            try LoginItem.set(isOn)
        } catch {
            Logger(subsystem: Log.subsystem, category: "setup").error("Open at login: \(error.localizedDescription, privacy: .public)")
        }
        opensAtLogin = LoginItem.isEnabled
    }

    /// The person can change it in System Settings too.
    func refreshLoginItem() {
        opensAtLogin = LoginItem.isEnabled
    }

    // MARK: - Socket

    private func handle(_ event: SubtitleServer.Event) {
        let now = ContinuousClock.now
        switch event {
        case .opened(let id):
            hub.connected(id, at: now)
        case .closed(let id):
            hub.disconnected(id)
        case .text(let id, let text):
            if let frame = IncomingFrame.decode(text) {
                log.debug("#\(id.rawValue, privacy: .public) \(Self.summary(of: frame), privacy: .public)")
                if let reply = hub.received(frame, from: id, at: now) {
                    server.send(reply, to: id)
                }
            } else {
                hub.heard(from: id, at: now)
            }
        }
        scheduleExpiry()
        refresh()
    }

    /// One sleeping task for the 45 s rule, re-armed whenever a frame arrives.
    private func scheduleExpiry() {
        expiry?.cancel()
        guard let deadline = hub.nextDeadline else { return }
        expiry = Task { [weak self] in
            try? await Task.sleep(until: deadline)
            guard !Task.isCancelled, let self else { return }
            for id in self.hub.expire(at: .now) {
                self.log.notice("#\(id.rawValue, privacy: .public) went quiet; closing it")
                self.server.close(id)
            }
            self.scheduleExpiry()
            self.refresh()
        }
    }

    // MARK: - Strip

    /// Brings the tracker and the strip in line with what the socket and the settings say.
    private func refresh() {
        isExtensionConnected = hub.isExtensionConnected
        if isExtensionConnected, !setup.hasConnectedExtension { setup.hasConnectedExtension = true }

        guard isEnabled, case .floating(let size, let line) = hub.presentation else {
            if case .floating = hub.presentation { isVideoFloating = true } else { isVideoFloating = false }
            tracker.stop()
            strip.update(window: nil, line: nil, size: textSize)
            isWindowFound = false
            isShowingLine = false
            return
        }

        isVideoFloating = true
        tracker.start(expectedSize: size)
        let window = tracker.current
        strip.update(window: window, line: StripLayout.displayText(for: line), size: textSize)
        isWindowFound = window != nil
        isShowingLine = strip.isShowingLine
        if isShowingLine, !setup.hasShownLine { setup.hasShownLine = true }
        if let window { browserName = window.ownerName }
    }

    /// Never the subtitle text itself: lines stay out of the log.
    private static func summary(of frame: IncomingFrame) -> String {
        switch frame {
        case .hello(let version, let build): "hello protocol=\(version ?? 0) extension=\(build ?? "?")"
        case .pip(let active, let size): "pip active=\(active) size=\(size.map { "\(Geometry.label($0.width))x\(Geometry.label($0.height))" } ?? "-")"
        case .line(let text, _): "line chars=\(text.count)"
        case .ping: "ping"
        }
    }
}
