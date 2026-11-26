import React, { useState, useMemo, useEffect } from 'react';
import { CheckCircle2, RotateCcw, Search, Volume2 } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext';
import { sfxCorrect, sfxTap, sfxWrong, speakText } from '../utils/audio';

interface Props {
  grid: string[];
  words: string[];
  gameKey: string;
}

type Coord = [number, number];

function getLineCells(a: Coord, b: Coord): Coord[] {
  const dr = b[0] - a[0];
  const dc = b[1] - a[1];
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  if (steps === 0) return [a];
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return [];
  const stepR = dr === 0 ? 0 : dr / Math.abs(dr);
  const stepC = dc === 0 ? 0 : dc / Math.abs(dc);
  const cells: Coord[] = [];
  for (let i = 0; i <= steps; i++) {
    cells.push([a[0] + stepR * i, a[1] + stepC * i]);
  }
  return cells;
}

export const WordSearchGame: React.FC<Props> = ({ grid, words, gameKey }) => {
  const { t, awardPoints, markGameComplete } = useClassroom();
  const [startCell, setStartCell] = useState<Coord | null>(null);
  const [hoverCell, setHoverCell] = useState<Coord | null>(null);
  const [foundWords, setFoundWords] = useState<Record<string, Coord[]>>({});
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    setStartCell(null);
    setHoverCell(null);
    setFoundWords({});
    setDragging(false);
  }, [gameKey]);

  const normalizedWords = useMemo(
    () =>
      words.map((w) => ({
        display: w,
        clean: w.replace(/[^A-Za-z]/g, '').toUpperCase(),
      })),
    [words]
  );

  const foundCellSet = useMemo(() => {
    const s = new Set<string>();
    Object.values(foundWords).forEach((coords) => {
      coords.forEach(([r, c]) => s.add(`${r},${c}`));
    });
    return s;
  }, [foundWords]);

  const selectingCells = useMemo(() => {
    if (!startCell) return new Set<string>();
    const end = hoverCell || startCell;
    const line = getLineCells(startCell, end);
    return new Set(line.map(([r, c]) => `${r},${c}`));
  }, [startCell, hoverCell]);

  const tryCommitSelection = (a: Coord, b: Coord) => {
    const line = getLineCells(a, b);
    if (line.length < 2) return false;
    const str = line.map(([r, c]) => grid[r][c]).join('');
    const rev = str.split('').reverse().join('');
    const hit = normalizedWords.find(
      (nw) => !foundWords[nw.display] && (nw.clean === str || nw.clean === rev)
    );
    if (hit) {
      const next = { ...foundWords, [hit.display]: line };
      setFoundWords(next);
      sfxCorrect();
      speakText(hit.display);
      awardPoints(15, true);
      if (Object.keys(next).length === normalizedWords.length) {
        markGameComplete(gameKey);
      }
      return true;
    }
    return false;
  };

  const handleCellClick = (r: number, c: number) => {
    if (dragging) return;
    if (!startCell) {
      sfxTap();
      setStartCell([r, c]);
      setHoverCell([r, c]);
      return;
    }
    if (startCell[0] === r && startCell[1] === c) {
      setStartCell(null);
      setHoverCell(null);
      return;
    }
    const ok = tryCommitSelection(startCell, [r, c]);
    if (!ok) {
      sfxWrong();
    }
    setStartCell(null);
    setHoverCell(null);
  };

  const handlePointerDown = (r: number, c: number) => {
    setStartCell([r, c]);
    setHoverCell([r, c]);
    setDragging(true);
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    if (startCell && hoverCell && (startCell[0] !== hoverCell[0] || startCell[1] !== hoverCell[1])) {
      const ok = tryCommitSelection(startCell, hoverCell);
      if (!ok) sfxWrong();
      setStartCell(null);
      setHoverCell(null);
    }
    setTimeout(() => setDragging(false), 30);
  };

  const solvedCount = Object.keys(foundWords).length;

  return (
    <div className="game-panel animate-in" onPointerUp={handlePointerUp}>
      <div className="panel-header">
        <h2 className="panel-title">
          <Search size={24} aria-hidden="true" />
          {t('Word Search Puzzle', 'So‘z qidirish o‘yini')}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="corner-tab tabular-num">
            {solvedCount} / {normalizedWords.length} {t('found', 'topildi')}
          </span>
          <button
            type="button"
            className="toy-btn neutral"
            onClick={() => {
              sfxTap();
              setFoundWords({});
              setStartCell(null);
            }}
          >
            <RotateCcw size={18} aria-hidden="true" />
            {t('Reset', 'Qayta')}
          </button>
        </div>
      </div>

      <p style={{ color: 'var(--ink-secondary)', fontWeight: 700 }}>
        {t(
          'Drag across letters OR tap the first letter then the last letter of a hidden word.',
          'Harflar ustidan suring YOKI so‘zning birinchi va oxirgi harfini bosing.'
        )}
      </p>

      <div className="ws-layout">
        <div className="ws-grid" role="grid" aria-label={t('10 by 10 word search grid', '10 ga 10 so‘z qidirish jadvali')}>
          {grid.map((row, r) =>
            row.split('').map((ch, c) => {
              const key = `${r},${c}`;
              return (
                <button
                  key={key}
                  type="button"
                  className="ws-cell"
                  data-found={foundCellSet.has(key)}
                  data-selecting={selectingCells.has(key)}
                  onPointerDown={() => handlePointerDown(r, c)}
                  onPointerEnter={() => {
                    if (dragging || startCell) setHoverCell([r, c]);
                  }}
                  onClick={() => handleCellClick(r, c)}
                  aria-label={`Row ${r + 1} column ${c + 1}, letter ${ch}`}
                >
                  {ch}
                </button>
              );
            })
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>
            {t('Find these 8 words (tap to listen):', 'Ushbu 8 ta so‘zni toping (tinglash uchun bosing):')}
          </h3>
          <div className="ws-words">
            {normalizedWords.map((nw) => {
              const isFound = Boolean(foundWords[nw.display]);
              return (
                <button
                  key={nw.display}
                  type="button"
                  className="ws-word-pill"
                  data-found={isFound}
                  onClick={() => speakText(nw.display)}
                >
                  {isFound ? <CheckCircle2 size={18} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
                  {nw.display}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
