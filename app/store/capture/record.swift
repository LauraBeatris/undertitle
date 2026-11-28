// Records the App Preview: a real screen recording of only the throwaway Chrome's windows and
// Undertitle's windows, over a plain background, so the rest of the screen stays out of it.
//
//   swift record.swift <out.mov> <seconds> <x> <y> <w> <h> <pid>...
//
// x y w h is the region in screen points (top left origin). The output is that region at 1.5×
// (a 1280×720 pt region becomes 1920×1080 px), H.264, up to 60 fps; preview.sh re-encodes it
// to App Store spec. Windows the apps open later (the floating video, the strip) are included.
// The terminal needs Screen Recording permission.
import AVFoundation
import AppKit
import ScreenCaptureKit

let a = CommandLine.arguments.dropFirst().map { $0 }
guard a.count >= 7, let seconds = Double(a[1]),
      let x = Double(a[2]), let y = Double(a[3]), let w = Double(a[4]), let h = Double(a[5]) else {
    FileHandle.standardError.write(Data("usage: record.swift <out.mov> <seconds> <x> <y> <w> <h> <pid>...\n".utf8))
    exit(1)
}
let out = URL(fileURLWithPath: a[0])
let pids = Set(a[6...].compactMap { pid_t($0) })
try? FileManager.default.removeItem(at: out)

let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: false)
let apps = content.applications.filter { pids.contains($0.processID) }
guard apps.count == pids.count else { fatalError("not every pid is a running app: \(pids) vs \(apps.map(\.processID))") }
guard let display = content.displays.first else { fatalError("no display") }

let filter = SCContentFilter(display: display, including: apps, exceptingWindows: [])
let config = SCStreamConfiguration()
config.sourceRect = CGRect(x: x, y: y, width: w, height: h)
config.width = Int(w * 1.5)
config.height = Int(h * 1.5)
config.minimumFrameInterval = CMTime(value: 1, timescale: 60)
config.showsCursor = true
// The site's background. The configuration doesn't retain the colour, so this one is held for
// the whole run (a temporary is freed before capture starts, and SCStream crashes on it).
let background = CGColor(red: 0xEC / 255, green: 0xEE / 255, blue: 0xF0 / 255, alpha: 1)
config.backgroundColor = background
config.capturesAudio = false
config.queueDepth = 8

let recording = SCRecordingOutputConfiguration()
recording.outputURL = out
recording.outputFileType = .mov
recording.videoCodecType = .h264

final class Delegate: NSObject, SCRecordingOutputDelegate, SCStreamOutput {
    func recordingOutputDidStartRecording(_ recordingOutput: SCRecordingOutput) { print("recording") }
    func recordingOutput(_ recordingOutput: SCRecordingOutput, didFailWithError error: Error) { print("failed: \(error)"); exit(1) }
    func recordingOutputDidFinishRecording(_ recordingOutput: SCRecordingOutput) { print("finished") }
    func stream(_ stream: SCStream, didOutputSampleBuffer sampleBuffer: CMSampleBuffer, of type: SCStreamOutputType) {}
}
let delegate = Delegate()
let stream = SCStream(filter: filter, configuration: config, delegate: nil)
// A screen output keeps the stream delivering frames; the recording output writes the file.
try stream.addStreamOutput(delegate, type: .screen, sampleHandlerQueue: .global())
let output = SCRecordingOutput(configuration: recording, delegate: delegate)
try stream.addRecordingOutput(output)
try await stream.startCapture()
try await Task.sleep(for: .seconds(seconds))
try await stream.stopCapture()
try await Task.sleep(for: .seconds(1))
print("wrote \(out.path)")
withExtendedLifetime((background, delegate, output, stream)) {}
