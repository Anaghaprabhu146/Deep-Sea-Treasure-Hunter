/**
 * Shared types and constants for webcam and MediaPipe Pose Landmarker tracking.
 * Independent of neck angle calculations and game rendering.
 */

export const POSE_LANDMARK_INDEX = {
  NOSE: 0,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
} as const;

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

export interface TrackedPoseLandmarks {
  nose: LandmarkPoint | null;
  leftEar: LandmarkPoint | null;
  rightEar: LandmarkPoint | null;
  leftShoulder: LandmarkPoint | null;
  rightShoulder: LandmarkPoint | null;
}

export type TrackingStatus =
  | 'idle'
  | 'requesting-permission'
  | 'camera-ready'
  | 'detecting'
  | 'unavailable';

export const TRACKING_STATUS_MESSAGE: Record<TrackingStatus, string> = {
  idle: 'Camera not started.',
  'requesting-permission': 'Waiting for permission.',
  'camera-ready': 'Camera ready.',
  detecting: 'Detecting face landmarks.',
  unavailable: 'Tracking unavailable.',
};

export type TrackingErrorCode =
  | 'unsupported'
  | 'permission-denied'
  | 'device-not-found'
  | 'camera-in-use'
  | 'mediapipe-init-failed'
  | 'unknown';

export interface TrackingError {
  code: TrackingErrorCode;
  message: string;
}

export interface TrackingSnapshot {
  status: TrackingStatus;
  statusMessage: string;
  landmarks: TrackedPoseLandmarks;
  hasActiveStream: boolean;
  lastUpdatedAt: number | null;
  error: TrackingError | null;
}

export const EMPTY_TRACKED_LANDMARKS: TrackedPoseLandmarks = {
  nose: null,
  leftEar: null,
  rightEar: null,
  leftShoulder: null,
  rightShoulder: null,
};
