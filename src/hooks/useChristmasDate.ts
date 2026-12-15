import { useEffect, useMemo, useState } from 'react';

export type SeasonPhase = 'before-december' | 'advent' | 'christmas-day' | 'after-christmas';
export type DoorStatus = 'opened' | 'today' | 'locked';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

export interface ChristmasDateState {
  effectiveNow: Date;
  isOverride: boolean;
  overrideRaw: string | null;
  year: number;
  month: number; // 0-indexed (11 === December)
  day: number;
  phase: SeasonPhase;
  countdownToChristmas: CountdownParts;
  countdownToDec1: CountdownParts;
  getDoorStatus: (doorDay: number) => DoorStatus;
}

function parseDateOverride(): { date: Date | null; raw: string | null } {
  if (typeof window === 'undefined') {
    return { date: null, raw: null };
  }
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('date');
  if (!raw) {
    return { date: null, raw: null };
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) {
    return { date: null, raw: null };
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const candidate = new Date(year, month, day, 0, 0, 0, 0);
  if (
    Number.isNaN(candidate.getTime()) ||
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month ||
    candidate.getDate() !== day
  ) {
    return { date: null, raw: null };
  }
  return { date: candidate, raw: raw.trim() };
}

function computeCountdown(from: Date, target: Date): CountdownParts {
  const diff = Math.max(0, target.getTime() - from.getTime());
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, totalMs: diff };
}

/**
 * Provides the effective local date (with optional `?date=YYYY-MM-DD` override),
 * updates the countdown every second, and automatically flips at local midnight
 * without requiring a page refresh.
 */
export function useChristmasDate(): ChristmasDateState {
  const [realNow, setRealNow] = useState<Date>(() => new Date());

  // Tick every second so the live countdown updates smoothly
  useEffect(() => {
    const interval = window.setInterval(() => {
      setRealNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Schedule an exact local midnight refresh timer so day boundaries flip automatically
  useEffect(() => {
    let timerId: number;
    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        0,
        100
      );
      const msUntilMidnight = Math.max(250, nextMidnight.getTime() - now.getTime());
      timerId = window.setTimeout(() => {
        setRealNow(new Date());
        scheduleMidnightRefresh();
      }, msUntilMidnight);
    };

    scheduleMidnightRefresh();
    return () => window.clearTimeout(timerId);
  }, []);

  return useMemo(() => {
    const { date: overrideBase, raw: overrideRaw } = parseDateOverride();

    // Combine overridden calendar day with live clock time-of-day so the countdown still ticks
    const effectiveNow = overrideBase
      ? new Date(
          overrideBase.getFullYear(),
          overrideBase.getMonth(),
          overrideBase.getDate(),
          realNow.getHours(),
          realNow.getMinutes(),
          realNow.getSeconds(),
          realNow.getMilliseconds()
        )
      : realNow;

    const year = effectiveNow.getFullYear();
    const month = effectiveNow.getMonth();
    const day = effectiveNow.getDate();

    let phase: SeasonPhase;
    if (month < 11) {
      phase = 'before-december';
    } else if (day < 25) {
      phase = 'advent';
    } else if (day === 25) {
      phase = 'christmas-day';
    } else {
      phase = 'after-christmas';
    }

    const christmasStart = new Date(year, 11, 25, 0, 0, 0, 0);
    const nextChristmasTarget =
      month === 11 && day > 25 ? new Date(year + 1, 11, 25, 0, 0, 0, 0) : christmasStart;

    const dec1Target = new Date(year, 11, 1, 0, 0, 0, 0);

    const countdownToChristmas =
      phase === 'christmas-day'
        ? { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 }
        : computeCountdown(effectiveNow, nextChristmasTarget);

    const countdownToDec1 = computeCountdown(effectiveNow, dec1Target);

    const getDoorStatus = (doorDay: number): DoorStatus => {
      if (phase === 'before-december') return 'locked';
      if (phase === 'after-christmas') return 'opened';
      if (doorDay < day) return 'opened';
      if (doorDay === day) return 'today';
      return 'locked';
    };

    return {
      effectiveNow,
      isOverride: Boolean(overrideBase),
      overrideRaw,
      year,
      month,
      day,
      phase,
      countdownToChristmas,
      countdownToDec1,
      getDoorStatus,
    };
  }, [realNow]);
}
