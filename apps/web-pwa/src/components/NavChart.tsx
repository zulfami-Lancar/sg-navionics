import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import {
  bearingDegrees,
  haversineDistanceNm,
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
  TSS_GEOJSON,
  ZONES_GEOJSON,
} from '@sg-navionics/sg-geodata';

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
  onErblClick: (pt: LatLng) => void;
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
    waterLabel: string;
  }
> = {
  day: {
    land: '#eae4d0',       // Authentic S-52 / Navionics warm parchment land (ZERO roads/buildings)
    water: '#d6ecfb',      // Clean nautical chart blue
    coastline: '#7d93a5',  // Crisp shoreline edge
    maritimeBorder: '#94a3b8',
    waterLabel: '#1e4e79',
  },
  dusk: {
    land: '#1e2633',
    water: '#0c1c30',
    coastline: '#475569',
    maritimeBorder: '#64748b',
    waterLabel: '#7dd3fc',
  },
  night: {
    land: '#120505',       // Scotopic red-shift night vision land
    water: '#04070c',      // Deep OLED sea black
    coastline: '#7f1d1d',
    maritimeBorder: '#991b1b',
    waterLabel: '#ef4444',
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
  onErblClick,
  onSelectVessel,
  mapRefOut,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const erblModeRef = useRef(erblMode);
  const onErblClickRef = useRef(onErblClick);
  const vesselsRef = useRef(vessels);
  const onSelectVesselRef = useRef(onSelectVessel);

  erblModeRef.current = erblMode;
  onErblClickRef.current = onErblClick;
  vesselsRef.current = vessels;
  onSelectVesselRef.current = onSelectVessel;

  // Initialize pure nautical vector chart (OpenFreeMap water-only + OpenSeaMap seamarks)
  // ZERO mainland roads, buildings, MRT lines, or inland clutter!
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
          // Flat, clean landmass with zero inland features
          {
            id: 'nautical-land',
            type: 'background',
            paint: { 'background-color': p.land },
          },
          // Crisp ocean & strait water polygons only
          {
            id: 'nautical-water',
            type: 'fill',
            source: 'openfreemap',
            'source-layer': 'water',
            paint: { 'fill-color': p.water },
          },
          // Clean coastline border
          {
            id: 'nautical-coastline',
            type: 'line',
            source: 'openfreemap',
            'source-layer': 'water',
            paint: {
              'line-color': p.coastline,
              'line-width': 1.1,
            },
          },
          // International maritime boundary only (SG / MY / ID waters)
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
          // OpenSeaMap Seamarks (IALA Region A buoys, lights, beacons)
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
      // 1. Bathymetry Depth Zones (inserted BELOW seamarks so buoys stay sharp)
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

      // 2. Regulated Zones (Anchorages, Marine Park, Prohibited Live-Firing)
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

      // 3. Singapore Strait TSS & Port Fairways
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

      // 4. Lighthouses, Buoys & Marinas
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
            '#cbd5e1',
          ],
          'circle-stroke-width': 1.8,
          'circle-stroke-color': '#0f172a',
        },
      });

      // 5. Weather Radar Cell Overlay
      map.addSource('weather-radar', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { intensity: 'moderate' },
              geometry: {
                type: 'Polygon',
                coordinates: [[
                  [103.60, 1.15], [103.69, 1.15], [103.71, 1.21], [103.63, 1.22], [103.60, 1.15],
                ]],
              },
            },
            {
              type: 'Feature',
              properties: { intensity: 'heavy' },
              geometry: {
                type: 'Polygon',
                coordinates: [[
                  [103.63, 1.165], [103.675, 1.165], [103.68, 1.195], [103.64, 1.198], [103.63, 1.165],
                ]],
              },
            },
          ],
        },
      });
      map.addLayer({
        id: 'weather-radar-fill',
        type: 'fill',
        source: 'weather-radar',
        paint: {
          'fill-color': ['match', ['get', 'intensity'], 'heavy', '#f97316', '#22c55e'],
          'fill-opacity': 0.28,
        },
      });

      // 6. Wind Stations
      map.addSource('wind-stations', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'wind-circles',
        type: 'circle',
        source: 'wind-stations',
        paint: {
          'circle-radius': 8,
          'circle-color': 'rgba(2, 132, 199, 0.22)',
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#0284c7',
        },
      });

      // 7. Tidal Streams
      map.addSource('tidal-streams', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'tidal-streams-line',
        type: 'line',
        source: 'tidal-streams',
        paint: { 'line-color': '#0d9488', 'line-width': 2.6 },
      });

      // 8. Lightning Strikes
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

      // 9. Active Planned Route
      map.addSource('active-route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'active-route-line',
        type: 'line',
        source: 'active-route',
        paint: { 'line-color': '#e11d48', 'line-width': 3.5 },
      });

      // 10. Anchor Swing Circle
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

      // 11. ERBL Ruler Line
      map.addSource('erbl', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'erbl-line',
        type: 'line',
        source: 'erbl',
        paint: { 'line-color': '#eab308', 'line-width': 2.5, 'line-dasharray': [4, 2] },
      });

      // 12. AIS Vessels & Trails
      map.addSource('ais-trails', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'ais-trails-line',
        type: 'line',
        source: 'ais-trails',
        paint: { 'line-color': '#64748b', 'line-width': 1.3, 'line-opacity': 0.5 },
      });

      map.addSource('ais-vessels', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'ais-vessels-dots',
        type: 'circle',
        source: 'ais-vessels',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'risk'], 'danger'], 8, 5.5],
          'circle-color': [
            'case',
            ['==', ['get', 'risk'], 'danger'], '#ef4444',
            ['==', ['get', 'risk'], 'caution'], '#f59e0b',
            ['match', ['get', 'category'],
              'cargo', '#2563eb',
              'tanker', '#db2777',
              'passenger', '#059669',
              'tug', '#0891b2',
              'pleasure', '#ca8a04',
              '#475569',
            ],
          ],
          'circle-stroke-width': 1.8,
          'circle-stroke-color': '#ffffff',
        },
      });

      // 13. Own Ship & MOB Marker
      map.addSource('own-ship', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'own-ship-dot',
        type: 'circle',
        source: 'own-ship',
        paint: {
          'circle-radius': 7.5,
          'circle-color': '#0284c7',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#ffffff',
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

      // Interactive Popups & Clicks
      map.on('click', 'ais-vessels-dots', (e) => {
        if (erblModeRef.current) return;
        const mmsi = e.features?.[0]?.properties?.mmsi;
        const found = vesselsRef.current.find((v) => v.mmsi === mmsi) ?? null;
        onSelectVesselRef.current(found);
      });

      map.on('click', 'landmarks-circle', (e) => {
        if (erblModeRef.current) return;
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

      map.on('click', (e) => {
        if (erblModeRef.current) {
          onErblClickRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        }
      });

      map.on('mouseenter', 'ais-vessels-dots', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'ais-vessels-dots', () => {
        map.getCanvas().style.cursor = erblModeRef.current ? 'crosshair' : '';
      });
    });

    mapRefOut.current = map;
    return () => {
      map.remove();
      mapRefOut.current = null;
    };
  }, [mapRefOut]);

  // Dynamically update nautical vector colors on Day / Dusk / Night change
  useEffect(() => {
    const map = mapRefOut.current;
    if (!map || !map.isStyleLoaded()) return;
    const p = THEME_PALETTES[theme];
    if (map.getLayer('nautical-land')) map.setPaintProperty('nautical-land', 'background-color', p.land);
    if (map.getLayer('nautical-water')) map.setPaintProperty('nautical-water', 'fill-color', p.water);
    if (map.getLayer('nautical-coastline')) map.setPaintProperty('nautical-coastline', 'line-color', p.coastline);
    if (map.getLayer('maritime-boundary')) map.setPaintProperty('maritime-boundary', 'line-color', p.maritimeBorder);
  }, [theme, mapRefOut]);

  // Sync layer visibility & dynamic UKC shallow shading
  useEffect(() => {
    const map = mapRefOut.current;
    if (!map || !map.isStyleLoaded()) return;

    const setVis = (id: string, visible: boolean) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
    };

    setVis('seamark-overlay', layers.openseamap);
    setVis('bathymetry-fill', layers.bathymetry);
    setVis('tss-sep-fill', layers.tss);
    setVis('tss-lanes', layers.tss);
    setVis('fairway-lines', layers.tss);
    setVis('zones-fill', layers.zones);
    setVis('zones-outline', layers.zones);
    setVis('landmarks-circle', layers.landmarks);
    setVis('ais-vessels-dots', layers.ais);
    setVis('ais-trails-line', layers.ais);
    setVis('tidal-streams-line', layers.streams);
    setVis('wind-circles', layers.wind);
    setVis('weather-radar-fill', layers.radar);
    setVis('lightning-points', layers.lightning);

    if (map.getLayer('bathymetry-fill')) {
      const shallowUnsafe = 3.5 + tideHeightMeters < profile.draftMeters + profile.ukcMarginMeters;
      map.setPaintProperty('bathymetry-fill', 'fill-color', [
        'match',
        ['get', 'band'],
        'shallow', shallowUnsafe ? '#ef4444' : '#93c5fd',
        'medium', '#60a5fa',
        'deep', '#2563eb',
        '#60a5fa',
      ]);
    }
  }, [layers, tideHeightMeters, profile, mapRefOut]);

  // Sync live GeoJSON data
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
        properties: { mmsi: v.mmsi, name: v.name, category: v.category, risk: cpaMap.get(v.mmsi)?.risk ?? 'safe' },
        geometry: { type: 'Point', coordinates: [v.lng, v.lat] },
      })),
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
        { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [ownPos.lng, ownPos.lat] } },
      ],
    });

    setData('tidal-streams', {
      type: 'FeatureCollection',
      features: streams.map((s) => {
        const rad = (s.directionDeg * Math.PI) / 180;
        const len = 0.012 + s.speedKnots * 0.008;
        return {
          type: 'Feature',
          properties: { name: s.name, speedKnots: s.speedKnots, phase: s.phase },
          geometry: {
            type: 'LineString',
            coordinates: [
              [s.lng, s.lat],
              [s.lng + Math.sin(rad) * len, s.lat + Math.cos(rad) * len],
            ],
          },
        };
      }),
    });

    setData('wind-stations', {
      type: 'FeatureCollection',
      features: weather.windStations.map((w) => ({
        type: 'Feature',
        properties: { name: w.name, speedKnots: w.speedKnots, directionDeg: w.directionDeg },
        geometry: { type: 'Point', coordinates: [w.lng, w.lat] },
      })),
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
  }, [vessels, cpaMap, ownPos, streams, weather, activeRoute, anchor, mob, erblPoints, mapRefOut]);

  return <div ref={containerRef} className="chart-canvas" />;
};
