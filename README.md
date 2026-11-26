# Teen2Teen Classroom Arcade

Interactive desktop (Tauri) and Android (Capacitor) classroom game app built from all 6 **Teen2Teen 1 & 2** workbooks (*Read Time! 1 & 2*, *Talk Time! 1 & 2*, and *Word Time! 1 & 2* — **72 units total**).

## Features

- **Classroom Rivalry Arena (3 Competitive Modes):**
  - **Baamboozle Tile Battle:** Configurable 12/16/24-tile mystery board across any book/unit or all 72 units mixed, with countdown timers (`10s–30s`), Steal/Swap/Double/Boom/Gift/Extra-Turn power-up tiles, steal attempts on timeouts, and a final Victory Podium.
  - **60s Speed Blitz:** Rapid-fire countdown showdown with consecutive streak multipliers (`2x`, `3x`) and instant leaderboard updates.
  - **Classroom Tug-of-War:** Alternating team rope-pull battle with live timer bonuses (`<5s` pulls 2 steps!) and victory celebration.
- **72 Curriculum Units Across 6 Books:**
  - **Read Time! 1 & 2 (24 units):** Bilingual key vocabulary, read-aloud stories & chats, True or False, Quiz Choice, Word-to-Picture Match, Fill the Gaps, 10×10 Word Search, and Fun Facts.
  - **Talk Time! 1 & 2 (24 units):** Word Bank, Grammar Helper, 10 guided Talk Time & More Talk speaking prompts, Class Survey, 30-second My Mini Talk timer with self-check stars, and 6 interactive classroom games (**Roll & Talk Dice**, **8-Slice Spinner Wheel**, **14-Space Team Board Game**, **3×3 Classroom Bingo**, **Mystery Guess Cards**, and **Find Someone Who**).
  - **Word Time! 1 & 2 (24 units):** Picture Dictionary & Word Bank, Listen & Pick audio quiz, Unscramble Blitz, Definition Match, Spell It, Odd One Out, Fill the Gaps, Word Power, Say It dialogues, and 10×10 Word Search.
- **Classroom Team Mode & Solo Mode:** Switch between 2–4 customizable teams with a live scoreboard or solo star progress tracking.
- **Offline Edge TTS & Synthesized Sound Effects:** 1,224 pre-generated offline English pronunciation MP3s (`en-US-AnaNeural`) plus Web Audio API arcade sound effects and confetti celebrations.
- **English / O'zbekcha Bilingual Toggle:** Supports young learners aged 7–13 across Uzbekistan classrooms.

## Commands

```bash
# Web development
npm install
npm run dev
npm run build

# Desktop / Interactive Board (Tauri v2)
npm run tauri:dev
npm run tauri:build

# Android (Capacitor)
npm run cap:sync
cd android && ./gradlew assembleDebug
```
