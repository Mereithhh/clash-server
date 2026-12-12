import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Layers,
  LogOut,
  Menu,
  Network,
  Server,
  Shield,
  Users,
} from 'lucide-react';
import { api } from './api/client';
import { ToastProvider } from './components/ToastContext';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { HostsPage } from './pages/HostsPage';
import { SubscriptionsPage } from './pages/SubscriptionsPage';
import { ConfigLayersPage } from './pages/ConfigLayersPage';
import { NodesPage } from './pages/NodesPage';
import { UsersAccessPage } from './pages/UsersAccessPage';
import { PortalPage } from './pages/PortalPage';

const NAV = [
  { key: 'overview', idx: '01', label: 'overview', icon: Activity },
  { key: 'hosts', idx: '02', label: 'hosts & api', icon: Server },
  { key: 'subscriptions', idx: '03', label: 'subscriptions', icon: Users },
  { key: 'config', idx: '04', label: 'config layers', icon: Layers },
  { key: 'nodes', idx: '05', label: 'nodes & groups', icon: Network },
  { key: 'access', idx: '06', label: 'users & access', icon: Shield },
] as const;

interface CurrentUser {
  userId: string;
  username: string;
  displayName: string;
  role: 'admin' | 'operator' | 'user' | 'readonly';
}

function Shell() {
  const [hasToken, setHasToken] = useState(() =>
    Boolean(localStorage.getItem('token')),
  );
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [authLoading, setAuthLoading] = useState(hasToken);
  const [tab, setTab] = useState<string>(
    () => localStorage.getItem('pm_tab') || 'overview',
  );
  const [railOpen, setRailOpen] = useState(false);
  const [sseState, setSseState] = useState<'connected' | 'reconnecting'>(
    'reconnecting',
  );
  const [liveTick, setLiveTick] = useState(0);

  const fetchMe = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setUser(null);
      setHasToken(false);
      setAuthLoading(false);
      return;
    }
    setAuthLoading(true);
    try {
      const me = await api.me();
      setUser(me);
    } catch {
      localStorage.removeItem('token');
      setUser(null);
      setHasToken(false);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMe();
  }, [fetchMe, hasToken]);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setHasToken(false);
    };
    window.addEventListener('pm-auth-expired', onExpired);
    return () => window.removeEventListener('pm-auth-expired', onExpired);
  }, []);

  useEffect(() => {
    if (!user || user.role === 'user') return;
    const token = localStorage.getItem('token');
    if (!token) return;
    const es = new EventSource(
      `/api/telemetry/stream?token=${encodeURIComponent(token)}`,
    );
    es.onopen = () => setSseState('connected');
    es.onerror = () => setSseState('reconnecting');
    const bump = () => setLiveTick((t) => t + 1);
    es.addEventListener('fleet_tick', bump);
    es.addEventListener('host_report', bump);
    es.addEventListener('sub_access', bump);
    return () => es.close();
  }, [user]);

  const signOut = () => {
    localStorage.removeItem('token');
    setUser(null);
    setHasToken(false);
  };

  if (!hasToken) {
    return (
      <LoginPage
        onSuccess={() => {
          setHasToken(true);
        }}
      />
    );
  }

  if (authLoading || !user) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div className="empty-box" style={{ minWidth: 260 }}>
          verifying session...
        </div>
      </div>
    );
  }

  // Dedicated isolated self-service portal for standard subscription users
  if (user.role === 'user') {
    return <PortalPage user={user} onSignOut={signOut} />;
  }

  const navigate = (next: string) => {
    setTab(next);
    localStorage.setItem('pm_tab', next);
    setRailOpen(false);
  };

  const currentNav = NAV.find((n) => n.key === tab) || NAV[0];

  return (
    <div className="shell">
      <aside className={`rail ${railOpen ? 'open' : ''}`}>
        <div className="brand">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect
              x="1.5"
              y="1.5"
              width="13"
              height="13"
              stroke="#6aa7f4"
              strokeWidth="1.4"
            />
            <path
              d="M4.5 8H11.5M8 4.5V11.5"
              stroke="#6aa7f4"
              strokeWidth="1.4"
            />
          </svg>
          <span className="brand-name">proxy-manager</span>
          <span className="brand-ver">v2</span>
        </div>

        <nav className="nav-list" aria-label="Primary">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                className="nav-item"
                aria-current={tab === item.key ? 'page' : undefined}
                onClick={() => navigate(item.key)}
              >
                <span className="nav-idx">{item.idx}</span>
                <Icon size={13} strokeWidth={1.6} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="rail-foot">
          <div
            className="mono"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              padding: '2px 4px',
            }}
          >
            <span style={{ color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user.username}
            </span>
            <span className="tag accent" style={{ marginLeft: 'auto' }}>
              {user.role}
            </span>
          </div>
          <div className="sse-pill">
            <span
              className={`dot ${sseState === 'connected' ? 'good' : 'warn'}`}
            />
            <span>telemetry: {sseState}</span>
          </div>
          <button
            className="btn sm"
            style={{ justifyContent: 'center' }}
            onClick={signOut}
          >
            <LogOut size={11} />
            sign out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            className="btn sm mobile-toggle"
            onClick={() => setRailOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            <Menu size={13} />
          </button>
          <span className="topbar-title">
            {currentNav.idx} / {currentNav.label}
          </span>
          <div className="topbar-meta">
            <span>clash / mihomo + sing-box 1.14</span>
          </div>
        </header>

        <main className="content-wrap">
          {tab === 'overview' && (
            <OverviewPage liveTick={liveTick} onNavigate={navigate} />
          )}
          {tab === 'hosts' && <HostsPage />}
          {tab === 'subscriptions' && <SubscriptionsPage />}
          {tab === 'config' && <ConfigLayersPage />}
          {tab === 'nodes' && <NodesPage />}
          {tab === 'access' && <UsersAccessPage currentUser={user} />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}
