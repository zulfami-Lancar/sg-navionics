import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Bookmark,
  CircleDot,
  CloudRain,
  Compass,
  Download,
  HardDriveDownload,
  Layers,
  MapPin,
  Navigation,
  Play,
  Radio,
  Ruler,
  Save,
  Search,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Watch,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  computeTideCurve,
  computeTideHeight,
  exportRouteToGpx,
  findTideExtremes,
  SINGAPORE_NAV_GRAPH,
  SINGAPORE_TIDE_STATIONS,
  type PlannedRoute,
  type VesselProfile,
  type WeatherSnapshot,
} from '@sg-navionics/core';
import { LANDMARKS_GEOJSON, PORT_MARINE_NOTICES } from '@sg-navionics/sg-geodata';
import type { LayerVisibility } from './NavChart';
import type { SavedWaypoint } from '../services/authClient';
import { precacheSingaporeCharts } from '../services/offlineCache';

export type DockTab = 'chart' | 'tides' | 'weather' | 'tools' | null;

interface BottomDockProps {
  activeTab: DockTab;
  onSelectTab: (tab: DockTab) => void;
  layers: LayerVisibility;
  onToggleLayer: (key: keyof LayerVisibility) => void;
  stationId: string;
  onChangeStation: (id: string) => void;
  offsetHours: number;
  onChangeOffsetHours: (h: number) => void;
  baseTimeMs: number;
  weather: WeatherSnapshot;
  profile: VesselProfile;
  onChangeProfile: (p: VesselProfile) => void;
  activeRoute: PlannedRoute | null;
  navigating: boolean;
  onToggleNavigate: () => void;
  demoUnderway: boolean;
  onToggleDemoUnderway: () => void;
  onFlyToLocation: (lat: number, lng: number) => void;
  savedRoutes: PlannedRoute[];
  onPlanRoute: (startId: string, endId: string) => void;
  onSaveActiveRoute: () => void;
  onLoadSavedRoute: (r: PlannedRoute) => void;
  onDeleteSavedRoute: (id: string) => void;
  onClearRoute: () => void;
  savedWaypoints: SavedWaypoint[];
  onDeleteWaypoint: (id: string) => void;
  onFlyToWaypoint: (wp: SavedWaypoint) => void;
  plotMode: 'none' | 'route' | 'waypoint';
  onSetPlotMode: (m: 'none' | 'route' | 'waypoint') => void;
  erblMode: boolean;
  onToggleErbl: () => void;
  anchorActive: boolean;
  onToggleAnchor: () => void;
  recordingTrack: boolean;
  recordedDistNm: number;
  onToggleRecording: () => void;
  onExportTrackGpx: () => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  vtisSector: string;
  vtisVhf: string;
  vesselCount: number;
  dangerCount: number;
  onOpenWearable: () => void;
  onOpenEmergency: () => void;
  onImportGpxFile: (gpxXml: string) => void;
  unitSystem: 'nautical' | 'metric';
  onToggleUnitSystem: () => void;
  aisApiKey: string;
  aisStatus: 'simulated' | 'connecting' | 'live' | 'error';
  onSaveAisKey: (key: string) => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  activeTab,
  onSelectTab,
  layers,
  onToggleLayer,
  stationId,
  onChangeStation,
  offsetHours,
  onChangeOffsetHours,
  baseTimeMs,
  weather,
  profile,
  onChangeProfile,
  activeRoute,
  navigating,
  onToggleNavigate,
  demoUnderway,
  onToggleDemoUnderway,
  onFlyToLocation,
  savedRoutes,
  onPlanRoute,
  onSaveActiveRoute,
  onLoadSavedRoute,
  onDeleteSavedRoute,
  onClearRoute,
  savedWaypoints,
  onDeleteWaypoint,
  onFlyToWaypoint,
  plotMode,
  onSetPlotMode,
  erblMode,
  onToggleErbl,
  anchorActive,
  onToggleAnchor,
  recordingTrack,
  recordedDistNm,
  onToggleRecording,
  onExportTrackGpx,
  audioEnabled,
  onToggleAudio,
  vtisSector,
  vtisVhf,
  vesselCount,
  dangerCount,
  onOpenWearable,
  onOpenEmergency,
  onImportGpxFile,
  unitSystem,
  onToggleUnitSystem,
  aisApiKey,
  aisStatus,
  onSaveAisKey,
}) => {
  const [startId, setStartId] = useState('one15');
  const [endId, setEndId] = useState('raffles-lh');
  const [keyDraft, setKeyDraft] = useState(aisApiKey);
  const [cacheProgress, setCacheProgress] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const items: Array<{ name: string; sub: string; lat: number; lng: number }> = [];
    for (const f of LANDMARKS_GEOJSON.features) {
      if (f.properties.name.toLowerCase().includes(q)) {
        items.push({
          name: f.properties.name,
          sub: f.properties.kind.toUpperCase(),
          lat: f.geometry.coordinates[1],
          lng: f.geometry.coordinates[0],
        });
      }
    }
    for (const wp of savedWaypoints) {
      if (wp.name.toLowerCase().includes(q)) {
        items.push({ name: `★ ${wp.name}`, sub: 'SAVED', lat: wp.lat, lng: wp.lng });
      }
    }
    return items.slice(0, 6);
  }, [searchQuery, savedWaypoints]);

  const station = SINGAPORE_TIDE_STATIONS.find((s) => s.id === stationId) ?? SINGAPORE_TIDE_STATIONS[0];
  const activeTimeMs = baseTimeMs + offsetHours * 3600000;

  const { curve, extremes, currentHeight } = useMemo(() => {
    const c = computeTideCurve(station, baseTimeMs, 72, 60);
    const e = findTideExtremes(station, activeTimeMs, 14);
    const h = computeTideHeight(station, activeTimeMs);
    return { curve: c, extremes: e, currentHeight: h };
  }, [station, baseTimeMs, activeTimeMs]);

  const svgPath = useMemo(() => {
    const w = 380;
    const h = 48;
    const maxH = 3.5;
    return curve
      .map((pt, idx) => {
        const x = (idx / Math.max(1, curve.length - 1)) * w;
        const y = h - (pt.heightMeters / maxH) * (h - 6) - 3;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [curve]);

  const toggleTab = (tab: Exclude<DockTab, null>) => {
    onSelectTab(activeTab === tab ? null : tab);
  };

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

  const handlePrecache = async () => {
    setCacheProgress('Starting...');
    const res = await precacheSingaporeCharts((done, total) => {
      setCacheProgress(`Caching ${done}/${total} tiles...`);
    });
    setCacheProgress(`Offline Ready (${res.cached}/${res.total} tiles cached)`);
  };

  const formattedTime = new Date(activeTimeMs).toLocaleString('en-SG', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <>
      {activeTab && (
        <section className="sheet-panel">
          <div className="sheet-header">
            <span>
              {activeTab === 'chart' && 'Chart Layers'}
              {activeTab === 'tides' && 'Singapore Tides & Currents'}
              {activeTab === 'weather' && 'NEA Weather & Alerts'}
              {activeTab === 'tools' && 'Routes, Waypoints & Tools'}
            </span>
            <button className="btn" style={{ padding: '4px 6px' }} onClick={() => onSelectTab(null)}>
              <X size={15} />
            </button>
          </div>

          <div className="sheet-body">
            {activeTab === 'chart' && (
              <>
                <div style={{ position: 'relative' }}>
                  <input
                    className="input-field"
                    style={{ marginTop: 0, paddingLeft: 30 }}
                    placeholder="Search Singapore islands, marinas, lighthouses..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <Search
                    size={14}
                    style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }}
                  />
                </div>
                {searchResults.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {searchResults.map((item, idx) => (
                      <button
                        key={idx}
                        className="toggle-item"
                        style={{ background: 'rgba(56,189,248,0.08)', textAlign: 'left' }}
                        onClick={() => {
                          onFlyToLocation(item.lat, item.lng);
                          setSearchQuery('');
                          onSelectTab(null);
                        }}
                      >
                        <span>{item.name}</span>
                        <span style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 700 }}>{item.sub}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="section-label">Nautical Layers</div>
                <label className="toggle-item">
                  <span>OpenSeaMap Buoys & Seamarks</span>
                  <input type="checkbox" checked={layers.openseamap} onChange={() => onToggleLayer('openseamap')} />
                </label>
                <label className="toggle-item">
                  <span>Water Depth Soundings & UKC</span>
                  <input type="checkbox" checked={layers.bathymetry} onChange={() => onToggleLayer('bathymetry')} />
                </label>
                <label className="toggle-item">
                  <span>Sea Lanes (TSS & Fairways)</span>
                  <input type="checkbox" checked={layers.tss} onChange={() => onToggleLayer('tss')} />
                </label>
                <label className="toggle-item">
                  <span>Anchorages & Prohibited Zones</span>
                  <input type="checkbox" checked={layers.zones} onChange={() => onToggleLayer('zones')} />
                </label>
                <label className="toggle-item">
                  <span>Lighthouses, Buoys & Marinas</span>
                  <input type="checkbox" checked={layers.landmarks} onChange={() => onToggleLayer('landmarks')} />
                </label>

                <div className="section-label" style={{ marginTop: 4 }}>Live Traffic & Weather</div>
                <label className="toggle-item">
                  <span>AIS Vessels ({vesselCount})</span>
                  <input type="checkbox" checked={layers.ais} onChange={() => onToggleLayer('ais')} />
                </label>
                <label className="toggle-item">
                  <span>Tidal Stream Arrows</span>
                  <input type="checkbox" checked={layers.streams} onChange={() => onToggleLayer('streams')} />
                </label>
                <label className="toggle-item">
                  <span>Wind Arrows & Rain Radar</span>
                  <input
                    type="checkbox"
                    checked={layers.radar || layers.wind}
                    onChange={() => {
                      const next = !(layers.radar || layers.wind);
                      if (layers.radar !== next) onToggleLayer('radar');
                      if (layers.wind !== next) onToggleLayer('wind');
                      if (layers.lightning !== next) onToggleLayer('lightning');
                    }}
                  />
                </label>

                <div className="section-label" style={{ marginTop: 4 }}>Chart Legend</div>
                <div className="card-subtle" style={{ fontSize: 11 }}>
                  <div className="kv-grid">
                    <span><strong style={{ color: '#16a34a' }}>━ ━</strong> TSS Eastbound</span>
                    <span><strong style={{ color: '#d97706' }}>━ ━</strong> TSS Westbound</span>
                    <span><strong style={{ color: '#0284c7' }}>┄┄</strong> Port Fairway</span>
                    <span><strong style={{ color: '#9333ea' }}>▢</strong> MPA Anchorage</span>
                    <span><strong style={{ color: '#dc2626' }}>▢</strong> Live-Firing Zone</span>
                    <span><strong style={{ color: '#dc2626' }}>3.1</strong> Shallow UKC Warn</span>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'tides' && (
              <>
                <select
                  className="input-field"
                  style={{ marginTop: 0 }}
                  value={station.id}
                  onChange={(e) => onChangeStation(e.target.value)}
                >
                  {SINGAPORE_TIDE_STATIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <div className="card-subtle">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--accent)' }}>
                      {currentHeight.toFixed(2)} m
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {formattedTime} {offsetHours === 0 ? '(NOW)' : `(+${offsetHours}h)`}
                    </span>
                  </div>

                  <svg viewBox="0 0 380 48" preserveAspectRatio="none" style={{ width: '100%', height: 48 }}>
                    <path d={svgPath} fill="none" stroke="var(--accent)" strokeWidth="2.4" />
                    <line
                      x1={(offsetHours / 72) * 380}
                      y1="0"
                      x2={(offsetHours / 72) * 380}
                      y2="48"
                      stroke="#ef4444"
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

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                    {extremes.slice(0, 2).map((ex, i) => (
                      <span key={i}>
                        <strong>{ex.type}:</strong>{' '}
                        {new Date(ex.timestamp).toLocaleTimeString('en-SG', {
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: false,
                        })}{' '}
                        ({ex.heightMeters.toFixed(1)}m)
                      </span>
                    ))}
                  </div>
                </div>

                {offsetHours !== 0 && (
                  <button className="btn" onClick={() => onChangeOffsetHours(0)}>
                    Reset to Current Time
                  </button>
                )}
              </>
            )}

            {activeTab === 'weather' && (
              <>
                {dangerCount > 0 && (
                  <div className="card-subtle" style={{ borderColor: '#ef4444', background: 'rgba(239,68,68,0.12)' }}>
                    <strong style={{ color: '#ef4444' }}>
                      ⚠ {dangerCount} AIS Collision Risk Target(s) within 0.5 NM
                    </strong>
                  </div>
                )}

                {weather.squallAlert?.active && (
                  <div className="card-subtle" style={{ borderColor: '#f59e0b', background: 'rgba(245,158,11,0.12)' }}>
                    <strong>⚡ {weather.squallAlert.title}</strong>
                    <span>{weather.squallAlert.detail}</span>
                  </div>
                )}

                <div className="card-subtle">
                  <div>
                    <strong>Nowcast:</strong> {weather.forecast2h}
                  </div>
                  <div className="kv-grid">
                    <div>
                      <span className="section-label">Wave Height</span>
                      <div style={{ fontWeight: 700 }}>{weather.waveHeightMeters.toFixed(1)} m</div>
                    </div>
                    <div>
                      <span className="section-label">Pressure</span>
                      <div style={{ fontWeight: 700 }}>{weather.pressureHpa} hPa</div>
                    </div>
                  </div>
                </div>

                <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Wind size={12} /> NEA Wind Stations
                </div>
                {weather.windStations.slice(0, 4).map((s) => (
                  <div key={s.id} className="toggle-item" style={{ cursor: 'default' }}>
                    <span>{s.name}</span>
                    <strong>
                      {s.speedKnots} kn • {Math.round(s.directionDeg)}°
                    </strong>
                  </div>
                ))}

                <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CloudRain size={13} color="#38bdf8" />
                  {(weather.rainfallStations?.length ?? 0) > 0
                    ? `Active rain at ${weather.rainfallStations!.length} NEA gauge(s)`
                    : 'No active rain cells across Singapore gauges'}
                </div>

                <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Zap size={13} color="#eab308" />
                  {weather.lightningStrikes.length > 0
                    ? `${weather.lightningStrikes.length} lightning strikes near Singapore Strait`
                    : 'No lightning strikes detected'}
                </div>
              </>
            )}

            {activeTab === 'tools' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                  <button
                    className={`btn ${erblMode ? 'primary' : ''}`}
                    style={{ padding: '7px 4px', fontSize: 11 }}
                    onClick={() => {
                      onToggleErbl();
                      onSelectTab(null);
                    }}
                  >
                    <Ruler size={13} /> ERBL
                  </button>
                  <button
                    className={`btn ${anchorActive ? 'primary' : ''}`}
                    style={{ padding: '7px 4px', fontSize: 11 }}
                    onClick={onToggleAnchor}
                  >
                    <Anchor size={13} /> Anchor
                  </button>
                  <button
                    className={`btn ${recordingTrack ? 'danger' : ''}`}
                    style={{ padding: '7px 4px', fontSize: 11 }}
                    onClick={onToggleRecording}
                  >
                    <CircleDot size={13} /> {recordingTrack ? 'Stop' : 'Rec'}
                  </button>
                  <button
                    className="btn"
                    style={{ padding: '7px 4px', fontSize: 11 }}
                    onClick={onToggleAudio}
                    title="Toggle Audio Alarms"
                  >
                    {audioEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />} Audio
                  </button>
                </div>

                {(recordingTrack || recordedDistNm > 0) && (
                  <div className="card-subtle" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>
                      <strong>Trip Track:</strong> {recordedDistNm.toFixed(2)} NM {recordingTrack ? '(Recording)' : ''}
                    </span>
                    <button className="btn" style={{ padding: '4px 8px' }} onClick={onExportTrackGpx}>
                      <Download size={12} /> GPX
                    </button>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <button
                    className={`btn ${plotMode === 'route' ? 'primary' : ''}`}
                    onClick={() => {
                      onSetPlotMode(plotMode === 'route' ? 'none' : 'route');
                      onSelectTab(null);
                    }}
                  >
                    <MapPin size={13} /> Tap-Plot Route
                  </button>
                  <button
                    className={`btn ${plotMode === 'waypoint' ? 'primary' : ''}`}
                    onClick={() => {
                      onSetPlotMode(plotMode === 'waypoint' ? 'none' : 'waypoint');
                      onSelectTab(null);
                    }}
                  >
                    <Bookmark size={13} /> Drop Waypoint
                  </button>
                </div>

                <div className="section-label" style={{ marginTop: 2 }}>Auto-Route (Singapore Waters)</div>
                <div className="kv-grid">
                  <select className="input-field" value={startId} onChange={(e) => setStartId(e.target.value)}>
                    {SINGAPORE_NAV_GRAPH.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                  <select className="input-field" value={endId} onChange={(e) => setEndId(e.target.value)}>
                    {SINGAPORE_NAV_GRAPH.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn primary" style={{ flex: 1 }} onClick={() => onPlanRoute(startId, endId)}>
                    Plan Safe Route
                  </button>
                  <label className="btn" style={{ cursor: 'pointer' }} title="Import GPX Route File">
                    <Upload size={13} /> GPX
                    <input
                      type="file"
                      accept=".gpx,.xml"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        file.text().then((txt) => onImportGpxFile(txt));
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {activeRoute && (
                    <button className="btn" onClick={onClearRoute}>
                      Clear
                    </button>
                  )}
                </div>

                {activeRoute && (
                  <div className="card-subtle">
                    <strong>{activeRoute.name}</strong>
                    <div>
                      {activeRoute.totalDistanceNm} NM • {activeRoute.estimatedMinutes} min • Min Depth{' '}
                      {activeRoute.minDepthMeters}m
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className={`btn ${navigating ? 'danger' : 'primary'}`}
                        style={{ flex: 1 }}
                        onClick={() => {
                          onToggleNavigate();
                          if (!navigating) onSelectTab(null);
                        }}
                      >
                        <Navigation size={12} /> {navigating ? 'Stop Nav' : 'Start Nav'}
                      </button>
                      <button className="btn" onClick={onSaveActiveRoute} title="Save Route">
                        <Save size={12} />
                      </button>
                      <button className="btn" onClick={handleDownloadGpx} title="Export GPX">
                        <Download size={12} />
                      </button>
                    </div>
                  </div>
                )}

                {savedRoutes.length > 0 && (
                  <>
                    <div className="section-label">Saved Routes ({savedRoutes.length})</div>
                    {savedRoutes.map((r) => (
                      <div key={r.id} className="toggle-item" style={{ cursor: 'default' }}>
                        <span
                          style={{ cursor: 'pointer', flex: 1 }}
                          onClick={() => {
                            onLoadSavedRoute(r);
                            onSelectTab(null);
                          }}
                        >
                          {r.name} ({r.totalDistanceNm} NM)
                        </span>
                        <button className="btn" style={{ padding: '3px 6px' }} onClick={() => onDeleteSavedRoute(r.id)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </>
                )}

                {savedWaypoints.length > 0 && (
                  <>
                    <div className="section-label">Saved Waypoints ({savedWaypoints.length})</div>
                    {savedWaypoints.map((wp) => (
                      <div key={wp.id} className="toggle-item" style={{ cursor: 'default' }}>
                        <span
                          style={{ cursor: 'pointer', flex: 1 }}
                          onClick={() => {
                            onFlyToWaypoint(wp);
                            onSelectTab(null);
                          }}
                        >
                          ★ {wp.name}
                        </span>
                        <button className="btn" style={{ padding: '3px 6px' }} onClick={() => onDeleteWaypoint(wp.id)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </>
                )}

                <div className="section-label" style={{ marginTop: 4 }}>
                  Vessel Draft ({profile.draftMeters.toFixed(1)}m) • {vtisSector} ({vtisVhf})
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={10}
                  step={0.5}
                  value={profile.draftMeters}
                  onChange={(e) => onChangeProfile({ ...profile, draftMeters: Number(e.target.value) })}
                  className="time-slider"
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                  <button
                    className={`btn ${demoUnderway ? 'primary' : ''}`}
                    style={{ fontSize: 11, padding: '7px 4px' }}
                    onClick={onToggleDemoUnderway}
                    title="Simulate moving vessel on chart to test Nav, Course-Up & Track"
                  >
                    {demoUnderway ? <Square size={12} /> : <Play size={12} />} Demo Sim
                  </button>
                  <button className="btn" style={{ fontSize: 11, padding: '7px 4px' }} onClick={handlePrecache}>
                    <HardDriveDownload size={12} /> Offline
                  </button>
                  <button className="btn" style={{ fontSize: 11, padding: '7px 4px' }} onClick={onOpenWearable}>
                    <Watch size={12} /> Watch
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <button className="btn danger" style={{ fontSize: 11, padding: '7px 6px' }} onClick={onOpenEmergency}>
                    <Radio size={12} /> Emergency / VHF
                  </button>
                  <button className="btn" style={{ fontSize: 11, padding: '7px 6px' }} onClick={onToggleUnitSystem}>
                    Units: {unitSystem === 'nautical' ? 'KN / NM' : 'KM/H / KM'}
                  </button>
                </div>
                {cacheProgress && <div style={{ fontSize: 11, color: 'var(--accent)' }}>{cacheProgress}</div>}

                <div className="section-label">MPA Notices</div>
                {PORT_MARINE_NOTICES.slice(0, 2).map((n) => (
                  <div key={n.id} className="card-subtle" style={{ padding: '7px 10px' }}>
                    <strong>{n.id}: {n.title}</strong>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{n.summary}</span>
                  </div>
                ))}

                <div className="section-label" style={{ marginTop: 4 }}>
                  Live AIS Feed ({aisStatus.toUpperCase()})
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="password"
                    className="input-field"
                    style={{ marginTop: 0, flex: 1 }}
                    placeholder="Optional free AISStream.io API key"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                  />
                  <button className="btn primary" onClick={() => onSaveAisKey(keyDraft.trim())}>
                    Save
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <nav className="bottom-dock-wrap">
        <div className="bottom-dock">
          <button className={`dock-tab ${activeTab === 'chart' ? 'active' : ''}`} onClick={() => toggleTab('chart')}>
            <Layers size={18} />
            <span>Chart</span>
          </button>
          <button className={`dock-tab ${activeTab === 'tides' ? 'active' : ''}`} onClick={() => toggleTab('tides')}>
            <Waves size={18} />
            <span>Tides</span>
          </button>
          <button className={`dock-tab ${activeTab === 'weather' ? 'active' : ''}`} onClick={() => toggleTab('weather')}>
            <CloudRain size={18} />
            <span>Weather</span>
          </button>
          <button className={`dock-tab ${activeTab === 'tools' ? 'active' : ''}`} onClick={() => toggleTab('tools')}>
            <Compass size={18} />
            <span>Tools</span>
          </button>
        </div>
      </nav>
    </>
  );
};
