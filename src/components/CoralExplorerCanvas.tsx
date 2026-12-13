import { useEffect, useRef } from 'react';
import { playDiscoveryChime } from './oceanAudio';
import {
  advanceCoralScene,
  CORAL_SCENE_HEIGHT,
  CORAL_SCENE_WIDTH,
  createInitialCoralSceneState,
  renderCoralScene,
  type CoralDiscoveryEvent,
} from './coralScene';

interface CoralExplorerCanvasProps {
  sessionId: number;
  normalizedMovement: number;
  isPlaying: boolean;
  isPracticing: boolean;
  isPaused: boolean;
  isLandmarksLost: boolean;
  soundEnabled?: boolean;
  onCollectibleDiscovered: (event: CoralDiscoveryEvent) => void;
}

/**
 * Calm HTML Canvas stage rendering the Coral Explorer reef scene, scuba diver,
 * and gentle collectible discovery objects.
 */
export function CoralExplorerCanvas({
  sessionId,
  normalizedMovement,
  isPlaying,
  isPracticing,
  isPaused,
  isLandmarksLost,
  soundEnabled = true,
  onCollectibleDiscovered,
}: CoralExplorerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef(createInitialCoralSceneState());
  const onDiscoveryRef = useRef(onCollectibleDiscovered);
  const movementRef = useRef({
    normalizedMovement,
    isPlaying,
    isPracticing,
    isPaused,
    isLandmarksLost,
    soundEnabled,
  });

  onDiscoveryRef.current = onCollectibleDiscovered;
  movementRef.current = {
    normalizedMovement,
    isPlaying,
    isPracticing,
    isPaused,
    isLandmarksLost,
    soundEnabled,
  };

  useEffect(() => {
    sceneRef.current = createInitialCoralSceneState();
  }, [sessionId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    let animationFrameId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dtSeconds = (now - lastTime) / 1000;
      lastTime = now;

      const current = movementRef.current;
      const discoveries = advanceCoralScene(
        sceneRef.current,
        dtSeconds,
        current,
      );

      if (discoveries.length > 0) {
        if (current.soundEnabled) {
          playDiscoveryChime();
        }
        for (const event of discoveries) {
          onDiscoveryRef.current(event);
        }
      }

      ctx.save();
      renderCoralScene(ctx, sceneRef.current, {
        isPlaying: current.isPlaying,
        isPracticing: current.isPracticing,
        isPaused: current.isPaused,
      });
      ctx.restore();

      animationFrameId = requestAnimationFrame(frame);
    };

    animationFrameId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={CORAL_SCENE_WIDTH}
      height={CORAL_SCENE_HEIGHT}
      className="coral-world__canvas"
      aria-label="Coral Explorer underwater reef scene"
    />
  );
}
