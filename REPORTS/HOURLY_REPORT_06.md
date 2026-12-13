# SG-Navionics — Release Report #6 (`v2.0.0` Strait Commander Edition)

**Timestamp:** 2026-12-13 15:48 SGT  
**Release Version:** `v2.0.0`  
**Live App:** https://sg-navionics.pages.dev  
**GitHub Repository:** https://github.com/zulfami-Lancar/sg-navionics  

---

## Completed in `v2.0.0` (Game-Style Front Menu & Interactive Experience)
1. **Full-Screen Animated Front Menu ([FrontMenu.tsx](../apps/web-pwa/src/components/FrontMenu.tsx)):**
   - Rotating naval radar-sweep backdrop over live Singapore waters, Captain Rank/XP card, and 4 playable Singapore vessel classes (*Interceptor RIB*, *Sentosa Cruiser*, *Strait Express*, *Harbour Tug*).
   - **4 Playable Strait Missions** (*Southern Islands Dash*, *Raffles Beacon Run*, *East Johor Crossing*, *Eastern Sentinel Voyage*) with automatic route plotting, live helm launch, and XP bounties.
   - Quick **Home** button in the top HUD to return to the Front Menu anytime.
2. **Interactive Helm Cockpit + Keyboard Steering:**
   - 1-tap Gamepad button on the right rail opens the rudder & throttle bar (`◀ Port | Heading/Speed | Starboard ▶ | 100%/50%/STOP`), plus `W/A/S/D` and Arrow-Key steering on desktop.
3. **Active Sonar Ping Scanner (`📡`):**
   - Expanding visual sonar pulse + synthesized naval sonar ping sound ([soundFx.ts](../apps/web-pwa/src/services/soundFx.ts)) scanning bearing & distance to the nearest undiscovered Sea Stamp and nearest AIS ship.
4. **Glowing Sea Stamp Discovery Beacons:** Undiscovered Singapore Sea Stamps glow amber on the chart and turn emerald once stamped.
5. **Synthesized Naval Sound FX:** UI clicks, sonar pings, and 4-note reward fanfare via Web Audio API.
