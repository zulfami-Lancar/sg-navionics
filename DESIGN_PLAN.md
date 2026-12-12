# SG-Navionics: Cross-Platform Application Design Plan
## Architecture, User Flows, UI/UX & Multi-Device Strategy (Web/PWA → iOS/Android → Wearables)

**Document Type:** System & Product Design Plan  
**Target Region:** Singapore Waters (`1.10°N–1.50°N`, `103.55°E–104.50°E`)  
**Prototype Hosting & Map Stack:** \$0 Free Tier (Cloudflare Pages/Workers/R2 + OpenSeaMap + NEA `data.gov.sg` + AISStream.io)  
**Target Platforms:** Web & PWA (Now) → Android & iOS (Phase 2) → Apple Watch, Samsung Galaxy Watch / Wear OS, Garmin Connect IQ & Marine Wearables (Phase 3)  

---

## 1. Platform Evolution Strategy

To move smoothly from a **\$0 Web/PWA prototype** to **iOS/Android mobile apps** and **multi-vendor smartwatches** without rewriting core logic, SG-Navionics is designed around a **Shared-Core Architecture**:

```mermaid
flowchart TB
    subgraph Core["Shared Platform-Agnostic Core (TypeScript)"]
        Tide["Harmonic Tide &\nCurrent Engine"]
        AIS["AIS Parser &\nCPA/TCPA Engine"]
        Route["Draft-Aware\nA* Auto-Router"]
        WX["Weather, Radar &\nSquall Alert Logic"]
        Safety["Anchor Drag &\nMOB State Machine"]
    end

    subgraph Edge["Cloudflare Free-Tier Edge ($0/mo)"]
        Pages["Cloudflare Pages"]
        Workers["Cloudflare Workers + KV\n(NEA Weather + AIS Relay)"]
        R2["Cloudflare R2\n(SG GeoJSON / Bathymetry)"]
    end

    subgraph P1["Phase 1: Web & PWA (Now)"]
        PWA["React + Vite + MapLibre GL\n(OpenSeaMap + Offline SW)"]
    end

    subgraph P2["Phase 2: Mobile Apps"]
        Mobile["iOS & Android App\n(Capacitor / Native GPS & BLE)"]
    end

    subgraph P3["Phase 3: Wearables"]
        Apple["Apple Watch\n(watchOS / SwiftUI)"]
        WearOS["Samsung / Wear OS\n(Kotlin / Compose)"]
        Garmin["Garmin Watch\n(Connect IQ / Monkey C)"]
    end

    Edge --> PWA
    Edge --> Mobile
    Core --> PWA
    Core --> Mobile
    Mobile <-->|"WatchConnectivity (BLE)"| Apple
    Mobile <-->|"Wearable Data Layer (BLE)"| WearOS
    Mobile <-->|"Connect IQ Companion (BLE)"| Garmin
```

### Why This Progression Works
1. **Phase 1 (Website + Installable PWA):** Built in React + TypeScript + MapLibre GL JS + OpenSeaMap, hosted free on Cloudflare Pages. Users on desktop, iPad, Android, and iPhone can install it to their home screen immediately with offline chart/tide support.
2. **Phase 2 (Android & iOS Native Apps):** Because the web app is wrapped using **Capacitor** (sharing 90%+ of the PWA codebase while unlocking native APIs), you gain **background GPS execution** (critical for locked-screen Anchor Drag Alarms and track logging), **native push/critical audio alerts**, **Bluetooth Low Energy (BLE)**, and **App Store / Google Play distribution**.
3. **Phase 3 (Wearables — Apple Watch, Samsung/Wear OS, Garmin):** Smartwatches do *not* render heavy nautical charts or connect directly to AIS WebSockets (which would drain watch batteries in minutes). Instead, the **iOS/Android companion app** acts as the central maritime hub and streams a compact **< 512-byte telemetry packet** over Bluetooth to the watch every 1–5 seconds (and immediately on critical alerts like MOB, Anchor Drag, CPA Warning, or Squall Alert).

---

## 2. How the Application Works: Core Operational Flows

### 2.1 Startup & Chart Initialization Flow
1. **Launch & Safety Gate:** On first launch, the user acknowledges the mandatory *Non-ECDIS Situational Awareness* disclaimer and selects (or skips) a **Vessel Profile** (e.g., Draft: `1.5m`, Air Draft: `12m`, Cruise Speed: `12 kn`).
2. **Chart Stack Boot:** MapLibre GL JS initializes locked to the Singapore waters bounding box (`1.10°N–1.50°N`, `103.55°E–104.50°E`) and loads layers in strict z-order:
   - *Layer 1:* Free Base Map (OpenStreetMap/OpenFreeMap for Day; CARTO Dark Matter for Night).
   - *Layer 2:* Bathymetry & Dynamic Safety Depth Shading (GEBCO contours + tide-adjusted UKC coloring).
   - *Layer 3:* **OpenSeaMap Seamarks** (`tiles.openseamap.org/seamark/{z}/{x}/{y}.png`) for IALA Region A buoys, beacons, and lighthouses.
   - *Layer 4:* Curated Singapore Maritime GeoJSON from Cloudflare R2 (Singapore Strait TSS lanes, separation zones, fairways, MPA anchorages, restricted/live-firing zones, STRAITREP VTIS sectors).
   - *Layer 5:* Weather Overlays (NEA 5-minute Doppler rain radar, animated wind streamlines, lightning strike markers).
   - *Layer 6:* Live AIS Vessel Targets & Heading/COG Vectors (Deck.gl WebGL2 layer).
   - *Layer 7:* Own-Ship GPS Icon, Active Route, Waypoints, ERBL Ruler, and Anchor Swing Circle.
3. **Telemetry Sync:** The app opens a connection to the Cloudflare Worker to pull cached NEA weather/radar/lightning data and subscribe to Singapore-filtered AISStream.io vessel positions.

### 2.2 Live Navigation & Bridge HUD Flow
- **GPS Acquisition:** Reads `navigator.geolocation.watchPosition()` (PWA) or Native High-Accuracy GPS (iOS/Android), or an optional local **Signal K / NMEA-0183** Wi-Fi boat instrument stream.
- **Continuous HUD Calculation (1 Hz):** Updates Speed Over Ground (SOG in knots), Course Over Ground (COG in °T), Tide-Adjusted Depth & Under-Keel Clearance (UKC), active STRAITREP VHF channel (e.g., *VTIS Central — Ch 14*), and Distance/Bearing/ETA to the next waypoint.
- **Heading-Up / North-Up Toggle:** Mariners can switch between *North-Up* (for passage planning) and *Course-Up* (for active helm steering).

### 2.3 Tides, Currents & 72-Hour Time-Slider Flow
- **Offline Harmonic Engine:** A browser Web Worker computes high/low tide curves for Singapore's primary tidal stations (*Tanjong Pagar, Sembawang, Sultan Shoal, Raffles Lighthouse, Tuas, Changi*) using stored astronomical harmonic constituents—zero API calls, 100% offline.
- **Interactive Time Scrubbing:** Dragging the bottom **Time Slider** (`Now` → `+72 hours`) dynamically updates:
  1. The tide height curve and next High/Low water countdown.
  2. The **effective depth & shallow-water shading** on the chart ($D_{\text{eff}} = D_{\text{CD}} + H_{\text{tide}}$).
  3. Tidal stream direction and speed arrows in key channels (Sinki, Jong, Singapore Strait).
  4. Forecasted wind and weather outlook.

### 2.4 Real-Time Vessel Traffic (AIS) & Collision Avoidance Flow
- **Ingestion & Smooth Motion:** AIS updates arrive from the Cloudflare Worker relay. Between pings, the client dead-reckons vessels smoothly at 60 FPS using each ship's SOG and COG.
- **Vessel Inspection:** Tapping any vessel opens a compact card showing Name, MMSI, Vessel Type, SOG, COG, Draft, Destination, and calculated CPA/TCPA.
- **Automated CPA/TCPA Watchdog:** Every 2 seconds, a Web Worker computes Closest Point of Approach (CPA) and Time to CPA (TCPA) against the user's vessel. If a target breaches safety thresholds (default: `CPA < 0.5 NM` and `TCPA < 15 min`), it turns pulsing red with a projected collision point, triggers an audible alarm, and pushes an immediate haptic alert to any paired smartwatch.

### 2.5 Weather, Wind, Storms & Lightning Flow
- **Doppler Radar Loop:** Fetches the last 60 minutes (12 frames, 5-min intervals) of NEA weather radar cached in Cloudflare KV and animates precipitation cells over the sea chart.
- **Wind & Sea State:** Renders animated wind streamlines from NEA coastal stations + Open-Meteo marine wave height/swell data.
- **Lightning & Sumatra Squall Alerts:** Plots real-time NEA lightning strikes with age-decay coloring (`<5m`, `5–15m`, `15–30m`). If lightning strikes occur within a configurable radius (e.g., `5 NM`) or a fast-moving storm cell approaches along a Sumatra squall trajectory, the app raises a **Severe Weather Banner** with estimated arrival time and highlights the nearest sheltered anchorage or marina (e.g., ONE°15 Sentosa, RSYC, Keppel Bay, Changi).

### 2.6 Draft-Aware Route Planning & Auto-Routing Flow
1. User taps **Plan Route** and selects Start + Destination (or drops multiple waypoints).
2. The client-side **Constrained A* Web Worker** calculates a navigable path over Singapore's water graph that:
   - Avoids land, reefs, restricted live-firing areas (Pulau Sudong/Senang), and waters shallower than `Vessel Draft + Safety Margin`.
   - Respects Singapore Strait TSS lane directions and perpendicular crossing rules (COLREGs Rule 10).
3. Displays Total Distance (NM), Tidal-Adjusted ETA, Minimum UKC along route, and Weather Hazard warnings along the track.
4. Routes can be saved offline to IndexedDB, exported/imported as **GPX/KML**, or activated for live turn-by-turn helm guidance.

### 2.7 Safety & Emergency Flows
- **Anchor Drag Alarm:** User taps **Drop Anchor** → sets swing radius (e.g., `30m–100m`) → app draws the geofence ring. If GPS drifts outside the ring for >10 seconds, a continuous high-priority alarm sounds on the phone/tablet and vibrates the paired watch.
- **One-Tap Man Overboard (MOB):** Permanently accessible red `MOB` button freezes the exact GPS drop point, switches the map and HUD into high-contrast **Return-to-MOB** mode (large directional arrow, bearing, and distance in meters), starts an elapsed-time stopwatch, and shows quick-reference Singapore emergency contacts (**VHF Ch 16** / **MPA Marine Safety Control Centre**).
- **Offline Failover:** If offshore cellular signal drops, the Service Worker serves cached OpenSeaMap/base tiles and IndexedDB tide/route data seamlessly, while displaying a clear amber `OFFLINE — AIS/WX LAST UPDATED HH:MM` pill.

---

## 3. UI/UX Layout & Multi-Device Wireframes

### 3.1 Desktop / Tablet Helm Layout (Landscape)
Designed for iPad/tablet helm mounts and desktop passage planning:

```text
+-------------------------------------------------------------------------------+
| [SOG: 11.4 kn] [COG: 248°T] [DEPTH: 14.2m (+1.8m Tide)] [VTIS: Ch 14] [DAY/🌙]|
+--------------------+---------------------------------------------+------------+
| LEFT DRAWER        |                                             | QUICK RAIL |
| (Collapsible)      |                                             |            |
| • Layers           |                                             |  [  MOB  ] |
|   [x] OpenSeaMap   |           FULL-BLEED WEBGL2 CHART           |  [Anchor ] |
|   [x] TSS/Fairways |       (Singapore Strait / Port Waters)      |  [ ERBL  ] |
|   [x] Live AIS     |                                             |  [ Route ] |
|   [x] Rain Radar   |         ▲ Own Ship     ▶ AIS Targets        |  [ + / - ] |
|   [x] Wind Flow    |         ⚡ Lightning    🌧 Radar Cells       |  [  GPS  ] |
|   [x] Lightning    |                                             |            |
| • Active Route     |                                             |            |
| • Vessel Profile   |                                             |            |
+--------------------+---------------------------------------------+------------+
| 🌊 TIDE: Rising (High 14:20 @ 2.9m) | ◀ [====●===========] ▶ +72h | 🌧 Radar ▶ |
+-------------------------------------------------------------------------------+
```

### 3.2 Mobile PWA / iOS / Android Layout (Portrait)
Optimized for one-handed operation on a moving boat (all primary controls in the bottom thumb zone, minimum `48×48 px` touch targets):
- **Top Compact Pill:** `SOG | COG | Tide-Adjusted Depth | Offline/Live Dot`.
- **Center (75% Viewport):** Full-screen interactive chart with floating `MOB`, `Center GPS`, and `Layer Toggle` buttons on the right edge.
- **Bottom Draggable Sheet (3 Snap States):**
  - *Collapsed (Peek):* Quick Tide status + Weather summary + Active Waypoint ETA.
  - *Half:* Detailed Vessel AIS card, Tide Curve graph, or Weather Radar controls.
  - *Expanded:* Full Route Manager, MPA Port Marine Notices list, or Settings/Offline Cache Manager.

### 3.3 Display Modes (Bridge Ergonomics)
- **Day Mode:** High-contrast whites, blues, and crisp black typography for direct equatorial sunlight.
- **Dusk Mode:** Softened slate blues and muted contrast for twilight transitions.
- **Night Mode (Red-Shift):** True OLED black backgrounds (`#000000`) with deep crimson/amber symbology to preserve night vision and save battery on OLED phones and smartwatches.

---

## 4. Wearable Device Design (Phase 3)

Smartwatches serve as a **wrist-mounted helm repeater and safety companion**, engineered for glanceability, wet fingers, and minimal battery drain.

### 4.1 Platform-Specific Implementation
| Wearable Ecosystem | Technology Stack | Connection to Phone App | Key Platform Strengths |
| :--- | :--- | :--- | :--- |
| **Apple Watch** | SwiftUI + WatchKit (`watchOS`) | `WatchConnectivity` (BLE / Wi-Fi) | Digital Crown for zooming/scrolling, Taptic Engine alerts, Action Button (Apple Watch Ultra) mappable to **1-Press MOB**, Complications on watch face. |
| **Samsung / Wear OS** | Kotlin + Jetpack Compose (`Wear OS`) | Google Wearable Data Layer API | Rotating bezel / crown support, Tiles for instant Tide & Wind glance, strong haptic alerts. |
| **Garmin Watches** | Monkey C (`Connect IQ SDK`) | Garmin Connect Mobile BLE Companion | Multi-day battery life, transflective MIP sunlight-readable displays, 5-button wet-hand operation (zero touchscreen needed), native integration with Garmin marine watches (quatix / fenix / epix). |

### 4.2 Wearable Screen Flows (4 Glanceable Views)
1. **View 1 — Helm Glance (Default):** Large high-contrast numbers for `SOG (kn)`, `COG (°T)`, `Next Waypoint Arrow + Distance`, and `Current Tide Height`.
2. **View 2 — Safety & Weather Radar Summary:** Wind Speed/Direction arrow, nearest Lightning distance (e.g., `⚡ 6.2 NM W`), and active CPA target count.
3. **View 3 — Anchor Watch:** Big circular status ring (`SAFE — 18m / 50m` in green, or flashing red `DRAGGING!` with continuous vibration).
4. **View 4 — Emergency MOB Trigger:** Long-press (or physical Action Button on Apple Watch Ultra / Garmin) triggers MOB on the phone/helm display immediately and switches the watch screen to a giant **Return-to-MOB Compass Arrow + Distance**.

### 4.3 Compact Wearable Telemetry Protocol (< 512 Bytes)
To support memory-constrained devices like Garmin Connect IQ alongside Apple Watch and Wear OS, the phone app broadcasts a single minimal JSON payload over BLE:

```json
{
  "ts": 1765459200,
  "sog": 11.4,
  "cog": 248,
  "dep": 14.2,
  "tide": { "h": 2.1, "dir": "R", "nxt": "14:20" },
  "wpt": { "name": "Sisters", "brg": 252, "dist": 1.8, "eta": 9 },
  "wx": { "wspd": 14, "wdir": 210, "ltg_nm": 8.4, "alert": 0 },
  "cpa": { "risk": 0, "min_nm": 1.2, "tcpa": 11 },
  "anc": { "on": false, "d": 0, "max": 50 },
  "mob": { "on": false, "brg": 0, "d": 0 }
}
```

---

## 5. Monorepo & Modular Codebase Blueprint

Structuring the repository cleanly from Day 1 ensures seamless expansion from Web/PWA to Mobile and Wearables:

```text
sg-navionics/
├── packages/
│   ├── core/                    # 100% Platform-Agnostic TypeScript Maritime SDK
│   │   ├── tides/               # Harmonic tide & tidal stream engine (SG stations)
│   │   ├── ais/                 # AIS decoder, dead-reckoning & CPA/TCPA math
│   │   ├── routing/             # Constrained A* draft- & TSS-aware router
│   │   ├── weather/             # NEA radar/wind/lightning normalizer & squall detector
│   │   ├── safety/              # Anchor drag geofence & MOB state machine
│   │   └── wearable-protocol/   # Compact <512B BLE telemetry serializer
│   └── sg-geodata/              # Curated Singapore GeoJSON (TSS, Fairways, Anchorages, Buoys)
│
├── apps/
│   ├── edge-worker/             # Cloudflare Worker (NEA cache, CORS proxy, AIS relay)
│   ├── web-pwa/                 # Phase 1: React + Vite + MapLibre GL + OpenSeaMap PWA
│   ├── mobile-capacitor/        # Phase 2: iOS & Android wrapper (Native GPS, BLE, Background Alarms)
│   └── wearables/               # Phase 3: Companion Watch Apps
│       ├── watchos-swift/       # Apple Watch (SwiftUI)
│       ├── wearos-kotlin/       # Samsung Galaxy Watch / Wear OS (Jetpack Compose)
│       └── garmin-connectiq/    # Garmin quatix / fenix (Monkey C)
└── docs/
    ├── PROPOSAL.md
    ├── TECHNICAL_PAPER.md
    └── DESIGN_PLAN.md
```

---

## 6. Offline, Background Execution & Hardware Constraints

| Capability | Phase 1: Web / PWA | Phase 2: iOS & Android (Capacitor) | Phase 3: Wearables |
| :--- | :--- | :--- | :--- |
| **Offline Charts & Tides** | Service Worker + IndexedDB (full SG chart & 7-day+ harmonic tides cached). | Native filesystem tile cache + SQLite/IndexedDB. | Cached tide summary & last-known waypoint synced from phone. |
| **Background Anchor Alarm** | Limited when screen locks (mitigated with Screen Wake Lock API + Audio keep-alive). | **Full Background GPS** (CoreLocation / Foreground Service) with critical bypass-mute alarms. | Continuous haptic vibration mirrored from phone alarm. |
| **Onboard Boat Instruments** | WebSocket to local Signal K / NMEA Wi-Fi bridge. | Local Wi-Fi TCP/UDP NMEA-0183 + BLE depth/wind sensors. | Displays bridged depth/wind telemetry relayed from phone. |

---

## 7. Phased Execution Roadmap

### Phase 1: \$0 Website & Offline PWA Prototype (Weeks 1–10)
- Set up monorepo (`packages/core`, `apps/edge-worker`, `apps/web-pwa`) deployed free on **Cloudflare Pages + Workers + R2**.
- Build MapLibre GL chart with **OpenSeaMap**, Day/Dusk/Night themes, and curated Singapore TSS/Fairway/Anchorage/Lighthouse GeoJSON.
- Implement client-side Harmonic Tide Engine + 72-hour time slider.
- Integrate live **NEA `data.gov.sg`** radar, wind, and lightning overlays + **AISStream.io** live vessel tracking with CPA/TCPA alerts.
- Add Route Planner, ERBL ruler, Anchor Drag Alarm, MOB mode, and PWA offline installability.

### Phase 2: Android & iOS Mobile Apps (Weeks 11–16)
- Wrap `apps/web-pwa` with **Capacitor** for iOS and Android.
- Implement native Background Geolocation (reliable locked-screen Anchor Watch & Track Logging), native critical audio alerts, and BLE bridge service.
- Publish Beta via Apple TestFlight and Google Play Internal Testing.

### Phase 3: Wearable Companion Ecosystem (Weeks 17–24)
- Implement the `<512B` BLE telemetry broadcaster in the mobile app.
- Build and release companion watch apps in order:
  1. **Apple Watch (`watchOS`)** — Helm Glance, Anchor Watch, Action Button MOB.
  2. **Samsung Galaxy Watch / Wear OS** — Helm Glance, Tide Tile, Anchor Watch.
  3. **Garmin Connect IQ** — Ultra-low-power data screen & MOB/Anchor companion for marine watches.
