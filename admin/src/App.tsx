import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Layers,
  LogOut,
  Menu,
  Moon,
  Network,
  Server,
  Shield,
  Sun,
  Users,
} from 'lucide-react';
import { api } from './api/client';
import { BrandMark } from './components/BrandMark';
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
  { key: 'overview', label: 'Overview', icon: Activity },
  { key: 'hosts', label: 'Hosts & API', icon: Server },
  { key: 'subscriptions', label: 'Subscriptions', icon: Users },
  { key: 'config', label: 'Config Layers', icon: Layers },
  { key: 'nodes', label: 'Nodes & Groups', icon: Network },
  { key: 'access', label: 'Users & Access', icon: Shield },
] as const;

interface CurrentUser {
  userId: string;
  username: string;
  displayName: string;
  role: 'admin' | 'operator' | 'user' | 'readonly';
}

function Shell() {
  const [hasToken, setHasToken] = useState(() => Boolean(localStorage.getItem('token')));
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [authLoading, setAuthLoading] = useState(hasToken);
  const [tab, setTab] = useState<string>(() => localStorage.getItem('pm_tab') || 'overview');
  const [railOpen, setRailOpen] = useState(false);
  const [sseState, setSseState] = useState<'connected' | 'reconnecting'>('reconnecting');
  const [liveTick, setLiveTick] = useState(0);
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem('pm_theme') === 'dark' ? 'dark' : 'light',
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('pm_theme', theme);
  }, [theme]);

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
    const es = new EventSource(`/api/telemetry/stream?token=${encodeURIComponent(token)}`);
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
      <div className="login-shell">
        <div className="empty-box" style={{ minWidth: 260 }}>
          Verifying session...
        </div>
      </div>
    );
  }

  if (user.role === 'user') {
    return <PortalPage user={user} onSignOut={signOut} />;
  }

  const navigate = (next: string) => {
    setTab(next);
    localStorage.setItem('pm_tab', next);
    setRailOpen(false);
  };

  const currentNav = NAV.find((n) => n.key === tab) || NAV[0];
  const initial = (user.displayName || user.username || 'U').slice(0, 1);

  return (
    <div className="shell">
      <aside className={`rail ${railOpen ? 'open' : ''}`}>
        <div className="brand">
          <BrandMark size={28} />
          <span className="brand-name">Proxy Manager</span>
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
                <Icon size={16} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="rail-foot">
          <div className="user-chip">
            <span className="user-avatar">{initial}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--ink)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user.displayName || user.username}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-3)', textTransform: 'capitalize' }}>
                {user.role}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn sm"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Toggle Light / Dark theme"
            >
              {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
            <button
              className="btn sm"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={signOut}
            >
              <LogOut size={13} />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            className="btn sm mobile-toggle"
            onClick={() => setRailOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            <Menu size={15} />
          </button>
          <span className="topbar-title">{currentNav.label}</span>
          <div className="topbar-meta">
            <span className="tag">Clash / mihomo · sing-box 1.14</span>
            <span className="sse-pill">
              <span className={`dot ${sseState === 'connected' ? 'good' : 'warn'}`} />
              <span>{sseState === 'connected' ? 'Live' : 'Reconnecting'}</span>
            </span>
          </div>
        </header>

        <main className="content-wrap">
          {tab === 'overview' && <OverviewPage liveTick={liveTick} onNavigate={navigate} />}
          {tab === 'hosts' && <HostsPage isAdmin={user.role === 'admin'} />}
          {tab === 'subscriptions' && <SubscriptionsPage isAdmin={user.role === 'admin'} />}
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
