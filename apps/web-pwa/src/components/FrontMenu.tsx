import React, { useState } from 'react';
import { Compass, Play, Ship, Trophy, User } from 'lucide-react';
import {
  getRankForXp,
  SINGAPORE_SEA_STAMPS,
  type GamificationState,
  type VesselProfile,
} from '@sg-navionics/core';
import type { AuthUser } from '../services/authClient';

export interface PlayableShip {
  id: string;
  icon: string;
  name: string;
  role: string;
  draftMeters: number;
  cruiseSpeedKnots: number;
  ukcMarginMeters: number;
}

export const PLAYABLE_SHIPS: PlayableShip[] = [
  { id: 'rib', icon: '🚤', name: 'Interceptor RIB', role: 'Agile Scout • Shallow Draft', draftMeters: 0.8, cruiseSpeedKnots: 26, ukcMarginMeters: 0.6 },
  { id: 'yacht', icon: '⛵', name: 'Sentosa Cruiser', role: 'Balanced Island Explorer', draftMeters: 2.0, cruiseSpeedKnots: 12, ukcMarginMeters: 1.0 },
  { id: 'ferry', icon: '⛴️', name: 'Strait Express', role: 'Fast Cross-Channel Transit', draftMeters: 2.4, cruiseSpeedKnots: 22, ukcMarginMeters: 1.0 },
  { id: 'tug', icon: '🚢', name: 'Harbour Tug', role: 'Heavy Duty • Deep Draft', draftMeters: 4.5, cruiseSpeedKnots: 14, ukcMarginMeters: 1.5 },
];

export interface StraitMission {
  id: string;
  title: string;
  subtitle: string;
  startNodeId: string;
  endNodeId: string;
  xpReward: number;
  difficulty: 'EASY' | 'MEDIUM' | 'PRO';
}

export const STRAIT_MISSIONS: StraitMission[] = [
  {
    id: 'm-lazarus',
    title: 'Southern Islands Dash',
    subtitle: 'ONE°15 Sentosa → Lazarus Lagoon',
    startNodeId: 'one15',
    endNodeId: 'lazarus',
    xpReward: 120,
    difficulty: 'EASY',
  },
  {
    id: 'm-raffles',
    title: 'Raffles Beacon Run',
    subtitle: 'ONE°15 Sentosa → Raffles Lighthouse (TSS Edge)',
    startNodeId: 'one15',
    endNodeId: 'raffles-lh',
    xpReward: 200,
    difficulty: 'MEDIUM',
  },
  {
    id: 'm-ubin',
    title: 'East Johor Crossing',
    subtitle: 'Changi Sailing Club → Pulau Ubin Channel',
    startNodeId: 'changi-sc',
    endNodeId: 'ubin-south',
    xpReward: 150,
    difficulty: 'EASY',
  },
  {
    id: 'm-horsburgh',
    title: 'Eastern Sentinel Voyage',
    subtitle: 'Changi Fairway → Horsburgh Lighthouse',
    startNodeId: 'changi-east',
    endNodeId: 'horsburgh-app',
    xpReward: 300,
    difficulty: 'PRO',
  },
];

interface FrontMenuProps {
  gamification: GamificationState;
  profile: VesselProfile;
  user: AuthUser | null;
  onSelectShip: (ship: PlayableShip) => void;
  onSetSail: () => void;
  onStartMission: (mission: StraitMission) => void;
  onOpenLogbook: () => void;
  onOpenAccount: () => void;
}

export const FrontMenu: React.FC<FrontMenuProps> = ({
  gamification,
  profile,
  user,
  onSelectShip,
  onSetSail,
  onStartMission,
  onOpenLogbook,
  onOpenAccount,
}) => {
  const [showMissions, setShowMissions] = useState(false);
  const { current, next, progressPct } = getRankForXp(gamification.xp);

  return (
    <div className="front-menu-overlay">
      {/* Animated Naval Radar Sweep Backdrop */}
      <div className="radar-backdrop">
        <div className="radar-ring r1" />
        <div className="radar-ring r2" />
        <div className="radar-ring r3" />
        <div className="radar-sweep" />
      </div>

      <div className="front-menu-card">
        {/* Top Emblem */}
        <div className="menu-emblem">
          <div className="menu-kicker">SINGAPORE STRAIT COMMANDER • v2.0</div>
          <h1 className="menu-title">
            SG<span>NAVIONICS</span>
          </h1>
          <p className="menu-subtitle">
            Live OpenSeaMap Nautical Chart • Real NEA Weather • Harmonic Tides • AIS Traffic
          </p>
        </div>

        {/* Captain Status Strip */}
        <div className="captain-banner" onClick={onOpenLogbook}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="rank-orb">{current.badge}</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>
                {user ? user.username : `Lv.${current.level} ${current.title}`}
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                {gamification.xp} XP • {gamification.unlockedStamps.length}/{SINGAPORE_SEA_STAMPS.length} Stamps •{' '}
                {gamification.totalNmSailed.toFixed(1)} NM
              </div>
            </div>
          </div>
          <div className="xp-bar-mini">
            <div className="xp-bar-fill" style={{ width: `${progressPct}%` }} />
          </div>
          {next && (
            <div style={{ fontSize: 10, color: '#7dd3fc', textAlign: 'right' }}>
              {next.minXp - gamification.xp} XP to {next.title}
            </div>
          )}
        </div>

        {!showMissions ? (
          <>
            {/* Ship Hangar Selector */}
            <div>
              <div className="menu-section-label">
                <Ship size={12} /> SELECT YOUR VESSEL
              </div>
              <div className="ship-grid">
                {PLAYABLE_SHIPS.map((ship) => {
                  const selected = profile.name === ship.name;
                  return (
                    <button
                      key={ship.id}
                      className={`ship-card ${selected ? 'selected' : ''}`}
                      onClick={() => onSelectShip(ship)}
                    >
                      <span className="ship-emoji">{ship.icon}</span>
                      <div className="ship-name">{ship.name}</div>
                      <div className="ship-stats">
                        {ship.cruiseSpeedKnots}kn • {ship.draftMeters}m draft
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Game Menu Buttons */}
            <div className="menu-actions">
              <button className="game-cta-btn primary" onClick={onSetSail}>
                <Play size={18} fill="currentColor" />
                <span>SET SAIL (FREE EXPLORE)</span>
              </button>

              <button className="game-cta-btn mission" onClick={() => setShowMissions(true)}>
                <Compass size={17} />
                <span>PLAY STRAIT MISSIONS</span>
              </button>

              <div className="menu-secondary-row">
                <button className="game-cta-btn secondary" onClick={onOpenLogbook}>
                  <Trophy size={15} color="#f59e0b" />
                  <span>Logbook</span>
                </button>
                <button className="game-cta-btn secondary" onClick={onOpenAccount}>
                  <User size={15} color="#38bdf8" />
                  <span>{user ? user.username.slice(0, 10) : 'Sign In'}</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="menu-section-label">CHOOSE A SINGAPORE MISSION</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
              {STRAIT_MISSIONS.map((m) => (
                <button key={m.id} className="mission-card" onClick={() => onStartMission(m)}>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>{m.title}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>{m.subtitle}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className={`diff-tag ${m.difficulty.toLowerCase()}`}>{m.difficulty}</div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#fbbf24', marginTop: 2 }}>
                      +{m.xpReward} XP
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <button className="game-cta-btn secondary" onClick={() => setShowMissions(false)}>
              ← Back to Hangar
            </button>
          </>
        )}

        <div className="menu-disclaimer">
          Situational awareness &amp; interactive Singapore sea simulator — Not a SOLAS ECDIS.
        </div>
      </div>
    </div>
  );
};
