export type Lang = 'en' | 'uz';

export type SeriesName = 'Read Time' | 'Talk Time' | 'Word Time';

export interface VocabItem {
  emoji?: string;
  en: string;
  uz: string;
}

export interface ReadTimeUnit {
  unit: number;
  title: string;
  emoji: string;
  topic: string;
  beforeYouRead: string;
  vocab: VocabItem[];
  reading: {
    genre: string;
    heading: string;
    meta: string;
    isChat: boolean;
    paragraphs: string[];
  };
  trueFalse: { q: string; answer: 'T' | 'F' }[];
  choose: { q: string; options: string[]; answerIndex: number }[];
  match: { word: string; emoji: string }[];
  fillGaps: {
    wordBank: string[];
    items: { before: string; after: string; answer: string }[];
  };
  wordSearch: {
    grid: string[];
    words: string[];
  };
  funFact: string;
  aboutYou: string[];
}

export interface WordTime1Unit {
  unit: number;
  title: string;
  grammar: string;
  topic: string;
  memoryTip: string;
  words: VocabItem[];
  unscramble: {
    hintUz: string;
    emoji: string;
    letters: string[];
    answer: string;
  }[];
  fillGaps: {
    wordBank: string[];
    items: { before: string; after: string; answer: string }[];
  };
}

export interface WordTime2Unit {
  unit: number;
  title: string;
  topic: string;
  words: VocabItem[];
  match: { word: string; definition: string }[];
  spellIt: { answer: string; pattern: string }[];
  oddOneOut: { words: string[]; answer: string }[];
  fillGaps: {
    wordBank: string[];
    items: { before: string; after: string; answer: string }[];
  };
  wordPower: {
    rule: string;
    items: { prompt: string; answer: string }[];
  };
  sayIt: { en: string; uz: string }[];
  wordSearch: {
    grid: string[];
    words: string[];
  };
  aboutMe: string[];
}

export type TalkGameType =
  | 'find_someone'
  | 'roll_talk'
  | 'board_game'
  | 'spinner'
  | 'guess_who'
  | 'bingo';

export interface TalkTimeUnit {
  unit: number;
  title: string;
  emoji: string;
  grammar: string;
  topic: string;
  wordBank: VocabItem[];
  grammarHelper: {
    lines: string[];
    tip: string;
  };
  talkTime: { q: string; starter: string }[];
  moreTalk: { q: string; starter: string }[];
  examples: { q: string; a: string }[];
  classSurvey: string;
  gameTime: {
    title: string;
    instructions: string;
    gameType: TalkGameType;
    items: string[];
  };
  miniTalk: {
    title: string;
    steps: string[];
    example: string;
    canDo: string[];
  };
}

export type BookData =
  | { id: 'read-time-1' | 'read-time-2'; title: string; series: 'Read Time'; level: string; units: ReadTimeUnit[] }
  | { id: 'word-time-1'; title: string; series: 'Word Time'; level: string; units: WordTime1Unit[] }
  | { id: 'word-time-2'; title: string; series: 'Word Time'; level: string; units: WordTime2Unit[] }
  | { id: 'talk-time-1' | 'talk-time-2'; title: string; series: 'Talk Time'; level: string; units: TalkTimeUnit[] };

export interface Team {
  id: string;
  name: string;
  color: string;
  shade: string;
  score: number;
  streak: number;
}
