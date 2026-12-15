# Hotfix Café

**Brew, Deploy, Survive.**

Hotfix Café is a Retro Arcade Diner web game that combines **70% fast-paced Roguelite Arena action** with **30% Cozy Café management** across a 5-day shift. Coding is woven in as playful arcade gamification (a 3-second Hotfix Ultimate QTE combo, quirky bug critters, and witty power-up tags) so both developers and casual players can jump in immediately.

## Highlights
- **Hybrid React + HTML5 Canvas 2D Engine:** React 19 renders the Cozy Diner UI, HUD, and Settings; a decoupled TypeScript Canvas engine drives 60 FPS swarms with pre-allocated **Object Pools**, delta-time clamping, and automatic tab-visibility pause.
- **Hotfix Ultimate QTE:** Fill the Hotfix Meter by squashing bugs, hit `E` (or tap `HOTFIX`), and complete a 3-key slow-motion arcade combo to unleash a screen-clearing shockwave.
- **5-Day Shift Loop:** Prep at the diner counter with House Brew buffs and permanent gear upgrades, then survive waves of critters leading up to the Day 5 Friday Release Boss.
- **Zero-Dependency Procedural Audio:** Web Audio API retro arcade sound effects with live volume and mute controls.
- **Full Game Settings & Bilingual UI (EN / ID):** Default English with persistent Bahasa Indonesia switch, FPS counter toggle, 30 / 60 / Unlimited frame rate cap, screen shake toggle, editable barista profile, local career stats, and Privacy Policy.

## Running Locally
```bash
npm install
npm run dev
```

## Production Build & Deploy
The Vite config uses `base: './'` so the built `dist/` folder deploys cleanly anywhere without broken asset paths:
```bash
npm run build
npm run lint
```
- **Vercel / Netlify:** Connect this repository with build command `npm run build` and output directory `dist`.
- **GitHub Pages / itch.io:** Upload the contents of `dist/` directly (for itch.io, zip the `dist/` folder and select *HTML* project).

## Customizing Developer Info
Edit `src/data/appMeta.ts` to fill in your name, role, GitHub URL, and portfolio link shown in the in-game **Settings -> About & Privacy** tab.
