import React, { useState, useEffect } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, Lightbulb, Link2, ListChecks, Search, Sparkles, Volume2, XCircle } from 'lucide-react';
import { ReadTimeUnit } from '../../types';
import { useClassroom } from '../../context/ClassroomContext';
import { sfxCorrect, sfxTap, sfxWrong, speakText } from '../../utils/audio';
import { MatchPairsGame } from '../MatchPairsGame';
import { FillGapsGame } from '../FillGapsGame';
import { WordSearchGame } from '../WordSearchGame';

type Tab = 'story' | 'tf' | 'choose' | 'match' | 'gaps' | 'search';

interface Props {
  bookId: string;
  unit: ReadTimeUnit;
}

export const ReadTimeView: React.FC<Props> = ({ bookId, unit }) => {
  const { t, awardPoints, markGameComplete } = useClassroom();
  const [tab, setTab] = useState<Tab>('story');
  const [tfAnswers, setTfAnswers] = useState<Record<number, 'T' | 'F'>>({});
  const [chAnswers, setChAnswers] = useState<Record<number, number>>({});

  const baseKey = `${bookId}-u${unit.unit}`;

  useEffect(() => {
    setTab('story');
    setTfAnswers({});
    setChAnswers({});
  }, [baseKey]);

  const handleTf = (idx: number, val: 'T' | 'F') => {
    if (tfAnswers[idx] === unit.trueFalse[idx].answer) return;
    setTfAnswers((prev) => ({ ...prev, [idx]: val }));
    if (val === unit.trueFalse[idx].answer) {
      sfxCorrect();
      awardPoints(10, true);
      const nextCount = Object.entries({ ...tfAnswers, [idx]: val }).filter(
        ([k, v]) => v === unit.trueFalse[Number(k)].answer
      ).length;
      if (nextCount === unit.trueFalse.length) markGameComplete(`${baseKey}-tf`);
    } else {
      sfxWrong();
    }
  };

  const handleChoose = (idx: number, optIdx: number) => {
    if (chAnswers[idx] === unit.choose[idx].answerIndex) return;
    setChAnswers((prev) => ({ ...prev, [idx]: optIdx }));
    if (optIdx === unit.choose[idx].answerIndex) {
      sfxCorrect();
      awardPoints(10, true);
      const nextCount = Object.entries({ ...chAnswers, [idx]: optIdx }).filter(
        ([k, v]) => v === unit.choose[Number(k)].answerIndex
      ).length;
      if (nextCount === unit.choose.length) markGameComplete(`${baseKey}-choose`);
    } else {
      sfxWrong();
    }
  };

  const tabs: { id: Tab; en: string; uz: string; icon: React.ReactNode }[] = [
    { id: 'story', en: 'Story & Words', uz: 'Matn va So‘zlar', icon: <BookOpen size={18} aria-hidden="true" /> },
    { id: 'tf', en: 'True or False', uz: 'To‘g‘ri / Xato', icon: <CheckCircle2 size={18} aria-hidden="true" /> },
    { id: 'choose', en: 'Quiz Choice', uz: 'Test', icon: <ListChecks size={18} aria-hidden="true" /> },
    { id: 'match', en: 'Word Match', uz: 'Moslashtir', icon: <Link2 size={18} aria-hidden="true" /> },
    { id: 'gaps', en: 'Fill Gaps', uz: 'Bo‘sh joy', icon: <Sparkles size={18} aria-hidden="true" /> },
    { id: 'search', en: 'Word Search', uz: 'So‘z qidir', icon: <Search size={18} aria-hidden="true" /> },
  ];

  const fullStoryText = `${unit.reading.heading}. ${unit.reading.paragraphs.join(' ')}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="activity-tabs" role="tablist" aria-label={t('Reading games', 'O‘qish o‘yinlari')}>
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

      {tab === 'story' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <BookOpen size={24} aria-hidden="true" />
              {unit.reading.heading || unit.title}
            </h2>
            <button
              type="button"
              className="toy-btn coral"
              onClick={() => speakText(fullStoryText)}
            >
              <Volume2 size={20} aria-hidden="true" />
              {t('Listen to Story', 'Matnni tinglash')}
            </button>
          </div>

          {unit.beforeYouRead && (
            <div className="arcade-callout" data-tone="read" style={{ justifyContent: 'flex-start' }}>
              <HelpCircle size={20} color="var(--series-read-shade)" aria-hidden="true" />
              <span>{unit.beforeYouRead}</span>
            </div>
          )}

          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: '10px' }}>
              {t('Key Words (tap to hear pronunciation)', 'Asosiy so‘zlar (talaffuzni eshitish uchun bosing)')}
            </h3>
            <div className="vocab-grid">
              {unit.vocab.map((v, i) => (
                <button
                  key={i}
                  type="button"
                  className="vocab-tile"
                  onClick={() => {
                    sfxTap();
                    speakText(v.en);
                  }}
                >
                  <span className="vocab-emoji" aria-hidden="true">{v.emoji}</span>
                  <span className="vocab-en">{v.en}</span>
                  <span className="vocab-uz" lang="uz">{v.uz}</span>
                </button>
              ))}
            </div>
          </div>

          <article className="story-box">
            {unit.reading.meta && (
              <p style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--ink-secondary)' }}>
                {unit.reading.genre ? `${unit.reading.genre} · ` : ''}{unit.reading.meta}
              </p>
            )}
            {unit.reading.paragraphs.map((p, idx) =>
              unit.reading.isChat ? (
                <div
                  key={idx}
                  className={`chat-bubble ${idx % 2 === 0 ? 'left' : 'right'}`}
                  onClick={() => speakText(p)}
                  style={{ cursor: 'pointer' }}
                >
                  {p}
                </div>
              ) : (
                <p key={idx}>{p}</p>
              )
            )}
          </article>

          {unit.funFact && (
            <div className="arcade-callout" data-tone="word">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 800 }}>
                <Lightbulb size={22} color="var(--series-word-shade)" aria-hidden="true" />
                <span>{unit.funFact}</span>
              </div>
              <button type="button" className="toy-btn amber" onClick={() => speakText(unit.funFact)}>
                <Volume2 size={18} aria-hidden="true" />
                {t('Hear Fact', 'Eshitish')}
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'tf' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <CheckCircle2 size={24} aria-hidden="true" />
              {t('True or False?', 'To‘g‘ri yoki Noto‘g‘ri?')}
            </h2>
            <span className="corner-tab tabular-num">
              {Object.entries(tfAnswers).filter(([k, v]) => v === unit.trueFalse[Number(k)]?.answer).length} / {unit.trueFalse.length}
            </span>
          </div>
          <ol className="quiz-list">
            {unit.trueFalse.map((item, idx) => {
              const picked = tfAnswers[idx];
              const isSolved = picked === item.answer;
              const isWrong = picked && !isSolved;
              return (
                <li key={idx} className={`quiz-card ${isWrong ? 'shake-wrong' : ''}`} data-status={isSolved ? 'correct' : isWrong ? 'wrong' : undefined}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="quiz-q">{idx + 1}. {item.q}</span>
                    <div className="choice-row">
                      {(['T', 'F'] as const).map((val) => (
                        <button
                          key={val}
                          type="button"
                          className="choice-pill"
                          data-state={
                            picked === val ? (val === item.answer ? 'correct' : 'wrong') : undefined
                          }
                          onClick={() => handleTf(idx, val)}
                        >
                          {val === 'T' ? <CheckCircle2 size={18} aria-hidden="true" /> : <XCircle size={18} aria-hidden="true" />}
                          {val === 'T' ? t('True', 'To‘g‘ri') : t('False', 'Xato')}
                        </button>
                      ))}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {tab === 'choose' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <ListChecks size={24} aria-hidden="true" />
              {t('Choose the Best Answer', 'To‘g‘ri javobni tanlang')}
            </h2>
            <span className="corner-tab tabular-num">
              {Object.entries(chAnswers).filter(([k, v]) => v === unit.choose[Number(k)]?.answerIndex).length} / {unit.choose.length}
            </span>
          </div>
          <ol className="quiz-list">
            {unit.choose.map((item, idx) => {
              const picked = chAnswers[idx];
              const isSolved = picked === item.answerIndex;
              const isWrong = picked !== undefined && !isSolved;
              return (
                <li key={idx} className={`quiz-card ${isWrong ? 'shake-wrong' : ''}`} data-status={isSolved ? 'correct' : isWrong ? 'wrong' : undefined}>
                  <div className="quiz-q">{idx + 1}. {item.q}</div>
                  <div className="choice-row">
                    {item.options.map((opt, optIdx) => (
                      <button
                        key={optIdx}
                        type="button"
                        className="choice-pill"
                        data-state={
                          picked === optIdx
                            ? optIdx === item.answerIndex
                              ? 'correct'
                              : 'wrong'
                            : undefined
                        }
                        onClick={() => handleChoose(idx, optIdx)}
                      >
                        <span style={{ opacity: 0.7 }}>{String.fromCharCode(65 + optIdx)}.</span> {opt}
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {tab === 'match' && (
        <MatchPairsGame
          titleEn="Match Words to Pictures"
          titleUz="So‘zlarni rasmlar bilan bog‘lang"
          pairs={unit.match.map((m, i) => ({
            id: `${i}-${m.word}`,
            left: m.word,
            right: m.emoji,
            rightIsEmoji: true,
          }))}
          gameKey={`${baseKey}-match`}
        />
      )}

      {tab === 'gaps' && (
        <FillGapsGame
          wordBank={unit.fillGaps.wordBank}
          items={unit.fillGaps.items}
          gameKey={`${baseKey}-gaps`}
        />
      )}

      {tab === 'search' && (
        <WordSearchGame
          grid={unit.wordSearch.grid}
          words={unit.wordSearch.words}
          gameKey={`${baseKey}-ws`}
        />
      )}
    </div>
  );
};
