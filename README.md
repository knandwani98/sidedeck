# SideDeck

iPhone and iPad app for SideDeck. The Mac companion lives in the sibling `sd-companion` folder.

This slice scans the Mac pairing QR, stores the key in the Keychain, connects over local Wi-Fi, and runs the Mac deck buttons.

## Run on a device

Expo Go cannot load SideDeckLink. Use a development build on a real iPhone or iPad. The simulator cannot scan the Mac QR or use local network discovery reliably.

1. Start SideDeck Companion on the Mac and open **Pair…**.
2. Put the phone on the same Wi-Fi.
3. From this folder:

```bash
npx expo run:ios --device
```

4. Allow Camera and Local Network.
5. Scan the QR. Then use the volume dial, brightness slider, or a button such as **Mute**.

The pairing code expires after 120 seconds and works once. If pairing fails, choose **New pairing code** on the Mac and scan again.
