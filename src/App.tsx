import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Gamepad2,
  Globe,
  MessageCircle,
  Pause,
  Play,
  Settings2,
  Sparkles,
  Star,
  Square,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import rawBooks from './data/books_data.json';
import { BookData } from './types';
import { ClassroomProvider, useClassroom } from './context/ClassroomContext';
import { onSpeakingChange, sfxTap, stopSpeaking } from './utils/audio';
import { ReadTimeView } from './components/games/ReadTimeView';
import { WordTime1View } from './components/games/WordTime1View';
import { WordTime2View } from './components/games/WordTime2View';
import { TalkTimeView } from './components/games/TalkTimeView';
import { ArcadeArenaView } from './components/games/ArcadeArenaView';
import { TeamModal } from './components/TeamModal';

const BOOKS = rawBooks as BookData[];

function BookSeriesIcon({ series }: { series: BookData['series'] }) {
  if (series === 'Read Time') return <BookOpen size={20} aria-hidden="true" />;
  if (series === 'Talk Time') return <MessageCircle size={20} aria-hidden="true" />;
  return <Sparkles size={20} aria-hidden="true" />;
}

const ArcadeShell: React.FC = () => {
  const {
    lang,
    setLang,
    t,
    mode,
    setMode,
    teams,
    activeTeamIndex,
    setActiveTeamIndex,
    soloStars,
    completedGames,
    sfxOn,
    setSfxOn,
    animationsOn,
    setAnimationsOn,
    lastScoredTeamId,
  } = useClassroom();

  const [selectedBookId, setSelectedBookId] = useState<string>(BOOKS[0].id);
  const [selectedUnitNum, setSelectedUnitNum] = useState<number | null>(null);
  const [arenaOpen, setArenaOpen] = useState<boolean>(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  useEffect(() => {
    return onSpeakingChange(setSpeakingText);
  }, []);

  const activeBook = BOOKS.find((b) => b.id === selectedBookId) || BOOKS[0];
  const activeUnit =
    selectedUnitNum !== null
      ? activeBook.units.find((u) => u.unit === selectedUnitNum) || null
      : null;

  useEffect(() => {
    document.title = arenaOpen
      ? 'Classroom Rivalry Arena | Teen2Teen Arcade'
      : activeUnit
      ? `${activeUnit.title} | ${activeBook.title}`
      : `${activeBook.title} | Teen2Teen Classroom Arcade`;
  }, [activeBook.title, activeUnit, arenaOpen]);

  const unitProgressCount = (bookId: string, unitNum: number) => {
    const prefix =
      bookId === 'word-time-1'
        ? `wt1-u${unitNum}`
        : bookId === 'word-time-2'
        ? `wt2-u${unitNum}`
        : `${bookId}-u${unitNum}`;
    return Object.keys(completedGames).filter((k) => k.startsWith(prefix + '-')).length;
  };

  return (
    <div className={`app-shell ${animationsOn ? 'anim-enabled' : ''}`}>
      <header className="command-bar">
        <div className="brand-cluster">
          <button
            type="button"
            className="brand-btn"
            onClick={() => {
              sfxTap();
              setArenaOpen(false);
              setSelectedUnitNum(null);
            }}
          >
            <span className="brand-block">
              <Gamepad2 size={22} aria-hidden="true" />
              T2T
            </span>
            <span className="brand-title">
              {t('Teen2Teen Arcade', 'Teen2Teen O‘yingoh')}
            </span>
          </button>
        </div>

        <div className="scoreboard-strip" aria-label={t('Scoreboard', 'Hisob jadvali')}>
          {mode === 'team' ? (
            <>
              {teams.map((tm, idx) => {
                const isActive = idx === activeTeamIndex % teams.length;
                const isPop = lastScoredTeamId === tm.id;
                return (
                  <button
                    key={tm.id}
                    type="button"
                    className={`team-chip ${isPop ? 'score-pop' : ''}`}
                    data-active={isActive}
                    style={{ background: tm.color, boxShadow: `0 5px 0 ${tm.shade}, 0 8px 16px -4px rgba(0, 0, 0, 0.25)` }}
                    onClick={() => {
                      sfxTap();
                      setActiveTeamIndex(idx);
                    }}
                    title={t('Click to set active team turn', 'Faol jamoani tanlash')}
                  >
                    <span>{tm.name}</span>
                    {tm.streak >= 2 && <Flame size={15} aria-hidden="true" />}
                    <span className="team-score-badge">{tm.score}</span>
                  </button>
                );
              })}
              <button
                type="button"
                className="shell-btn"
                onClick={() => {
                  sfxTap();
                  setTeamModalOpen(true);
                }}
              >
                <Settings2 size={18} aria-hidden="true" />
                {t('Teams', 'Jamoalar')}
              </button>
            </>
          ) : (
            <div className="solo-pill tabular-num">
              <Star size={20} fill="#F59E0B" color="#F59E0B" aria-hidden="true" />
              <span>{soloStars} {t('Stars Earned', 'Yulduz')}</span>
            </div>
          )}
        </div>

        <div className="controls-cluster">
          <button
            type="button"
            className="shell-btn"
            aria-pressed={arenaOpen}
            onClick={() => {
              sfxTap();
              setArenaOpen((v) => !v);
            }}
          >
            <Swords size={18} aria-hidden="true" />
            {t('Rivalry Arena', 'Arena')}
          </button>

          <button
            type="button"
            className="shell-btn"
            aria-pressed={mode === 'team'}
            onClick={() => {
              sfxTap();
              setMode(mode === 'team' ? 'solo' : 'team');
            }}
          >
            {mode === 'team' ? <Users size={18} aria-hidden="true" /> : <Award size={18} aria-hidden="true" />}
            {mode === 'team' ? t('Team Mode', 'Jamoa') : t('Solo Mode', 'Yakka')}
          </button>

          <button
            type="button"
            className="shell-btn"
            aria-pressed={lang === 'uz'}
            onClick={() => {
              sfxTap();
              setLang(lang === 'en' ? 'uz' : 'en');
            }}
          >
            <Globe size={18} aria-hidden="true" />
            {lang === 'en' ? 'EN / O‘Z' : 'O‘Z / EN'}
          </button>

          <button
            type="button"
            className="shell-btn"
            aria-pressed={sfxOn}
            onClick={() => setSfxOn(!sfxOn)}
            aria-label={sfxOn ? t('Mute sound effects', 'Ovozni o‘chirish') : t('Unmute sound effects', 'Ovozni yoqish')}
          >
            {sfxOn ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
            {sfxOn ? t('SFX', 'Ovoz') : t('Muted', 'Jim')}
          </button>

          <button
            type="button"
            className="shell-btn"
            onClick={() => setAnimationsOn(!animationsOn)}
            aria-label={animationsOn ? t('Pause animations', 'Animatsiyani to‘xtatish') : t('Play animations', 'Animatsiyani yoqish')}
          >
            {animationsOn ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            {animationsOn ? t('FX On', 'Effekt') : t('FX Off', 'Sokin')}
          </button>
        </div>
      </header>

      <div className="workspace">
        <nav className="book-rail" aria-label={t('Curriculum books', 'Darslik kitoblari')}>
          <div className="rail-heading">
            <span>{t('6 Books · 72 Units', '6 Kitob · 72 Bo‘lim')}</span>
          </div>
          <button
            type="button"
            className="book-tab"
            data-series="Arena"
            aria-current={arenaOpen ? 'page' : undefined}
            onClick={() => {
              sfxTap();
              setArenaOpen(true);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Swords size={20} aria-hidden="true" />
              <span>{t('Baamboozle Arena', 'Baamboozle Arena')}</span>
            </span>
            <span className="book-meta-pill">{t('3 Modes', '3 O‘yin')}</span>
          </button>
          {BOOKS.map((book) => {
            const isCurrent = !arenaOpen && book.id === activeBook.id;
            return (
              <button
                key={book.id}
                type="button"
                className="book-tab"
                data-series={book.series}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => {
                  sfxTap();
                  setArenaOpen(false);
                  setSelectedBookId(book.id);
                  setSelectedUnitNum(null);
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <BookSeriesIcon series={book.series} />
                  <span>{book.title}</span>
                </span>
                <span className="book-meta-pill tabular-num">{book.level} · {book.units.length}u</span>
              </button>
            );
          })}
        </nav>

        <main className="stage">
          {arenaOpen ? (
            <ArcadeArenaView />
          ) : !activeUnit ? (
            <>
              <section className="unit-hero animate-in">
                <div className="unit-hero-left">
                  <div className="unit-numeral tabular-num" data-series={activeBook.series}>
                    {activeBook.units.length}
                  </div>
                  <div>
                    <h1 className="unit-title">{activeBook.title}</h1>
                    <p className="unit-subtitle">
                      {activeBook.series === 'Read Time' &&
                        t('Stories, True/False, Quizzes, Match, Fill Gaps & Word Search', 'Matnlar, To‘g‘ri/Xato, Test, Moslashtirish va So‘z qidirish')}
                      {activeBook.series === 'Talk Time' &&
                        t('Classroom Dice, Spinners, Board Games, Bingo, Mystery Cards & 30s Talks', 'Kubik, G‘ildirak, Stol o‘yinlari, Bingo, Topishmoq va 30s Nutq')}
                      {activeBook.series === 'Word Time' &&
                        t('Bilingual Audio Flashcards, Unscramble, Spell It, Odd One Out & Word Power', 'Ovozli lug‘at, Harflarni tuzish, Imlo, Ortiqcha so‘z va So‘z kuchi')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={`toy-btn ${activeBook.series === 'Read Time' ? 'coral' : activeBook.series === 'Talk Time' ? 'cyan' : 'amber'}`}
                  onClick={() => {
                    sfxTap();
                    setSelectedUnitNum(1);
                  }}
                >
                  {t('Start Unit 1', '1-bo‘limni boshlash')}
                  <ArrowRight size={20} aria-hidden="true" />
                </button>
              </section>

              <div className="unit-grid">
                {activeBook.units.map((u) => {
                  const doneCount = unitProgressCount(activeBook.id, u.unit);
                  const subtitle =
                    'gameTime' in u
                      ? u.gameTime.title
                      : 'reading' in u
                      ? u.reading.heading
                      : 'topic' in u
                      ? u.topic
                      : '';
                  return (
                    <button
                      key={u.unit}
                      type="button"
                      className="unit-card animate-in"
                      onClick={() => {
                        sfxTap();
                        setSelectedUnitNum(u.unit);
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span className="corner-tab" data-series={activeBook.series}>
                          UNIT {String(u.unit).padStart(2, '0')} · {activeBook.level}
                        </span>
                        {doneCount > 0 && (
                          <span className="corner-tab" style={{ background: 'var(--state-success-soft)', color: 'var(--state-success-shade)' }}>
                            <CheckCircle2 size={14} aria-hidden="true" />
                            {doneCount}
                          </span>
                        )}
                      </div>
                      <h2 className="unit-card-title">{u.title}</h2>
                      <p style={{ color: 'var(--ink-secondary)', fontWeight: 700, fontSize: '0.9rem' }}>
                        {subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <section className="unit-hero animate-in">
                <div className="unit-hero-left">
                  <div className="unit-numeral tabular-num" data-series={activeBook.series}>
                    {String(activeUnit.unit).padStart(2, '0')}
                  </div>
                  <div>
                    <h1 className="unit-title">{activeUnit.title}</h1>
                    <p className="unit-subtitle">
                      {activeBook.title} · {activeUnit.topic || activeBook.level}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="toy-btn neutral"
                    onClick={() => {
                      sfxTap();
                      setSelectedUnitNum(null);
                    }}
                  >
                    <ArrowLeft size={18} aria-hidden="true" />
                    {t('All Units', 'Barcha bo‘limlar')}
                  </button>
                  {activeUnit.unit < activeBook.units.length && (
                    <button
                      type="button"
                      className="toy-btn primary"
                      onClick={() => {
                        sfxTap();
                        setSelectedUnitNum(activeUnit.unit + 1);
                      }}
                    >
                      {t('Next Unit', 'Keyingi bo‘lim')}
                      <ArrowRight size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </section>

              {activeBook.series === 'Read Time' && (
                <ReadTimeView bookId={activeBook.id} unit={activeUnit as BookData['units'][number] & { reading: unknown } as never} />
              )}
              {activeBook.id === 'word-time-1' && (
                <WordTime1View unit={activeUnit as never} />
              )}
              {activeBook.id === 'word-time-2' && (
                <WordTime2View unit={activeUnit as never} />
              )}
              {activeBook.series === 'Talk Time' && (
                <TalkTimeView bookId={activeBook.id} unit={activeUnit as never} />
              )}
            </>
          )}
        </main>
      </div>

      {speakingText && (
        <div className="speaking-banner animate-in" role="status" aria-live="polite">
          <div style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '18px' }} aria-hidden="true">
            <span className="wave-bar" style={{ width: '4px', height: '14px', background: '#F59E0B', borderRadius: '4px' }} />
            <span className="wave-bar" style={{ width: '4px', height: '18px', background: '#06B6D4', borderRadius: '4px', animationDelay: '0.15s' }} />
            <span className="wave-bar" style={{ width: '4px', height: '12px', background: '#FF5A36', borderRadius: '4px', animationDelay: '0.3s' }} />
          </div>
          <span style={{ maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {speakingText}
          </span>
          <button
            type="button"
            className="shell-btn"
            style={{ minHeight: '34px', padding: '4px 10px' }}
            onClick={stopSpeaking}
            aria-label={t('Stop audio', 'Ovozni to‘xtatish')}
          >
            <Square size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <TeamModal open={teamModalOpen} onClose={() => setTeamModalOpen(false)} />
    </div>
  );
};

export function App() {
  return (
    <ClassroomProvider>
      <ArcadeShell />
    </ClassroomProvider>
  );
}

export default App;
