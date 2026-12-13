import { useCallback, useRef } from 'react';
import type {
  GameModeId,
  SessionCompletionStatus,
  SessionRecord,
} from '../types/game';
import { saveSessionRecord } from './sessionHistory';

interface UseGameSessionTrackerOptions {
  modeId: GameModeId;
  modeTitle: string;
  movementLabel: string;
  totalAvailable: number;
}

function createSessionId(modeId: GameModeId): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `${modeId}-${crypto.randomUUID()}`;
  }
  return `${modeId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Tracks active gameplay time and paused/rest time starting only once gameplay
 * begins (never during preparation or initial calibration), and prevents
 * duplicate session saves.
 */
export function useGameSessionTracker({
  modeId,
  modeTitle,
  movementLabel,
  totalAvailable,
}: UseGameSessionTrackerOptions) {
  const sessionIdRef = useRef<string | null>(null);
  const startedAtIsoRef = useRef<string | null>(null);
  const lastSegmentMarkMsRef = useRef<number>(0);
  const activeMsRef = useRef<number>(0);
  const restMsRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);
  const isActiveSessionRef = useRef<boolean>(false);
  const hasSavedRef = useRef<boolean>(false);

  const flushCurrentSegment = useCallback((nowMs: number) => {
    if (!isActiveSessionRef.current || lastSegmentMarkMsRef.current <= 0) {
      return;
    }
    const deltaMs = Math.max(0, nowMs - lastSegmentMarkMsRef.current);
    if (isPausedRef.current) {
      restMsRef.current += deltaMs;
    } else {
      activeMsRef.current += deltaMs;
    }
    lastSegmentMarkMsRef.current = nowMs;
  }, []);

  const beginSession = useCallback(() => {
    sessionIdRef.current = createSessionId(modeId);
    startedAtIsoRef.current = new Date().toISOString();
    lastSegmentMarkMsRef.current = performance.now();
    activeMsRef.current = 0;
    restMsRef.current = 0;
    isPausedRef.current = false;
    isActiveSessionRef.current = true;
    hasSavedRef.current = false;
  }, [modeId]);

  const setPausedState = useCallback(
    (paused: boolean) => {
      if (!isActiveSessionRef.current || isPausedRef.current === paused) {
        return;
      }
      flushCurrentSegment(performance.now());
      isPausedRef.current = paused;
    },
    [flushCurrentSegment],
  );

  const finishSession = useCallback(
    (
      status: SessionCompletionStatus,
      discoveredCount: number,
    ): SessionRecord | null => {
      if (!isActiveSessionRef.current || hasSavedRef.current) {
        return null;
      }

      const nowMs = performance.now();
      flushCurrentSegment(nowMs);

      const activeDurationSeconds = Math.max(
        0,
        Math.round(activeMsRef.current / 1000),
      );
      const restDurationSeconds = Math.max(
        0,
        Math.round(restMsRef.current / 1000),
      );
      const totalDurationSeconds =
        activeDurationSeconds + restDurationSeconds;

      const record: SessionRecord = {
        id: sessionIdRef.current ?? createSessionId(modeId),
        modeId,
        modeTitle,
        movementLabel,
        startedAt: startedAtIsoRef.current ?? new Date().toISOString(),
        endedAt: new Date().toISOString(),
        totalDurationSeconds,
        activeDurationSeconds,
        restDurationSeconds,
        discoveredCount: Math.max(0, Math.min(totalAvailable, discoveredCount)),
        totalAvailable,
        status,
      };

      hasSavedRef.current = true;
      isActiveSessionRef.current = false;
      saveSessionRecord(record);
      return record;
    },
    [flushCurrentSegment, modeId, modeTitle, movementLabel, totalAvailable],
  );

  const hasActiveSession = useCallback(() => {
    return isActiveSessionRef.current && !hasSavedRef.current;
  }, []);

  const resetTracker = useCallback(() => {
    sessionIdRef.current = null;
    startedAtIsoRef.current = null;
    lastSegmentMarkMsRef.current = 0;
    activeMsRef.current = 0;
    restMsRef.current = 0;
    isPausedRef.current = false;
    isActiveSessionRef.current = false;
    hasSavedRef.current = false;
  }, []);

  return {
    beginSession,
    setPausedState,
    finishSession,
    hasActiveSession,
    resetTracker,
  };
}
