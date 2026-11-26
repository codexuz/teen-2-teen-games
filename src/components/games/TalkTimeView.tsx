import React, { useState, useEffect, useMemo } from 'react';
import { Award, BookOpen, CheckCircle2, Dices, Eye, Flag, MessageSquare, Mic, Play, RotateCcw, Sparkles, Star, Timer, Users, Volume2 } from 'lucide-react';
import { TalkTimeUnit } from '../../types';
import { useClassroom } from '../../context/ClassroomContext';
import { fireConfetti, sfxCorrect, sfxDiceTick, sfxSpinTick, sfxTap, sfxVictory, speakText } from '../../utils/audio';

type Tab = 'gametime' | 'talk' | 'words' | 'minitalk';

interface Props {
  bookId: string;
  unit: TalkTimeUnit;
}

const WHEEL_COLORS = ['#FF5A36', '#0891B2', '#F59E0B', '#10B981', '#6366F1', '#EC4899', '#14B8A6', '#F97316'];

function checkBingoWin(marked: boolean[]): boolean {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  return lines.some(([a, b, c]) => marked[a] && marked[b] && marked[c]);
}

export const TalkTimeView: React.FC<Props> = ({ bookId, unit }) => {
  const { t, teams, activeTeamIndex, mode, awardPoints, markGameComplete } = useClassroom();
  const [tab, setTab] = useState<Tab>('gametime');

  // Dice game state
  const [diceValue, setDiceValue] = useState<number>(1);
  const [isRolling, setIsRolling] = useState(false);

  // Spinner wheel state
  const [wheelAngle, setWheelAngle] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedSlice, setSelectedSlice] = useState<number | null>(null);

  // Board game state (positions 0 = START, 1..12 = squares, 13 = FINISH)
  const [positions, setPositions] = useState<number[]>([0, 0, 0, 0]);
  const [boardPromptIdx, setBoardPromptIdx] = useState<number | null>(null);

  // Bingo state
  const [bingoMarked, setBingoMarked] = useState<boolean[]>(Array(9).fill(false));
  const [bingoWon, setBingoWon] = useState(false);

  // Guess Who / Find Someone Who state
  const [guessIdx, setGuessIdx] = useState(0);
  const [guessRevealed, setGuessRevealed] = useState(false);
  const [foundNames, setFoundNames] = useState<Record<number, string>>({});

  // Talk Time question card state
  const [qIdx, setQIdx] = useState(0);
  const [showStarter, setShowStarter] = useState(true);

  // Mini Talk 30s Timer & Stars
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [timerRunning, setTimerRunning] = useState(false);
  const [miniStars, setMiniStars] = useState<boolean[]>([false, false, false]);

  const baseKey = `${bookId}-u${unit.unit}`;

  useEffect(() => {
    setTab('gametime');
    setDiceValue(1);
    setIsRolling(false);
    setSelectedSlice(null);
    setPositions([0, 0, 0, 0]);
    setBoardPromptIdx(null);
    setBingoMarked(Array(9).fill(false));
    setBingoWon(false);
    setGuessIdx(0);
    setGuessRevealed(false);
    setFoundNames({});
    setQIdx(0);
    setSecondsLeft(30);
    setTimerRunning(false);
    setMiniStars([false, false, false]);
  }, [baseKey]);

  useEffect(() => {
    if (!timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      sfxVictory();
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [timerRunning, secondsLeft]);

  const allQuestions = useMemo(() => [...unit.talkTime, ...unit.moreTalk], [unit.talkTime, unit.moreTalk]);

  const rollDice = (onDone?: (face: number) => void) => {
    if (isRolling) return;
    setIsRolling(true);
    let ticks = 0;
    const iv = setInterval(() => {
      ticks++;
      sfxDiceTick();
      const temp = Math.floor(Math.random() * 6) + 1;
      setDiceValue(temp);
      if (ticks >= 10) {
        clearInterval(iv);
        const finalFace = Math.floor(Math.random() * 6) + 1;
        setDiceValue(finalFace);
        setIsRolling(false);
        sfxCorrect();
        onDone?.(finalFace);
      }
    }, 85);
  };

  const spinWheel = () => {
    const count = Math.max(1, unit.gameTime.items.length);
    if (isSpinning) return;
    setIsSpinning(true);
    const chosen = Math.floor(Math.random() * count);
    const sliceDeg = 360 / count;
    // Align chosen slice top-center (pointer at 0deg top)
    const targetMod = (360 - (chosen * sliceDeg + sliceDeg / 2) + 360) % 360;
    const extraSpins = 360 * 4;
    const nextAngle = wheelAngle - (wheelAngle % 360) + extraSpins + targetMod;
    setWheelAngle(nextAngle);

    let tickCount = 0;
    const tickIv = setInterval(() => {
      tickCount++;
      sfxSpinTick();
      if (tickCount >= 14) clearInterval(tickIv);
    }, 160);

    setTimeout(() => {
      setIsSpinning(false);
      setSelectedSlice(chosen);
      sfxCorrect();
      speakText(unit.gameTime.items[chosen]);
    }, 2600);
  };

  const handleBoardRoll = () => {
    const teamIdx = mode === 'team' ? activeTeamIndex % teams.length : 0;
    rollDice((face) => {
      setPositions((prev) => {
        const copy = [...prev];
        const nextPos = Math.min(unit.gameTime.items.length + 1, copy[teamIdx] + face);
        copy[teamIdx] = nextPos;
        if (nextPos >= unit.gameTime.items.length + 1) {
          setBoardPromptIdx(null);
          sfxVictory();
          awardPoints(30, true);
          markGameComplete(`${baseKey}-board`);
        } else {
          setBoardPromptIdx(nextPos - 1);
          speakText(unit.gameTime.items[nextPos - 1]);
        }
        return copy;
      });
    });
  };

  const toggleBingoCell = (idx: number) => {
    sfxTap();
    setBingoMarked((prev) => {
      const next = prev.map((v, i) => (i === idx ? !v : v));
      if (!bingoWon && checkBingoWin(next)) {
        setBingoWon(true);
        sfxVictory();
        awardPoints(25, true);
        markGameComplete(`${baseKey}-bingo`);
      }
      return next;
    });
  };

  const tabs: { id: Tab; en: string; uz: string; icon: React.ReactNode }[] = [
    { id: 'gametime', en: 'Classroom Game', uz: 'Sinf o‘yini', icon: <Dices size={18} aria-hidden="true" /> },
    { id: 'talk', en: 'Talk Prompts (10)', uz: 'Savol-javob (10)', icon: <MessageSquare size={18} aria-hidden="true" /> },
    { id: 'words', en: 'Words & Grammar', uz: 'So‘z va Grammatika', icon: <BookOpen size={18} aria-hidden="true" /> },
    { id: 'minitalk', en: 'My Mini Talk', uz: '30s Nutq', icon: <Mic size={18} aria-hidden="true" /> },
  ];

  const gt = unit.gameTime;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="activity-tabs" role="tablist" aria-label={t('Talk Time activities', 'Gapirish mashqlari')}>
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
            }}
          >
            {tb.icon}
            {t(tb.en, tb.uz)}
          </button>
        ))}
      </div>

      {tab === 'gametime' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                <Dices size={24} aria-hidden="true" />
                {gt.title}
              </h2>
              <p style={{ color: 'var(--ink-secondary)', fontWeight: 700, marginTop: '4px' }}>{gt.instructions}</p>
            </div>
            <button
              type="button"
              className="toy-btn success"
              onClick={() => {
                sfxCorrect();
                awardPoints(15, true);
                fireConfetti();
              }}
            >
              <Award size={18} aria-hidden="true" />
              {mode === 'team'
                ? `${t('Award Point to', 'Ball berish:')} ${teams[activeTeamIndex % teams.length]?.name}`
                : t('Earn Star!', 'Yulduz olish!')}
            </button>
          </div>

          {gt.gameType === 'roll_talk' && (
            <div className="dice-stage">
              <div className={`dice-cube tabular-num ${isRolling ? 'dice-rolling' : ''}`} aria-live="polite">
                {diceValue}
              </div>
              <button type="button" className="toy-btn cyan" onClick={() => rollDice((f) => speakText(gt.items[(f - 1) % gt.items.length] || ''))} disabled={isRolling}>
                <Dices size={22} aria-hidden="true" />
                {isRolling ? t('Rolling...', 'Aylanmoqda...') : t('Roll Dice!', 'Kubik tashlash!')}
              </button>
              <div className="quiz-list" style={{ width: '100%' }}>
                {gt.items.map((item, idx) => {
                  const active = diceValue === idx + 1 && !isRolling;
                  return (
                    <div
                      key={idx}
                      className="quiz-card"
                      data-status={active ? 'correct' : undefined}
                      style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <span className="quiz-q tabular-num">{idx + 1} — {item}</span>
                      <button type="button" className="toy-btn neutral" style={{ minHeight: '40px', padding: '6px 12px' }} onClick={() => speakText(item)}>
                        <Volume2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {gt.gameType === 'spinner' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
              <div className="wheel-wrap">
                <div className="wheel-pointer" aria-hidden="true" />
                <svg
                  viewBox="-100 -100 200 200"
                  style={{
                    width: '100%',
                    height: '100%',
                    transform: `rotate(${wheelAngle}deg)`,
                    transition: 'transform 2.55s cubic-bezier(0.15, 0.85, 0.2, 1)',
                    filter: 'drop-shadow(0 10px 18px rgba(30, 27, 75, 0.18))',
                  }}
                >
                  {gt.items.map((_, idx) => {
                    const count = gt.items.length;
                    const slice = (2 * Math.PI) / count;
                    const a0 = idx * slice - Math.PI / 2;
                    const a1 = (idx + 1) * slice - Math.PI / 2;
                    const x0 = Math.cos(a0) * 95;
                    const y0 = Math.sin(a0) * 95;
                    const x1 = Math.cos(a1) * 95;
                    const y1 = Math.sin(a1) * 95;
                    const mid = (a0 + a1) / 2;
                    const tx = Math.cos(mid) * 62;
                    const ty = Math.sin(mid) * 62;
                    return (
                      <g key={idx}>
                        <path
                          d={`M 0 0 L ${x0} ${y0} A 95 95 0 0 1 ${x1} ${y1} Z`}
                          fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                          stroke="#FFFFFF"
                          strokeWidth="3"
                        />
                        <text
                          x={tx}
                          y={ty}
                          fill="#FFFFFF"
                          fontSize="16"
                          fontWeight="800"
                          fontFamily="Fredoka, sans-serif"
                          textAnchor="middle"
                          dominantBaseline="central"
                        >
                          {idx + 1}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="0" cy="0" r="18" fill="#312E81" stroke="#FFFFFF" strokeWidth="4" />
                </svg>
              </div>

              <button type="button" className="toy-btn amber" onClick={spinWheel} disabled={isSpinning}>
                <Sparkles size={20} aria-hidden="true" />
                {isSpinning ? t('Spinning...', 'Aylanmoqda...') : t('Spin the Wheel!', 'G‘ildirakni aylantir!')}
              </button>

              {selectedSlice !== null && gt.items[selectedSlice] && (
                <div className="quiz-card" data-status="correct" style={{ width: '100%', textAlign: 'center' }}>
                  <div className="quiz-q" style={{ fontSize: '1.35rem' }}>
                    #{selectedSlice + 1}: {gt.items[selectedSlice]}
                  </div>
                </div>
              )}

              <div className="vocab-grid" style={{ width: '100%' }}>
                {gt.items.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="quiz-card"
                    data-status={selectedSlice === idx ? 'correct' : undefined}
                    style={{ textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => speakText(item)}
                  >
                    <span className="quiz-q tabular-num">{idx + 1}. {item}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {gt.gameType === 'board_game' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px', justifyContent: 'space-between', background: 'var(--bg-subtle)', padding: '14px 18px', borderRadius: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className={`dice-cube tabular-num ${isRolling ? 'dice-rolling' : ''}`} style={{ width: '64px', height: '64px', fontSize: '2rem', borderRadius: '16px' }}>
                    {diceValue}
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
                      {mode === 'team'
                        ? `${t('Turn:', 'Navbat:')} ${teams[activeTeamIndex % teams.length]?.name}`
                        : t('Solo Explorer', 'Yakka o‘yinchi')}
                    </div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                      {t('Roll the dice to hop forward!', 'Oldinga sakrash uchun kubik tashlang!')}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className="toy-btn cyan" onClick={handleBoardRoll} disabled={isRolling}>
                    <Dices size={20} aria-hidden="true" />
                    {t('Roll & Move', 'Tashla va Yur')}
                  </button>
                  <button
                    type="button"
                    className="toy-btn neutral"
                    aria-label={t('Reset board game', 'Stol o‘yinini qayta boshlash')}
                    onClick={() => {
                      sfxTap();
                      setPositions([0, 0, 0, 0]);
                      setBoardPromptIdx(null);
                    }}
                  >
                    <RotateCcw size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {boardPromptIdx !== null && gt.items[boardPromptIdx] && (
                <div className="quiz-card" data-status="correct">
                  <div className="quiz-q" style={{ fontSize: '1.25rem' }}>
                    {t('Square', 'Katak')} #{boardPromptIdx + 1}: {gt.items[boardPromptIdx]}
                  </div>
                </div>
              )}

              <div className="board-track">
                <div className="board-square" style={{ background: '#DCFCE7', borderColor: '#34D399' }}>
                  <strong style={{ fontFamily: 'var(--font-display)' }}>START</strong>
                  <div className="token-row">
                    {(mode === 'team' ? teams : [teams[0]]).map((tm, ti) =>
                      positions[ti] === 0 ? (
                        <span key={tm.id} className="board-token" style={{ background: tm.color }} title={tm.name}>
                          {tm.name[0]}
                        </span>
                      ) : null
                    )}
                  </div>
                </div>

                {gt.items.map((sq, idx) => {
                  const sqNum = idx + 1;
                  return (
                    <div
                      key={idx}
                      className="board-square"
                      data-current={boardPromptIdx === idx}
                      onClick={() => speakText(sq)}
                      style={{ cursor: 'pointer' }}
                    >
                      <span className="corner-tab tabular-num" style={{ alignSelf: 'flex-start' }}>{sqNum}</span>
                      <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>{sq}</span>
                      <div className="token-row">
                        {(mode === 'team' ? teams : [teams[0]]).map((tm, ti) =>
                          positions[ti] === sqNum ? (
                            <span key={tm.id} className="board-token" style={{ background: tm.color }} title={tm.name}>
                              {tm.name[0]}
                            </span>
                          ) : null
                        )}
                      </div>
                    </div>
                  );
                })}

                <div className="board-square" style={{ background: '#FEF3C7', borderColor: '#F59E0B' }}>
                  <strong style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Flag size={18} aria-hidden="true" /> FINISH
                  </strong>
                  <div className="token-row">
                    {(mode === 'team' ? teams : [teams[0]]).map((tm, ti) =>
                      positions[ti] >= gt.items.length + 1 ? (
                        <span key={tm.id} className="board-token" style={{ background: tm.color }} title={tm.name}>
                          {tm.name[0]}
                        </span>
                      ) : null
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {gt.gameType === 'bingo' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontWeight: 800, color: bingoWon ? 'var(--state-success-shade)' : 'var(--ink-secondary)', fontSize: '1.1rem' }}>
                  {bingoWon ? t('BINGO! 3 in a row!', 'BINGO! Ketma-ket 3 ta!') : t('Tap squares as they match. Get 3 in a row!', 'Mos kataklarni bosing. 3 tasi ketma-ket bo‘lsa — BINGO!')}
                </span>
                <button
                  type="button"
                  className="toy-btn neutral"
                  onClick={() => {
                    sfxTap();
                    setBingoMarked(Array(9).fill(false));
                    setBingoWon(false);
                  }}
                >
                  <RotateCcw size={18} aria-hidden="true" />
                  {t('Clear Board', 'Tozalash')}
                </button>
              </div>
              <div className="bingo-grid">
                {gt.items.slice(0, 9).map((cell, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="bingo-cell"
                    data-marked={bingoMarked[idx]}
                    onClick={() => toggleBingoCell(idx)}
                  >
                    {bingoMarked[idx] && <CheckCircle2 size={22} aria-hidden="true" />}
                    <span>{cell}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {gt.gameType === 'guess_who' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
              <span className="corner-tab tabular-num">
                {t('Mystery Card', 'Sirli karta')} {(guessIdx % Math.max(1, gt.items.length)) + 1} / {gt.items.length}
              </span>
              <div className="quiz-card" style={{ width: '100%', padding: '24px', textAlign: 'center' }}>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.25rem, 2.5vw, 1.65rem)' }}>
                  {gt.items[guessIdx % Math.max(1, gt.items.length)]}
                </p>
                <div className="choice-row" style={{ justifyContent: 'center', marginTop: '12px' }}>
                  <button
                    type="button"
                    className="toy-btn cyan"
                    onClick={() => speakText(gt.items[guessIdx % Math.max(1, gt.items.length)])}
                  >
                    <Volume2 size={18} aria-hidden="true" />
                    {t('Read Clue Aloud', 'Topishmoqni o‘qish')}
                  </button>
                  <button
                    type="button"
                    className="toy-btn amber"
                    onClick={() => {
                      sfxTap();
                      setGuessRevealed(!guessRevealed);
                    }}
                  >
                    <Eye size={18} aria-hidden="true" />
                    {guessRevealed ? t('Hide Hint', 'Yashirish') : t('Show Discussion Tip', 'Muhokama')}
                  </button>
                  <button
                    type="button"
                    className="toy-btn primary"
                    onClick={() => {
                      sfxTap();
                      setGuessRevealed(false);
                      setGuessIdx((i) => (i + 1) % Math.max(1, gt.items.length));
                    }}
                  >
                    {t('Next Card', 'Keyingi karta')}
                  </button>
                </div>
                {guessRevealed && (
                  <p style={{ marginTop: '12px', fontWeight: 800, color: 'var(--ink-secondary)' }}>
                    {t('Class guesses aloud in English! Award a point to the team with the best guess.', 'Sinf ingliz tilida taxmin qiladi! To‘g‘ri topgan jamoaga ball bering.')}
                  </p>
                )}
              </div>
            </div>
          )}

          {gt.gameType === 'find_someone' && (
            <div className="quiz-list">
              {gt.items.map((item, idx) => (
                <div key={idx} className="quiz-card" data-status={foundNames[idx] ? 'correct' : undefined}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <span className="quiz-q">{item}</span>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <label htmlFor={`fsw-${idx}`} className="visually-hidden">Classmate name</label>
                      <input
                        id={`fsw-${idx}`}
                        type="text"
                        className="arcade-input"
                        placeholder={t('Classmate name...', 'Sinfdosh ismi...')}
                        value={foundNames[idx] || ''}
                        onChange={(e) => setFoundNames((prev) => ({ ...prev, [idx]: e.target.value }))}
                        style={{ minHeight: '42px', padding: '8px 12px' }}
                      />
                      <button type="button" className="toy-btn neutral" style={{ minHeight: '42px', padding: '6px 10px' }} onClick={() => speakText(item)}>
                        <Volume2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'talk' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <MessageSquare size={24} aria-hidden="true" />
              {t('Speaking Questions', 'Suhbat savollari')}
            </h2>
            <span className="corner-tab tabular-num">
              {qIdx + 1} / {allQuestions.length}
            </span>
          </div>

          {allQuestions[qIdx] && (
            <div className="quiz-card" style={{ padding: '24px', background: 'var(--series-talk-soft)', borderColor: '#67E8F9' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.3rem, 2.5vw, 1.75rem)' }}>
                  {qIdx + 1}. {allQuestions[qIdx].q}
                </h3>
                <button type="button" className="toy-btn cyan" onClick={() => speakText(allQuestions[qIdx].q)}>
                  <Volume2 size={18} aria-hidden="true" />
                  {t('Hear Question', 'Savolni eshitish')}
                </button>
              </div>
              {showStarter && (
                <div style={{ background: '#FFFFFF', padding: '12px 16px', borderRadius: '14px', border: '2px solid #A5F3FC', fontWeight: 800 }}>
                  {t('Sentence starter:', 'Yordamchi gap:')} {allQuestions[qIdx].starter}
                </div>
              )}
              <div className="choice-row">
                <button type="button" className="toy-btn neutral" onClick={() => setQIdx((i) => (i - 1 + allQuestions.length) % allQuestions.length)}>
                  {t('Previous', 'Oldingi')}
                </button>
                <button type="button" className="toy-btn neutral" onClick={() => setShowStarter((s) => !s)}>
                  {showStarter ? t('Hide Starter', 'Yordamni yashir') : t('Show Starter', 'Yordamni ko‘rsat')}
                </button>
                <button
                  type="button"
                  className="toy-btn success"
                  onClick={() => {
                    sfxCorrect();
                    awardPoints(10, true);
                    setQIdx((i) => (i + 1) % allQuestions.length);
                  }}
                >
                  {t('Answered! Next (+10)', 'Javob berildi! Keyingi')}
                </button>
              </div>
            </div>
          )}

          {unit.examples.length > 0 && (
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: '8px' }}>
                {t('Example Answers', 'Namuna javoblar')}
              </h3>
              <div className="quiz-list">
                {unit.examples.map((ex, i) => (
                  <div key={i} className="quiz-card">
                    <div className="quiz-q">{ex.q}</div>
                    <p style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>{ex.a}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'words' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <BookOpen size={24} aria-hidden="true" />
              {t('Word Bank & Grammar Helper', 'So‘zlar va Grammatika')}
            </h2>
          </div>

          <div className="vocab-grid">
            {unit.wordBank.map((w, i) => (
              <button
                key={i}
                type="button"
                className="vocab-tile"
                onClick={() => {
                  sfxTap();
                  speakText(w.en);
                }}
              >
                <span className="vocab-emoji" aria-hidden="true">{w.emoji}</span>
                <span className="vocab-en">{w.en}</span>
                <span className="vocab-uz" lang="uz">{w.uz}</span>
              </button>
            ))}
          </div>

          {unit.grammarHelper.lines.length > 0 && (
            <div style={{ background: 'var(--bg-subtle)', border: '2px solid #C7D2FE', borderRadius: '18px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>{t('Grammar Helper', 'Grammatika yordamchisi')}</h3>
              <p style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>{unit.grammarHelper.lines.join(' · ')}</p>
              {unit.grammarHelper.tip && (
                <p style={{ fontWeight: 800, color: 'var(--series-word-shade)' }}>{unit.grammarHelper.tip}</p>
              )}
            </div>
          )}

          {unit.classSurvey && (
            <div className="arcade-callout" data-tone="talk" style={{ justifyContent: 'flex-start' }}>
              <Users size={20} color="var(--series-talk-shade)" aria-hidden="true" />
              <span>{t('Class Survey:', 'Sinf so‘rovnomasi:')} {unit.classSurvey}</span>
            </div>
          )}
        </div>
      )}

      {tab === 'minitalk' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <Mic size={24} aria-hidden="true" />
              {unit.miniTalk.title}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="corner-tab tabular-num" style={{ fontSize: '1.1rem', padding: '6px 14px' }}>
                <Timer size={18} aria-hidden="true" /> {secondsLeft}s
              </span>
              <button
                type="button"
                className="toy-btn cyan"
                onClick={() => {
                  sfxTap();
                  if (secondsLeft === 0) setSecondsLeft(30);
                  setTimerRunning((r) => !r);
                }}
              >
                <Play size={18} aria-hidden="true" />
                {timerRunning ? t('Pause', 'To‘xtatish') : t('Start 30s Timer', '30s Taymer')}
              </button>
              <button
                type="button"
                className="toy-btn neutral"
                aria-label={t('Reset 30-second timer', '30 soniya taymerini qayta o‘rnatish')}
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(30);
                }}
              >
                <RotateCcw size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          <ol className="quiz-list">
            {unit.miniTalk.steps.map((st, idx) => (
              <li key={idx} className="quiz-card">
                <span className="quiz-q tabular-num">{idx + 1}. {st}</span>
              </li>
            ))}
          </ol>

          {unit.miniTalk.example && (
            <div className="story-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <strong style={{ fontFamily: 'var(--font-display)' }}>{t('Example Talk:', 'Namuna nutq:')}</strong>
                <button type="button" className="toy-btn amber" onClick={() => speakText(unit.miniTalk.example)}>
                  <Volume2 size={18} aria-hidden="true" />
                  {t('Hear Example', 'Namunani eshitish')}
                </button>
              </div>
              <p>{unit.miniTalk.example}</p>
            </div>
          )}

          {unit.miniTalk.canDo.length > 0 && (
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: '10px' }}>
                {t('Tap the stars you earned!', 'O‘rganganlaringiz uchun yulduzchalarni bosing!')}
              </h3>
              <div className="quiz-list">
                {unit.miniTalk.canDo.map((c, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="quiz-card"
                    data-status={miniStars[idx] ? 'correct' : undefined}
                    style={{ flexDirection: 'row', alignItems: 'center', cursor: 'pointer', textAlign: 'left' }}
                    onClick={() => {
                      sfxCorrect();
                      setMiniStars((prev) => prev.map((v, i) => (i === idx ? !v : v)));
                    }}
                  >
                    <Star
                      size={24}
                      fill={miniStars[idx] ? '#F59E0B' : 'none'}
                      color={miniStars[idx] ? '#D97706' : '#94A3B8'}
                      aria-hidden="true"
                    />
                    <span className="quiz-q">{c}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
