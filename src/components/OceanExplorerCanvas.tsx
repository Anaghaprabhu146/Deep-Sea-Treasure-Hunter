import { useEffect, useRef } from 'react';
import { playDiscoveryChime } from './oceanAudio';
import {
  advanceOceanScene,
  createInitialOceanSceneState,
  renderOceanScene,
  SCENE_HEIGHT,
  SCENE_WIDTH,
  type TreasureDiscoveryEvent,
} from './oceanScene';

interface OceanExplorerCanvasProps {
  sessionId: number;
  normalizedMovement: number;
  isPlaying: boolean;
  isPracticing: boolean;
  isPaused: boolean;
  isLandmarksLost: boolean;
  soundEnabled?: boolean;
  onTreasureDiscovered: (event: TreasureDiscoveryEvent) => void;
}

/**
 * Calm HTML Canvas stage rendering the Ocean Explorer underwater scene, submarine,
 * gentle practice state, and treasure discovery objects.
 */
export function OceanExplorerCanvas({
  sessionId,
  normalizedMovement,
  isPlaying,
  isPracticing,
  isPaused,
  isLandmarksLost,
  soundEnabled = true,
  onTreasureDiscovered,
}: OceanExplorerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef(createInitialOceanSceneState());
  const onDiscoveryRef = useRef(onTreasureDiscovered);
  const movementRef = useRef({
    normalizedMovement,
    isPlaying,
    isPracticing,
    isPaused,
    isLandmarksLost,
    soundEnabled,
  });

  onDiscoveryRef.current = onTreasureDiscovered;
  movementRef.current = {
    normalizedMovement,
    isPlaying,
    isPracticing,
    isPaused,
    isLandmarksLost,
    soundEnabled,
  };

  useEffect(() => {
    sceneRef.current = createInitialOceanSceneState();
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
      const discoveries = advanceOceanScene(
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
      renderOceanScene(ctx, sceneRef.current, {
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
      width={SCENE_WIDTH}
      height={SCENE_HEIGHT}
      className="ocean-world__canvas"
      aria-label="Ocean Explorer underwater scene"
    />
  );
}
