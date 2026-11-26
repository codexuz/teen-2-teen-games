# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

tauri + capacitor (for interactive board): React + TypeScript + Vite web application packaged as a native Desktop Interactive Board app via Tauri and a native Android app via Capacitor.

## Users

- **Primary learners:** Children aged 7–13 learning English (CEFR A1–A2) in Uzbekistan with English + O'zbekcha bilingual support.
- **Classroom teachers:** English teachers leading interactive games on a classroom interactive board / projector or tablet.

## Product Purpose

Turn the 6 Teen2Teen English learning books (*Read Time! 1 & 2*, *Talk Time! 1 & 2*, and *Word Time! 1 & 2*) into an offline-capable, playful, colorful classroom and solo game application for desktop interactive boards and Android devices. Success means every unit's reading, vocabulary, and speaking games work interactively with instant verification, bilingual English/O'zbekcha support, and seamless Classroom Team Mode (2–4 teams) alongside Solo Student Practice.

## Positioning

Unlike generic quiz apps, this app directly powers the 72 units of the Teen2Teen 1 & 2 Uzbekistan curriculum — including its exact texts, bilingual word banks, answer keys, and physical classroom games (Dice Roll & Talk, Pencil Spinners, Board Games, Bingo Caller & Cards, Guess Who/Device/Day, Find Someone Who, Word Search, Unscramble, Spell It, Odd One Out, Fill the Gaps, Match, Word Power, True/False, and Choose the Answer).

## Operating Context

- **Classroom Team / Interactive Board Mode:** Displayed on large classroom touchscreens or projectors (16:9 landscape), 2–4 teams compete using large tap targets, live scoreboard, countdown timers, animated dice/spinners, and teacher answer reveal controls.
- **Solo Student / Pair Mode:** Played on Android tablets/phones (portrait & landscape) or classroom PCs with star progress tracking, self-paced exercises, and bilingual hint toggles.
- **Offline-first classroom reliability:** All 72 units, game boards, sound effects (synthesized via Web Audio API), and read-aloud support (Web Speech API with graceful fallback) run locally without requiring internet access.

## Capabilities and Constraints

- Covers all 6 PDF workbooks (12 units each = 72 units total):
  - *Read Time! 1* & *Read Time! 2*: Reading passages, Before You Read vocabulary, True/False, Choose the Answer, Match, Fill the Gaps, Word Search, Fun Facts.
  - *Word Time! 1*: Picture Dictionary (12–16 bilingual words + Memory Tips), Unscramble, Fill the Gaps.
  - *Word Time! 2*: Word Bank, Match (definitions), Spell It (missing letters), Odd One Out, Fill the Gaps, Word Power (grammar/morphology rules), Say It!, Word Search.
  - *Talk Time! 1* & *Talk Time! 2*: Word Bank, Grammar Helper, Talk Time & More Talk prompts with sentence starters and examples, Class Survey, interactive Game Time (Board Games, Dice Games, Spinners, Bingo, Guess Cards, Find Someone Who), and My Mini Talk (30s timer + self-check stars).
- English / O'zbekcha bilingual UI & instruction toggle.
- Playful, high-legibility UI suitable for ages 7–13 and readable from across a classroom on an interactive board.
- Target repository: `https://github.com/codexuz/teen-2-teen-games.git`.

## Brand Commitments

- Playful and colorful aesthetic suitable for children aged 7–13, aligned with the Teen2Teen 1 & 2 curriculum.
- Built-in English + O'zbekcha support faithful to the source books.

## Evidence on Hand

Six source PDF workbooks in the project root:
- `Read_Time_1 (2).pdf` (51 pages, 12 units + Answer key)
- `Read_Time_2 (2).pdf` (51 pages, 12 units + Answer key)
- `Talk_Time_1 (2).pdf` (50 pages, 12 units)
- `Talk_Time_2 (2).pdf` (50 pages, 12 units)
- `Word_Time_1.pdf` (27 pages, 12 units + Answer key)
- `Word_Time_2.pdf` (56 pages, 12 units + Answer key + A–Z Word list)

## Product Principles

1. **Classroom-first legibility & touch:** Every button, board tile, word search cell, and scoreboard must be effortlessly tappable on a 65-inch interactive board and a 6-inch Android phone alike.
2. **Real book fidelity:** Every game uses the exact stories, vocabulary, Uzbek translations, and verified answer keys from the 6 books — never generic placeholder content.
3. **Zero-friction switching between Team Battle and Solo Play:** Any unit or game launches immediately in Solo Practice or 2–4 Team Classroom Mode.
4. **Playful feedback without clutter:** Crisp celebratory micro-animations, clear correct/try-again states, and consistent visual language across all 6 books and game types.
5. **Works offline in any classroom:** Zero runtime dependency on external servers or hosted fonts/assets.

## Accessibility & Inclusion

- High-contrast text (≥4.5:1 body, ≥3:1 large display) for bright classroom projectors and sunlit classrooms.
- Full keyboard navigation, clear focus rings, and generous touch targets (≥48px).
- Bilingual English / O'zbekcha labels for young learners at A1–A2 level.
