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
    <section className="sheet-panel" style={{ maxHeight: '38dvh' }}>
      <div className="sheet-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Ship size={15} color="var(--accent)" />
          <span>{vessel.name}</span>
        </div>
        <button className="btn" style={{ padding: '4px 6px' }} onClick={onClose}>
          <X size={14} />
        </button>
      </div>

      <div className="sheet-body">
        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          MMSI {vessel.mmsi} • {vessel.category.toUpperCase()} • {vessel.navStatus}
        </div>

        {cpa && (
          <div
            className="card-subtle"
            style={{
              padding: '7px 10px',
              fontWeight: 700,
              borderColor:
                cpa.risk === 'danger' ? '#ef4444' : cpa.risk === 'caution' ? '#f59e0b' : 'var(--safe)',
              background:
                cpa.risk === 'danger'
                  ? 'rgba(239,68,68,0.16)'
                  : cpa.risk === 'caution'
                    ? 'rgba(245,158,11,0.14)'
                    : 'rgba(16,185,129,0.10)',
            }}
          >
            CPA: {cpa.cpaNm} NM • TCPA: {cpa.tcpaMin > 0 ? `${cpa.tcpaMin} min` : 'Diverging'} ({cpa.risk.toUpperCase()})
          </div>
        )}

        <div className="kv-grid">
          <div>
            <div className="section-label">SOG / COG</div>
            <div style={{ fontWeight: 700 }}>
              {vessel.sog.toFixed(1)} kn • {Math.round(vessel.cog)}°T
            </div>
          </div>
          <div>
            <div className="section-label">Draft / Length</div>
            <div style={{ fontWeight: 700 }}>
              {vessel.draft}m / {vessel.length}m
            </div>
          </div>
          <div>
            <div className="section-label">Destination</div>
            <div style={{ fontWeight: 600 }}>{vessel.destination || '—'}</div>
          </div>
          <div>
            <div className="section-label">Position</div>
            <div style={{ fontWeight: 600 }}>
              {vessel.lat.toFixed(4)}°N, {vessel.lng.toFixed(4)}°E
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
