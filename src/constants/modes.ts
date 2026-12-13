import type { GameModeInfo } from '../types/game';

/**
 * Metadata for the two independent rehabilitation modes.
 */
export const GAME_MODES: readonly GameModeInfo[] = [
  {
    id: 'ocean-explorer',
    title: 'Ocean Explorer',
    subtitle: 'Vertical Neck Movement',
    axis: 'vertical',
    movementLabel: 'Gentle Up & Down nods',
    description:
      'Guide your yellow submarine through calm ocean currents with easy up and down neck movements to discover starfish, glowing pearls, shells, treasure chests, and ocean gems.',
    treasuresLabel: 'Starfish, Pearls, Shells & Chests',
    accentVariant: 'starlight',
  },
  {
    id: 'coral-explorer',
    title: 'Coral Explorer',
    subtitle: 'Horizontal Neck Rotation',
    axis: 'horizontal',
    movementLabel: 'Gentle Left & Right turns',
    description:
      'Swim smoothly across the sunlit coral reef with comfortable left and right neck turns to gather glowing pearls, seashells, reef fish, and coral treasures.',
    treasuresLabel: 'Pearls, Shells, Reef Fish & Coral',
    accentVariant: 'coral',
  },
];
