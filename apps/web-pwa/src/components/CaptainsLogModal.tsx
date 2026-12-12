import React, { useState } from 'react';
import { Award, CheckCircle2, Compass, Ship, Trophy, X } from 'lucide-react';
import {
  getRankForXp,
  SEA_QUESTS,
  SINGAPORE_SEA_STAMPS,
  type GamificationState,
} from '@sg-navionics/core';

interface CaptainsLogModalProps {
  state: GamificationState;
  onFlyToStamp: (lat: number, lng: number, stampId: string) => void;
  onClose: () => void;
}

export const CaptainsLogModal: React.FC<CaptainsLogModalProps> = ({
  state,
  onFlyToStamp,
  onClose,
}) => {
  const [tab, setTab] = useState<'quests' | 'stamps' | 'dex'>('quests');
  const { current, next, progressPct } = getRankForXp(state.xp);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" style={{ maxHeight: '82dvh', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={18} color="#f59e0b" />
            <h3 style={{ fontSize: 15 }}>Captain&apos;s Logbook</h3>
          </div>
          <button className="btn" style={{ padding: '4px 6px' }} onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {/* Captain Rank Card */}
        <div
          className="card-subtle"
          style={{
            background: 'linear-gradient(135deg, rgba(2,132,199,0.18), rgba(245,158,11,0.14))',
            borderColor: 'rgba(245,158,11,0.4)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 26 }}>{current.badge}</span>
              <div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>
                  Lv.{current.level} {current.title}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {state.xp} XP • {state.totalNmSailed.toFixed(2)} NM Sailed • {state.unlockedStamps.length}/
                  {SINGAPORE_SEA_STAMPS.length} Stamps
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              height: 8,
              borderRadius: 999,
              background: 'rgba(148,163,184,0.22)',
              overflow: 'hidden',
              marginTop: 4,
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #38bdf8, #f59e0b)',
                transition: 'width 0.35s ease',
              }}
            />
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'right' }}>
            {next ? `${next.minXp - state.xp} XP to Lv.${next.level} ${next.title}` : 'MAX RANK ACHIEVED'}
          </div>
        </div>

        {/* Sub-tabs */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
          <button className={`btn ${tab === 'quests' ? 'primary' : ''}`} onClick={() => setTab('quests')}>
            <Compass size={13} /> Quests ({state.completedQuests.length}/{SEA_QUESTS.length})
          </button>
          <button className={`btn ${tab === 'stamps' ? 'primary' : ''}`} onClick={() => setTab('stamps')}>
            <Award size={13} /> Stamps ({state.unlockedStamps.length}/{SINGAPORE_SEA_STAMPS.length})
          </button>
          <button className={`btn ${tab === 'dex' ? 'primary' : ''}`} onClick={() => setTab('dex')}>
            <Ship size={13} /> Ships ({state.spottedVessels.length})
          </button>
        </div>

        <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 7, paddingRight: 2 }}>
          {tab === 'quests' &&
            SEA_QUESTS.map((q) => {
              const done = state.completedQuests.includes(q.id);
              return (
                <div
                  key={q.id}
                  className="card-subtle"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: done ? 0.72 : 1,
                    borderColor: done ? 'var(--safe)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18 }}>{q.icon}</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 12 }}>{q.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{q.description}</div>
                    </div>
                  </div>
                  {done ? (
                    <CheckCircle2 size={18} color="var(--safe)" />
                  ) : (
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#f59e0b', whiteSpace: 'nowrap' }}>
                      +{q.xp} XP
                    </span>
                  )}
                </div>
              );
            })}

          {tab === 'stamps' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
              {SINGAPORE_SEA_STAMPS.map((st) => {
                const unlocked = state.unlockedStamps.includes(st.id);
                return (
                  <button
                    key={st.id}
                    className="card-subtle"
                    style={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: unlocked ? '#f59e0b' : undefined,
                      background: unlocked ? 'rgba(245,158,11,0.12)' : undefined,
                    }}
                    onClick={() => {
                      onFlyToStamp(st.lat, st.lng, st.id);
                      onClose();
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 20, filter: unlocked ? 'none' : 'grayscale(1) opacity(0.5)' }}>
                        {st.icon}
                      </span>
                      <span style={{ fontSize: 10, fontWeight: 800, color: unlocked ? '#f59e0b' : 'var(--text-muted)' }}>
                        {unlocked ? 'STAMPED' : `+${st.xp} XP`}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 12 }}>{st.name}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{st.subtitle}</div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'dex' && (
            <>
              {state.spottedVessels.length === 0 ? (
                <div className="card-subtle" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  Tap any moving ship on the Singapore Strait chart to log it in your Vessel Dex and earn +25 XP!
                </div>
              ) : (
                state.spottedVessels.map((v) => (
                  <div key={v.mmsi} className="toggle-item" style={{ cursor: 'default' }}>
                    <span>
                      <strong>{v.name}</strong> <small style={{ color: 'var(--text-muted)' }}>({v.mmsi})</small>
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--accent)' }}>
                      {v.category.toUpperCase()}
                    </span>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
