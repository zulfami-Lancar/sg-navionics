# SG-Navionics — Hourly Progress Report #2

**Timestamp:** 2026-12-12 12:15 SGT  
**Cycle Focus:** Directional AIS Ship Icons & Vectors, Tide-Adjusted Spot Depth Soundings, Live NEA Rainfall Radar Cells, Zone Popups & Optional Live AISStream.io  
**Live App:** https://sg-navionics.pages.dev  
**Live Edge API:** https://sg-navionics-edge.bmzulfami2014.workers.dev/api/weather  
**GitHub Repository:** https://github.com/zulfami-Lancar/sg-navionics  

---

## 1. Completed Improvements (Cycle 2)

### A. Directional AIS Ship Icons, 5-Min Vectors & Live AISStream.io
- Replaced generic vessel circles with **rotated directional marine ship silhouettes** (`ship-icon` SDF) oriented to each ship's true heading/COG and color-coded by vessel class (Cargo, Tanker, Ferry, Tug, Pleasure) or CPA collision risk (`red` / `amber`).
- Added **5-minute projected COG heading vectors** (`ais-vectors-line`) ahead of every moving vessel and **zoom-adaptive vessel name labels** (`minzoom: 12.2`) so zoomed-out views stay clean.
- Added [aisClient.ts](../apps/web-pwa/src/services/aisClient.ts) and an optional **Live AISStream.io API Key** input inside `Tools` (saved in `localStorage`) to stream 100% real-world ships in Singapore waters directly over WebSocket at \$0 cost.

### B. Tide-Adjusted Spot Water Depth Soundings & Interactive Zone Popups
- Added `SOUNDINGS_GEOJSON` in [packages/sg-geodata/src/index.ts](../packages/sg-geodata/src/index.ts) covering Singapore Strait, port fairways, anchorages, Southern Islands, and Johor Strait.
- Depth numbers dynamically adjust as you scrub the **72-hour Tide Slider** (`Chart Datum + Tide Height`) and turn **red** wherever water depth drops below `Vessel Draft + UKC Margin`.
- Added **tap-to-inspect popups** for Singapore Strait TSS lanes, MPA port fairways, anchorages, Sisters' Islands Marine Park, and the Pulau Sudong live-firing restricted zone.

### C. Live NEA Rainfall Intensity Cells (Edge-Cached on Cloudflare)
- Upgraded [apps/edge-worker/src/index.ts](../apps/edge-worker/src/index.ts) and [dataClient.ts](../apps/web-pwa/src/services/dataClient.ts) to ingest real-time 5-minute NEA `data.gov.sg` rainfall stations (`api/rainfall`) alongside wind speed/direction and Open-Meteo wave heights.
- Rendered live precipitation intensity cells (`green → yellow → orange → red`) on the chart when `Rain Radar & Wind` is enabled, plus an active rain-gauge summary inside the `Weather` sheet.

---

## 2. Proposed Next Cycle (Cycle 3 — Awaiting Your Confirmation)

Before I continue to **Cycle 3**, please confirm which upgrades you want next:
1. **Animated Wind Direction Arrows on Chart:** Replace static wind station circles with directional wind barbs/arrows rotated to live NEA wind direction + speed labels (knots).
2. **Interactive Waypoint & Custom Route Builder:** Tap directly on the sea chart to drop/edit custom waypoints (in addition to preset marina/island auto-routing), with live leg-by-leg bearing & distance readouts.
3. **Course-Up / Heading-Up Helm Mode & Compass Rose:** Add a 1-tap North-Up / Course-Up toggle and a sleek compass indicator for real on-water navigation on mobile.
4. **Offline Tile Pre-Downloader:** Add a button in `Tools` to pre-cache Singapore Strait OpenSeaMap + OpenFreeMap tiles into IndexedDB/Cache Storage before heading offshore.

---

**Status:** ⏸ **PAUSED — Waiting for your confirmation to proceed with Cycle 3.**
