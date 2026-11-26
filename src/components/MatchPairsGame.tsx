import React, { useState, useMemo, useEffect } from 'react';
import { CheckCircle2, Link2, RotateCcw } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext';
import { sfxCorrect, sfxTap, sfxWrong, speakText } from '../utils/audio';

export interface MatchPair {
  id: string;
  left: string;
  right: string;
  rightIsEmoji?: boolean;
}

interface Props {
  titleEn: string;
  titleUz: string;
  pairs: MatchPair[];
  gameKey: string;
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const MatchPairsGame: React.FC<Props> = ({ titleEn, titleUz, pairs, gameKey }) => {
  const { t, awardPoints, markGameComplete } = useClassroom();
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Record<string, boolean>>({});
  const [wrongId, setWrongId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedLeft(null);
    setMatchedIds({});
    setWrongId(null);
  }, [gameKey]);

  const shuffledRights = useMemo(
    () => deterministicShuffle(pairs, gameKey),
    [pairs, gameKey]
  );

  const handleRightTap = (pairId: string) => {
    if (matchedIds[pairId] || !selectedLeft) return;
    if (selectedLeft === pairId) {
      const next = { ...matchedIds, [pairId]: true };
      setMatchedIds(next);
      setSelectedLeft(null);
      sfxCorrect();
      awardPoints(10, true);
      if (Object.keys(next).length === pairs.length) {
        markGameComplete(gameKey);
      }
    } else {
      sfxWrong();
      setWrongId(pairId);
      setTimeout(() => setWrongId(null), 500);
    }
  };

  return (
    <div className="game-panel animate-in">
      <div className="panel-header">
        <h2 className="panel-title">
          <Link2 size={24} aria-hidden="true" />
          {t(titleEn, titleUz)}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="corner-tab tabular-num">
            {Object.keys(matchedIds).length} / {pairs.length}
          </span>
          <button
            type="button"
            className="toy-btn neutral"
            onClick={() => {
              sfxTap();
              setMatchedIds({});
              setSelectedLeft(null);
            }}
          >
            <RotateCcw size={18} aria-hidden="true" />
            {t('Reset', 'Qayta')}
          </button>
        </div>
      </div>

      <p style={{ color: 'var(--ink-secondary)', fontWeight: 700 }}>
        {t(
          'Tap an English word on the left, then tap its matching card on the right.',
          'Chap tomondagi inglizcha so‘zni bosing, so‘ng o‘ng tomondagi mos juftini tanlang.'
        )}
      </p>

      <div className="match-board">
        <div className="match-col">
          {pairs.map((p) => {
            const isMatched = Boolean(matchedIds[p.id]);
            const isSel = selectedLeft === p.id;
            return (
              <button
                key={p.id}
                type="button"
                className="choice-pill"
                disabled={isMatched}
                data-selected={isSel}
                data-state={isMatched ? 'correct' : undefined}
                style={{ justifyContent: 'space-between', width: '100%' }}
                onClick={() => {
                  sfxTap();
                  speakText(p.left);
                  setSelectedLeft(isSel ? null : p.id);
                }}
              >
                <span>{p.left}</span>
                {isMatched && <CheckCircle2 size={18} aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <div className="match-col">
          {shuffledRights.map((p) => {
            const isMatched = Boolean(matchedIds[p.id]);
            const isWrong = wrongId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                className={`choice-pill ${isWrong ? 'shake-wrong' : ''}`}
                disabled={isMatched}
                data-state={isMatched ? 'correct' : isWrong ? 'wrong' : undefined}
                style={{
                  justifyContent: p.rightIsEmoji ? 'center' : 'flex-start',
                  fontSize: p.rightIsEmoji ? '1.85rem' : '0.98rem',
                  width: '100%',
                  textAlign: 'left',
                }}
                onClick={() => handleRightTap(p.id)}
              >
                {p.right}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
