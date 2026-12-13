import type { TrackingError } from './types';

const DEFAULT_VIDEO_CONSTRAINTS: MediaStreamConstraints = {
  video: {
    facingMode: 'user',
    width: { ideal: 640 },
    height: { ideal: 480 },
  },
  audio: false,
};

/**
 * Maps browser camera errors to patient-friendly tracking error details.
 */
export function mapCameraError(error: unknown): TrackingError {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return {
          code: 'permission-denied',
          message:
            'Camera access was denied. Please allow camera permission in your browser settings and try again.',
        };
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return {
          code: 'device-not-found',
          message:
            'No camera was detected. Please connect a webcam and try again.',
        };
      case 'NotReadableError':
      case 'TrackStartError':
        return {
          code: 'camera-in-use',
          message:
            'Your camera appears to be in use by another app. Close other video apps and try again.',
        };
      default:
        return {
          code: 'unknown',
          message: error.message || 'Unable to start the webcam.',
        };
    }
  }

  if (error instanceof Error) {
    return {
      code: 'unknown',
      message: error.message,
    };
  }

  return {
    code: 'unknown',
    message: 'Unable to start the webcam.',
  };
}

/**
 * Requests user-facing webcam stream via navigator.mediaDevices.getUserMedia.
 */
export async function requestCameraStream(): Promise<MediaStream> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    const unsupportedError = new Error(
      'Camera access is not supported in this browser.',
    );
    unsupportedError.name = 'UnsupportedCameraError';
    throw unsupportedError;
  }

  return navigator.mediaDevices.getUserMedia(DEFAULT_VIDEO_CONSTRAINTS);
}

/**
 * Attaches a MediaStream to a video element and waits until frames are playable.
 */
export async function attachStreamToVideo(
  videoElement: HTMLVideoElement,
  stream: MediaStream,
): Promise<void> {
  videoElement.srcObject = stream;
  videoElement.muted = true;
  videoElement.playsInline = true;

  if (videoElement.readyState < HTMLMediaElement.HAVE_METADATA) {
    await new Promise<void>((resolve, reject) => {
      const handleLoaded = () => {
        cleanup();
        resolve();
      };
      const handleError = () => {
        cleanup();
        reject(new Error('Failed to load webcam video metadata.'));
      };
      const cleanup = () => {
        videoElement.removeEventListener('loadedmetadata', handleLoaded);
        videoElement.removeEventListener('error', handleError);
      };

      videoElement.addEventListener('loadedmetadata', handleLoaded);
      videoElement.addEventListener('error', handleError);
    });
  }

  await videoElement.play();
}

/**
 * Stops all media tracks and detaches the stream from the video element.
 */
export function stopCameraStream(
  stream: MediaStream | null,
  videoElement?: HTMLVideoElement | null,
): void {
  if (stream) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }

  if (videoElement) {
    videoElement.pause();
    if (videoElement.srcObject) {
      videoElement.srcObject = null;
    }
  }
}
