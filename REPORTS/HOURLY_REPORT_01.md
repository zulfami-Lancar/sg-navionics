# SG-Navionics — Hourly Progress Report #1

**Timestamp:** 2026-12-12 12:10 SGT  
**Cycle Focus:** Pure Nautical Chart (Zero Mainland Clutter) + Mobile-First Minimalist UI/UX Overhaul  
**Live Deployment:** https://sg-navionics.pages.dev  
**GitHub Repository:** https://github.com/zulfami-Lancar/sg-navionics  

---

## 1. Completed Improvements (Cycle 1)

### A. Pure Nautical Chart — Zero Mainland Detail
- **Replaced noisy OSM street tiles** with a custom **OpenFreeMap vector nautical style** (`tiles.openfreemap.org/planet`) that renders **ONLY**:
  - Flat, clean landmass polygons (authentic S-52/Navionics warm parchment in Day mode, deep slate in Dusk, scotopic black-red in Night) — **zero roads, buildings, MRT lines, parks, or inland labels on mainland Singapore**.
  - Crisp marine water polygons with sharp island coastlines (Sentosa, Pulau Ubin, Tekong, St. John's, Lazarus, Kusu, Sisters', Jurong Island, Semakau, Sudong).
  - International maritime boundary dashes (`maritime = 1`).
  - **OpenSeaMap Seamarks** (`tiles.openseamap.org/seamark`) layered directly over the clean sea for razor-sharp IALA Region A buoys, lighthouses, and beacons.
- Updated Service Worker ([sw.js](../apps/web-pwa/public/sw.js)) to cache both OpenFreeMap and OpenSeaMap tiles for offline sea resilience.

### B. Mobile-First, Uncluttered UI/UX Redesign
- **95% Full-Bleed Sea Chart by Default:** Removed the always-open left drawer, the stacked center alert wall, and the permanent 110px bottom tide bar.
- **Slim Single-Row Top Pill:** Displays only live status dot, `SOG (kn)`, `Tide-Adjusted Depth (m)`, compact alert badge (only when alerts exist), and Day/Dusk/Night toggle — fits cleanly on 360px mobile viewports.
- **Minimal Right Floating Buttons:** Only `MOB` (red), `GPS Center`, and desktop-only `+/-` zoom (mobile uses native pinch-to-zoom).
- **4-Tab Mobile Bottom Dock (`Chart` | `Tides` | `Weather` | `Tools`):** Opens sleek, dismissible bottom sheets (`max-height: 48dvh`, safe-area inset aware) on demand so the chart stays completely unobstructed while navigating.
- **Default Layer Hygiene:** Turned off noisy secondary overlays (tidal stream arrows, wind circles, radar polygons) by default — all remain 1-tap toggleable inside the `Chart` sheet.
- **Wired Live Cloudflare Worker:** Connected [dataClient.ts](../apps/web-pwa/src/services/dataClient.ts) directly to `https://sg-navionics-edge.bmzulfami2014.workers.dev/api/weather` for edge-cached NEA `data.gov.sg` weather.
- **Remembered Safety Disclaimer:** Saved acknowledgement in `localStorage` so returning users go straight to the chart.

---

## 2. Proposed Next Cycle (Cycle 2 — Awaiting Your Confirmation)

Before I continue to **Cycle 2**, please confirm which priorities you want next:
1. **Directional AIS Ship Icons & Heading Vectors:** Replace simple dots with rotated ship silhouettes/triangles oriented to each vessel's true heading/COG, plus subtle vessel name labels at closer zoom levels.
2. **Real NEA 5-Minute Doppler Rain Radar Overlay:** Fetch live georeferenced NEA weather radar imagery (70 km / 240 km) via the Cloudflare Worker and animate a real 60-minute rain loop over Singapore waters.
3. **Interactive Water Depth Soundings & Contour Labels:** Add realistic Singapore spot depth numbers (e.g., `14.5`, `22`, `3.2`) and clickable fairway/anchorage/TSS info popups.
4. **Live AISStream.io Integration:** Add an optional settings input (or Cloudflare Worker WebSocket bridge) so you can plug in a free AISStream.io key for 100% live real-world ships in Singapore Strait.

---

**Status:** ⏸ **PAUSED — Waiting for your confirmation to proceed with Cycle 2.**
