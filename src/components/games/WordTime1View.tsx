import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, CheckCircle2, Headphones, Lightbulb, RotateCcw, Shuffle, Sparkles, Volume2 } from 'lucide-react';
import { WordTime1Unit } from '../../types';
import { useClassroom } from '../../context/ClassroomContext';
import { sfxCorrect, sfxTap, sfxWrong, speakText } from '../../utils/audio';
import { FillGapsGame } from '../FillGapsGame';

type Tab = 'cards' | 'audioquiz' | 'unscramble' | 'gaps';

interface Props {
  unit: WordTime1Unit;
}

export const WordTime1View: React.FC<Props> = ({ unit }) => {
  const { t, awardPoints, markGameComplete } = useClassroom();
  const [tab, setTab] = useState<Tab>('cards');

  // Unscramble state per item
  const [placed, setPlaced] = useState<Record<number, number[]>>({});
  const [solvedUnsc, setSolvedUnsc] = useState<Record<number, boolean>>({});
  const [wrongUnsc, setWrongUnsc] = useState<number | null>(null);

  // Audio Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizWrong, setQuizWrong] = useState<string | null>(null);
  const [quizDone, setQuizDone] = useState(false);

  const baseKey = `wt1-u${unit.unit}`;

  useEffect(() => {
    setTab('cards');
    setPlaced({});
    setSolvedUnsc({});
    setWrongUnsc(null);
    setQuizIdx(0);
    setQuizWrong(null);
    setQuizDone(false);
  }, [baseKey]);

  const quizTargets = useMemo(() => unit.words.slice(0, 8), [unit.words]);
  const currentTarget = quizTargets[quizIdx % Math.max(1, quizTargets.length)];

  const quizOptions = useMemo(() => {
    if (!currentTarget) return [];
    const others = unit.words.filter((w) => w.en !== currentTarget.en).slice(0, 3);
    const pool = [currentTarget, ...others];
    return [...pool].sort((a, b) => a.en.localeCompare(b.en));
  }, [currentTarget, unit.words]);

  const handleTilePick = (itemIdx: number, letterIdx: number) => {
    if (solvedUnsc[itemIdx]) return;
    const item = unit.unscramble[itemIdx];
    const current = placed[itemIdx] || [];
    if (current.includes(letterIdx)) return;

    sfxTap();
    const nextPlaced = [...current, letterIdx];
    setPlaced((prev) => ({ ...prev, [itemIdx]: nextPlaced }));

    const targetClean = item.answer.replace(/\s+/g, '').toLowerCase();
    if (nextPlaced.length === item.letters.length) {
      const attempt = nextPlaced.map((i) => item.letters[i]).join('').toLowerCase();
      if (attempt === targetClean) {
        const nextSolved = { ...solvedUnsc, [itemIdx]: true };
        setSolvedUnsc(nextSolved);
        sfxCorrect();
        speakText(item.answer);
        awardPoints(15, true);
        if (Object.keys(nextSolved).length === unit.unscramble.length) {
          markGameComplete(`${baseKey}-unscramble`);
        }
      } else {
        sfxWrong();
        setWrongUnsc(itemIdx);
        setTimeout(() => {
          setWrongUnsc(null);
          setPlaced((prev) => ({ ...prev, [itemIdx]: [] }));
        }, 600);
      }
    }
  };

  const handleRemovePlaced = (itemIdx: number, pos: number) => {
    if (solvedUnsc[itemIdx]) return;
    sfxTap();
    setPlaced((prev) => ({
      ...prev,
      [itemIdx]: (prev[itemIdx] || []).filter((_, i) => i !== pos),
    }));
  };

  const handleQuizPick = (chosenEn: string) => {
    if (!currentTarget || quizDone) return;
    if (chosenEn === currentTarget.en) {
      sfxCorrect();
      awardPoints(10, true);
      if (quizIdx + 1 >= quizTargets.length) {
        setQuizDone(true);
        markGameComplete(`${baseKey}-audioquiz`);
      } else {
        const next = quizIdx + 1;
        setQuizIdx(next);
        setTimeout(() => speakText(quizTargets[next].en), 420);
      }
    } else {
      sfxWrong();
      setQuizWrong(chosenEn);
      setTimeout(() => setQuizWrong(null), 500);
    }
  };

  const tabs: { id: Tab; en: string; uz: string; icon: React.ReactNode }[] = [
    { id: 'cards', en: 'Picture Dictionary', uz: 'Rasmli lug‘at', icon: <BookOpen size={18} aria-hidden="true" /> },
    { id: 'audioquiz', en: 'Listen & Pick', uz: 'Tingla va Top', icon: <Headphones size={18} aria-hidden="true" /> },
    { id: 'unscramble', en: 'Unscramble Blitz', uz: 'Harflarni tuz', icon: <Shuffle size={18} aria-hidden="true" /> },
    { id: 'gaps', en: 'Fill Gaps', uz: 'Bo‘sh joy', icon: <Sparkles size={18} aria-hidden="true" /> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="activity-tabs" role="tablist" aria-label={t('Word Time 1 games', 'Word Time 1 o‘yinlari')}>
        {tabs.map((tb) => (
          <button
            key={tb.id}
            type="button"
            role="tab"
            className="activity-tab"
            aria-selected={tab === tb.id}
            onClick={() => {
              sfxTap();
              setTab(tb.id);
              if (tb.id === 'audioquiz' && currentTarget) {
                setTimeout(() => speakText(currentTarget.en), 200);
              }
            }}
          >
            {tb.icon}
            {t(tb.en, tb.uz)}
          </button>
        ))}
      </div>

      {tab === 'cards' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <BookOpen size={24} aria-hidden="true" />
              {t('Picture Dictionary (Tap any card to hear)', 'Rasmli lug‘at (eshitish uchun bosing)')}
            </h2>
            <span className="corner-tab tabular-num">{unit.words.length} {t('words', 'so‘z')}</span>
          </div>

          {unit.memoryTip && (
            <div className="arcade-callout" data-tone="word" style={{ justifyContent: 'flex-start' }}>
              <Lightbulb size={20} color="var(--series-word-shade)" aria-hidden="true" />
              <span>{unit.memoryTip}</span>
            </div>
          )}

          <div className="vocab-grid">
            {unit.words.map((w, i) => (
              <button
                key={i}
                type="button"
                className="vocab-tile"
                onClick={() => {
                  sfxTap();
                  speakText(w.en);
                }}
              >
                <span className="vocab-emoji" aria-hidden="true">{w.emoji || '📘'}</span>
                <span className="vocab-en">{w.en}</span>
                <span className="vocab-uz" lang="uz">{w.uz}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'audioquiz' && currentTarget && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <Headphones size={24} aria-hidden="true" />
              {t('Listen & Pick Challenge', 'Tingla va to‘g‘ri so‘zni top')}
            </h2>
            <span className="corner-tab tabular-num">
              {quizDone ? quizTargets.length : quizIdx} / {quizTargets.length}
            </span>
          </div>

          {quizDone ? (
            <div style={{ textAlign: 'center', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
              <CheckCircle2 size={56} color="var(--state-success-bright)" aria-hidden="true" />
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem' }}>
                {t('Awesome Listening!', 'Ajoyib tinglash!')}
              </h3>
              <button
                type="button"
                className="toy-btn primary"
                onClick={() => {
                  setQuizIdx(0);
                  setQuizDone(false);
                  speakText(quizTargets[0].en);
                }}
              >
                <RotateCcw size={18} aria-hidden="true" />
                {t('Play Again', 'Yana o‘ynash')}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
              <button
                type="button"
                className="toy-btn amber"
                style={{ fontSize: '1.25rem', padding: '16px 28px' }}
                onClick={() => speakText(currentTarget.en)}
              >
                <Volume2 size={26} aria-hidden="true" />
                {t('Hear Word Again', 'So‘zni qayta eshitish')}
              </button>
              <p style={{ fontWeight: 800, color: 'var(--ink-secondary)' }}>
                {t('Hint (Uzbek):', 'Yordam (O‘zbekcha):')} <strong lang="uz">{currentTarget.uz}</strong>
              </p>
              <div className="vocab-grid" style={{ width: '100%' }}>
                {quizOptions.map((opt) => (
                  <button
                    key={opt.en}
                    type="button"
                    className={`vocab-tile ${quizWrong === opt.en ? 'shake-wrong' : ''}`}
                    style={{
                      background: quizWrong === opt.en ? 'var(--state-error-soft)' : undefined,
                      borderColor: quizWrong === opt.en ? 'var(--state-error)' : undefined,
                    }}
                    onClick={() => handleQuizPick(opt.en)}
                  >
                    <span className="vocab-emoji" aria-hidden="true">{opt.emoji || '📘'}</span>
                    <span className="vocab-en">{opt.en}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'unscramble' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <Shuffle size={24} aria-hidden="true" />
              {t('Unscramble Blitz', 'Harflarni joyiga qo‘ying')}
            </h2>
            <span className="corner-tab tabular-num">
              {Object.keys(solvedUnsc).length} / {unit.unscramble.length}
            </span>
          </div>

          <ol className="quiz-list">
            {unit.unscramble.map((item, idx) => {
              const curPlaced = placed[idx] || [];
              const isSolved = solvedUnsc[idx];
              const isWrong = wrongUnsc === idx;
              return (
                <li
                  key={idx}
                  className={`quiz-card ${isWrong ? 'shake-wrong' : ''}`}
                  data-status={isSolved ? 'correct' : isWrong ? 'wrong' : undefined}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span className="quiz-q">
                      #{idx + 1} · <span lang="uz">{item.hintUz}</span> {item.emoji}
                    </span>
                    <button
                      type="button"
                      className="toy-btn neutral"
                      style={{ minHeight: '38px', padding: '6px 12px', fontSize: '0.9rem' }}
                      onClick={() => speakText(item.answer)}
                    >
                      <Volume2 size={16} aria-hidden="true" />
                      {t('Hint Audio', 'Tinglash')}
                    </button>
                  </div>

                  <div className="letter-row" aria-label={t('Placed letters', 'Tanlangan harflar')}>
                    {curPlaced.length === 0 ? (
                      <span style={{ color: 'var(--ink-muted)', fontWeight: 700 }}>
                        {t('Tap letter blocks below in order...', 'Pastdagi harf bloklarini tartib bilan bosing...')}
                      </span>
                    ) : (
                      curPlaced.map((li, pos) => (
                        <button
                          key={pos}
                          type="button"
                          className="letter-tile placed"
                          onClick={() => handleRemovePlaced(idx, pos)}
                        >
                          {item.letters[li]}
                        </button>
                      ))
                    )}
                    {isSolved && <CheckCircle2 size={22} color="var(--state-success)" aria-hidden="true" />}
                  </div>

                  {!isSolved && (
                    <div className="choice-row">
                      {item.letters.map((ch, li) => {
                        const used = curPlaced.includes(li);
                        return (
                          <button
                            key={li}
                            type="button"
                            className="letter-tile"
                            disabled={used}
                            style={{ opacity: used ? 0.35 : 1 }}
                            onClick={() => handleTilePick(idx, li)}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {tab === 'gaps' && (
        <FillGapsGame
          wordBank={unit.fillGaps.wordBank}
          items={unit.fillGaps.items}
          gameKey={`${baseKey}-gaps`}
        />
      )}
    </div>
  );
};
