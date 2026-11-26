---
name: Teen2Teen Classroom Arcade
description: Toy-Block Arcade Console design system for 6 Teen2Teen interactive classroom game books (ages 7–13).
colors:
  playground-sky: "#F4F7FF"
  card-surface: "#FFFFFF"
  soft-tint: "#EEF2FF"
  indigo-command: "#312E81"
  indigo-deep: "#1E1B4B"
  indigo-pill: "#4338CA"
  read-coral: "#FF5A36"
  read-coral-shade: "#C2410C"
  talk-cyan: "#0891B2"
  talk-cyan-bright: "#06B6D4"
  talk-cyan-shade: "#0E7490"
  word-amber: "#F59E0B"
  word-amber-shade: "#B45309"
  success-emerald: "#10B981"
  success-emerald-shade: "#047857"
  error-rose: "#E11D48"
  ink-primary: "#1E1B4B"
  ink-secondary: "#475569"
typography:
  display:
    fontFamily: "Fredoka, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
  label:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 800
    letterSpacing: "0.02em"
rounded:
  pill: "999px"
  btn: "16px"
  card: "22px"
  hero: "26px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.indigo-pill}"
    textColor: "{colors.card-surface}"
    rounded: "{rounded.btn}"
    padding: "12px 20px"
  button-coral:
    backgroundColor: "{colors.read-coral}"
    textColor: "{colors.card-surface}"
    rounded: "{rounded.btn}"
    padding: "12px 20px"
  card-unit:
    backgroundColor: "{colors.card-surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "16px"
---

# Design System: Teen2Teen Classroom Arcade

## Overview

**Creative North Star: "Toy-Block Arcade Console"**

Teen2Teen Classroom Arcade turns 6 children's English workbooks (72 units) into a joyful, tactile classroom console readable from the back row of an interactive whiteboard and effortless to tap on an Android tablet. Surfaces sit on a crisp daylight sky canvas (`#F4F7FF`) anchored by a deep indigo command bar (`#312E81`).

Instead of flat SaaS cards or generic quiz templates, every interactive control feels like a molded toy brick with a soft-blurred layered drop lip that depresses physically on tap, paired with exponential ease-out motion (`cubic-bezier(0.16, 1, 0.3, 1)`) and celebratory confetti.

**Key Characteristics:**
- Tactile 3D push-button depth without uneven rounded corner borders.
- Strict color-coding across the 3 book families: Coral (`#FF5A36`) for *Read Time*, Cyan (`#0891B2`) for *Talk Time*, and Amber (`#F59E0B`) for *Word Time*.
- Self-hosted `Fredoka` and `Nunito` typography for 100% offline classroom reliability.

## Colors

The palette pairs a bright, high-contrast daylight canvas with saturated toy-block accents reserved strictly for curriculum series and game feedback.

### Primary
- **Indigo Command** (#312E81): Top scoreboard command bar and primary action authority.
- **Indigo Pill** (#4338CA): Interactive toggles and primary action buttons.

### Secondary
- **Read Coral** (#FF5A36): Exclusively marks *Read Time! 1 & 2* navigation, numerals, and reading controls.
- **Talk Cyan** (#0891B2): Exclusively marks *Talk Time! 1 & 2* navigation, dice, and speaking controls.
- **Word Amber** (#F59E0B): Exclusively marks *Word Time! 1 & 2* navigation, focus rings, and brand blocks.

### Neutral
- **Playground Sky** (#F4F7FF): Main viewport canvas with subtle dot-grid texture.
- **Card Surface** (#FFFFFF): Elevated unit cards and interactive game panels.
- **Ink Primary** (#1E1B4B): High-contrast primary copy and headings.
- **Ink Secondary** (#475569): Bilingual subtitles and instructions.

### Named Rules
**The Series Color Rule.** Coral, Cyan, and Amber belong exclusively to *Read Time*, *Talk Time*, and *Word Time* respectively; correct/incorrect feedback always uses Emerald (`#10B981`) and Rose (`#E11D48`).

**The Shape + Icon + Fill Rule.** Every interactive game state encodes correctness with an explicit icon (`CheckCircle2` / `XCircle`) and text/shape change alongside color.

## Typography

**Display Font:** `Fredoka` (self-hosted via `@fontsource/fredoka`, weights 500–700)
**Body Font:** `Nunito` (self-hosted via `@fontsource/nunito`, weights 600–900)

**Character:** Rounded, friendly display forms for ages 7–13 paired with crisp geometric legibility and `tabular-nums` for team scores, unit numerals, and countdown timers.

### Hierarchy
- **Display** (700, `clamp(2.1rem, 4vw, 3rem)`, 1.0): Monumental unit numerals (`01`–`12`).
- **Headline** (700, `clamp(1.35rem, 2.8vw, 2rem)`, 1.15): Active unit and book headings.
- **Title** (700, `1.25rem`, 1.2): Unit cards and game panel headers.
- **Body** (700, `1rem`, 1.5–1.65): Story passages (max measure `75ch`), quiz questions, and instructions.
- **Label** (800, `0.78rem`, 0.02em): Corner metadata tabs (`UNIT 01 · A1`).

## Layout

Desktop and interactive boards use a sticky top command bar (`84px`), a `272px` left 6-book rail, and a spacious central game stage (`max-width: 1600px`). Below `960px` (Android tablets/phones), the book rail collapses into a horizontal swipe strip above the stage. All interactive targets maintain at least `48px` touch height.

## Elevation & Depth

Tactile depth is achieved exclusively through multi-layered `box-shadow` (a crisp colored bottom lip paired with a soft blurred ambient drop shadow) rather than heavy `border-bottom` strokes that clash with rounded corners.

### Shadow Vocabulary
- **Card Elevation** (`box-shadow: 0 8px 22px -6px rgba(30, 27, 75, 0.1)`): Resting unit cards and game panels.
- **Tactile Push Lip** (`box-shadow: 0 5px 0 <shade>, 0 10px 20px -6px rgba(30, 27, 75, 0.16)`): Interactive arcade buttons and team chips; compresses smoothly on `:active`.

## Shapes

Generous rounded rectangles (`16px` buttons, `22px` unit cards, `26px` game stages, `999px` speaking waveform pill) with crisp `2px–3px` perimeter strokes and `10px` custom scrollbars.

## Components

### Buttons
- **Shape:** `16px` radius, `min-height: 48px`, `12px 20px` padding.
- **Primary / Series:** Filled in `#4338CA` (or series hue) with `#FFFFFF` label and matching tactile bottom shadow.
- **Hover / Active:** Lifts `-2px` on hover; depresses `+3px` on press. Focus uses `3px solid #F59E0B` with `3px` offset.

### Cards / Containers
- **Corner Style:** `22px–26px` radius on `#FFFFFF` ground with `#DCE4F5` `3px` border and corner metadata tab.

### Navigation
- **Top Command Bar:** Full-bleed `#312E81` shell hosting brand block, live jumping Team Scoreboard, Mode toggle, EN/O'Z toggle, SFX switch, and FX Pause toggle.
- **Left Book Rail:** 6 book selector tabs with level & unit-count pills.

## Do's and Don'ts

### Do:
- **Do** encode game states with shape + icon + color together.
- **Do** keep motion on compositor `transform` and `opacity` with exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`), respecting `prefers-reduced-motion` and the in-app `FX` toggle.
- **Do** preserve `≥48px` tap targets for interactive boards and Android touchscreens.

### Don't:
- **Don't** place eyebrow/kicker labels above headings.
- **Don't** mix thick `border-bottom` strokes onto rounded cards; use layered `box-shadow` instead.
- **Don't** fetch remote fonts or audio at runtime; keep `@fontsource` and Edge TTS MP3s bundled locally.
