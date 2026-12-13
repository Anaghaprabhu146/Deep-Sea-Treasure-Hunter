/**
 * Core domain types for Deep Sea Treasure Hunter.
 * Kept independent of tracking and rendering implementations.
 */

export type GameModeId = 'coral-explorer' | 'ocean-explorer';

export type TrackingAxis = 'horizontal' | 'vertical';

export interface GameModeInfo {
  id: GameModeId;
  title: string;
  subtitle: string;
  axis: TrackingAxis;
  movementLabel: string;
  description: string;
  treasuresLabel: string;
  accentVariant: 'coral' | 'starlight';
}

export type SessionCompletionStatus = 'completed' | 'exited-early';

export interface SessionRecord {
  id: string;
  modeId: GameModeId;
  modeTitle: string;
  movementLabel: string;
  startedAt: string;
  endedAt: string;
  totalDurationSeconds: number;
  activeDurationSeconds: number;
  restDurationSeconds: number;
  discoveredCount: number;
  totalAvailable: number;
  status: SessionCompletionStatus;
}
