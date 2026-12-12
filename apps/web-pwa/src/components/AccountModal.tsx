import React, { useState } from 'react';
import { Cloud, LogOut, User, X } from 'lucide-react';
import {
  clearStoredToken,
  loginAccount,
  registerAccount,
  type AuthUser,
  type CloudUserBundle,
} from '../services/authClient';

interface AccountModalProps {
  user: AuthUser | null;
  savedRouteCount: number;
  savedWaypointCount: number;
  onAuthSuccess: (bundle: CloudUserBundle) => void;
  onLogout: () => void;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  user,
  savedRouteCount,
  savedWaypointCount,
  onAuthSuccess,
  onLogout,
  onClose,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const bundle =
        mode === 'register'
          ? await registerAccount(email, username, password)
          : await loginAccount(email, password);
      onAuthSuccess(bundle);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={18} color="var(--accent)" />
            <h3 style={{ fontSize: 15 }}>{user ? 'Mariner Account' : mode === 'login' ? 'Sign In' : 'Create Account'}</h3>
          </div>
          <button className="btn" style={{ padding: '4px 6px' }} onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {user ? (
          <>
            <div className="card-subtle">
              <div style={{ fontWeight: 800, fontSize: 15 }}>{user.username}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user.email}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 12, color: 'var(--safe)' }}>
                <Cloud size={14} /> Cloud Sync Active (Cloudflare D1 Singapore)
              </div>
              <div className="kv-grid" style={{ marginTop: 6 }}>
                <div>
                  <span className="section-label">Saved Routes</span>
                  <div style={{ fontWeight: 700 }}>{savedRouteCount}</div>
                </div>
                <div>
                  <span className="section-label">Saved Waypoints</span>
                  <div style={{ fontWeight: 700 }}>{savedWaypointCount}</div>
                </div>
              </div>
            </div>

            <button
              className="btn danger"
              onClick={() => {
                clearStoredToken();
                onLogout();
                onClose();
              }}
            >
              <LogOut size={14} /> Sign Out
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>
              Sync your vessel draft profile, custom Singapore routes, and favorite waypoints across web, mobile, and future wearables.
            </p>

            {mode === 'register' && (
              <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Captain / Username
                <input
                  className="input-field"
                  required
                  minLength={2}
                  placeholder="e.g. Capt. Zulfami"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </label>
            )}

            <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Email
              <input
                type="email"
                className="input-field"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Password
              <input
                type="password"
                className="input-field"
                required
                minLength={6}
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            {error && (
              <div style={{ fontSize: 12, color: '#ef4444', fontWeight: 600 }}>{error}</div>
            )}

            <button type="submit" className="btn primary" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Free Account'}
            </button>

            <button
              type="button"
              className="btn"
              onClick={() => {
                setMode((m) => (m === 'login' ? 'register' : 'login'));
                setError('');
              }}
            >
              {mode === 'login' ? 'Need an account? Sign Up' : 'Already have an account? Sign In'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
