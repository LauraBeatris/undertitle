import Testing

@Suite struct ExtensionStatusInSettings {
    @Test func `a fresh install has not added it yet`() {
        #expect(ExtensionStatus(isConnected: false, setup: SetupProgress()) == .notAdded)
    }

    @Test func `checking in now is connected`() {
        #expect(ExtensionStatus(isConnected: true, setup: SetupProgress()) == .connected)
        #expect(ExtensionStatus(isConnected: true, setup: SetupProgress(hasConnectedExtension: true)) == .connected)
    }

    @Test func `seen before but quiet now is away, not missing`() {
        #expect(ExtensionStatus(isConnected: false, setup: SetupProgress(hasConnectedExtension: true)) == .away)
    }

    @Test func `a line on the strip counts as seen`() {
        #expect(ExtensionStatus(isConnected: false, setup: SetupProgress(hasShownLine: true)) == .away)
    }
}
