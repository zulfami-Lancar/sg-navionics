import React from 'react';
import { Anchor, Crosshair, LifeBuoy, Minus, Plus, Ruler } from 'lucide-react';

interface QuickRailProps {
  mobActive: boolean;
  onToggleMob: () => void;
  anchorActive: boolean;
  onToggleAnchor: () => void;
  erblMode: boolean;
  onToggleErbl: () => void;
  onCenterGps: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export const QuickRail: React.FC<QuickRailProps> = ({
  mobActive,
  onToggleMob,
  anchorActive,
  onToggleAnchor,
  erblMode,
  onToggleErbl,
  onCenterGps,
  onZoomIn,
  onZoomOut,
}) => {
  return (
    <aside className="quick-rail">
      <button
        className={`rail-btn mob ${mobActive ? 'active' : ''}`}
        onClick={onToggleMob}
        title="Man Overboard Emergency Marker"
      >
        <LifeBuoy size={18} />
        <span>MOB</span>
      </button>

      <button
        className={`rail-btn ${anchorActive ? 'active' : ''}`}
        onClick={onToggleAnchor}
        title="Anchor Drag Watch"
      >
        <Anchor size={18} />
        <span>ANCHOR</span>
      </button>

      <button
        className={`rail-btn ${erblMode ? 'active' : ''}`}
        onClick={onToggleErbl}
        title="Electronic Range & Bearing Line"
      >
        <Ruler size={18} />
        <span>ERBL</span>
      </button>

      <button className="rail-btn" onClick={onCenterGps} title="Center on Own Ship">
        <Crosshair size={18} />
        <span>GPS</span>
      </button>

      <button className="rail-btn" onClick={onZoomIn} title="Zoom In">
        <Plus size={18} />
      </button>

      <button className="rail-btn" onClick={onZoomOut} title="Zoom Out">
        <Minus size={18} />
      </button>
    </aside>
  );
};
