import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, Link2, MessageCircle, Search, Sparkles, Type, Volume2, Zap } from 'lucide-react';
import { WordTime2Unit } from '../../types';
import { useClassroom } from '../../context/ClassroomContext';
import { sfxCorrect, sfxTap, sfxWrong, speakText } from '../../utils/audio';
import { MatchPairsGame } from '../MatchPairsGame';
import { FillGapsGame } from '../FillGapsGame';
import { WordSearchGame } from '../WordSearchGame';

type Tab = 'words' | 'match' | 'spell' | 'odd' | 'gaps' | 'power' | 'search';

interface Props {
  unit: WordTime2Unit;
}

export const WordTime2View: React.FC<Props> = ({ unit }) => {
  const { t, awardPoints, markGameComplete } = useClassroom();
  const [tab, setTab] = useState<Tab>('words');

  // Spell It state
  const [spellInputs, setSpellInputs] = useState<Record<number, string>>({});
  const [spellSolved, setSpellSolved] = useState<Record<number, boolean>>({});
  const [spellWrong, setSpellWrong] = useState<number | null>(null);

  // Odd One Out state
  const [oddPicked, setOddPicked] = useState<Record<number, string>>({});

  // Word Power state
  const [wpInputs, setWpInputs] = useState<Record<number, string>>({});
  const [wpSolved, setWpSolved] = useState<Record<number, boolean>>({});
  const [wpWrong, setWpWrong] = useState<number | null>(null);

  const baseKey = `wt2-u${unit.unit}`;

  useEffect(() => {
    setTab('words');
    setSpellInputs({});
    setSpellSolved({});
    setSpellWrong(null);
    setOddPicked({});
    setWpInputs({});
    setWpSolved({});
    setWpWrong(null);
  }, [baseKey]);

  const checkSpell = (idx: number, val?: string) => {
    const item = unit.spellIt[idx];
    const candidate = (val ?? spellInputs[idx] ?? '').trim().toLowerCase();
    if (!candidate) return;
    if (candidate === item.answer.toLowerCase()) {
      const next = { ...spellSolved, [idx]: true };
      setSpellSolved(next);
      setSpellInputs((prev) => ({ ...prev, [idx]: item.answer }));
      sfxCorrect();
      speakText(item.answer);
      awardPoints(15, true);
      if (Object.keys(next).length === unit.spellIt.length) {
        markGameComplete(`${baseKey}-spell`);
      }
    } else {
      sfxWrong();
      setSpellWrong(idx);
      setTimeout(() => setSpellWrong(null), 550);
    }
  };

  // Build quick missing-letter tile bank per Spell It item for interactive board touch
  const spellLetterBanks = useMemo(() => {
    return unit.spellIt.map((item, idx) => {
      const missing: string[] = [];
      for (let i = 0; i < item.answer.length; i++) {
        if (item.pattern[i] === '_' || i >= item.pattern.length) {
          missing.push(item.answer[i].toLowerCase());
        }
      }
      const extras = ['a', 'e', 'i', 'o', 's', 'r', 'n', 't'];
      const combined = [...new Set([...missing, extras[idx % extras.length], extras[(idx + 3) % extras.length]])];
      return combined.sort();
    });
  }, [unit.spellIt]);

  const handleOddPick = (idx: number, word: string) => {
    const item = unit.oddOneOut[idx];
    if (oddPicked[idx] === item.answer) return;
    setOddPicked((prev) => ({ ...prev, [idx]: word }));
    if (word.toLowerCase() === item.answer.toLowerCase()) {
      sfxCorrect();
      awardPoints(10, true);
      const count = Object.entries({ ...oddPicked, [idx]: word }).filter(
        ([k, v]) => v.toLowerCase() === unit.oddOneOut[Number(k)].answer.toLowerCase()
      ).length;
      if (count === unit.oddOneOut.length) markGameComplete(`${baseKey}-odd`);
    } else {
      sfxWrong();
    }
  };

  const checkWordPower = (idx: number) => {
    const item = unit.wordPower.items[idx];
    const candidate = (wpInputs[idx] ?? '').trim().toLowerCase();
    if (!candidate) return;
    if (candidate === item.answer.toLowerCase()) {
      const next = { ...wpSolved, [idx]: true };
      setWpSolved(next);
      setWpInputs((prev) => ({ ...prev, [idx]: item.answer }));
      sfxCorrect();
      awardPoints(15, true);
      if (Object.keys(next).length === unit.wordPower.items.length) {
        markGameComplete(`${baseKey}-wp`);
      }
    } else {
      sfxWrong();
      setWpWrong(idx);
      setTimeout(() => setWpWrong(null), 550);
    }
  };

  const tabs: { id: Tab; en: string; uz: string; icon: React.ReactNode }[] = [
    { id: 'words', en: 'Word Bank & Say It', uz: 'So‘zlar va Suhbat', icon: <BookOpen size={18} aria-hidden="true" /> },
    { id: 'match', en: 'Match Meanings', uz: 'Ma’no jufti', icon: <Link2 size={18} aria-hidden="true" /> },
    { id: 'spell', en: 'Spell It!', uz: 'Harflab yoz', icon: <Type size={18} aria-hidden="true" /> },
    { id: 'odd', en: 'Odd One Out', uz: 'Ortiqchasini top', icon: <Zap size={18} aria-hidden="true" /> },
    { id: 'gaps', en: 'Fill Gaps', uz: 'Bo‘sh joy', icon: <Sparkles size={18} aria-hidden="true" /> },
    { id: 'power', en: 'Word Power', uz: 'So‘z kuchi', icon: <HelpCircle size={18} aria-hidden="true" /> },
    { id: 'search', en: 'Word Search', uz: 'So‘z qidir', icon: <Search size={18} aria-hidden="true" /> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="activity-tabs" role="tablist" aria-label={t('Word Time 2 games', 'Word Time 2 o‘yinlari')}>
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

      {tab === 'words' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <BookOpen size={24} aria-hidden="true" />
              {t('Word Bank (Tap to hear)', 'So‘zlar banki (eshitish uchun bosing)')}
            </h2>
            <span className="corner-tab tabular-num">{unit.words.length} {t('words', 'so‘z')}</span>
          </div>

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
                <Volume2 size={20} color="var(--series-word-shade)" aria-hidden="true" />
                <span className="vocab-en">{w.en}</span>
                <span className="vocab-uz" lang="uz">{w.uz}</span>
              </button>
            ))}
          </div>

          {unit.sayIt.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageCircle size={20} aria-hidden="true" />
                {t('Say It! Pair Dialogue', 'Ayting! Juftlik dialogi')}
              </h3>
              <div className="quiz-list">
                {unit.sayIt.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="quiz-card"
                    style={{ textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => speakText(s.en)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', width: '100%' }}>
                      <div>
                        <div className="quiz-q">{s.en}</div>
                        <div style={{ color: 'var(--ink-secondary)', fontWeight: 700 }} lang="uz">{s.uz}</div>
                      </div>
                      <Volume2 size={22} color="var(--state-primary)" aria-hidden="true" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'match' && (
        <MatchPairsGame
          titleEn="Match Words to Meanings"
          titleUz="So‘zni uning ma’nosi bilan bog‘lang"
          pairs={unit.match.map((m, i) => ({
            id: `${i}-${m.word}`,
            left: m.word,
            right: m.definition,
          }))}
          gameKey={`${baseKey}-match`}
        />
      )}

      {tab === 'spell' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <Type size={24} aria-hidden="true" />
              {t('Spell It! Fill Missing Letters', 'Tushib qolgan harflarni yozing')}
            </h2>
            <span className="corner-tab tabular-num">
              {Object.keys(spellSolved).length} / {unit.spellIt.length}
            </span>
          </div>

          <ol className="quiz-list">
            {unit.spellIt.map((item, idx) => {
              const isSolved = spellSolved[idx];
              const isWrong = spellWrong === idx;
              const val = spellInputs[idx] ?? '';
              return (
                <li
                  key={idx}
                  className={`quiz-card ${isWrong ? 'shake-wrong' : ''}`}
                  data-status={isSolved ? 'correct' : isWrong ? 'wrong' : undefined}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span className="quiz-q tabular-num">#{idx + 1}</span>
                      <div className="choice-row" aria-label={`Pattern ${item.pattern}`}>
                        {item.pattern.split('').map((ch, ci) => (
                          <span key={ci} className={`letter-tile ${ch !== '_' ? 'locked' : ''}`} style={{ minWidth: '36px', height: '38px', fontSize: '1.05rem' }}>
                            {isSolved ? item.answer[ci] : ch === '_' ? '?' : ch}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button type="button" className="toy-btn neutral" style={{ minHeight: '40px', padding: '6px 12px' }} onClick={() => speakText(item.answer)}>
                      <Volume2 size={16} aria-hidden="true" />
                      {t('Hear Word', 'Eshitish')}
                    </button>
                  </div>

                  {!isSolved && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                      <label htmlFor={`spell-${idx}`} className="visually-hidden">
                        {t(`Type spelling for item ${idx + 1}`, `${idx + 1}-so‘z imlosini yozing`)}
                      </label>
                      <input
                        id={`spell-${idx}`}
                        type="text"
                        className="arcade-input"
                        value={val}
                        placeholder={t('Type full word...', 'To‘liq so‘zni yozing...')}
                        onChange={(e) => setSpellInputs((prev) => ({ ...prev, [idx]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') checkSpell(idx);
                        }}
                      />
                      <button type="button" className="toy-btn primary" onClick={() => checkSpell(idx)}>
                        {t('Check', 'Tekshirish')}
                      </button>
                      <button
                        type="button"
                        className="toy-btn neutral"
                        onClick={() => checkSpell(idx, item.answer)}
                      >
                        {t('Reveal', 'Ko‘rsatish')}
                      </button>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {spellLetterBanks[idx].map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            className="choice-pill"
                            style={{ minHeight: '38px', padding: '4px 10px' }}
                            onClick={() => {
                              sfxTap();
                              setSpellInputs((prev) => ({ ...prev, [idx]: (prev[idx] || '') + ch }));
                            }}
                          >
                            +{ch}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {isSolved && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: 'var(--state-success-shade)' }}>
                      <CheckCircle2 size={20} aria-hidden="true" />
                      {item.answer}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {tab === 'odd' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <Zap size={24} aria-hidden="true" />
              {t('Odd One Out', 'Ortiqcha so‘zni toping')}
            </h2>
            <span className="corner-tab tabular-num">
              {Object.entries(oddPicked).filter(([k, v]) => v.toLowerCase() === unit.oddOneOut[Number(k)]?.answer.toLowerCase()).length} / {unit.oddOneOut.length}
            </span>
          </div>

          <ol className="quiz-list">
            {unit.oddOneOut.map((item, idx) => {
              const picked = oddPicked[idx];
              const isSolved = picked?.toLowerCase() === item.answer.toLowerCase();
              const isWrong = picked && !isSolved;
              return (
                <li
                  key={idx}
                  className={`quiz-card ${isWrong ? 'shake-wrong' : ''}`}
                  data-status={isSolved ? 'correct' : isWrong ? 'wrong' : undefined}
                >
                  <div className="quiz-q tabular-num">#{idx + 1} · {t('Which word does NOT belong?', 'Qaysi so‘z ortiqcha?')}</div>
                  <div className="choice-row">
                    {item.words.map((w) => (
                      <button
                        key={w}
                        type="button"
                        className="choice-pill"
                        data-state={
                          picked === w
                            ? w.toLowerCase() === item.answer.toLowerCase()
                              ? 'correct'
                              : 'wrong'
                            : undefined
                        }
                        onClick={() => handleOddPick(idx, w)}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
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

      {tab === 'power' && (
        <div className="game-panel animate-in">
          <div className="panel-header">
            <h2 className="panel-title">
              <HelpCircle size={24} aria-hidden="true" />
              {t('Word Power Challenge', 'So‘z kuchi mashqi')}
            </h2>
            <span className="corner-tab tabular-num">
              {Object.keys(wpSolved).length} / {unit.wordPower.items.length}
            </span>
          </div>

          {unit.wordPower.rule && (
            <div className="arcade-callout" data-tone="word" style={{ justifyContent: 'flex-start' }}>
              {unit.wordPower.rule}
            </div>
          )}

          <ol className="quiz-list">
            {unit.wordPower.items.map((item, idx) => {
              const isSolved = wpSolved[idx];
              const isWrong = wpWrong === idx;
              return (
                <li
                  key={idx}
                  className={`quiz-card ${isWrong ? 'shake-wrong' : ''}`}
                  data-status={isSolved ? 'correct' : isWrong ? 'wrong' : undefined}
                >
                  <div className="quiz-q">{idx + 1}. {item.prompt}</div>
                  {isSolved ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: 'var(--state-success-shade)' }}>
                      <CheckCircle2 size={20} aria-hidden="true" />
                      {item.answer}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                      <label htmlFor={`wp-${idx}`} className="visually-hidden">
                        {t(`Answer for Word Power ${idx + 1}`, `Word Power ${idx + 1} javobi`)}
                      </label>
                      <input
                        id={`wp-${idx}`}
                        type="text"
                        className="arcade-input"
                        value={wpInputs[idx] || ''}
                        placeholder={t('Type answer...', 'Javobni yozing...')}
                        onChange={(e) => setWpInputs((prev) => ({ ...prev, [idx]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') checkWordPower(idx);
                        }}
                      />
                      <button type="button" className="toy-btn primary" onClick={() => checkWordPower(idx)}>
                        {t('Check', 'Tekshirish')}
                      </button>
                      <button
                        type="button"
                        className="toy-btn neutral"
                        onClick={() => {
                          sfxTap();
                          setWpInputs((prev) => ({ ...prev, [idx]: item.answer }));
                          setWpSolved((prev) => ({ ...prev, [idx]: true }));
                        }}
                      >
                        {t('Show Answer', 'Javob')}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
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
