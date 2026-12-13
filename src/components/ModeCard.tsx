import type { GameModeInfo } from '../types/game';
import { DiverIllustration, SubmarineIllustration } from './UnderwaterArt';
import './ModeCard.css';

interface ModeCardProps {
  mode: GameModeInfo;
  isSelected: boolean;
  onSelect: (modeId: GameModeInfo['id']) => void;
}

/**
 * Compact, inviting adventure mode selector tile for the game entrance screen.
 */
export function ModeCard({ mode, isSelected, onSelect }: ModeCardProps) {
  const movementCue =
    mode.axis === 'vertical' ? '↕ Gentle Up & Down' : '↔ Gentle Left & Right';

  return (
    <button
      type="button"
      className={`mode-card mode-card--${mode.accentVariant} ${isSelected ? 'mode-card--selected' : ''}`}
      onClick={() => onSelect(mode.id)}
      aria-pressed={isSelected}
    >
      <div className="mode-card__art" aria-hidden="true">
        {mode.axis === 'vertical' ? (
          <SubmarineIllustration className="mode-card__svg" />
        ) : (
          <DiverIllustration className="mode-card__svg mode-card__svg--diver" />
        )}
      </div>

      <div className="mode-card__body">
        <h2 className="mode-card__title">{mode.title}</h2>
        <span className="mode-card__cue">{movementCue}</span>
      </div>

      <span className="mode-card__check" aria-hidden="true">
        {isSelected ? '✓' : ''}
      </span>
    </button>
  );
}
