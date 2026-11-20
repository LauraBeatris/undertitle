import CoreGraphics
import Testing

@Suite struct HubRules {
    let start = ContinuousClock.now
    let a = ConnectionID(rawValue: 1)
    let b = ConnectionID(rawValue: 2)
    let size = CGSize(width: 382, height: 215)

    func at(_ seconds: Double) -> ContinuousClock.Instant { start + .seconds(seconds) }

    /// A hub with `a` connected and its video floating.
    func floatingHub() -> Hub {
        var hub = Hub()
        hub.connected(a, at: start)
        _ = hub.received(.hello(protocolVersion: 1, extensionVersion: "0.1.0"), from: a, at: start)
        _ = hub.received(.pip(active: true, size: size), from: a, at: start)
        return hub
    }

    @Test func `hello gets welcome and ping gets pong`() {
        var hub = Hub()
        hub.connected(a, at: start)
        #expect(hub.received(.hello(protocolVersion: 1, extensionVersion: "0.1.0"), from: a, at: start) == .welcome)
        #expect(hub.received(.ping, from: a, at: start) == .pong)
        #expect(hub.presentation == .idle)
        #expect(hub.isExtensionConnected)
    }

    @Test func `a line shows while the video floats`() {
        var hub = floatingHub()
        #expect(hub.presentation == .floating(size: size, line: ""))
        _ = hub.received(.line(text: "You kept the ticket?", time: 12), from: a, at: at(1))
        #expect(hub.presentation == .floating(size: size, line: "You kept the ticket?"))
        _ = hub.received(.line(text: "", time: 14), from: a, at: at(3))
        #expect(hub.presentation == .floating(size: size, line: ""))
    }

    @Test func `a line outside picture-in-picture is ignored`() {
        var hub = Hub()
        hub.connected(a, at: start)
        _ = hub.received(.line(text: "Who's there?", time: 1), from: a, at: start)
        #expect(hub.presentation == .idle)
        _ = hub.received(.pip(active: true, size: size), from: a, at: at(1))
        #expect(hub.presentation == .floating(size: size, line: ""))
    }

    @Test func `pip false hides and forgets the line`() {
        var hub = floatingHub()
        _ = hub.received(.line(text: "Who's there?", time: 1), from: a, at: at(1))
        _ = hub.received(.pip(active: false, size: nil), from: a, at: at(2))
        #expect(hub.presentation == .idle)
        _ = hub.received(.pip(active: true, size: size), from: a, at: at(3))
        #expect(hub.presentation == .floating(size: size, line: ""))
    }

    @Test func `a resize keeps the line`() {
        var hub = floatingHub()
        _ = hub.received(.line(text: "Who's there?", time: 1), from: a, at: at(1))
        let bigger = CGSize(width: 640, height: 360)
        _ = hub.received(.pip(active: true, size: bigger), from: a, at: at(2))
        #expect(hub.presentation == .floating(size: bigger, line: "Who's there?"))
    }

    @Test func `closing the socket hides`() {
        var hub = floatingHub()
        hub.disconnected(a)
        #expect(hub.presentation == .idle)
        #expect(!hub.isExtensionConnected)
    }

    @Test func `the latest pip wins, and the earlier one returns when it ends`() {
        var hub = floatingHub()
        _ = hub.received(.line(text: "from a", time: 1), from: a, at: at(1))
        hub.connected(b, at: at(2))
        let other = CGSize(width: 480, height: 270)
        _ = hub.received(.pip(active: true, size: other), from: b, at: at(2))
        _ = hub.received(.line(text: "from b", time: 1), from: b, at: at(3))
        #expect(hub.presentation == .floating(size: other, line: "from b"))
        // The loser's lines don't leak through.
        _ = hub.received(.line(text: "still a", time: 2), from: a, at: at(4))
        #expect(hub.presentation == .floating(size: other, line: "from b"))
        hub.disconnected(b)
        #expect(hub.presentation == .floating(size: size, line: "still a"))
    }

    @Test func `45 seconds of silence drops the peer`() {
        var hub = floatingHub()
        _ = hub.received(.line(text: "Who's there?", time: 1), from: a, at: at(5))
        #expect(hub.nextDeadline == at(50))
        #expect(hub.expire(at: at(49.9)).isEmpty)
        #expect(hub.presentation != .idle)
        #expect(hub.expire(at: at(50)) == [a])
        #expect(hub.presentation == .idle)
        #expect(!hub.isExtensionConnected)
        #expect(hub.nextDeadline == nil)
    }

    @Test func `pings keep a quiet scene alive`() {
        var hub = floatingHub()
        for tick in stride(from: 20.0, through: 200, by: 20) {
            _ = hub.received(.ping, from: a, at: at(tick))
            #expect(hub.expire(at: at(tick + 19)).isEmpty)
        }
        #expect(hub.presentation == .floating(size: size, line: ""))
    }

    @Test func `a frame we don't understand still counts as a sign of life`() {
        var hub = floatingHub()
        hub.heard(from: a, at: at(40))
        #expect(hub.expire(at: at(50)).isEmpty)
        #expect(hub.expire(at: at(85)) == [a])
    }

    @Test func `only the silent peer is dropped`() {
        var hub = floatingHub()
        hub.connected(b, at: at(30))
        #expect(hub.expire(at: at(46)) == [a])
        #expect(hub.isExtensionConnected)
    }

    @Test func `frames from an unknown connection do nothing`() {
        var hub = Hub()
        #expect(hub.received(.hello(protocolVersion: 1, extensionVersion: nil), from: a, at: start) == nil)
        _ = hub.received(.pip(active: true, size: size), from: a, at: start)
        #expect(hub.presentation == .idle)
    }
}
