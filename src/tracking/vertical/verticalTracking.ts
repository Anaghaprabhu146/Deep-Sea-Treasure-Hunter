import type { LandmarkPoint, TrackedPoseLandmarks } from '../webcam';

export type VerticalDirection = 'up' | 'neutral' | 'down';

export type VerticalLandmarkState =
  | 'waiting-for-camera'
  | 'landmarks-lost'
  | 'needs-calibration'
  | 'calibrating'
  | 'active';

/**
 * Configurable parameters for vertical neck tracking.
 * Defaults use gentle, comfortable thresholds and can be adjusted later
 * for therapist-approved movement limits.
 */
export interface VerticalTrackingConfig {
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

export const DEFAULT_VERTICAL_TRACKING_CONFIG: VerticalTrackingConfig = {
  minLandmarkVisibility: 0.25,
  minEarSpan: 0.02,
  medianWindowSize: 3,
  jitterEpsilon: 0.003,
  minSmoothingAlpha: 0.14,
  maxSmoothingAlpha: 0.38,
  velocityScale: 0.05,
  maxRatioStepPerFrame: 0.07,
  neutralRestBand: 0.025,
  enterDirectionThreshold: 0.085,
  exitDirectionThreshold: 0.05,
  directionConfirmFrames: 2,
  maxComfortSpan: 0.3,
  calibrationSampleCount: 12,
  lostGraceFrames: 6,
  calibrationMaxMissedFrames: 18,
};

export interface PitchRatioResult {
  valid: boolean;
  pitchRatio: number | null;
  earMidY: number | null;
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
 * Calculates the ear midpoint (average of landmarks 7 and 8) and the vertical
 * movement proxy from nose (0) relative to the ear midpoint, normalized by inter-ear
 * distance for camera-distance consistency.
 * Positive values indicate upward head pitch; negative values indicate downward pitch.
 */
export function computeVerticalPitchRatio(
  landmarks: TrackedPoseLandmarks,
  config: VerticalTrackingConfig = DEFAULT_VERTICAL_TRACKING_CONFIG,
): PitchRatioResult {
  const { nose, leftEar, rightEar } = landmarks;

  if (!nose || !leftEar || !rightEar) {
    return {
      valid: false,
      pitchRatio: null,
      earMidY: null,
      reason: 'missing-landmarks',
    };
  }

  if (
    !isLandmarkUsable(nose, config.minLandmarkVisibility) ||
    !isLandmarkUsable(leftEar, config.minLandmarkVisibility) ||
    !isLandmarkUsable(rightEar, config.minLandmarkVisibility)
  ) {
    return {
      valid: false,
      pitchRatio: null,
      earMidY: null,
      reason: 'low-visibility',
    };
  }

  const earDistance = Math.hypot(
    rightEar.x - leftEar.x,
    rightEar.y - leftEar.y,
  );
  if (earDistance < config.minEarSpan) {
    return {
      valid: false,
      pitchRatio: null,
      earMidY: null,
      reason: 'unstable-ear-span',
    };
  }

  const earMidY = (leftEar.y + rightEar.y) / 2;
  const pitchRatio = (earMidY - nose.y) / earDistance;

  if (!Number.isFinite(pitchRatio) || pitchRatio < -1.5 || pitchRatio > 1.5) {
    return {
      valid: false,
      pitchRatio: null,
      earMidY: null,
      reason: 'out-of-range',
    };
  }

  return { valid: true, pitchRatio, earMidY };
}

/**
 * Returns the median of a short sliding window to reject single-frame landmark spikes.
 */
export function filterMedianPitchRatio(samples: readonly number[]): number {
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
 * and per-frame step cap: steady at rest, responsive during gentle up/down movements.
 */
export function smoothPitchRatio(
  previous: number | null,
  next: number,
  config: VerticalTrackingConfig = DEFAULT_VERTICAL_TRACKING_CONFIG,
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
export function computeTrimmedNeutralPitchMean(
  samples: readonly number[],
): number {
  if (samples.length === 0) {
    return 0;
  }

  const sorted = [...samples].sort((a, b) => a - b);
  const trimCount = sorted.length >= 8 ? Math.floor(sorted.length * 0.15) : 0;
  const trimmed = sorted.slice(trimCount, sorted.length - trimCount);
  const sum = trimmed.reduce((acc, value) => acc + value, 0);
  return sum / trimmed.length;
}

/**
 * Evaluates vertical movement and direction with hysteresis relative to calibrated neutral.
 * Requires returning through Neutral before switching between Up and Down.
 */
export function evaluateVerticalMovement(
  smoothedPitchRatio: number,
  neutralPitchRatio: number,
  previousDirection: VerticalDirection = 'neutral',
  config: VerticalTrackingConfig = DEFAULT_VERTICAL_TRACKING_CONFIG,
): {
  relativeOffset: number;
  normalizedValue: number;
  direction: VerticalDirection;
} {
  const relativeOffset = smoothedPitchRatio - neutralPitchRatio;
  const absOffset = Math.abs(relativeOffset);

  let normalizedValue = 0;
  if (absOffset > config.neutralRestBand) {
    const activeSpan = Math.max(
      0.05,
      config.maxComfortSpan - config.neutralRestBand,
    );
    const effectiveMagnitude = absOffset - config.neutralRestBand;
    normalizedValue = clamp(
      (Math.sign(relativeOffset) * effectiveMagnitude) / activeSpan,
      -1,
      1,
    );
  }

  let direction: VerticalDirection = previousDirection;

  if (previousDirection === 'neutral') {
    if (relativeOffset > config.enterDirectionThreshold) {
      direction = 'up';
    } else if (relativeOffset < -config.enterDirectionThreshold) {
      direction = 'down';
    }
  } else if (previousDirection === 'up') {
    if (relativeOffset <= config.exitDirectionThreshold) {
      direction = 'neutral';
    }
  } else {
    if (relativeOffset >= -config.exitDirectionThreshold) {
      direction = 'neutral';
    }
  }

  return {
    relativeOffset,
    normalizedValue,
    direction,
  };
}
