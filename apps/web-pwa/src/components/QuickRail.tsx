import React from 'react';
import { Compass, Crosshair, LifeBuoy, Minus, Plus } from 'lucide-react';

interface QuickRailProps {
  mobActive: boolean;
  onToggleMob: () => void;
  courseUp: boolean;
  onToggleCourseUp: () => void;
  onCenterGps: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export const QuickRail: React.FC<QuickRailProps> = ({
  mobActive,
  onToggleMob,
  courseUp,
  onToggleCourseUp,
  onCenterGps,
  onZoomIn,
  onZoomOut,
}) => {
  return (
    <aside className="right-fab-stack">
      <button
        className={`fab-btn mob ${mobActive ? 'active' : ''}`}
        onClick={onToggleMob}
        title="Man Overboard (MOB)"
      >
        <LifeBuoy size={19} />
      </button>

      <button className="fab-btn" onClick={onCenterGps} title="Center on GPS">
        <Crosshair size={18} />
      </button>

      <button
        className={`fab-btn ${courseUp ? 'active' : ''}`}
        onClick={onToggleCourseUp}
        title={courseUp ? 'Course-Up Mode (Tap for North-Up)' : 'North-Up Mode (Tap for Course-Up)'}
      >
        <Compass size={18} />
      </button>

      <button className="fab-btn desktop-only" onClick={onZoomIn} title="Zoom In">
        <Plus size={18} />
      </button>

      <button className="fab-btn desktop-only" onClick={onZoomOut} title="Zoom Out">
        <Minus size={18} />
      </button>
    </aside>
  );
};
