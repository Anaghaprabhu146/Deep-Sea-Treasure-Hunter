import { useState, type ReactNode } from 'react';
import {
  CompassIllustration,
  CoralStarIllustration,
  DiverIllustration,
  PearlShellIllustration,
  SubmarineIllustration,
  TreasureChestIllustration,
} from './UnderwaterArt';
import './HowToPlayMap.css';

interface MapStop {
  stepNumber: number;
  id: string;
  shortTitle: string;
  title: string;
  badge: string;
  description: string;
  comfortTip: string;
  illustration: ReactNode;
}

const UNDERWATER_MAP_STOPS: readonly MapStop[] = [
  {
    stepNumber: 1,
    id: 'get-ready',
    shortTitle: 'Get Ready',
    title: '1. Get Ready Comfortably',
    badge: 'Starting Buoy',
    description:
      'Sit comfortably in your chair with relaxed shoulders and position yourself in front of the camera so your head and shoulders are clearly visible.',
    comfortTip:
      'Make sure the room lighting shines gently on your face and click Start Camera only when you feel ready.',
    illustration: <PearlShellIllustration className="how-map__art-svg" />,
  },
  {
    stepNumber: 2,
    id: 'calibrate',
    shortTitle: 'Calibrate',
    title: '2. Calibrate Your Resting Centre',
    badge: 'Calm Lagoon',
    description:
      'Look straight ahead comfortably, click Calibrate Neutral, and stay steady briefly until calibration reaches 100%. This teaches the game your personal neutral resting position.',
    comfortTip:
      'You can click Recalibrate Neutral anytime if you shift in your seat.',
    illustration: <CompassIllustration className="how-map__art-svg" />,
  },
  {
    stepNumber: 3,
    id: 'choose-adventure',
    shortTitle: 'Choose Mode',
    title: '3. Choose Your Underwater Adventure',
    badge: 'Coral Crossroads',
    description:
      'Pick Ocean Explorer for gentle Up & Down head nods with a yellow submarine, or Coral Explorer for gentle Left & Right head turns with a friendly scuba diver.',
    comfortTip:
      'Both modes begin with an untimed Gentle Practice stage whenever you want a warm-up.',
    illustration: (
      <div className="how-map__dual-art" aria-hidden="true">
        <SubmarineIllustration className="how-map__art-svg how-map__art-svg--small" />
        <DiverIllustration className="how-map__art-svg how-map__art-svg--small" />
      </div>
    ),
  },
  {
    stepNumber: 4,
    id: 'movement-guide',
    shortTitle: 'Movement Guide',
    title: '4. Follow the Gentle Movement Guide',
    badge: 'Current Path',
    description:
      'Use the on-screen movement indicator as a calm visual guide. Move smoothly within your comfortable range and return comfortably to Centre (Neutral) between turns or nods.',
    comfortTip:
      'Centre and Neutral both refer to your comfortable resting posture — never force big or fast movements.',
    illustration: <DiverIllustration className="how-map__art-svg" />,
  },
  {
    stepNumber: 5,
    id: 'discover-treasures',
    shortTitle: 'Discover',
    title: '5. Discover Underwater Treasures',
    badge: 'Sunken Reef',
    description:
      'Steer gently toward drifting starfish, glowing pearls, seashells, reef fish, and treasure chests to collect 8 calm discoveries in a session.',
    comfortTip:
      'There are zero countdown timers, zero collision penalties, and generous collection zones.',
    illustration: <TreasureChestIllustration className="how-map__art-svg" />,
  },
  {
    stepNumber: 6,
    id: 'pause-rest',
    shortTitle: 'Pause & Rest',
    title: '6. Pause & Rest Anytime',
    badge: 'Quiet Cove',
    description:
      'Click Pause anytime during practice or gameplay to freeze the scene and rest your neck and shoulders. Sound can also be toggled On or Off at the top.',
    comfortTip:
      'The adventure only resumes when you click Resume — take all the time you need.',
    illustration: <CoralStarIllustration className="how-map__art-svg" />,
  },
];

interface HowToPlayMapProps {
  isOpen: boolean;
  onClose: () => void;
  onStartAdventure: () => void;
  startLabel?: string;
}

/**
 * Interactive 6-stop illustrated underwater journey map explaining setup,
 * gentle movements, and rest controls without locking any stops.
 */
export function HowToPlayMap({
  isOpen,
  onClose,
  onStartAdventure,
  startLabel = 'Start Adventure',
}: HowToPlayMapProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!isOpen) {
    return null;
  }

  const activeStop = UNDERWATER_MAP_STOPS[activeIndex];

  return (
    <div
      className="how-map__backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-map-title"
    >
      <div className="how-map__modal">
        <header className="how-map__header">
          <div>
            <p className="how-map__eyebrow">Interactive Patient Guide</p>
            <h2 id="how-map-title" className="how-map__title">
              How to Play Underwater Map
            </h2>
            <p className="how-map__subtitle">
              Tap any underwater stop below to explore how the adventure works —
              or start whenever you feel ready.
            </p>
          </div>
          <button
            type="button"
            className="how-map__close-btn"
            onClick={onClose}
            aria-label="Close How to Play map"
          >
            ✕ Close
          </button>
        </header>

        <div className="how-map__journey" role="tablist" aria-label="Underwater journey stops">
          {/* Decorative sinuous reef path behind selectable buoys */}
          <svg
            className="how-map__path-svg"
            viewBox="0 0 900 130"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M55 72 Q 160 20, 260 68 T 470 62 T 680 74 T 845 58"
              fill="none"
              stroke="rgba(94, 234, 212, 0.4)"
              strokeWidth="4"
              strokeDasharray="10 10"
              strokeLinecap="round"
            />
            <circle cx="155" cy="36" r="5" fill="rgba(224,242,254,0.35)" />
            <circle cx="365" cy="86" r="6" fill="rgba(255,209,102,0.38)" />
            <circle cx="575" cy="34" r="5" fill="rgba(255,138,117,0.4)" />
            <circle cx="765" cy="84" r="6" fill="rgba(94,234,212,0.38)" />
          </svg>

          <div className="how-map__stops">
            {UNDERWATER_MAP_STOPS.map((stop, index) => {
              const isSelected = index === activeIndex;
              return (
                <button
                  key={stop.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`how-map__stop ${isSelected ? 'how-map__stop--active' : ''}`}
                  onClick={() => setActiveIndex(index)}
                >
                  <span className="how-map__stop-buoy">{stop.stepNumber}</span>
                  <span className="how-map__stop-label">{stop.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        <section
          className="how-map__detail"
          role="tabpanel"
          aria-live="polite"
        >
          <div className="how-map__detail-art">{activeStop.illustration}</div>
          <div className="how-map__detail-copy">
            <span className="how-map__detail-badge">{activeStop.badge}</span>
            <h3 className="how-map__detail-title">{activeStop.title}</h3>
            <p className="how-map__detail-desc">{activeStop.description}</p>
            <p className="how-map__detail-tip">
              <strong>Comfort tip:</strong> {activeStop.comfortTip}
            </p>
          </div>
        </section>

        <footer className="how-map__footer">
          <div className="how-map__nav-btns">
            <button
              type="button"
              className="how-map__nav-btn"
              onClick={() =>
                setActiveIndex((prev) =>
                  prev === 0 ? UNDERWATER_MAP_STOPS.length - 1 : prev - 1,
                )
              }
            >
              ← Previous Stop
            </button>
            <button
              type="button"
              className="how-map__nav-btn"
              onClick={() =>
                setActiveIndex((prev) =>
                  (prev + 1) % UNDERWATER_MAP_STOPS.length,
                )
              }
            >
              Next Stop →
            </button>
          </div>

          <button
            type="button"
            className="how-map__start-btn"
            onClick={onStartAdventure}
          >
            {startLabel}
          </button>
        </footer>
      </div>
    </div>
  );
}
