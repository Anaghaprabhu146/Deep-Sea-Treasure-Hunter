import type { GameModeId, SessionRecord } from '../types/game';

export const SESSION_HISTORY_STORAGE_KEY =
  'deep-sea-treasure-hunter.session-history.v1';

const MAX_STORED_SESSIONS = 100;

function isValidModeId(value: unknown): value is GameModeId {
  return value === 'ocean-explorer' || value === 'coral-explorer';
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !value) {
    return false;
  }
  return !Number.isNaN(Date.parse(value));
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function parseSessionRecord(raw: unknown): SessionRecord | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  if (
    typeof candidate.id !== 'string' ||
    !candidate.id.trim() ||
    !isValidModeId(candidate.modeId) ||
    typeof candidate.modeTitle !== 'string' ||
    typeof candidate.movementLabel !== 'string' ||
    !isValidIsoDate(candidate.startedAt) ||
    !isValidIsoDate(candidate.endedAt) ||
    !isNonNegativeNumber(candidate.totalDurationSeconds) ||
    !isNonNegativeNumber(candidate.activeDurationSeconds) ||
    !isNonNegativeNumber(candidate.restDurationSeconds) ||
    !isNonNegativeNumber(candidate.discoveredCount) ||
    !isNonNegativeNumber(candidate.totalAvailable) ||
    (candidate.status !== 'completed' && candidate.status !== 'exited-early')
  ) {
    return null;
  }

  return {
    id: candidate.id,
    modeId: candidate.modeId,
    modeTitle: candidate.modeTitle,
    movementLabel: candidate.movementLabel,
    startedAt: candidate.startedAt,
    endedAt: candidate.endedAt,
    totalDurationSeconds: candidate.totalDurationSeconds,
    activeDurationSeconds: candidate.activeDurationSeconds,
    restDurationSeconds: candidate.restDurationSeconds,
    discoveredCount: candidate.discoveredCount,
    totalAvailable: candidate.totalAvailable,
    status: candidate.status,
  };
}

/**
 * Loads validated session records from localStorage in chronological order (oldest -> newest).
 * Safely returns an empty array if storage is missing, corrupted, or unavailable.
 */
export function loadSessionHistory(): SessionRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }

  try {
    const rawJson = window.localStorage.getItem(SESSION_HISTORY_STORAGE_KEY);
    if (!rawJson) {
      return [];
    }

    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) {
      return [];
    }

    const seenIds = new Set<string>();
    const validRecords: SessionRecord[] = [];

    for (const entry of parsed) {
      const record = parseSessionRecord(entry);
      if (record && !seenIds.has(record.id)) {
        seenIds.add(record.id);
        validRecords.push(record);
      }
    }

    validRecords.sort(
      (a, b) =>
        new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime(),
    );

    return validRecords;
  } catch {
    return [];
  }
}

/**
 * Persists a completed or early-exited session record cleanly without duplicates.
 */
export function saveSessionRecord(record: SessionRecord): SessionRecord[] {
  const existing = loadSessionHistory();

  if (existing.some((item) => item.id === record.id)) {
    return existing;
  }

  const next = [...existing, record].sort(
    (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime(),
  );

  const bounded =
    next.length > MAX_STORED_SESSIONS
      ? next.slice(next.length - MAX_STORED_SESSIONS)
      : next;

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(
        SESSION_HISTORY_STORAGE_KEY,
        JSON.stringify(bounded),
      );
    } catch {
      // Ignore storage quota / privacy mode write errors gracefully.
    }
  }

  return bounded;
}

/**
 * Formats non-negative whole seconds into clear patient-friendly durations (e.g. "42s", "1m 15s").
 */
export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

/**
 * Formats an ISO timestamp into a friendly local date and time string.
 */
export function formatSessionDateTime(isoString: string): string {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) {
    return 'Unknown date';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp));
}
