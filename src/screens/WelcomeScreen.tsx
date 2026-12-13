import { useState } from 'react';
import { HowToPlayMap } from '../components/HowToPlayMap';
import { ModeCard } from '../components/ModeCard';
import {
  CoralStarIllustration,
  DiverIllustration,
  PearlShellIllustration,
  SubmarineIllustration,
  TreasureChestIllustration,
} from '../components/UnderwaterArt';
import { GAME_MODES } from '../constants/modes';
import type { GameModeId } from '../types/game';
import { loadSessionHistory } from '../utils/sessionHistory';
import './WelcomeScreen.css';

interface WelcomeScreenProps {
  onSelectMode: (modeId: GameModeId) => void;
  onOpenHistory: () => void;
  onOpenTrackingTest: () => void;
}

/**
 * Immersive full-screen underwater adventure title screen.
 */
export function WelcomeScreen({
  onSelectMode,
  onOpenHistory,
  onOpenTrackingTest,
}: WelcomeScreenProps) {
  const [selectedMode, setSelectedMode] = useState<GameModeId | null>(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [historyCount] = useState(() => loadSessionHistory().length);

  const activeMode = GAME_MODES.find((mode) => mode.id === selectedMode);

  const handleConfirmSelection = () => {
    if (activeMode) {
      onSelectMode(activeMode.id);
    }
  };

  const handleStartFromMap = () => {
    setIsMapOpen(false);
    if (activeMode) {
      onSelectMode(activeMode.id);
    }
  };

  return (
    <main className="welcome-screen">
      {/* Decorative underwater characters & treasures framing the ocean stage */}
      <div className="welcome-screen__scenery" aria-hidden="true">
        <div className="welcome-screen__float welcome-screen__float--sub">
          <SubmarineIllustration className="welcome-screen__scenery-sub" />
        </div>
        <div className="welcome-screen__float welcome-screen__float--diver">
          <DiverIllustration className="welcome-screen__scenery-diver" />
        </div>
        <div className="welcome-screen__float welcome-screen__float--shell">
          <PearlShellIllustration className="welcome-screen__scenery-prop" />
        </div>
        <div className="welcome-screen__float welcome-screen__float--chest">
          <TreasureChestIllustration className="welcome-screen__scenery-prop" />
        </div>
        <div className="welcome-screen__float welcome-screen__float--star">
          <CoralStarIllustration className="welcome-screen__scenery-prop" />
        </div>
      </div>

      <div className="welcome-screen__stage">
        <header className="welcome-screen__title-area">
          <p className="welcome-screen__eyebrow">Underwater Adventure</p>
          <h1 className="welcome-screen__title">Deep Sea Treasure Hunter</h1>
          <p className="welcome-screen__tagline">
            Explore the calm ocean with gentle head movements — take your time
            and collect hidden treasures.
          </p>
        </header>

        <section
          className="welcome-screen__modes"
          aria-label="Choose your adventure mode"
        >
          {GAME_MODES.map((mode) => (
            <ModeCard
              key={mode.id}
              mode={mode}
              isSelected={selectedMode === mode.id}
              onSelect={setSelectedMode}
            />
          ))}
        </section>

        <div className="welcome-screen__cta-row">
          <button
            type="button"
            className="welcome-screen__start-btn"
            onClick={handleConfirmSelection}
            disabled={!activeMode}
          >
            {activeMode ? `▶ Start ${activeMode.title}` : '▶ Start Adventure'}
          </button>

          <button
            type="button"
            className="welcome-screen__map-btn"
            onClick={() => setIsMapOpen(true)}
          >
            🗺️ How to Play
          </button>

          <button
            type="button"
            className="welcome-screen__history-btn"
            onClick={onOpenHistory}
          >
            📜 Session History{historyCount > 0 ? ` (${historyCount})` : ''}
          </button>
        </div>

        <p className="welcome-screen__prompt" aria-live="polite">
          {activeMode
            ? `${activeMode.title} ready — click Start to dive in!`
            : 'Tap Ocean Explorer or Coral Explorer above to begin'}
        </p>
      </div>

      <button
        type="button"
        className="welcome-screen__diag-link"
        onClick={onOpenTrackingTest}
      >
        Camera Setup Tool
      </button>

      <HowToPlayMap
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        onStartAdventure={handleStartFromMap}
        startLabel={
          activeMode ? `▶ Start ${activeMode.title}` : 'Choose a Mode'
        }
      />
    </main>
  );
}
