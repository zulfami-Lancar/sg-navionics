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
import { QuickRail } from './components/QuickRail';
import { BottomDock, type DockTab } from './components/BottomDock';
import { VesselCard } from './components/VesselCard';
import { DisclaimerModal, WearableModal } from './components/SafetyModal';
import { fetchSingaporeWeather } from './services/dataClient';
import { connectLiveAisStream } from './services/aisClient';

export default function App() {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [acceptedSafety, setAcceptedSafety] = useState<boolean>(
    () => localStorage.getItem('sg_nav_disclaimer_v1') === '1'
  );
  const [showWearableModal, setShowWearableModal] = useState(false);
  const [theme, setTheme] = useState<DisplayTheme>('day');
  const [activeTab, setActiveTab] = useState<DockTab>(null); // Closed by default = 95% clean chart!
  const [online, setOnline] = useState(navigator.onLine);

  const [layers, setLayers] = useState<LayerVisibility>({
    openseamap: true,
    bathymetry: true,
    tss: true,
    zones: true,
    landmarks: true,
    ais: true,
    streams: false, // Off by default to reduce clutter; toggleable in Chart sheet
    wind: false,
    radar: false,
    lightning: true,
  });

  const [profile, setProfile] = useState<VesselProfile>({
    name: 'SY Singapore',
    draftMeters: 2.0,
    airDraftMeters: 12.0,
    cruiseSpeedKnots: 10,
    ukcMarginMeters: 1.0,
  });

  const [ownPos, setOwnPos] = useState<LatLng>({ lat: 1.242, lng: 103.842 });
  const [ownSog, setOwnSog] = useState<number>(8.4);
  const [ownCog, setOwnCog] = useState<number>(215);

  const [stationId, setStationId] = useState<string>('tanjong-pagar');
  const [baseTimeMs] = useState<number>(() => Date.now());
  const [offsetHours, setOffsetHours] = useState<number>(0);

  const [vessels, setVessels] = useState<AisVessel[]>(() => createSimulatedSingaporeFleet());
  const [selectedVessel, setSelectedVessel] = useState<AisVessel | null>(null);
  const [aisApiKey, setAisApiKey] = useState<string>(() => localStorage.getItem('sg_nav_ais_key') || '');
  const [aisStatus, setAisStatus] = useState<'simulated' | 'connecting' | 'live' | 'error'>('simulated');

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

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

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
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Live AISStream.io when user enters a free key, otherwise smooth Singapore Strait simulator
  useEffect(() => {
    if (aisApiKey) {
      setVessels([]);
      return connectLiveAisStream(
        aisApiKey,
        (updated) => {
          setVessels((prev) => {
            const idx = prev.findIndex((v) => v.mmsi === updated.mmsi);
            if (idx === -1) return [...prev.slice(-199), updated];
            const copy = [...prev];
            copy[idx] = updated;
            return copy;
          });
        },
        (st) => setAisStatus(st)
      );
    }

    setAisStatus('simulated');
    setVessels((prev) => (prev.length === 0 ? createSimulatedSingaporeFleet() : prev));
    const id = window.setInterval(() => {
      setVessels((prev) => stepSimulatedFleet(prev, 2, Date.now()));
    }, 2000);
    return () => window.clearInterval(id);
  }, [aisApiKey]);

  useEffect(() => {
    if (anchor.active) {
      setAnchor((prev) => evaluateAnchorWatch(prev, ownPos));
    }
  }, [ownPos, anchor.active]);

  const activeTimeMs = baseTimeMs + offsetHours * 3600000;
  const tideInfo = useMemo(() => interpolateTideHeight(ownPos, activeTimeMs), [ownPos, activeTimeMs]);
  const streams = useMemo(() => computeTidalStreams(activeTimeMs), [activeTimeMs]);

  const chartDepthAtOwnShip = 12.4;
  const effectiveDepth = computeEffectiveDepth(chartDepthAtOwnShip, tideInfo.heightMeters);
  const ukc = computeUkc(chartDepthAtOwnShip, tideInfo.heightMeters, profile.draftMeters);
  const vtis = getVtisSector(ownPos);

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

  const alertCount =
    (dangerTargets.length > 0 ? 1 : 0) +
    (weather.squallAlert?.active ? 1 : 0) +
    (anchor.active && anchor.dragging ? 1 : 0);

  const handleAcceptSafety = () => {
    localStorage.setItem('sg_nav_disclaimer_v1', '1');
    setAcceptedSafety(true);
  };

  const handlePlanRoute = (startId: string, endId: string) => {
    const startNode = SINGAPORE_NAV_GRAPH.find((n) => n.id === startId);
    const endNode = SINGAPORE_NAV_GRAPH.find((n) => n.id === endId);
    if (!startNode || !endNode) return;
    setActiveRoute(computeAutoRoute(startNode, endNode, profile, tideInfo.heightMeters));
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
        onErblClick={(pt) => setErblPoints((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]))}
        onSelectVessel={(v) => {
          setSelectedVessel(v);
          if (v) setActiveTab(null);
        }}
        mapRefOut={mapRef}
      />

      <TopHud
        sogKn={ownSog}
        effectiveDepthM={effectiveDepth}
        ukcMeters={ukc}
        theme={theme}
        onCycleTheme={() => setTheme((t) => (t === 'day' ? 'dusk' : t === 'dusk' ? 'night' : 'day'))}
        online={online}
        alertCount={alertCount}
        hasDangerAlert={dangerTargets.length > 0 || (anchor.active && anchor.dragging)}
        onOpenAlerts={() => setActiveTab('weather')}
      />

      {/* Only show compact top pill during active MOB or ERBL measurement */}
      {mob.active && (
        <div className="active-mode-banner danger">
          <span>
            MOB: {String(mobGuide.bearingDeg).padStart(3, '0')}°T • {mobGuide.distanceMeters}m • VHF Ch 16
          </span>
          <button className="btn" style={{ padding: '2px 8px', color: '#fff', borderColor: '#fff' }} onClick={handleToggleMob}>
            End
          </button>
        </div>
      )}

      {erblMode && !mob.active && (
        <div className="active-mode-banner info">
          <span>
            {erblPoints.length === 2
              ? `${haversineDistanceNm(erblPoints[0], erblPoints[1]).toFixed(2)} NM • ${Math.round(bearingDegrees(erblPoints[0], erblPoints[1]))}°T`
              : 'Tap 2 points to measure'}
          </span>
          <button
            className="btn"
            style={{ padding: '2px 8px' }}
            onClick={() => {
              setErblMode(false);
              setErblPoints([]);
            }}
          >
            Done
          </button>
        </div>
      )}

      <QuickRail
        mobActive={mob.active}
        onToggleMob={handleToggleMob}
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

      <BottomDock
        activeTab={activeTab}
        onSelectTab={(t) => {
          setActiveTab(t);
          if (t) setSelectedVessel(null);
        }}
        layers={layers}
        onToggleLayer={(key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
        stationId={stationId}
        onChangeStation={setStationId}
        offsetHours={offsetHours}
        onChangeOffsetHours={setOffsetHours}
        baseTimeMs={baseTimeMs}
        weather={weather}
        profile={profile}
        onChangeProfile={setProfile}
        activeRoute={activeRoute}
        onPlanRoute={handlePlanRoute}
        onClearRoute={() => setActiveRoute(null)}
        erblMode={erblMode}
        onToggleErbl={() => {
          setErblMode((m) => !m);
          setErblPoints([]);
        }}
        anchorActive={anchor.active}
        onToggleAnchor={handleToggleAnchor}
        vtisSector={vtis.sector}
        vtisVhf={vtis.vhf}
        vesselCount={vessels.length}
        dangerCount={dangerTargets.length}
        onOpenWearable={() => setShowWearableModal(true)}
        aisApiKey={aisApiKey}
        aisStatus={aisStatus}
        onSaveAisKey={(k) => {
          localStorage.setItem('sg_nav_ais_key', k);
          setAisApiKey(k);
        }}
      />

      {!acceptedSafety && <DisclaimerModal onAccept={handleAcceptSafety} />}
      {showWearableModal && <WearableModal packet={wearablePacket} onClose={() => setShowWearableModal(false)} />}
    </div>
  );
}
