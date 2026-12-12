import React from 'react';
import { Ship, X } from 'lucide-react';
import type { AisVessel, CpaResult } from '@sg-navionics/core';

interface VesselCardProps {
  vessel: AisVessel;
  cpa?: CpaResult;
  onClose: () => void;
}

export const VesselCard: React.FC<VesselCardProps> = ({ vessel, cpa, onClose }) => {
  return (
    <div className="vessel-card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13 }}>
          <Ship size={15} color="var(--accent)" />
          <span>{vessel.name}</span>
        </div>
        <button className="btn" style={{ padding: '2px 5px' }} onClick={onClose}>
          <X size={13} />
        </button>
      </div>

      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
        MMSI: {vessel.mmsi} • {vessel.category.toUpperCase()} • {vessel.navStatus}
      </div>

      {cpa && (
        <div
          style={{
            marginTop: 8,
            padding: '6px 8px',
            borderRadius: 8,
            fontSize: 11,
            fontWeight: 700,
            background:
              cpa.risk === 'danger'
                ? 'rgba(239,68,68,0.25)'
                : cpa.risk === 'caution'
                  ? 'rgba(245,158,11,0.22)'
                  : 'rgba(16,185,129,0.16)',
            border:
              cpa.risk === 'danger'
                ? '1px solid #ef4444'
                : cpa.risk === 'caution'
                  ? '1px solid #f59e0b'
                  : '1px solid rgba(16,185,129,0.4)',
          }}
        >
          CPA: {cpa.cpaNm} NM • TCPA: {cpa.tcpaMin > 0 ? `${cpa.tcpaMin} min` : 'Diverging'} ({cpa.risk.toUpperCase()})
        </div>
      )}

      <div className="kv-grid">
        <div>
          <div className="metric-label">SOG / COG</div>
          <div>
            {vessel.sog.toFixed(1)} kn / {Math.round(vessel.cog)}°T
          </div>
        </div>
        <div>
          <div className="metric-label">Draft / Length</div>
          <div>
            {vessel.draft}m / {vessel.length}m
          </div>
        </div>
        <div>
          <div className="metric-label">Destination</div>
          <div>{vessel.destination || '—'}</div>
        </div>
        <div>
          <div className="metric-label">Position</div>
          <div>
            {vessel.lat.toFixed(4)}°N, {vessel.lng.toFixed(4)}°E
          </div>
        </div>
      </div>
    </div>
  );
};
