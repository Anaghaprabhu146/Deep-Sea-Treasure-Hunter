import { useCallback, useEffect, useRef, useState } from 'react';
import { webcamTrackingManager, type TrackingSnapshot } from '../webcam';
import {
  computeHorizontalYawRatio,
  computeTrimmedNeutralMean,
  DEFAULT_HORIZONTAL_TRACKING_CONFIG,
  evaluateHorizontalMovement,
  filterMedianYawRatio,
  smoothYawRatio,
  type HorizontalDirection,
  type HorizontalLandmarkState,
  type HorizontalTrackingConfig,
} from './horizontalTracking';

export interface HorizontalNeckTrackingState {
  landmarkState: HorizontalLandmarkState;
  hasValidLandmarks: boolean;
  isCalibrated: boolean;
  isCalibrating: boolean;
  calibrationProgress: number;
  calibrationMessage: string | null;
  neutralYawRatio: number | null;
  currentYawRatio: number | null;
  relativeOffset: number;
  normalizedMovement: number;
  direction: HorizontalDirection;
  returnedToNeutral: boolean;
}

const INITIAL_STATE: HorizontalNeckTrackingState = {
  landmarkState: 'waiting-for-camera',
  hasValidLandmarks: false,
  isCalibrated: false,
  isCalibrating: false,
  calibrationProgress: 0,
  calibrationMessage: null,
  neutralYawRatio: null,
  currentYawRatio: null,
  relativeOffset: 0,
  normalizedMovement: 0,
  direction: 'neutral',
  returnedToNeutral: true,
};

/**
 * React hook subscribing directly to the shared webcam manager and computing
 * spike-filtered, hysteresis-stabilized horizontal neck rotation outside React effects.
 */
export function useHorizontalNeckTracking(
  config: HorizontalTrackingConfig = DEFAULT_HORIZONTAL_TRACKING_CONFIG,
) {
  const [state, setState] = useState<HorizontalNeckTrackingState>(INITIAL_STATE);

  const wasCameraRunningRef = useRef(false);
  const rawWindowRef = useRef<number[]>([]);
  const smoothedRatioRef = useRef<number | null>(null);
  const neutralRatioRef = useRef<number | null>(null);
  const isCalibratingRef = useRef(false);
  const calibrationSamplesRef = useRef<number[]>([]);

  const confirmedDirectionRef = useRef<HorizontalDirection>('neutral');
  const pendingDirectionRef = useRef<HorizontalDirection>('neutral');
  const pendingCountRef = useRef(0);
  const wasNonNeutralRef = useRef(false);
  const missedFramesRef = useRef(0);

  const resetDirectionStabilizer = useCallback(() => {
    confirmedDirectionRef.current = 'neutral';
    pendingDirectionRef.current = 'neutral';
    pendingCountRef.current = 0;
    wasNonNeutralRef.current = false;
    missedFramesRef.current = 0;
  }, []);

  const startNeutralCalibration = useCallback(() => {
    calibrationSamplesRef.current = [];
    missedFramesRef.current = 0;
    isCalibratingRef.current = true;
    setState((prev) => ({
      ...prev,
      isCalibrating: true,
      calibrationProgress: 0,
      calibrationMessage:
        'Look straight ahead comfortably and hold steady until complete...',
    }));
  }, []);

  const resetCalibration = useCallback(() => {
    neutralRatioRef.current = null;
    isCalibratingRef.current = false;
    calibrationSamplesRef.current = [];
    resetDirectionStabilizer();
    setState((prev) => ({
      ...prev,
      isCalibrated: false,
      isCalibrating: false,
      calibrationProgress: 0,
      calibrationMessage: null,
      neutralYawRatio: null,
      relativeOffset: 0,
      normalizedMovement: 0,
      direction: 'neutral',
      returnedToNeutral: true,
    }));
  }, [resetDirectionStabilizer]);

  useEffect(() => {
    const processSnapshot = (snapshot: TrackingSnapshot) => {
      const { landmarks, status: cameraStatus } = snapshot;
      const isCameraRunning =
        cameraStatus === 'camera-ready' || cameraStatus === 'detecting';

      if (!isCameraRunning) {
        if (!wasCameraRunningRef.current) {
          return;
        }
        wasCameraRunningRef.current = false;
        rawWindowRef.current = [];
        smoothedRatioRef.current = null;
        isCalibratingRef.current = false;
        calibrationSamplesRef.current = [];
        resetDirectionStabilizer();

        setState((prev) => ({
          ...prev,
          landmarkState: 'waiting-for-camera',
          hasValidLandmarks: false,
          isCalibrating: false,
          calibrationProgress: 0,
          calibrationMessage: null,
          currentYawRatio: null,
          relativeOffset: 0,
          normalizedMovement: 0,
          direction: 'neutral',
        }));
        return;
      }

      wasCameraRunningRef.current = true;

      const ratioResult = computeHorizontalYawRatio(landmarks, config);
      if (!ratioResult.valid || ratioResult.yawRatio === null) {
        missedFramesRef.current += 1;
        rawWindowRef.current = [];
        pendingCountRef.current = 0;
        pendingDirectionRef.current = confirmedDirectionRef.current;

        if (isCalibratingRef.current) {
          if (missedFramesRef.current > config.calibrationMaxMissedFrames) {
            isCalibratingRef.current = false;
            calibrationSamplesRef.current = [];
            setState((prev) => ({
              ...prev,
              landmarkState: 'landmarks-lost',
              hasValidLandmarks: false,
              isCalibrating: false,
              calibrationProgress: 0,
              calibrationMessage:
                'Face landmarks lost during calibration. Look comfortably toward the camera and try again.',
            }));
          }
          return;
        }

        if (
          smoothedRatioRef.current === null ||
          missedFramesRef.current > config.lostGraceFrames
        ) {
          setState((prev) =>
            prev.landmarkState === 'landmarks-lost' && !prev.hasValidLandmarks
              ? prev
              : {
                  ...prev,
                  landmarkState: 'landmarks-lost',
                  hasValidLandmarks: false,
                },
          );
        }
        return;
      }

      missedFramesRef.current = 0;

      const window = rawWindowRef.current;
      window.push(ratioResult.yawRatio);
      if (window.length > config.medianWindowSize) {
        window.shift();
      }

      const medianRatio = filterMedianYawRatio(window);
      const smoothedRatio = smoothYawRatio(
        smoothedRatioRef.current,
        medianRatio,
        config,
      );
      smoothedRatioRef.current = smoothedRatio;

      if (isCalibratingRef.current) {
        calibrationSamplesRef.current.push(medianRatio);
        const collected = calibrationSamplesRef.current.length;
        const target = config.calibrationSampleCount;

        if (collected >= target) {
          const calibratedNeutral = computeTrimmedNeutralMean(
            calibrationSamplesRef.current,
          );
          neutralRatioRef.current = calibratedNeutral;
          smoothedRatioRef.current = calibratedNeutral;
          isCalibratingRef.current = false;
          calibrationSamplesRef.current = [];
          resetDirectionStabilizer();

          setState({
            landmarkState: 'active',
            hasValidLandmarks: true,
            isCalibrated: true,
            isCalibrating: false,
            calibrationProgress: 1,
            calibrationMessage: 'Neutral position calibrated.',
            neutralYawRatio: calibratedNeutral,
            currentYawRatio: calibratedNeutral,
            relativeOffset: 0,
            normalizedMovement: 0,
            direction: 'neutral',
            returnedToNeutral: true,
          });
        } else {
          setState((prev) => ({
            ...prev,
            landmarkState: 'calibrating',
            hasValidLandmarks: true,
            isCalibrating: true,
            calibrationProgress: collected / target,
            calibrationMessage:
              'Look straight ahead comfortably and hold steady until complete...',
            currentYawRatio: smoothedRatio,
          }));
        }
        return;
      }

      const neutral = neutralRatioRef.current;
      if (neutral === null) {
        setState((prev) => ({
          ...prev,
          landmarkState: 'needs-calibration',
          hasValidLandmarks: true,
          currentYawRatio: smoothedRatio,
          relativeOffset: 0,
          normalizedMovement: 0,
          direction: 'neutral',
        }));
        return;
      }

      const candidate = evaluateHorizontalMovement(
        smoothedRatio,
        neutral,
        confirmedDirectionRef.current,
        config,
      );

      if (candidate.direction !== confirmedDirectionRef.current) {
        if (pendingDirectionRef.current === candidate.direction) {
          pendingCountRef.current += 1;
        } else {
          pendingDirectionRef.current = candidate.direction;
          pendingCountRef.current = 1;
        }

        if (pendingCountRef.current >= config.directionConfirmFrames) {
          confirmedDirectionRef.current = candidate.direction;
          pendingCountRef.current = 0;
        }
      } else {
        pendingDirectionRef.current = confirmedDirectionRef.current;
        pendingCountRef.current = 0;
      }

      const stableDirection = confirmedDirectionRef.current;
      if (stableDirection !== 'neutral') {
        wasNonNeutralRef.current = true;
      }
      const returnedToNeutral =
        stableDirection === 'neutral' && wasNonNeutralRef.current
          ? true
          : stableDirection === 'neutral';
      if (stableDirection === 'neutral') {
        wasNonNeutralRef.current = false;
      }

      setState((prev) => ({
        ...prev,
        landmarkState: 'active',
        hasValidLandmarks: true,
        isCalibrated: true,
        isCalibrating: false,
        neutralYawRatio: neutral,
        currentYawRatio: smoothedRatio,
        relativeOffset: candidate.relativeOffset,
        normalizedMovement: candidate.normalizedValue,
        direction: stableDirection,
        returnedToNeutral,
      }));
    };

    return webcamTrackingManager.subscribe(processSnapshot);
  }, [config, resetDirectionStabilizer]);

  return {
    tracking: state,
    startNeutralCalibration,
    resetCalibration,
  };
}
