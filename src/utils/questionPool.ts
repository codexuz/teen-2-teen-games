import rawBooks from '../data/books_data.json';
import { BookData } from '../types';

const BOOKS = rawBooks as BookData[];

export interface ArenaQuestion {
  id: string;
  bookId: string;
  bookTitle: string;
  unit: number;
  kind: 'choice' | 'tf' | 'vocab' | 'odd' | 'gap' | 'speak';
  prompt: string;
  promptUz?: string;
  options?: string[];
  answer: string;
  ttsText?: string;
  points: number;
}

export function getBookList() {
  return BOOKS.map((b) => ({ id: b.id, title: b.title, series: b.series, level: b.level, unitCount: b.units.length }));
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildArenaQuestions(bookFilter: string, unitFilter: number | 'all'): ArenaQuestion[] {
  const pool: ArenaQuestion[] = [];
  const allVocab: { en: string; uz: string }[] = [];

  for (const b of BOOKS) {
    if (b.series === 'Read Time') {
      for (const u of b.units) {
        u.vocab.forEach((v) => allVocab.push({ en: v.en, uz: v.uz }));
      }
    } else if (b.series === 'Word Time') {
      for (const u of b.units) {
        u.words.forEach((v) => allVocab.push({ en: v.en, uz: v.uz }));
      }
    } else if (b.series === 'Talk Time') {
      for (const u of b.units) {
        u.wordBank.forEach((v) => allVocab.push({ en: v.en, uz: v.uz }));
      }
    }
  }

  const pickDistractors = (correct: string, useUz: boolean) => {
    const cands = shuffle(
      allVocab
        .map((v) => (useUz ? v.uz : v.en))
        .filter((x) => x && x.toLowerCase() !== correct.toLowerCase())
    );
    const uniq: string[] = [];
    for (const c of cands) {
      if (!uniq.includes(c)) uniq.push(c);
      if (uniq.length === 2) break;
    }
    return shuffle([correct, ...uniq]);
  };

  for (const b of BOOKS) {
    if (bookFilter !== 'all' && b.id !== bookFilter) continue;

    if (b.series === 'Read Time') {
      for (const u of b.units) {
        if (unitFilter !== 'all' && u.unit !== unitFilter) continue;

        u.trueFalse.forEach((tf, idx) => {
          pool.push({
            id: `${b.id}-u${u.unit}-tf-${idx}`,
            bookId: b.id,
            bookTitle: b.title,
            unit: u.unit,
            kind: 'tf',
            prompt: tf.q,
            options: ['True', 'False'],
            answer: tf.answer === 'T' ? 'True' : 'False',
            ttsText: tf.q,
            points: 15,
          });
        });

        u.choose.forEach((ch, idx) => {
          pool.push({
            id: `${b.id}-u${u.unit}-ch-${idx}`,
            bookId: b.id,
            bookTitle: b.title,
            unit: u.unit,
            kind: 'choice',
            prompt: ch.q,
            options: ch.options,
            answer: ch.options[ch.answerIndex],
            ttsText: ch.q,
            points: 20,
          });
        });

        u.vocab.forEach((v, idx) => {
          if (v.uz) {
            pool.push({
              id: `${b.id}-u${u.unit}-voc-${idx}`,
              bookId: b.id,
              bookTitle: b.title,
              unit: u.unit,
              kind: 'vocab',
              prompt: `What does "${v.en}" mean in Uzbek?`,
              promptUz: `"${v.en}" so‘zining ma’nosi nima?`,
              options: pickDistractors(v.uz, true),
              answer: v.uz,
              ttsText: v.en,
              points: 15,
            });
          }
        });

        u.fillGaps.items.forEach((g, idx) => {
          const opts = shuffle([
            g.answer,
            ...u.fillGaps.wordBank.filter((w) => w.toLowerCase() !== g.answer.toLowerCase()).slice(0, 2),
          ]);
          pool.push({
            id: `${b.id}-u${u.unit}-gap-${idx}`,
            bookId: b.id,
            bookTitle: b.title,
            unit: u.unit,
            kind: 'gap',
            prompt: `${g.before} _____ ${g.after}`,
            options: opts,
            answer: g.answer,
            ttsText: `${g.before} ${g.answer} ${g.after}`,
            points: 20,
          });
        });
      }
    } else if (b.id === 'word-time-1') {
      for (const u of b.units) {
        if (unitFilter !== 'all' && u.unit !== unitFilter) continue;

        u.words.slice(0, 8).forEach((w, idx) => {
          if (w.uz) {
            pool.push({
              id: `${b.id}-u${u.unit}-voc-${idx}`,
              bookId: b.id,
              bookTitle: b.title,
              unit: u.unit,
              kind: 'vocab',
              prompt: `Choose the English word for "${w.uz}":`,
              promptUz: `"${w.uz}" ingliz tilida qanday aytiladi?`,
              options: pickDistractors(w.en, false),
              answer: w.en,
              ttsText: w.en,
              points: 15,
            });
          }
        });

        u.fillGaps.items.forEach((g, idx) => {
          const opts = shuffle([
            g.answer,
            ...u.fillGaps.wordBank.filter((w) => w.toLowerCase() !== g.answer.toLowerCase()).slice(0, 2),
          ]);
          pool.push({
            id: `${b.id}-u${u.unit}-gap-${idx}`,
            bookId: b.id,
            bookTitle: b.title,
            unit: u.unit,
            kind: 'gap',
            prompt: `${g.before} _____ ${g.after}`,
            options: opts,
            answer: g.answer,
            points: 20,
          });
        });
      }
    } else if (b.id === 'word-time-2') {
      for (const u of b.units) {
        if (unitFilter !== 'all' && u.unit !== unitFilter) continue;

        u.oddOneOut.forEach((o, idx) => {
          pool.push({
            id: `${b.id}-u${u.unit}-odd-${idx}`,
            bookId: b.id,
            bookTitle: b.title,
            unit: u.unit,
            kind: 'odd',
            prompt: 'Odd One Out — Which word does NOT belong?',
            promptUz: 'Ortiqcha so‘zni toping:',
            options: o.words,
            answer: o.answer,
            points: 20,
          });
        });

        u.match.slice(0, 4).forEach((m, idx) => {
          const otherWords = shuffle(u.match.filter((x) => x.word !== m.word).map((x) => x.word)).slice(0, 2);
          pool.push({
            id: `${b.id}-u${u.unit}-mat-${idx}`,
            bookId: b.id,
            bookTitle: b.title,
            unit: u.unit,
            kind: 'choice',
            prompt: `Which word means: "${m.definition}"?`,
            options: shuffle([m.word, ...otherWords]),
            answer: m.word,
            ttsText: m.word,
            points: 25,
          });
        });

        u.wordPower.items.slice(0, 4).forEach((wp, idx) => {
          const otherAns = shuffle(u.wordPower.items.filter((x) => x.answer !== wp.answer).map((x) => x.answer)).slice(0, 2);
          pool.push({
            id: `${b.id}-u${u.unit}-wp-${idx}`,
            bookId: b.id,
            bookTitle: b.title,
            unit: u.unit,
            kind: 'choice',
            prompt: `Word Power: ${wp.prompt}`,
            options: shuffle([wp.answer, ...otherAns]),
            answer: wp.answer,
            points: 25,
          });
        });
      }
    } else if (b.series === 'Talk Time') {
      for (const u of b.units) {
        if (unitFilter !== 'all' && u.unit !== unitFilter) continue;

        u.wordBank.slice(0, 6).forEach((w, idx) => {
          if (w.uz) {
            pool.push({
              id: `${b.id}-u${u.unit}-voc-${idx}`,
              bookId: b.id,
              bookTitle: b.title,
              unit: u.unit,
              kind: 'vocab',
              prompt: `Translate "${w.uz}" into English:`,
              promptUz: `"${w.uz}" so‘zini ingliz tilida toping:`,
              options: pickDistractors(w.en, false),
              answer: w.en,
              ttsText: w.en,
              points: 15,
            });
          }
        });

        u.talkTime.slice(0, 3).forEach((tq, idx) => {
          pool.push({
            id: `${b.id}-u${u.unit}-spk-${idx}`,
            bookId: b.id,
            bookTitle: b.title,
            unit: u.unit,
            kind: 'speak',
            prompt: tq.q,
            promptUz: tq.starter,
            answer: tq.starter,
            ttsText: tq.q,
            points: 25,
          });
        });
      }
    }
  }

  return shuffle(pool);
}
