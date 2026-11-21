import Testing

@Suite struct Setup {
    @Test func `a fresh install starts on the extension, with floating still to come`() {
        let progress = SetupProgress()
        #expect(progress.extensionStep == .current)
        #expect(progress.floatStep == .later)
        #expect(!progress.isComplete)
    }

    @Test func `once the extension has said hello, floating is next`() {
        let progress = SetupProgress(hasConnectedExtension: true)
        #expect(progress.extensionStep == .done)
        #expect(progress.floatStep == .current)
        #expect(!progress.isComplete)
    }

    @Test func `the first line finishes setup`() {
        let progress = SetupProgress(hasConnectedExtension: true, hasShownLine: true)
        #expect(progress.extensionStep == .done)
        #expect(progress.floatStep == .done)
        #expect(progress.isComplete)
    }

    @Test func `a line counts for the extension too`() {
        // Can't happen today, but a line is the stronger proof: it needs the extension.
        let progress = SetupProgress(hasShownLine: true)
        #expect(progress.extensionStep == .done)
        #expect(progress.isComplete)
    }
}

@Suite struct PopOutTips {
    @Test func `dia floats the video when you switch tabs`() {
        #expect(PopOutTip.forBrowser(bundleID: "company.thebrowser.dia") == .switchTabs)
        #expect(PopOutTip.forBrowser(bundleID: "company.thebrowser.dia.beta") == .switchTabs)
    }

    @Test func `other browsers use the button`() {
        #expect(PopOutTip.forBrowser(bundleID: "com.google.Chrome") == .button)
        #expect(PopOutTip.forBrowser(bundleID: "company.thebrowser.Browser") == .button)
        #expect(PopOutTip.forBrowser(bundleID: "company.thebrowser.diamond") == .button)
        #expect(PopOutTip.forBrowser(bundleID: nil) == .button)
    }
}
