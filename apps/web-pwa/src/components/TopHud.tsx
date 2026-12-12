import React from 'react';
import { Compass, Menu, Moon, Radio, Sun, Sunset, Watch, Wifi, WifiOff } from 'lucide-react';
import type { DisplayTheme } from '@sg-navionics/core';

interface TopHudProps {
  sogKn: number;
  cogDeg: number;
  effectiveDepthM: number;
  tideHeightM: number;
  ukcMeters: number;
  vtisSector: string;
  vtisVhf: string;
  theme: DisplayTheme;
  onCycleTheme: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  online: boolean;
  onOpenWearableModal: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  sogKn,
  cogDeg,
  effectiveDepthM,
  tideHeightM,
  ukcMeters,
  vtisSector,
  vtisVhf,
  theme,
  onCycleTheme,
  drawerOpen,
  onToggleDrawer,
  online,
  onOpenWearableModal,
}) => {
  return (
    <header className="top-hud">
      <div className="brand-pill">
        <button className="btn" onClick={onToggleDrawer} title="Toggle Layers & Tools">
          <Menu size={15} />
        </button>
        <Compass size={18} color="var(--accent)" />
        <span>SG-NAVIONICS</span>
        <span className="brand-badge">SG WATERS • PWA</span>
      </div>

      <div className="hud-metrics">
        <div className="metric-item">
          <span className="metric-label">SOG</span>
          <span className="metric-value">{sogKn.toFixed(1)} kn</span>
        </div>
        <div className="metric-item">
          <span className="metric-label">COG</span>
          <span className="metric-value">{String(Math.round(cogDeg)).padStart(3, '0')}°T</span>
        </div>
        <div className="metric-item">
          <span className="metric-label">EFF. DEPTH (TIDE)</span>
          <span className="metric-value" style={{ color: ukcMeters < 1.0 ? 'var(--danger)' : 'var(--accent)' }}>
            {effectiveDepthM.toFixed(1)}m <small style={{ fontWeight: 500, opacity: 0.8 }}>(+{tideHeightM.toFixed(1)}m)</small>
          </span>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <Radio size={10} style={{ display: 'inline', marginRight: 3 }} />
            {vtisSector}
          </span>
          <span className="metric-value" style={{ fontSize: 12 }}>{vtisVhf}</span>
        </div>
      </div>

      <div className="hud-actions">
        <span
          className="brand-badge"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            color: online ? '#10b981' : '#f59e0b',
            borderColor: online ? 'rgba(16,185,129,0.4)' : 'rgba(245,158,11,0.5)',
          }}
        >
          {online ? <Wifi size={12} /> : <WifiOff size={12} />}
          {online ? 'LIVE' : 'OFFLINE'}
        </span>

        <button className="btn" onClick={onOpenWearableModal} title="Watch BLE Sync Preview">
          <Watch size={14} />
          <span>Watch</span>
        </button>

        <button className="btn" onClick={onCycleTheme} title="Switch Day / Dusk / Night Mode">
          {theme === 'day' && <Sun size={14} />}
          {theme === 'dusk' && <Sunset size={14} />}
          {theme === 'night' && <Moon size={14} />}
          <span style={{ textTransform: 'capitalize' }}>{theme}</span>
        </button>
      </div>
    </header>
  );
};
