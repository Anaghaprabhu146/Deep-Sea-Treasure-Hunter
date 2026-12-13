/**
 * Pure movement math, gentle treasure discovery logic, and calm underwater
 * canvas renderer for Ocean Explorer. Kept separate from neck tracking logic.
 */

export const SCENE_WIDTH = 800;
export const SCENE_HEIGHT = 500;
export const CHARACTER_X = 240;
export const CHARACTER_MIN_Y = 92;
export const CHARACTER_CENTER_Y = 250;
export const CHARACTER_MAX_Y = 398;

export const TREASURE_DRIFT_SPEED = 50;
export const TREASURE_COLLECTION_RADIUS_X = 72;
export const TREASURE_COLLECTION_RADIUS_Y = 66;
export const TOTAL_SESSION_TREASURES = 8;

const VERTICAL_SMOOTHING_RATE = 5.5;
const TREASURE_SPACING = 340;
const CELEBRATION_DURATION_SECONDS = 2.0;

export type TreasureKind = 'starfish' | 'pearl' | 'shell' | 'chest' | 'gem';

export interface TreasureItem {
  id: string;
  kind: TreasureKind;
  label: string;
  x: number;
  y: number;
  collected: boolean;
  bobPhase: number;
}

export interface DiscoveryBurst {
  x: number;
  y: number;
  elapsed: number;
  duration: number;
  label: string;
}

export interface TreasureDiscoveryEvent {
  treasureId: string;
  kind: TreasureKind;
  label: string;
  discoveredCount: number;
  totalCount: number;
}

export interface AmbientBubble {
  x: number;
  y: number;
  radius: number;
  speed: number;
  wobblePhase: number;
}

export interface AmbientFish {
  x: number;
  y: number;
  scale: number;
  speed: number;
  color: string;
}

export interface SeaPlant {
  x: number;
  height: number;
  blades: number;
  phase: number;
  color: string;
}

export interface TrailBubble {
  x: number;
  y: number;
  radius: number;
  elapsed: number;
  duration: number;
}

export interface OceanSceneState {
  characterY: number;
  characterTilt: number;
  elapsedSeconds: number;
  trailCooldown: number;
  bubbles: AmbientBubble[];
  trailBubbles: TrailBubble[];
  fish: AmbientFish[];
  plants: SeaPlant[];
  treasures: TreasureItem[];
  celebrations: DiscoveryBurst[];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Maps normalized vertical head movement [-1, +1] to a safe vertical canvas position.
 * +1 moves gently upward; -1 moves gently downward; 0 returns to center.
 */
export function computeTargetCharacterY(normalizedMovement: number): number {
  const clamped = clamp(normalizedMovement, -1, 1);
  if (clamped >= 0) {
    return clamp(
      CHARACTER_CENTER_Y - clamped * (CHARACTER_CENTER_Y - CHARACTER_MIN_Y),
      CHARACTER_MIN_Y,
      CHARACTER_MAX_Y,
    );
  }
  return clamp(
    CHARACTER_CENTER_Y - clamped * (CHARACTER_MAX_Y - CHARACTER_CENTER_Y),
    CHARACTER_MIN_Y,
    CHARACTER_MAX_Y,
  );
}

/**
 * Smoothly interpolates the character toward targetY using frame-rate-independent damping.
 */
export function stepCharacterPosition(
  currentY: number,
  targetY: number,
  dtSeconds: number,
): number {
  const safeDt = clamp(dtSeconds, 0, 0.1);
  const factor = 1 - Math.exp(-VERTICAL_SMOOTHING_RATE * safeDt);
  return clamp(
    currentY + (targetY - currentY) * factor,
    CHARACTER_MIN_Y,
    CHARACTER_MAX_Y,
  );
}

/**
 * Checks whether the submarine is inside a treasure's generous elliptical discovery zone.
 */
export function isWithinTreasureCollectionZone(
  characterX: number,
  characterY: number,
  treasureX: number,
  treasureY: number,
): boolean {
  const dx = (characterX - treasureX) / TREASURE_COLLECTION_RADIUS_X;
  const dy = (characterY - treasureY) / TREASURE_COLLECTION_RADIUS_Y;
  return dx * dx + dy * dy <= 1;
}

function createInitialTreasures(): TreasureItem[] {
  return [
    {
      id: 'treasure-1',
      kind: 'starfish',
      label: 'a starfish',
      x: 720,
      y: 152,
      collected: false,
      bobPhase: 0.2,
    },
    {
      id: 'treasure-2',
      kind: 'pearl',
      label: 'a glowing pearl',
      x: 720 + TREASURE_SPACING,
      y: 345,
      collected: false,
      bobPhase: 1.1,
    },
    {
      id: 'treasure-3',
      kind: 'shell',
      label: 'a colorful shell',
      x: 720 + TREASURE_SPACING * 2,
      y: 138,
      collected: false,
      bobPhase: 2.0,
    },
    {
      id: 'treasure-4',
      kind: 'chest',
      label: 'a treasure chest',
      x: 720 + TREASURE_SPACING * 3,
      y: 356,
      collected: false,
      bobPhase: 2.9,
    },
    {
      id: 'treasure-5',
      kind: 'gem',
      label: 'an ocean gem',
      x: 720 + TREASURE_SPACING * 4,
      y: 166,
      collected: false,
      bobPhase: 3.7,
    },
    {
      id: 'treasure-6',
      kind: 'starfish',
      label: 'a golden starfish',
      x: 720 + TREASURE_SPACING * 5,
      y: 338,
      collected: false,
      bobPhase: 4.5,
    },
    {
      id: 'treasure-7',
      kind: 'pearl',
      label: 'a glowing pearl',
      x: 720 + TREASURE_SPACING * 6,
      y: 148,
      collected: false,
      bobPhase: 5.2,
    },
    {
      id: 'treasure-8',
      kind: 'chest',
      label: 'a treasure chest',
      x: 720 + TREASURE_SPACING * 7,
      y: 350,
      collected: false,
      bobPhase: 6.0,
    },
  ];
}

export function createInitialOceanSceneState(): OceanSceneState {
  return {
    characterY: CHARACTER_CENTER_Y,
    characterTilt: 0,
    elapsedSeconds: 0,
    trailCooldown: 0,
    bubbles: [
      { x: 95, y: 340, radius: 4, speed: 14, wobblePhase: 0.4 },
      { x: 185, y: 440, radius: 5, speed: 17, wobblePhase: 1.2 },
      { x: 310, y: 310, radius: 4, speed: 15, wobblePhase: 1.8 },
      { x: 470, y: 460, radius: 6, speed: 19, wobblePhase: 2.7 },
      { x: 560, y: 180, radius: 3.5, speed: 13, wobblePhase: 2.1 },
      { x: 645, y: 240, radius: 4.5, speed: 16, wobblePhase: 0.9 },
      { x: 730, y: 380, radius: 5.5, speed: 18, wobblePhase: 3.5 },
    ],
    trailBubbles: [],
    fish: [
      { x: 560, y: 135, scale: 0.9, speed: 21, color: '#7dd3fc' },
      { x: 720, y: 270, scale: 0.72, speed: 16, color: '#99f6e4' },
      { x: 430, y: 365, scale: 0.85, speed: 18, color: '#fde68a' },
      { x: 180, y: 205, scale: 0.68, speed: 15, color: '#bae6fd' },
    ],
    plants: [
      { x: 64, height: 94, blades: 3, phase: 0.2, color: '#1b7a78' },
      { x: 185, height: 76, blades: 2, phase: 1.4, color: '#1f8a85' },
      { x: 310, height: 64, blades: 2, phase: 0.6, color: '#176b6d' },
      { x: 425, height: 86, blades: 3, phase: 2.3, color: '#1b7a78' },
      { x: 565, height: 96, blades: 3, phase: 0.9, color: '#1f8a85' },
      { x: 715, height: 82, blades: 2, phase: 2.9, color: '#176b6d' },
    ],
    treasures: createInitialTreasures(),
    celebrations: [],
  };
}

/**
 * Advances ambient ocean elements, submarine position, and treasure discovery for one frame.
 * Returns any newly discovered treasure events during this frame.
 */
export function advanceOceanScene(
  scene: OceanSceneState,
  dtSeconds: number,
  options: {
    isPlaying: boolean;
    isPracticing?: boolean;
    isPaused: boolean;
    isLandmarksLost: boolean;
    normalizedMovement: number;
  },
): TreasureDiscoveryEvent[] {
  const safeDt = clamp(dtSeconds, 0, 0.1);
  if (options.isPaused) {
    return [];
  }

  scene.elapsedSeconds += safeDt;

  for (const bubble of scene.bubbles) {
    bubble.y -= bubble.speed * safeDt;
    if (bubble.y < -12) {
      bubble.y = SCENE_HEIGHT + 12;
    }
  }

  for (const fish of scene.fish) {
    fish.x -= fish.speed * safeDt;
    if (fish.x < -60) {
      fish.x = SCENE_WIDTH + 60;
    }
  }

  const isCharacterActive = options.isPlaying || Boolean(options.isPracticing);
  let targetY = scene.characterY;
  if (!isCharacterActive) {
    targetY = CHARACTER_CENTER_Y;
  } else if (!options.isLandmarksLost) {
    targetY = computeTargetCharacterY(options.normalizedMovement);
  }

  const nextY = stepCharacterPosition(scene.characterY, targetY, safeDt);
  const velocityY = safeDt > 0 ? (nextY - scene.characterY) / safeDt : 0;
  const velocityTilt = clamp(velocityY * 0.0011, -0.15, 0.15);
  const depthTilt = clamp((nextY - CHARACTER_CENTER_Y) * 0.00045, -0.07, 0.07);
  const idleFloatTilt = Math.sin(scene.elapsedSeconds * 1.1) * 0.018;
  const targetTilt = clamp(velocityTilt + depthTilt + idleFloatTilt, -0.2, 0.2);
  const tiltFactor = 1 - Math.exp(-8 * safeDt);

  scene.characterY = nextY;
  scene.characterTilt += (targetTilt - scene.characterTilt) * tiltFactor;

  // Gentle submarine wake bubbles for underwater swimming feel
  scene.trailCooldown -= safeDt;
  if (scene.trailCooldown <= 0) {
    scene.trailCooldown = 0.42;
    scene.trailBubbles.push({
      x: CHARACTER_X - 58,
      y: scene.characterY + (Math.sin(scene.elapsedSeconds * 3.2) * 3),
      radius: 3.2,
      elapsed: 0,
      duration: 1.35,
    });
  }
  scene.trailBubbles = scene.trailBubbles
    .map((bubble) => ({
      ...bubble,
      x: bubble.x - 32 * safeDt,
      y: bubble.y - 14 * safeDt,
      elapsed: bubble.elapsed + safeDt,
    }))
    .filter((bubble) => bubble.elapsed < bubble.duration);

  // Advance active celebration glows
  scene.celebrations = scene.celebrations
    .map((burst) => ({ ...burst, elapsed: burst.elapsed + safeDt }))
    .filter((burst) => burst.elapsed < burst.duration);

  if (!options.isPlaying) {
    return [];
  }

  const discoveries: TreasureDiscoveryEvent[] = [];
  let maxUncollectedX = SCENE_WIDTH + 120;
  for (const item of scene.treasures) {
    if (!item.collected && item.x > maxUncollectedX) {
      maxUncollectedX = item.x;
    }
  }

  for (const treasure of scene.treasures) {
    if (treasure.collected) {
      continue;
    }

    treasure.x -= TREASURE_DRIFT_SPEED * safeDt;

    if (
      isWithinTreasureCollectionZone(
        CHARACTER_X,
        scene.characterY,
        treasure.x,
        treasure.y,
      )
    ) {
      treasure.collected = true;
      const discoveredCount = scene.treasures.filter((t) => t.collected).length;

      scene.celebrations.push({
        x: treasure.x,
        y: treasure.y,
        elapsed: 0,
        duration: CELEBRATION_DURATION_SECONDS,
        label: treasure.label,
      });

      discoveries.push({
        treasureId: treasure.id,
        kind: treasure.kind,
        label: treasure.label,
        discoveredCount,
        totalCount: scene.treasures.length,
      });
      continue;
    }

    // Gently recycle uncollected treasures without penalty so patients never feel rushed
    if (treasure.x < -70) {
      maxUncollectedX += TREASURE_SPACING;
      treasure.x = maxUncollectedX;
    }
  }

  return discoveries;
}

function drawSeaPlants(
  ctx: CanvasRenderingContext2D,
  plants: readonly SeaPlant[],
  elapsedSeconds: number,
): void {
  for (const plant of plants) {
    for (let i = 0; i < plant.blades; i += 1) {
      const offsetX = (i - (plant.blades - 1) / 2) * 14;
      const sway = Math.sin(elapsedSeconds * 1.1 + plant.phase + i * 0.7) * 8;
      const baseX = plant.x + offsetX;
      const baseY = SCENE_HEIGHT - 22;
      const tipY = baseY - plant.height + i * 10;

      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(
        baseX + sway * 0.5,
        (baseY + tipY) / 2,
        baseX + sway,
        tipY,
      );
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.strokeStyle = plant.color;
      ctx.stroke();
    }
  }
}

function drawFish(
  ctx: CanvasRenderingContext2D,
  fish: AmbientFish,
  elapsedSeconds: number,
): void {
  const bob = Math.sin(elapsedSeconds * 1.6 + fish.x * 0.02) * 3;
  ctx.save();
  ctx.translate(fish.x, fish.y + bob);
  ctx.scale(fish.scale, fish.scale);
  ctx.globalAlpha = 0.78;

  ctx.fillStyle = fish.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(27, -8);
  ctx.lineTo(27, 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#061826';
  ctx.beginPath();
  ctx.arc(-8, -2, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawTreasureItem(
  ctx: CanvasRenderingContext2D,
  treasure: TreasureItem,
  elapsedSeconds: number,
): void {
  if (treasure.collected || treasure.x < -70 || treasure.x > SCENE_WIDTH + 70) {
    return;
  }

  const floatY = Math.sin(elapsedSeconds * 2.1 + treasure.bobPhase) * 5;
  const x = treasure.x;
  const y = treasure.y + floatY;

  ctx.save();
  ctx.translate(x, y);

  // Distinct soft outer halo
  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 44);
  halo.addColorStop(0, 'rgba(255, 244, 180, 0.42)');
  halo.addColorStop(1, 'rgba(255, 244, 180, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();

  if (treasure.kind === 'starfish') {
    // Large friendly 5-arm starfish
    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const spikes = 5;
    const outerRadius = 25;
    const innerRadius = 11;
    for (let i = 0; i < spikes * 2; i += 1) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    for (const [sx, sy] of [
      [0, -11],
      [9, -2],
      [-9, -2],
      [5, 8],
      [-5, 8],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (treasure.kind === 'pearl') {
    // Large luminous pearl inside an open base
    ctx.fillStyle = '#0f3f5c';
    ctx.strokeStyle = '#99f6e4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 12, 24, 10, 0, 0, Math.PI);
    ctx.fill();
    ctx.stroke();

    const pearlGrad = ctx.createRadialGradient(-7, -8, 3, 0, -2, 24);
    pearlGrad.addColorStop(0, '#ffffff');
    pearlGrad.addColorStop(0.65, '#e0f2fe');
    pearlGrad.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = pearlGrad;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -2, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-7, -9, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (treasure.kind === 'shell') {
    // Glowing scallop shell
    ctx.fillStyle = '#ff9e8a';
    ctx.strokeStyle = '#fff1e6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.bezierCurveTo(-28, 12, -28, -18, 0, -24);
    ctx.bezierCurveTo(28, -18, 28, 12, 0, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shell ridges
    ctx.strokeStyle = 'rgba(255, 241, 230, 0.72)';
    ctx.lineWidth = 2;
    for (const dx of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.moveTo(0, 17);
      ctx.lineTo(dx, -17);
      ctx.stroke();
    }

    // Center pearl accent
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(0, 6, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (treasure.kind === 'chest') {
    // Golden treasure chest
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-27, -14, 54, 34, 8);
    ctx.fill();
    ctx.stroke();

    // Lid arc
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(-29, -24, 58, 15, 7);
    ctx.fill();
    ctx.stroke();

    // Gold clasp & treasure shimmer
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(-6, -12, 12, 12, 3);
    ctx.fill();
  } else {
    // Sparkling ocean gem
    const gemGrad = ctx.createLinearGradient(-18, -22, 18, 22);
    gemGrad.addColorStop(0, '#a7f3d0');
    gemGrad.addColorStop(0.5, '#34d399');
    gemGrad.addColorStop(1, '#059669');
    ctx.fillStyle = gemGrad;
    ctx.strokeStyle = '#ecfdf5';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(22, -6);
    ctx.lineTo(14, 22);
    ctx.lineTo(-14, 22);
    ctx.lineTo(-22, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner facet lines
    ctx.strokeStyle = 'rgba(236, 253, 245, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(22, -6);
    ctx.moveTo(0, -25);
    ctx.lineTo(-8, -6);
    ctx.lineTo(0, 22);
    ctx.moveTo(0, -25);
    ctx.lineTo(8, -6);
    ctx.lineTo(0, 22);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCelebrationBurst(
  ctx: CanvasRenderingContext2D,
  burst: DiscoveryBurst,
): void {
  const progress = clamp(burst.elapsed / burst.duration, 0, 1);
  const alpha = 1 - progress;
  const radius = 26 + progress * 48;

  ctx.save();
  ctx.translate(burst.x, burst.y);
  ctx.globalAlpha = alpha;

  // Soft bloom glow
  const bloom = ctx.createRadialGradient(0, 0, 6, 0, 0, radius * 1.15);
  bloom.addColorStop(0, 'rgba(94, 234, 212, 0.38)');
  bloom.addColorStop(0.6, 'rgba(255, 209, 102, 0.16)');
  bloom.addColorStop(1, 'rgba(94, 234, 212, 0)');
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#5eead4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.65, 0, Math.PI * 2);
  ctx.stroke();

  // Gentle rotating sparkles
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + progress * 0.85;
    const dist = 18 + progress * 38;
    ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#99f6e4';
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Calm floating label
  ctx.fillStyle = '#f1f9fc';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Found ${burst.label}!`, 0, -28 - progress * 22);

  ctx.restore();
}

function drawExplorerSubmarine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tilt: number,
  elapsedSeconds: number,
): void {
  const gentleFloat = Math.sin(elapsedSeconds * 1.7) * 3.5;
  ctx.save();
  ctx.translate(x, y + gentleFloat);
  ctx.rotate(tilt);
  ctx.scale(1.22, 1.22);

  // Soft headlight glow
  const glow = ctx.createRadialGradient(46, 2, 4, 96, 2, 85);
  glow.addColorStop(0, 'rgba(255, 232, 163, 0.32)');
  glow.addColorStop(1, 'rgba(255, 232, 163, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.moveTo(42, -6);
  ctx.lineTo(132, -32);
  ctx.lineTo(132, 36);
  ctx.lineTo(42, 10);
  ctx.closePath();
  ctx.fill();

  // Tail fin and propeller
  ctx.fillStyle = '#0e7490';
  ctx.beginPath();
  ctx.roundRect(-52, -10, 16, 20, 6);
  ctx.fill();

  ctx.fillStyle = '#5eead4';
  const propOffset = Math.sin(elapsedSeconds * 10) * 3;
  ctx.beginPath();
  ctx.ellipse(-55, propOffset * 0.2, 3, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top periscope / hatch dome
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(-14, -30, 28, 16, 8);
  ctx.fill();

  // Main submarine hull
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lower trim stripe
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(-30, 8, 60, 7, 4);
  ctx.fill();

  // Porthole window
  ctx.fillStyle = '#e0f2fe';
  ctx.strokeStyle = '#0b2942';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(14, -2, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Secondary small porthole
  ctx.beginPath();
  ctx.arc(-10, -2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders the calm underwater Ocean Explorer scene onto a 2D canvas.
 */
export function renderOceanScene(
  ctx: CanvasRenderingContext2D,
  scene: OceanSceneState,
  options: {
    isPlaying: boolean;
    isPracticing?: boolean;
    isPaused: boolean;
  },
): void {
  const bgGradient = ctx.createLinearGradient(0, 0, 0, SCENE_HEIGHT);
  bgGradient.addColorStop(0, '#165a7e');
  bgGradient.addColorStop(0.55, '#0e3c59');
  bgGradient.addColorStop(1, '#072236');
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);

  // Soft surface shimmer & gently swaying underwater light shafts
  const surfaceGlow = ctx.createLinearGradient(0, 0, 0, 36);
  surfaceGlow.addColorStop(0, 'rgba(186, 230, 253, 0.14)');
  surfaceGlow.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = surfaceGlow;
  ctx.fillRect(0, 0, SCENE_WIDTH, 36);

  ctx.save();
  ctx.fillStyle = 'rgba(186, 230, 253, 0.045)';
  for (let i = 0; i < 3; i += 1) {
    const swayOffset = Math.sin(scene.elapsedSeconds * 0.35 + i * 1.7) * 18;
    const startX = 110 + i * 230 + swayOffset;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX + 75, 0);
    ctx.lineTo(startX + 165, SCENE_HEIGHT);
    ctx.lineTo(startX + 45, SCENE_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle centre neutral guide line
  ctx.save();
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.16)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(32, CHARACTER_CENTER_Y);
  ctx.lineTo(SCENE_WIDTH - 32, CHARACTER_CENTER_Y);
  ctx.stroke();
  ctx.restore();

  // Distant ocean ridge silhouette for calm depth
  ctx.fillStyle = '#0a334a';
  ctx.beginPath();
  ctx.moveTo(0, SCENE_HEIGHT - 56);
  ctx.quadraticCurveTo(
    SCENE_WIDTH * 0.25,
    SCENE_HEIGHT - 84,
    SCENE_WIDTH * 0.55,
    SCENE_HEIGHT - 54,
  );
  ctx.quadraticCurveTo(
    SCENE_WIDTH * 0.8,
    SCENE_HEIGHT - 36,
    SCENE_WIDTH,
    SCENE_HEIGHT - 64,
  );
  ctx.lineTo(SCENE_WIDTH, SCENE_HEIGHT);
  ctx.lineTo(0, SCENE_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Gentle sea floor
  ctx.fillStyle = '#092e42';
  ctx.beginPath();
  ctx.moveTo(0, SCENE_HEIGHT - 32);
  ctx.quadraticCurveTo(
    SCENE_WIDTH * 0.3,
    SCENE_HEIGHT - 46,
    SCENE_WIDTH * 0.65,
    SCENE_HEIGHT - 28,
  );
  ctx.quadraticCurveTo(
    SCENE_WIDTH * 0.85,
    SCENE_HEIGHT - 18,
    SCENE_WIDTH,
    SCENE_HEIGHT - 30,
  );
  ctx.lineTo(SCENE_WIDTH, SCENE_HEIGHT);
  ctx.lineTo(0, SCENE_HEIGHT);
  ctx.closePath();
  ctx.fill();

  drawSeaPlants(ctx, scene.plants, scene.elapsedSeconds);

  for (const fish of scene.fish) {
    drawFish(ctx, fish, scene.elapsedSeconds);
  }

  // Rising background bubbles & calm submarine wake bubbles
  ctx.save();
  for (const bubble of scene.bubbles) {
    const wobbleX = Math.sin(scene.elapsedSeconds * 1.5 + bubble.wobblePhase) * 4;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.26)';
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bubble.x + wobbleX, bubble.y, bubble.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (const wake of scene.trailBubbles) {
    const wakeProgress = clamp(wake.elapsed / wake.duration, 0, 1);
    ctx.globalAlpha = (1 - wakeProgress) * 0.55;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(wake.x, wake.y, wake.radius * (1 + wakeProgress * 0.45), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  if (options.isPlaying) {
    for (const treasure of scene.treasures) {
      drawTreasureItem(ctx, treasure, scene.elapsedSeconds);
    }
    for (const burst of scene.celebrations) {
      drawCelebrationBurst(ctx, burst);
    }
  }

  drawExplorerSubmarine(
    ctx,
    CHARACTER_X,
    scene.characterY,
    scene.characterTilt,
    scene.elapsedSeconds,
  );

  if (options.isPaused) {
    ctx.fillStyle = 'rgba(5, 22, 36, 0.34)';
    ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  }
}
