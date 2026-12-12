# SG-Navionics — Release Report #4 (`v1.2.0`)

**Timestamp:** 2026-12-13 01:12 SGT  
**Release Version:** `v1.2.0`  
**Live App:** https://sg-navionics.pages.dev  
**Live Edge API + D1:** https://sg-navionics-edge.bmzulfami2014.workers.dev/api/health  
**GitHub Repository:** https://github.com/zulfami-Lancar/sg-navionics  

---

## Completed in `v1.2.0`
1. **GPX Route File Import:** Upload `.gpx` route/track files from Navionics, OpenCPN, or Garmin directly in `Tools` (`importRouteFromGpx`) to plot on the Singapore chart, start Turn-by-Turn Navigation, or save to your Cloudflare D1 account.
2. **Directional Own-Ship Boat Icon & Bow Heading Vector:** Replaced the plain own-ship dot with a rotated directional marine chevron (`own-ship-icon`) and projected 0.8 NM bow heading line.
3. **Singapore Marine Emergency & VHF Quick Reference:** Dedicated modal accessible from `Tools` and directly from the active MOB banner with one-tap call to MPA MSCC (`+65 6325 2488`), Police Coast Guard (`999`), VHF Ch 16, STRAITREP VTIS (`Ch 73 / 14 / 10`), Port Operations, and Singapore marinas (`Ch 77`).
4. **Nautical / Metric Unit Switcher:** Toggle live HUD speed units between `KN / NM` and `KM/H / KM` in `Tools`.
5. **Automated Core Maritime Unit Tests (`npm test`):** 5/5 passing tests covering harmonic tides, Johor vs. Singapore Strait interpolation, CPA/TCPA collision detection, A* auto-routing + GPX round-trip, and `<512B` wearable BLE telemetry packet budget.
