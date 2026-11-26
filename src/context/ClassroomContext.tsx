import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Lang, Team } from '../types';
import { setSfxEnabled, sfxCorrect, sfxTap, sfxVictory } from '../utils/audio';

interface ClassroomContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (en: string, uz: string) => string;
  mode: 'team' | 'solo';
  setMode: (m: 'team' | 'solo') => void;
  teams: Team[];
  activeTeamIndex: number;
  setActiveTeamIndex: (idx: number) => void;
  nextTurn: () => void;
  awardPoints: (pts?: number, advanceTurn?: boolean) => void;
  adjustTeamScore: (teamId: string, delta: number) => void;
  stealPoints: (fromTeamId: string, amount: number) => void;
  swapTeamScores: (otherTeamId: string) => void;
  doubleActiveTeamScore: () => void;
  configureTeams: (count: number, names: string[]) => void;
  resetScores: () => void;
  soloStars: number;
  completedGames: Record<string, boolean>;
  markGameComplete: (key: string) => void;
  sfxOn: boolean;
  setSfxOn: (v: boolean) => void;
  animationsOn: boolean;
  setAnimationsOn: (v: boolean) => void;
  lastScoredTeamId: string | null;
}

const DEFAULT_TEAMS: Team[] = [
  { id: 't1', name: 'Lions', color: '#FF5A36', shade: '#C2410C', score: 0, streak: 0 },
  { id: 't2', name: 'Rockets', color: '#0891B2', shade: '#155E75', score: 0, streak: 0 },
  { id: 't3', name: 'Stars', color: '#D97706', shade: '#92400E', score: 0, streak: 0 },
  { id: 't4', name: 'Dolphins', color: '#059669', shade: '#047857', score: 0, streak: 0 },
];

const ClassroomContext = createContext<ClassroomContextValue | null>(null);

export const ClassroomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('t2t_lang') as Lang) || 'en');
  const [mode, setMode] = useState<'team' | 'solo'>(() => (localStorage.getItem('t2t_mode') as 'team' | 'solo') || 'team');
  const [teams, setTeams] = useState<Team[]>(() => {
    try {
      const saved = localStorage.getItem('t2t_teams');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 2) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_TEAMS.slice(0, 3);
  });
  const [activeTeamIndex, setActiveTeamIndex] = useState(0);
  const [soloStars, setSoloStars] = useState<number>(() => Number(localStorage.getItem('t2t_stars') || '0'));
  const [completedGames, setCompletedGames] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('t2t_completed') || '{}');
    } catch {
      return {};
    }
  });
  const [sfxOn, setSfxOn] = useState(true);
  const [animationsOn, setAnimationsOn] = useState(true);
  const [lastScoredTeamId, setLastScoredTeamId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('t2t_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('t2t_mode', mode);
  }, [mode]);

  useEffect(() => {
    localStorage.setItem('t2t_teams', JSON.stringify(teams));
  }, [teams]);

  useEffect(() => {
    localStorage.setItem('t2t_stars', String(soloStars));
  }, [soloStars]);

  useEffect(() => {
    localStorage.setItem('t2t_completed', JSON.stringify(completedGames));
  }, [completedGames]);

  useEffect(() => {
    setSfxEnabled(sfxOn);
  }, [sfxOn]);

  const t = useCallback((en: string, uz: string) => (lang === 'uz' ? uz : en), [lang]);

  const nextTurn = useCallback(() => {
    setActiveTeamIndex((prev) => (prev + 1) % teams.length);
  }, [teams.length]);

  const awardPoints = useCallback(
    (pts = 10, advanceTurn = true) => {
      if (mode === 'solo') {
        setSoloStars((s) => s + Math.max(1, Math.round(pts / 10)));
        return;
      }
      const target = teams[activeTeamIndex % teams.length];
      if (!target) return;
      setTeams((prev) =>
        prev.map((tm, idx) =>
          idx === activeTeamIndex % prev.length
            ? { ...tm, score: tm.score + pts + (tm.streak >= 2 ? 5 : 0), streak: tm.streak + 1 }
            : { ...tm, streak: 0 }
        )
      );
      setLastScoredTeamId(target.id);
      setTimeout(() => setLastScoredTeamId(null), 700);
      if (advanceTurn) {
        setActiveTeamIndex((prev) => (prev + 1) % teams.length);
      }
    },
    [mode, teams, activeTeamIndex]
  );

  const adjustTeamScore = useCallback((teamId: string, delta: number) => {
    sfxTap();
    setTeams((prev) =>
      prev.map((tm) => (tm.id === teamId ? { ...tm, score: Math.max(0, tm.score + delta) } : tm))
    );
    if (delta > 0) {
      setLastScoredTeamId(teamId);
      setTimeout(() => setLastScoredTeamId(null), 650);
    }
  }, []);

  const stealPoints = useCallback(
    (fromTeamId: string, amount: number) => {
      const receiver = teams[activeTeamIndex % teams.length];
      if (!receiver || receiver.id === fromTeamId) return;
      setTeams((prev) => {
        const victim = prev.find((t) => t.id === fromTeamId);
        const stolen = Math.min(victim?.score ?? 0, amount);
        return prev.map((tm) => {
          if (tm.id === fromTeamId) return { ...tm, score: Math.max(0, tm.score - stolen) };
          if (tm.id === receiver.id) return { ...tm, score: tm.score + stolen };
          return tm;
        });
      });
      setLastScoredTeamId(receiver.id);
      setTimeout(() => setLastScoredTeamId(null), 700);
    },
    [teams, activeTeamIndex]
  );

  const swapTeamScores = useCallback(
    (otherTeamId: string) => {
      const current = teams[activeTeamIndex % teams.length];
      if (!current || current.id === otherTeamId) return;
      setTeams((prev) => {
        const curScore = prev.find((t) => t.id === current.id)?.score ?? 0;
        const otherScore = prev.find((t) => t.id === otherTeamId)?.score ?? 0;
        return prev.map((tm) => {
          if (tm.id === current.id) return { ...tm, score: otherScore };
          if (tm.id === otherTeamId) return { ...tm, score: curScore };
          return tm;
        });
      });
      setLastScoredTeamId(current.id);
      setTimeout(() => setLastScoredTeamId(null), 700);
    },
    [teams, activeTeamIndex]
  );

  const doubleActiveTeamScore = useCallback(() => {
    const current = teams[activeTeamIndex % teams.length];
    if (!current) return;
    setTeams((prev) =>
      prev.map((tm) => (tm.id === current.id ? { ...tm, score: Math.max(20, tm.score * 2) } : tm))
    );
    setLastScoredTeamId(current.id);
    setTimeout(() => setLastScoredTeamId(null), 700);
  }, [teams, activeTeamIndex]);

  const configureTeams = useCallback((count: number, names: string[]) => {
    const safeCount = Math.min(4, Math.max(2, count));
    const next = DEFAULT_TEAMS.slice(0, safeCount).map((base, idx) => ({
      ...base,
      name: (names[idx] || base.name).trim() || base.name,
      score: 0,
      streak: 0,
    }));
    setTeams(next);
    setActiveTeamIndex(0);
    sfxCorrect();
  }, []);

  const resetScores = useCallback(() => {
    setTeams((prev) => prev.map((tm) => ({ ...tm, score: 0, streak: 0 })));
    setActiveTeamIndex(0);
    sfxTap();
  }, []);

  const markGameComplete = useCallback(
    (key: string) => {
      setCompletedGames((prev) => {
        if (prev[key]) return prev;
        sfxVictory();
        setSoloStars((s) => s + 3);
        return { ...prev, [key]: true };
      });
    },
    []
  );

  return (
    <ClassroomContext.Provider
      value={{
        lang,
        setLang,
        t,
        mode,
        setMode,
        teams,
        activeTeamIndex,
        setActiveTeamIndex,
        nextTurn,
        awardPoints,
        adjustTeamScore,
        stealPoints,
        swapTeamScores,
        doubleActiveTeamScore,
        configureTeams,
        resetScores,
        soloStars,
        completedGames,
        markGameComplete,
        sfxOn,
        setSfxOn,
        animationsOn,
        setAnimationsOn,
        lastScoredTeamId,
      }}
    >
      {children}
    </ClassroomContext.Provider>
  );
};

export function useClassroom() {
  const ctx = useContext(ClassroomContext);
  if (!ctx) throw new Error('useClassroom must be used within ClassroomProvider');
  return ctx;
}
