// Captures the real app's windows for the store screenshots, and nothing else on screen.
// ScreenCaptureKit composites only the windows asked for, on a transparent background, so
// the desktop, the menu bar and every other app stay out of the picture.
//
//   swift grab.swift list                       Chrome's and Undertitle's windows
//   swift grab.swift pip <out.png>              the floating video and the strip over it
//   swift grab.swift window <title> <out.png>   one of Undertitle's windows, with its shadow
//   swift grab.swift menu <out.png>             Undertitle's open menu bar menu
//
// The terminal running it needs Screen Recording permission.
import AppKit
import ScreenCaptureKit
import UniformTypeIdentifiers

let chrome = "com.google.Chrome"
let undertitle = "app.undertitle.Undertitle"
let args = CommandLine.arguments.dropFirst().map { $0 }
let scale = NSScreen.main?.backingScaleFactor ?? 2

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

/// One line capture.sh collects into raw/sizes.js: the window's frame and the image, in points.
func meta(_ path: String, _ frame: CGRect, _ image: CGImage) {
    let name = URL(fileURLWithPath: path).deletingPathExtension().lastPathComponent
    print("meta \(name) \(Int(frame.width)) \(Int(frame.height)) \(Int(CGFloat(image.width) / scale)) \(Int(CGFloat(image.height) / scale))")
}

func write(_ image: CGImage, to path: String) {
    let url = URL(fileURLWithPath: path)
    guard let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { fail("can't write \(path)") }
    CGImageDestinationAddImage(dest, image, nil)
    CGImageDestinationFinalize(dest)
    print("wrote \(path) \(image.width)x\(image.height)")
}

func describe(_ w: SCWindow) -> String {
    let f = w.frame
    return "\(w.windowID)\t\(w.owningApplication?.bundleIdentifier ?? "?")\tlayer \(w.windowLayer)\t\(Int(f.minX)),\(Int(f.minY)) \(Int(f.width))x\(Int(f.height))\t\(w.isOnScreen ? "on" : "off")\t\(w.title ?? "")"
}

func shot(_ filter: SCContentFilter, rect: CGRect? = nil, shadow: Bool = true) async throws -> CGImage {
    let config = SCStreamConfiguration()
    let size = rect?.size ?? filter.contentRect.size
    if let rect { config.sourceRect = rect }
    config.width = Int(size.width * scale)
    config.height = Int(size.height * scale)
    config.scalesToFit = false
    config.showsCursor = false
    config.backgroundColor = .clear
    config.ignoreShadowsSingleWindow = !shadow
    config.ignoreShadowsDisplay = !shadow
    config.pixelFormat = kCVPixelFormatType_32BGRA
    return try await SCScreenshotManager.captureImage(contentFilter: filter, configuration: config)
}

func post(_ type: CGEventType, _ p: CGPoint) {
    CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: p, mouseButton: .left)?.post(tap: .cghidEventTap)
}

/// Moves the pointer from one point to another over `seconds`, eased in and out, at 120 Hz.
func glide(_ type: CGEventType, _ from: CGPoint, _ to: CGPoint, _ seconds: Double) {
    let steps = max(10, Int(seconds * 120))
    for i in 1...steps {
        let t = Double(i) / Double(steps)
        let k = CGFloat(t < 0.5 ? 4 * t * t * t : 1 - pow(-2 * t + 2, 3) / 2)
        post(type, CGPoint(x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k))
        usleep(useconds_t(seconds / Double(steps) * 1_000_000))
    }
}

let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: true)
let ours = content.windows.filter { [chrome, undertitle].contains($0.owningApplication?.bundleIdentifier) }

switch args.first {
case "list":
    ours.forEach { print(describe($0)) }

case "pip":
    guard args.count == 2 else { fail("usage: pip <out.png>") }
    // Chrome's picture-in-picture window floats above normal windows and has no title bar.
    guard let pip = ours.filter({ $0.owningApplication?.bundleIdentifier == chrome && $0.windowLayer > 0 && $0.frame.width < 1400 })
        .max(by: { $0.frame.width < $1.frame.width }) else { fail("no picture-in-picture window") }
    let strips = ours.filter { $0.owningApplication?.bundleIdentifier == undertitle && $0.frame.intersects(pip.frame) && $0.windowLayer > 0 }
    guard !strips.isEmpty else { fail("no strip over the floating video") }
    guard let display = content.displays.first(where: { $0.frame.intersects(pip.frame) }) else { fail("no display") }
    let filter = SCContentFilter(display: display, including: [pip] + strips)
    // Room for the window's shadow, in the display's own coordinates.
    let margin: CGFloat = 60
    let local = pip.frame.offsetBy(dx: -display.frame.minX, dy: -display.frame.minY).insetBy(dx: -margin, dy: -margin)
    let image = try await shot(filter, rect: local)
    write(image, to: args[1])
    meta(args[1], pip.frame, image)

case "window":
    guard args.count == 3 else { fail("usage: window <title> <out.png>") }
    guard let w = ours.first(where: { $0.owningApplication?.bundleIdentifier == undertitle && ($0.title ?? "").localizedCaseInsensitiveContains(args[1]) })
    else { fail("no Undertitle window titled \(args[1])") }
    let image = try await shot(SCContentFilter(desktopIndependentWindow: w))
    write(image, to: args[2])
    meta(args[2], w.frame, image)

case "menu":
    guard args.count == 2 else { fail("usage: menu <out.png>") }
    // The menu bar extra's window is the tall untitled one; the status item itself is short.
    guard let w = ours.filter({ $0.owningApplication?.bundleIdentifier == undertitle && $0.frame.height > 100 && ($0.title ?? "").isEmpty && $0.frame.width < 400 })
        .max(by: { $0.frame.height < $1.frame.height }) else { fail("no open menu") }
    let image = try await shot(SCContentFilter(desktopIndependentWindow: w))
    write(image, to: args[1])
    meta(args[1], w.frame, image)

case "drag":
    // Drags with the real pointer, in screen points from the top left: from a window's corner
    // to resize it, from its middle to move it. The browser won't size its floating window any
    // other way. Optional: how long the drag takes, eased (for the App Preview). Needs
    // Accessibility permission for the terminal.
    guard args.count >= 5, let v = Optional(args[1...4].compactMap { Double($0) }), v.count == 4 else { fail("usage: drag x1 y1 x2 y2 [seconds]") }
    let from = CGPoint(x: v[0], y: v[1]), to = CGPoint(x: v[2], y: v[3])
    let seconds = args.count > 5 ? Double(args[5]) ?? 0.5 : 0.5
    post(.mouseMoved, from); usleep(150_000)
    post(.leftMouseDown, from); usleep(150_000)
    glide(.leftMouseDragged, from, to, seconds)
    post(.leftMouseUp, to); usleep(150_000)
    // Park the pointer away from the window, so the strip isn't faded under it.
    post(.mouseMoved, CGPoint(x: 8, y: 400))
    print("dragged \(from) → \(to)")

case "move":
    // Glides the pointer from x1 y1 to x2 y2 without a button down: over the floating window,
    // the strip fades. Use 8 400 as the end to park it off the stage.
    guard args.count >= 5, let v = Optional(args[1...4].compactMap { Double($0) }), v.count == 4 else { fail("usage: move x1 y1 x2 y2 [seconds]") }
    glide(.mouseMoved, CGPoint(x: v[0], y: v[1]), CGPoint(x: v[2], y: v[3]), args.count > 5 ? Double(args[5]) ?? 0.5 : 0.5)
    print("moved")

case "click":
    guard args.count == 3, let x = Double(args[1]), let y = Double(args[2]) else { fail("usage: click x y") }
    for type in [CGEventType.leftMouseDown, .leftMouseUp] {
        CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: CGPoint(x: x, y: y), mouseButton: .left)?.post(tap: .cghidEventTap)
        usleep(80_000)
    }
    print("clicked \(x),\(y)")

case "frame":
    // Prints a window's frame as "x y w h": pip, or an Undertitle window by title.
    guard args.count == 2 else { fail("usage: frame pip|<title>") }
    let w = args[1] == "pip"
        ? ours.first { $0.owningApplication?.bundleIdentifier == chrome && $0.windowLayer > 0 }
        : ours.first { ($0.title ?? "").localizedCaseInsensitiveContains(args[1]) }
    guard let f = w?.frame else { fail("no window \(args[1])") }
    print(Int(f.minX), Int(f.minY), Int(f.width), Int(f.height))

case "statusitem":
    // Prints where Undertitle's menu bar glyph is, to click it open.
    guard let w = ours.first(where: { $0.owningApplication?.bundleIdentifier == undertitle && $0.windowLayer > 20 && $0.frame.height < 40 })
    else { fail("no status item") }
    print(Int(w.frame.midX), Int(w.frame.midY))

default:
    fail("usage: grab.swift list | pip <out> | window <title> <out> | menu <out> | drag x1 y1 x2 y2 [s] | move x1 y1 x2 y2 [s] | click x y | frame pip|<title> | statusitem")
}
