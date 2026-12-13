import type { ReactNode } from 'react';
import type { SessionRecord } from '../types/game';
import { formatDuration, formatSessionDateTime } from '../utils/sessionHistory';
import {
  CompassIllustration,
  DiverIllustration,
  SubmarineIllustration,
  TreasureChestIllustration,
} from './UnderwaterArt';
import './SessionReportCard.css';

interface SessionReportCardProps {
  record: SessionRecord;
  actions?: ReactNode;
}

/**
 * Friendly underwater-themed patient participation report for a completed
 * or early-exited session. Displays factual engagement data only.
 */
export function SessionReportCard({ record, actions }: SessionReportCardProps) {
  const isCompleted = record.status === 'completed';
  const isOcean = record.modeId === 'ocean-explorer';

  return (
    <section
      className={`session-report session-report--${isOcean ? 'starlight' : 'coral'}`}
      role="region"
      aria-label={`${record.modeTitle} session report`}
    >
      <div className="session-report__hero">
        <div className="session-report__emblem" aria-hidden="true">
          {isCompleted ? (
            <TreasureChestIllustration className="session-report__hero-svg" />
          ) : (
            <CompassIllustration className="session-report__hero-svg" />
          )}
        </div>

        <span
          className={`session-report__status-badge ${isCompleted ? 'session-report__status-badge--done' : 'session-report__status-badge--early'}`}
        >
          {isCompleted ? '✓ Completed' : 'Exited Early'}
        </span>

        <h2 className="session-report__title">
          {isCompleted ? 'Adventure Complete!' : 'Session Activity Summary'}
        </h2>
        <p className="session-report__date">
          {formatSessionDateTime(record.startedAt)}
        </p>
      </div>

      <div className="session-report__mode-banner">
        <div className="session-report__mode-art" aria-hidden="true">
          {isOcean ? (
            <SubmarineIllustration className="session-report__mode-svg" />
          ) : (
            <DiverIllustration className="session-report__mode-svg session-report__mode-svg--diver" />
          )}
        </div>
        <div className="session-report__mode-copy">
          <span className="session-report__label">Exercise Performed</span>
          <strong className="session-report__mode-name">
            {record.modeTitle}
          </strong>
          <span className="session-report__movement">
            Movement: {record.movementLabel}
          </span>
        </div>
      </div>

      <div className="session-report__stats">
        <div className="session-report__stat">
          <span className="session-report__stat-icon" aria-hidden="true">
            ⏱️
          </span>
          <span className="session-report__label">Total Session</span>
          <strong className="session-report__value">
            {formatDuration(record.totalDurationSeconds)}
          </strong>
        </div>

        <div className="session-report__stat">
          <span className="session-report__stat-icon" aria-hidden="true">
            🌊
          </span>
          <span className="session-report__label">Active Gameplay</span>
          <strong className="session-report__value">
            {formatDuration(record.activeDurationSeconds)}
          </strong>
        </div>

        <div className="session-report__stat">
          <span className="session-report__stat-icon" aria-hidden="true">
            ⏸️
          </span>
          <span className="session-report__label">Rest Time</span>
          <strong className="session-report__value">
            {formatDuration(record.restDurationSeconds)}
          </strong>
        </div>

        <div className="session-report__stat">
          <span className="session-report__stat-icon" aria-hidden="true">
            {isOcean ? '⭐' : '🐚'}
          </span>
          <span className="session-report__label">Discoveries</span>
          <strong className="session-report__value session-report__value--accent">
            {record.discoveredCount} of {record.totalAvailable}
          </strong>
        </div>
      </div>

      <div className="session-report__progress-row" aria-hidden="true">
        {Array.from({ length: record.totalAvailable }).map((_, index) => (
          <span
            key={index}
            className={`session-report__dot ${index < record.discoveredCount ? 'session-report__dot--found' : ''}`}
          />
        ))}
      </div>

      <p className="session-report__note">
        Participation and activity log only — not a clinical measurement.
      </p>

      {actions && <div className="session-report__actions">{actions}</div>}
    </section>
  );
}
