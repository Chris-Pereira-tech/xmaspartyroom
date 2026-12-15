# Xmas Room — Christmas Party Hub Landing Page

A cozy, playful, winter-night landing page built with **Vite + React + TypeScript + Tailwind CSS + Framer Motion**. Ready to deploy as a static SPA on Vercel or Netlify.

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Project Structure

```text
├── public/
│   ├── favicon.svg              # Festive gummy SVG icon
│   └── audio/                   # Optional folder for jingle-bells.mp3
├── src/
│   ├── config/
│   │   └── appConfig.ts         # Single config constant for app name & copy
│   ├── data/
│   │   ├── advent.json          # 25 daily Advent surprises (Dec 1–25)
│   │   └── features.ts          # 4 room feature preview cards
│   ├── hooks/
│   │   ├── useChristmasDate.ts          # Local date, countdown, midnight auto-flip, ?date= override
│   │   ├── useReducedMotionAndVisibility.ts # Respects prefers-reduced-motion & hidden tabs
│   │   └── useJingleSound.ts            # Optional jingle bells toggle (fails gracefully if missing)
│   ├── components/
│   │   ├── ParallaxBackground.tsx # Layered winter night sky, moon, stars, hills, pines & snowbank
│   │   ├── SnowCanvas.tsx         # 60fps falling snow canvas (adaptive particle count)
│   │   ├── StringLights.tsx       # Twinkling top Christmas light string
│   │   ├── GummyCharacter.tsx     # Glossy inline SVG gummy characters (Santa & Elf)
│   │   ├── HeroSnowballFight.tsx  # Interactive snowball fight loop + tap-for-poof
│   │   ├── AdventCalendar.tsx     # 25-door calendar with 3D flip & seasonal states
│   │   ├── AdventModal.tsx        # Native <dialog> modal for daily surprises
│   │   ├── RoomModal.tsx          # Native <dialog> placeholder modal for Create/Join Room
│   │   ├── FeaturePreview.tsx     # 4 animated room preview cards
│   │   └── Footer.tsx             # Snowy edge footer with jingle bells toggle
│   ├── styles/
│   │   └── index.css              # Tailwind v4 theme, animations, <dialog> & 3D flip rules
│   ├── App.tsx
│   └── main.tsx
├── netlify.toml
└── vercel.json
```

## Renaming the App

Edit `APP_CONFIG.name` in `src/config/appConfig.ts`:

```ts
export const APP_CONFIG = {
  name: 'Xmas Room', // <-- Change this to rename everywhere
  ...
};
```

## Editing Advent Calendar Surprises

Update `src/data/advent.json`. Each entry has:
- `day`: number (`1` to `25`)
- `type`: `"joke" | "fun fact" | "carol trivia" | "mini challenge" | "recipe idea" | "gift idea" | "party game tip"`
- `title`: short card title
- `body`: family-friendly daily surprise text

## Testing Advent Calendar Dates (`?date=`)

Append `?date=YYYY-MM-DD` to the URL to preview any date state without changing your system clock:

- **Before December:** `/?date=2026-11-20` (countdown to Dec 1, all doors locked)
- **Mid-Advent:** `/?date=2026-12-18` (Doors 1–17 opened, Door 18 glowing as "Today!", Doors 19–25 locked)
- **Christmas Day:** `/?date=2026-12-25` (celebratory banner + Door 25 unlocked as "Today!")
- **After Christmas:** `/?date=2026-12-28` (Merry Christmas banner + all 25 doors unlocked)

The calendar also schedules a local midnight timer so doors flip automatically at `00:00` without refreshing the page.

## Optional Audio

Place a royalty-free audio file at `public/audio/jingle-bells.mp3` to activate the footer's **Jingle Bells** toggle. If the file is missing, the toggle stays off and fails gracefully with a helpful status message.
