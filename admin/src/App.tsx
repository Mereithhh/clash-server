import { useEffect, useState } from 'react';
import {
  Activity,
  Layers,
  LogOut,
  Menu,
  Network,
  Server,
  Users,
} from 'lucide-react';
import { ToastProvider } from './components/ToastContext';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { HostsPage } from './pages/HostsPage';
import { SubscriptionsPage } from './pages/SubscriptionsPage';
import { ConfigLayersPage } from './pages/ConfigLayersPage';
import { NodesPage } from './pages/NodesPage';

const NAV = [
  { key: 'overview', idx: '01', label: 'overview', icon: Activity },
  { key: 'hosts', idx: '02', label: 'hosts & api', icon: Server },
  { key: 'subscriptions', idx: '03', label: 'subscriptions', icon: Users },
  { key: 'config', idx: '04', label: 'config layers', icon: Layers },
  { key: 'nodes', idx: '05', label: 'nodes & groups', icon: Network },
] as const;

function Shell() {
  const [authed, setAuthed] = useState(() => Boolean(localStorage.getItem('token')));
  const [tab, setTab] = useState<string>(
    () => localStorage.getItem('pm_tab') || 'overview',
  );
  const [railOpen, setRailOpen] = useState(false);
  const [sseState, setSseState] = useState<'connected' | 'reconnecting'>('reconnecting');
  const [liveTick, setLiveTick] = useState(0);

  useEffect(() => {
    const onExpired = () => setAuthed(false);
    window.addEventListener('pm-auth-expired', onExpired);
    return () => window.removeEventListener('pm-auth-expired', onExpired);
  }, []);

  useEffect(() => {
    if (!authed) return;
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
  }, [authed]);

  if (!authed) {
    return <LoginPage onSuccess={() => setAuthed(true)} />;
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
          <div className="sse-pill">
            <span
              className={`dot ${sseState === 'connected' ? 'good' : 'warn'}`}
            />
            <span>telemetry: {sseState}</span>
          </div>
          <button
            className="btn sm"
            style={{ justifyContent: 'center' }}
            onClick={() => {
              localStorage.removeItem('token');
              setAuthed(false);
            }}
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
