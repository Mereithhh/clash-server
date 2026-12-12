import { useCallback, useEffect, useState } from 'react';
import qrcode from 'qrcode';
import { Copy, KeyRound, LogOut, QrCode, RefreshCw, X } from 'lucide-react';
import { api } from '../api/client';
import { BrandMark } from '../components/BrandMark';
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
        <BrandMark size={26} />
        <span className="topbar-title">Proxy Manager</span>
        <span className="tag accent">My Portal</span>
        <div className="topbar-meta">
          <span style={{ fontWeight: 500, color: 'var(--ink)' }}>
            {user.displayName || user.username}
          </span>
          <button className="btn sm" onClick={() => setPwOpen(true)}>
            <KeyRound size={13} />
            Password
          </button>
          <button className="btn sm" onClick={onSignOut}>
            <LogOut size={13} />
            Sign out
          </button>
        </div>
      </header>

      <main className="content-wrap" style={{ maxWidth: 920 }}>
        <section className="sec">
          <div className="sec-head">
            <h2>Hi, {user.displayName || user.username}</h2>
            <span className="note">
              {subs.length} {subs.length === 1 ? 'subscription' : 'subscriptions'} ready to use
            </span>
            <button className="btn sm" onClick={() => void load()}>
              <RefreshCw size={13} />
              Refresh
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
                      : 'var(--accent)';
                const barPct = s.limit > 0 ? Math.min(100, s.percent) : 0;
                return (
                  <div key={s.id} className="card col-12">
                    <div className="card-head">
                      <span
                        className={`dot ${
                          !s.enabled || s.expired || s.overQuota ? 'critical' : 'good'
                        }`}
                      />
                      <h3>{s.name}</h3>
                      {!s.enabled ? (
                        <span className="tag critical">Disabled</span>
                      ) : s.expired ? (
                        <span className="tag critical">Expired</span>
                      ) : s.overQuota ? (
                        <span className="tag critical">Over Quota</span>
                      ) : (
                        <span className="tag good">Active</span>
                      )}
                      {s.rateLimitMbps > 0 && (
                        <span className="tag">{s.rateLimitMbps} Mbps cap</span>
                      )}
                      <div className="tools">
                        <button
                          className="btn primary sm"
                          onClick={async () => {
                            await copyText(subLink(s.pathname, false));
                            push('Copied Clash subscription URL', 'good');
                          }}
                        >
                          <Copy size={12} />
                          Copy Clash
                        </button>
                        <button
                          className="btn sm"
                          onClick={async () => {
                            await copyText(subLink(s.pathname, true));
                            push('Copied sing-box subscription URL', 'good');
                          }}
                        >
                          <Copy size={12} />
                          Copy sing-box
                        </button>
                        <button className="btn sm" onClick={() => void openQr(s, false)}>
                          <QrCode size={12} />
                          QR Clash
                        </button>
                        <button className="btn sm" onClick={() => void openQr(s, true)}>
                          <QrCode size={12} />
                          QR sing-box
                        </button>
                      </div>
                    </div>

                    <div style={{ margin: '12px 0 14px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 13,
                          marginBottom: 8,
                        }}
                      >
                        <span style={{ color: 'var(--ink-2)' }}>
                          Used:{' '}
                          <strong className="mono" style={{ color: 'var(--ink)' }}>
                            {formatBytes(s.used)}
                          </strong>{' '}
                          <span className="mono dim" style={{ fontSize: 12 }}>
                            (↑ {formatBytes(s.upload)} · ↓ {formatBytes(s.download)})
                          </span>
                        </span>
                        <span className="mono" style={{ color: 'var(--ink-3)', fontSize: 12.5 }}>
                          Quota:{' '}
                          {s.limit > 0 ? `${formatBytes(s.limit)} (${s.percent}%)` : 'Unlimited'}
                        </span>
                      </div>
                      <div
                        style={{
                          position: 'relative',
                          height: 10,
                          background: 'var(--recessed)',
                          borderRadius: 999,
                          overflow: 'hidden',
                        }}
                      >
                        {s.limit > 0 && (
                          <div
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              bottom: 0,
                              width: `${barPct}%`,
                              background: fillColor,
                              borderRadius: 999,
                            }}
                          />
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: 18,
                        fontSize: 12.5,
                        color: 'var(--ink-3)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span>Resets on day {s.trafficResetDay}</span>
                      <span>
                        Expires:{' '}
                        <span className="mono">
                          {s.expireAt ? new Date(s.expireAt).toISOString().slice(0, 10) : 'Never'}
                        </span>
                      </span>
                      <span>
                        Last fetch:{' '}
                        <span className="mono">{formatTimeShort(s.lastAccessedAt)}</span>
                      </span>
                      <span>
                        Fetches: <span className="mono">{s.accessCount}</span>
                      </span>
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
          <div
            className="modal-panel"
            style={{ maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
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
