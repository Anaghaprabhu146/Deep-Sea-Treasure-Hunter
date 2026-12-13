import { useState } from 'react';
import { UnderwaterBackdrop } from '../components/UnderwaterArt';
import { CoralExplorerScreen } from '../screens/CoralExplorerScreen';
import { OceanExplorerScreen } from '../screens/OceanExplorerScreen';
import { SessionHistoryScreen } from '../screens/SessionHistoryScreen';
import { TrackingTestScreen } from '../screens/TrackingTestScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import type { GameModeId } from '../types/game';

type AppScreen = 'welcome' | GameModeId | 'tracking-test' | 'history';

/**
 * Root application shell.
 * Coordinates screen navigation while shared webcam tracking stays decoupled.
 */
export function App() {
  const [screen, setScreen] = useState<AppScreen>('welcome');

  let content = (
    <WelcomeScreen
      onSelectMode={(modeId) => setScreen(modeId)}
      onOpenHistory={() => setScreen('history')}
      onOpenTrackingTest={() => setScreen('tracking-test')}
    />
  );

  if (screen === 'coral-explorer') {
    content = (
      <CoralExplorerScreen
        onBack={() => setScreen('welcome')}
        onOpenHistory={() => setScreen('history')}
      />
    );
  } else if (screen === 'ocean-explorer') {
    content = (
      <OceanExplorerScreen
        onBack={() => setScreen('welcome')}
        onOpenHistory={() => setScreen('history')}
      />
    );
  } else if (screen === 'history') {
    content = <SessionHistoryScreen onBack={() => setScreen('welcome')} />;
  } else if (screen === 'tracking-test') {
    content = <TrackingTestScreen onBack={() => setScreen('welcome')} />;
  }

  return (
    <div className="app-shell">
      <UnderwaterBackdrop />
      <div className="app-shell__content">{content}</div>
    </div>
  );
}

export default App;
