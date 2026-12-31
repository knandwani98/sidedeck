import ExpoModulesCore

public class SideDeckLinkModule: Module {
  private let session = SideDeckLinkSession()

  public func definition() -> ModuleDefinition {
    Name("SideDeckLink")

    AsyncFunction("connect") { (pairingJSON: String, deviceId: String) in
      try await self.session.connect(pairingJSON: pairingJSON, deviceId: deviceId)
    }

    AsyncFunction("mute") {
      try await self.session.mute()
    }

    Function("disconnect") {
      self.session.disconnect()
    }
  }
}
