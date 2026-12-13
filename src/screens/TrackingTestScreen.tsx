import {
  POSE_LANDMARK_INDEX,
  useSharedWebcamTracking,
  type LandmarkPoint,
} from '../tracking/webcam';
import './TrackingTestScreen.css';

interface TrackingTestScreenProps {
  onBack: () => void;
}

interface LandmarkRow {
  label: string;
  index: number;
  point: LandmarkPoint | null;
}

function formatCoordinate(value: number): string {
  return value.toFixed(3);
}

/**
 * Temporary Phase 2 verification screen for live webcam preview,
 * MediaPipe Pose Landmarker status, and raw landmark coordinates.
 */
export function TrackingTestScreen({ onBack }: TrackingTestScreenProps) {
  const { videoRef, snapshot, startTracking, stopTracking } =
    useSharedWebcamTracking({ autoStart: false });

  const isStarting = snapshot.status === 'requesting-permission';
  const isRunning =
    snapshot.status === 'camera-ready' || snapshot.status === 'detecting';

  const landmarkRows: LandmarkRow[] = [
    {
      label: 'Nose',
      index: POSE_LANDMARK_INDEX.NOSE,
      point: snapshot.landmarks.nose,
    },
    {
      label: 'Left Ear',
      index: POSE_LANDMARK_INDEX.LEFT_EAR,
      point: snapshot.landmarks.leftEar,
    },
    {
      label: 'Right Ear',
      index: POSE_LANDMARK_INDEX.RIGHT_EAR,
      point: snapshot.landmarks.rightEar,
    },
    {
      label: 'Left Shoulder',
      index: POSE_LANDMARK_INDEX.LEFT_SHOULDER,
      point: snapshot.landmarks.leftShoulder,
    },
    {
      label: 'Right Shoulder',
      index: POSE_LANDMARK_INDEX.RIGHT_SHOULDER,
      point: snapshot.landmarks.rightShoulder,
    },
  ];

  const handleBack = () => {
    stopTracking();
    onBack();
  };

  return (
    <main className="tracking-test">
      <div className="tracking-test__container">
        <header className="tracking-test__header">
          <div>
            <p className="tracking-test__eyebrow">Phase 2 Verification</p>
            <h1 className="tracking-test__title">
              Deep Sea Treasure Hunter — Tracking Test
            </h1>
          </div>

          <button
            type="button"
            className="tracking-test__back-btn"
            onClick={handleBack}
          >
            Back to Welcome
          </button>
        </header>

        <section className="tracking-test__status-bar" aria-live="polite">
          <div className="tracking-test__status-pill-group">
            <span
              className={`tracking-test__status-dot tracking-test__status-dot--${snapshot.status}`}
              aria-hidden="true"
            />
            <span className="tracking-test__status-label">Status:</span>
            <strong className="tracking-test__status-text">
              {snapshot.statusMessage}
            </strong>
          </div>

          <div className="tracking-test__controls">
            <button
              type="button"
              className="tracking-test__btn tracking-test__btn--primary"
              onClick={() => void startTracking()}
              disabled={isStarting || isRunning}
            >
              {isStarting ? 'Starting...' : 'Start Camera'}
            </button>
            <button
              type="button"
              className="tracking-test__btn"
              onClick={stopTracking}
              disabled={!isRunning && !isStarting}
            >
              Stop Camera
            </button>
          </div>
        </section>

        {snapshot.error && (
          <div className="tracking-test__error" role="alert">
            {snapshot.error.message}
          </div>
        )}

        <div className="tracking-test__grid">
          <section
            className="tracking-test__preview-card"
            aria-label="Live webcam preview"
          >
            <h2 className="tracking-test__card-title">Live Camera Preview</h2>
            <div className="tracking-test__video-frame">
              <video
                ref={videoRef}
                className="tracking-test__video"
                playsInline
                muted
              />
              {!snapshot.hasActiveStream && (
                <div className="tracking-test__video-placeholder">
                  {snapshot.statusMessage}
                </div>
              )}
            </div>
          </section>

          <section
            className="tracking-test__landmarks-card"
            aria-label="Detected pose landmarks"
          >
            <h2 className="tracking-test__card-title">Detected Landmarks</h2>
            <p className="tracking-test__card-hint">
              Normalized MediaPipe coordinates (x, y, z) and visibility.
            </p>

            <ul className="tracking-test__landmark-list">
              {landmarkRows.map((row) => (
                <li key={row.index} className="tracking-test__landmark-item">
                  <div className="tracking-test__landmark-name">
                    <span>{row.label}</span>
                    <span className="tracking-test__landmark-index">
                      #{row.index}
                    </span>
                  </div>

                  {row.point ? (
                    <div className="tracking-test__coords">
                      <span>x: {formatCoordinate(row.point.x)}</span>
                      <span>y: {formatCoordinate(row.point.y)}</span>
                      <span>z: {formatCoordinate(row.point.z)}</span>
                      <span>vis: {formatCoordinate(row.point.visibility)}</span>
                    </div>
                  ) : (
                    <span className="tracking-test__not-detected">
                      Not detected
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
