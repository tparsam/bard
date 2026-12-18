# Bard design

The look of an antique sea chart on parchment, after the browser game Dérive (derive-ocean.com). Inspiration only: no assets copied.

## Rules

- **The chart is the interface.** The front page is the Al Dhafra coast, drawn from real coordinates. Risk lives on the map, not in cards.
- **Ink on paper.** No cards with drop shadows, no pills, no gradients. Separation comes from hairline rules, like a log book. The one raised object is the pinned note (place card, rescue steps).
- **Three voices of type.** EB Garamond for reading and titles (italic for dates and captions, small caps for risk levels); La Belle Aurore handwriting for place names and notes in the margin; nothing else. Arabic: Amiri and Aref Ruqaa in the same roles.
- **Risk is always a mark, a word and a colour.** ✓ Low alert (yellow), ! Stay alert (orange), !! High alert (red), ? where there is no data. The marks sit inside the chart circles and on the day ruler so people who cannot read can still use it. Never colour alone.
- **One authored motion:** the chart is painted in from left to right on load. High-risk marks swell slowly. Sections ink in once as they scroll into view. All of it stops under reduced motion.

## Layout

- **One column, one idea per section.** After the chart the page is a single 42rem column: this week, where to look, the rescue note, the January 2025 replay, install. Sections are separated by generous space (4.5 to 7.5rem) and one hairline. Nothing sits side by side.
- **The chart carries names and marks only.** The level words live in the lists below and in the place card, not next to every place name.
- **The hero holds the day ruler and one quiet line of three words under it:** This week, January 2025, Nearest to me. Short labels, wide gaps, no boxes.
- **Long detail is folded.** The eleven replay days and the scoring rules sit in native `<details>`.
- **Forms are log rows too.** The alert choices are plain checkboxes and radios on hairline rows, 52px tall, with one solid ink button (the only filled button besides the red call button).
- **The mark** (compass needle on parchment, `icons/icon.svg`) signs the footer with the name and the one-line promise.

## Tokens

| Token | Light (parchment) | Dark (night chart) |
|---|---|---|
| `--paper` | `#efe5cd` | `#0b3552` |
| `--paper-2` (notes) | `#e6d9bb` | `#0a2e47` |
| `--ink` | `#2a221a` | `#f6eedf` |
| `--ink-soft` | `#5b4b3a` | `#c9d6d6` |
| `--hand` (handwriting) | `#27486b` | `#bcd6e6` |
| `--sepia` (land stipple) | `#7a5532` | `#d9b98a` |
| `--place` (place names, slate ink) | `#2f4558` | `#d6e6f2` |
| `--low` (yellow) | `#7a6200` | `#f2d24b` |
| `--watch` (orange) | `#a04e00` | `#ffa04d` |
| `--high` (red) | `#a32f26` | `#ff7a6e` |
| `--line` / `--hair` | ink at 55% / 28% | cream at 45% / 22% |

- Radius: none, except round risk dots.
- Motion easing: `cubic-bezier(.16, 1, .3, 1)`.
- Paper grain: SVG fractal noise at 7% plus a soft vignette.
- Tap targets: 44px minimum; chart marks have a 34-unit invisible hit circle.

## Chart

- Projection: x = (lon − 51.45) / 2.5 × 1600, y = (25.25 − lat) / 1.5 × 1000. Phones zoom to the coast (viewBox `215 290 1120 640`).
- Sea: broken horizontal hatching. Land and islands: stipple with contour rings. Compass rose with the red needle, top right.
- Coastline and island outlines are approximate. The page says so ("sketch chart, not for navigation").
