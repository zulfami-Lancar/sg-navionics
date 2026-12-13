import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import {
  bearingDegrees,
  haversineDistanceNm,
  SINGAPORE_SEA_STAMPS,
  type AisVessel,
  type AnchorWatchState,
  type CpaResult,
  type DisplayTheme,
  type LatLng,
  type MobState,
  type PlannedRoute,
  type TidalStreamVector,
  type VesselProfile,
  type WeatherSnapshot,
} from '@sg-navionics/core';
import {
  BATHYMETRY_GEOJSON,
  LANDMARKS_GEOJSON,
  SINGAPORE_BOUNDS,
  SINGAPORE_CENTER,
  SOUNDINGS_GEOJSON,
  TSS_GEOJSON,
  VTIS_SECTORS_GEOJSON,
  ZONES_GEOJSON,
} from '@sg-navionics/sg-geodata';

import type { SavedWaypoint } from '../services/authClient';

export interface LayerVisibility {
  openseamap: boolean;
  bathymetry: boolean;
  tss: boolean;
  zones: boolean;
  landmarks: boolean;
  ais: boolean;
  streams: boolean;
  wind: boolean;
  radar: boolean;
  lightning: boolean;
}

interface NavChartProps {
  theme: DisplayTheme;
  layers: LayerVisibility;
  vessels: AisVessel[];
  cpaMap: Map<string, CpaResult>;
  ownPos: LatLng;
  tideHeightMeters: number;
  profile: VesselProfile;
  streams: TidalStreamVector[];
  weather: WeatherSnapshot;
  activeRoute: PlannedRoute | null;
  anchor: AnchorWatchState;
  mob: MobState;
  erblMode: boolean;
  erblPoints: LatLng[];
  plotMode: 'none' | 'route' | 'waypoint';
  savedWaypoints: SavedWaypoint[];
  unlockedStamps: string[];
  recordedTrack: [number, number][];
  nextWaypoint: LatLng | null;
  courseUp: boolean;
  ownCog: number;
  onMapTap: (pt: LatLng) => void;
  onSelectVessel: (vessel: AisVessel | null) => void;
  mapRefOut: React.MutableRefObject<maplibregl.Map | null>;
}

const THEME_PALETTES: Record<
  DisplayTheme,
  {
    land: string;
    water: string;
    coastline: string;
    maritimeBorder: string;
    soundingText: string;
    labelHalo: string;
  }
> = {
  day: {
    land: '#eae4d0',
    water: '#d6ecfb',
    coastline: '#7d93a5',
    maritimeBorder: '#94a3b8',
    soundingText: '#0f3d63',
    labelHalo: '#d6ecfb',
  },
  dusk: {
    land: '#1e2633',
    water: '#0c1c30',
    coastline: '#475569',
    maritimeBorder: '#64748b',
    soundingText: '#7dd3fc',
    labelHalo: '#0c1c30',
  },
  night: {
    land: '#120505',
    water: '#04070c',
    coastline: '#7f1d1d',
    maritimeBorder: '#991b1b',
    soundingText: '#ef4444',
    labelHalo: '#04070c',
  },
};

function createCirclePolygon(center: LatLng, radiusMeters: number, steps = 48) {
  const coords: [number, number][] = [];
  const dLat = radiusMeters / 111320;
  const dLng = radiusMeters / (111320 * Math.cos((center.lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    coords.push([center.lng + dLng * Math.cos(angle), center.lat + dLat * Math.sin(angle)]);
  }
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'Polygon' as const, coordinates: [coords] },
  };
}

/** Creates a crisp directional marine vessel triangle (pointing North) for SDF tinting & rotation */
function createShipSdfIcon(): ImageData {
  const size = 36;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(size / 2, 3);
  ctx.lineTo(size - 7, size - 5);
  ctx.lineTo(size / 2, size - 11);
  ctx.lineTo(7, size - 5);
  ctx.closePath();
  ctx.fill();
  return ctx.getImageData(0, 0, size, size);
}

/** Creates a directional wind/current arrow (pointing North) for SDF rotation */
function createArrowSdfIcon(): ImageData {
  const size = 36;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(size / 2, 3);
  ctx.lineTo(size - 9, 15);
  ctx.lineTo(size / 2 + 3, 15);
  ctx.lineTo(size / 2 + 3, size - 4);
  ctx.lineTo(size / 2 - 3, size - 4);
  ctx.lineTo(size / 2 - 3, 15);
  ctx.lineTo(9, 15);
  ctx.closePath();
  ctx.fill();
  return ctx.getImageData(0, 0, size, size);
}

export const NavChart: React.FC<NavChartProps> = ({
  theme,
  layers,
  vessels,
  cpaMap,
  ownPos,
  tideHeightMeters,
  profile,
  streams,
  weather,
  activeRoute,
  anchor,
  mob,
  erblMode,
  erblPoints,
  plotMode,
  savedWaypoints,
  unlockedStamps,
  recordedTrack,
  nextWaypoint,
  courseUp,
  ownCog,
  onMapTap,
  onSelectVessel,
  mapRefOut,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const interactiveTapRef = useRef(false);
  const onMapTapRef = useRef(onMapTap);
  const vesselsRef = useRef(vessels);
  const onSelectVesselRef = useRef(onSelectVessel);

  interactiveTapRef.current = erblMode || plotMode !== 'none';
  onMapTapRef.current = onMapTap;
  vesselsRef.current = vessels;
  onSelectVesselRef.current = onSelectVessel;

  useEffect(() => {
    if (!containerRef.current) return;
    const p = THEME_PALETTES[theme];

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: SINGAPORE_CENTER,
      zoom: 11.4,
      minZoom: 9.5,
      maxZoom: 17,
      maxBounds: SINGAPORE_BOUNDS,
      attributionControl: false,
      style: {
        version: 8,
        glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        sources: {
          openfreemap: {
            type: 'vector',
            url: 'https://tiles.openfreemap.org/planet',
          },
          openseamap: {
            type: 'raster',
            tiles: ['https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenSeaMap',
          },
        },
        layers: [
          { id: 'nautical-land', type: 'background', paint: { 'background-color': p.land } },
          {
            id: 'nautical-water',
            type: 'fill',
            source: 'openfreemap',
            'source-layer': 'water',
            paint: { 'fill-color': p.water },
          },
          {
            id: 'nautical-coastline',
            type: 'line',
            source: 'openfreemap',
            'source-layer': 'water',
            paint: { 'line-color': p.coastline, 'line-width': 1.1 },
          },
          {
            id: 'maritime-boundary',
            type: 'line',
            source: 'openfreemap',
            'source-layer': 'boundary',
            filter: ['==', ['get', 'maritime'], 1],
            paint: {
              'line-color': p.maritimeBorder,
              'line-width': 1,
              'line-dasharray': [5, 4],
              'line-opacity': 0.6,
            },
          },
          {
            id: 'seamark-overlay',
            type: 'raster',
            source: 'openseamap',
            paint: { 'raster-opacity': 0.96 },
          },
        ],
      },
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 90, unit: 'nautical' }), 'bottom-left');

    map.on('load', () => {
      // Register directional SDF ship & wind arrow icons
      map.addImage('ship-icon', createShipSdfIcon(), { sdf: true });
      map.addImage('arrow-icon', createArrowSdfIcon(), { sdf: true });

      // 1. Bathymetry Depth Zones (below seamarks)
      map.addSource('bathymetry', { type: 'geojson', data: BATHYMETRY_GEOJSON as GeoJSON.FeatureCollection });
      map.addLayer(
        {
          id: 'bathymetry-fill',
          type: 'fill',
          source: 'bathymetry',
          paint: {
            'fill-color': [
              'match',
              ['get', 'band'],
              'shallow', '#93c5fd',
              'medium', '#60a5fa',
              'deep', '#2563eb',
              '#60a5fa',
            ],
            'fill-opacity': 0.16,
          },
        },
        'seamark-overlay'
      );

      // 2. Dynamic Spot Water Depth Soundings (tide-adjusted numbers)
      map.addSource('soundings', { type: 'geojson', data: SOUNDINGS_GEOJSON as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'soundings-labels',
        type: 'symbol',
        source: 'soundings',
        minzoom: 10.6,
        layout: {
          'text-field': ['get', 'label'],
          'text-size': 11,
          'text-font': ['Open Sans Semibold'],
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': ['case', ['==', ['get', 'unsafe'], true], '#dc2626', p.soundingText],
          'text-halo-color': p.labelHalo,
          'text-halo-width': 1.2,
        },
      });

      // 3. Regulated Zones (Anchorages, Marine Park, Prohibited Live-Firing)
      map.addSource('zones', { type: 'geojson', data: ZONES_GEOJSON as GeoJSON.FeatureCollection });
      map.addLayer(
        {
          id: 'zones-fill',
          type: 'fill',
          source: 'zones',
          paint: {
            'fill-color': [
              'match',
              ['get', 'kind'],
              'restricted', '#ef4444',
              'marine-park', '#10b981',
              'anchorage', '#a855f7',
              '#64748b',
            ],
            'fill-opacity': ['match', ['get', 'kind'], 'restricted', 0.24, 0.11],
          },
        },
        'seamark-overlay'
      );
      map.addLayer({
        id: 'zones-outline',
        type: 'line',
        source: 'zones',
        paint: {
          'line-color': [
            'match',
            ['get', 'kind'],
            'restricted', '#dc2626',
            'marine-park', '#059669',
            'anchorage', '#9333ea',
            '#94a3b8',
          ],
          'line-width': 1.4,
          'line-dasharray': [4, 3],
        },
      });

      // 4. Singapore Strait TSS & Port Fairways
      map.addSource('tss', { type: 'geojson', data: TSS_GEOJSON as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'tss-sep-fill',
        type: 'fill',
        source: 'tss',
        filter: ['==', ['get', 'kind'], 'tss-sep'],
        paint: { 'fill-color': '#c026d3', 'fill-opacity': 0.18 },
      });
      map.addLayer({
        id: 'tss-lanes',
        type: 'line',
        source: 'tss',
        filter: ['in', ['get', 'kind'], ['literal', ['tss-east', 'tss-west']]],
        paint: {
          'line-color': ['match', ['get', 'kind'], 'tss-east', '#16a34a', '#d97706'],
          'line-width': 2.6,
          'line-opacity': 0.78,
          'line-dasharray': [6, 4],
        },
      });
      map.addLayer({
        id: 'fairway-lines',
        type: 'line',
        source: 'tss',
        filter: ['==', ['get', 'kind'], 'fairway'],
        paint: {
          'line-color': '#0284c7',
          'line-width': 1.8,
          'line-dasharray': [3, 3],
          'line-opacity': 0.75,
        },
      });

      // STRAITREP VTIS Sector Divider Lines
      map.addSource('vtis-sectors', { type: 'geojson', data: VTIS_SECTORS_GEOJSON as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'vtis-sectors-line',
        type: 'line',
        source: 'vtis-sectors',
        paint: {
          'line-color': '#64748b',
          'line-width': 1.2,
          'line-dasharray': [6, 6],
          'line-opacity': 0.55,
        },
      });

      // 5. Lighthouses, Buoys & Marinas
      map.addSource('landmarks', { type: 'geojson', data: LANDMARKS_GEOJSON as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'landmarks-circle',
        type: 'circle',
        source: 'landmarks',
        paint: {
          'circle-radius': ['match', ['get', 'kind'], 'lighthouse', 6.5, 'marina', 5.5, 4.5],
          'circle-color': [
            'match',
            ['get', 'kind'],
            'lighthouse', '#facc15',
            'buoy-port', '#ef4444',
            'buoy-stbd', '#22c55e',
            'buoy-safe', '#ffffff',
            'buoy-cardinal', '#eab308',
            'marina', '#0284c7',
            'island', '#14b8a6',
            '#cbd5e1',
          ],
          'circle-stroke-width': 1.8,
          'circle-stroke-color': '#0f172a',
        },
      });

      // 6. Live NEA Precipitation / Rain Radar Cells
      map.addSource('live-rain', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'live-rain-cells',
        type: 'circle',
        source: 'live-rain',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'rainMm'], 0.2, 18, 2, 28, 6, 42],
          'circle-color': [
            'interpolate',
            ['linear'],
            ['get', 'rainMm'],
            0.2, '#22c55e',
            2.0, '#eab308',
            5.0, '#f97316',
            10.0, '#ef4444',
          ],
          'circle-opacity': 0.36,
          'circle-blur': 0.65,
        },
      });

      // 7. Wind Stations (Directional Wind Arrows + Knot Labels)
      map.addSource('wind-stations', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'wind-arrows',
        type: 'symbol',
        source: 'wind-stations',
        layout: {
          'icon-image': 'arrow-icon',
          'icon-size': 0.58,
          'icon-rotate': ['get', 'flowDeg'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'text-field': ['get', 'label'],
          'text-size': 10,
          'text-offset': [0, 1.4],
          'text-anchor': 'top',
          'text-font': ['Open Sans Semibold'],
        },
        paint: {
          'icon-color': '#0284c7',
          'text-color': '#0369a1',
          'text-halo-color': '#ffffff',
          'text-halo-width': 1.2,
        },
      });

      // 8. Tidal Streams (Directional Arrows + Speed Labels)
      map.addSource('tidal-streams', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'tidal-streams-arrows',
        type: 'symbol',
        source: 'tidal-streams',
        layout: {
          'icon-image': 'arrow-icon',
          'icon-size': 0.65,
          'icon-rotate': ['get', 'directionDeg'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'text-field': ['get', 'label'],
          'text-size': 10,
          'text-offset': [0, 1.4],
          'text-anchor': 'top',
          'text-font': ['Open Sans Semibold'],
        },
        paint: {
          'icon-color': '#0d9488',
          'text-color': '#0f766e',
          'text-halo-color': '#ffffff',
          'text-halo-width': 1.2,
        },
      });

      // 9. Lightning Strikes
      map.addSource('lightning', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'lightning-points',
        type: 'circle',
        source: 'lightning',
        paint: {
          'circle-radius': 6.5,
          'circle-color': '#fde047',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ea580c',
        },
      });

      // 10. Active Planned Route & Recorded Trip Track
      map.addSource('active-route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'active-route-line',
        type: 'line',
        source: 'active-route',
        paint: { 'line-color': '#e11d48', 'line-width': 3.5 },
      });

      // Active Next-Waypoint Guidance Bearing Line
      map.addSource('nav-leg', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'nav-leg-line',
        type: 'line',
        source: 'nav-leg',
        paint: { 'line-color': '#ec4899', 'line-width': 2.5, 'line-dasharray': [3, 3] },
      });

      map.addSource('recorded-track', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'recorded-track-line',
        type: 'line',
        source: 'recorded-track',
        paint: { 'line-color': '#10b981', 'line-width': 3 },
      });

      // Saved Personal Waypoints
      map.addSource('saved-waypoints', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'saved-waypoints-points',
        type: 'circle',
        source: 'saved-waypoints',
        paint: {
          'circle-radius': 6.5,
          'circle-color': '#f59e0b',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      });

      // Glowing Collectible Singapore Sea Stamp Beacons
      map.addSource('sea-stamps', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'sea-stamps-glow',
        type: 'circle',
        source: 'sea-stamps',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'unlocked'], true], 10, 15],
          'circle-color': ['case', ['==', ['get', 'unlocked'], true], '#10b981', '#f59e0b'],
          'circle-opacity': ['case', ['==', ['get', 'unlocked'], true], 0.18, 0.28],
          'circle-stroke-width': 1.5,
          'circle-stroke-color': ['case', ['==', ['get', 'unlocked'], true], '#34d399', '#fbbf24'],
        },
      });

      // 11. Anchor Swing Circle
      map.addSource('anchor-circle', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'anchor-circle-fill',
        type: 'fill',
        source: 'anchor-circle',
        paint: { 'fill-color': '#10b981', 'fill-opacity': 0.2 },
      });
      map.addLayer({
        id: 'anchor-circle-line',
        type: 'line',
        source: 'anchor-circle',
        paint: { 'line-color': '#10b981', 'line-width': 2, 'line-dasharray': [3, 2] },
      });

      // 12. ERBL Ruler Line
      map.addSource('erbl', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'erbl-line',
        type: 'line',
        source: 'erbl',
        paint: { 'line-color': '#eab308', 'line-width': 2.5, 'line-dasharray': [4, 2] },
      });

      // 13. AIS Vessels: Trailing Wakes + 5-min COG Vectors + Rotated Ship Icons + Zoom Labels
      map.addSource('ais-trails', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'ais-trails-line',
        type: 'line',
        source: 'ais-trails',
        paint: { 'line-color': '#64748b', 'line-width': 1.2, 'line-opacity': 0.45 },
      });

      map.addSource('ais-vectors', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'ais-vectors-line',
        type: 'line',
        source: 'ais-vectors',
        paint: {
          'line-color': ['case', ['==', ['get', 'risk'], 'danger'], '#ef4444', '#0284c7'],
          'line-width': 1.6,
          'line-dasharray': [2, 2],
          'line-opacity': 0.78,
        },
      });

      map.addSource('ais-vessels', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'ais-vessels-icons',
        type: 'symbol',
        source: 'ais-vessels',
        layout: {
          'icon-image': 'ship-icon',
          'icon-size': ['case', ['==', ['get', 'risk'], 'danger'], 0.78, 0.58],
          'icon-rotate': ['get', 'heading'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: {
          'icon-color': [
            'case',
            ['==', ['get', 'risk'], 'danger'], '#ef4444',
            ['==', ['get', 'risk'], 'caution'], '#f59e0b',
            ['match', ['get', 'category'],
              'cargo', '#1d4ed8',
              'tanker', '#be185d',
              'passenger', '#047857',
              'tug', '#0e7490',
              'pleasure', '#b45309',
              '#334155',
            ],
          ],
          'icon-halo-color': '#ffffff',
          'icon-halo-width': 1.2,
        },
      });

      map.addLayer({
        id: 'ais-labels',
        type: 'symbol',
        source: 'ais-vessels',
        minzoom: 12.2,
        layout: {
          'text-field': ['get', 'name'],
          'text-size': 10,
          'text-offset': [0, 1.3],
          'text-anchor': 'top',
          'text-font': ['Open Sans Semibold'],
        },
        paint: {
          'text-color': p.soundingText,
          'text-halo-color': p.labelHalo,
          'text-halo-width': 1.2,
        },
      });

      // 14. Own Ship (Directional Boat Chevron + Heading Vector) & MOB Marker
      map.addSource('own-ship-vector', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'own-ship-vector-line',
        type: 'line',
        source: 'own-ship-vector',
        paint: { 'line-color': '#0284c7', 'line-width': 2.2, 'line-dasharray': [4, 2], 'line-opacity': 0.85 },
      });

      map.addSource('own-ship', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'own-ship-icon',
        type: 'symbol',
        source: 'own-ship',
        layout: {
          'icon-image': 'ship-icon',
          'icon-size': 0.85,
          'icon-rotate': ['get', 'heading'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: {
          'icon-color': '#0284c7',
          'icon-halo-color': '#ffffff',
          'icon-halo-width': 2,
        },
      });

      map.addSource('mob-point', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'mob-dot',
        type: 'circle',
        source: 'mob-point',
        paint: {
          'circle-radius': 9.5,
          'circle-color': '#dc2626',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#fef08a',
        },
      });

      // Interactive Popups: AIS, Landmarks, Saved Waypoints, Zones & TSS/Fairways
      map.on('click', 'ais-vessels-icons', (e) => {
        if (interactiveTapRef.current) return;
        const mmsi = e.features?.[0]?.properties?.mmsi;
        const found = vesselsRef.current.find((v) => v.mmsi === mmsi) ?? null;
        onSelectVesselRef.current(found);
      });

      map.on('click', 'saved-waypoints-points', (e) => {
        if (interactiveTapRef.current) return;
        const f = e.features?.[0];
        if (!f || f.geometry.type !== 'Point') return;
        const props = f.properties ?? {};
        new maplibregl.Popup({ closeButton: true })
          .setLngLat(f.geometry.coordinates as [number, number])
          .setHTML(`<div style="color:#0f172a;font-size:12px;"><strong>★ ${props.name}</strong><br/>${props.category || 'Saved Spot'}</div>`)
          .addTo(map);
      });

      map.on('click', 'landmarks-circle', (e) => {
        if (interactiveTapRef.current) return;
        const f = e.features?.[0];
        if (!f || f.geometry.type !== 'Point') return;
        const props = f.properties ?? {};
        new maplibregl.Popup({ closeButton: true })
          .setLngLat(f.geometry.coordinates as [number, number])
          .setHTML(
            `<div style="color:#0f172a;font-size:12px;line-height:1.4;">
              <strong>${props.name}</strong><br/>
              ${props.light ? `Light: <code>${props.light}</code><br/>` : ''}
              ${props.vhf ? `${props.vhf}` : ''}
            </div>`
          )
          .addTo(map);
      });

      map.on('click', 'zones-fill', (e) => {
        if (interactiveTapRef.current) return;
        const topHits = map.queryRenderedFeatures(e.point, { layers: ['ais-vessels-icons', 'landmarks-circle', 'saved-waypoints-points'] });
        if (topHits.length > 0) return;
        const props = e.features?.[0]?.properties ?? {};
        new maplibregl.Popup({ closeButton: true })
          .setLngLat(e.lngLat)
          .setHTML(
            `<div style="color:#0f172a;font-size:12px;line-height:1.4;">
              <strong>${props.name}</strong><br/>
              <span>${props.info || ''}</span>
            </div>`
          )
          .addTo(map);
      });

      map.on('click', 'tss-lanes', (e) => {
        if (interactiveTapRef.current) return;
        const props = e.features?.[0]?.properties ?? {};
        new maplibregl.Popup({ closeButton: true })
          .setLngLat(e.lngLat)
          .setHTML(
            `<div style="color:#0f172a;font-size:12px;">
              <strong>${props.name}</strong><br/>
              Flow: ${props.direction || 'TSS'}
            </div>`
          )
          .addTo(map);
      });

      map.on('click', 'fairway-lines', (e) => {
        if (interactiveTapRef.current) return;
        const props = e.features?.[0]?.properties ?? {};
        new maplibregl.Popup({ closeButton: true })
          .setLngLat(e.lngLat)
          .setHTML(`<div style="color:#0f172a;font-size:12px;"><strong>${props.name}</strong><br/>MPA Port Fairway</div>`)
          .addTo(map);
      });

      map.on('click', (e) => {
        if (interactiveTapRef.current) {
          onMapTapRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        }
      });

      map.on('mouseenter', 'ais-vessels-icons', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'ais-vessels-icons', () => {
        map.getCanvas().style.cursor = interactiveTapRef.current ? 'crosshair' : '';
      });
    });

    mapRefOut.current = map;
    return () => {
      map.remove();
      mapRefOut.current = null;
    };
  }, [mapRefOut]);

  // Sync theme palette
  useEffect(() => {
    const map = mapRefOut.current;
    if (!map || !map.isStyleLoaded()) return;
    const p = THEME_PALETTES[theme];
    if (map.getLayer('nautical-land')) map.setPaintProperty('nautical-land', 'background-color', p.land);
    if (map.getLayer('nautical-water')) map.setPaintProperty('nautical-water', 'fill-color', p.water);
    if (map.getLayer('nautical-coastline')) map.setPaintProperty('nautical-coastline', 'line-color', p.coastline);
    if (map.getLayer('maritime-boundary')) map.setPaintProperty('maritime-boundary', 'line-color', p.maritimeBorder);
    if (map.getLayer('soundings-labels')) {
      map.setPaintProperty('soundings-labels', 'text-color', [
        'case',
        ['==', ['get', 'unsafe'], true],
        '#dc2626',
        p.soundingText,
      ]);
      map.setPaintProperty('soundings-labels', 'text-halo-color', p.labelHalo);
    }
    if (map.getLayer('ais-labels')) {
      map.setPaintProperty('ais-labels', 'text-color', p.soundingText);
      map.setPaintProperty('ais-labels', 'text-halo-color', p.labelHalo);
    }
  }, [theme, mapRefOut]);

  // Sync layer visibility & tide-adjusted spot soundings
  useEffect(() => {
    const map = mapRefOut.current;
    if (!map || !map.isStyleLoaded()) return;

    const setVis = (id: string, visible: boolean) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
    };

    setVis('seamark-overlay', layers.openseamap);
    setVis('bathymetry-fill', layers.bathymetry);
    setVis('soundings-labels', layers.bathymetry);
    setVis('tss-sep-fill', layers.tss);
    setVis('tss-lanes', layers.tss);
    setVis('fairway-lines', layers.tss);
    setVis('vtis-sectors-line', layers.tss);
    setVis('zones-fill', layers.zones);
    setVis('zones-outline', layers.zones);
    setVis('landmarks-circle', layers.landmarks);
    setVis('ais-vessels-icons', layers.ais);
    setVis('ais-vectors-line', layers.ais);
    setVis('ais-trails-line', layers.ais);
    setVis('ais-labels', layers.ais);
    setVis('tidal-streams-arrows', layers.streams);
    setVis('wind-arrows', layers.wind);
    setVis('live-rain-cells', layers.radar);
    setVis('lightning-points', layers.lightning);

    const minSafe = profile.draftMeters + profile.ukcMarginMeters;
    if (map.getLayer('bathymetry-fill')) {
      const shallowUnsafe = 3.5 + tideHeightMeters < minSafe;
      map.setPaintProperty('bathymetry-fill', 'fill-color', [
        'match',
        ['get', 'band'],
        'shallow', shallowUnsafe ? '#ef4444' : '#93c5fd',
        'medium', '#60a5fa',
        'deep', '#2563eb',
        '#60a5fa',
      ]);
    }

    // Recompute tide-adjusted depth numbers on the chart
    const soundingsSrc = map.getSource('soundings') as maplibregl.GeoJSONSource | undefined;
    if (soundingsSrc) {
      soundingsSrc.setData({
        type: 'FeatureCollection',
        features: SOUNDINGS_GEOJSON.features.map((f) => {
          const eff = Number((f.properties.depthCd + tideHeightMeters).toFixed(1));
          return {
            ...f,
            properties: {
              ...f.properties,
              label: `${eff.toFixed(1)}`,
              unsafe: eff < minSafe,
            },
          };
        }),
      });
    }
  }, [layers, tideHeightMeters, profile, mapRefOut]);

  // Sync live GeoJSON data (AIS icons, 5-min COG vectors, rain cells, weather, routes)
  useEffect(() => {
    const map = mapRefOut.current;
    if (!map || !map.isStyleLoaded()) return;

    const setData = (id: string, data: GeoJSON.FeatureCollection) => {
      const src = map.getSource(id) as maplibregl.GeoJSONSource | undefined;
      if (src) src.setData(data);
    };

    setData('ais-vessels', {
      type: 'FeatureCollection',
      features: vessels.map((v) => ({
        type: 'Feature',
        properties: {
          mmsi: v.mmsi,
          name: v.name,
          category: v.category,
          heading: v.heading || v.cog || 0,
          risk: cpaMap.get(v.mmsi)?.risk ?? 'safe',
        },
        geometry: { type: 'Point', coordinates: [v.lng, v.lat] },
      })),
    });

    // 5-minute projected COG vectors ahead of moving vessels
    setData('ais-vectors', {
      type: 'FeatureCollection',
      features: vessels
        .filter((v) => v.sog >= 0.5)
        .map((v) => {
          const distNm = (v.sog * 5) / 60; // 5-minute projection
          const rad = (v.cog * Math.PI) / 180;
          const dLat = (distNm * Math.cos(rad)) / 60;
          const dLng = (distNm * Math.sin(rad)) / (60 * Math.cos((v.lat * Math.PI) / 180));
          return {
            type: 'Feature',
            properties: { mmsi: v.mmsi, risk: cpaMap.get(v.mmsi)?.risk ?? 'safe' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [v.lng, v.lat],
                [v.lng + dLng, v.lat + dLat],
              ],
            },
          };
        }),
    });

    setData('ais-trails', {
      type: 'FeatureCollection',
      features: vessels
        .filter((v) => v.trail && v.trail.length > 1)
        .map((v) => ({
          type: 'Feature',
          properties: { mmsi: v.mmsi },
          geometry: { type: 'LineString', coordinates: v.trail! },
        })),
    });

    setData('own-ship', {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { heading: ownCog }, geometry: { type: 'Point', coordinates: [ownPos.lng, ownPos.lat] } },
      ],
    });

    // Own-ship projected heading vector (~0.8 NM ahead along COG)
    const ownRad = (ownCog * Math.PI) / 180;
    const vecNm = 0.8;
    setData('own-ship-vector', {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [
              [ownPos.lng, ownPos.lat],
              [
                ownPos.lng + (vecNm * Math.sin(ownRad)) / (60 * Math.cos((ownPos.lat * Math.PI) / 180)),
                ownPos.lat + (vecNm * Math.cos(ownRad)) / 60,
              ],
            ],
          },
        },
      ],
    });

    // Live NEA rainfall intensity cells
    setData('live-rain', {
      type: 'FeatureCollection',
      features: (weather.rainfallStations ?? []).map((r) => ({
        type: 'Feature',
        properties: { name: r.name, rainMm: r.rainMm },
        geometry: { type: 'Point', coordinates: [r.lng, r.lat] },
      })),
    });

    setData('tidal-streams', {
      type: 'FeatureCollection',
      features: streams.map((s) => ({
        type: 'Feature',
        properties: {
          name: s.name,
          directionDeg: s.directionDeg,
          label: `${s.speedKnots}kn`,
        },
        geometry: { type: 'Point', coordinates: [s.lng, s.lat] },
      })),
    });

    setData('wind-stations', {
      type: 'FeatureCollection',
      features: weather.windStations.map((w) => ({
        type: 'Feature',
        properties: {
          name: w.name,
          flowDeg: (w.directionDeg + 180) % 360,
          label: `${Math.round(w.speedKnots)}kn`,
        },
        geometry: { type: 'Point', coordinates: [w.lng, w.lat] },
      })),
    });

    setData('saved-waypoints', {
      type: 'FeatureCollection',
      features: savedWaypoints.map((wp) => ({
        type: 'Feature',
        properties: { name: wp.name, category: wp.category },
        geometry: { type: 'Point', coordinates: [wp.lng, wp.lat] },
      })),
    });

    setData('sea-stamps', {
      type: 'FeatureCollection',
      features: SINGAPORE_SEA_STAMPS.map((st) => ({
        type: 'Feature',
        properties: { id: st.id, name: st.name, unlocked: unlockedStamps.includes(st.id) },
        geometry: { type: 'Point', coordinates: [st.lng, st.lat] },
      })),
    });

    setData('recorded-track', {
      type: 'FeatureCollection',
      features:
        recordedTrack.length > 1
          ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: recordedTrack } }]
          : [],
    });

    setData('nav-leg', {
      type: 'FeatureCollection',
      features: nextWaypoint
        ? [
            {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: [
                  [ownPos.lng, ownPos.lat],
                  [nextWaypoint.lng, nextWaypoint.lat],
                ],
              },
            },
          ]
        : [],
    });

    setData('lightning', {
      type: 'FeatureCollection',
      features: weather.lightningStrikes.map((l) => ({
        type: 'Feature',
        properties: { type: l.type },
        geometry: { type: 'Point', coordinates: [l.lng, l.lat] },
      })),
    });

    setData('active-route', {
      type: 'FeatureCollection',
      features: activeRoute
        ? [
            {
              type: 'Feature',
              properties: { name: activeRoute.name },
              geometry: {
                type: 'LineString',
                coordinates: activeRoute.waypoints.map((w) => [w.lng, w.lat]),
              },
            },
          ]
        : [],
    });

    setData('anchor-circle', {
      type: 'FeatureCollection',
      features:
        anchor.active && anchor.anchorPos ? [createCirclePolygon(anchor.anchorPos, anchor.radiusMeters)] : [],
    });

    setData('mob-point', {
      type: 'FeatureCollection',
      features:
        mob.active && mob.pos
          ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [mob.pos.lng, mob.pos.lat] } }]
          : [],
    });

    setData('erbl', {
      type: 'FeatureCollection',
      features:
        erblPoints.length === 2
          ? [
              {
                type: 'Feature',
                properties: {
                  distNm: haversineDistanceNm(erblPoints[0], erblPoints[1]).toFixed(2),
                  brg: Math.round(bearingDegrees(erblPoints[0], erblPoints[1])),
                },
                geometry: {
                  type: 'LineString',
                  coordinates: erblPoints.map((p) => [p.lng, p.lat]),
                },
              },
            ]
          : [],
    });
  }, [vessels, cpaMap, ownPos, streams, weather, activeRoute, anchor, mob, erblPoints, savedWaypoints, unlockedStamps, recordedTrack, nextWaypoint, mapRefOut]);

  // Smoothly rotate chart for Course-Up vs North-Up helm orientation
  useEffect(() => {
    const map = mapRefOut.current;
    if (!map) return;
    map.easeTo({ bearing: courseUp ? ownCog : 0, duration: 400 });
  }, [courseUp, ownCog, mapRefOut]);

  return <div ref={containerRef} className="chart-canvas" />;
};
