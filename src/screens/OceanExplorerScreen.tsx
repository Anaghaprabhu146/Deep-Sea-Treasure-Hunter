import { useCallback, useEffect, useRef, useState } from 'react';
import { HowToPlayMap } from '../components/HowToPlayMap';
import { OceanExplorerCanvas } from '../components/OceanExplorerCanvas';
import { SessionReportCard } from '../components/SessionReportCard';
import { SubmarineIllustration } from '../components/UnderwaterArt';
import {
  DEFAULT_MUSIC_VOLUME,
  underwaterMusicManager,
} from '../components/underwaterMusic';
import {
  TOTAL_SESSION_TREASURES,
  type TreasureDiscoveryEvent,
} from '../components/oceanScene';
import { useVerticalNeckTracking } from '../tracking/vertical';
import { useSharedWebcamTracking } from '../tracking/webcam';
import type { SessionRecord } from '../types/game';
import { useGameSessionTracker } from '../utils/useGameSessionTracker';
import './OceanExplorerScreen.css';

interface OceanExplorerScreenProps {
  onBack: () => void;
  onOpenHistory: () => void;
}

type OceanSessionStage = 'setup' | 'practice' | 'playing' | 'completed';

/**
 * Full-screen Ocean Explorer underwater adventure screen.
 * Preserves existing vertical neck tracking, neutral calibration,
 * treasure collection, pause/rest, and sound logic.
 */
export function OceanExplorerScreen({
  onBack,
  onOpenHistory,
}: OceanExplorerScreenProps) {
  const { videoRef, snapshot, startTracking, stopTracking } =
    useSharedWebcamTracking({ autoStart: false });

  const { tracking, startNeutralCalibration } = useVerticalNeckTracking();

  const sessionTracker = useGameSessionTracker({
    modeId: 'ocean-explorer',
    modeTitle: 'Ocean Explorer',
    movementLabel: 'Up & Down',
    totalAvailable: TOTAL_SESSION_TREASURES,
  });

  const [stage, setStage] = useState<OceanSessionStage>('setup');
  const [isPaused, setIsPaused] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicVolume, setMusicVolume] = useState(DEFAULT_MUSIC_VOLUME);
  const [sessionId, setSessionId] = useState(0);
  const [discoveredCount, setDiscoveredCount] = useState(0);
  const [discoveryMessage, setDiscoveryMessage] = useState<string | null>(null);
  const [sessionReport, setSessionReport] = useState<SessionRecord | null>(
    null,
  );
  const [practiceTried, setPracticeTried] = useState({
    up: false,
    neutral: false,
    down: false,
  });
  const messageTimeoutRef = useRef<number | null>(null);

  const isStarting = snapshot.status === 'requesting-permission';
  const isRunning =
    snapshot.status === 'camera-ready' || snapshot.status === 'detecting';
  const isCalibratedReady =
    isRunning && tracking.isCalibrated && !tracking.isCalibrating;
  const canCalibrate =
    isRunning && tracking.hasValidLandmarks && !tracking.isCalibrating;
  const isPracticing = stage === 'practice';
  const isPlaying = stage === 'playing';
  const isCompleted = stage === 'completed';

  const clearBannerTimer = useCallback(() => {
    if (messageTimeoutRef.current !== null) {
      window.clearTimeout(messageTimeoutRef.current);
      messageTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isRunning || !tracking.isCalibrated) {
      if (sessionTracker.hasActiveSession()) {
        sessionTracker.resetTracker();
      }
      setStage((prev) => (prev === 'setup' ? prev : 'setup'));
      setIsPaused((prev) => (prev ? false : prev));
      setDiscoveredCount((prev) => (prev === 0 ? prev : 0));
      setDiscoveryMessage((prev) => (prev === null ? prev : null));
      setPracticeTried((prev) =>
        prev.up || prev.neutral || prev.down
          ? { up: false, neutral: false, down: false }
          : prev,
      );
      clearBannerTimer();
    }
  }, [isRunning, tracking.isCalibrated, clearBannerTimer, sessionTracker]);

  useEffect(() => {
    if (isPlaying) {
      sessionTracker.setPausedState(isPaused);
    }
  }, [isPlaying, isPaused, sessionTracker]);

  useEffect(() => {
    if (!isPracticing || isPaused || !isCalibratedReady) {
      return;
    }
    if (tracking.landmarkState !== 'active') {
      return;
    }

    setPracticeTried((prev) => {
      if (prev[tracking.direction]) {
        return prev;
      }
      return { ...prev, [tracking.direction]: true };
    });
  }, [
    isPracticing,
    isPaused,
    isCalibratedReady,
    tracking.landmarkState,
    tracking.direction,
  ]);

  useEffect(() => {
    underwaterMusicManager.sync({
      modeId: 'ocean-explorer',
      active: isPlaying && !isCompleted && !sessionReport,
      paused: isPaused,
      enabled: musicEnabled,
      volume: musicVolume,
    });
  }, [
    isPlaying,
    isCompleted,
    sessionReport,
    isPaused,
    musicEnabled,
    musicVolume,
  ]);

  useEffect(() => {
    return () => {
      clearBannerTimer();
      underwaterMusicManager.stop();
    };
  }, [clearBannerTimer]);

  const handleCalibrate = () => {
    if (!canCalibrate) {
      return;
    }
    if (isPlaying || isPracticing) {
      setIsPaused(true);
    }
    startNeutralCalibration();
  };

  const handleStartPractice = () => {
    if (!isCalibratedReady) {
      return;
    }
    clearBannerTimer();
    setSessionReport(null);
    setDiscoveredCount(0);
    setDiscoveryMessage(null);
    setPracticeTried({ up: false, neutral: true, down: false });
    setIsPaused(false);
    setStage('practice');
  };

  const handleStartGame = () => {
    if (!isCalibratedReady) {
      return;
    }
    underwaterMusicManager.unlock();
    clearBannerTimer();
    setSessionReport(null);
    setDiscoveredCount(0);
    setDiscoveryMessage(null);
    setSessionId((prev) => prev + 1);
    setIsPaused(false);
    setStage('playing');
    sessionTracker.beginSession();
  };

  const handleTogglePause = () => {
    if (!isPlaying && !isPracticing) {
      return;
    }
    if (isPaused) {
      underwaterMusicManager.unlock();
    }
    setIsPaused((prev) => !prev);
  };

  const handleStopAndExit = () => {
    clearBannerTimer();
    setIsMapOpen(false);
    underwaterMusicManager.stop();

    if (sessionTracker.hasActiveSession()) {
      const earlyReport = sessionTracker.finishSession(
        'exited-early',
        discoveredCount,
      );
      setStage('setup');
      setIsPaused(false);
      setDiscoveryMessage(null);
      setPracticeTried({ up: false, neutral: false, down: false });
      stopTracking();
      if (earlyReport) {
        setSessionReport(earlyReport);
        return;
      }
    }

    setSessionReport(null);
    setStage('setup');
    setIsPaused(false);
    setDiscoveredCount(0);
    setDiscoveryMessage(null);
    setPracticeTried({ up: false, neutral: false, down: false });
    stopTracking();
    onBack();
  };

  const handleOpenMap = () => {
    if (isPlaying || isPracticing) {
      setIsPaused(true);
    }
    setIsMapOpen(true);
  };

  const handleTreasureDiscovered = useCallback(
    (event: TreasureDiscoveryEvent) => {
      setDiscoveredCount(event.discoveredCount);
      clearBannerTimer();

      if (event.discoveredCount >= event.totalCount) {
        const completedReport = sessionTracker.finishSession(
          'completed',
          event.discoveredCount,
        );
        setSessionReport(completedReport);
        setDiscoveryMessage(`Great! You found ${event.label}!`);
        setIsPaused(false);
        setStage('completed');
      } else {
        setDiscoveryMessage(`Great! You found ${event.label}!`);
        messageTimeoutRef.current = window.setTimeout(() => {
          setDiscoveryMessage(null);
          messageTimeoutRef.current = null;
        }, 4200);
      }
    },
    [clearBannerTimer, sessionTracker],
  );

  const cornerCameraLabel = !isRunning
    ? 'Camera off'
    : tracking.isCalibrating
      ? `Calibrating ${Math.round(tracking.calibrationProgress * 100)}%`
      : tracking.landmarkState === 'landmarks-lost'
        ? 'Look at camera'
        : 'Tracking active';

  return (
    <main className="ocean-world">
      {/* Full-Screen Underwater Canvas Stage */}
      <OceanExplorerCanvas
        sessionId={sessionId}
        normalizedMovement={tracking.normalizedMovement}
        isPlaying={isPlaying}
        isPracticing={isPracticing}
        isPaused={isPaused}
        isLandmarksLost={tracking.landmarkState === 'landmarks-lost'}
        soundEnabled={soundEnabled}
        onTreasureDiscovered={handleTreasureDiscovered}
      />

      {/* Minimal Floating Top HUD */}
      <header className="ocean-hud__top">
        <div className="ocean-hud__left">
          <button
            type="button"
            className="ocean-hud__pill-btn"
            onClick={handleStopAndExit}
          >
            ← Exit
          </button>

          {(isPlaying || isCompleted) && (
            <div className="ocean-hud__counter" aria-live="polite">
              <span className="ocean-hud__counter-text">
                ⭐ Discoveries:{' '}
                <strong>
                  {discoveredCount} of {TOTAL_SESSION_TREASURES}
                </strong>
              </span>
              <div className="ocean-hud__dots" aria-hidden="true">
                {Array.from({ length: TOTAL_SESSION_TREASURES }).map(
                  (_, idx) => (
                    <span
                      key={idx}
                      className={`ocean-hud__dot ${idx < discoveredCount ? 'ocean-hud__dot--found' : ''}`}
                    />
                  ),
                )}
              </div>
            </div>
          )}
        </div>

        <div className="ocean-hud__center">
          {(isPlaying || isPracticing) && !isPaused && (
            <div
              className="ocean-hud__guide-pill"
              role="meter"
              aria-label="Vertical movement direction indicator"
              aria-valuemin={-1}
              aria-valuemax={1}
              aria-valuenow={
                tracking.isCalibrated
                  ? Number(tracking.normalizedMovement.toFixed(2))
                  : 0
              }
            >
              <span
                className={`ocean-hud__dir-step ${tracking.direction === 'up' ? 'ocean-hud__dir-step--active' : ''}`}
              >
                ⬆ Up
              </span>
              <span
                className={`ocean-hud__dir-step ocean-hud__dir-step--centre ${tracking.direction === 'neutral' ? 'ocean-hud__dir-step--active-centre' : ''}`}
              >
                ● Centre
              </span>
              <span
                className={`ocean-hud__dir-step ${tracking.direction === 'down' ? 'ocean-hud__dir-step--active' : ''}`}
              >
                ⬇ Down
              </span>
            </div>
          )}

          {isPracticing && !isPaused && (
            <div className="ocean-hud__practice-strip">
              <span
                className={`ocean-hud__chip ${practiceTried.up ? 'ocean-hud__chip--done' : ''}`}
              >
                {practiceTried.up ? '✓ ' : ''}Up
              </span>
              <span
                className={`ocean-hud__chip ${practiceTried.neutral ? 'ocean-hud__chip--done' : ''}`}
              >
                {practiceTried.neutral ? '✓ ' : ''}Centre
              </span>
              <span
                className={`ocean-hud__chip ${practiceTried.down ? 'ocean-hud__chip--done' : ''}`}
              >
                {practiceTried.down ? '✓ ' : ''}Down
              </span>
              <button
                type="button"
                className="ocean-hud__go-btn"
                onClick={handleStartGame}
              >
                ▶ Start Game
              </button>
            </div>
          )}

          {discoveryMessage && isPlaying && (
            <div className="ocean-hud__toast" aria-live="polite">
              ✨ {discoveryMessage}
            </div>
          )}
        </div>

        <div className="ocean-hud__right">
          <button
            type="button"
            className="ocean-hud__pill-btn"
            onClick={handleOpenMap}
            aria-label="How to Play map"
          >
            🗺️ Guide
          </button>

          <div className="ocean-hud__music-pill">
            <button
              type="button"
              className="ocean-hud__music-toggle"
              onClick={() => {
                underwaterMusicManager.unlock();
                setMusicEnabled((prev) => !prev);
              }}
              aria-pressed={musicEnabled}
            >
              {musicEnabled ? '🎵 Music On' : '🎵 Music Off'}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(musicVolume * 100)}
              onChange={(event) => {
                underwaterMusicManager.unlock();
                setMusicVolume(Number(event.target.value) / 100);
              }}
              disabled={!musicEnabled}
              className="ocean-hud__volume"
              aria-label="Background music volume"
            />
          </div>

          <button
            type="button"
            className="ocean-hud__pill-btn"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Sound effects on' : 'Sound effects off'}
          >
            {soundEnabled ? '🔊 SFX On' : '🔇 SFX Off'}
          </button>

          {(isPracticing || isPlaying) && (
            <button
              type="button"
              className="ocean-hud__pill-btn ocean-hud__pill-btn--pause"
              onClick={handleTogglePause}
            >
              {isPaused ? '▶ Resume' : '⏸ Pause'}
            </button>
          )}
        </div>
      </header>

      {/* Subtle Floating Short Guidance Only When Needed */}
      {(isPracticing || isPlaying) &&
        !isPaused &&
        tracking.landmarkState === 'landmarks-lost' && (
          <div className="ocean-hud__alert-cue" aria-live="polite">
            Submarine holding steady — look comfortably toward the camera
          </div>
        )}

      {/* Compact Pre-Game Preparation Modal (Hidden once Practice/Game begins) */}
      {stage === 'setup' && !isCompleted && !sessionReport && (
        <div className="ocean-overlay">
          <section
            className="ocean-prep-card"
            aria-label="Ocean Explorer dive preparation"
          >
            <SubmarineIllustration className="ocean-prep-card__art" />
            <h1 className="ocean-prep-card__title">Ocean Explorer</h1>
            <p className="ocean-prep-card__desc">
              Look gently <strong>Up &amp; Down</strong>, returning comfortably to{' '}
              <strong>Centre (Neutral)</strong>. No timers — pause anytime.
            </p>

            {snapshot.error && (
              <div className="ocean-prep-card__error" role="alert">
                {snapshot.error.message}
              </div>
            )}

            <div className="ocean-prep-card__actions">
              {!isRunning && (
                <button
                  type="button"
                  className="ocean-prep-card__primary-btn"
                  onClick={() => void startTracking()}
                  disabled={isStarting}
                >
                  {isStarting ? '📷 Starting Camera...' : '📷 Start Camera'}
                </button>
              )}

              {isRunning && !isCalibratedReady && (
                <>
                  <p className="ocean-prep-card__step-hint" aria-live="polite">
                    {tracking.isCalibrating
                      ? `Look straight ahead comfortably and hold steady... (${Math.round(tracking.calibrationProgress * 100)}%)`
                      : tracking.hasValidLandmarks
                        ? 'Sit comfortably, look straight ahead, and set your resting centre:'
                        : 'Look toward the camera so we can see your face clearly...'}
                  </p>
                  <button
                    type="button"
                    className="ocean-prep-card__primary-btn"
                    onClick={handleCalibrate}
                    disabled={!canCalibrate}
                  >
                    {tracking.isCalibrating
                      ? `🎯 Calibrating (${Math.round(tracking.calibrationProgress * 100)}%)`
                      : '🎯 Calibrate Neutral'}
                  </button>
                </>
              )}

              {isCalibratedReady && (
                <>
                  <p className="ocean-prep-card__ready-badge">
                    ✓ Ready! Choose how to begin:
                  </p>
                  <div className="ocean-prep-card__btn-row">
                    <button
                      type="button"
                      className="ocean-prep-card__primary-btn"
                      onClick={handleStartGame}
                    >
                      ▶ Start Game
                    </button>
                    <button
                      type="button"
                      className="ocean-prep-card__secondary-btn"
                      onClick={handleStartPractice}
                    >
                      🌊 Practice First
                    </button>
                  </div>
                  <button
                    type="button"
                    className="ocean-prep-card__text-btn"
                    onClick={handleCalibrate}
                  >
                    🎯 Recalibrate Neutral
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Calm Pause & Rest Overlay */}
      {isPaused && !isCompleted && (
        <div className="ocean-overlay">
          <section className="ocean-modal-card" role="status">
            <h2 className="ocean-modal-card__title">⏸ Resting Comfortably</h2>
            <p className="ocean-modal-card__text">
              {tracking.isCalibrating
                ? `Hold steady looking straight ahead... (${Math.round(tracking.calibrationProgress * 100)}%)`
                : 'Take your time and relax your neck and shoulders. Resume whenever you feel ready.'}
            </p>
            <div className="ocean-modal-card__actions">
              <button
                type="button"
                className="ocean-prep-card__primary-btn"
                onClick={handleTogglePause}
                disabled={tracking.isCalibrating}
              >
                ▶ Resume
              </button>
              <button
                type="button"
                className="ocean-prep-card__secondary-btn"
                onClick={handleCalibrate}
                disabled={!canCalibrate}
              >
                🎯 Recalibrate Neutral
              </button>
              <button
                type="button"
                className="ocean-prep-card__text-btn"
                onClick={handleStopAndExit}
              >
                ↩ Exit to Menu
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Patient Session Report Overlay (Completed or Exited Early) */}
      {sessionReport && (
        <div className="ocean-overlay">
          <SessionReportCard
            record={sessionReport}
            actions={
              sessionReport.status === 'completed' ? (
                <>
                  <button
                    type="button"
                    className="ocean-prep-card__primary-btn"
                    onClick={handleStartGame}
                  >
                    ▶ Start New Game
                  </button>
                  <button
                    type="button"
                    className="ocean-prep-card__secondary-btn"
                    onClick={() => {
                      stopTracking();
                      onOpenHistory();
                    }}
                  >
                    📜 Session History
                  </button>
                  <button
                    type="button"
                    className="ocean-prep-card__text-btn"
                    onClick={handleStopAndExit}
                  >
                    ↩ Return to Menu
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="ocean-prep-card__primary-btn"
                    onClick={() => setSessionReport(null)}
                  >
                    ▶ Play Again
                  </button>
                  <button
                    type="button"
                    className="ocean-prep-card__secondary-btn"
                    onClick={() => {
                      setSessionReport(null);
                      onOpenHistory();
                    }}
                  >
                    📜 Session History
                  </button>
                  <button
                    type="button"
                    className="ocean-prep-card__text-btn"
                    onClick={() => {
                      setSessionReport(null);
                      onBack();
                    }}
                  >
                    ↩ Return to Menu
                  </button>
                </>
              )
            }
          />
        </div>
      )}

      {/* Small Floating Corner Camera Preview */}
      <aside className="ocean-cam-pip" aria-label="Camera preview">
        <div className="ocean-cam-pip__frame">
          <video
            ref={videoRef}
            className="ocean-cam-pip__video"
            playsInline
            muted
          />
          {!snapshot.hasActiveStream && (
            <span className="ocean-cam-pip__off">Camera Standby</span>
          )}
        </div>
        <div className="ocean-cam-pip__bar">
          <span className="ocean-cam-pip__status">{cornerCameraLabel}</span>
          {(isPracticing || isPlaying) && canCalibrate && (
            <button
              type="button"
              className="ocean-cam-pip__recal-btn"
              onClick={handleCalibrate}
              title="Recalibrate Neutral"
              aria-label="Recalibrate Neutral"
            >
              🎯
            </button>
          )}
        </div>
      </aside>

      <HowToPlayMap
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        onStartAdventure={() => setIsMapOpen(false)}
        startLabel="Back to Ocean Explorer"
      />
    </main>
  );
}
