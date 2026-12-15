# Hotfix Café

**Brew, Deploy, Survive.**

Hotfix Café is a Retro Arcade Diner browser game that blends fast-paced top-down roguelite action with bite-sized café management across a 5-day shift. Coding concepts are woven in as playful arcade gamification (a 3-second Hotfix Ultimate combo, quirky bug critters, and witty power-up tags), making the game immediately enjoyable for both developers and casual players.

---

## Gameplay Overview

Each run spans **5 consecutive shifts (Day 1 to Day 5)**, taking roughly 8 to 10 minutes to complete:

1. **Prep at the Diner Counter (Cozy Phase)**
   Review tonight's customer order, pick a **House Brew** for shift-specific buffs, and spend earned **Tips** on permanent diner gear upgrades.
2. **Survive the Bug Rush (Action Arena)**
   Coffee weapons fire automatically at nearby bug critters. Focus on dodging crowds, using **Dash** for quick escapes, collecting XP gems to unlock level-up power-ups, and picking up Tip coins.
3. **Trigger the Hotfix Ultimate (QTE Combo)**
   Squashing bugs charges the Hotfix Meter. At 100%, activate **Hotfix** to enter brief slow-motion and input a 3-key arcade sequence for a screen-clearing shockwave.
4. **Day 5 Finale: The Friday Release Boss**
   Survive until the Friday Release Boss enters the floor, dodge telegraphed charge attacks, and defeat the boss to complete the week.

---

## Controls

| Action | Desktop | Mobile / Touch |
| :--- | :--- | :--- |
| Move | `W A S D` or `Arrow Keys` | On-screen Virtual Joystick |
| Dash (Invulnerable Burst) | `Space` | `DASH` button |
| Hotfix Ultimate QTE | `E` then 3-key direction sequence | `HOTFIX` button + directional pads |
| Level-Up Selection | `1`, `2`, `3` or Click | Tap card |
| Pause / Close Modal | `Escape` | `Pause` button |

---

## Key Features

- **5 Escalating Shifts, Unique Floor Obstacles & Boss Fight:** Four distinct bug critter archetypes (*Glitch Beetle*, *Leak Slime*, *Lag Drone*, *Spaghetti Brute*) across a spacious `2400 × 1650` diner floor with unique obstacle layouts per day (Pastry Counters, Syrup Booths, Neon Pillars, Kitchen Dividers, and Day 5 Server Racks) plus a desktop Mini-Map and the Friday Release Boss. Day 5 victories preserve your run progress instead of resetting.
- **Espresso Overclock, Order Bells & Ricochet Rush:** Dashing spills **Boiling Espresso Puddles** that slow/burn bugs and **Overclock** bullets flying through them (`+50%` damage, speed, pierce, and wall-bounce). Fight inside glowing **Live Diner Order Bells** to serve cups, earn bonus Tips, and build a **Caffeine Rush Streak** that unlocks **Ricochet Shots** at Streak `3+`.
- **House Brews & Build Synergy:** Four pre-shift brews (*Double Espresso*, *Matcha Fizz*, *Caramel Latte*, *Nitro Cold Brew*), four permanent diner upgrades, and eight in-arena level-up power-ups (*Bean Blaster*, *Steam Mug Orbit*, *Foam Shockwave*, *Frother Laser*, and more).
- **Play as Guest or Local Account Save:** Jump in immediately as a Guest (temporary session memory) or create a local account via Login/Register to persist shift progress and career stats across browser sessions.
- **Bilingual UI (English & Bahasa Indonesia):** Defaults to English with instant switching to Bahasa Indonesia in Settings. Language preferences persist across reloads and logouts.
- **Standard Game Settings & Display Themes:** System/Dark/Light theme modes synced across UI and Canvas 2D, master volume slider, sound mute toggle, live FPS counter, configurable frame rate cap (`30 FPS`, `60 FPS`, `Unlimited`), camera screen shake toggle, editable barista profile, local career stats, and Privacy Policy.
- **Procedural Retro Arcade Audio:** Synthesized directly with the Web Audio API (zero external audio files).

---

## Engineering & Architecture

Hotfix Café is built with **React 19**, **TypeScript (strict mode)**, **Tailwind CSS v4**, and **HTML5 Canvas 2D**:

- **Decoupled UI & 60 FPS Engine:** React renders menus, the Cozy Café counter, HUD overlays, and Settings, while a standalone TypeScript `ArenaEngine` drives the 2D Canvas loop and emits throttled HUD snapshots to prevent 60 FPS React re-renders.
- **Object Pooling:** Pre-allocated pools for enemies, projectiles, pickups, particles, and floating damage numbers minimize garbage-collection hitches during swarms.
- **Resilient Game Loop:** Frame delta time is clamped (`<= 0.05s`) and `document.visibilitychange` pauses the arena automatically when switching tabs so enemies never teleport.
- **Local Multi-Account Auth:** Credentials are stored locally in `localStorage` using salted SHA-256 hashing via the Web Crypto API. All data stays 100% client-side.
- **Deploy-Safe Bundling:** Configured with `base: './'` in Vite so production builds work cleanly on Vercel, Netlify, GitHub Pages, and itch.io without broken asset paths.

---

## Getting Started

### Prerequisites
- Node.js 20+ and npm

### Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser.

### Available Scripts
```bash
npm run dev       # Start local development server
npm run build     # Type-check with TypeScript and build production bundle to dist/
npm run preview   # Preview the production build locally
npm run lint      # Run oxlint across the project
```

---

## Deployment

Because `vite.config.ts` uses `base: './'`, the generated `dist/` directory can be hosted on any static platform:

- **Vercel / Netlify:** Connect the repository with build command `npm run build` and output directory `dist`.
- **GitHub Pages:** Publish the contents of `dist/` via GitHub Actions or `gh-pages`.
- **itch.io:** Zip the contents of `dist/` and upload as an HTML game project.
