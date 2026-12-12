import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Gift,
  Layers,
  LogOut,
  Menu,
  Moon,
  Network,
  Radio,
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
import { LinesStatusPage } from './pages/LinesStatusPage';
import { PlansQuotasPage } from './pages/PlansQuotasPage';
import { HostsPage } from './pages/HostsPage';
import { SubscriptionsPage } from './pages/SubscriptionsPage';
import { ConfigLayersPage } from './pages/ConfigLayersPage';
import { NodesPage } from './pages/NodesPage';
import { UsersAccessPage } from './pages/UsersAccessPage';
import { PortalPage } from './pages/PortalPage';

const NAV = [
  { key: 'overview', label: 'Node Map & HUD', short: 'Map', icon: Activity },
  { key: 'lines', label: 'Lines & Uptime', short: 'Lines', icon: Radio },
  { key: 'plans', label: 'Plans & Codes', short: 'Plans', icon: Gift },
  { key: 'subscriptions', label: 'Subscriptions', short: 'Subs', icon: Users },
  { key: 'hosts', label: 'Hosts & API', short: 'Hosts', icon: Server },
  { key: 'config', label: 'Config Layers', short: 'Rules', icon: Layers },
  { key: 'nodes', label: 'Nodes & Groups', short: 'Nodes', icon: Network },
  { key: 'access', label: 'Users & Access', short: 'Access', icon: Shield },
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
    es.addEventListener('topology_tick', bump);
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
        <div className="empty-box pixel" style={{ minWidth: 260 }}>
          LOADING SAVE FILE...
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
  const initial = (user.displayName || user.username || 'P').slice(0, 1);

  return (
    <div className="shell">
      <div
        className={`rail-backdrop ${railOpen ? 'open' : ''}`}
        onClick={() => setRailOpen(false)}
      />
      <aside className={`rail ${railOpen ? 'open' : ''}`}>
        <div className="brand">
          <BrandMark size={32} />
          <span className="brand-name">PROXY MGR</span>
          <span className="brand-ver">16B</span>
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
                <Icon size={15} strokeWidth={2.1} />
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
                  fontWeight: 700,
                  color: 'var(--ink)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user.displayName || user.username}
              </div>
              <div className="pixel" style={{ fontSize: 9.5, color: 'var(--ink-3)' }}>
                {user.role.toUpperCase()}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn sm"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Switch Day Handheld / Night Arcade theme"
            >
              {theme === 'light' ? <Moon size={12} /> : <Sun size={12} />}
              {theme === 'light' ? 'NIGHT' : 'DAY'}
            </button>
            <button
              className="btn sm"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={signOut}
            >
              <LogOut size={12} />
              EXIT
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            className="btn sm mobile-toggle"
            onClick={() => setRailOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            <Menu size={14} />
          </button>
          <span className="topbar-title">{currentNav.label}</span>
          <div className="topbar-meta">
            <span className="tag hide-mobile">CLASH · SING-BOX 1.14</span>
            <span className="sse-pill">
              <span className={`dot ${sseState === 'connected' ? 'good' : 'warn'}`} />
              <span>{sseState === 'connected' ? 'LIVE' : 'SYNC'}</span>
            </span>
          </div>
        </header>

        <main className="content-wrap">
          {tab === 'overview' && <OverviewPage liveTick={liveTick} onNavigate={navigate} />}
          {tab === 'lines' && <LinesStatusPage isAdmin={user.role === 'admin'} />}
          {tab === 'plans' && <PlansQuotasPage isAdmin={user.role === 'admin'} />}
          {tab === 'hosts' && <HostsPage isAdmin={user.role === 'admin'} />}
          {tab === 'subscriptions' && <SubscriptionsPage isAdmin={user.role === 'admin'} />}
          {tab === 'config' && <ConfigLayersPage />}
          {tab === 'nodes' && <NodesPage />}
          {tab === 'access' && <UsersAccessPage currentUser={user} />}
        </main>
      </div>

      {/* Mobile Bottom Pixel Dock */}
      <nav className="mobile-dock" aria-label="Mobile navigation">
        {NAV.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              className="dock-btn"
              aria-current={tab === item.key ? 'page' : undefined}
              onClick={() => navigate(item.key)}
            >
              <Icon size={16} strokeWidth={2.2} />
              <span>{item.short}</span>
            </button>
          );
        })}
        <button
          className="dock-btn"
          aria-current={railOpen ? 'page' : undefined}
          onClick={() => setRailOpen((v) => !v)}
        >
          <Menu size={16} strokeWidth={2.2} />
          <span>More</span>
        </button>
      </nav>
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
