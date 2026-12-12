import React from 'react';
import { PhoneCall, Radio, X } from 'lucide-react';

interface EmergencyModalProps {
  onClose: () => void;
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444' }}>
            <Radio size={18} />
            <h3 style={{ fontSize: 15 }}>Singapore Marine Emergency & VHF</h3>
          </div>
          <button className="btn" style={{ padding: '4px 6px' }} onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="card-subtle" style={{ borderColor: '#ef4444', background: 'rgba(239,68,68,0.10)' }}>
          <strong>DISTRESS & SAFETY</strong>
          <div>• <strong>VHF Channel 16</strong> — International Distress, Safety & Calling</div>
          <div>
            • <strong>MPA Marine Safety Control Centre (MSCC):</strong>{' '}
            <a href="tel:+6563252488" style={{ color: 'var(--accent)' }}>+65 6325 2488</a>
          </div>
          <div>
            • <strong>Police Coast Guard (PCG):</strong>{' '}
            <a href="tel:999" style={{ color: 'var(--accent)' }}>999</a> /{' '}
            <a href="tel:+6563775539" style={{ color: 'var(--accent)' }}>+65 6377 5539</a>
          </div>
        </div>

        <div className="card-subtle">
          <strong>STRAITREP VTIS SECTORS</strong>
          <div>• VTIS West (West of 103°45&apos;E): <strong>VHF Ch 73</strong></div>
          <div>• VTIS Central (103°45&apos;E – 103°57&apos;E): <strong>VHF Ch 14</strong></div>
          <div>• VTIS East (East of 103°57&apos;E): <strong>VHF Ch 10</strong></div>
        </div>

        <div className="card-subtle">
          <strong>MPA PORT OPERATIONS & MARINAS</strong>
          <div>• East Control: <strong>Ch 12</strong> • West Control: <strong>Ch 68</strong></div>
          <div>• Keppel Control: <strong>Ch 18</strong> • Jurong / Johor: <strong>Ch 22</strong></div>
          <div>• ONE°15, Keppel Bay, RSYC, Raffles Marina, CSC: <strong>VHF Ch 77</strong></div>
        </div>

        <a
          href="tel:+6563252488"
          className="btn danger"
          style={{ textDecoration: 'none' }}
        >
          <PhoneCall size={14} /> Call MPA MSCC (+65 6325 2488)
        </a>
      </div>
    </div>
  );
};
