import type React from 'react';
import { useState } from 'react';
import { api } from '../api/client';

export function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(username.trim(), password);
      if (res.status === 'success' && res.data) {
        localStorage.setItem('token', res.data);
        onSuccess();
      } else {
        setError(res.data || 'invalid credentials');
      }
    } catch (err: unknown) {
      setError((err as Error).message || 'connection failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 360, padding: 22 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderBottom: '1px solid var(--line-2)',
            paddingBottom: 12,
            marginBottom: 16,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="1.5" y="1.5" width="13" height="13" stroke="#6aa7f4" strokeWidth="1.4" />
            <path d="M4.5 8H11.5M8 4.5V11.5" stroke="#6aa7f4" strokeWidth="1.4" />
          </svg>
          <span className="mono" style={{ fontWeight: 600, fontSize: 13 }}>
            proxy-manager
          </span>
          <span className="tag accent" style={{ marginLeft: 'auto' }}>
            v2.0
          </span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="pm-user">username</label>
            <input
              id="pm-user"
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="pm-pass">password</label>
            <input
              id="pm-pass"
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          {error && (
            <div
              className="mono"
              style={{
                color: 'var(--critical)',
                fontSize: 11,
                marginBottom: 10,
              }}
            >
              ERR: {error}
            </div>
          )}
          <button
            type="submit"
            className="btn primary"
            disabled={loading}
            style={{ width: '100%', justifyContent: 'center', padding: '7px 12px' }}
          >
            {loading ? 'authenticating...' : 'sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
