import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeftRight,
  Bomb,
  CheckCircle2,
  Crown,
  Flame,
  Gift,
  Grid,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { useClassroom } from '../../context/ClassroomContext';
import { ArenaQuestion, buildArenaQuestions, getBookList } from '../../utils/questionPool';
import {
  fireConfetti,
  sfxBoom,
  sfxCorrect,
  sfxPowerUp,
  sfxTap,
  sfxTimerTick,
  sfxVictory,
  sfxWrong,
  speakText,
} from '../../utils/audio';

type ArenaMode = 'baamboozle' | 'blitz' | 'tug';

type PowerKind = 'steal20' | 'swap' | 'double' | 'boom15' | 'bonus25' | 'gift15' | 'extra_turn';

interface PowerTile {
  type: 'power';
  id: number;
  opened: boolean;
  openedBy?: string;
  power: PowerKind;
  titleEn: string;
  titleUz: string;
  descEn: string;
  descUz: string;
}

interface QuestionTile {
  type: 'question';
  id: number;
  opened: boolean;
  openedBy?: string;
  question: ArenaQuestion;
}

type BoardTile = PowerTile | QuestionTile;

const POWER_DEFS: Omit<PowerTile, 'type' | 'id' | 'opened'>[] = [
  { power: 'steal20', titleEn: 'Steal 20 Points!', titleUz: '20 ball o‘g‘irlang!', descEn: 'Pick a rival team and take 20 points!', descUz: 'Raqib jamoani tanlang va 20 ball oling!' },
  { power: 'swap', titleEn: 'Swap Scores!', titleUz: 'Ballarni almashtiring!', descEn: 'Trade your total score with any rival team!', descUz: 'Umumiy balingizni istalgan raqib bilan almashtiring!' },
  { power: 'double', titleEn: 'Double Score ×2!', titleUz: 'Ballar 2 barobar!', descEn: 'Your active team score doubles right now!', descUz: 'Jamoangiz ballari hozirning o‘zida 2 barobar oshadi!' },
  { power: 'boom15', titleEn: 'BOOM! -15 Points', titleUz: 'BUM! -15 ball', descEn: 'Watch out! A surprise bomb exploded!', descUz: 'Ehtiyot bo‘ling! Kutilmagan bomba portladi!' },
  { power: 'bonus25', titleEn: 'Jackpot +25!', titleUz: 'Omad +25 ball!', descEn: 'Free 25 bonus points for your team!', descUz: 'Jamoangizga bepul 25 bonus ball!' },
  { power: 'gift15', titleEn: 'Gift +15 to Rival', titleUz: 'Raqibga +15 sovg‘a', descEn: 'Kindness twist! Pick a team to gift 15 points.', descUz: 'Saxovat! 15 ball sovg‘a qilish uchun jamoa tanlang.' },
  { power: 'extra_turn', titleEn: 'Extra Turn +10!', titleUz: 'Qo‘shimcha navbat +10!', descEn: 'You earn +10 and go again immediately!', descUz: '+10 ball va darhol yana o‘ynaysiz!' },
];

export const ArcadeArenaView: React.FC = () => {
  const {
    t,
    teams,
    activeTeamIndex,
    setActiveTeamIndex,
    nextTurn,
    awardPoints,
    adjustTeamScore,
    stealPoints,
    swapTeamScores,
    doubleActiveTeamScore,
    resetScores,
    mode: playMode,
    setMode,
  } = useClassroom();

  const books = useMemo(() => getBookList(), []);
  const [arenaMode, setArenaMode] = useState<ArenaMode>('baamboozle');
  const [bookFilter, setBookFilter] = useState<string>('all');
  const [unitFilter, setUnitFilter] = useState<number | 'all'>('all');
  const [gridSize, setGridSize] = useState<12 | 16 | 24>(16);
  const [turnSeconds, setTurnSeconds] = useState<number>(15);
  const [powerUpsOn, setPowerUpsOn] = useState<boolean>(true);

  // Baamboozle Board State
  const [board, setBoard] = useState<BoardTile[]>([]);
  const [activeTileId, setActiveTileId] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(15);
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [powerResolved, setPowerResolved] = useState<boolean>(false);
  const [stealAttempt, setStealAttempt] = useState<boolean>(false);

  // Speed Blitz State
  const [blitzPool, setBlitzPool] = useState<ArenaQuestion[]>([]);
  const [blitzIdx, setBlitzIdx] = useState(0);
  const [blitzRunning, setBlitzRunning] = useState(false);
  const [blitzSeconds, setBlitzSeconds] = useState(60);
  const [blitzStreak, setBlitzStreak] = useState(0);
  const [blitzRoundScore, setBlitzRoundScore] = useState(0);
  const [blitzLastResult, setBlitzLastResult] = useState<'correct' | 'wrong' | null>(null);

  // Tug-of-War State
  const [tugPool, setTugPool] = useState<ArenaQuestion[]>([]);
  const [tugIdx, setTugIdx] = useState(0);
  const [ropePos, setRopePos] = useState(0); // -5 (Left wins) .. +5 (Right wins)
  const [tugTurnSide, setTugTurnSide] = useState<'left' | 'right'>('left');
  const [tugTimeLeft, setTugTimeLeft] = useState(15);
  const [tugRunning, setTugRunning] = useState(false);
  const [tugWinner, setTugWinner] = useState<'left' | 'right' | null>(null);

  const activeTeam = teams[activeTeamIndex % teams.length];
  const rivalTeams = teams.filter((tm) => tm.id !== activeTeam?.id);

  // Ensure Team Mode is helpful for rivalry
  const buildBoard = useCallback(() => {
    const qs = buildArenaQuestions(bookFilter, unitFilter);
    const powerCount = powerUpsOn ? Math.max(3, Math.round(gridSize * 0.3)) : 0;
    const qCount = gridSize - powerCount;
    const chosenQs = qs.slice(0, qCount);
    // Repeat pool if specific single unit has fewer questions than qCount
    while (chosenQs.length < qCount && qs.length > 0) {
      chosenQs.push(qs[chosenQs.length % qs.length]);
    }

    const tiles: BoardTile[] = [];
    chosenQs.forEach((q, idx) => {
      tiles.push({ type: 'question', id: idx + 1, opened: false, question: q });
    });
    for (let i = 0; i < powerCount; i++) {
      const def = POWER_DEFS[i % POWER_DEFS.length];
      tiles.push({ type: 'power', id: qCount + i + 1, opened: false, ...def });
    }
    // Shuffle positions and renumber 1..gridSize
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    const renumbered = tiles.map((tl, idx) => ({ ...tl, id: idx + 1 }));
    setBoard(renumbered);
    setActiveTileId(null);
    setTimerActive(false);
    setPickedOption(null);
    setRevealed(false);
    setPowerResolved(false);
    setStealAttempt(false);
  }, [bookFilter, unitFilter, gridSize, powerUpsOn]);

  useEffect(() => {
    buildBoard();
  }, [buildBoard]);

  // Baamboozle Countdown Timer
  useEffect(() => {
    if (!timerActive || turnSeconds === 0) return;
    if (timeLeft <= 0) {
      setTimerActive(false);
      sfxBoom();
      return;
    }
    const id = setTimeout(() => {
      const next = timeLeft - 1;
      setTimeLeft(next);
      if (next > 0 && next <= 5) sfxTimerTick(true);
    }, 1000);
    return () => clearTimeout(id);
  }, [timerActive, timeLeft, turnSeconds]);

  // Speed Blitz 60s Countdown
  useEffect(() => {
    if (!blitzRunning) return;
    if (blitzSeconds <= 0) {
      setBlitzRunning(false);
      sfxVictory();
      return;
    }
    const id = setTimeout(() => {
      const next = blitzSeconds - 1;
      setBlitzSeconds(next);
      if (next > 0 && next <= 10) sfxTimerTick(next <= 5);
    }, 1000);
    return () => clearTimeout(id);
  }, [blitzRunning, blitzSeconds]);

  // Tug-of-War Countdown
  useEffect(() => {
    if (!tugRunning || tugWinner) return;
    if (tugTimeLeft <= 0) {
      sfxWrong();
      setTugTurnSide((s) => (s === 'left' ? 'right' : 'left'));
      setTugTimeLeft(15);
      setTugIdx((i) => (i + 1) % Math.max(1, tugPool.length));
      return;
    }
    const id = setTimeout(() => {
      const next = tugTimeLeft - 1;
      setTugTimeLeft(next);
      if (next > 0 && next <= 5) sfxTimerTick(true);
    }, 1000);
    return () => clearTimeout(id);
  }, [tugRunning, tugTimeLeft, tugWinner, tugPool.length]);

  const activeTile = board.find((tl) => tl.id === activeTileId) || null;
  const allCleared = board.length > 0 && board.every((tl) => tl.opened);
  const sortedTeams = useMemo(() => [...teams].sort((a, b) => b.score - a.score), [teams]);

  const openTile = (tile: BoardTile) => {
    if (tile.opened || activeTileId !== null) return;
    if (playMode === 'solo') setMode('team');
    setActiveTileId(tile.id);
    setPickedOption(null);
    setRevealed(false);
    setPowerResolved(false);
    setStealAttempt(false);

    if (tile.type === 'question') {
      sfxTap();
      if (turnSeconds > 0) {
        setTimeLeft(turnSeconds);
        setTimerActive(true);
      }
      if (tile.question.ttsText && tile.question.kind !== 'vocab') {
        speakText(tile.question.ttsText);
      }
    } else {
      setTimerActive(false);
      if (tile.power === 'boom15') {
        sfxBoom();
        if (activeTeam) adjustTeamScore(activeTeam.id, -15);
        setPowerResolved(true);
      } else if (tile.power === 'bonus25') {
        sfxPowerUp();
        awardPoints(25, false);
        fireConfetti();
        setPowerResolved(true);
      } else if (tile.power === 'double') {
        sfxPowerUp();
        doubleActiveTeamScore();
        fireConfetti();
        setPowerResolved(true);
      } else if (tile.power === 'extra_turn') {
        sfxPowerUp();
        awardPoints(10, false);
        setPowerResolved(true);
      } else {
        sfxPowerUp();
      }
    }
  };

  const closeActiveTile = (advance = true) => {
    if (activeTileId === null) return;
    setBoard((prev) =>
      prev.map((tl) =>
        tl.id === activeTileId ? { ...tl, opened: true, openedBy: activeTeam?.name } : tl
      )
    );
    const remainingAfter = board.filter((tl) => !tl.opened && tl.id !== activeTileId).length;
    setActiveTileId(null);
    setTimerActive(false);
    if (remainingAfter === 0) {
      sfxVictory();
    } else if (advance) {
      nextTurn();
    }
  };

  const handleOptionAnswer = (opt: string) => {
    if (!activeTile || activeTile.type !== 'question' || pickedOption !== null) return;
    setPickedOption(opt);
    setTimerActive(false);
    setRevealed(true);
    const isRight = opt.toLowerCase() === activeTile.question.answer.toLowerCase();
    if (isRight) {
      const speedBonus = turnSeconds > 0 && timeLeft >= Math.ceil(turnSeconds * 0.6) ? 5 : 0;
      sfxCorrect();
      awardPoints(activeTile.question.points + speedBonus, false);
      fireConfetti();
    } else {
      sfxWrong();
    }
  };

  const handleRivalPower = (targetTeamId: string) => {
    if (!activeTile || activeTile.type !== 'power' || powerResolved) return;
    if (activeTile.power === 'steal20') {
      stealPoints(targetTeamId, 20);
      sfxPowerUp();
    } else if (activeTile.power === 'swap') {
      swapTeamScores(targetTeamId);
      sfxPowerUp();
      fireConfetti();
    } else if (activeTile.power === 'gift15') {
      adjustTeamScore(targetTeamId, 15);
      sfxCorrect();
    }
    setPowerResolved(true);
  };

  // --- Speed Blitz Handlers ---
  const startBlitz = () => {
    if (playMode === 'solo') setMode('team');
    const qs = buildArenaQuestions(bookFilter, unitFilter).filter((q) => q.options && q.options.length > 0);
    setBlitzPool(qs);
    setBlitzIdx(0);
    setBlitzSeconds(60);
    setBlitzStreak(0);
    setBlitzRoundScore(0);
    setBlitzLastResult(null);
    setBlitzRunning(true);
    sfxPowerUp();
  };

  const handleBlitzAnswer = (opt: string) => {
    if (!blitzRunning || !blitzPool[blitzIdx]) return;
    const q = blitzPool[blitzIdx];
    const ok = opt.toLowerCase() === q.answer.toLowerCase();
    if (ok) {
      const nextStreak = blitzStreak + 1;
      const pts = 10 + (nextStreak >= 3 ? 10 : nextStreak === 2 ? 5 : 0);
      setBlitzStreak(nextStreak);
      setBlitzRoundScore((s) => s + pts);
      setBlitzLastResult('correct');
      sfxCorrect();
      awardPoints(pts, false);
    } else {
      setBlitzStreak(0);
      setBlitzLastResult('wrong');
      sfxWrong();
      if (activeTeam) adjustTeamScore(activeTeam.id, -5);
    }
    setTimeout(() => setBlitzLastResult(null), 320);
    setBlitzIdx((i) => (i + 1) % blitzPool.length);
  };

  // --- Tug-of-War Handlers ---
  const startTug = () => {
    if (playMode === 'solo') setMode('team');
    const qs = buildArenaQuestions(bookFilter, unitFilter).filter((q) => q.options && q.options.length > 0);
    setTugPool(qs);
    setTugIdx(0);
    setRopePos(0);
    setTugTurnSide('left');
    setTugTimeLeft(15);
    setTugWinner(null);
    setTugRunning(true);
    sfxPowerUp();
  };

  const leftTeam = teams[0];
  const rightTeam = teams[1] || teams[0];

  const handleTugAnswer = (opt: string) => {
    if (!tugRunning || tugWinner || !tugPool[tugIdx]) return;
    const q = tugPool[tugIdx];
    const ok = opt.toLowerCase() === q.answer.toLowerCase();
    const pull = ok ? (tugTimeLeft >= 10 ? 2 : 1) : 1;
    let nextPos = ropePos;
    if (ok) {
      sfxCorrect();
      nextPos = tugTurnSide === 'left' ? Math.max(-5, ropePos - pull) : Math.min(5, ropePos + pull);
    } else {
      sfxWrong();
      nextPos = tugTurnSide === 'left' ? Math.min(5, ropePos + 1) : Math.max(-5, ropePos - 1);
    }
    setRopePos(nextPos);
    if (nextPos <= -5) {
      setTugWinner('left');
      setTugRunning(false);
      sfxVictory();
      if (leftTeam) adjustTeamScore(leftTeam.id, 30);
    } else if (nextPos >= 5) {
      setTugWinner('right');
      setTugRunning(false);
      sfxVictory();
      if (rightTeam) adjustTeamScore(rightTeam.id, 30);
    } else {
      setTugTurnSide((s) => (s === 'left' ? 'right' : 'left'));
      setTugTimeLeft(15);
      setTugIdx((i) => (i + 1) % tugPool.length);
    }
  };

  const powerIcon = (kind: PowerKind) => {
    if (kind === 'boom15') return <Bomb size={42} color="var(--state-error)" aria-hidden="true" />;
    if (kind === 'swap') return <ArrowLeftRight size={42} color="var(--state-primary)" aria-hidden="true" />;
    if (kind === 'steal20') return <ShieldAlert size={42} color="var(--series-read)" aria-hidden="true" />;
    if (kind === 'gift15') return <Gift size={42} color="var(--series-talk)" aria-hidden="true" />;
    return <Sparkles size={42} color="var(--series-word)" aria-hidden="true" />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <section className="unit-hero animate-in">
        <div className="unit-hero-left">
          <div className="unit-numeral" style={{ background: 'var(--state-primary)', boxShadow: '0 5px 0 var(--shell-border)' }}>
            <Swords size={34} aria-hidden="true" />
          </div>
          <div>
            <h1 className="unit-title">{t('Classroom Rivalry Arena', 'Sinf Bellashuv Arenasi')}</h1>
            <p className="unit-subtitle">
              {t(
                'Baamboozle mystery power-ups, 60s Speed Blitz, and Tug-of-War powered by all 72 book units!',
                'Bamboozle syurpriz kataklari, 60s Tezkor Bellashuv va Arqon Tortish — barcha 72 bo‘lim asosida!'
              )}
            </p>
          </div>
        </div>
        <button type="button" className="toy-btn neutral" onClick={resetScores}>
          <RotateCcw size={18} aria-hidden="true" />
          {t('Reset Scores', 'Ballarni nolga')}
        </button>
      </section>

      {/* Mode Switcher */}
      <div className="activity-tabs" role="tablist" aria-label={t('Rivalry game modes', 'Bellashuv o‘yin turlari')}>
        <button type="button" role="tab" className="activity-tab" aria-selected={arenaMode === 'baamboozle'} onClick={() => { sfxTap(); setArenaMode('baamboozle'); }}>
          <Grid size={18} aria-hidden="true" />
          {t('Baamboozle Battle', 'Baamboozle O‘yini')}
        </button>
        <button type="button" role="tab" className="activity-tab" aria-selected={arenaMode === 'blitz'} onClick={() => { sfxTap(); setArenaMode('blitz'); }}>
          <Flame size={18} aria-hidden="true" />
          {t('60s Speed Blitz', '60s Tezkor Bellashuv')}
        </button>
        <button type="button" role="tab" className="activity-tab" aria-selected={arenaMode === 'tug'} onClick={() => { sfxTap(); setArenaMode('tug'); }}>
          <Zap size={18} aria-hidden="true" />
          {t('Tug-of-War', 'Arqon Tortish')}
        </button>
      </div>

      {/* Shared Deck Filter Bar */}
      <div className="game-panel" style={{ padding: '16px 20px', gap: '12px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <label htmlFor="arena-book-select" style={{ fontWeight: 800 }}>{t('Deck:', 'To‘plam:')}</label>
            <select
              id="arena-book-select"
              className="arcade-input"
              value={bookFilter}
              onChange={(e) => {
                setBookFilter(e.target.value);
                setUnitFilter('all');
              }}
            >
              <option value="all">{t('All 6 Books Mix (72 Units)', 'Barcha 6 kitob aralash (72 bo‘lim)')}</option>
              {books.map((b) => (
                <option key={b.id} value={b.id}>{b.title} ({b.level})</option>
              ))}
            </select>

            {bookFilter !== 'all' && (
              <>
                <label htmlFor="arena-unit-select" className="visually-hidden">{t('Unit filter', 'Bo‘lim')}</label>
                <select
                  id="arena-unit-select"
                  className="arcade-input"
                  value={unitFilter}
                  onChange={(e) => setUnitFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                >
                  <option value="all">{t('All 12 Units', 'Barcha 12 bo‘lim')}</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>Unit {n}</option>
                  ))}
                </select>
              </>
            )}
          </div>

          {arenaMode === 'baamboozle' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <label htmlFor="arena-grid-select" style={{ fontWeight: 800 }}>{t('Tiles:', 'Kataklar:')}</label>
              <select
                id="arena-grid-select"
                className="arcade-input"
                value={gridSize}
                onChange={(e) => setGridSize(Number(e.target.value) as 12 | 16 | 24)}
              >
                <option value={12}>12</option>
                <option value={16}>16</option>
                <option value={24}>24</option>
              </select>

              <label htmlFor="arena-timer-select" style={{ fontWeight: 800 }}>{t('Timer:', 'Taymer:')}</label>
              <select
                id="arena-timer-select"
                className="arcade-input"
                value={turnSeconds}
                onChange={(e) => setTurnSeconds(Number(e.target.value))}
              >
                <option value={10}>10s</option>
                <option value={15}>15s</option>
                <option value={20}>20s</option>
                <option value={30}>30s</option>
                <option value={0}>{t('Off', 'O‘chiq')}</option>
              </select>

              <button
                type="button"
                className={`toy-btn ${powerUpsOn ? 'amber' : 'neutral'}`}
                style={{ minHeight: '44px', padding: '8px 14px' }}
                onClick={() => setPowerUpsOn((v) => !v)}
              >
                <Sparkles size={16} aria-hidden="true" />
                {powerUpsOn ? t('Power-Ups ON', 'Syurprizlar BOR') : t('Questions Only', 'Faqat savollar')}
              </button>

              <button type="button" className="toy-btn primary" style={{ minHeight: '44px', padding: '8px 14px' }} onClick={buildBoard}>
                <RotateCcw size={16} aria-hidden="true" />
                {t('New Board', 'Yangi doska')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ================= MODE 1: BAAMBOOZLE TILE BATTLE ================= */}
      {arenaMode === 'baamboozle' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <Crown size={24} color="var(--series-word)" aria-hidden="true" />
              {t('Turn:', 'Navbat:')}
              {activeTeam && (
                <span className="corner-tab" style={{ background: activeTeam.color, color: '#FFFFFF', fontSize: '1rem', padding: '5px 14px' }}>
                  {activeTeam.name}
                </span>
              )}
            </h2>
            <span className="corner-tab tabular-num">
              {board.filter((x) => !x.opened).length} / {board.length} {t('tiles left', 'katak qoldi')}
            </span>
          </div>

          {/* Victory Podium when all tiles are cleared */}
          {allCleared ? (
            <div className="podium-panel animate-in">
              <Trophy size={60} color="var(--series-word)" aria-hidden="true" />
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
                {t('Battle Complete! Final Podium', 'Bellashuv yakunlandi! G‘oliblar')}
              </h3>
              <div className="podium-row">
                {sortedTeams.map((tm, rank) => (
                  <div key={tm.id} className="podium-card" data-rank={rank + 1} style={{ borderColor: tm.color }}>
                    <span className="corner-tab tabular-num" style={{ background: tm.color, color: '#FFFFFF' }}>
                      #{rank + 1}
                    </span>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>{tm.name}</strong>
                    <span className="tabular-num" style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', color: tm.color }}>
                      {tm.score}
                    </span>
                  </div>
                ))}
              </div>
              <button type="button" className="toy-btn success" onClick={buildBoard}>
                <Play size={20} aria-hidden="true" />
                {t('Play Rematch Board!', 'Yangi o‘yin boshlash!')}
              </button>
            </div>
          ) : activeTile ? (
            /* Active Revealed Tile Card */
            <div className="arena-reveal animate-in">
              {activeTile.type === 'question' ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', width: '100%' }}>
                    <span className="corner-tab">
                      {activeTile.question.bookTitle} · Unit {activeTile.question.unit} · +{activeTile.question.points} pts
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {turnSeconds > 0 && (
                        <span
                          className={`corner-tab tabular-num ${timeLeft <= 5 && timerActive ? 'timer-urgent' : ''}`}
                          style={{
                            fontSize: '1.1rem',
                            padding: '6px 14px',
                            background: timeLeft === 0 ? 'var(--state-error)' : timeLeft <= 5 ? 'var(--series-read)' : 'var(--shell-bg)',
                            color: '#FFFFFF',
                          }}
                        >
                          <Timer size={18} aria-hidden="true" /> {timeLeft}s
                        </span>
                      )}
                      {activeTile.question.ttsText && (
                        <button type="button" className="toy-btn cyan" style={{ minHeight: '40px', padding: '6px 12px' }} aria-label={t('Hear question', 'Savolni eshitish')} onClick={() => speakText(activeTile.question.ttsText!)}>
                          <Volume2 size={18} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {turnSeconds > 0 && (
                    <div className="timer-track" aria-hidden="true">
                      <div
                        className="timer-fill"
                        style={{
                          width: `${(timeLeft / turnSeconds) * 100}%`,
                          background: timeLeft <= 5 ? 'var(--series-read)' : 'var(--state-success-bright)',
                        }}
                      />
                    </div>
                  )}

                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.35rem, 2.8vw, 1.9rem)', textAlign: 'center' }}>
                    {activeTile.question.prompt}
                  </h3>
                  {activeTile.question.promptUz && (
                    <p style={{ color: 'var(--ink-secondary)', fontWeight: 800, textAlign: 'center' }} lang="uz">
                      {activeTile.question.promptUz}
                    </p>
                  )}

                  {activeTile.question.options && activeTile.question.options.length > 0 ? (
                    <div className="choice-row" style={{ justifyContent: 'center', width: '100%' }}>
                      {activeTile.question.options.map((opt, idx) => {
                        const isPicked = pickedOption === opt;
                        const isCorrect = opt.toLowerCase() === activeTile.question.answer.toLowerCase();
                        return (
                          <button
                            key={idx}
                            type="button"
                            className="choice-pill"
                            style={{ fontSize: '1.1rem', padding: '14px 22px' }}
                            data-state={
                              revealed
                                ? isCorrect
                                  ? 'correct'
                                  : isPicked
                                  ? 'wrong'
                                  : undefined
                                : undefined
                            }
                            onClick={() => handleOptionAnswer(opt)}
                          >
                            {revealed && isCorrect && <CheckCircle2 size={18} aria-hidden="true" />}
                            {revealed && isPicked && !isCorrect && <XCircle size={18} aria-hidden="true" />}
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                      {revealed && (
                        <div className="arcade-callout" data-tone="talk">
                          <strong>{t('Sample Answer:', 'Namuna javob:')}</strong> {activeTile.question.answer}
                        </div>
                      )}
                      <div className="choice-row">
                        <button type="button" className="toy-btn neutral" onClick={() => setRevealed(true)}>
                          {t('Show Hint', 'Yordam')}
                        </button>
                        <button
                          type="button"
                          className="toy-btn success"
                          onClick={() => {
                            sfxCorrect();
                            awardPoints(activeTile.question.points, false);
                            fireConfetti();
                            closeActiveTile(true);
                          }}
                        >
                          <CheckCircle2 size={18} aria-hidden="true" />
                          {t('Okay! Award', 'To‘g‘ri!')} +{activeTile.question.points}
                        </button>
                        <button
                          type="button"
                          className="toy-btn coral"
                          onClick={() => {
                            sfxWrong();
                            closeActiveTile(true);
                          }}
                        >
                          <XCircle size={18} aria-hidden="true" />
                          {t('Oops (0)', 'Xato (0)')}
                        </button>
                      </div>
                    </div>
                  )}

                  {activeTile.question.options && (
                    <div className="choice-row" style={{ justifyContent: 'center' }}>
                      {!revealed && timeLeft === 0 && !stealAttempt && (
                        <button
                          type="button"
                          className="toy-btn amber"
                          onClick={() => {
                            nextTurn();
                            setStealAttempt(true);
                            setTimeLeft(10);
                            setTimerActive(true);
                          }}
                        >
                          <Zap size={18} aria-hidden="true" />
                          {t('Pass Steal to Next Team!', 'Keyingi jamoa o‘g‘irlasin!')}
                        </button>
                      )}
                      {!revealed && (
                        <button type="button" className="toy-btn neutral" onClick={() => { setRevealed(true); setTimerActive(false); }}>
                          {t('Reveal Answer', 'Javobni ko‘rsat')}
                        </button>
                      )}
                      {revealed && (
                        <button type="button" className="toy-btn primary" onClick={() => closeActiveTile(true)}>
                          {t('Continue Battle', 'Davom etish')}
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                /* Power-Up Chaos Card */
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', textAlign: 'center', padding: '12px' }}>
                  {powerIcon(activeTile.power)}
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3.2vw, 2.2rem)' }}>
                    {t(activeTile.titleEn, activeTile.titleUz)}
                  </h3>
                  <p style={{ fontWeight: 800, color: 'var(--ink-secondary)', fontSize: '1.1rem' }}>
                    {t(activeTile.descEn, activeTile.descUz)}
                  </p>

                  {!powerResolved && rivalTeams.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
                      <strong style={{ fontFamily: 'var(--font-display)' }}>
                        {t('Choose Target Team:', 'Jamoani tanlang:')}
                      </strong>
                      <div className="choice-row">
                        {rivalTeams.map((rv) => (
                          <button
                            key={rv.id}
                            type="button"
                            className="toy-btn"
                            style={{ background: rv.color, color: '#FFFFFF' }}
                            onClick={() => handleRivalPower(rv.id)}
                          >
                            {rv.name} ({rv.score})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(powerResolved || rivalTeams.length === 0) && (
                    <button
                      type="button"
                      className="toy-btn primary"
                      onClick={() => closeActiveTile(activeTile.power !== 'extra_turn')}
                    >
                      {activeTile.power === 'extra_turn'
                        ? t('Take Extra Turn!', 'Yana bir marta!')
                        : t('Back to Grid', 'Doskaga qaytish')}
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Numbered Baamboozle Tile Grid */
            <div className="baamboozle-grid" data-size={gridSize}>
              {board.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  className="baamboozle-tile"
                  disabled={tile.opened}
                  data-opened={tile.opened}
                  onClick={() => openTile(tile)}
                >
                  {tile.opened ? (
                    <>
                      <CheckCircle2 size={22} aria-hidden="true" />
                      <span style={{ fontSize: '0.8rem', fontWeight: 800 }}>{tile.openedBy || 'Done'}</span>
                    </>
                  ) : (
                    <span className="tabular-num">{tile.id}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= MODE 2: 60s SPEED BLITZ ================= */}
      {arenaMode === 'blitz' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <Flame size={24} color="var(--series-read)" aria-hidden="true" />
              {t('60-Second Speed Blitz', '60 soniyalik Tezkor Bellashuv')}
            </h2>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              {blitzStreak >= 2 && (
                <span className="corner-tab" style={{ background: 'var(--series-word-bright)', color: 'var(--ink-primary)' }}>
                  <Flame size={15} aria-hidden="true" /> {blitzStreak}x {t('STREAK', 'SERIYA')}
                </span>
              )}
              <span
                className={`corner-tab tabular-num ${blitzSeconds <= 10 && blitzRunning ? 'timer-urgent' : ''}`}
                style={{ fontSize: '1.15rem', padding: '6px 14px', background: 'var(--shell-bg)', color: '#FFFFFF' }}
              >
                <Timer size={18} aria-hidden="true" /> {blitzSeconds}s
              </span>
            </div>
          </div>

          {!blitzRunning ? (
            <div style={{ textAlign: 'center', padding: '28px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
              {blitzSeconds === 0 ? (
                <>
                  <Trophy size={54} color="var(--series-word)" aria-hidden="true" />
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem' }}>
                    {activeTeam?.name} {t('scored', 'to‘pladi')}: +{blitzRoundScore} pts!
                  </h3>
                  <button
                    type="button"
                    className="toy-btn cyan"
                    onClick={() => {
                      nextTurn();
                      setBlitzSeconds(60);
                    }}
                  >
                    {t('Next Team Turn!', 'Keyingi jamoa navbati!')}
                  </button>
                </>
              ) : (
                <>
                  <p style={{ fontWeight: 800, color: 'var(--ink-secondary)', maxWidth: '52ch' }}>
                    {t(
                      'Active team answers as many questions as possible in 60 seconds! Streak bonuses (+5 / +10) for consecutive hits, -5 on a miss.',
                      'Faol jamoa 60 soniya ichida iloji boricha ko‘p savolga javob beradi! Ketma-ket to‘g‘ri javob uchun bonus (+5 / +10), xato uchun -5.'
                    )}
                  </p>
                  <button type="button" className="toy-btn coral" style={{ fontSize: '1.2rem', padding: '14px 28px' }} onClick={startBlitz}>
                    <Play size={22} aria-hidden="true" />
                    {t('Start 60s Blitz for', '60s Boshlash:')} {activeTeam?.name}
                  </button>
                </>
              )}
            </div>
          ) : (
            blitzPool[blitzIdx] && (
              <div className={`arena-reveal ${blitzLastResult === 'wrong' ? 'shake-wrong' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <span className="corner-tab">{blitzPool[blitzIdx].bookTitle} · Unit {blitzPool[blitzIdx].unit}</span>
                  <span className="corner-tab tabular-num" style={{ background: 'var(--state-success-soft)', color: 'var(--state-success-shade)' }}>
                    {t('Round Score:', 'Bosqich:')} +{blitzRoundScore}
                  </span>
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.3rem, 2.6vw, 1.8rem)', textAlign: 'center' }}>
                  {blitzPool[blitzIdx].prompt}
                </h3>
                <div className="choice-row" style={{ justifyContent: 'center' }}>
                  {blitzPool[blitzIdx].options?.map((opt, i) => (
                    <button key={i} type="button" className="choice-pill" style={{ fontSize: '1.1rem', padding: '14px 22px' }} onClick={() => handleBlitzAnswer(opt)}>
                      {opt}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="toy-btn neutral"
                  onClick={() => {
                    sfxTap();
                    setBlitzStreak(0);
                    setBlitzIdx((i) => (i + 1) % blitzPool.length);
                  }}
                >
                  {t('Skip Question', 'O‘tkazib yuborish')}
                </button>
              </div>
            )
          )}
        </div>
      )}

      {/* ================= MODE 3: TUG-OF-WAR ================= */}
      {arenaMode === 'tug' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <Zap size={24} color="var(--series-talk)" aria-hidden="true" />
              {t('Classroom Tug-of-War', 'Sinf Arqon Tortish O‘yini')}
            </h2>
            {tugRunning && (
              <span className={`corner-tab tabular-num ${tugTimeLeft <= 5 ? 'timer-urgent' : ''}`} style={{ background: 'var(--shell-bg)', color: '#FFFFFF', fontSize: '1.05rem' }}>
                <Timer size={16} aria-hidden="true" /> {tugTimeLeft}s
              </span>
            )}
          </div>

          {/* Rope Visual Track */}
          <div className="tug-arena">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 900, fontSize: '1.1rem' }}>
              <span className="corner-tab" style={{ background: leftTeam?.color, color: '#FFFFFF', fontSize: '1rem' }}>
                ◀ {leftTeam?.name}
              </span>
              <span className="corner-tab tabular-num">
                {ropePos === 0 ? t('CENTER', 'MARKAZ') : ropePos < 0 ? `${leftTeam?.name} +${Math.abs(ropePos)}` : `${rightTeam?.name} +${ropePos}`}
              </span>
              <span className="corner-tab" style={{ background: rightTeam?.color, color: '#FFFFFF', fontSize: '1rem' }}>
                {rightTeam?.name} ▶
              </span>
            </div>

            <div className="tug-track">
              <div className="tug-rope" />
              <div
                className="tug-flag"
                style={{
                  left: `${((ropePos + 5) / 10) * 100}%`,
                  background: ropePos <= 0 ? leftTeam?.color : rightTeam?.color,
                }}
              >
                <Swords size={20} color="#FFFFFF" aria-hidden="true" />
              </div>
            </div>
          </div>

          {!tugRunning ? (
            <div style={{ textAlign: 'center', padding: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
              {tugWinner ? (
                <>
                  <Trophy size={54} color="var(--series-word)" aria-hidden="true" />
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem' }}>
                    {tugWinner === 'left' ? leftTeam?.name : rightTeam?.name} {t('Wins the Rope! (+30 pts)', 'Arqonda g‘olib! (+30 ball)')}
                  </h3>
                </>
              ) : (
                <p style={{ fontWeight: 800, color: 'var(--ink-secondary)' }}>
                  {t(
                    'Teams alternate rapid questions. Answer right to pull the rope toward your side! Fast answers (<5s) pull 2 steps!',
                    'Jamoalar navbatma-navbat javob beradi. To‘g‘ri javob arqonni o‘z tomoningizga tortadi! Tez javob (<5s) 2 qadam tortadi!'
                  )}
                </p>
              )}
              <button type="button" className="toy-btn cyan" onClick={startTug}>
                <Play size={20} aria-hidden="true" />
                {tugWinner ? t('Play Tug-of-War Again', 'Yana o‘ynash') : t('Start Tug-of-War!', 'Arqon tortishni boshlash!')}
              </button>
            </div>
          ) : (
            tugPool[tugIdx] && (
              <div className="arena-reveal">
                <span
                  className="corner-tab"
                  style={{
                    background: tugTurnSide === 'left' ? leftTeam?.color : rightTeam?.color,
                    color: '#FFFFFF',
                    fontSize: '1rem',
                    padding: '6px 14px',
                  }}
                >
                  {t('Pulling now:', 'Hozir tortmoqda:')} {tugTurnSide === 'left' ? leftTeam?.name : rightTeam?.name}
                </span>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.3rem, 2.6vw, 1.8rem)', textAlign: 'center' }}>
                  {tugPool[tugIdx].prompt}
                </h3>
                <div className="choice-row" style={{ justifyContent: 'center' }}>
                  {tugPool[tugIdx].options?.map((opt, i) => (
                    <button key={i} type="button" className="choice-pill" style={{ fontSize: '1.1rem', padding: '14px 22px' }} onClick={() => handleTugAnswer(opt)}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
