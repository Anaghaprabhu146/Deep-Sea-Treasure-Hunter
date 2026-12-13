import { useCallback, useEffect, useRef, useState } from 'react';
import { CoralExplorerCanvas } from '../components/CoralExplorerCanvas';
import { HowToPlayMap } from '../components/HowToPlayMap';
import { SessionReportCard } from '../components/SessionReportCard';
import { DiverIllustration } from '../components/UnderwaterArt';
import {
  DEFAULT_MUSIC_VOLUME,
  underwaterMusicManager,
} from '../components/underwaterMusic';
import {
  TOTAL_CORAL_COLLECTIBLES,
  type CoralDiscoveryEvent,
} from '../components/coralScene';
import { useHorizontalNeckTracking } from '../tracking/horizontal';
import { useSharedWebcamTracking } from '../tracking/webcam';
import type { SessionRecord } from '../types/game';
import { useGameSessionTracker } from '../utils/useGameSessionTracker';
import './CoralExplorerScreen.css';

interface CoralExplorerScreenProps {
  onBack: () => void;
  onOpenHistory: () => void;
}

type CoralSessionStage = 'setup' | 'practice' | 'playing' | 'completed';

/**
 * Full-screen Coral Explorer underwater reef game screen.
 * Preserves existing horizontal neck tracking, neutral calibration,
 * diver movement, collectible detection, pause/rest, and sound logic.
 */
export function CoralExplorerScreen({
  onBack,
  onOpenHistory,
}: CoralExplorerScreenProps) {
  const { videoRef, snapshot, startTracking, stopTracking } =
    useSharedWebcamTracking({ autoStart: false });

  const { tracking, startNeutralCalibration } = useHorizontalNeckTracking();

  const sessionTracker = useGameSessionTracker({
    modeId: 'coral-explorer',
    modeTitle: 'Coral Explorer',
    movementLabel: 'Left & Right',
    totalAvailable: TOTAL_CORAL_COLLECTIBLES,
  });

  const [stage, setStage] = useState<CoralSessionStage>('setup');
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
    left: false,
    neutral: false,
    right: false,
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
        prev.left || prev.neutral || prev.right
          ? { left: false, neutral: false, right: false }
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
      modeId: 'coral-explorer',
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
    setPracticeTried({ left: false, neutral: true, right: false });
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
    if (!isPracticing && !isPlaying) {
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
      setPracticeTried({ left: false, neutral: false, right: false });
      stopTracking();
      if (earlyReport) {
        setSessionReport(earlyReport);
        return;
      }
    }

    setSessionReport(null);
    stopTracking();
    onBack();
  };

  const handleOpenMap = () => {
    if (isPlaying || isPracticing) {
      setIsPaused(true);
    }
    setIsMapOpen(true);
  };

  const handleCollectibleDiscovered = useCallback(
    (event: CoralDiscoveryEvent) => {
      setDiscoveredCount(event.discoveredCount);
      clearBannerTimer();

      if (event.discoveredCount >= event.totalCount) {
        const completedReport = sessionTracker.finishSession(
          'completed',
          event.discoveredCount,
        );
        setSessionReport(completedReport);
        setDiscoveryMessage(`Great! You discovered ${event.label}!`);
        setIsPaused(false);
        setStage('completed');
      } else {
        setDiscoveryMessage(`Great! You discovered ${event.label}!`);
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
    <main className="coral-world">
      {/* Full-Screen Underwater Reef Canvas Stage */}
      <CoralExplorerCanvas
        sessionId={sessionId}
        normalizedMovement={tracking.normalizedMovement}
        isPlaying={isPlaying}
        isPracticing={isPracticing}
        isPaused={isPaused}
        isLandmarksLost={tracking.landmarkState === 'landmarks-lost'}
        soundEnabled={soundEnabled}
        onCollectibleDiscovered={handleCollectibleDiscovered}
      />

      {/* Minimal Floating Top HUD */}
      <header className="coral-hud__top">
        <div className="coral-hud__left">
          <button
            type="button"
            className="coral-hud__pill-btn"
            onClick={handleStopAndExit}
          >
            ← Exit
          </button>

          {(isPlaying || isCompleted) && (
            <div className="coral-hud__counter" aria-live="polite">
              <span>
                🐚 Discoveries:{' '}
                <strong>
                  {discoveredCount} of {TOTAL_CORAL_COLLECTIBLES}
                </strong>
              </span>
              <div className="coral-hud__dots" aria-hidden="true">
                {Array.from({ length: TOTAL_CORAL_COLLECTIBLES }).map(
                  (_, idx) => (
                    <span
                      key={idx}
                      className={`coral-hud__dot ${idx < discoveredCount ? 'coral-hud__dot--found' : ''}`}
                    />
                  ),
                )}
              </div>
            </div>
          )}
        </div>

        <div className="coral-hud__center">
          {(isPlaying || isPracticing) && !isPaused && (
            <div
              className="coral-hud__guide-pill"
              role="meter"
              aria-label="Horizontal movement direction indicator"
              aria-valuemin={-1}
              aria-valuemax={1}
              aria-valuenow={
                tracking.isCalibrated
                  ? Number(tracking.normalizedMovement.toFixed(2))
                  : 0
              }
            >
              <span
                className={`coral-hud__dir-step ${tracking.direction === 'left' ? 'coral-hud__dir-step--active' : ''}`}
              >
                ⬅ Left
              </span>
              <span
                className={`coral-hud__dir-step coral-hud__dir-step--centre ${tracking.direction === 'neutral' ? 'coral-hud__dir-step--active-centre' : ''}`}
              >
                ● Centre
              </span>
              <span
                className={`coral-hud__dir-step ${tracking.direction === 'right' ? 'coral-hud__dir-step--active' : ''}`}
              >
                Right ➡
              </span>
            </div>
          )}

          {isPracticing && !isPaused && (
            <div className="coral-hud__practice-strip">
              <span
                className={`coral-hud__chip ${practiceTried.left ? 'coral-hud__chip--done' : ''}`}
              >
                {practiceTried.left ? '✓ ' : ''}Left
              </span>
              <span
                className={`coral-hud__chip ${practiceTried.neutral ? 'coral-hud__chip--done' : ''}`}
              >
                {practiceTried.neutral ? '✓ ' : ''}Centre
              </span>
              <span
                className={`coral-hud__chip ${practiceTried.right ? 'coral-hud__chip--done' : ''}`}
              >
                {practiceTried.right ? '✓ ' : ''}Right
              </span>
              <button
                type="button"
                className="coral-hud__go-btn"
                onClick={handleStartGame}
              >
                ▶ Start Game
              </button>
            </div>
          )}

          {discoveryMessage && isPlaying && (
            <div className="coral-hud__toast" aria-live="polite">
              ✨ {discoveryMessage}
            </div>
          )}
        </div>

        <div className="coral-hud__right">
          <button
            type="button"
            className="coral-hud__pill-btn"
            onClick={handleOpenMap}
            aria-label="How to Play map"
          >
            🗺️ Guide
          </button>

          <div className="coral-hud__music-pill">
            <button
              type="button"
              className="coral-hud__music-toggle"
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
              className="coral-hud__volume"
              aria-label="Background music volume"
            />
          </div>

          <button
            type="button"
            className="coral-hud__pill-btn"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Sound effects on' : 'Sound effects off'}
          >
            {soundEnabled ? '🔊 SFX On' : '🔇 SFX Off'}
          </button>

          {(isPracticing || isPlaying) && (
            <button
              type="button"
              className="coral-hud__pill-btn coral-hud__pill-btn--pause"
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
          <div className="coral-hud__alert-cue" aria-live="polite">
            Diver holding steady — look comfortably toward the camera
          </div>
        )}

      {/* Compact Pre-Game Preparation Modal (Hidden once Practice/Game begins) */}
      {stage === 'setup' && !isCompleted && !sessionReport && (
        <div className="coral-overlay">
          <section
            className="coral-prep-card"
            aria-label="Coral Explorer dive preparation"
          >
            <DiverIllustration className="coral-prep-card__art" />
            <h1 className="coral-prep-card__title">Coral Explorer</h1>
            <p className="coral-prep-card__desc">
              Turn gently <strong>Left &amp; Right</strong>, returning
              comfortably to <strong>Centre (Neutral)</strong>. No timers —
              pause anytime.
            </p>

            {snapshot.error && (
              <div className="coral-prep-card__error" role="alert">
                {snapshot.error.message}
              </div>
            )}

            <div className="coral-prep-card__actions">
              {!isRunning && (
                <button
                  type="button"
                  className="coral-prep-card__primary-btn"
                  onClick={() => void startTracking()}
                  disabled={isStarting}
                >
                  {isStarting ? '📷 Starting Camera...' : '📷 Start Camera'}
                </button>
              )}

              {isRunning && !isCalibratedReady && (
                <>
                  <p className="coral-prep-card__step-hint" aria-live="polite">
                    {tracking.isCalibrating
                      ? `Look straight ahead comfortably and hold steady... (${Math.round(tracking.calibrationProgress * 100)}%)`
                      : tracking.hasValidLandmarks
                        ? 'Sit comfortably, face the camera, and set your resting centre:'
                        : 'Look toward the camera so we can see your face clearly...'}
                  </p>
                  <button
                    type="button"
                    className="coral-prep-card__primary-btn"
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
                  <p className="coral-prep-card__ready-badge">
                    ✓ Ready! Choose how to begin:
                  </p>
                  <div className="coral-prep-card__btn-row">
                    <button
                      type="button"
                      className="coral-prep-card__primary-btn"
                      onClick={handleStartGame}
                    >
                      ▶ Start Game
                    </button>
                    <button
                      type="button"
                      className="coral-prep-card__secondary-btn"
                      onClick={handleStartPractice}
                    >
                      🌊 Practice First
                    </button>
                  </div>
                  <button
                    type="button"
                    className="coral-prep-card__text-btn"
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
        <div className="coral-overlay">
          <section className="coral-modal-card" role="status">
            <h2 className="coral-modal-card__title">⏸ Resting Comfortably</h2>
            <p className="coral-modal-card__text">
              {tracking.isCalibrating
                ? `Hold steady looking straight ahead... (${Math.round(tracking.calibrationProgress * 100)}%)`
                : 'Take your time and relax your neck and shoulders. Resume whenever you feel ready.'}
            </p>
            <div className="coral-modal-card__actions">
              <button
                type="button"
                className="coral-prep-card__primary-btn"
                onClick={handleTogglePause}
                disabled={tracking.isCalibrating}
              >
                ▶ Resume
              </button>
              <button
                type="button"
                className="coral-prep-card__secondary-btn"
                onClick={handleCalibrate}
                disabled={!canCalibrate}
              >
                🎯 Recalibrate Neutral
              </button>
              <button
                type="button"
                className="coral-prep-card__text-btn"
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
        <div className="coral-overlay">
          <SessionReportCard
            record={sessionReport}
            actions={
              sessionReport.status === 'completed' ? (
                <>
                  <button
                    type="button"
                    className="coral-prep-card__primary-btn"
                    onClick={handleStartGame}
                  >
                    ▶ Start New Game
                  </button>
                  <button
                    type="button"
                    className="coral-prep-card__secondary-btn"
                    onClick={() => {
                      stopTracking();
                      onOpenHistory();
                    }}
                  >
                    📜 Session History
                  </button>
                  <button
                    type="button"
                    className="coral-prep-card__text-btn"
                    onClick={handleStopAndExit}
                  >
                    ↩ Return to Menu
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="coral-prep-card__primary-btn"
                    onClick={() => setSessionReport(null)}
                  >
                    ▶ Play Again
                  </button>
                  <button
                    type="button"
                    className="coral-prep-card__secondary-btn"
                    onClick={() => {
                      setSessionReport(null);
                      onOpenHistory();
                    }}
                  >
                    📜 Session History
                  </button>
                  <button
                    type="button"
                    className="coral-prep-card__text-btn"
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

      {/* Small Floating Bottom-Right Camera Preview */}
      <aside className="coral-cam-pip" aria-label="Camera preview">
        <div className="coral-cam-pip__frame">
          <video
            ref={videoRef}
            className="coral-cam-pip__video"
            playsInline
            muted
          />
          {!snapshot.hasActiveStream && (
            <span className="coral-cam-pip__off">Camera Standby</span>
          )}
        </div>
        <div className="coral-cam-pip__bar">
          <span className="coral-cam-pip__status">{cornerCameraLabel}</span>
          {(isPracticing || isPlaying) && canCalibrate && (
            <button
              type="button"
              className="coral-cam-pip__recal-btn"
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
        startLabel="Back to Coral Explorer"
      />
    </main>
  );
}
