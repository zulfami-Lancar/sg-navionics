import React from 'react';
import { AlertTriangle, Watch, X } from 'lucide-react';
import type { WearableTelemetryPacket } from '@sg-navionics/core';

interface DisclaimerModalProps {
  onAccept: () => void;
}

export const DisclaimerModal: React.FC<DisclaimerModalProps> = ({ onAccept }) => {
  return (
    <div className="modal-backdrop">
      <div className="modal-box">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#f59e0b' }}>
          <AlertTriangle size={22} />
          <h2 style={{ fontSize: 16 }}>SG-Navionics — Navigational Safety Notice</h2>
        </div>
        <p style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text-muted)' }}>
          SG-Navionics is a <strong>situational awareness and recreational navigation aid</strong> built with
          OpenSeaMap, harmonic tidal models, and public NEA Singapore weather feeds.
        </p>
        <p style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text-muted)' }}>
          It is <strong>NOT a SOLAS-compliant ECDIS</strong> and must not replace official Maritime and Port
          Authority of Singapore (MPA) ENCs, paper charts, proper visual/radar lookout, or COLREGs compliance.
        </p>
        <button className="btn active" style={{ padding: '10px 14px', fontSize: 13 }} onClick={onAccept}>
          I Understand — Enter Singapore Waters Chart
        </button>
      </div>
    </div>
  );
};

interface WearableModalProps {
  packet: WearableTelemetryPacket;
  onClose: () => void;
}

export const WearableModal: React.FC<WearableModalProps> = ({ packet, onClose }) => {
  const jsonStr = JSON.stringify(packet, null, 2);
  const byteSize = new TextEncoder().encode(JSON.stringify(packet)).length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Watch size={18} color="var(--accent)" />
            <h3 style={{ fontSize: 15 }}>Wearable Companion BLE Telemetry</h3>
          </div>
          <button className="btn" onClick={onClose}>
            <X size={14} />
          </button>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.45 }}>
          Future <strong>Apple Watch (watchOS)</strong>, <strong>Samsung / Wear OS</strong>, and{' '}
          <strong>Garmin Connect IQ</strong> companion apps receive this live compact payload (
          <strong>{byteSize} bytes</strong>, under 512B BLE budget) from the mobile hub:
        </p>
        <pre
          style={{
            background: 'rgba(0,0,0,0.45)',
            padding: 12,
            borderRadius: 8,
            fontSize: 11,
            overflowX: 'auto',
            color: '#7dd3fc',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {jsonStr}
        </pre>
      </div>
    </div>
  );
};
