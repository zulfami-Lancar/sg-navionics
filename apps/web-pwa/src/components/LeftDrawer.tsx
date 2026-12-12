import React, { useState } from 'react';
import { CloudRain, Download, Layers, Navigation, ShieldAlert, Wind, Zap } from 'lucide-react';
import {
  exportRouteToGpx,
  SINGAPORE_NAV_GRAPH,
  type PlannedRoute,
  type VesselProfile,
  type WeatherSnapshot,
} from '@sg-navionics/core';
import { PORT_MARINE_NOTICES } from '@sg-navionics/sg-geodata';
import type { LayerVisibility } from './NavChart';

interface LeftDrawerProps {
  layers: LayerVisibility;
  onToggleLayer: (key: keyof LayerVisibility) => void;
  profile: VesselProfile;
  onChangeProfile: (next: VesselProfile) => void;
  weather: WeatherSnapshot;
  activeRoute: PlannedRoute | null;
  onPlanRoute: (startId: string, endId: string) => void;
  onClearRoute: () => void;
  vesselCount: number;
}

export const LeftDrawer: React.FC<LeftDrawerProps> = ({
  layers,
  onToggleLayer,
  profile,
  onChangeProfile,
  weather,
  activeRoute,
  onPlanRoute,
  onClearRoute,
  vesselCount,
}) => {
  const [tab, setTab] = useState<'layers' | 'route' | 'weather' | 'vessel'>('layers');
  const [startId, setStartId] = useState('one15');
  const [endId, setEndId] = useState('raffles-lh');

  const handleDownloadGpx = () => {
    if (!activeRoute) return;
    const gpx = exportRouteToGpx(activeRoute);
    const blob = new Blob([gpx], { type: 'application/gpx+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeRoute.name.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.gpx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside className="left-drawer">
      <div className="drawer-tabs">
        <button className={`drawer-tab ${tab === 'layers' ? 'active' : ''}`} onClick={() => setTab('layers')}>
          <Layers size={14} />
          <span>Layers</span>
        </button>
        <button className={`drawer-tab ${tab === 'route' ? 'active' : ''}`} onClick={() => setTab('route')}>
          <Navigation size={14} />
          <span>Route</span>
        </button>
        <button className={`drawer-tab ${tab === 'weather' ? 'active' : ''}`} onClick={() => setTab('weather')}>
          <CloudRain size={14} />
          <span>Weather</span>
        </button>
        <button className={`drawer-tab ${tab === 'vessel' ? 'active' : ''}`} onClick={() => setTab('vessel')}>
          <ShieldAlert size={14} />
          <span>Vessel</span>
        </button>
      </div>

      <div className="drawer-body">
        {tab === 'layers' && (
          <>
            <div>
              <div className="section-title">Nautical Chart & Sea Lanes</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label className="toggle-row">
                  <span>OpenSeaMap Buoys & Seamarks</span>
                  <input type="checkbox" checked={layers.openseamap} onChange={() => onToggleLayer('openseamap')} />
                </label>
                <label className="toggle-row">
                  <span>Bathymetry & Dynamic UKC</span>
                  <input type="checkbox" checked={layers.bathymetry} onChange={() => onToggleLayer('bathymetry')} />
                </label>
                <label className="toggle-row">
                  <span>Singapore Strait TSS & Fairways</span>
                  <input type="checkbox" checked={layers.tss} onChange={() => onToggleLayer('tss')} />
                </label>
                <label className="toggle-row">
                  <span>Anchorages & Prohibited Zones</span>
                  <input type="checkbox" checked={layers.zones} onChange={() => onToggleLayer('zones')} />
                </label>
                <label className="toggle-row">
                  <span>Lighthouses, Buoys & Marinas</span>
                  <input type="checkbox" checked={layers.landmarks} onChange={() => onToggleLayer('landmarks')} />
                </label>
              </div>
            </div>

            <div>
              <div className="section-title">Live Traffic & Hydrodynamics</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label className="toggle-row">
                  <span>Live AIS Vessels ({vesselCount})</span>
                  <input type="checkbox" checked={layers.ais} onChange={() => onToggleLayer('ais')} />
                </label>
                <label className="toggle-row">
                  <span>Tidal Stream Vectors</span>
                  <input type="checkbox" checked={layers.streams} onChange={() => onToggleLayer('streams')} />
                </label>
              </div>
            </div>

            <div>
              <div className="section-title">NEA Weather & Storms</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label className="toggle-row">
                  <span>Doppler Rain Radar Cells</span>
                  <input type="checkbox" checked={layers.radar} onChange={() => onToggleLayer('radar')} />
                </label>
                <label className="toggle-row">
                  <span>Coastal Wind Stations</span>
                  <input type="checkbox" checked={layers.wind} onChange={() => onToggleLayer('wind')} />
                </label>
                <label className="toggle-row">
                  <span>Lightning Strikes ({weather.lightningStrikes.length})</span>
                  <input type="checkbox" checked={layers.lightning} onChange={() => onToggleLayer('lightning')} />
                </label>
              </div>
            </div>
          </>
        )}

        {tab === 'route' && (
          <>
            <div className="section-title">Draft-Aware Auto-Router (Singapore)</div>
            <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Departure Point
              <select className="input-field" value={startId} onChange={(e) => setStartId(e.target.value)}>
                {SINGAPORE_NAV_GRAPH.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Destination Point
              <select className="input-field" value={endId} onChange={(e) => setEndId(e.target.value)}>
                {SINGAPORE_NAV_GRAPH.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </label>

            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn active" style={{ flex: 1 }} onClick={() => onPlanRoute(startId, endId)}>
                Compute Safe Route
              </button>
              {activeRoute && (
                <button className="btn" onClick={onClearRoute}>
                  Clear
                </button>
              )}
            </div>

            {activeRoute && (
              <div
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: 'rgba(56,189,248,0.08)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <strong>{activeRoute.name}</strong>
                <div>
                  Distance: <strong>{activeRoute.totalDistanceNm} NM</strong> • ETA:{' '}
                  <strong>{activeRoute.estimatedMinutes} min</strong>
                </div>
                <div>
                  Min Tide-Adjusted Depth: <strong>{activeRoute.minDepthMeters} m</strong>
                </div>
                {activeRoute.warnings.map((w, idx) => (
                  <div key={idx} style={{ fontSize: 11, color: '#fcd34d' }}>
                    ⚠ {w}
                  </div>
                ))}
                <button className="btn" onClick={handleDownloadGpx}>
                  <Download size={13} /> Export GPX File
                </button>
              </div>
            )}
          </>
        )}

        {tab === 'weather' && (
          <>
            <div className="section-title">NEA Singapore Marine Weather</div>
            <div
              style={{
                padding: 10,
                borderRadius: 8,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--border-subtle)',
                fontSize: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div>
                <strong>2-Hour Nowcast:</strong> {weather.forecast2h}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{weather.forecast24h}</div>
              <div className="kv-grid">
                <div>
                  <div className="metric-label">Wave Height</div>
                  <div>{weather.waveHeightMeters.toFixed(1)} m</div>
                </div>
                <div>
                  <div className="metric-label">Pressure</div>
                  <div>{weather.pressureHpa} hPa</div>
                </div>
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                Source: {weather.source.toUpperCase()}
              </div>
            </div>

            <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Wind size={12} /> Coastal Wind Stations
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {weather.windStations.slice(0, 6).map((s) => (
                <div key={s.id} className="toggle-row" style={{ cursor: 'default' }}>
                  <span>{s.name}</span>
                  <strong>
                    {s.speedKnots} kn ({Math.round(s.directionDeg)}°)
                  </strong>
                </div>
              ))}
            </div>

            <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Zap size={12} /> Lightning Activity
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {weather.lightningStrikes.length > 0
                ? `${weather.lightningStrikes.length} strikes detected in Singapore Strait approaches.`
                : 'No active lightning strikes detected within Singapore waters.'}
            </div>
          </>
        )}

        {tab === 'vessel' && (
          <>
            <div className="section-title">Vessel Safety Profile</div>
            <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Vessel Draft: <strong>{profile.draftMeters.toFixed(1)} m</strong>
              <input
                type="range"
                min={0.5}
                max={12}
                step={0.5}
                value={profile.draftMeters}
                onChange={(e) => onChangeProfile({ ...profile, draftMeters: Number(e.target.value) })}
                className="time-slider"
              />
            </label>
            <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Min UKC Margin: <strong>{profile.ukcMarginMeters.toFixed(1)} m</strong>
              <input
                type="range"
                min={0.5}
                max={3.0}
                step={0.5}
                value={profile.ukcMarginMeters}
                onChange={(e) => onChangeProfile({ ...profile, ukcMarginMeters: Number(e.target.value) })}
                className="time-slider"
              />
            </label>
            <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Cruise Speed: <strong>{profile.cruiseSpeedKnots} kn</strong>
              <input
                type="range"
                min={4}
                max={30}
                step={1}
                value={profile.cruiseSpeedKnots}
                onChange={(e) => onChangeProfile({ ...profile, cruiseSpeedKnots: Number(e.target.value) })}
                className="time-slider"
              />
            </label>

            <div className="section-title" style={{ marginTop: 6 }}>MPA Port Marine Notices</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {PORT_MARINE_NOTICES.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    fontSize: 11,
                    background: 'rgba(255,255,255,0.03)',
                    borderLeft: `3px solid ${n.severity === 'warning' ? '#ef4444' : n.severity === 'caution' ? '#f59e0b' : '#38bdf8'}`,
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{n.id}: {n.title}</div>
                  <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{n.summary}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
