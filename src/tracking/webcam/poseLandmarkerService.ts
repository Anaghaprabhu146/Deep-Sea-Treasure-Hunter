import {
  FilesetResolver,
  PoseLandmarker,
  type NormalizedLandmark,
  type PoseLandmarkerResult,
} from '@mediapipe/tasks-vision';
import {
  EMPTY_TRACKED_LANDMARKS,
  POSE_LANDMARK_INDEX,
  type LandmarkPoint,
  type TrackedPoseLandmarks,
} from './types';

const DEFAULT_WASM_BASE_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm';

const DEFAULT_POSE_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

const MIN_LANDMARK_VISIBILITY = 0.2;

export interface PoseLandmarkerConfig {
  wasmBasePath?: string;
  modelAssetPath?: string;
}

/**
 * Initializes MediaPipe PoseLandmarker in VIDEO mode, falling back from GPU to CPU if needed.
 */
export async function createPoseLandmarker(
  config: PoseLandmarkerConfig = {},
): Promise<PoseLandmarker> {
  const wasmFileset = await FilesetResolver.forVisionTasks(
    config.wasmBasePath ?? DEFAULT_WASM_BASE_PATH,
  );

  const modelAssetPath = config.modelAssetPath ?? DEFAULT_POSE_MODEL_PATH;

  try {
    return await PoseLandmarker.createFromOptions(wasmFileset, {
      baseOptions: {
        modelAssetPath,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  } catch {
    return PoseLandmarker.createFromOptions(wasmFileset, {
      baseOptions: {
        modelAssetPath,
        delegate: 'CPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  }
}

function toLandmarkPoint(
  landmark: NormalizedLandmark | undefined,
): LandmarkPoint | null {
  if (!landmark) {
    return null;
  }

  const visibility = landmark.visibility ?? 1;
  if (visibility < MIN_LANDMARK_VISIBILITY) {
    return null;
  }

  return {
    x: landmark.x,
    y: landmark.y,
    z: landmark.z,
    visibility,
  };
}

/**
 * Extracts only the required rehabilitation landmarks (nose, ears, shoulders) from a result.
 */
export function extractTrackedLandmarks(
  result: PoseLandmarkerResult,
): TrackedPoseLandmarks {
  const pose = result.landmarks[0];
  if (!pose) {
    return EMPTY_TRACKED_LANDMARKS;
  }

  return {
    nose: toLandmarkPoint(pose[POSE_LANDMARK_INDEX.NOSE]),
    leftEar: toLandmarkPoint(pose[POSE_LANDMARK_INDEX.LEFT_EAR]),
    rightEar: toLandmarkPoint(pose[POSE_LANDMARK_INDEX.RIGHT_EAR]),
    leftShoulder: toLandmarkPoint(pose[POSE_LANDMARK_INDEX.LEFT_SHOULDER]),
    rightShoulder: toLandmarkPoint(pose[POSE_LANDMARK_INDEX.RIGHT_SHOULDER]),
  };
}

/**
 * Checks whether head/face landmarks required for tracking are present.
 */
export function hasDetectedFaceLandmarks(
  landmarks: TrackedPoseLandmarks,
): boolean {
  return (
    landmarks.nose !== null ||
    landmarks.leftEar !== null ||
    landmarks.rightEar !== null
  );
}

/**
 * Safely releases MediaPipe PoseLandmarker resources.
 */
export function closePoseLandmarker(landmarker: PoseLandmarker | null): void {
  if (!landmarker) {
    return;
  }

  try {
    landmarker.close();
  } catch {
    // Ignore double-close errors during teardown.
  }
}
