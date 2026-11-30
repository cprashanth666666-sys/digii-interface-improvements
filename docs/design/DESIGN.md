# Design System: Digii Campus Help Centre

## 1. Visual Theme & Atmosphere
This is a calm, trustworthy service desk, not a marketing site. People open it when something is broken: a dead fan before an exam, a leaking tap at night. So the interface lowers anxiety with clear status, plain words and visible next steps.

- **Density 5, "Daily App Balanced":** lists use hairline dividers instead of stacked cards, so a warden or technician can scan 10 or more tickets without scrolling.
- **Variance 4, "Offset Asymmetric":** a 5 : 7 split, with the list on the left and the ticket and its journey on the right. Collapses to one column below 768px.
- **Motion 4, "Restrained, with feedback":** 120–320 ms transform and opacity motion that confirms a press, a page change or a chart appearing (section 6). The only perpetual loop is a soft pulse on the **current** checkpoint of a ticket journey, so the eye lands on "what happens next".
- **Feel:** like a well-run hospital front desk. Quiet surfaces, one confident accent, and status you can read from across the room.

## 2. Color Palette & Roles
- **Canvas Mist** (#FAFAFA): page background.
- **Pure Surface** (#FFFFFF): panels, list rows, inputs.
- **Charcoal Ink** (#18181B): primary text, Zinc-950 depth. Never pure black.
- **Muted Steel** (#71717A): secondary text, metadata, timestamps (4.8:1 on Pure Surface).
- **Graphite** (#3F3F46): strong secondary text on tinted backgrounds.
- **Whisper Border** (#E4E4E7): 1px structural lines, dividers, input borders.
- **Fog Fill** (#F4F4F5): hover rows, inactive chips, upcoming checkpoints.
- **Signal Red** (#B42318): **the single accent.** Primary buttons, active tab, focus ring, the Digii mark, the current-checkpoint ring. Saturation about 76%. White text on it passes 6.4:1.

**Chart colours** (student redesign batch 1, approved 2026-11-29). For data only: bars, legends and the Right Now tiles. Buttons, links and focus stay Signal Red. Text is never set in a chart colour, and every bar or segment has a text label beside it. Validated with the dataviz palette script against #FFFFFF and #18181B.

| Token | Light | Dark | Wash light / dark |
|---|---|---|---|
| viz/teal | #0D9488 | #0F9F8F | #CCFBF1 / #0B2B28 |
| viz/indigo | #4F46E5 | #6C70F2 | #E0E7FF / #1E1B4B |
| viz/amber | #D97706 | #BC7F00 | #FEF3C7 / #2E2008 |
| viz/rose | #E11D48 | #E8486B | #FFE4E6 / #3A0D17 |
| viz/track | #E4E4E7 | #3F3F46 | |

**Phone patterns** (batch 3): below 720px, details and filters open as bottom sheets (16px top radius, a 44px drag handle, swipe or flick down to close); the main form action sits in a bar above the dock; the student header shrinks to title, search and bell after scrolling down. Loading uses skeletons with a shimmer that stops under reduced motion. Empty states pair a line drawing (Graphite strokes, one Rose accent) with one sentence and one action.

**Photo viewer** (batch 2): stays dark in both themes, like any photo viewer: #09090B panel, #FAFAFA text, #D4D4D8 secondary text.

In dark mode two pairs sit at ΔE 7.3 for colour-blind readers, which is why the labels are required, not optional. Text on a wash uses Charcoal Ink or Graphite, never Muted Steel.

**Status tints** (functional, never used for buttons or decoration; always paired with a text label so colour is never the only signal):

| Status | Background | Text |
|---|---|---|
| Waiting / needs approval | Amber Wash #FEF3C7 | Amber Ink #92400E |
| Working / in progress | Steel-Blue Wash #E3EDF9 | Steel-Blue Ink #1D4E89 |
| Done / approved | Sage Wash #E3F1E6 | Sage Ink #1F6B3B |
| On hold | Clay Wash #FBEBDD | Clay Ink #8A4B0F |
| Declined / closed | Fog Fill #F1F1F2 | Graphite #52525B |

## 3. Typography Rules
- **Display and UI:** **Geist** 500–700. Page titles 24px/1.2, tracking -0.02em. Section titles 15px/600. Hierarchy comes from weight and colour, not size jumps.
- **Body:** Geist 400, 14px/1.55, max 65ch for descriptions and notes.
- **Mono:** **Geist Mono** for ticket IDs (HC-1041), timestamps, amounts (₹4,500) and counts.
- **Signature:** **Caveat** 600 at 26px, used **only** to render a typed approval signature.
- **Banned:** Inter, system-serif stacks, Times/Georgia/Garamond, and any serif in this software UI.

## 4. Component Stylings
- **Buttons:** 44px minimum height, 8px radius, flat. Primary = Signal Red fill with white text. Secondary = Pure Surface with a Whisper Border and Charcoal Ink text. Tertiary = text-only in Signal Red. Pressed state scales to 0.97. No glows, no gradients.
- **Chips (category, quick updates):** pill radius, 40px height, Fog Fill when inactive. Selected = Charcoal Ink fill with white text and `aria-pressed="true"`.
- **Status pill:** 24px, pill radius, a status tint plus a 6px dot in the ink colour.
- **List rows:** Pure Surface, 1px Whisper Border divider on top, 14px 16px padding. The selected row gets a 3px Signal Red inset bar on the left edge plus a Fog Fill background (an inset bar, not a coloured card border).
- **Panels:** 12px radius, 1px Whisper Border. No drop shadows except the toast (0 8px 24px rgba(24,24,27,.12)).
- **Inputs:** label above (13px/600), 44px height, 8px radius, Whisper Border. Focus = 3px Signal Red outline at 2px offset. Errors below in Signal Red at 13px, with `aria-invalid`.
- **Journey timeline:** vertical rail 2px Whisper Border.
  - Done node: 20px Sage Ink disc with a check.
  - Current node: 20px Pure Surface disc with a 3px Signal Red ring and a soft pulse.
  - Upcoming node: 20px Fog Fill disc.
  - Blocked node (declined): Graphite disc with an ×.
  - Each node shows its title (600), actor and timestamp (Mono, Muted Steel), and an optional note.
- **Empty states:** one sentence saying what goes here, plus the primary action.
- **Loading:** skeleton rows at list-row height. No spinners.

## 5. Layout Principles
- Max width 1320px, centred, 24px side padding (16px on mobile).
- App header: Pure Surface with a 1px bottom border. The Digii mark is in Signal Red and the portal name sits beside it, so each role knows which portal it's in.
- Main area uses CSS grid: `minmax(0,5fr) minmax(0,7fr)` with a 24px gap; one column below 768px.
- No three-equal-card rows. Summary counts sit inline in the section header ("Needs your approval · 2").
- No overlapping elements. The toast is the one fixed layer, pinned to the bottom, never covering the primary action.

## 6. Motion & Interaction
- Animate only transform and opacity. Easing: out `cubic-bezier(0.23,1,0.32,1)`; sheets `cubic-bezier(0.32,0.72,0,1)`.
- Press: every pressable scales to 0.97 (large rows 0.985) in 120ms.
- Popover: scale 0.97 and fade from the bell, 180ms in and 140ms out. Bottom sheet: slides up in 320ms; drag or flick down closes it.
- Page change: content fades and rises 8px in 180ms, only when the change came from a pointer. Today's blocks stagger by 40ms (240ms each).
- Chart bars grow from the baseline once (400ms), the first time each chart is drawn. Scrubbing follows the finger or cursor with no delay.
- No animation on keyboard actions: the search palette (Ctrl+K, /) and keyboard tab changes appear at once.
- Reduced motion: opacity fades of 140ms or less, no movement and no press scaling.
- Current checkpoint: `@keyframes pulse` scales a ring from 1 to 1.6 while fading opacity .45 → 0 over 1.8s, infinite. Disabled under `prefers-reduced-motion`.
- Toast (batch 4): slides up 16px in 240ms; a success toast from a tap draws its check in 280ms; a 3px hairline shrinks over the 4.5s it stays.
- Segmented tabs (batch 4): on a pointer press the dark pill slides from the old tab to the new one in 180ms.
- Pull to refresh (batch 4, phones): at the top of Today and Help the arrow turns with the pull; past 72px it reads "Release to check for updates". The browser's own pull to refresh is off on phones.
- Carousels (batch 4, phones): Right Now and the meals scroll-snap with an 85% card and a peek of the next; the dots are 44px buttons and arrow keys move between cards.
- Staff shells (batch 5): faculty and maintenance use the same rail and dock as students; a dock label may be shorter than its rail label (Private concerns → Concerns).
- Charts (batch 5): one hue per chart (indigo for counts, teal for packages and the heatmap), values written as text, and a Show as table button on every chart. Drawn notice art uses graphite lines with one rose accent and is hidden from screen readers.
- New items enter with a 120ms opacity fade. The Today stagger is the only staggered reveal; no marketing reveals in a work tool.

## 7. Anti-Patterns (Banned)
- No emoji, no Inter, no pure black (#000000), no neon or outer glows, no purple-blue "AI" gradients.
- No more than one accent. Status tints and chart colours are never used as accents or on buttons.
- No three-equal-card feature rows, no centred hero sections, no filler like "Scroll to explore".
- No placeholder names (John Doe, Acme), no invented round metrics (99.9% resolved).
- No clichés: "Elevate", "Seamless", "Unleash", "Next-gen".
- No colour-only meaning: every status has a text label.
- No `div` buttons. Use real `<button>`, `<a>`, `<label>` and `<input>`.
- No custom cursors and no spinners.
