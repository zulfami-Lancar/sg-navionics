# SG-Navionics

A zero-cost (\$0 upfront) **Progressive Web Application (PWA)** for nautical charting, AIS vessel traffic, tidal hydrodynamics, and NEA weather intelligence focused exclusively on **Singapore waters** (`1.10°N–1.50°N`, `103.55°E–104.50°E`).

Designed with a **Shared-Core Architecture** (`packages/core`) to scale cleanly from **Web/PWA (Now)** → **Android & iOS (Capacitor)** → **Apple Watch, Samsung/Wear OS & Garmin Connect IQ**.

## Features
- **OpenSeaMap & Singapore Nautical Chart:** IALA Region A seamarks/buoys, lighthouses (Horsburgh, Raffles, Sultan Shoal, Bedok), Singapore Strait TSS lanes, named port fairways (Sinki, Jong, East Keppel, Sisters), MPA anchorages, and Pulau Sudong prohibited live-firing zones.
- **Dynamic Depth & 72-Hour Harmonic Tides:** Offline harmonic tidal predictions for Singapore's primary tidal stations (Tanjong Pagar, Raffles Lighthouse, Sultan Shoal, Tuas, Changi, Sembawang), dynamic tide-adjusted Under-Keel Clearance (UKC), and tidal stream vectors.
- **Live AIS & Collision Avoidance:** Real-time vessel movement, trailing wakes, vessel inspection cards, and continuous CPA/TCPA collision risk alerts.
- **NEA Singapore Weather & Severe Storms:** Live `data.gov.sg` coastal wind stations, 2-hour/24-hour forecasts, Open-Meteo marine wave heights, radar cell overlays, lightning markers, and Sumatra squall advisories.
- **Full Mariner Toolkit:** Draft-aware A* auto-routing with GPX export, Day/Dusk/Night (red-shift) display modes, ERBL ruler, Anchor Drag Watch, one-tap Man Overboard (MOB), MPA Port Marine Notices, offline Service Worker caching, and a `<512B` Wearable BLE telemetry packet builder.

## Documentation
- [Project Proposal](./PROPOSAL.md)
- [Technical Whitepaper](./TECHNICAL_PAPER.md)
- [Cross-Platform Application Design Plan](./DESIGN_PLAN.md)

## Quick Start
```bash
npm install
npm run dev
```

## Deploy to Cloudflare (Free Tier)
```bash
npm run build
npx wrangler pages deploy apps/web-pwa/dist --project-name sg-navionics
```

> **Navigational Disclaimer:** SG-Navionics is a situational awareness and recreational navigation aid. It is **not** a SOLAS-compliant ECDIS and must not replace official MPA ENCs or paper charts.
