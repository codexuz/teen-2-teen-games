import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, Trophy, Users, X } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext';
import { sfxTap } from '../utils/audio';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const TeamModal: React.FC<Props> = ({ open, onClose }) => {
  const { t, teams, configureTeams, adjustTeamScore, resetScores } = useClassroom();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [count, setCount] = useState(teams.length);
  const [names, setNames] = useState<string[]>(() => [
    teams[0]?.name || 'Lions',
    teams[1]?.name || 'Rockets',
    teams[2]?.name || 'Stars',
    teams[3]?.name || 'Dolphins',
  ]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setCount(teams.length);
      setNames([
        teams[0]?.name || 'Lions',
        teams[1]?.name || 'Rockets',
        teams[2]?.name || 'Stars',
        teams[3]?.name || 'Dolphins',
      ]);
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open, teams]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const onCloseEvt = () => {
      dlg.returnValue = '';
      onClose();
    };
    dlg.addEventListener('close', onCloseEvt);

    // Fallback light-dismiss when closedby is unsupported
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dlg.close();
    };
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dlg.addEventListener('pointerdown', onDown);
      dlg.addEventListener('pointerup', onUp);
    }

    return () => {
      dlg.removeEventListener('close', onCloseEvt);
      dlg.removeEventListener('pointerdown', onDown);
      dlg.removeEventListener('pointerup', onUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className="arcade-dialog"
      aria-labelledby="team-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h1 id="team-dialog-title" style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Trophy size={24} color="var(--series-word)" aria-hidden="true" />
          {t('Classroom Teams & Scores', 'Sinf jamoalari va ballar')}
        </h1>
        <button type="button" className="toy-btn neutral" style={{ minHeight: '40px', padding: '6px 10px' }} onClick={() => dialogRef.current?.close()} aria-label={t('Close dialog', 'Yopish')}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <div style={{ fontWeight: 800, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Users size={18} aria-hidden="true" />
            {t('Number of Teams', 'Jamoalar soni')}
          </div>
          <div className="choice-row">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                className="choice-pill"
                data-selected={count === n}
                onClick={() => {
                  sfxTap();
                  setCount(n);
                }}
              >
                {n} {t('Teams', 'Jamoa')}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {Array.from({ length: count }).map((_, idx) => {
            const tm = teams[idx];
            return (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <label htmlFor={`team-name-${idx}`} className="visually-hidden">
                  {t(`Team ${idx + 1} name`, `${idx + 1}-jamoa nomi`)}
                </label>
                <input
                  id={`team-name-${idx}`}
                  type="text"
                  className="arcade-input"
                  value={names[idx]}
                  onChange={(e) => {
                    const next = [...names];
                    next[idx] = e.target.value;
                    setNames(next);
                  }}
                  style={{ flex: 1, minWidth: '140px' }}
                />
                {tm && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button type="button" className="toy-btn neutral" style={{ minHeight: '40px', padding: '6px 10px' }} onClick={() => adjustTeamScore(tm.id, -5)} aria-label={`Subtract 5 from ${tm.name}`}>
                      <Minus size={16} aria-hidden="true" />5
                    </button>
                    <span className="corner-tab tabular-num" style={{ minWidth: '54px', justifyContent: 'center' }}>{tm.score}</span>
                    <button type="button" className="toy-btn success" style={{ minHeight: '40px', padding: '6px 10px' }} onClick={() => adjustTeamScore(tm.id, 10)} aria-label={`Add 10 to ${tm.name}`}>
                      <Plus size={16} aria-hidden="true" />10
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', paddingTop: '8px' }}>
          <button type="button" className="toy-btn neutral" onClick={resetScores}>
            <RotateCcw size={18} aria-hidden="true" />
            {t('Reset Scores', 'Ballarni nolga')}
          </button>
          <button
            type="button"
            className="toy-btn primary"
            onClick={() => {
              configureTeams(count, names);
              dialogRef.current?.close();
            }}
          >
            {t('Apply Teams', 'Saqlash')}
          </button>
        </div>
      </div>
    </dialog>
  );
};
