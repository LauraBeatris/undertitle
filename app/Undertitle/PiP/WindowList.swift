import AppKit
import CoreGraphics

/// Reads the window server's list. None of this needs Screen Recording or Accessibility:
/// only window titles are withheld without them, and we never read titles.
nonisolated enum WindowList {
    /// Every on-screen window, front to back.
    static func onScreen() -> [WindowSnapshot] {
        let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID)
        return (list as? [[String: Any]] ?? []).compactMap(WindowSnapshot.init)
    }

    /// One window by id: the cheap call, for tracking a window we already found.
    static func window(_ id: UInt32) -> WindowSnapshot? {
        var ids: [UnsafeRawPointer?] = [UnsafeRawPointer(bitPattern: UInt(id))]
        guard let array = CFArrayCreate(nil, &ids, 1, nil),
              let list = CGWindowListCreateDescriptionFromArray(array) as? [[String: Any]]
        else { return nil }
        return list.first.flatMap(WindowSnapshot.init)
    }
}

extension WindowSnapshot {
    nonisolated init?(_ info: [String: Any]) {
        guard let id = info[kCGWindowNumber as String] as? UInt32,
              let pid = info[kCGWindowOwnerPID as String] as? Int32,
              let layer = info[kCGWindowLayer as String] as? Int,
              let bounds = info[kCGWindowBounds as String] as? NSDictionary,
              let frame = CGRect(dictionaryRepresentation: bounds)
        else { return nil }
        self.init(
            id: id,
            pid: pid,
            ownerName: info[kCGWindowOwnerName as String] as? String ?? "",
            layer: layer,
            frame: frame,
            alpha: info[kCGWindowAlpha as String] as? Double ?? 1,
            isOnScreen: info[kCGWindowIsOnscreen as String] as? Bool ?? false
        )
    }
}
