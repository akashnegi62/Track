# STRIDE (Track) — React Native Mobile App

This directory contains the complete, pixel-perfect 1:1 conversion of the **STRIDE (Track)** mobile view into **React Native (Expo)**.

All visual styles, design tokens, colors, typography scales, margins, paddings, and interaction flows from `DESIGN.md` have been faithfully matched.

---

## 🎨 Visual Design System & Token Mappings

| Token / Role | Light Mode | Dark Mode | React Native Mapping (`src/theme/colors.ts`) |
| :--- | :--- | :--- | :--- |
| **Canvas Background** | `#F4F5F7` | `#111214` | `colors.canvas` |
| **Primary Text** | `#111214` | `#FFFFFF` | `colors.textMain` |
| **Secondary / Muted Text** | `#52525B` / `#71717A` | `#A1A1AA` / `#71717A` | `colors.textSecondary` / `colors.textMuted` |
| **Card Surface** | `#FFFFFF` | `#141518` | `colors.cardSurface` |
| **Glass Panel** | `rgba(255,255,255,0.92)` | `rgba(36,38,43,0.88)` | `colors.glassBg`, border: `colors.glassBorder` |
| **Hairline Border** | `rgba(17,18,20,0.08)` / `#E4E4E7` | `rgba(255,255,255,0.08)` | `colors.hairlineBorder` |
| **Primary Accent (Volt)** | `#E6FE55` (active `#D6EE42`) | `#E6FE55` (active `#D6EE42`) | `colors.volt` |
| **Volt Gradient Card** | `#ECFF75` → `#D4EC3D` (`#111214` text) | `#ECFF75` → `#D4EC3D` (`#111214` text) | Featured KPI card & selected workout card |
| **Accessible Text Accent** | `#4A6300` | `#E6FE55` | `colors.accentText` |
| **Map Land / Water / Streets** | Dual-theme vector SVG palette | Dual-theme vector SVG palette | `Palette.mapDark` & `Palette.mapLight` |

---

## 📐 Margins, Paddings & Ergonomics (`src/theme/spacing.ts`)

- **Screen Horizontal Margin**: `16px` (`Spacing.screenHorizontal`)
- **Screen Top Padding**: `20px` (`Spacing.screenTop`)
- **Bottom Clearance for Floating Dock**: `112px` (`Spacing.screenBottomWithDock`)
- **Touch Target Ergonomics**: Minimum height `44px` / `52px` for primary CTAs (`Spacing.minTouchTarget`, `Spacing.primaryButtonHeight`)
- **Border Radii**:
  - `rounded-3xl` → `24px` (`Spacing.roundedXl`)
  - `rounded-2xl` → `16px` (`Spacing.roundedLg`)
  - `rounded-full` → `9999px` (`Spacing.roundedFull`)

---

## 📱 Architecture & Screen Directory

```text
mobile/
├── package.json               # React Native, Expo, react-native-svg, lucide-react-native
├── tsconfig.json              # TypeScript configuration
├── app.json                   # Expo app configuration
├── App.tsx                    # Root state, theme switcher, tab router, modals, toasts
├── assets/                    # Athlete avatar and twilight hero runner banner images
└── src/
    ├── theme/
    │   ├── colors.ts          # Complete dual-theme palette & dynamic theme getter
    │   ├── typography.ts      # Barlow Condensed, Plus Jakarta Sans, JetBrains Mono
    │   ├── spacing.ts         # Margins, paddings, border radii, touch heights
    │   └── theme.ts           # Unified theme factory
    ├── types/
    │   └── index.ts           # Data models: routes, activities, workouts, profiles, settings
    ├── data/
    │   └── runnerData.ts      # Seed database & distance, duration, pace formatters
    ├── components/
    │   ├── BrandHeader.tsx    # Left-aligned "TRACK" wordmark + running-track oval icon
    │   ├── AppLoader.tsx      # Smooth animated splash loader (0%–100% progress + track dash)
    │   ├── FloatingNav.tsx    # 4-destination bottom pill dock (Home, Maps, Work, Profile)
    │   ├── RouteMapCanvas.tsx # Vector SVG map canvas with route path glow & runner beacon
    │   └── Toast.tsx          # Non-intrusive floating feedback pill
    └── screens/
        ├── HomeScreen.tsx     # Dashboard, hero banner, KPI tiles, weekly chart, recents, achievements
        ├── MapsScreen.tsx     # Route search, surface filter pills, interactive map, track list
        ├── WorkoutScreen.tsx  # Sport tabs, custom workout builder drawer, workout deck
        ├── ProfileScreen.tsx  # User details, edit profile form, lifetime metrics, history, settings
        ├── LiveRunModal.tsx   # Fullscreen live GPS/timer simulation overlay
        ├── SaveActivityScreen.tsx # Post-run summary editor with metrics & sport chips
        └── ActivityDetailModal.tsx # Fullscreen activity inspection with map banner & splits
```

---

## 🚀 Running the Mobile App

1. Navigate to the mobile directory:
   ```bash
   cd mobile
   ```

2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```

3. Start the Expo development server:
   ```bash
   npx expo start
   ```

4. Scan the QR code with **Expo Go** on your iOS or Android device, or press `i` for iOS Simulator / `a` for Android Emulator.
