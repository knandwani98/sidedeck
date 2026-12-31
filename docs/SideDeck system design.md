# SideDeck: system design

Prepared for Kushal · 31 December 2026

## Scope

SideDeck, for iPhone and iPad, turns the device into a control deck for a Mac over local Wi-Fi. The Mac app, SideDeck Companion, is a direct download from the landing page. In this design, iPhone also means iPad. There is no server and no account. The goal is learning and a portfolio piece.

**In v1.0:** QR pairing, a 5 × 3 grid with multiple pages, volume and brightness, open app or URL, keyboard shortcuts, Apple Shortcuts, multi-actions, a Mac editor and a lifetime Pro unlock.

**Later:** OBS, multiple profiles, scripts, the dial and third-party plugins.

**Targets to measure:** tap to action in under 100 ms on a good network, and reconnect within 3 seconds of reopening the app.

## Architecture

The Mac is the server and the source of truth for the deck. The iPhone is a thin client that shows the deck and sends button IDs.

![Diagram: The iPhone sends button IDs and the Mac does the work (SideDeck architecture · iPhone client and Mac server)](images/chart-88d86413bcbd68dd.png)

+ iPhone
  + SideDeckLink · Swift: discovery and TLS
  + Connection store · Cached deck, live state
  + Deck UI · Grid, sliders, pages
+ Mac
  + LinkServer (highlighted) · Sessions and checks
  + ActionRouter · ID to actions
  + Executors · One per action type
  + StateObserver · Volume and mute
  + DeckStore · JSON file and editor
  + macOS · Core Audio, NSWorkspace, CGEvent, Shortcuts
+ SideDeckLink ↔ LinkServer: TLS over Wi-Fi
+ SideDeckLink ↔ Connection store
+ Connection store ↔ Deck UI
+ LinkServer ↔ ActionRouter
+ ActionRouter → Executors
+ StateObserver → LinkServer
+ DeckStore → ActionRouter
+ Executors → macOS
+ macOS → StateObserver

| Component | Runs on | Responsibility |
| --- | --- | --- |
| Deck UI | iPhone, React Native | Grid, sliders, pages, haptics |
| Connection store | iPhone, TypeScript | Connection state, cached deck, live values |
| SideDeckLink | iPhone, Swift Expo module | Bonjour browsing, TLS, message framing |
| LinkServer | Mac | Advertise, accept and track sessions |
| ActionRouter | Mac | Map a button ID to actions and run them |
| Executors | Mac | Audio, brightness, apps, keys, Shortcuts |
| StateObserver | Mac | Watch volume, mute and output device |
| DeckStore and Editor | Mac, SwiftUI | Edit and save the deck |
| SideDeckProtocol | Both, Swift package | Shared message types and framing |

## Key decisions

| Decision | Choice | Why | Rejected |
| --- | --- | --- | --- |
| Mac app | Native Swift | Direct access to system APIs | Electron |
| iPhone app | React Native with a Swift module | Uses your strengths and teaches native modules | Fully native SwiftUI |
| Transport | TCP with TLS and a pre-shared key | Low delay, encrypted, no certificates to manage | HTTP polling |
| Framing | 4-byte length, then JSON | Simple to write and debug | Binary protocol |
| Storage | One versioned JSON file | Small data, easy to export | Core Data |
| Distribution | Notarized direct download | Brightness may need private APIs | Mac App Store |

## Discovery, pairing and security

1. The Mac advertises `_sidedeck._tcp` through Bonjour.
2. The user chooses Pair, and the Mac shows a QR code with a Mac ID, key ID and random 32-byte key.
3. The iPhone scans it and stores the key in Keychain. The Mac keeps its copy in Keychain too.
4. Both sides open TLS with that key. Network.framework does pre-shared keys with TLS 1.2 and needs a PSK cipher suite set explicitly.
5. Each phone gets its own key. Removing a device deletes its key and closes its sessions.

- The QR code expires after a short time and works for one device.
- The phone never sends commands, paths or scripts. It sends IDs and slider values only.
- The Mac checks every ID, clamps values to 0 to 1 and limits message size to 1 MB.
- Logs never include keys or typed text.

## Protocol

Every message is `{ "v": 1, "id": "...", "type": "...", "payload": {} }`.

| Type | Direction | Payload |
| --- | --- | --- |
| `hello` | Phone to Mac | Device ID, app version, Pro status |
| `welcome` | Mac to phone | Mac name, capabilities, deck revision |
| `deck` | Mac to phone | Pages, buttons, labels, colors, icon hashes |
| `getIcon` / `icon` | Both | Icon hash, then image data |
| `press` | Phone to Mac | Button ID |
| `setValue` | Phone to Mac | Control, value |
| `result` | Mac to phone | Request ID, success or error code |
| `state` | Mac to phone | Volume, mute, brightness, running buttons |
| `ping` / `pong` | Both | Empty |

- Never resend a `press` automatically, or an action could run twice.
- Send `setValue` at most 30 times a second, and always send the final value.
- If versions don’t match, reply with an error that says which app to update.

## Data model

```json
{
  "schemaVersion": 1,
  "revision": 12,
  "profiles": [{
    "id": "p1",
    "name": "Default",
    "pages": [{
      "id": "pg1",
      "buttons": [{
        "id": "b7",
        "slot": 6,
        "label": "Start work",
        "icon": { "kind": "symbol", "ref": "play.fill" },
        "color": "#2F6FED",
        "actions": [
          { "type": "openApp", "bundleId": "com.microsoft.VSCode" },
          { "type": "setVolume", "value": 0.3, "delayMs": 500 }
        ]
      }]
    }]
  }]
}
```

The `profiles` array holds one item in v1.0, so adding profiles later needs no migration. The phone receives the deck without action details.

## Mac app design

```swift
protocol DeckAction: Codable {
    static var type: String { get }
    var permission: Permission? { get }
    func run(_ context: ActionContext) async throws
}
```

- `ActionRouter` is a Swift actor. It ignores a second press while that button is still running.
- Multi-actions run in order and stop at the first failure.
- Audio uses Core Audio, including listeners for changes made outside SideDeck.
- Apps open through `NSWorkspace`, keys go through `CGEvent`, and Shortcuts run with `shortcuts run`.
- Brightness sits behind a `BrightnessController` interface, so the method can change without touching the rest.
- The app is not sandboxed, uses the hardened runtime and asks for Accessibility only when needed.

## iPhone app design

- Screens: onboarding, QR scan, deck, settings and paywall.
- Connection states: `idle`, `searching`, `connecting`, `connected`, `reconnecting` and `failed`.
- The last deck and icons are cached, shown dimmed until the Mac connects.
- The socket closes in the background and reconnects in the foreground, with growing retry delays.
- The screen stays awake while connected and dims when idle.
- RevenueCat provides the `pro` entitlement, which the phone reports to the Mac. The Mac enforces page and multi-action limits. This trusts your own app, which is acceptable here.

## When things fail

| Failure | Behavior |
| --- | --- |
| Local Network permission denied | Explain how to enable it in Settings |
| Mac asleep or not found | Show reconnecting and keep the cached deck |
| Wrong or revoked key | Ask the user to pair again |
| Missing Accessibility permission | Return an error and open the Mac permissions screen |
| App no longer installed | Mark the button and name the missing app |
| Output has no volume control | Disable the volume controls |
| Corrupt deck file | Load the last backup |

## Repository and testing

```text
sidedeck/
  apps/mobile/                Expo app and SideDeckLink module
  apps/mac/                   Xcode project
  packages/SideDeckProtocol/  Shared Swift package
  docs/                       This design and decision notes
```

- Unit test encoding, partial and oversized frames, and deck migration.
- Test `ActionRouter` with fake executors.
- Write a small command-line client, so you can test the Mac app without a phone.
- Test by hand on real devices: sleep, network change and permission denial.

## Build order

1. **Spike:** volume, brightness, one keystroke and opening an app in a throwaway Mac app.
2. **Protocol:** the shared package, its tests and the command-line client.
3. **Link:** Bonjour and TLS with a fixed development key, then mute from the iPhone.
4. **Pairing:** QR code, Keychain and device removal.
5. **Actions:** the router, executors and live state.
6. **Deck:** grid, Mac editor and deck sync.
7. **Pro:** sliders, pages, multi-actions and the purchase.
8. **Ship:** signing, notarizing, demo mode and a portfolio write-up.

Remove the development key before any release.

## Portfolio notes

Keep a short note for each hard problem: what failed, what you tried and what you chose. Publish the diagram, a demo video and latency you measured yourself.
