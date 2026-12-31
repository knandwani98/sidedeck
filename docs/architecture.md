# SideDeck iPhone and iPad architecture

The phone is a thin client. It scans the Mac pairing QR, stores the key in the Keychain, and sends button IDs over TLS.

| Piece | Location |
| --- | --- |
| UI | `App.tsx` |
| Pairing payload parse | `src/pairing.ts` |
| Native link | `modules/side-deck-link` |
| Protocol sources | `modules/side-deck-link/ios/Protocol` |
| Mac companion | sibling folder `sd-companion` |

The protocol Swift files in the native module match `sd-companion/Packages/SideDeckProtocol`. The Expo module compiles that local copy.

SideDeckLink browses `_sidedeck._tcp`, opens TLS 1.2 PSK with the scanned key, sends `hello`, receives `welcome` and the client deck, and can `press` a button ID. The testing screen also sends `setValue` for volume and brightness. Live Mac volume, mute, and brightness arrive as `state`.
