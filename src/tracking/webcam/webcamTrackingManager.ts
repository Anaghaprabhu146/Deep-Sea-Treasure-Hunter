import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  attachStreamToVideo,
  mapCameraError,
  requestCameraStream,
  stopCameraStream,
} from './cameraStream';
import {
  closePoseLandmarker,
  createPoseLandmarker,
  extractTrackedLandmarks,
  hasDetectedFaceLandmarks,
} from './poseLandmarkerService';
import {
  EMPTY_TRACKED_LANDMARKS,
  TRACKING_STATUS_MESSAGE,
  type TrackingError,
  type TrackingSnapshot,
  type TrackingStatus,
} from './types';

type SnapshotListener = (snapshot: TrackingSnapshot) => void;

function createInitialSnapshot(): TrackingSnapshot {
  return {
    status: 'idle',
    statusMessage: TRACKING_STATUS_MESSAGE.idle,
    landmarks: EMPTY_TRACKED_LANDMARKS,
    hasActiveStream: false,
    lastUpdatedAt: null,
    error: null,
  };
}

/**
 * Singleton manager coordinating one shared webcam stream and PoseLandmarker
 * instance across all screens and game modes.
 */
class WebcamTrackingManager {
  private snapshot: TrackingSnapshot = createInitialSnapshot();
  private listeners = new Set<SnapshotListener>();
  private consumers = new Set<symbol>();

  private stream: MediaStream | null = null;
  private landmarker: PoseLandmarker | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private animationFrameId: number | null = null;

  private startPromise: Promise<void> | null = null;
  private sessionToken = 0;
  private lastVideoTime = -1;
  private lastDetectionTimestamp = 0;

  getSnapshot = (): TrackingSnapshot => this.snapshot;

  subscribe = (listener: SnapshotListener): (() => void) => {
    this.listeners.add(listener);
    listener(this.snapshot);

    return () => {
      this.listeners.delete(listener);
    };
  };

  /**
   * Registers a consumer and starts shared tracking if not already running.
   */
  acquire = async (
    consumerId: symbol,
    videoElement: HTMLVideoElement,
  ): Promise<void> => {
    this.consumers.add(consumerId);
    this.videoElement = videoElement;

    if (this.stream && this.landmarker) {
      await attachStreamToVideo(videoElement, this.stream);
      this.ensureLoopRunning();
      return;
    }

    if (this.startPromise) {
      await this.startPromise;
      if (this.stream && this.videoElement === videoElement) {
        await attachStreamToVideo(videoElement, this.stream);
      }
      return;
    }

    const token = ++this.sessionToken;
    const initPromise = this.initializeSession(videoElement, token);
    this.startPromise = initPromise;

    try {
      await initPromise;
    } finally {
      if (this.startPromise === initPromise) {
        this.startPromise = null;
      }
    }
  };

  /**
   * Releases a consumer and tears down camera/MediaPipe resources when none remain.
   */
  release = (consumerId: symbol): void => {
    this.consumers.delete(consumerId);
    if (this.consumers.size === 0) {
      this.stopAll();
    }
  };

  /**
   * Immediately stops the active webcam stream and closes MediaPipe resources.
   */
  stopAll = (): void => {
    this.sessionToken += 1;
    this.consumers.clear();
    this.startPromise = null;

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    stopCameraStream(this.stream, this.videoElement);
    this.stream = null;
    this.videoElement = null;

    closePoseLandmarker(this.landmarker);
    this.landmarker = null;

    this.lastVideoTime = -1;
    this.lastDetectionTimestamp = 0;

    if (
      this.snapshot.status !== 'idle' ||
      this.snapshot.hasActiveStream ||
      this.snapshot.error !== null ||
      this.snapshot.lastUpdatedAt !== null
    ) {
      this.updateSnapshot({
        status: 'idle',
        landmarks: EMPTY_TRACKED_LANDMARKS,
        hasActiveStream: false,
        lastUpdatedAt: null,
        error: null,
      });
    }
  };

  private async initializeSession(
    videoElement: HTMLVideoElement,
    token: number,
  ): Promise<void> {
    this.updateSnapshot({
      status: 'requesting-permission',
      landmarks: EMPTY_TRACKED_LANDMARKS,
      hasActiveStream: false,
      error: null,
    });

    let acquiredStream: MediaStream;
    try {
      acquiredStream = await requestCameraStream();
    } catch (error) {
      if (token !== this.sessionToken) {
        return;
      }

      const trackingError: TrackingError =
        error instanceof Error && error.name === 'UnsupportedCameraError'
          ? { code: 'unsupported', message: error.message }
          : mapCameraError(error);

      this.handleFatalFailure(trackingError);
      return;
    }

    if (token !== this.sessionToken) {
      stopCameraStream(acquiredStream);
      return;
    }

    this.stream = acquiredStream;

    try {
      await attachStreamToVideo(videoElement, acquiredStream);
    } catch (error) {
      if (token !== this.sessionToken) {
        return;
      }
      this.handleFatalFailure(mapCameraError(error));
      return;
    }

    if (token !== this.sessionToken) {
      return;
    }

    this.updateSnapshot({
      status: 'camera-ready',
      hasActiveStream: true,
      error: null,
    });

    let createdLandmarker: PoseLandmarker;
    try {
      createdLandmarker = await createPoseLandmarker();
    } catch (error) {
      if (token !== this.sessionToken) {
        return;
      }
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to initialize MediaPipe Pose Landmarker.';
      this.handleFatalFailure({
        code: 'mediapipe-init-failed',
        message: `Pose tracking could not start: ${message}`,
      });
      return;
    }

    if (token !== this.sessionToken) {
      closePoseLandmarker(createdLandmarker);
      return;
    }

    this.landmarker = createdLandmarker;
    this.ensureLoopRunning();
  }

  private handleFatalFailure(error: TrackingError): void {
    this.consumers.clear();
    stopCameraStream(this.stream, this.videoElement);
    this.stream = null;

    closePoseLandmarker(this.landmarker);
    this.landmarker = null;

    this.updateSnapshot({
      status: 'unavailable',
      hasActiveStream: false,
      landmarks: EMPTY_TRACKED_LANDMARKS,
      error,
    });
  }

  private ensureLoopRunning(): void {
    if (this.animationFrameId !== null) {
      return;
    }

    const processFrame = () => {
      if (!this.landmarker || !this.videoElement || !this.stream) {
        this.animationFrameId = null;
        return;
      }

      const video = this.videoElement;
      if (
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        video.currentTime !== this.lastVideoTime
      ) {
        this.lastVideoTime = video.currentTime;
        const timestamp = Math.max(
          performance.now(),
          this.lastDetectionTimestamp + 1,
        );
        this.lastDetectionTimestamp = timestamp;

        try {
          const result = this.landmarker.detectForVideo(video, timestamp);
          const landmarks = extractTrackedLandmarks(result);
          const status: TrackingStatus = hasDetectedFaceLandmarks(landmarks)
            ? 'detecting'
            : 'camera-ready';

          this.updateSnapshot({
            status,
            landmarks,
            hasActiveStream: true,
            lastUpdatedAt: Date.now(),
            error: null,
          });
        } catch {
          this.handleFatalFailure({
            code: 'mediapipe-init-failed',
            message: 'Pose landmark detection stopped unexpectedly.',
          });
          this.animationFrameId = null;
          return;
        }
      }

      this.animationFrameId = requestAnimationFrame(processFrame);
    };

    this.animationFrameId = requestAnimationFrame(processFrame);
  }

  private updateSnapshot(
    patch: Partial<Omit<TrackingSnapshot, 'statusMessage'>>,
  ): void {
    const nextStatus = patch.status ?? this.snapshot.status;
    this.snapshot = {
      ...this.snapshot,
      ...patch,
      status: nextStatus,
      statusMessage: TRACKING_STATUS_MESSAGE[nextStatus],
    };

    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }
}

export const webcamTrackingManager = new WebcamTrackingManager();
