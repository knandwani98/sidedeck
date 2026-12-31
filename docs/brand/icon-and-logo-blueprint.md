# SideDeck icon and logo blueprint

Prepared 31 December 2026. This is a construction spec, not the shipping asset set.

Inspiration: Nimvo Companion uses one physical object, a native squircle, and a mark that still reads in a Gatekeeper dialog. SideDeck borrows that craft. The object is a button deck beside a Mac, which is the product.

The Companion UI theme stays graphite with an amber accent. The icon uses the same pair so the Dock, menu bar, and settings window feel like one app.

## Family

| Surface | Mark | Name |
| --- | --- | --- |
| iPhone and iPad | Full app icon | SideDeck |
| Mac Companion | Same app icon | SideDeck Companion |
| Menu bar | Template 3 × 2 grid | SideDeck Companion |
| Wordmark | Mark + SideDeck | SideDeck |
| Companion lockup | Mark + SideDeck Companion | SideDeck Companion |

Phone and Mac share one icon, the way Nimvo and Nimvo Companion share the lock. The names do the rest.

## Concept

The large icon tells the product story: a Mac display on the left, a landscape deck sitting beside it on the right. One amber key is the press.

At small sizes the Mac bar drops away. The deck alone has to carry the mark.

```text
Large, 128 px and up              Small, 16 to 64 px         Menu bar

  ┌──────────────┐                  ┌──────────┐             ▢ ▢ ▢
  │              │                  │ ▢ ▢ ▢ ▢ ▢│             ▢ ▢ ▢
  │         ┌────┴─────┐            │ ▢ ▢ ■ ▢ ▢│
  └────┬────┤ ▢ ▢ ■ ▢ ▢│            │ ▢ ▢ ▢ ▢ ▢│
       └───┘└──────────┘            └──────────┘
```

## Color

| Token | Hex | Use |
| --- | --- | --- |
| Graphite | `#1C1C1E` | Icon field, Companion window |
| Mac bezel | `#3A3A3C` | Display frame |
| Mac glass | `#111113` | Display interior |
| Plate | `#EDE9E0` | Deck body, warm aluminum |
| Key | `#D4D0C6` | Idle keys |
| Amber | `#E8A317` | One live key, brand accent |
| Ink | `#1C1C1E` | Wordmark on light |
| Paper | `#F5F5F7` | Wordmark on dark |

Keep the plate warm. Cool silver would drift toward Nimvo’s lock.

## Construction, 1024 canvas

Apple masks the squircle. Draw a full-bleed square for production. This blueprint shows the finished squircle so the composition can be judged.

Safe area: keep the mark inside 80 px of each edge.

### Large app icon

- Field: 1024 × 1024, corner radius 228 in the preview
- Mac bezel: x 118, y 176, 528 × 348, radius 28, `#3A3A3C`
- Mac glass: inset 20, radius 16, `#111113`
- Mac stand: neck 84 × 30, foot 172 × 18, shifted left so it stays visible
- Deck shadow: offset 16 down and right, `#0E0E10`
- Deck plate: x 388, y 428, 508 × 332, radius 48, `#EDE9E0`
- Keys: 5 × 3, padding 32, gap 12, key 78.4 × 77.3, radius 14
- Amber key: middle row, center column

### Small mark, 16 to 64 px

- Drop the Mac
- Center the plate: x 176, y 292, 672 × 440, radius 56
- Keep 5 × 3 down to 64 px
- At 32 px and 16 px, switch to 3 × 2 with a larger amber key

### Menu bar

- 22 × 22 template, `currentColor`
- 3 × 2 rounded keys, no plate, no amber
- macOS tints this for light and dark menu bars

## Wordmark

- Face: SF Pro Display, or the system sans
- Weight: 650
- Tracking: −1.4 at 64 pt
- Spelling: `SideDeck`, one word, capital S and D
- Companion line: `SideDeck Companion`, Companion in regular weight at 60% size, or on a second line

Lockup gap: 0.25 × mark width.

Clear space: 0.5 × mark width on every side.

## Size ladder

| Size | Artwork |
| --- | --- |
| 1024, 512, 256, 128 | Large app icon, Mac + deck |
| 64 | Centered 5 × 3 deck |
| 32, 16 | Centered 3 × 2 deck |
| Menu bar 16 / 32 | Template grid |

Export Mac icons at 16, 32, 128, 256, and 512, each at 1x and 2x. Export iOS at 1024.

## Files in this folder

- `sidedeck-app-icon.svg` large icon
- `sidedeck-mark.svg` centered deck, 64 px and lockups
- `sidedeck-mark-small.svg` 3 × 2 for 16 and 32 px
- `sidedeck-menubar.svg` menu bar template
- `sidedeck-lockup.svg` mark plus wordmark

## Do

- Keep one amber key
- Keep the plate landscape, like the phone deck
- Keep Companion and the phone app on the same mark
- Test the 16 px and Gatekeeper sizes before drawing more detail

## Do not

- Copy Nimvo’s combination lock
- Fill every key with a different color on the icon
- Put the word SideDeck inside the icon
- Use system blue as the accent
- Draw 15 tiny keys in the menu bar

## Next production step

Redraw the chosen mark as a 1024 PNG set, drop it into the Mac `AppIcon` catalog, and replace the menu-bar SF Symbol with the template grid. Hold that until this blueprint is approved.
