import { useMemo, useState } from 'react';
import { SessionReportCard } from '../components/SessionReportCard';
import {
  DiverIllustration,
  SubmarineIllustration,
  TreasureChestIllustration,
} from '../components/UnderwaterArt';
import type { SessionRecord } from '../types/game';
import {
  formatDuration,
  formatSessionDateTime,
  loadSessionHistory,
} from '../utils/sessionHistory';
import './SessionHistoryScreen.css';

interface SessionHistoryScreenProps {
  onBack: () => void;
}

/**
 * Underwater-themed Session History log allowing patients to browse
 * previous adventures chronologically and inspect individual reports.
 */
export function SessionHistoryScreen({ onBack }: SessionHistoryScreenProps) {
  const [records] = useState<SessionRecord[]>(() => loadSessionHistory());
  const [selectedRecord, setSelectedRecord] = useState<SessionRecord | null>(
    null,
  );
  const [sortOrder, setSortOrder] = useState<'chronological' | 'newest'>(
    'chronological',
  );

  const displayedRecords = useMemo(() => {
    if (sortOrder === 'newest') {
      return [...records].reverse();
    }
    return records;
  }, [records, sortOrder]);

  if (selectedRecord) {
    return (
      <main className="history-screen history-screen--detail">
        <div className="history-screen__detail-wrap">
          <SessionReportCard
            record={selectedRecord}
            actions={
              <>
                <button
                  type="button"
                  className="history-screen__primary-btn"
                  onClick={() => setSelectedRecord(null)}
                >
                  ← Back to History
                </button>
                <button
                  type="button"
                  className="history-screen__secondary-btn"
                  onClick={onBack}
                >
                  ↩ Main Menu
                </button>
              </>
            }
          />
        </div>
      </main>
    );
  }

  return (
    <main className="history-screen">
      <div className="history-screen__container">
        <header className="history-screen__header">
          <div className="history-screen__title-group">
            <div className="history-screen__emblem" aria-hidden="true">
              <TreasureChestIllustration className="history-screen__emblem-svg" />
            </div>
            <div>
              <p className="history-screen__eyebrow">Deep Sea Treasure Hunter</p>
              <h1 className="history-screen__title">Session History</h1>
              <p className="history-screen__subtitle">
                Your recorded underwater exploration activities and discovery
                logs.
              </p>
            </div>
          </div>

          <div className="history-screen__header-actions">
            {records.length > 1 && (
              <button
                type="button"
                className="history-screen__secondary-btn"
                onClick={() =>
                  setSortOrder((prev) =>
                    prev === 'chronological' ? 'newest' : 'chronological',
                  )
                }
              >
                {sortOrder === 'chronological'
                  ? 'Order: Chronological ↑'
                  : 'Order: Newest First ↓'}
              </button>
            )}
            <button
              type="button"
              className="history-screen__secondary-btn"
              onClick={onBack}
            >
              ← Back to Menu
            </button>
          </div>
        </header>

        {displayedRecords.length === 0 ? (
          <section className="history-screen__empty">
            <SubmarineIllustration className="history-screen__empty-svg" />
            <h2 className="history-screen__empty-title">
              No Adventures Recorded Yet
            </h2>
            <p className="history-screen__empty-text">
              Begin an adventure in Ocean Explorer or Coral Explorer to record
              your first underwater session summary here.
            </p>
            <button
              type="button"
              className="history-screen__primary-btn"
              onClick={onBack}
            >
              ← Choose an Adventure
            </button>
          </section>
        ) : (
          <>
            <ul className="history-screen__list" aria-label="Previous sessions">
              {displayedRecords.map((record) => {
                const isOcean = record.modeId === 'ocean-explorer';
                const isCompleted = record.status === 'completed';

                return (
                  <li key={record.id}>
                    <button
                      type="button"
                      className={`history-item history-item--${isOcean ? 'starlight' : 'coral'}`}
                      onClick={() => setSelectedRecord(record)}
                    >
                      <div className="history-item__mode">
                        <div className="history-item__art" aria-hidden="true">
                          {isOcean ? (
                            <SubmarineIllustration className="history-item__svg" />
                          ) : (
                            <DiverIllustration className="history-item__svg history-item__svg--diver" />
                          )}
                        </div>
                        <div>
                          <span className="history-item__date">
                            {formatSessionDateTime(record.startedAt)}
                          </span>
                          <h2 className="history-item__title">
                            {record.modeTitle}
                          </h2>
                          <span className="history-item__movement">
                            {record.movementLabel}
                          </span>
                        </div>
                      </div>

                      <div className="history-item__metrics">
                        <div className="history-item__metric">
                          <span className="history-item__metric-label">
                            Total Time
                          </span>
                          <strong>
                            {formatDuration(record.totalDurationSeconds)}
                          </strong>
                        </div>
                        <div className="history-item__metric">
                          <span className="history-item__metric-label">
                            Active Time
                          </span>
                          <strong>
                            {formatDuration(record.activeDurationSeconds)}
                          </strong>
                        </div>
                        <div className="history-item__metric">
                          <span className="history-item__metric-label">
                            Discoveries
                          </span>
                          <strong>
                            {record.discoveredCount} of {record.totalAvailable}
                          </strong>
                        </div>
                      </div>

                      <div className="history-item__end">
                        <span
                          className={`history-item__badge ${isCompleted ? 'history-item__badge--done' : 'history-item__badge--early'}`}
                        >
                          {isCompleted ? '✓ Completed' : 'Exited Early'}
                        </span>
                        <span className="history-item__open">
                          Open Report →
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            <p className="history-screen__note">
              Saved locally in your browser. Contains activity summaries only —
              no webcam video or images are stored.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
