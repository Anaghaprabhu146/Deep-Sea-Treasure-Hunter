export {
  computeTrimmedNeutralPitchMean,
  computeVerticalPitchRatio,
  DEFAULT_VERTICAL_TRACKING_CONFIG,
  evaluateVerticalMovement,
  filterMedianPitchRatio,
  smoothPitchRatio,
} from './verticalTracking';
export type {
  PitchRatioResult,
  VerticalDirection,
  VerticalLandmarkState,
  VerticalTrackingConfig,
} from './verticalTracking';
export { useVerticalNeckTracking } from './useVerticalNeckTracking';
export type { VerticalNeckTrackingState } from './useVerticalNeckTracking';
