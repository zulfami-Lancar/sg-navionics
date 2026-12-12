import { haversineDistanceNm } from './ais.ts';
import type { LatLng, PlannedRoute, RouteWaypoint, VesselProfile } from './types.ts';

interface NavNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
  depthMeters: number;
  neighbors: string[];
}

/**
 * Curated navigable maritime graph of Singapore waters (marinas, fairways, Southern Islands,
 * Eastern/Western approaches, Johor Strait) avoiding land and Pulau Sudong live-firing areas.
 */
export const SINGAPORE_NAV_GRAPH: NavNode[] = [
  { id: 'one15', name: 'ONE°15 Marina Sentosa', lat: 1.2475, lng: 103.8415, depthMeters: 5.5, neighbors: ['sentosa-south', 'east-keppel'] },
  { id: 'keppel-bay', name: 'Marina at Keppel Bay', lat: 1.2640, lng: 103.8125, depthMeters: 5.0, neighbors: ['west-keppel', 'sentosa-west'] },
  { id: 'rsyc', name: 'RSYC (West Coast)', lat: 1.2980, lng: 103.7580, depthMeters: 4.2, neighbors: ['sinki-north', 'west-keppel'] },
  { id: 'raffles-marina', name: 'Raffles Marina (Tuas)', lat: 1.3440, lng: 103.6350, depthMeters: 4.5, neighbors: ['tuas-approach'] },
  { id: 'changi-sc', name: 'Changi Sailing Club', lat: 1.3915, lng: 103.9800, depthMeters: 4.0, neighbors: ['changi-east', 'ubin-south'] },
  { id: 'ubin-south', name: 'Pulau Ubin South Channel', lat: 1.4020, lng: 103.9650, depthMeters: 9.0, neighbors: ['changi-sc', 'sembawang-ch'] },
  { id: 'sembawang-ch', name: 'Sembawang Channel', lat: 1.4620, lng: 103.8450, depthMeters: 11.0, neighbors: ['ubin-south'] },
  { id: 'changi-east', name: 'Changi Eastern Fairway', lat: 1.3350, lng: 104.0450, depthMeters: 16.0, neighbors: ['changi-sc', 'eastern-anch', 'horsburgh-app'] },
  { id: 'horsburgh-app', name: 'Horsburgh Lighthouse Approach', lat: 1.3280, lng: 104.3950, depthMeters: 28.0, neighbors: ['changi-east', 'strait-east'] },
  { id: 'strait-east', name: 'Singapore Strait (East)', lat: 1.2480, lng: 104.0200, depthMeters: 32.0, neighbors: ['horsburgh-app', 'eastern-anch', 'strait-central'] },
  { id: 'eastern-anch', name: 'Eastern Fairway', lat: 1.2650, lng: 103.9150, depthMeters: 18.0, neighbors: ['changi-east', 'strait-east', 'east-keppel', 'lazarus'] },
  { id: 'east-keppel', name: 'East Keppel Fairway', lat: 1.2540, lng: 103.8620, depthMeters: 15.0, neighbors: ['one15', 'eastern-anch', 'sentosa-south', 'lazarus'] },
  { id: 'sentosa-south', name: 'Sentosa South Channel', lat: 1.2360, lng: 103.8350, depthMeters: 12.0, neighbors: ['one15', 'east-keppel', 'lazarus', 'sisters', 'sentosa-west'] },
  { id: 'lazarus', name: 'Lazarus / St. John Island', lat: 1.2245, lng: 103.8540, depthMeters: 10.5, neighbors: ['east-keppel', 'sentosa-south', 'eastern-anch', 'kusu', 'sisters'] },
  { id: 'kusu', name: 'Kusu Island', lat: 1.2230, lng: 103.8615, depthMeters: 9.5, neighbors: ['lazarus', 'strait-central'] },
  { id: 'sisters', name: "Sisters' Islands Fairway", lat: 1.2155, lng: 103.8300, depthMeters: 14.0, neighbors: ['sentosa-south', 'lazarus', 'jong-fairway', 'strait-central'] },
  { id: 'sentosa-west', name: 'Sentosa West / West Keppel', lat: 1.2520, lng: 103.8020, depthMeters: 13.0, neighbors: ['keppel-bay', 'west-keppel', 'sentosa-south', 'jong-fairway'] },
  { id: 'west-keppel', name: 'West Keppel Fairway', lat: 1.2660, lng: 103.7880, depthMeters: 14.0, neighbors: ['keppel-bay', 'rsyc', 'sentosa-west', 'sinki-north'] },
  { id: 'sinki-north', name: 'Sinki Fairway', lat: 1.2520, lng: 103.7320, depthMeters: 16.5, neighbors: ['rsyc', 'west-keppel', 'jong-fairway', 'sultan-shoal'] },
  { id: 'jong-fairway', name: 'Jong Fairway', lat: 1.2140, lng: 103.7780, depthMeters: 17.0, neighbors: ['sisters', 'sentosa-west', 'sinki-north', 'raffles-lh'] },
  { id: 'strait-central', name: 'Main Strait (Central)', lat: 1.1950, lng: 103.8450, depthMeters: 30.0, neighbors: ['strait-east', 'kusu', 'sisters', 'raffles-lh'] },
  { id: 'raffles-lh', name: 'Raffles Lighthouse (Pulau Satumu)', lat: 1.1630, lng: 103.7430, depthMeters: 22.0, neighbors: ['jong-fairway', 'strait-central', 'sultan-shoal'] },
  { id: 'sultan-shoal', name: 'Sultan Shoal Approach', lat: 1.2360, lng: 103.6520, depthMeters: 15.0, neighbors: ['sinki-north', 'raffles-lh', 'tuas-approach'] },
  { id: 'tuas-approach', name: 'Tuas Western Channel', lat: 1.2920, lng: 103.6380, depthMeters: 12.0, neighbors: ['sultan-shoal', 'raffles-marina'] },
];

function findNearestNavNode(pos: LatLng): NavNode {
  let best = SINGAPORE_NAV_GRAPH[0];
  let bestDist = Infinity;
  for (const node of SINGAPORE_NAV_GRAPH) {
    const d = haversineDistanceNm(pos, node);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

/**
 * Constrained A* maritime router that respects vessel draft + UKC margin + tide height.
 */
export function computeAutoRoute(
  start: LatLng,
  end: LatLng,
  profile: VesselProfile,
  tideHeightMeters: number
): PlannedRoute {
  const startNode = findNearestNavNode(start);
  const goalNode = findNearestNavNode(end);
  const minRequiredDepth = profile.draftMeters + profile.ukcMarginMeters;

  const nodeMap = new Map(SINGAPORE_NAV_GRAPH.map((n) => [n.id, n]));
  const openSet = new Set<string>([startNode.id]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startNode.id, 0]]);
  const fScore = new Map<string, number>([[startNode.id, haversineDistanceNm(startNode, goalNode)]]);

  while (openSet.size > 0) {
    let currentId = '';
    let bestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        currentId = id;
      }
    }

    if (currentId === goalNode.id) break;
    openSet.delete(currentId);
    const current = nodeMap.get(currentId)!;

    for (const neighborId of current.neighbors) {
      const neighbor = nodeMap.get(neighborId);
      if (!neighbor) continue;

      const effectiveDepth = neighbor.depthMeters + tideHeightMeters;
      // Hard depth penalty if unsafe for vessel draft
      const depthPenalty = effectiveDepth < minRequiredDepth ? 1000 : 0;
      const tentativeG =
        (gScore.get(currentId) ?? Infinity) + haversineDistanceNm(current, neighbor) + depthPenalty;

      if (tentativeG < (gScore.get(neighborId) ?? Infinity)) {
        cameFrom.set(neighborId, currentId);
        gScore.set(neighborId, tentativeG);
        fScore.set(neighborId, tentativeG + haversineDistanceNm(neighbor, goalNode));
        openSet.add(neighborId);
      }
    }
  }

  // Reconstruct path
  const pathNodes: NavNode[] = [];
  let curr: string | undefined = goalNode.id;
  while (curr) {
    const n = nodeMap.get(curr);
    if (n) pathNodes.unshift(n);
    curr = cameFrom.get(curr);
  }
  if (pathNodes.length === 0 || pathNodes[0].id !== startNode.id) {
    pathNodes.splice(0, pathNodes.length, startNode, goalNode);
  }

  const waypoints: RouteWaypoint[] = [
    { id: 'wp-start', name: 'Departure', lat: start.lat, lng: start.lng },
    ...pathNodes.map((n, idx) => ({ id: `wp-${idx + 1}`, name: n.name, lat: n.lat, lng: n.lng })),
    { id: 'wp-end', name: 'Destination', lat: end.lat, lng: end.lng },
  ];

  let totalDistanceNm = 0;
  for (let i = 1; i < waypoints.length; i++) {
    totalDistanceNm += haversineDistanceNm(waypoints[i - 1], waypoints[i]);
  }

  const minDepthMeters = Math.min(...pathNodes.map((n) => n.depthMeters + tideHeightMeters));
  const warnings: string[] = [];
  if (minDepthMeters < minRequiredDepth) {
    warnings.push(`Shallow water warning: minimum tide-adjusted depth (${minDepthMeters.toFixed(1)}m) is below required clearance (${minRequiredDepth.toFixed(1)}m).`);
  }
  if (pathNodes.some((n) => n.id.includes('strait'))) {
    warnings.push('Route transits near Singapore Strait TSS — comply with COLREGs Rule 10 & monitor STRAITREP VHF.');
  }

  return {
    id: `route-${Date.now()}`,
    name: `${startNode.name} → ${goalNode.name}`,
    waypoints,
    totalDistanceNm: Number(totalDistanceNm.toFixed(2)),
    estimatedMinutes: Math.round((totalDistanceNm / Math.max(1, profile.cruiseSpeedKnots)) * 60),
    minDepthMeters: Number(minDepthMeters.toFixed(1)),
    warnings,
  };
}

export function exportRouteToGpx(route: PlannedRoute): string {
  const trkpts = route.waypoints
    .map((w) => `    <rtept lat="${w.lat.toFixed(6)}" lon="${w.lng.toFixed(6)}"><name>${w.name}</name></rtept>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="SG-Navionics">
  <rte>
    <name>${route.name}</name>
${trkpts}
  </rte>
</gpx>`;
}

/**
 * Parses GPX (<rtept>, <trkpt>, or <wpt>) into a PlannedRoute for immediate chart display & navigation.
 */
export function importRouteFromGpx(gpxXml: string, cruiseSpeedKnots = 10): PlannedRoute | null {
  const nameMatch = gpxXml.match(/<name>([^<]+)<\/name>/i);
  const routeName = nameMatch ? nameMatch[1].trim() : 'Imported GPX Route';

  const ptRegex = /<(?:rtept|trkpt|wpt)\s+[^>]*lat=["']([^"']+)["'][^>]*lon=["']([^"']+)["'][^>]*>/gi;
  const waypoints: RouteWaypoint[] = [];
  let match: RegExpExecArray | null;
  let idx = 1;
  while ((match = ptRegex.exec(gpxXml)) !== null) {
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      waypoints.push({ id: `gpx-${idx}`, name: `WP ${idx}`, lat, lng });
      idx++;
    }
  }

  if (waypoints.length < 2) return null;

  let totalDistanceNm = 0;
  for (let i = 1; i < waypoints.length; i++) {
    totalDistanceNm += haversineDistanceNm(waypoints[i - 1], waypoints[i]);
  }

  return {
    id: `gpx-${Date.now()}`,
    name: routeName,
    waypoints,
    totalDistanceNm: Number(totalDistanceNm.toFixed(2)),
    estimatedMinutes: Math.round((totalDistanceNm / Math.max(1, cruiseSpeedKnots)) * 60),
    minDepthMeters: 10.0,
    warnings: ['Imported GPX route — verify depth clearances against Singapore chart soundings.'],
  };
}
