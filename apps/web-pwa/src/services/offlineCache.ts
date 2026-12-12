/**
 * Offline Singapore Chart Tile Pre-Downloader
 * Pre-fetches Zoom 10-12 OpenSeaMap seamark tiles covering Singapore waters into Cache Storage
 * so buoys, lights, and seamarks remain visible when offshore cellular signal drops.
 */

function lngLatToTile(lng: number, lat: number, zoom: number): [number, number] {
  const n = 2 ** zoom;
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return [x, y];
}

export async function precacheSingaporeCharts(
  onProgress: (done: number, total: number) => void
): Promise<{ cached: number; total: number }> {
  const urls: string[] = [];
  // Singapore Strait bounding box: 1.12°N-1.48°N, 103.58°E-104.45°E
  for (const z of [10, 11, 12]) {
    const [xMin, yMax] = lngLatToTile(103.58, 1.12, z);
    const [xMax, yMin] = lngLatToTile(104.45, 1.48, z);
    for (let x = xMin; x <= xMax; x++) {
      for (let y = yMin; y <= yMax; y++) {
        urls.push(`https://tiles.openseamap.org/seamark/${z}/${x}/${y}.png`);
      }
    }
  }

  const cache = await caches.open('sg-navionics-tiles-v1');
  let done = 0;
  let cached = 0;
  onProgress(0, urls.length);

  // Batch in groups of 6 to stay polite to tile servers
  for (let i = 0; i < urls.length; i += 6) {
    const batch = urls.slice(i, i + 6);
    await Promise.all(
      batch.map(async (u) => {
        try {
          const existing = await cache.match(u);
          if (!existing) {
            const resp = await fetch(u, { mode: 'cors' });
            if (resp.ok) {
              await cache.put(u, resp);
              cached++;
            }
          } else {
            cached++;
          }
        } catch {
          // Skip individual tile errors
        } finally {
          done++;
          onProgress(done, urls.length);
        }
      })
    );
  }

  return { cached, total: urls.length };
}

/** Plays a crisp marine audio tone via Web Audio API (no external mp3 required) */
export function playMarineAlarm(kind: 'caution' | 'danger') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'danger' ? 'sawtooth' : 'sine';
    osc.frequency.value = kind === 'danger' ? 880 : 620;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (kind === 'danger' ? 0.35 : 0.18));
    if (navigator.vibrate) {
      navigator.vibrate(kind === 'danger' ? [200, 100, 200] : [120]);
    }
  } catch {
    // Ignore autoplay restriction before user interaction
  }
}
