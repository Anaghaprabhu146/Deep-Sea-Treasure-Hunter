import { useCallback, useEffect, useRef, useState } from 'react';
import { webcamTrackingManager } from './webcamTrackingManager';
import type { TrackingSnapshot } from './types';

interface UseSharedWebcamTrackingOptions {
  autoStart?: boolean;
}

/**
 * React hook for consuming the single shared webcam and PoseLandmarker session.
 * Automatically releases its consumer handle on unmount so resources clean up properly.
 */
export function useSharedWebcamTracking(
  options: UseSharedWebcamTrackingOptions = {},
) {
  const { autoStart = false } = options;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const consumerIdRef = useRef<symbol>(Symbol('webcam-consumer'));
  const [snapshot, setSnapshot] = useState<TrackingSnapshot>(() =>
    webcamTrackingManager.getSnapshot(),
  );

  useEffect(() => {
    return webcamTrackingManager.subscribe(setSnapshot);
  }, []);

  const startTracking = useCallback(async () => {
    const videoElement = videoRef.current;
    if (!videoElement) {
      return;
    }

    await webcamTrackingManager.acquire(consumerIdRef.current, videoElement);
  }, []);

  const stopTracking = useCallback(() => {
    webcamTrackingManager.release(consumerIdRef.current);
  }, []);

  useEffect(() => {
    const consumerId = consumerIdRef.current;
    if (autoStart) {
      void startTracking();
    }

    return () => {
      webcamTrackingManager.release(consumerId);
    };
  }, [autoStart, startTracking]);

  return {
    videoRef,
    snapshot,
    startTracking,
    stopTracking,
  };
}
