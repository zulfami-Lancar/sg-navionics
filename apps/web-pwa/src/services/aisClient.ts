import { mapAisShipTypeToCategory, type AisVessel } from '@sg-navionics/core';

/**
 * Optional live AISStream.io WebSocket client filtered strictly to Singapore waters.
 * Users can supply their own free AISStream.io API key in Tools -> Live AIS Key.
 */
export function connectLiveAisStream(
  apiKey: string,
  onVesselUpdate: (vessel: AisVessel) => void,
  onStatus: (status: 'connecting' | 'live' | 'error') => void
): () => void {
  let ws: WebSocket | null = null;
  let closed = false;
  const vesselCache = new Map<string, AisVessel>();

  try {
    onStatus('connecting');
    ws = new WebSocket('wss://stream.aisstream.io/v0/stream');

    ws.onopen = () => {
      if (closed || !ws) return;
      ws.send(
        JSON.stringify({
          APIKey: apiKey,
          BoundingBoxes: [
            [
              [1.08, 103.5],
              [1.52, 104.52],
            ],
          ],
          FilterMessageTypes: ['PositionReport', 'ShipStaticData'],
        })
      );
      onStatus('live');
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string);
        const meta = msg?.MetaData;
        const mmsi = String(meta?.MMSI ?? '');
        if (!mmsi) return;

        const existing = vesselCache.get(mmsi);
        const now = Date.now();

        if (msg.MessageType === 'PositionReport') {
          const pos = msg.Message?.PositionReport;
          if (!pos) return;
          const lat = Number(pos.Latitude ?? meta?.latitude);
          const lng = Number(pos.Longitude ?? meta?.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

          const trail = [...(existing?.trail ?? []), [lng, lat] as [number, number]].slice(-18);
          const updated: AisVessel = {
            mmsi,
            name: (meta?.ShipName || existing?.name || `MMSI ${mmsi}`).trim(),
            category: existing?.category ?? 'cargo',
            lat,
            lng,
            sog: Number(pos.Sog ?? 0),
            cog: Number(pos.Cog ?? 0),
            heading: Number(pos.TrueHeading && pos.TrueHeading < 360 ? pos.TrueHeading : pos.Cog ?? 0),
            draft: existing?.draft ?? 6.0,
            length: existing?.length ?? 120,
            destination: existing?.destination,
            navStatus: pos.NavigationalStatus === 1 ? 'At anchor' : 'Under way',
            lastUpdate: now,
            trail,
          };
          vesselCache.set(mmsi, updated);
          onVesselUpdate(updated);
        } else if (msg.MessageType === 'ShipStaticData' && existing) {
          const stat = msg.Message?.ShipStaticData;
          const updated: AisVessel = {
            ...existing,
            name: (stat?.Name || existing.name).trim(),
            category: mapAisShipTypeToCategory(stat?.Type),
            draft: Number(stat?.MaximumStaticDraught ?? existing.draft),
            destination: stat?.Destination?.trim() || existing.destination,
          };
          vesselCache.set(mmsi, updated);
          onVesselUpdate(updated);
        }
      } catch {
        // Ignore malformed AIS frames
      }
    };

    ws.onerror = () => {
      if (!closed) onStatus('error');
    };
  } catch {
    onStatus('error');
  }

  return () => {
    closed = true;
    ws?.close();
  };
}
