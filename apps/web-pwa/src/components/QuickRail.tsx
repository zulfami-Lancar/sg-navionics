import React from 'react';
import { Compass, Crosshair, Gamepad2, LifeBuoy, Minus, Plus, Radar } from 'lucide-react';

interface QuickRailProps {
  mobActive: boolean;
  onToggleMob: () => void;
  courseUp: boolean;
  onToggleCourseUp: () => void;
  helmActive: boolean;
  onToggleHelm: () => void;
  onSonarPing: () => void;
  onCenterGps: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export const QuickRail: React.FC<QuickRailProps> = ({
  mobActive,
  onToggleMob,
  courseUp,
  onToggleCourseUp,
  helmActive,
  onToggleHelm,
  onSonarPing,
  onCenterGps,
  onZoomIn,
  onZoomOut,
}) => {
  return (
    <aside className="right-fab-stack">
      <button
        className={`fab-btn ${helmActive ? 'active' : ''}`}
        onClick={onToggleHelm}
        title={helmActive ? 'Hide Interactive Helm Controls' : 'Open Interactive Helm & Steering'}
      >
        <Gamepad2 size={19} />
      </button>

      <button
        className="fab-btn"
        onClick={onSonarPing}
        title="Sonar Ping — Scan nearby ships & Singapore Sea Stamps"
      >
        <Radar size={18} color="var(--accent)" />
      </button>

      <button className="fab-btn" onClick={onCenterGps} title="Center on Vessel">
        <Crosshair size={18} />
      </button>

      <button
        className={`fab-btn ${courseUp ? 'active' : ''}`}
        onClick={onToggleCourseUp}
        title={courseUp ? 'Course-Up Mode (Tap for North-Up)' : 'North-Up Mode (Tap for Course-Up)'}
      >
        <Compass size={18} />
      </button>

      <button
        className={`fab-btn mob ${mobActive ? 'active' : ''}`}
        onClick={onToggleMob}
        title="Man Overboard (MOB)"
      >
        <LifeBuoy size={18} />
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
