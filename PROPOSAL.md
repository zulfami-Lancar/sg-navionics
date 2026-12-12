# Project Proposal: SG-Navionics
## Web-Based Nautical Charting, Vessel Traffic, Tidal & Weather Intelligence Platform for Singapore Waters

**Document Type:** Project Proposal  
**Target Domain:** Singapore Territorial Waters, Port Limits, Singapore Strait & Johor Strait  
**Date:** December 2026  

---

## 1. Executive Summary

Singapore sits at the nexus of one of the world’s busiest and most complex maritime corridors. Every day, over 1,000 vessels transit the Singapore Strait, sharing narrow, shallow, and heavily regulated waters with commercial harbour craft, ferries, tug-and-barge convoys, pleasure yachts, and fishing vessels. Navigating these waters safely requires fusing multiple disparate sources of information: Electronic Navigational Charts (ENCs), real-time vessel movements (AIS), tidal heights and currents, port notices, and rapidly evolving equatorial weather such as sudden thunderstorms and Sumatra squalls.

Commercial ships rely on expensive, hardware-locked SOLAS-certified ECDIS (Electronic Chart Display and Information Systems), while recreational boaters, small harbour craft operators, yacht clubs, and maritime researchers often juggle fragmented apps—one for charts, one for vessel tracking, another for tide tables, and yet another for NEA weather radar.

**SG-Navionics** is a purpose-built, high-performance **Progressive Web Application (PWA)** engineered exclusively for **Singapore waters**. It unifies vector nautical charting, Aids to Navigation (AtoN), Traffic Separation Scheme (TSS) lanes, bathymetry, harmonic & real-time tide curves, live AIS vessel tracking with collision alerts, and real-time Singapore meteorological intelligence (wind, rain radar, lightning, and storm tracking) into a single, responsive, offline-capable web platform.

---

## 2. Geographic Scope & Operational Boundaries

To maximize cartographic fidelity, performance, and local regulatory relevance, SG-Navionics focuses strictly on Singapore waters and its immediate navigational approaches:

- **Bounding Box:** Approximately `1.10° N – 1.50° N`, `103.55° E – 104.50° E`
- **Key Maritime Sectors Covered:**
  - **Singapore Strait Traffic Separation Scheme (TSS):** Westbound and Eastbound deep-water lanes, separation zones, and precautionary areas across VTIS West, Central, and East sectors.
  - **Singapore Port Limits & Fairways:** Sinki Fairway, Jong Fairway, East & West Keppel Fairways, Sisters Fairway, Eastern & Western Fairways, and Pasir Panjang / Tuas Mega Port / Jurong / Changi approaches.
  - **Johor Strait (East & West):** Sembawang, Changi, Pulau Ubin, Pulau Tekong, Tuas, and Causeway/Second Link clearance zones.
  - **Southern Islands & Marinas:** Sentosa (ONE°15 Marina), Keppel Bay, St. John’s, Lazarus, Kusu, Sisters’ Islands, Pulau Semakau, Pulau Sudong/Senang (with restricted/live-firing zone overlays), RSYC, Raffles Marina, and Changi Sailing Club.
  - **Eastern & Western Approaches:** Sultan Shoal, Raffles Lighthouse (Pulau Satumu), and Horsburgh Lighthouse (Pedra Branca).

---

## 3. Core Feature Suite

### 3.1 Nautical Sea Chart & Bathymetry
- **Vector Nautical Charting:** Crisp, multi-zoom WebGL vector charts following IHO S-52-inspired maritime symbology (day, dusk, and night-vision red-shift modes).
- **Water Depth & Bathymetric Contours:** Spot soundings (referenced to Chart Datum), depth contours (2m, 5m, 10m, 15m, 20m, 30m+), and color-coded shallow-water shading.
- **Dynamic Safety Depth & Under-Keel Clearance (UKC):** Users enter their vessel’s draft; the chart dynamically highlights unsafe shoals, reefs, and shallow patches adjusted for the *current* tide height.
- **Hazards & Seabed Features:** Wrecks, rocks, coral reefs, submarine cables, pipelines, fish farms (kelongs), and seabed composition (sand, mud, coral, rock).

### 3.2 Landmarks & Aids to Navigation (AtoN)
- **IALA Region A Buoyage System:** Complete mapping of port-hand (red can), starboard-hand (green conical), cardinal (N/E/S/W), isolated danger, safe water, and special marks.
- **Interactive Light Characteristics:** Animated light flash patterns (e.g., `Fl(2)G.5s`, `Iso.R.4s`) and rendered light sectors with nominal ranges.
- **Major Lighthouses & Visual/Radar Landmarks:** Horsburgh Lighthouse, Raffles Lighthouse (Pulau Satumu), Sultan Shoal Lighthouse, Bedok Lighthouse, racon stations, prominent coastal towers, and island silhouettes for visual cross-bearings.

### 3.3 Sea Routes, Lanes & Regulated Zones
- **Traffic Separation Scheme (TSS) & Deep Water Routes (DWR):** Clear directional arrows, separation zones, and precautionary areas with crossing advisories.
- **Port Fairways & Anchorages:** Named polygons for all MPA-designated anchorages (Eastern, Western, Sudong, Bunkering, Quarantine, Small Craft, etc.).
- **Restricted & Prohibited Zones:** Live-firing areas (Pulau Sudong/Pawai/Senang), military/protected areas, marine parks (Sisters’ Islands Marine Park), and speed-limit zones.
- **STRAITREP / VTIS Sectors:** Sector boundaries and corresponding VHF reporting channels (e.g., VHF Ch 10, 14, 73).

### 3.4 High Tide, Low Tide & Tidal Streams
- **Tidal Height Curves & Tables:** 24-hour and 7-day high/low tide curves anchored to MPA’s primary tidal stations (e.g., Tanjong Pagar, Sembawang, Sultan Shoal, Raffles Lighthouse, Tuas, Changi).
- **Tidal Stream Vectors:** Animated current speed (knots) and direction arrows across key channels (Sinki Fairway, Jong Fairway, Singapore Strait) showing flood/ebb reversals.
- **Time-Slider Simulation:** Scrub forward or backward up to 72 hours to preview tidal depth changes, current flows, and weather evolution before departure.

### 3.5 Real-Time Vessel Movement (AIS) & Traffic Intelligence
- **Live AIS Tracking:** Real-time rendering of 1,000+ vessels in Singapore waters with heading/COG vectors, vessel category color-coding (Cargo, Tanker, Passenger/Ferry, Tug/Pilot, Pleasure Craft, Fishing), and MMSI/IMO/Name/SOG/Draft inspection cards.
- **Collision Risk Engine (CPA / TCPA):** Continuous calculation of Closest Point of Approach (CPA) and Time to CPA (TCPA) relative to the user’s own vessel, triggering visual and audible warnings when thresholds are breached.
- **Vessel Track History:** Trailing wake lines and 24-hour historical track playback.

### 3.6 Integrated Meteorological & Severe Weather Intelligence
- **Real-Time Rain & Storm Radar:** Georeferenced NEA/MSS Doppler weather radar overlays (70 km, 240 km, and 480 km ranges) updated every 5 minutes, with loop animation to visualize storm movement.
- **Wind Field Visualization:** Animated wind streamlines and meteorological wind barbs (knots & gusts) interpolated from coastal and island weather stations plus regional NWP marine grids.
- **Thunderstorm & Lightning Detection:** Real-time plotting of cloud-to-ground and cloud-to-cloud lightning strikes with age-decay coloring and proximity alerts (e.g., lightning within 5 NM / 10 NM).
- **Sumatra Squall & Severe Weather Alerts:** Automated detection of fast-moving squall lines approaching from the Strait of Malacca, displaying estimated time of arrival (ETA), peak gust forecasts, and heavy rain/low-visibility corridors.
- **Forecasts & Sea State:** NEA 2-hour nowcasts, 24-hour and 4-day outlooks, barometric pressure trends, visibility estimates, and significant wave height/swell direction.

### 3.7 Full Navionics Application Capabilities (Complete Mariner Toolkit)
To operate as a true end-to-end Navionics web application, SG-Navionics also includes:
- **Draft- & Weather-Aware Auto-Routing:** Point-to-point passage planning that automatically avoids shallow contours, prohibited zones, and land while respecting TSS/fairway rules and calculating ETA with tidal current compensation.
- **Waypoints, Routes & GPX/KML Export:** Create, save, share, and import/export routes and fishing/diving waypoints.
- **Live GPS Telemetry & Track Logging:** Browser Geolocation API (and optional NMEA-0183/Signal K WebSocket bridge for onboard boat instruments) displaying SOG, COG, Heading, Depth, and Trip Log.
- **Anchor Drag Alarm:** Set an anchor position and swing radius; triggers an audible/push alert if the vessel drifts outside the circle.
- **Electronic Range & Bearing Line (ERBL):** Interactive ruler tool measuring distance (NM), true/magnetic bearing, and ETA at current speed.
- **Port Marine Notices (PMN) Overlay:** Geotagged MPA safety notices (dredging, cable laying, fireworks/regatta exclusions, unlit buoys) plotted directly on the chart.
- **Offline PWA Mode:** Pre-cached Singapore vector chart tiles (PMTiles), AtoN database, and 7-day harmonic tide tables stored locally via Service Workers + IndexedDB for uninterrupted use when offshore cellular signal drops.
- **Emergency & MOB (Man Overboard):** One-tap MOB marker dropping GPS coordinates with instant bearing/distance back to target, plus quick-reference MPA Marine Safety Control Centre (MSCC) and VHF emergency channels.

---

## 4. Zero-Cost Prototype Stack & Data Sources (\$0 Upfront)

To ensure the prototype can be built, deployed, and operated with **\$0 upfront and \$0/month recurring cost**, every mapping, data, and hosting layer uses free, open, or free-tier services:

| Domain | Free-Tier Prototype Source | Cost | Update Cadence | Integration Notes |
| :--- | :--- | :---: | :--- | :--- |
| **Base Map & Sea Chart** | **OpenSeaMap** (`tiles.openseamap.org/seamark/{z}/{x}/{y}.png`) overlaid on **OpenStreetMap / OpenFreeMap** (Day) & **CARTO Dark Matter** (Night) | **\$0** | Static / Community updated | Renders IALA buoys, lighthouses, beacons, light characteristics, and seamarks directly over free base tiles; augmented with curated Singapore GeoJSON (TSS lanes, fairways, anchorages, restricted zones). |
| **Bathymetry (Water Depth)** | **GEBCO** / **EMODnet** WMS/tiles + OpenSeaMap depth contours | **\$0** | Static | Free global/regional bathymetry clipped to Singapore waters; upgradeable to official MPA S-57/S-101 ENCs in commercial production. |
| **Vessel Traffic (AIS)** | **AISStream.io** (Free WebSocket API) + **MPA OCEANS-X** (Free developer tier) | **\$0** | Real-time (1–10 sec) | Filtered strictly to Singapore bounding box (`1.10°N–1.50°N`, `103.55°E–104.50°E`) via a Cloudflare Worker/Durable Object relay to stay well within free limits. |
| **Tides & Tidal Streams** | **Client-Side Harmonic Tide Engine** (pure JS/TS using astronomical constituents for Singapore's primary stations) | **\$0** | Real-time / Offline | Zero API calls required; computes high/low tide curves and 72-hour predictions directly in the browser, calibrated to MPA published reference stations (Tanjong Pagar, Sembawang, Sultan Shoal, Raffles Lighthouse). |
| **Weather, Wind & Radar** | **NEA / MSS via `data.gov.sg`** (Free API key: Radar, Wind Speed/Dir, Rainfall, 2h/24h/4d Forecasts) | **\$0** | 1–5 minutes | Cached at the edge via Cloudflare Workers + KV so all users share a single upstream poll per interval, avoiding rate limits. |
| **Lightning & Sea State** | **NEA Lightning API (`data.gov.sg`)** + **Open-Meteo Marine API** (waves, swell, pressure — no key required) | **\$0** | 1–15 minutes | Real-time lightning strike plotting and marine wave/swell overlays at zero cost. |
| **Hosting, CDN & Edge API** | **Cloudflare Pages** (PWA frontend) + **Cloudflare Workers** (API proxy & AIS relay) + **Cloudflare KV / R2** (free tier) | **\$0** | Always-on | Unlimited static bandwidth on Cloudflare Pages; 100,000 free Worker requests/day; 10 GB free R2 storage for static Singapore GeoJSON/PMTiles. |

---

## 5. High-Level System Architecture (Cloudflare + OpenSeaMap Free Tier)

```mermaid
flowchart LR
    subgraph Sources["Free External Data Feeds ($0)"]
        OSM["OpenSeaMap Seamarks +\nOSM / OpenFreeMap / GEBCO"]
        AIS["AISStream.io\n(Free WebSocket API)"]
        NEA["NEA data.gov.sg +\nOpen-Meteo Marine ($0)"]
    end

    subgraph CF["Cloudflare Free-Tier Edge ($0/mo)"]
        Pages["Cloudflare Pages\n(React/TS PWA + Static Assets)"]
        R2["Cloudflare R2 (Free 10GB)\n(SG TSS, Fairways, GeoJSON)"]
        Workers["Cloudflare Workers\n(CORS Proxy, NEA Cache, AIS Relay)"]
        KV["Cloudflare KV\n(Weather & Radar Cache)"]
    end

    subgraph Client["SG-Navionics Web App (Browser PWA)"]
        Map["MapLibre GL JS +\nDeck.gl (WebGL2)"]
        Compute["Client-Side Engines\n(Harmonic Tides, CPA/TCPA, A* Router)"]
        Offline["Offline Cache\n(Service Worker + IndexedDB)"]
    end

    OSM --> Map
    AIS --> Workers
    NEA --> Workers
    Workers <--> KV
    Pages --> Map
    R2 --> Map
    Workers --> Map
    Map <--> Compute
    Map <--> Offline
```

> **Why Client-Side Compute Matters for \$0 Hosting:** By executing harmonic tide calculations, CPA/TCPA collision math, anchor drag monitoring, and constrained A* maritime routing directly in the user's browser (via Web Workers), the prototype avoids needing paid backend compute servers or managed PostGIS databases—keeping hosting completely free on Cloudflare.

---

## 6. Implementation Roadmap

### Phase 1: Foundation & Charting Core (Weeks 1–6)
- Set up PostGIS spatial database and vector tile pipeline for Singapore waters.
- Implement MapLibre GL JS chart viewer with S-52-inspired Day/Dusk/Night themes.
- Load Singapore coastline, bathymetry contours, TSS lanes, fairways, anchorages, restricted zones, and IALA Region A buoys/lighthouses.
- Build ERBL measurement tool, coordinate readout, and vessel profile settings.

### Phase 2: Real-Time AIS & Tidal Engine (Weeks 7–12)
- Integrate live AIS WebSocket ingestion pipeline and Deck.gl GPU vessel layer (handling 1,500+ concurrent targets at 60 FPS).
- Implement vessel inspection drawer, track history, and CPA/TCPA collision risk alerts.
- Build harmonic tide engine for Singapore's 9 primary stations + 6 tidal stream stations, with interactive tide curve charts and time-slider.

### Phase 3: Weather & Severe Storm Fusion (Weeks 13–18)
- Integrate NEA `data.gov.sg` APIs: 5-minute Doppler rain radar loop, wind speed/direction streamlines, and real-time lightning strike plotting.
- Implement storm-cell tracking and Sumatra squall proximity alert system.
- Integrate 2-hour nowcast, 24-hour/4-day forecasts, and marine wave/pressure layers.

### Phase 4: Full Navionics Toolkit, Routing & Offline PWA (Weeks 19–24)
- Develop draft-aware maritime auto-routing engine respecting bathymetry, TSS lanes, and restricted areas.
- Implement Waypoints, Route Manager (GPX/KML), Live GPS tracking, Anchor Drag Alarm, and MOB workflow.
- Add MPA Port Marine Notices (PMN) live hazard overlay.
- Package as an installable PWA with offline PMTiles chart caching and IndexedDB tide storage.
- Conduct on-water sea trials in Singapore Southern Islands and Johor Strait.

---

## 7. Key Risks & Mitigations

| Risk | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| **Official ENC Licensing & Cost** | High | Begin MVP with OpenSeaMap + GEBCO + publicly available MPA geospatial boundaries; pursue official MPA ENC OEM licensing (e.g., via PRIMAR/IC-ENC/MPA) prior to commercial launch. |
| **Regulatory Liability (Non-ECDIS)** | High | Clearly classify SG-Navionics as a *situational awareness and recreational navigation aid*, not a SOLAS-compliant ECDIS replacement; display mandatory boot-up disclaimer and data-freshness timestamps. |
| **Offshore Connectivity Loss** | Medium | Architect offline-first PWA: cache vector chart tiles, AtoN metadata, and 7-day harmonic tides locally; clearly display "Stale Data" badges when AIS/Weather feeds disconnect. |
| **High-Density AIS Rendering Lag** | Medium | Use WebGL instanced rendering (Deck.gl), server-side spatial throttling/delta compression, and zoom-dependent decluttering. |
| **API Rate Limits / Outages (NEA/AIS)** | Medium | Implement centralized backend polling with Redis caching so thousands of clients share a single upstream request per minute; configure fallback marine weather sources (e.g., Open-Meteo). |

---

## 8. Cost Breakdown: Free Prototype vs. Optional Commercial Scale-Up

### 8.1 Prototype Infrastructure Cost: **\$0 Upfront / \$0 per Month**
- **Frontend Hosting (Cloudflare Pages):** **\$0** (unlimited requests & bandwidth for static PWA assets).
- **Edge API Proxy & Weather Caching (Cloudflare Workers + KV):** **\$0** (Free tier: 100,000 requests/day, 100,000 KV reads/day).
- **Static Singapore Geospatial Layers (Cloudflare R2):** **\$0** (Free tier: 10 GB storage, zero egress fees—more than enough for Singapore TSS, fairways, anchorages, and bathymetry GeoJSON/PMTiles).
- **Nautical Chart & Base Map (OpenSeaMap + OSM/OpenFreeMap + GEBCO):** **\$0** (open community/public hydrographic tiles).
- **Live AIS Vessel Feed (AISStream.io):** **\$0** (free developer API key with Singapore Strait bounding-box filter).
- **Weather, Radar, Wind & Lightning (NEA `data.gov.sg` + Open-Meteo Marine):** **\$0** (free open government & public meteorological APIs).
- **Tides & Routing Engine:** **\$0** (executed client-side in browser Web Workers with zero server compute cost).

### 8.2 Optional Future Production / Commercial Scale-Up
Only if transitioning from a free prototype to a high-traffic commercial product:
- Cloudflare Workers Paid Plan (for high-concurrency Durable Objects AIS fan-out): ~\$5 / month
- Commercial SLA AIS Feed (for guaranteed uptime/redundancy): ~\$100 – \$400 / month
- Official MPA S-57 / S-101 ENC Commercial OEM License: Variable (negotiated via MPA / authorized hydrographic distributor)

---

## 9. Conclusion

SG-Navionics addresses a clear operational gap in Singapore’s maritime ecosystem by combining hyper-local nautical charting, real-time vessel traffic, tidal hydrodynamics, and equatorial weather intelligence into a single, modern web application. By leveraging Singapore’s rich open data ecosystem (`data.gov.sg`, MPA OCEANS-X) alongside modern WebGL geospatial engineering, the platform can deliver institutional-grade situational awareness to recreational boaters, harbour craft operators, yacht clubs, and maritime enthusiasts across Singapore waters.
