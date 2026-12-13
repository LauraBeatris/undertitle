import CoreGraphics
import Testing

@Suite struct FrameDecoding {
    @Test func hello() {
        #expect(IncomingFrame.decode(#"{"type":"hello","protocol":1,"extension":"0.1.0"}"#)
            == .hello(protocolVersion: 1, extensionVersion: "0.1.0"))
    }

    @Test func `pip active carries the window size`() {
        #expect(IncomingFrame.decode(#"{"type":"pip","active":true,"width":382,"height":215}"#)
            == .pip(active: true, size: CGSize(width: 382, height: 215)))
    }

    @Test func `pip active without a size is still active`() {
        #expect(IncomingFrame.decode(#"{"type":"pip","active":true}"#) == .pip(active: true, size: nil))
        #expect(IncomingFrame.decode(#"{"type":"pip","active":true,"width":0,"height":0}"#) == .pip(active: true, size: nil))
    }

    @Test(arguments: [
        #"{"type":"pip","active":true,"width":1e300,"height":215}"#,
        #"{"type":"pip","active":true,"width":382,"height":1e19}"#,
        #"{"type":"pip","active":true,"width":9223372036854775808,"height":215}"#,
        #"{"type":"pip","active":true,"width":-382,"height":215}"#,
        #"{"type":"pip","active":true,"width":20001,"height":215}"#,
        #"{"type":"pip","active":true,"width":0.5,"height":215}"#,
    ])
    func `an absurd size is dropped, and the video still floats`(json: String) {
        #expect(IncomingFrame.decode(json) == .pip(active: true, size: nil))
    }

    @Test func `pip inactive`() {
        #expect(IncomingFrame.decode(#"{"type":"pip","active":false}"#) == .pip(active: false, size: nil))
    }

    @Test func `line keeps the player's row break`() {
        let frame = IncomingFrame.decode(#"{"type":"line","text":"— Did you hear that?\n— It’s only the rain.","t":1234.56}"#)
        #expect(frame == .line(text: "— Did you hear that?\n— It’s only the rain.", time: 1234.56))
    }

    @Test func `an empty line clears`() {
        #expect(IncomingFrame.decode(#"{"type":"line","text":"","t":2}"#) == .line(text: "", time: 2))
    }

    @Test func ping() {
        #expect(IncomingFrame.decode(#"{"type":"ping"}"#) == .ping)
    }

    @Test func `unknown fields are ignored`() {
        #expect(IncomingFrame.decode(#"{"type":"ping","later":{"a":[1,2]},"n":3}"#) == .ping)
    }

    @Test(arguments: [
        #"{"type":"cue","text":"from a later protocol"}"#,
        #"{"type":"pip"}"#,
        #"{"type":"line"}"#,
        #"{"text":"no type"}"#,
        #"["type","ping"]"#,
        "not json",
        "",
    ])
    func `unknown and malformed frames are ignored`(json: String) {
        #expect(IncomingFrame.decode(json) == nil)
    }

    @Test func replies() {
        #expect(OutgoingFrame.welcome.json == #"{"type":"welcome","protocol":1,"app":"\#(ProtocolV1.appVersion)"}"#)
        #expect(!ProtocolV1.appVersion.isEmpty)
        #expect(OutgoingFrame.pong.json == #"{"type":"pong"}"#)
    }
}

@Suite struct Origins {
    @Test(arguments: ["chrome-extension://abcdefghijklmnopabcdefghijklmnop", "chrome-extension://test", "Chrome-Extension://test"])
    func `extensions are let in`(origin: String) {
        #expect(OriginPolicy.allows(origin))
    }

    @Test(arguments: ["https://example.com", "http://localhost:3000", "http://127.0.0.1:38917", "null", "", "https://chrome-extension://x"])
    func `web pages are kept out`(origin: String) {
        #expect(!OriginPolicy.allows(origin))
    }

    @Test func `no origin at all is kept out`() {
        #expect(!OriginPolicy.allows(nil))
    }
}
