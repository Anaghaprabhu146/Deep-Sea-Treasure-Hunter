import type { LandmarkPoint, TrackedPoseLandmarks } from '../webcam';

export type HorizontalDirection = 'neutral' | 'left' | 'right';

export type HorizontalLandmarkState =
  | 'waiting-for-camera'
  | 'landmarks-lost'
  | 'needs-calibration'
  | 'calibrating'
  | 'active';

/**
 * Configurable parameters for horizontal tracking.
 * Defaults prioritize smooth, jitter-free tracking and gentle thresholds
 * that can be adjusted later for therapist-approved movement limits.
 */
export interface HorizontalTrackingConfig {
  minLandmarkVisibility: number;
  minEarSpan: number;
  medianWindowSize: number;
  jitterEpsilon: number;
  minSmoothingAlpha: number;
  maxSmoothingAlpha: number;
  velocityScale: number;
  maxRatioStepPerFrame: number;
  neutralRestBand: number;
  enterDirectionThreshold: number;
  exitDirectionThreshold: number;
  directionConfirmFrames: number;
  maxComfortSpan: number;
  calibrationSampleCount: number;
  lostGraceFrames: number;
  calibrationMaxMissedFrames: number;
}

export const DEFAULT_HORIZONTAL_TRACKING_CONFIG: HorizontalTrackingConfig = {
  minLandmarkVisibility: 0.25,
  minEarSpan: 0.02,
  medianWindowSize: 3,
  jitterEpsilon: 0.003,
  minSmoothingAlpha: 0.14,
  maxSmoothingAlpha: 0.38,
  velocityScale: 0.045,
  maxRatioStepPerFrame: 0.07,
  neutralRestBand: 0.02,
  enterDirectionThreshold: 0.065,
  exitDirectionThreshold: 0.038,
  directionConfirmFrames: 2,
  maxComfortSpan: 0.26,
  calibrationSampleCount: 12,
  lostGraceFrames: 6,
  calibrationMaxMissedFrames: 18,
};

export interface YawRatioResult {
  valid: boolean;
  yawRatio: number | null;
  reason?:
    | 'missing-landmarks'
    | 'low-visibility'
    | 'unstable-ear-span'
    | 'out-of-range';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isLandmarkUsable(
  point: LandmarkPoint | null,
  minVisibility: number,
): point is LandmarkPoint {
  return point !== null && point.visibility >= minVisibility;
}

/**
 * Calculates the horizontal head-position ratio from nose (0), left ear (7), and right ear (8).
 * Uses only horizontal x coordinates so vertical head motion does not affect the ratio.
 */
export function computeHorizontalYawRatio(
  landmarks: TrackedPoseLandmarks,
  config: HorizontalTrackingConfig = DEFAULT_HORIZONTAL_TRACKING_CONFIG,
): YawRatioResult {
  const { nose, leftEar, rightEar } = landmarks;

  if (!nose || !leftEar || !rightEar) {
    return { valid: false, yawRatio: null, reason: 'missing-landmarks' };
  }

  if (
    !isLandmarkUsable(nose, config.minLandmarkVisibility) ||
    !isLandmarkUsable(leftEar, config.minLandmarkVisibility) ||
    !isLandmarkUsable(rightEar, config.minLandmarkVisibility)
  ) {
    return { valid: false, yawRatio: null, reason: 'low-visibility' };
  }

  const earSpan = rightEar.x - leftEar.x;
  if (Math.abs(earSpan) < config.minEarSpan) {
    return { valid: false, yawRatio: null, reason: 'unstable-ear-span' };
  }

  const yawRatio = (nose.x - leftEar.x) / earSpan;
  if (!Number.isFinite(yawRatio) || yawRatio < -0.5 || yawRatio > 1.5) {
    return { valid: false, yawRatio: null, reason: 'out-of-range' };
  }

  return { valid: true, yawRatio };
}

/**
 * Returns the median of a short sliding window to reject single-frame landmark spikes.
 */
export function filterMedianYawRatio(samples: readonly number[]): number {
  if (samples.length === 0) {
    return 0;
  }
  if (samples.length === 1) {
    return samples[0];
  }

  const sorted = [...samples].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Applies velocity-adaptive exponential smoothing with a micro-jitter deadband
 * and per-frame step cap: steady when still, responsive during intentional turns.
 */
export function smoothYawRatio(
  previous: number | null,
  next: number,
  config: HorizontalTrackingConfig = DEFAULT_HORIZONTAL_TRACKING_CONFIG,
): number {
  if (previous === null) {
    return next;
  }

  const rawDelta = next - previous;
  const absDelta = Math.abs(rawDelta);

  if (absDelta < config.jitterEpsilon) {
    return previous;
  }

  const velocityFactor = clamp(
    (absDelta - config.jitterEpsilon) / config.velocityScale,
    0,
    1,
  );
  const adaptiveAlpha =
    config.minSmoothingAlpha +
    velocityFactor * (config.maxSmoothingAlpha - config.minSmoothingAlpha);

  const step = clamp(
    rawDelta * adaptiveAlpha,
    -config.maxRatioStepPerFrame,
    config.maxRatioStepPerFrame,
  );

  return previous + step;
}

/**
 * Computes a trimmed mean for neutral calibration so brief spikes do not skew the baseline.
 */
export function computeTrimmedNeutralMean(samples: readonly number[]): number {
  if (samples.length === 0) {
    return 0.5;
  }

  const sorted = [...samples].sort((a, b) => a - b);
  const trimCount = sorted.length >= 8 ? Math.floor(sorted.length * 0.15) : 0;
  const trimmed = sorted.slice(trimCount, sorted.length - trimCount);
  const sum = trimmed.reduce((acc, value) => acc + value, 0);
  return sum / trimmed.length;
}

/**
 * Evaluates horizontal movement and direction with hysteresis relative to calibrated neutral.
 * Separate enter and exit thresholds prevent rapid direction flickering near boundaries.
 */
export function evaluateHorizontalMovement(
  smoothedYawRatio: number,
  neutralYawRatio: number,
  previousDirection: HorizontalDirection = 'neutral',
  config: HorizontalTrackingConfig = DEFAULT_HORIZONTAL_TRACKING_CONFIG,
): {
  relativeOffset: number;
  normalizedValue: number;
  direction: HorizontalDirection;
} {
  const relativeOffset = smoothedYawRatio - neutralYawRatio;
  const absOffset = Math.abs(relativeOffset);

  let normalizedValue = 0;
  if (absOffset > config.neutralRestBand) {
    const activeSpan = Math.max(0.05, config.maxComfortSpan - config.neutralRestBand);
    const effectiveMagnitude = absOffset - config.neutralRestBand;
    normalizedValue = clamp(
      (Math.sign(relativeOffset) * effectiveMagnitude) / activeSpan,
      -1,
      1,
    );
  }

  let direction: HorizontalDirection = previousDirection;

  if (previousDirection === 'neutral') {
    if (relativeOffset < -config.enterDirectionThreshold) {
      direction = 'left';
    } else if (relativeOffset > config.enterDirectionThreshold) {
      direction = 'right';
    }
  } else if (previousDirection === 'left') {
    if (relativeOffset > config.enterDirectionThreshold) {
      direction = 'right';
    } else if (relativeOffset >= -config.exitDirectionThreshold) {
      direction = 'neutral';
    }
  } else {
    if (relativeOffset < -config.enterDirectionThreshold) {
      direction = 'left';
    } else if (relativeOffset <= config.exitDirectionThreshold) {
      direction = 'neutral';
    }
  }

  return {
    relativeOffset,
    normalizedValue,
    direction,
  };
}
