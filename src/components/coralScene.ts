/**
 * Pure horizontal movement math and calm coral reef canvas renderer for Coral Explorer.
 * Kept completely separate from horizontal neck tracking calculations.
 */

export const CORAL_SCENE_WIDTH = 800;
export const CORAL_SCENE_HEIGHT = 500;
export const DIVER_Y = 235;
export const DIVER_MIN_X = 105;
export const DIVER_CENTER_X = 400;
export const DIVER_MAX_X = 695;

export const COLLECTIBLE_DRIFT_SPEED = 44;
export const CORAL_COLLECTION_RADIUS_X = 72;
export const CORAL_COLLECTION_RADIUS_Y = 68;
export const TOTAL_CORAL_COLLECTIBLES = 8;

const HORIZONTAL_SMOOTHING_RATE = 5.5;
const COLLECTIBLE_SPACING_Y = 235;
const CELEBRATION_DURATION_SECONDS = 2.0;

export type CoralCollectibleKind = 'pearl' | 'shell' | 'fish' | 'coral-treasure';

export interface CoralCollectibleItem {
  id: string;
  kind: CoralCollectibleKind;
  label: string;
  x: number;
  y: number;
  collected: boolean;
  bobPhase: number;
}

export interface CoralDiscoveryBurst {
  x: number;
  y: number;
  elapsed: number;
  duration: number;
  label: string;
}

export interface CoralDiscoveryEvent {
  collectibleId: string;
  kind: CoralCollectibleKind;
  label: string;
  discoveredCount: number;
  totalCount: number;
}

export interface ReefBubble {
  x: number;
  y: number;
  radius: number;
  speed: number;
  wobblePhase: number;
}

export interface DiverBubble {
  x: number;
  y: number;
  radius: number;
  elapsed: number;
  duration: number;
}

export interface ReefFish {
  x: number;
  y: number;
  scale: number;
  speed: number;
  direction: 1 | -1;
  color: string;
}

export interface CoralFormation {
  x: number;
  kind: 'branch' | 'fan' | 'tubes';
  scale: number;
  color: string;
  accentColor: string;
}

export interface SeagrassTuft {
  x: number;
  height: number;
  blades: number;
  phase: number;
  color: string;
}

export interface CoralSceneState {
  diverX: number;
  diverLean: number;
  elapsedSeconds: number;
  bubbleCooldown: number;
  bubbles: ReefBubble[];
  diverBubbles: DiverBubble[];
  fish: ReefFish[];
  corals: CoralFormation[];
  seagrass: SeagrassTuft[];
  collectibles: CoralCollectibleItem[];
  celebrations: CoralDiscoveryBurst[];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Maps normalized horizontal head movement [-1, +1] to a safe horizontal canvas position.
 * -1 moves gently left; +1 moves gently right; 0 returns smoothly to centre.
 */
export function computeTargetDiverX(normalizedMovement: number): number {
  const clamped = clamp(normalizedMovement, -1, 1);
  const maxTravel = DIVER_CENTER_X - DIVER_MIN_X;
  return clamp(DIVER_CENTER_X + clamped * maxTravel, DIVER_MIN_X, DIVER_MAX_X);
}

/**
 * Smoothly interpolates the diver horizontally using frame-rate-independent damping.
 */
export function stepDiverPosition(
  currentX: number,
  targetX: number,
  dtSeconds: number,
): number {
  const safeDt = clamp(dtSeconds, 0, 0.1);
  const factor = 1 - Math.exp(-HORIZONTAL_SMOOTHING_RATE * safeDt);
  return clamp(
    currentX + (targetX - currentX) * factor,
    DIVER_MIN_X,
    DIVER_MAX_X,
  );
}

/**
 * Checks whether the scuba diver is inside a collectible's generous elliptical discovery zone.
 */
export function isWithinCoralCollectionZone(
  diverX: number,
  diverY: number,
  itemX: number,
  itemY: number,
): boolean {
  const dx = (diverX - itemX) / CORAL_COLLECTION_RADIUS_X;
  const dy = (diverY - itemY) / CORAL_COLLECTION_RADIUS_Y;
  return dx * dx + dy * dy <= 1;
}

function createInitialCollectibles(): CoralCollectibleItem[] {
  return [
    {
      id: 'coral-item-1',
      kind: 'pearl',
      label: 'a glowing pearl',
      x: 205,
      y: -35,
      collected: false,
      bobPhase: 0.2,
    },
    {
      id: 'coral-item-2',
      kind: 'shell',
      label: 'a colorful seashell',
      x: 595,
      y: -35 - COLLECTIBLE_SPACING_Y,
      collected: false,
      bobPhase: 1.1,
    },
    {
      id: 'coral-item-3',
      kind: 'fish',
      label: 'a friendly reef fish',
      x: 175,
      y: -35 - COLLECTIBLE_SPACING_Y * 2,
      collected: false,
      bobPhase: 2.0,
    },
    {
      id: 'coral-item-4',
      kind: 'coral-treasure',
      label: 'a coral treasure',
      x: 625,
      y: -35 - COLLECTIBLE_SPACING_Y * 3,
      collected: false,
      bobPhase: 2.8,
    },
    {
      id: 'coral-item-5',
      kind: 'pearl',
      label: 'a glowing pearl',
      x: 225,
      y: -35 - COLLECTIBLE_SPACING_Y * 4,
      collected: false,
      bobPhase: 3.6,
    },
    {
      id: 'coral-item-6',
      kind: 'shell',
      label: 'a colorful seashell',
      x: 575,
      y: -35 - COLLECTIBLE_SPACING_Y * 5,
      collected: false,
      bobPhase: 4.4,
    },
    {
      id: 'coral-item-7',
      kind: 'fish',
      label: 'a friendly reef fish',
      x: 185,
      y: -35 - COLLECTIBLE_SPACING_Y * 6,
      collected: false,
      bobPhase: 5.2,
    },
    {
      id: 'coral-item-8',
      kind: 'coral-treasure',
      label: 'a coral treasure',
      x: 615,
      y: -35 - COLLECTIBLE_SPACING_Y * 7,
      collected: false,
      bobPhase: 6.0,
    },
  ];
}

export function createInitialCoralSceneState(): CoralSceneState {
  return {
    diverX: DIVER_CENTER_X,
    diverLean: 0,
    elapsedSeconds: 0,
    bubbleCooldown: 0,
    bubbles: [
      { x: 90, y: 360, radius: 4, speed: 15, wobblePhase: 0.3 },
      { x: 210, y: 440, radius: 5.5, speed: 17, wobblePhase: 1.4 },
      { x: 340, y: 290, radius: 3.8, speed: 14, wobblePhase: 2.2 },
      { x: 480, y: 410, radius: 5, speed: 18, wobblePhase: 0.8 },
      { x: 605, y: 210, radius: 4.5, speed: 16, wobblePhase: 2.9 },
      { x: 715, y: 350, radius: 5.5, speed: 19, wobblePhase: 3.7 },
    ],
    diverBubbles: [],
    fish: [
      { x: 640, y: 120, scale: 0.85, speed: 20, direction: -1, color: '#7dd3fc' },
      { x: 160, y: 165, scale: 0.72, speed: 16, direction: 1, color: '#fde68a' },
      { x: 520, y: 325, scale: 0.8, speed: 18, direction: -1, color: '#fda4af' },
      { x: 280, y: 350, scale: 0.68, speed: 15, direction: 1, color: '#99f6e4' },
    ],
    corals: [
      { x: 78, kind: 'branch', scale: 1.0, color: '#ff8a75', accentColor: '#ffd6cc' },
      { x: 195, kind: 'tubes', scale: 0.9, color: '#fbbf24', accentColor: '#fef3c7' },
      { x: 325, kind: 'fan', scale: 0.95, color: '#f472b6', accentColor: '#fbcfe8' },
      { x: 475, kind: 'branch', scale: 0.92, color: '#fb7185', accentColor: '#ffe4e6' },
      { x: 605, kind: 'tubes', scale: 1.0, color: '#2dd4bf', accentColor: '#ccfbf1' },
      { x: 720, kind: 'fan', scale: 1.05, color: '#ff8a75', accentColor: '#fed7aa' },
    ],
    seagrass: [
      { x: 135, height: 74, blades: 3, phase: 0.5, color: '#1f8a85' },
      { x: 265, height: 64, blades: 2, phase: 1.6, color: '#176b6d' },
      { x: 400, height: 70, blades: 3, phase: 2.1, color: '#1f8a85' },
      { x: 545, height: 68, blades: 2, phase: 0.9, color: '#176b6d' },
      { x: 665, height: 78, blades: 3, phase: 2.8, color: '#1f8a85' },
    ],
    collectibles: createInitialCollectibles(),
    celebrations: [],
  };
}

/**
 * Advances ambient coral reef elements and diver horizontal position for one frame.
 */
export function advanceCoralScene(
  scene: CoralSceneState,
  dtSeconds: number,
  options: {
    isPlaying: boolean;
    isPracticing?: boolean;
    isPaused: boolean;
    isLandmarksLost: boolean;
    normalizedMovement: number;
  },
): CoralDiscoveryEvent[] {
  const safeDt = clamp(dtSeconds, 0, 0.1);
  if (options.isPaused) {
    return [];
  }

  scene.elapsedSeconds += safeDt;

  for (const bubble of scene.bubbles) {
    bubble.y -= bubble.speed * safeDt;
    if (bubble.y < -12) {
      bubble.y = CORAL_SCENE_HEIGHT + 12;
    }
  }

  for (const fish of scene.fish) {
    fish.x += fish.speed * fish.direction * safeDt;
    if (fish.direction === -1 && fish.x < -55) {
      fish.x = CORAL_SCENE_WIDTH + 55;
    } else if (fish.direction === 1 && fish.x > CORAL_SCENE_WIDTH + 55) {
      fish.x = -55;
    }
  }

  const isDiverActive = options.isPlaying || Boolean(options.isPracticing);
  let targetX = scene.diverX;
  if (!isDiverActive) {
    targetX = DIVER_CENTER_X;
  } else if (!options.isLandmarksLost) {
    targetX = computeTargetDiverX(options.normalizedMovement);
  }

  const nextX = stepDiverPosition(scene.diverX, targetX, safeDt);
  const velocityX = safeDt > 0 ? (nextX - scene.diverX) / safeDt : 0;
  const velocityLean = clamp(velocityX * 0.0008, -0.14, 0.14);
  const positionLean = clamp((nextX - DIVER_CENTER_X) * 0.0002, -0.06, 0.06);
  const idleSway = Math.sin(scene.elapsedSeconds * 1.2) * 0.015;
  const targetLean = clamp(velocityLean + positionLean + idleSway, -0.2, 0.2);
  const leanFactor = 1 - Math.exp(-8 * safeDt);

  scene.diverX = nextX;
  scene.diverLean += (targetLean - scene.diverLean) * leanFactor;

  // Gentle scuba mask bubbles rising slowly from the diver
  scene.bubbleCooldown -= safeDt;
  if (scene.bubbleCooldown <= 0) {
    scene.bubbleCooldown = 0.55;
    scene.diverBubbles.push({
      x: scene.diverX + 6,
      y: DIVER_Y - 22,
      radius: 3.4,
      elapsed: 0,
      duration: 1.6,
    });
  }
  scene.diverBubbles = scene.diverBubbles
    .map((bubble) => ({
      ...bubble,
      x: bubble.x + Math.sin(scene.elapsedSeconds * 2.5 + bubble.y * 0.05) * 8 * safeDt,
      y: bubble.y - 26 * safeDt,
      elapsed: bubble.elapsed + safeDt,
    }))
    .filter((bubble) => bubble.elapsed < bubble.duration);

  // Advance active discovery celebration glows
  scene.celebrations = scene.celebrations
    .map((burst) => ({ ...burst, elapsed: burst.elapsed + safeDt }))
    .filter((burst) => burst.elapsed < burst.duration);

  if (!options.isPlaying) {
    return [];
  }

  const discoveries: CoralDiscoveryEvent[] = [];
  let minUncollectedY = -120;
  for (const item of scene.collectibles) {
    if (!item.collected && item.y < minUncollectedY) {
      minUncollectedY = item.y;
    }
  }

  for (const item of scene.collectibles) {
    if (item.collected) {
      continue;
    }

    item.y += COLLECTIBLE_DRIFT_SPEED * safeDt;

    if (isWithinCoralCollectionZone(scene.diverX, DIVER_Y, item.x, item.y)) {
      item.collected = true;
      const discoveredCount = scene.collectibles.filter(
        (entry) => entry.collected,
      ).length;

      scene.celebrations.push({
        x: item.x,
        y: item.y,
        elapsed: 0,
        duration: CELEBRATION_DURATION_SECONDS,
        label: item.label,
      });

      discoveries.push({
        collectibleId: item.id,
        kind: item.kind,
        label: item.label,
        discoveredCount,
        totalCount: scene.collectibles.length,
      });
      continue;
    }

    // Gently recycle uncollected items above the reef with zero penalty
    if (item.y > CORAL_SCENE_HEIGHT + 55) {
      minUncollectedY -= COLLECTIBLE_SPACING_Y;
      item.y = minUncollectedY;
    }
  }

  return discoveries;
}

function drawSeagrass(
  ctx: CanvasRenderingContext2D,
  tufts: readonly SeagrassTuft[],
  elapsedSeconds: number,
): void {
  for (const tuft of tufts) {
    for (let i = 0; i < tuft.blades; i += 1) {
      const offsetX = (i - (tuft.blades - 1) / 2) * 12;
      const sway = Math.sin(elapsedSeconds * 1.15 + tuft.phase + i * 0.6) * 7;
      const baseX = tuft.x + offsetX;
      const baseY = CORAL_SCENE_HEIGHT - 24;
      const tipY = baseY - tuft.height + i * 8;

      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(
        baseX + sway * 0.5,
        (baseY + tipY) / 2,
        baseX + sway,
        tipY,
      );
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = tuft.color;
      ctx.stroke();
    }
  }
}

function drawCoralFormation(
  ctx: CanvasRenderingContext2D,
  coral: CoralFormation,
  elapsedSeconds: number,
): void {
  const sway = Math.sin(elapsedSeconds * 0.9 + coral.x * 0.02) * 2;
  ctx.save();
  ctx.translate(coral.x, CORAL_SCENE_HEIGHT - 26);
  ctx.scale(coral.scale, coral.scale);

  if (coral.kind === 'branch') {
    ctx.strokeStyle = coral.color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 10;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sway * 0.4, -38);
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(-18, -28, -22 + sway, -54);
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(16, -34, 20 + sway, -58);
    ctx.moveTo(-10 + sway * 0.5, -36);
    ctx.lineTo(-4 + sway, -64);
    ctx.stroke();

    ctx.fillStyle = coral.accentColor;
    for (const [tx, ty] of [
      [-22 + sway, -54],
      [20 + sway, -58],
      [-4 + sway, -64],
      [sway * 0.4, -38],
    ]) {
      ctx.beginPath();
      ctx.arc(tx, ty, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (coral.kind === 'fan') {
    ctx.fillStyle = coral.color;
    ctx.strokeStyle = coral.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-36, -12, -32, -56, sway, -62);
    ctx.bezierCurveTo(32, -56, 36, -12, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    for (const dx of [-14, 0, 14]) {
      ctx.moveTo(0, 0);
      ctx.lineTo(dx + sway * 0.6, -50);
    }
    ctx.stroke();
  } else {
    // Tube coral cluster
    for (const [dx, h] of [
      [-15, 42],
      [0, 58],
      [15, 48],
    ]) {
      ctx.fillStyle = coral.color;
      ctx.beginPath();
      ctx.roundRect(dx - 7, -h, 14, h + 4, 6);
      ctx.fill();

      ctx.fillStyle = coral.accentColor;
      ctx.beginPath();
      ctx.ellipse(dx, -h + 2, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawReefFish(
  ctx: CanvasRenderingContext2D,
  fish: ReefFish,
  elapsedSeconds: number,
): void {
  const bob = Math.sin(elapsedSeconds * 1.6 + fish.x * 0.02) * 3;
  ctx.save();
  ctx.translate(fish.x, fish.y + bob);
  ctx.scale(-fish.direction * fish.scale, fish.scale);
  ctx.globalAlpha = 0.8;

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

function drawScubaDiver(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lean: number,
  elapsedSeconds: number,
): void {
  const floatY = Math.sin(elapsedSeconds * 1.8) * 4;
  const kickA = Math.sin(elapsedSeconds * 3.6) * 5;
  const kickB = -kickA;

  ctx.save();
  ctx.translate(x, y + floatY);
  ctx.rotate(lean);
  ctx.scale(1.18, 1.18);

  // Soft visibility halo behind diver
  const halo = ctx.createRadialGradient(0, 0, 12, 0, 0, 72);
  halo.addColorStop(0, 'rgba(94, 234, 212, 0.24)');
  halo.addColorStop(1, 'rgba(94, 234, 212, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 72, 0, Math.PI * 2);
  ctx.fill();

  // Scuba tank on back
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-16, -24, 32, 16, 7);
  ctx.fill();
  ctx.stroke();

  // Flippers (gentle alternating flutter kick)
  ctx.fillStyle = '#ff8a75';
  ctx.beginPath();
  ctx.ellipse(-16, 44 + kickA * 0.4, 10, 15, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(16, 44 + kickB * 0.4, 10, 15, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 14);
  ctx.lineTo(-14, 34 + kickA * 0.35);
  ctx.moveTo(9, 14);
  ctx.lineTo(14, 34 + kickB * 0.35);
  ctx.stroke();

  // Diver torso wetsuit
  ctx.fillStyle = '#0284c7';
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-20, -14, 40, 34, 14);
  ctx.fill();
  ctx.stroke();

  // Chest stripe
  ctx.fillStyle = '#5eead4';
  ctx.beginPath();
  ctx.roundRect(-14, -2, 28, 7, 3.5);
  ctx.fill();

  // Friendly arms out slightly for balance
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-18, -4);
  ctx.quadraticCurveTo(-34, 4, -36, 16);
  ctx.moveTo(18, -4);
  ctx.quadraticCurveTo(34, 4, 36, 16);
  ctx.stroke();

  // Head & dive hood
  ctx.fillStyle = '#fde68a';
  ctx.strokeStyle = '#0b2942';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -28, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Dive mask goggles
  ctx.fillStyle = '#e0f2fe';
  ctx.strokeStyle = '#0e7490';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-13, -36, 26, 13, 6);
  ctx.fill();
  ctx.stroke();

  // Friendly eyes inside mask
  ctx.fillStyle = '#061826';
  ctx.beginPath();
  ctx.arc(-5, -30, 2.2, 0, Math.PI * 2);
  ctx.arc(5, -30, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Regulator mouthpiece
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(0, -19, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCoralCollectible(
  ctx: CanvasRenderingContext2D,
  item: CoralCollectibleItem,
  elapsedSeconds: number,
): void {
  if (
    item.collected ||
    item.y < -60 ||
    item.y > CORAL_SCENE_HEIGHT + 60
  ) {
    return;
  }

  const swayX = Math.sin(elapsedSeconds * 1.9 + item.bobPhase) * 6;
  const x = item.x + swayX;
  const y = item.y;

  ctx.save();
  ctx.translate(x, y);

  // Soft distinct glow halo
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 42);
  halo.addColorStop(0, 'rgba(255, 244, 180, 0.42)');
  halo.addColorStop(1, 'rgba(255, 244, 180, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fill();

  if (item.kind === 'pearl') {
    ctx.fillStyle = '#0f3f5c';
    ctx.strokeStyle = '#99f6e4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 11, 22, 9, 0, 0, Math.PI);
    ctx.fill();
    ctx.stroke();

    const pearlGrad = ctx.createRadialGradient(-7, -8, 3, 0, -2, 22);
    pearlGrad.addColorStop(0, '#ffffff');
    pearlGrad.addColorStop(0.65, '#e0f2fe');
    pearlGrad.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = pearlGrad;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -2, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-6, -8, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'shell') {
    ctx.fillStyle = '#ff9e8a';
    ctx.strokeStyle = '#fff1e6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 19);
    ctx.bezierCurveTo(-26, 11, -26, -17, 0, -23);
    ctx.bezierCurveTo(26, -17, 26, 11, 0, 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 241, 230, 0.72)';
    ctx.lineWidth = 2;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(dx, -16);
      ctx.stroke();
    }

    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(0, 5, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'fish') {
    // Friendly golden-coral reef fish collectible
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff8a75';
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(31, -11);
    ctx.lineTo(31, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Friendly stripe and eye
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.roundRect(-2, -11, 6, 22, 3);
    ctx.fill();

    ctx.fillStyle = '#061826';
    ctx.beginPath();
    ctx.arc(-10, -3, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Coral treasure star/cluster
    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = '#fdf2f8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const spikes = 5;
    for (let i = 0; i < spikes * 2; i += 1) {
      const radius = i % 2 === 0 ? 23 : 11;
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

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCoralCelebrationBurst(
  ctx: CanvasRenderingContext2D,
  burst: CoralDiscoveryBurst,
): void {
  const progress = clamp(burst.elapsed / burst.duration, 0, 1);
  const alpha = 1 - progress;
  const radius = 26 + progress * 46;

  ctx.save();
  ctx.translate(burst.x, burst.y);
  ctx.globalAlpha = alpha;

  const bloom = ctx.createRadialGradient(0, 0, 6, 0, 0, radius * 1.15);
  bloom.addColorStop(0, 'rgba(94, 234, 212, 0.38)');
  bloom.addColorStop(0.6, 'rgba(255, 138, 117, 0.18)');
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

  ctx.strokeStyle = '#ff8a75';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.65, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + progress * 0.85;
    const dist = 18 + progress * 36;
    ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#99f6e4';
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f1f9fc';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Found ${burst.label}!`, 0, -28 - progress * 22);

  ctx.restore();
}

/**
 * Renders the calm underwater Coral Explorer reef scene onto a 2D canvas.
 */
export function renderCoralScene(
  ctx: CanvasRenderingContext2D,
  scene: CoralSceneState,
  options: {
    isPlaying: boolean;
    isPracticing?: boolean;
    isPaused: boolean;
  },
): void {
  const bgGradient = ctx.createLinearGradient(0, 0, 0, CORAL_SCENE_HEIGHT);
  bgGradient.addColorStop(0, '#1a6d8e');
  bgGradient.addColorStop(0.55, '#104868');
  bgGradient.addColorStop(1, '#08273e');
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, CORAL_SCENE_WIDTH, CORAL_SCENE_HEIGHT);

  // Soft surface shimmer & swaying sunlight rays
  const surfaceGlow = ctx.createLinearGradient(0, 0, 0, 36);
  surfaceGlow.addColorStop(0, 'rgba(186, 230, 253, 0.16)');
  surfaceGlow.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = surfaceGlow;
  ctx.fillRect(0, 0, CORAL_SCENE_WIDTH, 36);

  ctx.save();
  ctx.fillStyle = 'rgba(186, 230, 253, 0.05)';
  for (let i = 0; i < 3; i += 1) {
    const swayOffset = Math.sin(scene.elapsedSeconds * 0.35 + i * 1.6) * 18;
    const startX = 115 + i * 235 + swayOffset;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX + 75, 0);
    ctx.lineTo(startX + 160, CORAL_SCENE_HEIGHT);
    ctx.lineTo(startX + 45, CORAL_SCENE_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle vertical centre guide line
  ctx.save();
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.16)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(DIVER_CENTER_X, 34);
  ctx.lineTo(DIVER_CENTER_X, CORAL_SCENE_HEIGHT - 96);
  ctx.stroke();
  ctx.restore();

  // Distant reef ridge
  ctx.fillStyle = '#0b3650';
  ctx.beginPath();
  ctx.moveTo(0, CORAL_SCENE_HEIGHT - 54);
  ctx.quadraticCurveTo(
    CORAL_SCENE_WIDTH * 0.3,
    CORAL_SCENE_HEIGHT - 84,
    CORAL_SCENE_WIDTH * 0.65,
    CORAL_SCENE_HEIGHT - 52,
  );
  ctx.quadraticCurveTo(
    CORAL_SCENE_WIDTH * 0.85,
    CORAL_SCENE_HEIGHT - 36,
    CORAL_SCENE_WIDTH,
    CORAL_SCENE_HEIGHT - 60,
  );
  ctx.lineTo(CORAL_SCENE_WIDTH, CORAL_SCENE_HEIGHT);
  ctx.lineTo(0, CORAL_SCENE_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Sandy reef floor
  ctx.fillStyle = '#0f3d56';
  ctx.beginPath();
  ctx.moveTo(0, CORAL_SCENE_HEIGHT - 30);
  ctx.quadraticCurveTo(
    CORAL_SCENE_WIDTH * 0.32,
    CORAL_SCENE_HEIGHT - 44,
    CORAL_SCENE_WIDTH * 0.68,
    CORAL_SCENE_HEIGHT - 26,
  );
  ctx.quadraticCurveTo(
    CORAL_SCENE_WIDTH * 0.88,
    CORAL_SCENE_HEIGHT - 18,
    CORAL_SCENE_WIDTH,
    CORAL_SCENE_HEIGHT - 30,
  );
  ctx.lineTo(CORAL_SCENE_WIDTH, CORAL_SCENE_HEIGHT);
  ctx.lineTo(0, CORAL_SCENE_HEIGHT);
  ctx.closePath();
  ctx.fill();

  drawSeagrass(ctx, scene.seagrass, scene.elapsedSeconds);

  for (const coral of scene.corals) {
    drawCoralFormation(ctx, coral, scene.elapsedSeconds);
  }

  for (const fish of scene.fish) {
    drawReefFish(ctx, fish, scene.elapsedSeconds);
  }

  // Rising reef bubbles & diver scuba bubbles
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
  for (const dBubble of scene.diverBubbles) {
    const progress = clamp(dBubble.elapsed / dBubble.duration, 0, 1);
    ctx.globalAlpha = (1 - progress) * 0.7;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.68)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(
      dBubble.x,
      dBubble.y,
      dBubble.radius * (1 + progress * 0.4),
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  if (options.isPlaying) {
    for (const item of scene.collectibles) {
      drawCoralCollectible(ctx, item, scene.elapsedSeconds);
    }
    for (const burst of scene.celebrations) {
      drawCoralCelebrationBurst(ctx, burst);
    }
  }

  drawScubaDiver(
    ctx,
    scene.diverX,
    DIVER_Y,
    scene.diverLean,
    scene.elapsedSeconds,
  );

  if (options.isPaused) {
    ctx.fillStyle = 'rgba(5, 22, 36, 0.34)';
    ctx.fillRect(0, 0, CORAL_SCENE_WIDTH, CORAL_SCENE_HEIGHT);
  }
}
