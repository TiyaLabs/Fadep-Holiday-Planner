# FaDepPlanner Design Direction

## Reading
Reading this as: private couple holiday planner web app for two people, in a bright Tourvisto-inspired Blue & Pink editorial travel workspace style, dial ENERGY 2 / RHYTHM 2 / MOTION 1.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Identity
- Product: FaDepPlanner (private couple holiday planner, accessed directly via private link with `noindex, nofollow`).
- Voice: Warm, direct Indonesian copy tailored for two people planning trips together. No corporate SaaS claims, no fake statistics, no em dashes, no decorative emoji.
- Identity Motif: Paired Cobalt Blue and Rose Pink markers representing the two partners (brand mark, paired initial avatars, calendar start/end date caps, and map pin distinction).

## Color Palette (2 core colors + neutrals, WCAG AA verified)
### Light Mode (Default)
- Canvas: `#FFFFFF`
- Soft Panel / Secondary Surface: `#F5F7FC`
- Primary Ink: `#161B2E` (17.07:1 on `#FFFFFF`, 15.92:1 on `#F5F7FC`)
- Muted Ink: `#4A5568` (7.53:1 on `#FFFFFF`, 7.02:1 on `#F5F7FC`)
- Structural Border: `#E2E8F0`
- Control Border: `#7C889C` (3.58:1 non-text contrast on `#FFFFFF`)
- Core 1 (Cobalt Blue): `#1D4ED8` / `#2563EB` with `#FFFFFF` ink (6.70:1 / 5.17:1); soft tint `#EFF6FF` with `#1E40AF` ink (8.01:1)
- Core 2 (Rose Pink Accent): `#BE185D` / `#DB2777` with `#FFFFFF` ink (6.04:1 / 4.60:1); soft tint `#FDF2F8` with `#9D174D` ink (7.22:1)

### Dark Mode (Working Toggle)
- Canvas: `#0F1422`
- Card / Panel Surface: `#171F33`
- Primary Ink: `#F1F5F9` (16.76:1 on `#0F1422`, 14.97:1 on `#171F33`)
- Muted Ink: `#9FB0CC` (8.36:1 on `#0F1422`, 7.46:1 on `#171F33`)
- Control Border: `#64748B`
- Core 1 (Sky Cobalt): `#60A5FA` with `#0B1220` ink (7.36:1); soft tint `#172554` with `#BFDBFE` ink (10.34:1)
- Core 2 (Warm Rose): `#F472B6` with `#1F0714` ink (7.22:1); soft tint `#3B1328` with `#FBCFE8` ink (11.60:1)

## Typography
- Headings: `Outfit` (friendly geometric display character suited to travel headers and greeting banner).
- Body & UI: `Plus Jakarta Sans` with `tabular-nums` on monetary totals, coordinates, and times for crisp Indonesian legibility.

## Layout & Radius Hierarchy
- Desktop Shell: Three-column workspace inspired by the Tourvisto reference (clean left navigation rail, white main content canvas, soft blue-tinted right context rail on Home; two-column rail + full canvas on subpages like Maps and Gallery).
- Radii: `16px` (`rounded-2xl`) for photo cards and focal budget card; `12px` (`rounded-xl`) for nav items, list rows, and dialogs; `8px` (`rounded-lg`) for buttons and form inputs; `9999px` only for couple avatars and calendar start/end date dots.
- Elevation: Mostly flat bordered surfaces; shadow reserved strictly for floating popovers, dialogs, and hovered photo cards.
- Motion: `MOTION 1` (150ms hover, active, and focus transitions only; zero entrance loops, pulses, or decorative bounce; honors `prefers-reduced-motion: reduce`).
