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

  // Initialize MapLibre GL chart with OpenSeaMap + Singapore maritime layers
  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: SINGAPORE_CENTER,
      zoom: 11.2,
      minZoom: 9.5,
      maxZoom: 17,
      maxBounds: SINGAPORE_BOUNDS,
      style: {
        version: 8,
        glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
          cartoDark: {
            type: 'raster',
            tiles: ['https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'],
            tileSize: 256,
            attribution: '© CARTO',
          },
          openseamap: {
            type: 'raster',
            tiles: ['https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenSeaMap contributors',
          },
        },
        layers: [
          { id: 'base-osm', type: 'raster', source: 'osm', paint: { 'raster-opacity': 0.92 } },
          { id: 'base-dark', type: 'raster', source: 'cartoDark', layout: { visibility: 'none' } },
          { id: 'seamark-overlay', type: 'raster', source: 'openseamap', paint: { 'raster-opacity': 0.95 } },
        ],
      },
    });

    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: 'nautical' }), 'bottom-left');

    map.on('load', () => {
      // 1. Bathymetry Depth Zones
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
              'shallow', '#38bdf8',
              'medium', '#0284c7',
              'deep', '#0c4a6e',
              '#0369a1',
            ],
            'fill-opacity': 0.22,
          },
        },
        'seamark-overlay'
      );

      // 2. Regulated Zones (Anchorages, Marine Park, Prohibited Live-Firing)
      map.addSource('zones', { type: 'geojson', data: ZONES_GEOJSON as GeoJSON.FeatureCollection });
      map.addLayer({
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
          'fill-opacity': ['match', ['get', 'kind'], 'restricted', 0.28, 0.14],
        },
      });
      map.addLayer({
        id: 'zones-outline',
        type: 'line',
        source: 'zones',
        paint: {
          'line-color': [
            'match',
            ['get', 'kind'],
            'restricted', '#ef4444',
            'marine-park', '#10b981',
            'anchorage', '#c084fc',
            '#94a3b8',
          ],
          'line-width': 1.8,
          'line-dasharray': [4, 2],
        },
      });

      // 3. Singapore Strait TSS & Port Fairways
      map.addSource('tss', { type: 'geojson', data: TSS_GEOJSON as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'tss-sep-fill',
        type: 'fill',
        source: 'tss',
        filter: ['==', ['get', 'kind'], 'tss-sep'],
        paint: { 'fill-color': '#d946ef', 'fill-opacity': 0.22 },
      });
      map.addLayer({
        id: 'tss-lanes',
        type: 'line',
        source: 'tss',
        filter: ['in', ['get', 'kind'], ['literal', ['tss-east', 'tss-west']]],
        paint: {
          'line-color': ['match', ['get', 'kind'], 'tss-east', '#22c55e', '#f59e0b'],
          'line-width': 3.5,
          'line-opacity': 0.85,
          'line-dasharray': [6, 3],
        },
      });
      map.addLayer({
        id: 'fairway-lines',
        type: 'line',
        source: 'tss',
        filter: ['==', ['get', 'kind'], 'fairway'],
        paint: {
          'line-color': '#38bdf8',
          'line-width': 2.2,
          'line-dasharray': [3, 3],
          'line-opacity': 0.85,
        },
      });

      // 4. Lighthouses, Buoys & Marinas
      map.addSource('landmarks', { type: 'geojson', data: LANDMARKS_GEOJSON as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'landmarks-circle',
        type: 'circle',
        source: 'landmarks',
        paint: {
          'circle-radius': ['match', ['get', 'kind'], 'lighthouse', 7, 'marina', 6, 5],
          'circle-color': [
            'match',
            ['get', 'kind'],
            'lighthouse', '#facc15',
            'buoy-port', '#ef4444',
            'buoy-stbd', '#22c55e',
            'buoy-safe', '#f8fafc',
            'buoy-cardinal', '#eab308',
            'marina', '#38bdf8',
            '#cbd5e1',
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#081320',
        },
      });

      // 5. Weather Radar Cell Overlay (simulated convective cells / storm blobs when radar enabled)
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
          'fill-opacity': 0.32,
        },
      });

      // 6. Wind Stations
      map.addSource('wind-stations', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'wind-circles',
        type: 'circle',
        source: 'wind-stations',
        paint: {
          'circle-radius': 10,
          'circle-color': 'rgba(14, 165, 233, 0.3)',
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#38bdf8',
        },
      });

      // 7. Tidal Streams
      map.addSource('tidal-streams', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'tidal-streams-line',
        type: 'line',
        source: 'tidal-streams',
        paint: {
          'line-color': '#2dd4bf',
          'line-width': 3,
        },
      });

      // 8. Lightning Strikes
      map.addSource('lightning', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'lightning-points',
        type: 'circle',
        source: 'lightning',
        paint: {
          'circle-radius': 7,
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
        paint: { 'line-color': '#f43f5e', 'line-width': 3.5 },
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
        paint: { 'line-color': '#facc15', 'line-width': 2.5, 'line-dasharray': [4, 2] },
      });

      // 12. AIS Vessels & Trails
      map.addSource('ais-trails', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'ais-trails-line',
        type: 'line',
        source: 'ais-trails',
        paint: { 'line-color': '#94a3b8', 'line-width': 1.5, 'line-opacity': 0.55 },
      });

      map.addSource('ais-vessels', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'ais-vessels-dots',
        type: 'circle',
        source: 'ais-vessels',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'risk'], 'danger'], 8.5, 6],
          'circle-color': [
            'case',
            ['==', ['get', 'risk'], 'danger'], '#ef4444',
            ['==', ['get', 'risk'], 'caution'], '#f59e0b',
            ['match', ['get', 'category'],
              'cargo', '#3b82f6',
              'tanker', '#ec4899',
              'passenger', '#10b981',
              'tug', '#06b6d4',
              'pleasure', '#eab308',
              '#cbd5e1',
            ],
          ],
          'circle-stroke-width': 2,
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
          'circle-radius': 8,
          'circle-color': '#38bdf8',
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
          'circle-radius': 10,
          'circle-color': '#dc2626',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#fef08a',
        },
      });

      // Click handlers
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
            `<div style="color:#0f172a;font-size:12px;">
              <strong>${props.name}</strong><br/>
              ${props.light ? `Light: <code>${props.light}</code><br/>` : ''}
              ${props.vhf ? `Comms: ${props.vhf}` : ''}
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

  // Sync theme base layer
  useEffect(() => {
    const map = mapRefOut.current;
    if (!map || !map.isStyleLoaded()) return;
    const isDark = theme !== 'day';
    map.setLayoutProperty('base-osm', 'visibility', isDark ? 'none' : 'visible');
    map.setLayoutProperty('base-dark', 'visibility', isDark ? 'visible' : 'none');
  }, [theme, mapRefOut]);

  // Sync layer visibility & dynamic shallow-water bathymetry warning color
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

    // Dynamic UKC shallow highlight: if shallow shelf (3.5m CD) + tide < draft + margin, color crimson!
    if (map.getLayer('bathymetry-fill')) {
      const shallowUnsafe = 3.5 + tideHeightMeters < profile.draftMeters + profile.ukcMarginMeters;
      map.setPaintProperty('bathymetry-fill', 'fill-color', [
        'match',
        ['get', 'band'],
        'shallow', shallowUnsafe ? '#ef4444' : '#38bdf8',
        'medium', '#0284c7',
        'deep', '#0c4a6e',
        '#0369a1',
      ]);
    }
  }, [layers, tideHeightMeters, profile, mapRefOut]);

  // Sync dynamic GeoJSON data (AIS, Own Ship, Streams, Weather, Route, Anchor, MOB, ERBL)
  useEffect(() => {
    const map = mapRefOut.current;
    if (!map || !map.isStyleLoaded()) return;

    const setData = (id: string, data: GeoJSON.FeatureCollection) => {
      const src = map.getSource(id) as maplibregl.GeoJSONSource | undefined;
      if (src) src.setData(data);
    };

    // AIS vessels & trails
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

    // Own ship
    setData('own-ship', {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [ownPos.lng, ownPos.lat] } },
      ],
    });

    // Tidal stream vectors (drawn as directional line segments)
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

    // Wind stations
    setData('wind-stations', {
      type: 'FeatureCollection',
      features: weather.windStations.map((w) => ({
        type: 'Feature',
        properties: { name: w.name, speedKnots: w.speedKnots, directionDeg: w.directionDeg },
        geometry: { type: 'Point', coordinates: [w.lng, w.lat] },
      })),
    });

    // Lightning
    setData('lightning', {
      type: 'FeatureCollection',
      features: weather.lightningStrikes.map((l) => ({
        type: 'Feature',
        properties: { type: l.type },
        geometry: { type: 'Point', coordinates: [l.lng, l.lat] },
      })),
    });

    // Active route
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

    // Anchor swing circle
    setData('anchor-circle', {
      type: 'FeatureCollection',
      features:
        anchor.active && anchor.anchorPos ? [createCirclePolygon(anchor.anchorPos, anchor.radiusMeters)] : [],
    });

    // MOB marker
    setData('mob-point', {
      type: 'FeatureCollection',
      features:
        mob.active && mob.pos
          ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [mob.pos.lng, mob.pos.lat] } }]
          : [],
    });

    // ERBL line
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
