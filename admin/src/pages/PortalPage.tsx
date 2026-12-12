import { useCallback, useEffect, useState } from 'react';
import qrcode from 'qrcode';
import { Copy, KeyRound, LogOut, QrCode, RefreshCw, X } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import { copyText, formatBytes, formatTimeShort } from '../utils/format';

interface MySubItem {
  id: string;
  name: string;
  pathname: string;
  enabled: boolean;
  upload: number;
  download: number;
  used: number;
  limit: number;
  percent: number;
  overQuota: boolean;
  expired: boolean;
  expireAt: string | null;
  trafficResetDay: number;
  rateLimitMbps: number;
  lastAccessedAt: string | null;
  accessCount: number;
}

export function PortalPage({
  user,
  onSignOut,
}: {
  user: { username: string; displayName: string; role: string };
  onSignOut: () => void;
}) {
  const { push } = useToast();
  const [subs, setSubs] = useState<MySubItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [qr, setQr] = useState<{ title: string; img: string; link: string } | null>(null);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSubs(await api.getMySubs());
    } catch (err) {
      push(`load failed: ${(err as Error).message}`, 'critical');
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    void load();
  }, [load]);

  const subLink = (pathname: string, singbox = false) =>
    `${window.location.origin}/api/sub/${pathname}${singbox ? '?format=singbox' : ''}`;

  const openQr = async (s: MySubItem, singbox = false) => {
    const link = subLink(s.pathname, singbox);
    const img = await qrcode.toDataURL(link, { width: 220, margin: 1 });
    setQr({
      title: `${s.name} · ${singbox ? 'sing-box JSON' : 'Clash YAML'}`,
      img,
      link,
    });
  };

  const handleChangePassword = async () => {
    if (!pwForm.current || pwForm.next.length < 6) {
      push('new password must be at least 6 characters', 'critical');
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      push('passwords do not match', 'critical');
      return;
    }
    try {
      const res = await api.changePassword(pwForm.current, pwForm.next);
      if (res.token) localStorage.setItem('token', res.token);
      setPwOpen(false);
      setPwForm({ current: '', next: '', confirm: '' });
      push('password updated', 'good');
    } catch (err: any) {
      push(err?.response?.data?.message || 'password update failed', 'critical');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
          <rect x="1.5" y="1.5" width="13" height="13" stroke="#6aa7f4" strokeWidth="1.4" />
          <path d="M4.5 8H11.5M8 4.5V11.5" stroke="#6aa7f4" strokeWidth="1.4" />
        </svg>
        <span className="topbar-title">proxy-manager // user portal</span>
        <div className="topbar-meta">
          <span className="tag accent">{user.username}</span>
          <span className="tag">{user.role}</span>
          <button className="btn sm" onClick={() => setPwOpen(true)}>
            <KeyRound size={11} />
            password
          </button>
          <button className="btn sm" onClick={onSignOut}>
            <LogOut size={11} />
            sign out
          </button>
        </div>
      </header>

      <main className="content-wrap" style={{ maxWidth: 980 }}>
        <section className="sec">
          <div className="sec-head">
            <span className="idx">01</span>
            <h2>my subscriptions & traffic quota</h2>
            <span className="note">{subs.length} assigned</span>
            <button className="btn sm" onClick={() => void load()}>
              <RefreshCw size={11} />
              refresh
            </button>
          </div>

          {loading ? (
            <div className="empty-box">loading subscriptions...</div>
          ) : subs.length === 0 ? (
            <div className="empty-box">
              no subscriptions bound to your account yet — ask your administrator to assign one
            </div>
          ) : (
            <div className="grid-12">
              {subs.map((s) => {
                const fillColor =
                  s.overQuota || s.percent >= 95
                    ? 'var(--critical)'
                    : s.percent >= 80
                      ? 'var(--warn)'
                      : 'var(--s1)';
                const barPct = s.limit > 0 ? Math.min(100, s.percent) : 0;
                return (
                  <div key={s.id} className="card col-12">
                    <div className="card-head">
                      <span
                        className={`dot ${
                          !s.enabled || s.expired || s.overQuota ? 'critical' : 'good'
                        }`}
                      />
                      <h3 className="mono">{s.name}</h3>
                      {!s.enabled ? (
                        <span className="tag critical">disabled</span>
                      ) : s.expired ? (
                        <span className="tag critical">expired</span>
                      ) : s.overQuota ? (
                        <span className="tag critical">over-quota</span>
                      ) : (
                        <span className="tag good">active</span>
                      )}
                      {s.rateLimitMbps > 0 && (
                        <span className="tag">{s.rateLimitMbps} Mbps cap</span>
                      )}
                      <div className="tools">
                        <button
                          className="btn primary sm"
                          onClick={async () => {
                            await copyText(subLink(s.pathname, false));
                            push('copied Clash subscription URL', 'good');
                          }}
                        >
                          <Copy size={11} />
                          copy clash
                        </button>
                        <button
                          className="btn sm"
                          onClick={async () => {
                            await copyText(subLink(s.pathname, true));
                            push('copied sing-box subscription URL', 'good');
                          }}
                        >
                          <Copy size={11} />
                          copy sing-box
                        </button>
                        <button
                          className="btn sm"
                          onClick={() => void openQr(s, false)}
                        >
                          <QrCode size={11} />
                          qr clash
                        </button>
                        <button
                          className="btn sm"
                          onClick={() => void openQr(s, true)}
                        >
                          <QrCode size={11} />
                          qr sb
                        </button>
                      </div>
                    </div>

                    <div style={{ margin: '10px 0' }}>
                      <div
                        className="mono"
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 11,
                          marginBottom: 5,
                        }}
                      >
                        <span style={{ color: 'var(--ink-2)' }}>
                          used: <strong style={{ color: 'var(--ink)' }}>{formatBytes(s.used)}</strong>{' '}
                          (↑ {formatBytes(s.upload)} · ↓ {formatBytes(s.download)})
                        </span>
                        <span style={{ color: 'var(--ink-3)' }}>
                          quota: {s.limit > 0 ? `${formatBytes(s.limit)} (${s.percent}%)` : 'unlimited'}
                        </span>
                      </div>
                      <div
                        style={{
                          position: 'relative',
                          height: 12,
                          background: 'var(--recessed)',
                          border: '1px solid var(--line)',
                          borderRadius: 1,
                          overflow: 'hidden',
                        }}
                      >
                        {s.limit > 0 && (
                          <>
                            <div
                              style={{
                                position: 'absolute',
                                left: 0,
                                top: 0,
                                bottom: 0,
                                width: `${barPct}%`,
                                background: fillColor,
                                opacity: 0.65,
                              }}
                            />
                            {s.overQuota && (
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  background:
                                    'repeating-linear-gradient(45deg, var(--critical) 0 4px, transparent 4px 8px)',
                                  opacity: 0.75,
                                }}
                              />
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div
                      className="mono"
                      style={{
                        display: 'flex',
                        gap: 16,
                        fontSize: 10.5,
                        color: 'var(--ink-3)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span>monthly reset: day {s.trafficResetDay}</span>
                      <span>
                        expires: {s.expireAt ? new Date(s.expireAt).toISOString().slice(0, 10) : 'never'}
                      </span>
                      <span>last fetch: {formatTimeShort(s.lastAccessedAt)}</span>
                      <span>fetches: {s.accessCount}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {qr && (
        <div className="modal-backdrop" onClick={() => setQr(null)}>
          <div
            className="modal-panel"
            style={{ maxWidth: 340, textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h3>{qr.title}</h3>
              <button className="btn sm" onClick={() => setQr(null)}>
                <X size={12} />
              </button>
            </div>
            <img
              src={qr.img}
              alt="QR"
              style={{
                width: 220,
                height: 220,
                border: '1px solid var(--hairline)',
                background: '#fff',
                padding: 8,
              }}
            />
            <div style={{ marginTop: 10 }}>
              <button
                className="btn primary sm"
                onClick={async () => {
                  await copyText(qr.link);
                  push('copied URL', 'good');
                }}
              >
                <Copy size={11} />
                copy url
              </button>
            </div>
          </div>
        </div>
      )}

      {pwOpen && (
        <div className="modal-backdrop" onClick={() => setPwOpen(false)}>
          <div className="modal-panel" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>change password</h3>
              <button className="btn sm" onClick={() => setPwOpen(false)}>
                <X size={12} />
              </button>
            </div>
            <div className="field">
              <label>current password</label>
              <input
                className="input"
                type="password"
                value={pwForm.current}
                onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
              />
            </div>
            <div className="field">
              <label>new password (min 6 chars)</label>
              <input
                className="input"
                type="password"
                value={pwForm.next}
                onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
              />
            </div>
            <div className="field">
              <label>confirm new password</label>
              <input
                className="input"
                type="password"
                value={pwForm.confirm}
                onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
              />
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setPwOpen(false)}>
                cancel
              </button>
              <button className="btn primary" onClick={() => void handleChangePassword()}>
                update password
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
