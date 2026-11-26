import React, { useState, useEffect } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, Sparkles } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext';
import { sfxCorrect, sfxTap, sfxWrong, speakText } from '../utils/audio';

interface GapItem {
  before: string;
  after: string;
  answer: string;
}

interface Props {
  wordBank: string[];
  items: GapItem[];
  gameKey: string;
}

export const FillGapsGame: React.FC<Props> = ({ wordBank, items, gameKey }) => {
  const { t, awardPoints, markGameComplete } = useClassroom();
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [filled, setFilled] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);

  useEffect(() => {
    setSelectedWord(null);
    setFilled({});
    setChecked({});
    setWrongIdx(null);
  }, [gameKey]);

  const usedWords = new Set(Object.values(filled));

  const placeInGap = (idx: number) => {
    if (checked[idx]) return;
    if (selectedWord) {
      sfxTap();
      const nextFilled = { ...filled, [idx]: selectedWord };
      setFilled(nextFilled);
      setSelectedWord(null);
      if (selectedWord.toLowerCase() === items[idx].answer.toLowerCase()) {
        const nextChecked = { ...checked, [idx]: true };
        setChecked(nextChecked);
        sfxCorrect();
        speakText(`${items[idx].before} ${items[idx].answer} ${items[idx].after}`);
        awardPoints(10, true);
        if (Object.keys(nextChecked).length === items.length) {
          markGameComplete(gameKey);
        }
      } else {
        sfxWrong();
        setWrongIdx(idx);
        setTimeout(() => {
          setWrongIdx(null);
          setFilled((prev) => {
            const copy = { ...prev };
            delete copy[idx];
            return copy;
          });
        }, 650);
      }
      return;
    }

    if (filled[idx]) {
      sfxTap();
      setFilled((prev) => {
        const copy = { ...prev };
        delete copy[idx];
        return copy;
      });
    }
  };

  const revealAll = () => {
    sfxTap();
    const allF: Record<number, string> = {};
    const allC: Record<number, boolean> = {};
    items.forEach((it, i) => {
      allF[i] = it.answer;
      allC[i] = true;
    });
    setFilled(allF);
    setChecked(allC);
  };

  return (
    <div className="game-panel animate-in">
      <div className="panel-header">
        <h2 className="panel-title">
          <Sparkles size={24} aria-hidden="true" />
          {t('Fill the Gaps', 'Bo‘sh joylarni to‘ldiring')}
        </h2>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <span className="corner-tab tabular-num">
            {Object.keys(checked).length} / {items.length}
          </span>
          <button type="button" className="toy-btn neutral" onClick={revealAll}>
            <HelpCircle size={18} aria-hidden="true" />
            {t('Show Key', 'Kalit')}
          </button>
          <button
            type="button"
            className="toy-btn neutral"
            onClick={() => {
              sfxTap();
              setFilled({});
              setChecked({});
              setSelectedWord(null);
            }}
          >
            <RotateCcw size={18} aria-hidden="true" />
            {t('Reset', 'Qayta')}
          </button>
        </div>
      </div>

      <p style={{ color: 'var(--ink-secondary)', fontWeight: 700 }}>
        {t(
          'Step 1: Tap a word block below. Step 2: Tap a blank slot in a sentence!',
          '1-qadam: Pastdagi so‘z blokini bosing. 2-qadam: Gapdagi bo‘sh joyni bosing!'
        )}
      </p>

      <div className="choice-row" role="group" aria-label={t('Word bank', 'So‘zlar qutisi')}>
        {wordBank.map((w) => {
          const isUsed = usedWords.has(w);
          const isSel = selectedWord === w;
          return (
            <button
              key={w}
              type="button"
              className="choice-pill"
              disabled={isUsed}
              data-selected={isSel}
              onClick={() => {
                sfxTap();
                setSelectedWord(isSel ? null : w);
              }}
            >
              {w}
            </button>
          );
        })}
      </div>

      <ol className="quiz-list">
        {items.map((it, idx) => {
          const val = filled[idx];
          const ok = checked[idx];
          const isWrong = wrongIdx === idx;
          return (
            <li
              key={idx}
              className={`quiz-card ${isWrong ? 'shake-wrong' : ''}`}
              data-status={ok ? 'correct' : isWrong ? 'wrong' : undefined}
            >
              <div className="quiz-q" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                <span className="tabular-num">{idx + 1}.</span>
                <span>{it.before}</span>
                <button
                  type="button"
                  className="choice-pill"
                  data-state={ok ? 'correct' : isWrong ? 'wrong' : undefined}
                  style={{
                    minWidth: '115px',
                    justifyContent: 'center',
                    borderStyle: val ? 'solid' : 'dashed',
                  }}
                  onClick={() => placeInGap(idx)}
                >
                  {ok && <CheckCircle2 size={16} aria-hidden="true" />}
                  {val || (selectedWord ? t('Tap to place', 'Joylashtirish') : '______')}
                </button>
                <span>{it.after}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
