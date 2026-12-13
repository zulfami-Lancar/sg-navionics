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
  createInitialGamificationState,
  createSimulatedSingaporeFleet,
  evaluateAnchorWatch,
  exportRouteToGpx,
  findTideExtremes,
  getRankForXp,
  getVtisSector,
  haversineDistanceNm,
  importRouteFromGpx,
  interpolateTideHeight,
  SEA_QUESTS,
  SINGAPORE_NAV_GRAPH,
  SINGAPORE_SEA_STAMPS,
  SINGAPORE_TIDE_STATIONS,
  stepSimulatedFleet,
  type AisVessel,
  type AnchorWatchState,
  type CpaResult,
  type DisplayTheme,
  type GamificationState,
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
import { AccountModal } from './components/AccountModal';
import { EmergencyModal } from './components/EmergencyModal';
import { CaptainsLogModal } from './components/CaptainsLogModal';
import { FrontMenu, type PlayableShip, type StraitMission } from './components/FrontMenu';
import { fetchSingaporeWeather } from './services/dataClient';
import { connectLiveAisStream } from './services/aisClient';
import { playRewardFanfare, playSonarPing, playUiClick } from './services/soundFx';
import {
  deleteRouteFromCloud,
  deleteWaypointFromCloud,
  fetchSession,
  saveRouteToCloud,
  saveWaypointToCloud,
  syncProfileToCloud,
  type AuthUser,
  type CloudUserBundle,
  type SavedWaypoint,
} from './services/authClient';
import { playMarineAlarm } from './services/offlineCache';

export default function App() {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [showFrontMenu, setShowFrontMenu] = useState<boolean>(true);
  const [activeMission, setActiveMission] = useState<StraitMission | null>(null);
  const [sonarPulseKey, setSonarPulseKey] = useState<number>(0);
  const [throttlePct, setThrottlePct] = useState<number>(100);
  const [acceptedSafety, setAcceptedSafety] = useState<boolean>(
    () => localStorage.getItem('sg_nav_disclaimer_v1') === '1'
  );
  const [showWearableModal, setShowWearableModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [showLogbookModal, setShowLogbookModal] = useState(false);
  const [xpToast, setXpToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [gamification, setGamification] = useState<GamificationState>(() => {
    try {
      const raw = localStorage.getItem('sg_nav_gamification_v1');
      return raw ? (JSON.parse(raw) as GamificationState) : createInitialGamificationState();
    } catch {
      return createInitialGamificationState();
    }
  });
  const [unitSystem, setUnitSystem] = useState<'nautical' | 'metric'>(
    () => (localStorage.getItem('sg_nav_units') === 'metric' ? 'metric' : 'nautical')
  );
  const [user, setUser] = useState<AuthUser | null>(null);

  const [theme, setTheme] = useState<DisplayTheme>('day');
  const [courseUp, setCourseUp] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [activeTab, setActiveTab] = useState<DockTab>(null);
  const [online, setOnline] = useState(navigator.onLine);

  const [layers, setLayers] = useState<LayerVisibility>({
    openseamap: true,
    bathymetry: true,
    tss: true,
    zones: true,
    landmarks: true,
    ais: true,
    streams: false,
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
    rainfallStations: [],
    lightningStrikes: [],
    forecast2h: 'Loading NEA Singapore weather...',
    forecast24h: '',
    waveHeightMeters: 0.6,
    swellDirectionDeg: 205,
    pressureHpa: 1009,
  });

  const [activeRoute, setActiveRoute] = useState<PlannedRoute | null>(null);
  const [savedRoutes, setSavedRoutes] = useState<PlannedRoute[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('sg_nav_saved_routes') || '[]');
    } catch {
      return [];
    }
  });
  const [savedWaypoints, setSavedWaypoints] = useState<SavedWaypoint[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('sg_nav_saved_waypoints') || '[]');
    } catch {
      return [];
    }
  });

  const [plotMode, setPlotMode] = useState<'none' | 'route' | 'waypoint'>('none');
  const [customRoutePts, setCustomRoutePts] = useState<LatLng[]>([]);
  const [erblMode, setErblMode] = useState(false);
  const [erblPoints, setErblPoints] = useState<LatLng[]>([]);

  const [recordingTrack, setRecordingTrack] = useState(false);
  const [recordedTrack, setRecordedTrack] = useState<[number, number][]>([]);
  const [recordedDistNm, setRecordedDistNm] = useState(0);
  const [navigating, setNavigating] = useState(false);
  const [activeWpIdx, setActiveWpIdx] = useState(1);
  const [demoUnderway, setDemoUnderway] = useState(false);

  const [anchor, setAnchor] = useState<AnchorWatchState>({
    active: false,
    anchorPos: null,
    radiusMeters: 60,
    currentDistanceMeters: 0,
    dragging: false,
  });
  const [mob, setMob] = useState<MobState>({ active: false, pos: null, triggeredAt: null });

  const applyCloudBundle = (bundle: CloudUserBundle) => {
    setUser(bundle.user);
    if (bundle.profile) {
      setProfile({
        name: bundle.profile.vessel_name,
        draftMeters: bundle.profile.draft_m,
        airDraftMeters: bundle.profile.air_draft_m,
        cruiseSpeedKnots: bundle.profile.cruise_speed_kn,
        ukcMarginMeters: bundle.profile.ukc_margin_m,
      });
      setStationId(bundle.profile.preferred_station || 'tanjong-pagar');
      setTheme(bundle.profile.theme || 'day');
      if (bundle.profile.ais_api_key) {
        setAisApiKey(bundle.profile.ais_api_key);
      }
    }
    if (bundle.routes) setSavedRoutes(bundle.routes);
    if (bundle.waypoints) setSavedWaypoints(bundle.waypoints);
  };

  // Restore cloud session on boot
  useEffect(() => {
    fetchSession().then((bundle) => {
      if (bundle) applyCloudBundle(bundle);
    });
  }, []);

  // Persist local copies & sync profile to Cloudflare D1 when logged in
  useEffect(() => {
    localStorage.setItem('sg_nav_saved_routes', JSON.stringify(savedRoutes));
  }, [savedRoutes]);

  useEffect(() => {
    localStorage.setItem('sg_nav_saved_waypoints', JSON.stringify(savedWaypoints));
  }, [savedWaypoints]);

  useEffect(() => {
    localStorage.setItem('sg_nav_gamification_v1', JSON.stringify(gamification));
  }, [gamification]);

  const showToast = (msg: string) => {
    setXpToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setXpToast(null), 3200);
  };

  const awardQuest = (questId: string) => {
    const q = SEA_QUESTS.find((item) => item.id === questId);
    if (!q) return;
    setGamification((prev) => {
      if (prev.completedQuests.includes(questId)) return prev;
      const prevRank = getRankForXp(prev.xp).current.level;
      const nextXp = prev.xp + q.xp;
      const nextRank = getRankForXp(nextXp).current;
      if (nextRank.level > prevRank) {
        showToast(`🎉 RANK UP! Lv.${nextRank.level} ${nextRank.title} (${nextRank.badge})`);
        playRewardFanfare(audioEnabled);
      } else {
        showToast(`${q.icon} Quest Complete: ${q.title} (+${q.xp} XP)`);
        playRewardFanfare(audioEnabled);
      }
      return {
        ...prev,
        xp: nextXp,
        completedQuests: [...prev.completedQuests, questId],
      };
    });
  };

  const unlockStamp = (stampId: string) => {
    const st = SINGAPORE_SEA_STAMPS.find((s) => s.id === stampId);
    if (!st) return;
    setGamification((prev) => {
      if (prev.unlockedStamps.includes(stampId)) return prev;
      const nextXp = prev.xp + st.xp;
      showToast(`${st.icon} Sea Stamp Unlocked: ${st.name} (+${st.xp} XP)`);
      playRewardFanfare(audioEnabled);
      return {
        ...prev,
        xp: nextXp,
        unlockedStamps: [...prev.unlockedStamps, stampId],
      };
    });
  };

  const spotVessel = (v: AisVessel) => {
    setGamification((prev) => {
      if (prev.spottedVessels.some((s) => s.mmsi === v.mmsi)) return prev;
      const nextSpotted = [{ mmsi: v.mmsi, name: v.name, category: v.category }, ...prev.spottedVessels];
      const bonusQuest =
        nextSpotted.length >= 3 && !prev.completedQuests.includes('q-ship-spotter');
      const addedXp = 25 + (bonusQuest ? 75 : 0);
      showToast(
        bonusQuest
          ? `🚢 Quest Complete: Strait Spotter (+100 XP)`
          : `🔭 Ship Logged: ${v.name} (+25 XP)`
      );
      return {
        ...prev,
        xp: prev.xp + addedXp,
        spottedVessels: nextSpotted,
        completedQuests: bonusQuest ? [...prev.completedQuests, 'q-ship-spotter'] : prev.completedQuests,
      };
    });
  };

  useEffect(() => {
    if (!user) return;
    const t = window.setTimeout(() => {
      syncProfileToCloud(profile, stationId, theme, aisApiKey).catch(() => {});
    }, 800);
    return () => window.clearTimeout(t);
  }, [user, profile, stationId, theme, aisApiKey]);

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
          const nextPos = { lat: latitude, lng: longitude };
          setOwnPos((prev) => {
            if (recordingTrack) {
              const seg = haversineDistanceNm(prev, nextPos);
              if (seg > 0.005) {
                setRecordedDistNm((d) => d + seg);
                setRecordedTrack((tr) => [...tr, [longitude, latitude]]);
              }
            }
            return nextPos;
          });
          if (speed !== null) setOwnSog(Number((speed * 1.94384).toFixed(1)));
          if (heading !== null && !Number.isNaN(heading)) setOwnCog(heading);
        }
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [recordingTrack]);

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
      setAnchor((prev) => {
        const next = evaluateAnchorWatch(prev, ownPos);
        if (next.dragging && !prev.dragging && audioEnabled) {
          playMarineAlarm('danger');
        }
        return next;
      });
    }
  }, [ownPos, anchor.active, audioEnabled]);

  // Keyboard steering (W/A/S/D or Arrow keys) when Helm Cockpit is active
  useEffect(() => {
    if (!demoUnderway || showFrontMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setOwnCog((c) => (c - 10 + 360) % 360);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setOwnCog((c) => (c + 10) % 360);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        setThrottlePct((t) => Math.min(100, t + 25));
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setThrottlePct((t) => Math.max(0, t - 25));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [demoUnderway, showFrontMenu]);

  // Optional on-land Demo Underway / Interactive Helm simulator
  useEffect(() => {
    if (!demoUnderway) return;
    const id = window.setInterval(() => {
      const effectiveSpeed = Math.max(0, (profile.cruiseSpeedKnots * throttlePct) / 100);
      setOwnSog(Number(effectiveSpeed.toFixed(1)));
      if (effectiveSpeed < 0.2) return;

      setOwnPos((prev) => {
        const target =
          navigating && activeRoute && activeRoute.waypoints[activeWpIdx]
            ? activeRoute.waypoints[activeWpIdx]
            : null;
        const headingDeg = ownCog;
        const stepNm = (effectiveSpeed / 3600) * 5;
        const rad = (headingDeg * Math.PI) / 180;
        const nextPos = {
          lat: prev.lat + (stepNm * Math.cos(rad)) / 60,
          lng: prev.lng + (stepNm * Math.sin(rad)) / (60 * Math.cos((prev.lat * Math.PI) / 180)),
        };

        if (recordingTrack) {
          setRecordedDistNm((d) => d + stepNm);
          setRecordedTrack((tr) => [...tr, [nextPos.lng, nextPos.lat]]);
        }

        // Accumulate nautical miles sailed & auto-discover nearby Singapore Sea Stamps
        setGamification((g) => {
          const nextNm = g.totalNmSailed + stepNm;
          if (nextNm >= 0.5 && !g.completedQuests.includes('q-sea-trial')) {
            showToast('⛵ Quest Complete: Underway Sea Trial (+120 XP)');
            playRewardFanfare(audioEnabled);
            return {
              ...g,
              totalNmSailed: nextNm,
              xp: g.xp + 120,
              completedQuests: [...g.completedQuests, 'q-sea-trial'],
            };
          }
          return { ...g, totalNmSailed: nextNm };
        });

        for (const st of SINGAPORE_SEA_STAMPS) {
          if (haversineDistanceNm(nextPos, st) < 0.6) {
            unlockStamp(st.id);
          }
        }

        if (target && haversineDistanceNm(nextPos, target) < 0.2) {
          if (activeRoute && activeWpIdx < activeRoute.waypoints.length - 1) {
            setActiveWpIdx((i) => i + 1);
            const nextWp = activeRoute.waypoints[activeWpIdx + 1];
            if (nextWp) setOwnCog(bearingDegrees(nextPos, nextWp));
          } else {
            setNavigating(false);
            if (activeMission) {
              const reward = activeMission.xpReward;
              const title = activeMission.title;
              setGamification((g) => ({ ...g, xp: g.xp + reward }));
              showToast(`🏆 MISSION COMPLETE: ${title} (+${reward} XP)`);
              playRewardFanfare(audioEnabled);
              setActiveMission(null);
            }
          }
        }
        return nextPos;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [demoUnderway, throttlePct, navigating, activeRoute, activeWpIdx, ownCog, profile.cruiseSpeedKnots, recordingTrack, activeMission, audioEnabled]);

  // Auto-advance active waypoint on real GPS too
  useEffect(() => {
    if (!navigating || !activeRoute) return;
    const target = activeRoute.waypoints[activeWpIdx];
    if (target && haversineDistanceNm(ownPos, target) < 0.15) {
      if (activeWpIdx < activeRoute.waypoints.length - 1) {
        setActiveWpIdx((i) => i + 1);
      } else {
        setNavigating(false);
      }
    }
  }, [ownPos, navigating, activeRoute, activeWpIdx]);

  const nextWaypoint =
    navigating && activeRoute && activeRoute.waypoints[activeWpIdx]
      ? activeRoute.waypoints[activeWpIdx]
      : null;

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

  const handleSelectPlayableShip = (ship: PlayableShip) => {
    playUiClick(audioEnabled);
    setProfile({
      name: ship.name,
      draftMeters: ship.draftMeters,
      airDraftMeters: 12,
      cruiseSpeedKnots: ship.cruiseSpeedKnots,
      ukcMarginMeters: ship.ukcMarginMeters,
    });
  };

  const handleStartMission = (mission: StraitMission) => {
    playUiClick(audioEnabled);
    const startNode = SINGAPORE_NAV_GRAPH.find((n) => n.id === mission.startNodeId);
    const endNode = SINGAPORE_NAV_GRAPH.find((n) => n.id === mission.endNodeId);
    if (!startNode || !endNode) return;
    const route = computeAutoRoute(startNode, endNode, profile, tideInfo.heightMeters);
    setOwnPos({ lat: startNode.lat, lng: startNode.lng });
    setActiveRoute(route);
    setActiveMission(mission);
    setActiveWpIdx(1);
    setNavigating(true);
    setDemoUnderway(true);
    setThrottlePct(100);
    if (route.waypoints[1]) {
      setOwnCog(bearingDegrees(startNode, route.waypoints[1]));
    }
    setShowFrontMenu(false);
    setAcceptedSafety(true);
    localStorage.setItem('sg_nav_disclaimer_v1', '1');
    awardQuest('q-island-hopper');
    showToast(`🎯 Mission Started: ${mission.title} (+${mission.xpReward} XP)`);
    mapRef.current?.flyTo({ center: [startNode.lng, startNode.lat], zoom: 12.6 });
  };

  const handleSonarPing = () => {
    playSonarPing(audioEnabled);
    setSonarPulseKey((k) => k + 1);
    // Find nearest undiscovered Sea Stamp & nearest AIS ship
    const undiscovered = SINGAPORE_SEA_STAMPS.filter((s) => !gamification.unlockedStamps.includes(s.id));
    let nearestStamp = undiscovered[0];
    let minStampDist = Infinity;
    for (const s of undiscovered) {
      const d = haversineDistanceNm(ownPos, s);
      if (d < minStampDist) {
        minStampDist = d;
        nearestStamp = s;
      }
    }
    let nearestShip = vessels[0];
    let minShipDist = Infinity;
    for (const v of vessels) {
      const d = haversineDistanceNm(ownPos, v);
      if (d < minShipDist) {
        minShipDist = d;
        nearestShip = v;
      }
    }
    if (nearestStamp) {
      const brg = Math.round(bearingDegrees(ownPos, nearestStamp));
      showToast(
        `📡 SONAR: ${nearestStamp.icon} ${nearestStamp.name} ${minStampDist.toFixed(1)} NM (${brg}°T)` +
          (nearestShip ? ` • Ship ${minShipDist.toFixed(1)} NM` : '')
      );
    } else {
      showToast(`📡 SONAR: All 10 SG Stamps collected! Nearest ship: ${nearestShip?.name ?? 'None'}`);
    }
  };

  const handlePlanRoute = (startId: string, endId: string) => {
    const startNode = SINGAPORE_NAV_GRAPH.find((n) => n.id === startId);
    const endNode = SINGAPORE_NAV_GRAPH.find((n) => n.id === endId);
    if (!startNode || !endNode) return;
    setActiveRoute(computeAutoRoute(startNode, endNode, profile, tideInfo.heightMeters));
  };

  const handleMapTap = (pt: LatLng) => {
    if (erblMode) {
      setErblPoints((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]));
      return;
    }
    if (plotMode === 'waypoint') {
      const name = window.prompt('Name this Singapore waypoint (e.g. Lazarus Anchorage, Fishing Spot):', `Spot ${savedWaypoints.length + 1}`);
      if (name) {
        const wp: SavedWaypoint = {
          id: `wp-${Date.now()}`,
          name: name.trim(),
          lat: pt.lat,
          lng: pt.lng,
          category: 'favorite',
        };
        setSavedWaypoints((prev) => [wp, ...prev]);
        saveWaypointToCloud(wp).catch(() => {});
        awardQuest('q-cartographer');
      }
      setPlotMode('none');
      return;
    }
    if (plotMode === 'route') {
      const nextPts = [...customRoutePts, pt];
      setCustomRoutePts(nextPts);
      let totalNm = 0;
      for (let i = 1; i < nextPts.length; i++) {
        totalNm += haversineDistanceNm(nextPts[i - 1], nextPts[i]);
      }
      setActiveRoute({
        id: `custom-${Date.now()}`,
        name: `Custom Route (${nextPts.length} WPTs)`,
        waypoints: nextPts.map((p, idx) => ({ id: `cwp-${idx}`, name: `WP ${idx + 1}`, lat: p.lat, lng: p.lng })),
        totalDistanceNm: Number(totalNm.toFixed(2)),
        estimatedMinutes: Math.round((totalNm / Math.max(1, profile.cruiseSpeedKnots)) * 60),
        minDepthMeters: effectiveDepth,
        warnings: [],
      });
    }
  };

  const handleSaveActiveRoute = () => {
    if (!activeRoute) return;
    setSavedRoutes((prev) => [activeRoute, ...prev.filter((r) => r.id !== activeRoute.id)]);
    saveRouteToCloud(activeRoute).catch(() => {});
  };

  const handleExportTrackGpx = () => {
    if (recordedTrack.length < 2) return;
    const gpx = exportRouteToGpx({
      id: `track-${Date.now()}`,
      name: `SG Trip Track (${recordedDistNm.toFixed(2)} NM)`,
      waypoints: recordedTrack.map(([lng, lat], i) => ({ id: `t-${i}`, name: `PT ${i + 1}`, lat, lng })),
      totalDistanceNm: Number(recordedDistNm.toFixed(2)),
      estimatedMinutes: 0,
      minDepthMeters: 0,
      warnings: [],
    });
    const blob = new Blob([gpx], { type: 'application/gpx+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sg-navionics-track-${Date.now()}.gpx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleAnchor = () => {
    setAnchor((prev) => {
      if (!prev.active) awardQuest('q-safe-anchor');
      return prev.active
        ? { active: false, anchorPos: null, radiusMeters: 60, currentDistanceMeters: 0, dragging: false }
        : { active: true, anchorPos: ownPos, radiusMeters: 60, currentDistanceMeters: 0, dragging: false };
    });
  };

  const handleToggleMob = () => {
    setMob((prev) => {
      if (!prev.active && audioEnabled) playMarineAlarm('danger');
      return prev.active
        ? { active: false, pos: null, triggeredAt: null }
        : { active: true, pos: ownPos, triggeredAt: Date.now() };
    });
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
        plotMode={plotMode}
        savedWaypoints={savedWaypoints}
        unlockedStamps={gamification.unlockedStamps}
        recordedTrack={recordedTrack}
        nextWaypoint={nextWaypoint}
        courseUp={courseUp}
        ownCog={ownCog}
        onMapTap={handleMapTap}
        onSelectVessel={(v) => {
          setSelectedVessel(v);
          if (v) {
            setActiveTab(null);
            spotVessel(v);
          }
        }}
        mapRefOut={mapRef}
      />

      <TopHud
        sogKn={ownSog}
        cogDeg={ownCog}
        unitSystem={unitSystem}
        effectiveDepthM={effectiveDepth}
        ukcMeters={ukc}
        theme={theme}
        onCycleTheme={() => {
          playUiClick(audioEnabled);
          setTheme((t) => (t === 'day' ? 'dusk' : t === 'dusk' ? 'night' : 'day'));
        }}
        online={online}
        alertCount={alertCount}
        hasDangerAlert={dangerTargets.length > 0 || (anchor.active && anchor.dragging)}
        onOpenAlerts={() => setActiveTab('weather')}
        user={user}
        onOpenAccount={() => setShowAccountModal(true)}
        rankBadge={getRankForXp(gamification.xp).current.badge}
        rankLevel={getRankForXp(gamification.xp).current.level}
        onOpenLogbook={() => setShowLogbookModal(true)}
        onOpenMenu={() => {
          playUiClick(audioEnabled);
          setShowFrontMenu(true);
        }}
      />

      {sonarPulseKey > 0 && <div key={sonarPulseKey} className="sonar-pulse-overlay" />}
      {xpToast && <div className="xp-toast">{xpToast}</div>}

      {mob.active && (
        <div className="active-mode-banner danger">
          <span>
            MOB: {String(mobGuide.bearingDeg).padStart(3, '0')}°T • {mobGuide.distanceMeters}m • VHF Ch 16
          </span>
          <button
            className="btn"
            style={{ padding: '2px 7px', color: '#fff', borderColor: '#fff' }}
            onClick={() => setShowEmergencyModal(true)}
          >
            VHF
          </button>
          <button className="btn" style={{ padding: '2px 8px', color: '#fff', borderColor: '#fff' }} onClick={handleToggleMob}>
            End
          </button>
        </div>
      )}

      {!mob.active && erblMode && (
        <div className="active-mode-banner info">
          <span>
            {erblPoints.length === 2
              ? `${haversineDistanceNm(erblPoints[0], erblPoints[1]).toFixed(2)} NM • ${Math.round(bearingDegrees(erblPoints[0], erblPoints[1]))}°T`
              : 'Tap 2 points to measure'}
          </span>
          <button className="btn" style={{ padding: '2px 8px' }} onClick={() => { setErblMode(false); setErblPoints([]); }}>
            Done
          </button>
        </div>
      )}

      {!mob.active && !erblMode && plotMode !== 'none' && (
        <div className="active-mode-banner info">
          <span>
            {plotMode === 'waypoint'
              ? 'Tap chart to drop a saved waypoint'
              : `Tap chart to add route waypoints (${customRoutePts.length} pts${activeRoute ? ` • ${activeRoute.totalDistanceNm} NM` : ''})`}
          </span>
          <button
            className="btn"
            style={{ padding: '2px 8px' }}
            onClick={() => {
              setPlotMode('none');
              setCustomRoutePts([]);
            }}
          >
            Done
          </button>
        </div>
      )}

      {!mob.active && !erblMode && plotMode === 'none' && nextWaypoint && (
        <div className="active-mode-banner info">
          <span>
            🧭 {nextWaypoint.name}: {String(Math.round(bearingDegrees(ownPos, nextWaypoint))).padStart(3, '0')}°T •{' '}
            {haversineDistanceNm(ownPos, nextWaypoint).toFixed(2)} NM •{' '}
            {Math.round((haversineDistanceNm(ownPos, nextWaypoint) / Math.max(1, ownSog)) * 60)} min
          </span>
          <button className="btn" style={{ padding: '2px 8px' }} onClick={() => setNavigating(false)}>
            Stop
          </button>
        </div>
      )}

      <QuickRail
        mobActive={mob.active}
        onToggleMob={handleToggleMob}
        courseUp={courseUp}
        onToggleCourseUp={() => {
          playUiClick(audioEnabled);
          setCourseUp((c) => !c);
        }}
        helmActive={demoUnderway}
        onToggleHelm={() => {
          playUiClick(audioEnabled);
          setDemoUnderway((d) => !d);
          setActiveTab(null);
        }}
        onSonarPing={handleSonarPing}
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

      {/* Interactive Helm Steering & Throttle Cockpit */}
      {demoUnderway && !activeTab && !selectedVessel && (
        <div className="helm-pad">
          <button
            className="helm-btn"
            onClick={() => {
              playUiClick(audioEnabled);
              setOwnCog((c) => (c - 15 + 360) % 360);
            }}
            title="Turn Port 15° (A / Left Arrow)"
          >
            ◀
          </button>
          <div style={{ textAlign: 'center', minWidth: 96, lineHeight: 1.15 }}>
            <div style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 800 }}>
              {activeMission ? `🎯 ${activeMission.title.slice(0, 14)}` : profile.name}
            </div>
            <div style={{ fontSize: 12, fontWeight: 800 }}>
              {String(Math.round(ownCog)).padStart(3, '0')}°T • {ownSog.toFixed(1)}kn
            </div>
          </div>
          <button
            className="helm-btn"
            onClick={() => {
              playUiClick(audioEnabled);
              setOwnCog((c) => (c + 15) % 360);
            }}
            title="Turn Starboard 15° (D / Right Arrow)"
          >
            ▶
          </button>
          <button
            className="btn primary"
            style={{ padding: '5px 8px', borderRadius: 999, fontSize: 10 }}
            onClick={() => {
              playUiClick(audioEnabled);
              setThrottlePct((t) => (t === 100 ? 50 : t === 50 ? 0 : 100));
            }}
            title="Cycle Throttle (W/S)"
          >
            {throttlePct === 0 ? 'STOP' : `${throttlePct}%`}
          </button>
          <button
            className="btn danger"
            style={{ padding: '5px 8px', borderRadius: 999, fontSize: 10 }}
            onClick={() => setDemoUnderway(false)}
          >
            ✕
          </button>
        </div>
      )}

      <BottomDock
        activeTab={activeTab}
        onSelectTab={(t) => {
          setActiveTab(t);
          if (t) setSelectedVessel(null);
        }}
        layers={layers}
        onToggleLayer={(key) => {
          setLayers((prev) => {
            const nextVal = !prev[key];
            if ((key === 'radar' || key === 'wind') && nextVal) awardQuest('q-storm-watcher');
            return { ...prev, [key]: nextVal };
          });
        }}
        stationId={stationId}
        onChangeStation={setStationId}
        offsetHours={offsetHours}
        onChangeOffsetHours={(h) => {
          setOffsetHours(h);
          if (h > 0) awardQuest('q-tide-master');
        }}
        baseTimeMs={baseTimeMs}
        weather={weather}
        profile={profile}
        onChangeProfile={setProfile}
        activeRoute={activeRoute}
        navigating={navigating}
        onToggleNavigate={() => {
          setNavigating((n) => {
            if (!n) {
              setActiveWpIdx(1);
              awardQuest('q-island-hopper');
            }
            return !n;
          });
        }}
        demoUnderway={demoUnderway}
        onToggleDemoUnderway={() => setDemoUnderway((d) => !d)}
        onFlyToLocation={(lat, lng) => mapRef.current?.flyTo({ center: [lng, lat], zoom: 13.8 })}
        savedRoutes={savedRoutes}
        onPlanRoute={handlePlanRoute}
        onSaveActiveRoute={handleSaveActiveRoute}
        onLoadSavedRoute={(r) => setActiveRoute(r)}
        onDeleteSavedRoute={(id) => {
          setSavedRoutes((prev) => prev.filter((r) => r.id !== id));
          deleteRouteFromCloud(id).catch(() => {});
        }}
        onClearRoute={() => {
          setActiveRoute(null);
          setNavigating(false);
          setCustomRoutePts([]);
        }}
        savedWaypoints={savedWaypoints}
        onDeleteWaypoint={(id) => {
          setSavedWaypoints((prev) => prev.filter((w) => w.id !== id));
          deleteWaypointFromCloud(id).catch(() => {});
        }}
        onFlyToWaypoint={(wp) => mapRef.current?.flyTo({ center: [wp.lng, wp.lat], zoom: 14 })}
        plotMode={plotMode}
        onSetPlotMode={(m) => {
          setErblMode(false);
          setPlotMode(m);
          if (m === 'route') setCustomRoutePts([]);
        }}
        erblMode={erblMode}
        onToggleErbl={() => {
          setPlotMode('none');
          setErblMode((m) => !m);
          setErblPoints([]);
        }}
        anchorActive={anchor.active}
        onToggleAnchor={handleToggleAnchor}
        recordingTrack={recordingTrack}
        recordedDistNm={recordedDistNm}
        onToggleRecording={() => {
          setRecordingTrack((r) => {
            if (!r) {
              setRecordedTrack([[ownPos.lng, ownPos.lat]]);
              setRecordedDistNm(0);
            }
            return !r;
          });
        }}
        onExportTrackGpx={handleExportTrackGpx}
        audioEnabled={audioEnabled}
        onToggleAudio={() => setAudioEnabled((a) => !a)}
        vtisSector={vtis.sector}
        vtisVhf={vtis.vhf}
        vesselCount={vessels.length}
        dangerCount={dangerTargets.length}
        onOpenWearable={() => setShowWearableModal(true)}
        onOpenEmergency={() => setShowEmergencyModal(true)}
        onImportGpxFile={(xml) => {
          const parsed = importRouteFromGpx(xml, profile.cruiseSpeedKnots);
          if (parsed) {
            setActiveRoute(parsed);
            setActiveTab(null);
            const first = parsed.waypoints[0];
            if (first) mapRef.current?.flyTo({ center: [first.lng, first.lat], zoom: 12.5 });
          } else {
            window.alert('Could not find at least 2 valid waypoints in that GPX file.');
          }
        }}
        unitSystem={unitSystem}
        onToggleUnitSystem={() => {
          setUnitSystem((u) => {
            const next = u === 'nautical' ? 'metric' : 'nautical';
            localStorage.setItem('sg_nav_units', next);
            return next;
          });
        }}
        aisApiKey={aisApiKey}
        aisStatus={aisStatus}
        onSaveAisKey={(k) => {
          localStorage.setItem('sg_nav_ais_key', k);
          setAisApiKey(k);
        }}
      />

      {showFrontMenu && (
        <FrontMenu
          gamification={gamification}
          profile={profile}
          user={user}
          onSelectShip={handleSelectPlayableShip}
          onSetSail={() => {
            playUiClick(audioEnabled);
            setShowFrontMenu(false);
            setAcceptedSafety(true);
            localStorage.setItem('sg_nav_disclaimer_v1', '1');
          }}
          onStartMission={handleStartMission}
          onOpenLogbook={() => setShowLogbookModal(true)}
          onOpenAccount={() => setShowAccountModal(true)}
        />
      )}

      {!showFrontMenu && !acceptedSafety && <DisclaimerModal onAccept={handleAcceptSafety} />}
      {showWearableModal && <WearableModal packet={wearablePacket} onClose={() => setShowWearableModal(false)} />}
      {showEmergencyModal && <EmergencyModal onClose={() => setShowEmergencyModal(false)} />}
      {showLogbookModal && (
        <CaptainsLogModal
          state={gamification}
          onFlyToStamp={(lat, lng, stampId) => {
            mapRef.current?.flyTo({ center: [lng, lat], zoom: 14 });
            unlockStamp(stampId);
          }}
          onClose={() => setShowLogbookModal(false)}
        />
      )}
      {showAccountModal && (
        <AccountModal
          user={user}
          savedRouteCount={savedRoutes.length}
          savedWaypointCount={savedWaypoints.length}
          onAuthSuccess={applyCloudBundle}
          onLogout={() => setUser(null)}
          onClose={() => setShowAccountModal(false)}
        />
      )}
    </div>
  );
}
