# SG-Navionics — Release Report #3 (v1.0.0 → v1.1.0)

**Timestamp:** 2026-12-12 13:30 SGT  
**Release Version:** `v1.1.0`  
**Live App:** https://sg-navionics.pages.dev  
**Live Edge API + D1:** https://sg-navionics-edge.bmzulfami2014.workers.dev/api/health  
**GitHub Repository:** https://github.com/zulfami-Lancar/sg-navionics  

---

## Completed in `v1.1.0`
1. **Active Turn-by-Turn Helm Navigation:** Start/Stop Nav on any auto-route or custom tap-plotted route with live Next-Waypoint Bearing (°T), Distance (NM), ETA (min), dashed pink bearing leg line, and automatic waypoint advance (`< 0.15 NM`).
2. **On-Land Demo Underway Simulator (`Demo Sim`):** Test live Turn-by-Turn Navigation, Course-Up rotation, Live Trip Track Recording, Anchor Drag Alarm, and CPA/TCPA collision alerts right from shore.
3. **Quick Marine Search & Chart Legend:** Search Singapore lighthouses, marinas, popular boating islands (Lazarus/St. John's, Kusu, Pulau Hantu, Pulau Ubin), and saved waypoints inside the `Chart` sheet with 1-tap fly-to, plus a clean symbology legend.
4. **STRAITREP VTIS Sector Divider Lines:** Added VTIS West (Ch 73) / Central (Ch 14) / East (Ch 10) boundaries across Singapore Strait.
5. **Code-Splitting & Phase 2 Capacitor Prep:** Split `maplibre-gl`, `react`, and `lucide-react` into separate cached chunks in `vite.config.ts` and added `apps/web-pwa/capacitor.config.ts` (`sg.navionics.app`) ready for Android & iOS builds.
