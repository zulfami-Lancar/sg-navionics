import React, { useEffect, useMemo, useRef, useState } from 'react';
import type maplibregl from 'maplibre-gl';
import {
  bearingDegrees,
  buildWearablePacket,
  computeAutoRoute,
  computeCpaTcpa,
  computeEffectiveDepth,
  computeMobGuidance,
  computeTidalStreams,
  computeUkc,
  createSimulatedSingaporeFleet,
  evaluateAnchorWatch,
  findTideExtremes,
  getVtisSector,
  haversineDistanceNm,
  interpolateTideHeight,
  SINGAPORE_NAV_GRAPH,
  SINGAPORE_TIDE_STATIONS,
  stepSimulatedFleet,
  type AisVessel,
  type AnchorWatchState,
  type CpaResult,
  type DisplayTheme,
  type LatLng,
  type MobState,
  type PlannedRoute,
  type VesselProfile,
  type WeatherSnapshot,
} from '@sg-navionics/core';
import { NavChart, type LayerVisibility } from './components/NavChart';
import { TopHud } from './components/TopHud';
import { LeftDrawer } from './components/LeftDrawer';
import { QuickRail } from './components/QuickRail';
import { BottomTimeline } from './components/BottomTimeline';
import { VesselCard } from './components/VesselCard';
import { DisclaimerModal, WearableModal } from './components/SafetyModal';
import { fetchSingaporeWeather } from './services/dataClient';

export default function App() {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [acceptedSafety, setAcceptedSafety] = useState(false);
  const [showWearableModal, setShowWearableModal] = useState(false);
  const [theme, setTheme] = useState<DisplayTheme>('day');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [online, setOnline] = useState(navigator.onLine);

  const [layers, setLayers] = useState<LayerVisibility>({
    openseamap: true,
    bathymetry: true,
    tss: true,
    zones: true,
    landmarks: true,
    ais: true,
    streams: true,
    wind: true,
    radar: true,
    lightning: true,
  });

  const [profile, setProfile] = useState<VesselProfile>({
    name: 'SY Singapore',
    draftMeters: 2.0,
    airDraftMeters: 12.0,
    cruiseSpeedKnots: 10,
    ukcMarginMeters: 1.0,
  });

  // Own ship defaults to off Sentosa / East Keppel Fairway if browser GPS is unavailable
  const [ownPos, setOwnPos] = useState<LatLng>({ lat: 1.242, lng: 103.842 });
  const [ownSog, setOwnSog] = useState<number>(8.4);
  const [ownCog, setOwnCog] = useState<number>(215);

  const [stationId, setStationId] = useState<string>('tanjong-pagar');
  const [baseTimeMs] = useState<number>(() => Date.now());
  const [offsetHours, setOffsetHours] = useState<number>(0);

  const [vessels, setVessels] = useState<AisVessel[]>(() => createSimulatedSingaporeFleet());
  const [selectedVessel, setSelectedVessel] = useState<AisVessel | null>(null);

  const [weather, setWeather] = useState<WeatherSnapshot>({
    timestamp: Date.now(),
    source: 'simulated-fallback',
    windStations: [],
    lightningStrikes: [],
    forecast2h: 'Loading NEA Singapore weather...',
    forecast24h: '',
    waveHeightMeters: 0.6,
    swellDirectionDeg: 205,
    pressureHpa: 1009,
  });

  const [activeRoute, setActiveRoute] = useState<PlannedRoute | null>(null);
  const [erblMode, setErblMode] = useState(false);
  const [erblPoints, setErblPoints] = useState<LatLng[]>([]);
  const [anchor, setAnchor] = useState<AnchorWatchState>({
    active: false,
    anchorPos: null,
    radiusMeters: 60,
    currentDistanceMeters: 0,
    dragging: false,
  });
  const [mob, setMob] = useState<MobState>({ active: false, pos: null, triggeredAt: null });

  // Sync theme attribute on document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Online / offline listeners
  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Fetch live NEA Singapore weather + Open-Meteo marine every 5 minutes
  useEffect(() => {
    let active = true;
    const load = async () => {
      const snap = await fetchSingaporeWeather();
      if (active) setWeather(snap);
    };
    load();
    const id = window.setInterval(load, 5 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  // Live Browser GPS watchPosition (kept inside Singapore bounds if user is in SG)
  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, speed, heading } = pos.coords;
        if (latitude >= 1.08 && latitude <= 1.52 && longitude >= 103.5 && longitude <= 104.52) {
          setOwnPos({ lat: latitude, lng: longitude });
          if (speed !== null) setOwnSog(Number((speed * 1.94384).toFixed(1)));
          if (heading !== null && !Number.isNaN(heading)) setOwnCog(heading);
        }
      },
      () => {
        // Silently keep default Singapore Strait demo position
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Step AIS vessels every 2 seconds for smooth live movement
  useEffect(() => {
    const id = window.setInterval(() => {
      setVessels((prev) => stepSimulatedFleet(prev, 2, Date.now()));
    }, 2000);
    return () => window.clearInterval(id);
  }, []);

  // Evaluate Anchor Watch whenever ownPos changes
  useEffect(() => {
    if (anchor.active) {
      setAnchor((prev) => evaluateAnchorWatch(prev, ownPos));
    }
  }, [ownPos, anchor.active]);

  const activeTimeMs = baseTimeMs + offsetHours * 3600000;
  const tideInfo = useMemo(() => interpolateTideHeight(ownPos, activeTimeMs), [ownPos, activeTimeMs]);
  const streams = useMemo(() => computeTidalStreams(activeTimeMs), [activeTimeMs]);

  const chartDepthAtOwnShip = 12.4; // representative harbour/fairway CD depth
  const effectiveDepth = computeEffectiveDepth(chartDepthAtOwnShip, tideInfo.heightMeters);
  const ukc = computeUkc(chartDepthAtOwnShip, tideInfo.heightMeters, profile.draftMeters);
  const vtis = getVtisSector(ownPos);

  // CPA / TCPA collision risk map across all AIS vessels
  const { cpaMap, dangerTargets } = useMemo(() => {
    const map = new Map<string, CpaResult>();
    const dangers: CpaResult[] = [];
    for (const v of vessels) {
      const res = computeCpaTcpa(ownPos, ownSog, ownCog, v);
      map.set(v.mmsi, res);
      if (res.risk === 'danger') dangers.push(res);
    }
    return { cpaMap: map, dangerTargets: dangers };
  }, [vessels, ownPos, ownSog, ownCog]);

  const mobGuide = useMemo(() => computeMobGuidance(mob, ownPos), [mob, ownPos]);

  const wearablePacket = useMemo(() => {
    const st = SINGAPORE_TIDE_STATIONS.find((s) => s.id === stationId) ?? SINGAPORE_TIDE_STATIONS[0];
    const nextExt = findTideExtremes(st, activeTimeMs, 14)[0];
    const nextLabel = nextExt
      ? new Date(nextExt.timestamp).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit', hour12: false })
      : '--:--';
    return buildWearablePacket({
      ownPos,
      sogKn: ownSog,
      cogDeg: ownCog,
      effectiveDepthM: effectiveDepth,
      tideHeightM: tideInfo.heightMeters,
      tideRising: tideInfo.rising,
      nextTideLabel: nextLabel,
      activeRoute,
      weather,
      cpaResults: Array.from(cpaMap.values()),
      anchor,
      mob,
    });
  }, [ownPos, ownSog, ownCog, effectiveDepth, tideInfo, stationId, activeTimeMs, activeRoute, weather, cpaMap, anchor, mob]);

  const handlePlanRoute = (startId: string, endId: string) => {
    const startNode = SINGAPORE_NAV_GRAPH.find((n) => n.id === startId);
    const endNode = SINGAPORE_NAV_GRAPH.find((n) => n.id === endId);
    if (!startNode || !endNode) return;
    const route = computeAutoRoute(startNode, endNode, profile, tideInfo.heightMeters);
    setActiveRoute(route);
  };

  const handleErblClick = (pt: LatLng) => {
    setErblPoints((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]));
  };

  const handleToggleAnchor = () => {
    setAnchor((prev) =>
      prev.active
        ? { active: false, anchorPos: null, radiusMeters: 60, currentDistanceMeters: 0, dragging: false }
        : { active: true, anchorPos: ownPos, radiusMeters: 60, currentDistanceMeters: 0, dragging: false }
    );
  };

  const handleToggleMob = () => {
    setMob((prev) =>
      prev.active ? { active: false, pos: null, triggeredAt: null } : { active: true, pos: ownPos, triggeredAt: Date.now() }
    );
  };

  return (
    <div className="app-shell">
      <NavChart
        theme={theme}
        layers={layers}
        vessels={vessels}
        cpaMap={cpaMap}
        ownPos={ownPos}
        tideHeightMeters={tideInfo.heightMeters}
        profile={profile}
        streams={streams}
        weather={weather}
        activeRoute={activeRoute}
        anchor={anchor}
        mob={mob}
        erblMode={erblMode}
        erblPoints={erblPoints}
        onErblClick={handleErblClick}
        onSelectVessel={setSelectedVessel}
        mapRefOut={mapRef}
      />

      <TopHud
        sogKn={ownSog}
        cogDeg={ownCog}
        effectiveDepthM={effectiveDepth}
        tideHeightM={tideInfo.heightMeters}
        ukcMeters={ukc}
        vtisSector={vtis.sector}
        vtisVhf={vtis.vhf}
        theme={theme}
        onCycleTheme={() => setTheme((t) => (t === 'day' ? 'dusk' : t === 'dusk' ? 'night' : 'day'))}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((o) => !o)}
        online={online}
        onOpenWearableModal={() => setShowWearableModal(true)}
      />

      {/* Active Safety / Weather / ERBL Alerts */}
      <div className="alert-stack">
        {mob.active && (
          <div className="alert-banner danger">
            <span>
              🚨 MAN OVERBOARD ACTIVE — Steer {String(mobGuide.bearingDeg).padStart(3, '0')}°T • {mobGuide.distanceMeters}m • Call VHF Ch 16 / MPA MSCC
            </span>
            <button className="btn" onClick={handleToggleMob}>Cancel MOB</button>
          </div>
        )}
        {anchor.active && anchor.dragging && (
          <div className="alert-banner danger">
            <span>⚓ ANCHOR DRAG ALARM — Drifted {anchor.currentDistanceMeters}m (Limit {anchor.radiusMeters}m)</span>
            <button className="btn" onClick={handleToggleAnchor}>Silence</button>
          </div>
        )}
        {dangerTargets.length > 0 && (
          <div className="alert-banner danger">
            <span>
              ⚠ COLLISION RISK (CPA): {dangerTargets.length} vessel(s) within 0.5 NM (Min CPA {dangerTargets[0].cpaNm} NM in {dangerTargets[0].tcpaMin} min)
            </span>
          </div>
        )}
        {weather.squallAlert?.active && (
          <div className="alert-banner warn">
            <span>⚡ {weather.squallAlert.title}: {weather.squallAlert.detail}</span>
          </div>
        )}
        {erblMode && (
          <div className="alert-banner warn">
            <span>
              📏 ERBL Ruler Active:{' '}
              {erblPoints.length === 2
                ? `${haversineDistanceNm(erblPoints[0], erblPoints[1]).toFixed(2)} NM • Bearing ${Math.round(bearingDegrees(erblPoints[0], erblPoints[1]))}°T`
                : 'Tap two points on the chart to measure range & bearing'}
            </span>
            <button className="btn" onClick={() => { setErblMode(false); setErblPoints([]); }}>Done</button>
          </div>
        )}
      </div>

      {drawerOpen && (
        <LeftDrawer
          layers={layers}
          onToggleLayer={(key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
          profile={profile}
          onChangeProfile={setProfile}
          weather={weather}
          activeRoute={activeRoute}
          onPlanRoute={handlePlanRoute}
          onClearRoute={() => setActiveRoute(null)}
          vesselCount={vessels.length}
        />
      )}

      <QuickRail
        mobActive={mob.active}
        onToggleMob={handleToggleMob}
        anchorActive={anchor.active}
        onToggleAnchor={handleToggleAnchor}
        erblMode={erblMode}
        onToggleErbl={() => {
          setErblMode((m) => !m);
          setErblPoints([]);
        }}
        onCenterGps={() => mapRef.current?.flyTo({ center: [ownPos.lng, ownPos.lat], zoom: 13 })}
        onZoomIn={() => mapRef.current?.zoomIn()}
        onZoomOut={() => mapRef.current?.zoomOut()}
      />

      {selectedVessel && (
        <VesselCard
          vessel={selectedVessel}
          cpa={cpaMap.get(selectedVessel.mmsi)}
          onClose={() => setSelectedVessel(null)}
        />
      )}

      <BottomTimeline
        stationId={stationId}
        onChangeStation={setStationId}
        offsetHours={offsetHours}
        onChangeOffsetHours={setOffsetHours}
        baseTimeMs={baseTimeMs}
      />

      {!acceptedSafety && <DisclaimerModal onAccept={() => setAcceptedSafety(true)} />}
      {showWearableModal && <WearableModal packet={wearablePacket} onClose={() => setShowWearableModal(false)} />}
    </div>
  );
}
