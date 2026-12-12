import React, { useMemo } from 'react';
import {
  computeTideCurve,
  computeTideHeight,
  findTideExtremes,
  SINGAPORE_TIDE_STATIONS,
} from '@sg-navionics/core';

interface BottomTimelineProps {
  stationId: string;
  onChangeStation: (id: string) => void;
  offsetHours: number;
  onChangeOffsetHours: (h: number) => void;
  baseTimeMs: number;
}

export const BottomTimeline: React.FC<BottomTimelineProps> = ({
  stationId,
  onChangeStation,
  offsetHours,
  onChangeOffsetHours,
  baseTimeMs,
}) => {
  const station = SINGAPORE_TIDE_STATIONS.find((s) => s.id === stationId) ?? SINGAPORE_TIDE_STATIONS[0];
  const activeTimeMs = baseTimeMs + offsetHours * 3600000;

  const { curve, extremes, currentHeight } = useMemo(() => {
    const c = computeTideCurve(station, baseTimeMs, 72, 60);
    const e = findTideExtremes(station, activeTimeMs, 14);
    const h = computeTideHeight(station, activeTimeMs);
    return { curve: c, extremes: e, currentHeight: h };
  }, [station, baseTimeMs, activeTimeMs]);

  // Build inline SVG sparkline path for the 72h tide curve
  const svgPath = useMemo(() => {
    const w = 420;
    const h = 34;
    const maxH = 3.5;
    return curve
      .map((pt, idx) => {
        const x = (idx / Math.max(1, curve.length - 1)) * w;
        const y = h - (pt.heightMeters / maxH) * (h - 4) - 2;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [curve]);

  const nextExtreme = extremes[0];
  const formattedTime = new Date(activeTimeMs).toLocaleString('en-SG', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <footer className="bottom-timeline">
      <div className="tide-summary">
        <select
          className="input-field"
          style={{ padding: '3px 6px', fontSize: 11, fontWeight: 700 }}
          value={station.id}
          onChange={(e) => onChangeStation(e.target.value)}
        >
          {SINGAPORE_TIDE_STATIONS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <div style={{ fontSize: 12, marginTop: 2 }}>
          Tide: <strong style={{ color: 'var(--accent)' }}>{currentHeight.toFixed(2)}m</strong>{' '}
          {nextExtreme && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              • Next {nextExtreme.type}{' '}
              {new Date(nextExtreme.timestamp).toLocaleTimeString('en-SG', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              })}{' '}
              ({nextExtreme.heightMeters.toFixed(1)}m)
            </span>
          )}
        </div>
      </div>

      <div className="tide-chart-wrap">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
          <span>
            72h Tide & Depth Simulation: <strong style={{ color: 'var(--text-primary)' }}>{formattedTime}</strong>{' '}
            {offsetHours === 0 ? '(NOW)' : `(+${offsetHours}h)`}
          </span>
          {offsetHours !== 0 && (
            <button
              className="btn"
              style={{ padding: '1px 6px', fontSize: 10 }}
              onClick={() => onChangeOffsetHours(0)}
            >
              Reset Now
            </button>
          )}
        </div>

        <svg viewBox="0 0 420 34" preserveAspectRatio="none" style={{ width: '100%', height: 28 }}>
          <path d={svgPath} fill="none" stroke="var(--accent)" strokeWidth="2" />
          <line
            x1={(offsetHours / 72) * 420}
            y1="0"
            x2={(offsetHours / 72) * 420}
            y2="34"
            stroke="#f43f5e"
            strokeWidth="2"
          />
        </svg>

        <input
          type="range"
          min={0}
          max={72}
          step={1}
          value={offsetHours}
          onChange={(e) => onChangeOffsetHours(Number(e.target.value))}
          className="time-slider"
        />
      </div>
    </footer>
  );
};
