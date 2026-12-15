# STRIDE (Track) — Design & Architecture Document

## 1. Product Overview
**STRIDE** (branded **Track** in the interface) is a high-contrast athletic running, route mapping, and workout tracking application designed for both mobile touch ergonomics and responsive multi-column desktop layouts. It supports persistent Light and Dark themes, metric/imperial unit switching (`km` / `mi`), interactive route exploration, custom workout creation, live run tracking, post-run activity saving, and athlete profile management.

---

## 2. Visual Design System

### 2.1 Color Palette & Theme Architecture
Dual-theme support is powered by Tailwind CSS v4 (`@custom-variant dark (&:where(.dark, .dark *));`) and CSS custom properties in `src/index.css`, synced to `<html class="dark">` via `useLayoutEffect` in `src/App.tsx`.

| Token / Role | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| **Canvas Background** (`--bg-canvas`) | `#F4F5F7` | `#111214` | Root viewport background & full-screen pages |
| **Primary Text** (`--text-main`) | `#111214` | `#FFFFFF` | Headings, primary stats, brand wordmark |
| **Secondary / Muted Text** | `zinc-600` / `zinc-500` | `zinc-400` / `zinc-500` | Subtitles, unit suffixes, list metadata |
| **Card Surface** | `#FFFFFF` | `#141518` | Stat tiles, inputs, list containers |
| **Glass Panel** (`.glass-panel`) | `rgba(255,255,255,0.92)`–`rgba(246,247,249,0.96)` | `rgba(36,38,43,0.88)`–`rgba(22,23,27,0.94)` | Section cards, floating nav dock, blur `18px` |
| **Hairline Border** | `rgba(17,18,20,0.08)` / `zinc-200` | `rgba(255,255,255,0.08)` | Single-level surface separation |
| **Primary Accent (Volt)** | `#E6FE55` (hover `#D6EE42`) | `#E6FE55` (hover `#D6EE42`) | Primary CTAs, active tabs, highlighted cards, route path |
| **Volt Gradient Card** (`.volt-card`) | `#ECFF75` → `#D4EC3D` (`#111214` text) | `#ECFF75` → `#D4EC3D` (`#111214` text) | Featured distance KPI card & selected workout card |
| **Accessible Text Accent** | `#4A6300` | `#E6FE55` | Accent text & icons directly on light/dark surfaces |

### 2.2 Typography
Loaded via Google Fonts in `index.html` and configured under `@theme` in `src/index.css`:
- **Display (`--font-display`)**: `Barlow Condensed` (600, 700, 800) — hero headlines, large numeric KPIs, primary uppercase CTA labels, brand wordmark.
- **Body (`--font-sans`)**: `Plus Jakarta Sans` (400, 500, 600, 700) — UI labels, descriptions, settings, navigation labels.
- **Telemetry / Data (`--font-mono`)**: `JetBrains Mono` (500, 600) with `font-variant-numeric: tabular-nums` (`.font-mono-tabular`, `.tabular-nums`) — timers, splits, paces, chart values.

### 2.3 Motion & Ergonomics
- **Touch Targets**: Interactive buttons and rows maintain `min-h-[44px]` to `min-h-[54px]` (`w-11 h-11` for icon buttons).
- **Compositor Animations**: Only `transform` and `opacity` are animated (e.g., `AppLoader` progress bar via `scaleX`, SVG `stroke-dashoffset` track dash with `@media (prefers-reduced-motion: reduce)` fallback).
- **Single-Line Controls**: Navigation items, filter chips, and primary action buttons enforce `whitespace-nowrap shrink-0`.

---

## 3. Navigation & Screen Flow

### 3.1 Brand Header (`src/App.tsx`)
- Top-left transparent **TRACK** button (`Track` wordmark in `Barlow Condensed` followed by the running-track oval SVG icon), with vertical breathing room (`py-3 sm:py-4`). Clicking returns to the `home` tab.

### 3.2 Floating Bottom Dock (`src/components/FloatingNav.tsx`)
Fixed bottom pill dock (`max-w-[420px]`, `z-40`) with 4 primary destinations:
1. **Home** (`home`)
2. **Maps** (`maps`)
3. **Work** (`workout`)
4. **Profile** (`profile`)

### 3.3 Full-Screen Modal / Flow Transitions
- **App Launch**: `AppLoader` plays on initial mount (~1.35s eased progress + fade-out) in the user's active theme.
- **Start Run / Start Your Run**: Opens `LiveRunModal` (full-screen map + timer overlay).
- **Finish Live Session**: Pauses timer and opens `SaveActivityScreen` (full-screen post-run editor with **Resume**, **Discard**, editable title/sport/notes, and **Save Activity**).
- **Inspect Activity**: Clicking any session on Home or Profile opens `ActivityDetailModal` as a full-screen page with map header, metrics, splits, notes, and **Run This Again**.

---

## 4. Screen Specifications

### 4.1 Launch Loader (`src/components/AppLoader.tsx`)
- Full-screen (`fixed inset-0 z-50`) matching Light/Dark canvas.
- Centered **TRACK** lockup with animated running-track oval stroke (`.animate-track-dash`).
- `scaleX` progress bar with tabular percentage readout (`0%`–`100%`) and `prefers-reduced-motion` fast-exit support.

### 4.2 Home (`src/components/HomeView.tsx`)
- **Athlete Header**: Profile icon button (`User` icon in circular accent frame, opens Profile) + athlete name/tier + Training Alerts notification bell with popover and **Mark all read**.
- **Hero Banner**: Full-bleed twilight runner imagery with contrast gradient scrim, **Explore Routes** shortcut, and **Start Run** `#E6FE55` CTA.
- **Run Statistics**: `This Week` / `All Time` toggle with 4 KPI tiles — **Distance** (`.volt-card`), **Duration**, **Calories**, and **Avg Pace**.
- **Weekly Progress**: Interactive weekly goal stepper (`-2` / `+2` km), completion bar, and clickable 7-day bar chart (`Mon`–`Sun`) showing selected day distance, minutes, and calories.
- **Bottom Grid**: **Recent Activities** (top 4 sessions, clickable to open `ActivityDetailModal`) and **Achievements** (unlocked/in-progress milestone cards).

### 4.3 Maps (`src/components/MapsView.tsx` & `src/components/RouteMapCanvas.tsx`)
- **Route Search & Surface Filters**: Text search across route name/location/surface + filter pills (`All`, `Waterfront`, `Track`, `Trail`, `Road`, `Saved`).
- **Interactive Map Stage**: Custom vector `RouteMapCanvas` SVG map with dual-theme land/water/street palette, zoom in/out/recenter controls, glowing `#E6FE55` route path, start pin, and runner position beacon.
- **Recent Runner Tracks List**: Selectable route cards displaying distance, description, estimated duration, average pace, and elevation gain.

### 4.4 Work (`src/components/WorkoutView.tsx`)
- **Sport Tabs**: `All Sports`, `Run`, `Ride`, `Walk`, and expandable `More Sports` (`Trail Run`, `HIIT Sprint`, `Treadmill`, `Rowing`, `Hiking`).
- **Custom Workout Builder**: Collapsible inline form for workout name, sport, intensity (`Easy` / `Moderate` / `Hard`), target type (`Distance` / `Duration` / `Intervals`), target value, duration, focus notes, and warmup toggle.
- **Workout Deck & Control Panel**: 2-column selectable workout cards (active card highlighted with `.volt-card`) paired with a sticky right-hand summary panel and **Start Your Run** CTA.

### 4.5 Profile (`src/components/ProfileView.tsx`)
- **User Details Card**: Circular profile icon, athlete tier/location/bio, inline **Edit Profile** form (`Athlete Name`, `Home City`, `Weekly Goal (km)`, `Training Bio`), and 3-column **Lifetime Metrics** strip (**Lifetime Distance**, **Logged Sessions**, **Best Session Pace**).
- **Activities Log**: Left-aligned filter bar (`All`, `Run`, `Ride`, `Walk`), inspectable activity rows, and individual delete actions.
- **More & Settings**:
  - **Appearance**: `Dark` / `Light` theme switcher.
  - **Distance Units**: `km` / `mi` switcher applied globally across stats, pace, speed, and maps.
  - **Audio Pace Cues** & **Auto-Pause on Stop** switches.
  - **Restore Default Athlete Data**: Two-step confirmation reset control.

### 4.6 Live Run & Save Flow (`src/components/LiveRunModal.tsx` & `src/components/SaveActivityScreen.tsx`)
- **Live Run Screen**: Fullscreen `RouteMapCanvas` with top live status badge & close button, and a bottom floating overlay card containing 3 metrics (**Time**, **Avg Speed**, **Distance**) and 2 buttons (**Pause/Resume**, **Finish**).
- **Save Activity Screen**: Fullscreen form opened on **Finish** with sticky header (**Resume**, **Save Activity**, 2-step **Discard**), route map preview, 4 summary metric tiles (**Distance**, **Time**, **Avg Speed**, **Calories**), editable **Activity Title**, **Sport Type** pills, **Session Notes**, and **Save Activity** CTA.

### 4.7 Full-Screen Activity Details (`src/components/ActivityDetailModal.tsx`)
- Full-screen layout (`fixed inset-0 z-50`) featuring a full-width `RouteMapCanvas` header banner, 3-column metric grid (**Distance**, **Duration**, **Avg Pace**), session notes, split breakdown grid, and **Close** / **Run This Again** actions.

---

## 5. State, Persistence & Data Model

### 5.1 Persistence (`src/App.tsx`)
All user state is stored client-side in `localStorage` under `stride_runner_app_v2` (`PersistedState`):
- `profile: UserProfile`
- `settings: AppSettings` (`theme`, `unit`, `audioPaceCues`, `autoPause`, plus legacy flags retained for storage compatibility)
- `routes: RunnerRoute[]`
- `activities: ActivityRecord[]`
- `workouts: WorkoutPlan[]`
- `achievements: AchievementItem[]`
- `notifications: NotificationItem[]`

### 5.2 Formatting Utilities (`src/data/runnerData.ts`)
- `formatDistance(km, unit, decimals)`: Converts `km` ↔ `mi` (`* 0.621371`).
- `formatDurationCompact(seconds)`: Renders `Xh Ym` or `M:SS`.
- `formatTimerMMSS(seconds)`: Zero-padded `MM:SS` or `H:MM:SS`.
- `formatPace(secPerKm, unit)`: Converts pace per km to pace per mi when `unit === 'mi'`.

---

## 6. Project Structure

```text
├── index.html                        # Entry HTML, Google Fonts, base theme classes
├── metadata.json                     # App title & metadata
├── package.json                      # React 19, Vite 8, Tailwind CSS v4, Lucide
├── vite.config.ts                    # Vite config + asset copy plugin
└── src/
    ├── index.css                     # Tailwind v4 theme tokens, @custom-variant dark, utilities
    ├── main.tsx                      # React root mount
    ├── App.tsx                       # Root state, localStorage persistence, routing, overlays
    ├── types.ts                      # Core TypeScript interfaces and unions
    ├── data/
    │   └── runnerData.ts             # Seed routes, workouts, activities, formatters
    └── components/
        ├── AppLoader.tsx             # Animated pre-open splash loader
        ├── FloatingNav.tsx           # 4-tab floating bottom navigation bar
        ├── HomeView.tsx              # Dashboard, weekly chart, recents, achievements
        ├── MapsView.tsx              # Route search, surface filters, track list
        ├── RouteMapCanvas.tsx        # Dual-theme vector SVG route & runner beacon map
        ├── WorkoutView.tsx           # Sport selector, custom builder, workout deck
        ├── ProfileView.tsx           # Athlete profile, full activity history, settings
        ├── LiveRunModal.tsx          # Fullscreen map + live timer overlay
        ├── SaveActivityScreen.tsx    # Post-run review & save screen
        └── ActivityDetailModal.tsx   # Fullscreen activity inspection & repeat-run view
```
