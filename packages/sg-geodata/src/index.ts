/**
 * Curated Singapore Waters Maritime GeoJSON Datasets
 * Covers Singapore Strait TSS, Fairways, MPA Anchorages, Restricted/Live-Firing Zones,
 * Lighthouses, Key IALA Region A Buoys, Marinas, Bathymetry Contours, and Port Marine Notices.
 */

export const SINGAPORE_BOUNDS: [[number, number], [number, number]] = [
  [103.50, 1.08], // Southwest [lng, lat]
  [104.52, 1.52], // Northeast [lng, lat]
];

export const SINGAPORE_CENTER: [number, number] = [103.845, 1.245];

/** Singapore Strait TSS Lanes & Separation Zones */
export const TSS_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: { name: 'Singapore Strait TSS — Eastbound Lane', direction: 'EASTBOUND (065°)', kind: 'tss-east' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [103.58, 1.155],
          [103.68, 1.148],
          [103.75, 1.158],
          [103.84, 1.198],
          [103.95, 1.232],
          [104.08, 1.258],
          [104.24, 1.298],
          [104.42, 1.335],
        ],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Singapore Strait TSS — Westbound Lane', direction: 'WESTBOUND (245°)', kind: 'tss-west' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [104.41, 1.365],
          [104.22, 1.326],
          [104.06, 1.284],
          [103.94, 1.256],
          [103.83, 1.220],
          [103.74, 1.184],
          [103.66, 1.174],
          [103.58, 1.182],
        ],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'TSS Central Separation Zone', kind: 'tss-sep' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.62, 1.164],
          [103.74, 1.168],
          [103.84, 1.207],
          [103.95, 1.242],
          [104.12, 1.278],
          [104.35, 1.335],
          [104.34, 1.348],
          [104.11, 1.290],
          [103.94, 1.251],
          [103.83, 1.214],
          [103.74, 1.176],
          [103.62, 1.172],
          [103.62, 1.164],
        ]],
      },
    },
    // Named Port Fairways
    {
      type: 'Feature' as const,
      properties: { name: 'Sinki Fairway', kind: 'fairway' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [103.66, 1.235],
          [103.72, 1.250],
          [103.77, 1.262],
        ],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Jong Fairway', kind: 'fairway' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [103.75, 1.190],
          [103.78, 1.218],
          [103.80, 1.248],
        ],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'East Keppel Fairway', kind: 'fairway' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [103.845, 1.258],
          [103.868, 1.254],
          [103.895, 1.258],
        ],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: "Sisters' Fairway", kind: 'fairway' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [103.818, 1.202],
          [103.832, 1.224],
          [103.845, 1.244],
        ],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Eastern Fairway', kind: 'fairway' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [103.895, 1.258],
          [103.945, 1.275],
          [104.015, 1.310],
        ],
      },
    },
  ],
};

/** MPA Designated Anchorages & Restricted / Live-Firing Zones */
export const ZONES_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: { name: 'Eastern Anchorage (AEW / AEB)', kind: 'anchorage', info: 'MPA General & Bunkering Anchorage — Depth 12–22m' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.885, 1.268],
          [103.955, 1.274],
          [103.962, 1.298],
          [103.892, 1.294],
          [103.885, 1.268],
        ]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Western Anchorage (AWW / AWB)', kind: 'anchorage', info: 'MPA Western Port Anchorage — Depth 10–18m' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.635, 1.220],
          [103.688, 1.220],
          [103.688, 1.250],
          [103.635, 1.250],
          [103.635, 1.220],
        ]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Sudong Special Purpose Anchorage', kind: 'anchorage', info: 'MPA Sudong Anchorage — Depth 14–20m' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.715, 1.202],
          [103.758, 1.202],
          [103.758, 1.226],
          [103.715, 1.226],
          [103.715, 1.202],
        ]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Changi General Purpose Anchorage', kind: 'anchorage', info: 'Eastern Approaches Anchorage — Depth 12–19m' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [104.015, 1.325],
          [104.060, 1.325],
          [104.060, 1.365],
          [104.015, 1.365],
          [104.015, 1.325],
        ]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'PROHIBITED: Pulau Sudong / Senang / Pawai Live-Firing Area', kind: 'restricted', info: 'SAF Live-Firing Area — Strictly Prohibited Entry' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.692, 1.168],
          [103.748, 1.168],
          [103.748, 1.222],
          [103.692, 1.222],
          [103.692, 1.168],
        ]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: "Sisters' Islands Marine Park", kind: 'marine-park', info: 'No-Anchoring / Protected Coral Reef Zone' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.829, 1.209],
          [103.841, 1.209],
          [103.841, 1.219],
          [103.829, 1.219],
          [103.829, 1.209],
        ]],
      },
    },
  ],
};

/** Simplified Singapore Waters Bathymetry Depth Zones (Chart Datum meters) */
export const BATHYMETRY_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: { name: 'Southern Islands Reef Shelf', depthCd: 3.5, band: 'shallow' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.815, 1.205],
          [103.868, 1.205],
          [103.868, 1.242],
          [103.815, 1.242],
          [103.815, 1.205],
        ]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'East Coast Shoal Shelf', depthCd: 4.5, band: 'shallow' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.880, 1.292],
          [103.990, 1.305],
          [104.000, 1.335],
          [103.880, 1.310],
          [103.880, 1.292],
        ]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Tuas / Sultan Shoal Shallow Patch', depthCd: 4.0, band: 'shallow' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.628, 1.232],
          [103.665, 1.232],
          [103.665, 1.265],
          [103.628, 1.265],
          [103.628, 1.232],
        ]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Port Fairways & Approaches (12–18m)', depthCd: 15.0, band: 'medium' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.640, 1.200],
          [104.040, 1.240],
          [104.040, 1.320],
          [103.640, 1.280],
          [103.640, 1.200],
        ]],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Singapore Strait Deep Water Channel (25–45m)', depthCd: 30.0, band: 'deep' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [[
          [103.560, 1.135],
          [104.440, 1.310],
          [104.440, 1.385],
          [103.560, 1.195],
          [103.560, 1.135],
        ]],
      },
    },
  ],
};

/** Major Singapore Lighthouses, Key IALA Region A Buoys & Marinas */
export const LANDMARKS_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    // Lighthouses
    {
      type: 'Feature' as const,
      properties: { name: 'Horsburgh Lighthouse (Pedra Branca)', kind: 'lighthouse', light: 'Fl.W.10s 31m 20M', vhf: 'VTIS East Ch 10' },
      geometry: { type: 'Point' as const, coordinates: [104.4067, 1.3303] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Raffles Lighthouse (Pulau Satumu)', kind: 'lighthouse', light: 'Fl(3)W.20s 32m 20M', vhf: 'VTIS Central Ch 14' },
      geometry: { type: 'Point' as const, coordinates: [103.7405, 1.1602] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Sultan Shoal Lighthouse', kind: 'lighthouse', light: 'Fl(2)W.15s 20m 15M', vhf: 'VTIS West Ch 73' },
      geometry: { type: 'Point' as const, coordinates: [103.6486, 1.2397] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Bedok Lighthouse', kind: 'lighthouse', light: 'Fl.W.5s 76m 20M', vhf: 'VTIS Central Ch 14' },
      geometry: { type: 'Point' as const, coordinates: [103.9325, 1.3095] },
    },
    // Key IALA Region A Buoys
    {
      type: 'Feature' as const,
      properties: { name: 'Sinki Fairway Buoy (Safe Water)', kind: 'buoy-safe', light: 'Iso.W.4s' },
      geometry: { type: 'Point' as const, coordinates: [103.6980, 1.2450] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Jong Buoy (Port — Red)', kind: 'buoy-port', light: 'Fl.R.5s' },
      geometry: { type: 'Point' as const, coordinates: [103.7760, 1.2160] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Sebarok Beacon (Starboard — Green)', kind: 'buoy-stbd', light: 'Fl.G.5s' },
      geometry: { type: 'Point' as const, coordinates: [103.7980, 1.2090] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Eastern Buoy (Safe Water)', kind: 'buoy-safe', light: 'LFl.W.10s' },
      geometry: { type: 'Point' as const, coordinates: [103.9240, 1.2640] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Changi North Cardinal Buoy', kind: 'buoy-cardinal', light: 'Q.W' },
      geometry: { type: 'Point' as const, coordinates: [104.0180, 1.3920] },
    },
    // Marinas & Shelter Harbours
    {
      type: 'Feature' as const,
      properties: { name: 'ONE°15 Marina Sentosa Cove', kind: 'marina', vhf: 'VHF Ch 77' },
      geometry: { type: 'Point' as const, coordinates: [103.8415, 1.2475] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Marina at Keppel Bay', kind: 'marina', vhf: 'VHF Ch 77' },
      geometry: { type: 'Point' as const, coordinates: [103.8125, 1.2640] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Republic of Singapore Yacht Club (RSYC)', kind: 'marina', vhf: 'VHF Ch 77' },
      geometry: { type: 'Point' as const, coordinates: [103.7580, 1.2980] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Raffles Marina (Tuas)', kind: 'marina', vhf: 'VHF Ch 77' },
      geometry: { type: 'Point' as const, coordinates: [103.6350, 1.3440] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Changi Sailing Club', kind: 'marina', vhf: 'VHF Ch 77' },
      geometry: { type: 'Point' as const, coordinates: [103.9800, 1.3915] },
    },
    // Popular Singapore Boating Islands
    {
      type: 'Feature' as const,
      properties: { name: "Lazarus / St. John's Island Lagoon", kind: 'island', vhf: 'Popular Anchorage (Depth 4–8m)' },
      geometry: { type: 'Point' as const, coordinates: [103.8545, 1.2242] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Kusu Island', kind: 'island', vhf: 'Southern Islands Ferry Jetty' },
      geometry: { type: 'Point' as const, coordinates: [103.8608, 1.2226] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Pulau Hantu', kind: 'island', vhf: 'Diving & Reef Lagoon — Watch Shallows' },
      geometry: { type: 'Point' as const, coordinates: [103.7475, 1.2268] },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'Pulau Ubin (Jelutong Jetty)', kind: 'island', vhf: 'East Johor Strait — Watch Bumboats' },
      geometry: { type: 'Point' as const, coordinates: [103.9695, 1.4040] },
    },
  ],
};

/** STRAITREP VTIS Sector Divider Lines (West Ch 73 | Central Ch 14 | East Ch 10) */
export const VTIS_SECTORS_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: { name: 'VTIS West (Ch 73) / Central (Ch 14) Boundary' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [103.75, 1.12],
          [103.75, 1.30],
        ],
      },
    },
    {
      type: 'Feature' as const,
      properties: { name: 'VTIS Central (Ch 14) / East (Ch 10) Boundary' },
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [103.95, 1.18],
          [103.95, 1.36],
        ],
      },
    },
  ],
};
export const SOUNDINGS_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    // Singapore Strait Deep Water Channel
    { type: 'Feature' as const, properties: { depthCd: 34.0 }, geometry: { type: 'Point' as const, coordinates: [103.64, 1.155] } },
    { type: 'Feature' as const, properties: { depthCd: 28.5 }, geometry: { type: 'Point' as const, coordinates: [103.72, 1.162] } },
    { type: 'Feature' as const, properties: { depthCd: 32.0 }, geometry: { type: 'Point' as const, coordinates: [103.80, 1.192] } },
    { type: 'Feature' as const, properties: { depthCd: 38.0 }, geometry: { type: 'Point' as const, coordinates: [103.88, 1.216] } },
    { type: 'Feature' as const, properties: { depthCd: 42.0 }, geometry: { type: 'Point' as const, coordinates: [103.97, 1.246] } },
    { type: 'Feature' as const, properties: { depthCd: 36.5 }, geometry: { type: 'Point' as const, coordinates: [104.09, 1.272] } },
    { type: 'Feature' as const, properties: { depthCd: 31.0 }, geometry: { type: 'Point' as const, coordinates: [104.25, 1.312] } },
    { type: 'Feature' as const, properties: { depthCd: 27.0 }, geometry: { type: 'Point' as const, coordinates: [104.39, 1.345] } },

    // Port Fairways & Anchorages
    { type: 'Feature' as const, properties: { depthCd: 16.5 }, geometry: { type: 'Point' as const, coordinates: [103.67, 1.238] } },
    { type: 'Feature' as const, properties: { depthCd: 18.2 }, geometry: { type: 'Point' as const, coordinates: [103.73, 1.248] } },
    { type: 'Feature' as const, properties: { depthCd: 17.0 }, geometry: { type: 'Point' as const, coordinates: [103.78, 1.222] } },
    { type: 'Feature' as const, properties: { depthCd: 15.4 }, geometry: { type: 'Point' as const, coordinates: [103.805, 1.254] } },
    { type: 'Feature' as const, properties: { depthCd: 14.8 }, geometry: { type: 'Point' as const, coordinates: [103.865, 1.255] } },
    { type: 'Feature' as const, properties: { depthCd: 19.5 }, geometry: { type: 'Point' as const, coordinates: [103.918, 1.278] } },
    { type: 'Feature' as const, properties: { depthCd: 16.2 }, geometry: { type: 'Point' as const, coordinates: [103.952, 1.288] } },
    { type: 'Feature' as const, properties: { depthCd: 14.0 }, geometry: { type: 'Point' as const, coordinates: [104.032, 1.342] } },

    // Southern Islands & Shallows
    { type: 'Feature' as const, properties: { depthCd: 4.2 }, geometry: { type: 'Point' as const, coordinates: [103.840, 1.244] } },
    { type: 'Feature' as const, properties: { depthCd: 3.1 }, geometry: { type: 'Point' as const, coordinates: [103.834, 1.214] } },
    { type: 'Feature' as const, properties: { depthCd: 8.5 }, geometry: { type: 'Point' as const, coordinates: [103.854, 1.227] } },
    { type: 'Feature' as const, properties: { depthCd: 6.4 }, geometry: { type: 'Point' as const, coordinates: [103.825, 1.233] } },
    { type: 'Feature' as const, properties: { depthCd: 3.8 }, geometry: { type: 'Point' as const, coordinates: [103.925, 1.304] } },
    { type: 'Feature' as const, properties: { depthCd: 4.5 }, geometry: { type: 'Point' as const, coordinates: [103.975, 1.318] } },
    { type: 'Feature' as const, properties: { depthCd: 3.5 }, geometry: { type: 'Point' as const, coordinates: [103.648, 1.244] } },

    // Johor Strait (East & West)
    { type: 'Feature' as const, properties: { depthCd: 11.2 }, geometry: { type: 'Point' as const, coordinates: [103.968, 1.402] } },
    { type: 'Feature' as const, properties: { depthCd: 9.8 }, geometry: { type: 'Point' as const, coordinates: [103.905, 1.425] } },
    { type: 'Feature' as const, properties: { depthCd: 12.4 }, geometry: { type: 'Point' as const, coordinates: [103.838, 1.464] } },
    { type: 'Feature' as const, properties: { depthCd: 8.2 }, geometry: { type: 'Point' as const, coordinates: [103.645, 1.348] } },
  ],
};

/** Sample Active MPA Port Marine Notices (PMN) */
export const PORT_MARINE_NOTICES = [
  {
    id: 'PMN-2026-084',
    title: 'Hydrographic Survey Works off Pasir Panjang Terminal',
    area: 'West Keppel Fairway',
    severity: 'caution' as const,
    summary: 'Survey vessel operating with restricted manoeuvrability. Keep 100m clear.',
  },
  {
    id: 'PMN-2026-091',
    title: 'SAF Live-Firing Exercise — Pulau Sudong / Senang / Pawai',
    area: 'Southern Live-Firing Sector',
    severity: 'warning' as const,
    summary: 'Strict entry prohibition in effect. All craft must remain clear of danger sector.',
  },
  {
    id: 'PMN-2026-095',
    title: 'Submarine Cable Maintenance off Changi East',
    area: 'Changi Eastern Fairway',
    severity: 'info' as const,
    summary: 'Cable-laying barge on station. No anchoring within 500m of marked corridor.',
  },
];
