# Changelog

All notable changes to **SG-Navionics** are documented in this file.  
This project adheres to [Semantic Versioning](https://semver.org/).

---

## [2.0.0] — 2026-12-13 (Strait Commander — Interactive Naval Game UI Overhaul)
### Added
- **Full-Screen Animated Front Menu ([FrontMenu.tsx](apps/web-pwa/src/components/FrontMenu.tsx)):**
  - Rotating naval radar-sweep backdrop over live Singapore waters, stylized *SG-NAVIONICS: Strait Commander* emblem, and live Captain Rank/XP/Stamps banner.
  - **Playable Ship Hangar:** Select between 4 Singapore vessel classes before launching (*Interceptor RIB*, *Sentosa Cruiser Yacht*, *Strait Express Ferry*, *Harbour Tug*) — dynamically setting your real vessel draft, max speed, and UKC margin.
  - **Playable Strait Missions:** Choose from 4 missions (*Southern Islands Dash*, *Raffles Beacon Run*, *East Johor Crossing*, *Eastern Sentinel Voyage*) that launch directly into active route guidance with XP bounties on completion.
  - Quick **Home** button in the top HUD to return to the Front Menu anytime.
- **Interactive On-Screen Helm Cockpit & Keyboard Controls:**
  - 1-tap Gamepad button on the right rail toggles the floating rudder & throttle bar (`◀ Port | Heading/Speed | Starboard ▶ | Throttle 100%/50%/STOP`), plus full `W/A/S/D` & Arrow-Key steering on desktop.
- **Active Sonar Ping Scanner (`📡`):**
  - Expanding visual sonar ring overlay + synthesized naval sonar ping sound ([soundFx.ts](apps/web-pwa/src/services/soundFx.ts)) that scans and displays bearing & distance to the nearest undiscovered Singapore Sea Stamp and nearest AIS ship.
- **Glowing Sea Stamp Discovery Beacons on Chart:**
  - Undiscovered Singapore Sea Stamps glow amber on the chart and turn emerald once collected.
- **Synthesized Naval Game Sound FX:** Tactile UI click, sonar ping sweep, and 4-note reward/mission fanfare via Web Audio API.

---

## [1.3.0] — 2026-12-13 (Captain's Log & Sea Explorer Edition)
### Added
- **Captain Rank & XP Progression System ([gamification.ts](packages/core/src/gamification.ts)):** Progress through 7 authentic Singapore maritime ranks from *Lv.1 Deckhand* to *Lv.7 Admiral of the Strait* with animated XP & Rank-Up toast celebrations and audio chimes.
- **Captain's Logbook ([CaptainsLogModal.tsx](apps/web-pwa/src/components/CaptainsLogModal.tsx)):** Tap your rank badge (`⚓ Lv.1`) in the top bar to view:
  - **7 Interactive Singapore Sea Quests:** *Island Hopper*, *Strait Spotter*, *Tide Master*, *Safe Anchor*, *Storm Watcher*, *Cartographer*, and *Underway Sea Trial*.
  - **10 Collectible Singapore Sea Stamps:** Maritime passport stamps for Raffles Lighthouse, Horsburgh Lighthouse, Sultan Shoal, Lazarus Lagoon, Kusu Island, Sisters' Marine Park, Pulau Hantu, ONE°15 Sentosa, Pulau Ubin, and Changi Sailing Club (auto-unlocked when sailing within `0.6 NM` or tapping to inspect).
  - **Vessel Dex (Ship Spotter):** Every unique AIS vessel tapped on the Singapore Strait chart is logged into your personal ship collection (`+25 XP`).
- **Interactive Helm Steering Pad (Demo Sim):** Steer your vessel directly on the live Singapore chart with tactile `◀ Port | Heading/Speed | Starboard ▶` helm controls while testing routes, dodging ships, and collecting Sea Stamps.

---

## [1.2.0] — 2026-12-13
### Added
- **GPX Route File Import:** Upload `.gpx` route/track files from Navionics, OpenCPN, or Garmin directly in `Tools` (`importRouteFromGpx`) to plot on the Singapore chart, start Turn-by-Turn Navigation, or save to your Cloudflare D1 account.
- **Directional Own-Ship Boat Icon & Bow Heading Vector:** Replaced the plain own-ship circle with a rotated directional marine chevron (`own-ship-icon`) and projected 0.8 NM bow heading line.
- **Singapore Marine Emergency & VHF Quick Reference:** Dedicated [EmergencyModal.tsx](apps/web-pwa/src/components/EmergencyModal.tsx) accessible from `Tools` and the active MOB banner with one-tap call to MPA MSCC (`+65 6325 2488`), Police Coast Guard (`999`), VHF Ch 16, STRAITREP VTIS channels (`Ch 73 / 14 / 10`), Port Control, and Singapore marinas (`Ch 77`).
- **Nautical / Metric Unit Toggle:** Switch live HUD speed units between `KN / NM` and `KM/H / KM` in `Tools`.
- **Automated Core Maritime Unit Tests:** Added [packages/core/src/core.test.ts](packages/core/src/core.test.ts) covering harmonic tides, Johor vs. Singapore Strait interpolation, CPA/TCPA collision risk, A* auto-routing + GPX round-trip, and `<512B` wearable BLE telemetry packet budget.

---

## [1.1.0] — 2026-12-12
### Added
- **Active Turn-by-Turn Helm Navigation Mode:** Tap **Start Nav** on any planned or custom route to activate live next-waypoint guidance (Bearing °T, Distance NM, ETA min), a dashed bearing leg line on the chart, and automatic waypoint advance within `0.15 NM`.
- **On-Land Demo Underway Simulator (`Demo Sim`):** Test live Turn-by-Turn Navigation, Course-Up chart rotation, Live Trip Track Recording, Anchor Drag Alarm, and CPA/TCPA collision alerts right from shore.
- **Quick Singapore Marine Search & Chart Symbology Legend:** Search Singapore lighthouses, marinas, islands (Lazarus, St. John's, Kusu, Pulau Hantu, Pulau Ubin), and saved waypoints inside the `Chart` sheet with 1-tap fly-to, plus a clean chart legend.
- **STRAITREP VTIS Sector Divider Lines:** Visual boundaries separating VTIS West (Ch 73), Central (Ch 14), and East (Ch 10) across Singapore Strait.
- **Phase 2 Mobile Packaging Prep:** Added [capacitor.config.ts](apps/web-pwa/capacitor.config.ts) (`sg.navionics.app`) ready for Android & iOS builds.

### Changed
- **Vite Code-Splitting Optimization:** Split `maplibre-gl`, `react`, and `lucide-react` into separate cached vendor chunks for faster mobile PWA startup.

---

## [1.0.0] — 2026-12-12
### Added
- **Mariner Account System & Cloud Sync (Cloudflare D1 — APAC/Singapore):**
  - Free-tier Cloudflare D1 SQLite database (`sg-navionics-db`) storing users, vessel profiles, saved routes, and personal waypoints.
  - Secure **PBKDF2-SHA256** password hashing (100,000 iterations + per-user random salt) and **HMAC-SHA256** signed JWT sessions (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`).
  - Automatic cloud sync (`PUT /api/user/profile`, `/api/user/routes`, `/api/user/waypoints`) with offline `localStorage` fallback.
  - Clean `Sign In / Account` modal ([AccountModal.tsx](apps/web-pwa/src/components/AccountModal.tsx)).
- **Directional Wind & Tidal Stream Arrows:**
  - Replaced static wind/current markers with rotated SDF directional arrows + knot speed labels (`wind-arrows`, `tidal-streams-arrows`).
- **Tap-to-Plot Custom Routes & Personal Saved Waypoints:**
  - Tap directly on the Singapore sea chart to build multi-leg custom routes or drop personal bookmarked spots (anchorages, fishing spots, hazards) synced to your account.
  - Saved Routes & Saved Waypoints managers with 1-tap load, fly-to, delete, and GPX export.
- **Course-Up / North-Up Helm Orientation Toggle:**
  - 1-tap compass button on the right rail rotating the chart smoothly to vessel heading/COG.
- **Live GPS Trip / Track Recorder:**
  - Record live GPS tracks with distance (NM) readout, bright emerald track overlay on the chart, and GPX export.
- **1-Tap Offline Singapore Chart Pre-Downloader:**
  - Pre-caches Zoom 10–12 Singapore Strait OpenSeaMap seamark tiles into browser Cache Storage before heading offshore ([offlineCache.ts](apps/web-pwa/src/services/offlineCache.ts)).
- **Audio & Vibration Marine Alarms:**
  - Web Audio API marine alarm + haptic vibration on MOB trigger and Anchor Drag breach (toggleable mute in `Tools`).

---

## [0.3.0] — 2026-12-12 (Cycle 2)
### Added
- **Directional AIS Ship Silhouettes & 5-Min COG Vectors:** Rotated SDF ship triangles color-coded by vessel class and CPA risk, plus zoom-adaptive vessel names (`minzoom: 12.2`).
- **Optional Live AISStream.io Integration:** Plug in a free AISStream.io API key in `Tools` to stream 100% live real-world vessels in Singapore Strait.
- **Tide-Adjusted Spot Water Depth Soundings:** Curated Singapore spot soundings (`SOUNDINGS_GEOJSON`) that dynamically update with the 72-hour tide slider and highlight shallow hazards in red.
- **Interactive Maritime Zone Popups:** Tap TSS lanes, fairways, MPA anchorages, Sisters' Islands Marine Park, or Pulau Sudong live-firing zone for details.
- **Live NEA 5-Minute Rainfall Intensity Cells:** Edge-cached NEA `data.gov.sg` rainfall stations rendered as color-coded precipitation cells on the chart.

---

## [0.2.0] — 2026-12-12 (Cycle 1)
### Changed
- **Pure Nautical Vector Basemap (Zero Mainland Clutter):** Replaced noisy OSM street tiles with a custom OpenFreeMap vector nautical style rendering flat landmass polygons (zero mainland roads, buildings, or inland labels) + crisp coastlines + OpenSeaMap seamarks.
- **Mobile-First Minimalist UI/UX Redesign:** Replaced the always-open sidebar and heavy bottom bar with a slim single-row top pill and a 4-tab mobile bottom dock (`Chart`, `Tides`, `Weather`, `Tools`) with dismissible bottom sheets.
- Wired the PWA directly to the live Cloudflare Worker edge weather API (`sg-navionics-edge.bmzulfami2014.workers.dev`).

---

## [0.1.0] — 2026-12-12 (Initial Prototype)
### Added
- Monorepo architecture (`packages/core`, `packages/sg-geodata`, `apps/web-pwa`, `apps/edge-worker`).
- Offline harmonic tide engine for 6 Singapore primary reference stations (Tanjong Pagar, Raffles Lighthouse, Sultan Shoal, Tuas, Changi, Sembawang).
- Draft-aware Constrained A* maritime auto-router + GPX export.
- CPA/TCPA collision risk engine, ERBL range & bearing ruler, Anchor Drag Watch, one-tap Man Overboard (MOB), MPA Port Marine Notices, and `<512B` Wearable BLE telemetry packet builder.
- Project documentation: [PROPOSAL.md](PROPOSAL.md), [TECHNICAL_PAPER.md](TECHNICAL_PAPER.md), and [DESIGN_PLAN.md](DESIGN_PLAN.md).
