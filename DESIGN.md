# DESIGN.md: Hotfix Café

## Identity & Mood
- **Product:** Hotfix Café (Brew, Deploy, Survive.)
- **Genre:** 70% Fast-Paced Roguelite Arena + 30% Cozy Diner Management (5-Day Shift)
- **Aesthetic:** Retro Arcade Diner at Midnight. Energetic, tactile, warm, and immediately playable by non-coders. Coding appears only as playful gamification (Hotfix Ultimate QTE, witty skill tags, bug critters), never as a heavy IDE clone.
- **Liveliness Dials:** ENERGY 3 / RHYTHM 2 / MOTION 2

## Verified Color System (WCAG AA Checked)
- **Ground (`--color-diner-bg`):** `#0F172A` (Deep Midnight Navy)
- **Panel (`--color-diner-panel`):** `#162033` (Diner Booth Navy)
- **Elevated (`--color-diner-elevated`):** `#1E293B` (Counter Surface)
- **Border (`--color-diner-border`):** `#334155` (Crisp Structural Edge)
- **Primary Text (`--color-diner-cream`):** `#F8F4E6` (Warm Cream, 16.22:1 on `#0F172A`)
- **Secondary Text (`--color-diner-muted`):** `#CBD5E1` (Soft Slate, 10.98:1 on `#162033`)
- **Primary Accent (`--color-diner-amber`):** `#F5B73B` (Warm Diner Amber; CTAs, score, coffee warmth, 9.96:1 with `#0F172A`)
- **Secondary Accent (`--color-diner-teal`):** `#2EC4B6` (Diner Teal; XP, shields, positive buffs, 8.24:1 with `#0F172A`)
- **Alert / Action Accent (`--color-diner-coral`):** `#F25F5C` (Arcade Coral; damage, Boss alerts, QTE urgency, 5.58:1 with `#0F172A`)
- **Explicitly Excluded:** Violet, purple, lavender, generic glassmorphism, and glow-everywhere effects.

## Typography
- **Display / Headings:** `Bricolage Grotesque` (playful, chunky arcade-diner signage character)
- **Body / UI:** `Plus Jakarta Sans` (clear legibility in both English and Bahasa Indonesia)
- **Scoreboard / Timers / QTE Prompts:** `IBM Plex Mono` with `tabular-nums` (clean numeric alignment, never used as giant decorative headings)

## Craftsmanship & Accessibility Rules
- Zero em dashes in UI copy; zero decorative emoji.
- Every interactive control has a 44px+ touch target on mobile and a visible `:focus-visible` indicator (`#F5B73B`, 3px offset).
- Modals close on `Escape` and trap/return focus cleanly.
- Custom geometric SVG emblems and Canvas 2D arcade sprites replace generic icon libraries for game identity.
