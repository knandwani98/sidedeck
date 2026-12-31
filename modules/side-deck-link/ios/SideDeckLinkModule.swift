import ExpoModulesCore

public class SideDeckLinkModule: Module {
  private let session = SideDeckLinkSession()

  public func definition() -> ModuleDefinition {
    Name("SideDeckLink")

    Events("onState", "onDeck")

    OnCreate {
      self.session.onState = { [weak self] state in
        self?.sendEvent("onState", state)
      }
      self.session.onDeck = { [weak self] buttons in
        self?.sendEvent("onDeck", ["buttons": buttons])
      }
    }

    AsyncFunction("connect") { (pairingJSON: String, deviceId: String) in
      try await self.session.connect(pairingJSON: pairingJSON, deviceId: deviceId)
    }

    AsyncFunction("press") { (buttonId: String) in
      try await self.session.press(buttonId: buttonId)
    }

    AsyncFunction("setValue") { (control: String, value: Double) in
      try await self.session.setValue(control: control, value: value)
    }

    AsyncFunction("mute") {
      try await self.session.press(buttonId: "mute")
    }

    Function("disconnect") {
      self.session.disconnect()
    }
  }
}
