# Design System: Raveview

Raveview is a review platform for DJ sets — think a record-collector's logbook for club culture.
It must feel like a serious, editorial product (Letterboxd / Resident Advisor territory), not a template.

## 1. Visual Theme & Atmosphere

A dark, low-light interface that behaves like a club at 4am: the content (set artwork) is the light source,
the chrome recedes. Restrained, confident, typographic.

- **Density:** 5 — "Daily App Balanced". Lists are compact; the grid is airy.
- **Variance:** 6 — left-aligned, asymmetric headers; no centered hero blocks.
- **Motion:** 4 — fluid CSS only. Short fades/lifts on hover, staggered fade-in of grid items. Nothing loops.

## 2. Color Palette & Roles

Single neutral family (zinc, slightly cool) + one accent. Dark only.

- **Club Black** (#0A0A0B) — page canvas. Never pure #000.
- **Booth** (#121214) — raised surfaces: navbar, panels, inputs.
- **Booth Raised** (#1A1A1D) — hover state of surfaces, skeletons.
- **Hairline** (rgba(255,255,255,0.07)) — 1px structural borders and dividers. Borders are always this quiet.
- **Hairline Strong** (rgba(255,255,255,0.12)) — input borders, focused containers.
- **Ink** (#EDEDEF) — primary text.
- **Smoke** (#9A9AA3) — secondary text, metadata.
- **Ash** (#5E5E66) — tertiary text, disabled, placeholders.
- **Acid** (#C8EB6A) — the only accent. Ratings, primary CTA, active nav, focus ring, "I was there".
  Text on Acid is Club Black.
- **Error** (#F87171) — destructive / validation only.
- Platform colors (YouTube red, SoundCloud orange) appear only as tiny icon glyphs, never as fills.

## 3. Typography Rules

- **Display & Body:** `Geist` — headings track-tight (-0.03em), weight 600; hierarchy via weight and color,
  not size jumps. Body 15–16px, leading 1.6, max 65ch.
- **Mono:** `Geist Mono` — every number: ratings, durations, dates, counts. Tabular figures.
- **Eyebrows:** Geist Mono 11px uppercase, +0.08em tracking, Smoke color. Used sparingly above section titles.
- **Wordmark:** "raveview" lowercase, Geist 600, -0.04em.
- **Banned:** Inter, system fallbacks rendering as the brand font, serif fonts, ALL-CAPS headings.

## 4. Component Stylings

- **Buttons:** 40px tall (44px touch on mobile), radius 10px. Primary = Acid fill + Club Black text.
  Secondary = Booth fill + Hairline Strong border. Ghost for nav. Active state: translateY(1px). No glows.
- **Set tile (the Pinterest grid — preserved):** image-only masonry tiles, radius 14px, Hairline border.
  YouTube tiles 16:9, SoundCloud tiles 1:1. Always visible: rating chip (top-left, mono, Acid star) and
  duration (bottom-right, mono). On hover/focus: subtle zoom + bottom gradient revealing title & artist.
  The whole tile is a link (works on touch). No blur on hover.
- **Rating:** the canonical display is a mono number `8.4` with a small Acid star — not a row of 5 stars.
  Input is a 10-segment bar (1–10) with the chosen value echoed large in mono.
- **Review row:** no cards. Avatar 36px, name + @handle, mono date, rating chip right-aligned; body text below.
  Rows separated by Hairline dividers.
- **Inputs:** Booth fill, Hairline Strong border, radius 10px, label above, error below. Focus ring Acid 2px at 40%.
- **Loading:** skeleton blocks shaped like the real layout (masonry skeleton tiles of mixed heights). No spinners
  except inside buttons.
- **Empty states:** a short sentence + one action (e.g. "Aún no sigues a nadie — busca a alguien arriba").

## 5. Layout Principles

- Max content width 1400px, horizontal padding clamp(16px, 4vw, 40px).
- Page headers are left-aligned: eyebrow + title + one line of context, actions on the right.
- Set page: two-column on desktop (artwork/player 7 cols, info + score 5 cols), stacked on mobile.
- Profile: identity header, then the user's reviews.
- Mobile (<768px): single column, sticky top bar + bottom tab bar (Inicio, Descubrir, Amigos, Perfil).
- `min-h-[100dvh]`, never `h-screen`. No horizontal scroll.

## 6. Motion & Interaction

- Hover: 200ms ease-out, transform/opacity only.
- Grid items fade+rise in with a 30ms stagger (capped), only on first paint.
- Respect `prefers-reduced-motion`: disable all of the above.

## 7. Anti-Patterns (Banned)

- No emojis, no ":)" / ";)" in copy.
- No pure black, no neon glows, no purple/blue gradients, no gradient text.
- No centered marketing hero with a giant logo.
- No equal 3-column card rows; no "stats" cards with invented numbers. Every number shown is real data.
- No English/Spanish mixing in UI copy (UI language is Spanish).
- No AI copy clichés ("Eleva", "Descubre el futuro", "sin fisuras").
- No placeholder "IMG" boxes — always show the set artwork or a designed fallback.
