export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_REGEX = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
export const PIN_REGEX = /^\d{4}$/;

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function isValidRoomCode(code: string): boolean {
  return ROOM_CODE_REGEX.test(code.trim().toUpperCase());
}

export function validateRoomName(raw: string): string | null {
  const value = raw.trim();
  if (!value) return 'Enter a party name (e.g. North Pole Eve).';
  if (value.length > 80) return 'Party name must be 80 characters or fewer.';
  return null;
}

export function validateVenue(raw: string): string | null {
  if (raw.trim().length > 120) return 'Venue must be 120 characters or fewer.';
  return null;
}

export function validateGiftBudget(raw: string): string | null {
  if (raw.trim().length > 40) return 'Gift budget must be 40 characters or fewer.';
  return null;
}

export function validateDisplayName(raw: string): string | null {
  const value = raw.trim();
  if (!value) return 'Enter your display name (max 30 characters).';
  if (value.length > 30) return 'Display name must be 30 characters or fewer.';
  return null;
}

export function validatePin(raw: string): string | null {
  const value = raw.trim();
  if (!PIN_REGEX.test(value)) return 'Enter a 4-digit numeric PIN (e.g. 1225).';
  return null;
}

export interface CountdownParts {
  isPast: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  label: string;
}

export function getPartyCountdown(eventAtIso: string, nowMs: number = Date.now()): CountdownParts {
  const targetMs = new Date(eventAtIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { isPast: false, days: 0, hours: 0, minutes: 0, seconds: 0, label: 'Date TBD' };
  }

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    const elapsedHours = Math.abs(diffMs) / 3_600_000;
    return {
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      label: elapsedHours < 12 ? 'Party time right now!' : 'Party wrapped up',
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isPast: false,
    days,
    hours,
    minutes,
    seconds,
    label: days > 0 ? `${days}d ${hours}h ${minutes}m` : `${hours}h ${minutes}m ${seconds}s`,
  };
}

export function formatPartyDateTime(eventAtIso: string): string {
  const date = new Date(eventAtIso);
  if (Number.isNaN(date.getTime())) return 'Date TBD';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
