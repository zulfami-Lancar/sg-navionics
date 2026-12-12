export interface CaptainRank {
  level: number;
  title: string;
  minXp: number;
  badge: string;
}

export interface SeaStamp {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  lat: number;
  lng: number;
  xp: number;
}

export interface SeaQuest {
  id: string;
  title: string;
  description: string;
  xp: number;
  icon: string;
}

export interface GamificationState {
  xp: number;
  unlockedStamps: string[];
  completedQuests: string[];
  spottedVessels: Array<{ mmsi: string; name: string; category: string }>;
  totalNmSailed: number;
}

export const CAPTAIN_RANKS: CaptainRank[] = [
  { level: 1, title: 'Deckhand', minXp: 0, badge: '⚓' },
  { level: 2, title: 'Bosun', minXp: 150, badge: '🪢' },
  { level: 3, title: 'Quartermaster', minXp: 400, badge: '🧭' },
  { level: 4, title: 'Skipper', minXp: 800, badge: '⛵' },
  { level: 5, title: 'Strait Pilot', minXp: 1500, badge: '🚢' },
  { level: 6, title: 'Harbour Master', minXp: 2500, badge: '🏛️' },
  { level: 7, title: 'Admiral of the Strait', minXp: 4000, badge: '👑' },
];

export const SINGAPORE_SEA_STAMPS: SeaStamp[] = [
  { id: 'raffles-lh', name: 'Raffles Lighthouse', subtitle: 'Pulau Satumu • Southernmost Beacon', icon: '🗼', lat: 1.1602, lng: 103.7405, xp: 60 },
  { id: 'horsburgh-lh', name: 'Horsburgh Lighthouse', subtitle: 'Pedra Branca • Eastern Sentinel', icon: '🗼', lat: 1.3303, lng: 104.4067, xp: 80 },
  { id: 'sultan-shoal', name: 'Sultan Shoal', subtitle: 'Western Strait Gateway', icon: '🚨', lat: 1.2397, lng: 103.6486, xp: 60 },
  { id: 'lazarus', name: 'Lazarus Lagoon', subtitle: "St. John's & Lazarus Sanctuary", icon: '🏝️', lat: 1.2242, lng: 103.8545, xp: 50 },
  { id: 'kusu', name: 'Kusu Island', subtitle: 'Tortoise Isle & Shrine', icon: '🐢', lat: 1.2226, lng: 103.8608, xp: 50 },
  { id: 'sisters', name: "Sisters' Marine Park", subtitle: 'Protected Coral Reefs', icon: '🪸', lat: 1.2140, lng: 103.8350, xp: 55 },
  { id: 'hantu', name: 'Pulau Hantu', subtitle: 'Ghost Island Reef Lagoon', icon: '🤿', lat: 1.2268, lng: 103.7475, xp: 55 },
  { id: 'one15', name: 'ONE°15 Sentosa', subtitle: 'Sentosa Cove Yacht Hub', icon: '⛵', lat: 1.2475, lng: 103.8415, xp: 40 },
  { id: 'ubin', name: 'Pulau Ubin', subtitle: 'East Johor Strait Wilds', icon: '🌴', lat: 1.4040, lng: 103.9695, xp: 65 },
  { id: 'changi-sc', name: 'Changi Sailing Club', subtitle: 'Eastern Winds & Fairway', icon: '🌬️', lat: 1.3915, lng: 103.9800, xp: 50 },
];

export const SEA_QUESTS: SeaQuest[] = [
  { id: 'q-island-hopper', title: 'Island Hopper', description: 'Plan & start navigation on a Singapore route', xp: 100, icon: '🧭' },
  { id: 'q-ship-spotter', title: 'Strait Spotter', description: 'Tap & inspect 3 different AIS ships', xp: 75, icon: '🚢' },
  { id: 'q-tide-master', title: 'Tide Master', description: 'Scrub the 72h Tide Curve to inspect future tides', xp: 50, icon: '🌊' },
  { id: 'q-safe-anchor', title: 'Safe Anchor', description: 'Deploy an Anchor Drag Watch circle', xp: 60, icon: '⚓' },
  { id: 'q-storm-watcher', title: 'Storm Watcher', description: 'Enable live NEA Wind Arrows & Rain Radar', xp: 50, icon: '⛈️' },
  { id: 'q-cartographer', title: 'Cartographer', description: 'Drop a personal Saved Waypoint on the chart', xp: 75, icon: '📍' },
  { id: 'q-sea-trial', title: 'Underway Sea Trial', description: 'Sail 0.5 NM underway (real GPS or Helm Sim)', xp: 120, icon: '⛵' },
];

export function getRankForXp(xp: number): { current: CaptainRank; next: CaptainRank | null; progressPct: number } {
  let current = CAPTAIN_RANKS[0];
  let next: CaptainRank | null = CAPTAIN_RANKS[1];

  for (let i = 0; i < CAPTAIN_RANKS.length; i++) {
    if (xp >= CAPTAIN_RANKS[i].minXp) {
      current = CAPTAIN_RANKS[i];
      next = CAPTAIN_RANKS[i + 1] ?? null;
    }
  }

  if (!next) return { current, next: null, progressPct: 100 };
  const span = next.minXp - current.minXp;
  const pct = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)));
  return { current, next, progressPct: pct };
}

export function createInitialGamificationState(): GamificationState {
  return {
    xp: 0,
    unlockedStamps: [],
    completedQuests: [],
    spottedVessels: [],
    totalNmSailed: 0,
  };
}
