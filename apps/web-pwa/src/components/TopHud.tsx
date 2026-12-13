import React from 'react';
import { AlertTriangle, Home, Moon, Sun, Sunset, User } from 'lucide-react';
import type { DisplayTheme } from '@sg-navionics/core';
import type { AuthUser } from '../services/authClient';

interface TopHudProps {
  sogKn: number;
  cogDeg: number;
  unitSystem: 'nautical' | 'metric';
  effectiveDepthM: number;
  ukcMeters: number;
  theme: DisplayTheme;
  onCycleTheme: () => void;
  online: boolean;
  alertCount: number;
  hasDangerAlert: boolean;
  onOpenAlerts: () => void;
  user: AuthUser | null;
  onOpenAccount: () => void;
  rankBadge: string;
  rankLevel: number;
  onOpenLogbook: () => void;
  onOpenMenu: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  sogKn,
  cogDeg,
  unitSystem,
  effectiveDepthM,
  ukcMeters,
  theme,
  onCycleTheme,
  online,
  alertCount,
  hasDangerAlert,
  onOpenAlerts,
  user,
  onOpenAccount,
  rankBadge,
  rankLevel,
  onOpenLogbook,
  onOpenMenu,
}) => {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = dirs[Math.round(((cogDeg % 360) / 45)) % 8];

  return (
    <header className="top-pill">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button className="icon-pill-btn" onClick={onOpenMenu} title="Back to Front Menu">
          <Home size={14} />
        </button>

        <div className="pill-group">
          <span
            className="status-dot"
            style={{ background: online ? 'var(--safe)' : 'var(--warn)' }}
            title={online ? 'Online' : 'Offline Mode'}
          />
          <div className="stat-chip">
            <span className="stat-chip-val">
              {unitSystem === 'metric' ? (sogKn * 1.852).toFixed(1) : sogKn.toFixed(1)}
            </span>
            <span className="stat-chip-label">{unitSystem === 'metric' ? 'KM/H' : 'KN'}</span>
          </div>
          <div className="divider-v" />
          <div className="stat-chip desktop-only">
            <span className="stat-chip-val">{String(Math.round(cogDeg)).padStart(3, '0')}°</span>
            <span className="stat-chip-label">{cardinal}</span>
          </div>
          <div className="divider-v desktop-only" />
          <div className="stat-chip">
            <span
              className="stat-chip-val"
              style={{ color: ukcMeters < 1.0 ? 'var(--danger)' : 'var(--accent)' }}
            >
              {effectiveDepthM.toFixed(1)}m
            </span>
            <span className="stat-chip-label">DEP</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          className="icon-pill-btn"
          onClick={onOpenLogbook}
          title="Open Captain's Logbook (Quests, Sea Stamps & Vessel Dex)"
          style={{ borderColor: 'rgba(245,158,11,0.55)' }}
        >
          <span>{rankBadge}</span>
          <span>Lv.{rankLevel}</span>
        </button>

        {alertCount > 0 && (
          <button
            className={`icon-pill-btn ${hasDangerAlert ? 'alert-danger' : 'alert-warn'}`}
            onClick={onOpenAlerts}
            title="View Active Marine & Weather Alerts"
          >
            <AlertTriangle size={14} />
            <span>{alertCount}</span>
          </button>
        )}

        <button className="icon-pill-btn" onClick={onCycleTheme} title="Switch Day / Dusk / Night">
          {theme === 'day' && <Sun size={15} />}
          {theme === 'dusk' && <Sunset size={15} />}
          {theme === 'night' && <Moon size={15} />}
        </button>

        <button
          className="icon-pill-btn"
          onClick={onOpenAccount}
          title={user ? `Signed in as ${user.username}` : 'Sign In / Cloud Sync'}
          style={user ? { borderColor: 'var(--accent)' } : undefined}
        >
          <User size={14} color={user ? 'var(--accent)' : undefined} />
          <span className="desktop-only">{user ? user.username.slice(0, 10) : 'Sign In'}</span>
        </button>
      </div>
    </header>
  );
};
