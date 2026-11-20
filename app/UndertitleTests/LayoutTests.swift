import CoreGraphics
import Testing

@Suite struct CoordinateConversion {
    @Test func `the primary display flips top-left to bottom-left`() {
        let rect = Geometry.appKitRect(fromWindowServer: CGRect(x: 1300, y: 860, width: 382, height: 215), primaryDisplayHeight: 1117)
        #expect(rect == CGRect(x: 1300, y: 42, width: 382, height: 215))
    }

    @Test func `a display above the primary one has negative y going in and y beyond the top coming out`() {
        // The spike saw a hand-dragged window at (1676, −294) on a display above the main one.
        let rect = Geometry.appKitRect(fromWindowServer: CGRect(x: 1676, y: -294, width: 382, height: 215), primaryDisplayHeight: 1117)
        #expect(rect == CGRect(x: 1676, y: 1196, width: 382, height: 215))
    }

    @Test func `a display to the left keeps its negative x`() {
        let rect = Geometry.appKitRect(fromWindowServer: CGRect(x: -1500, y: 300, width: 480, height: 270), primaryDisplayHeight: 1117)
        #expect(rect == CGRect(x: -1500, y: 547, width: 480, height: 270))
    }

    @Test func `a display below the primary one comes out negative`() {
        let rect = Geometry.appKitRect(fromWindowServer: CGRect(x: 100, y: 1300, width: 382, height: 215), primaryDisplayHeight: 1117)
        #expect(rect.minY == -398)
    }
}

@Suite struct LogLabels {
    @Test func `whole numbers, no grouping`() {
        #expect(Geometry.label(382) == "382")
        #expect(Geometry.label(-1500.4) == "-1500")
        #expect(Geometry.label(12345.6) == "12346")
    }

    @Test(arguments: [1e300, -1e300, Double.infinity, -Double.infinity, Double.nan, Double.greatestFiniteMagnitude])
    func `values no Int can hold don't trap`(value: Double) {
        #expect(!Geometry.label(value).isEmpty)
    }
}

@Suite struct StripPlacement {
    @Test func `three sizes`() {
        #expect(TextSize.allCases.map(\.pointSize) == [14, 17, 21])
        #expect(TextSize.allCases.map(\.lineHeight) == [18, 22, 27])
        #expect(TextSize.allCases.map(\.oneRowHeight) == [30, 38, 45])
    }

    @Test func `never wider than 88 percent of the window`() {
        #expect(StripLayout.maxWidth(windowWidth: 382) == 336)
        #expect(StripLayout.maxWidth(windowWidth: 640) == 563)
        for width in stride(from: 160.0, through: 1400, by: 37) {
            #expect(StripLayout.maxWidth(windowWidth: width) <= width * 0.88)
        }
    }

    @Test func `sits 18 points above the foot, centred`() {
        let window = CGRect(x: 1300, y: 42, width: 382, height: 215)
        let strip = StripLayout.frame(glass: CGSize(width: 300, height: 38), over: window)
        #expect(strip == CGRect(x: 1341, y: 60, width: 300, height: 38))
        #expect(strip.midX == window.midX)
        #expect(window.contains(strip))
    }

    @Test func `stays inside a window on a display with negative coordinates`() {
        let window = CGRect(x: -1500, y: 1196, width: 382, height: 215)
        let strip = StripLayout.frame(glass: CGSize(width: StripLayout.maxWidth(windowWidth: 382), height: 60), over: window)
        #expect(window.contains(strip))
        #expect(strip.minY - window.minY == 18)
    }

    @Test func `the inset shrinks in a very short window`() {
        #expect(StripLayout.footInset(windowHeight: 215) == 18)
        #expect(StripLayout.footInset(windowHeight: 90) == 9)
    }

    @Test func `one row is a pill, more rows get a fixed radius`() {
        #expect(StripLayout.cornerRadius(height: 38, size: .medium) == 19)
        #expect(StripLayout.cornerRadius(height: 60, size: .medium) == 18)
        #expect(StripLayout.cornerRadius(height: 30, size: .small) == 15)
        #expect(StripLayout.cornerRadius(height: 72, size: .large) == 22)
    }

    @Test func `grows by one line height per row`() {
        // Two rows of medium text: 2 × 22 + 2 × 8.
        let twoRows = 2 * TextSize.medium.lineHeight + 2 * TextSize.medium.padding.height
        #expect(twoRows == 60)
        #expect(StripLayout.cornerRadius(height: twoRows, size: .medium) == TextSize.medium.multiRowRadius)
    }
}

@Suite struct DisplayText {
    @Test func `exactly the player's line`() {
        #expect(StripLayout.displayText(for: "The last train leaves at ten past two.") == "The last train leaves at ten past two.")
    }

    @Test func `the player's row break is kept`() {
        #expect(StripLayout.displayText(for: "— Did you hear that?\n— It’s only the rain.") == "— Did you hear that?\n— It’s only the rain.")
    }

    @Test(arguments: ["", " ", "\n", " \n \n"])
    func `nothing to show means no strip`(line: String) {
        #expect(StripLayout.displayText(for: line) == nil)
    }

    @Test func `blank rows and stray spaces are dropped`() {
        #expect(StripLayout.displayText(for: "  [rain against the window] \n\n") == "[rain against the window]")
    }
}

@Suite struct Polling {
    @Test func `slow at rest`() {
        #expect(!PollPolicy.wantsDisplayRate(sinceLastChange: nil, pointerInside: false, buttonDown: false))
        #expect(!PollPolicy.wantsDisplayRate(sinceLastChange: .seconds(5), pointerInside: true, buttonDown: false))
        #expect(!PollPolicy.wantsDisplayRate(sinceLastChange: .seconds(5), pointerInside: false, buttonDown: true))
    }

    @Test func `display rate while the frame is changing, and for 300 ms after`() {
        #expect(PollPolicy.wantsDisplayRate(sinceLastChange: .zero, pointerInside: false, buttonDown: false))
        #expect(PollPolicy.wantsDisplayRate(sinceLastChange: .milliseconds(299), pointerInside: false, buttonDown: false))
        #expect(!PollPolicy.wantsDisplayRate(sinceLastChange: .milliseconds(300), pointerInside: false, buttonDown: false))
    }

    @Test func `display rate while a button is down over the window`() {
        #expect(PollPolicy.wantsDisplayRate(sinceLastChange: .seconds(5), pointerInside: true, buttonDown: true))
    }
}
