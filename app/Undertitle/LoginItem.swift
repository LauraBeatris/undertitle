import ServiceManagement

/// Opening at login, through the system's login items. Off until the person turns it on.
enum LoginItem {
    static var isEnabled: Bool { SMAppService.mainApp.status == .enabled }

    /// Asks the system to open the app at login, or to stop. If macOS wants the person to
    /// approve it first, opens the Login Items settings where they can.
    static func set(_ isOn: Bool) throws {
        if isOn {
            try SMAppService.mainApp.register()
            if SMAppService.mainApp.status == .requiresApproval {
                SMAppService.openSystemSettingsLoginItems()
            }
        } else {
            try SMAppService.mainApp.unregister()
        }
    }
}
