import { useCallback, useEffect, useState } from 'react';
import { Activity, Network, Radio, RefreshCw, Server, Users } from 'lucide-react';
import { api } from '../api/client';
import { TrafficChart, type TrafficPoint } from '../components/TrafficChart';
import { formatBytes, formatRateBps, formatTimeShort, formatUptime } from '../utils/format';
import { useToast } from '../components/ToastContext';

interface OverviewData {
  ts: string;
  uptimeSec: number;
  counts: {
    hostsTotal: number;
    hostsOnline: number;
    nodesTotal: number;
    nodesEnabled: number;
    groupsTotal: number;
    templatesTotal: number;
    subsTotal: number;
    subsActive30d: number;
    subsSuspended: number;
  };
  fleet: {
    uploadRateBps: number;
    downloadRateBps: number;
    totalUploadBytes: number;
    totalDownloadBytes: number;
    activeConnections: number;
  };
  hosts: Array<{
    id: string;
    name: string;
    region: string;
    address: string;
    role: string;
    engine: string;
    enabled: boolean;
    hasController: boolean;
    lastStatus: {
      online?: boolean;
      checkedAt?: string;
      engineVersion?: string;
      activeConnections?: number;
      uploadRateBps?: number;
      downloadRateBps?: number;
      cpuPercent?: number;
      memUsedMb?: number;
      memTotalMb?: number;
      diskPercent?: number;
      load1?: number;
      error?: string;
    };
  }>;
  userQuotas: Array<{
    id: string;
    name: string;
    enabled: boolean;
    upload: number;
    download: number;
    used: number;
    limit: number;
    percent: number;
    overQuota: boolean;
    expired: boolean;
    rateLimitMbps: number;
    lastAccessedAt: string | null;
    accessCount: number;
    lastClientUa: string;
  }>;
  trafficSeries: TrafficPoint[];
  recentAccess: Array<{
    id: string;
    subName: string;
    format: string;
    clientIp: string;
    userAgent: string;
    statusCode: number;
    blockedReason: string;
    createdAt: string;
  }>;
}

export function OverviewPage({
  liveTick,
  onNavigate,
}: {
  liveTick: number;
  onNavigate: (tab: string) => void;
}) {
  const { push } = useToast();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.getOverview();
      setData(res);
    } catch (err) {
      push(`overview load failed: ${(err as Error).message}`, 'critical');
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    void load();
  }, [load, liveTick]);

  const handleProbeAll = async () => {
    setProbing(true);
    try {
      await api.probeAllHosts();
      await load();
      push('fleet probe completed', 'good');
    } catch (err) {
      push(`probe failed: ${(err as Error).message}`, 'critical');
    } finally {
      setProbing(false);
    }
  };

  if (loading && !data) {
    return <div className="empty-box">loading fleet telemetry...</div>;
  }
  if (!data) {
    return <div className="empty-box">failed to load overview</div>;
  }

  return (
    <div>
      <section className="sec">
        <div className="sec-head">
          <h2>Fleet Overview</h2>
          <span className="note">
            Uptime {formatUptime(data.uptimeSec)} · Updated {formatTimeShort(data.ts)}
          </span>
          <button className="btn sm" onClick={handleProbeAll} disabled={probing}>
            <Radio size={13} />
            {probing ? 'Probing...' : 'Probe Hosts'}
          </button>
          <button className="btn sm" onClick={() => void load()}>
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>

        <div className="grid-12">
          <div className="card col-3">
            <div className="kpi-top">
              <div className="lbl">Managed Hosts</div>
              <span className="kpi-icon">
                <Server size={15} />
              </span>
            </div>
            <div className="kpi-val">
              <span style={{ color: data.counts.hostsOnline > 0 ? 'var(--good)' : 'var(--ink)' }}>
                {data.counts.hostsOnline}
              </span>
              <span className="dim"> / {data.counts.hostsTotal}</span>
            </div>
            <div className="kpi-sub">{data.fleet.activeConnections} active connections</div>
          </div>

          <div className="card col-3">
            <div className="kpi-top">
              <div className="lbl">Proxy Nodes</div>
              <span className="kpi-icon">
                <Network size={15} />
              </span>
            </div>
            <div className="kpi-val">
              {data.counts.nodesEnabled}
              <span className="dim"> / {data.counts.nodesTotal}</span>
            </div>
            <div className="kpi-sub">
              {data.counts.groupsTotal} groups · {data.counts.templatesTotal} templates
            </div>
          </div>

          <div className="card col-3">
            <div className="kpi-top">
              <div className="lbl">Subscriptions</div>
              <span className="kpi-icon">
                <Users size={15} />
              </span>
            </div>
            <div className="kpi-val">
              {data.counts.subsTotal}
              <span className="dim" style={{ fontSize: 13.5, fontFamily: 'var(--sans)' }}>
                {' '}
                · {data.counts.subsActive30d} active
              </span>
            </div>
            <div className="kpi-sub">{data.counts.subsSuspended} suspended or over quota</div>
          </div>

          <div className="card col-3">
            <div className="kpi-top">
              <div className="lbl">Live Throughput</div>
              <span className="kpi-icon">
                <Activity size={15} />
              </span>
            </div>
            <div className="kpi-val" style={{ fontSize: 21 }}>
              ↓ {formatRateBps(data.fleet.downloadRateBps)}
            </div>
            <div className="kpi-sub">
              ↑ {formatRateBps(data.fleet.uploadRateBps)} · Total{' '}
              {formatBytes(data.fleet.totalUploadBytes + data.fleet.totalDownloadBytes)}
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head">
          <h2>Traffic & Host Health</h2>
          <span className="note">24-hour throughput sampled via direct sing-box / Clash API</span>
        </div>

        <div className="grid-12">
          <div className="card col-7">
            <div className="card-head">
              <h3>Fleet Throughput (24h)</h3>
              <span className="sub">Bytes/sec · P97 upper bound</span>
            </div>
            <TrafficChart points={data.trafficSeries} />
          </div>

          <div className="card col-5">
            <div className="card-head">
              <h3>Hosts Health</h3>
              <span className="sub">{data.hosts.length} registered</span>
              <div className="tools">
                <button className="btn sm" onClick={() => onNavigate('hosts')}>
                  Manage
                </button>
              </div>
            </div>
            {data.hosts.length === 0 ? (
              <div className="empty-box">
                No hosts registered yet
                <div style={{ marginTop: 10 }}>
                  <button className="btn primary sm" onClick={() => onNavigate('hosts')}>
                    Add / Setup Host
                  </button>
                </div>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Host</th>
                      <th>Engine</th>
                      <th className="num">Conns</th>
                      <th className="num">Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.hosts.map((h) => (
                      <tr key={h.id}>
                        <td
                          style={{
                            color: 'var(--ink)',
                            fontWeight: 500,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span
                            className={`dot ${h.lastStatus?.online ? 'good' : 'critical'}`}
                            style={{ marginRight: 7 }}
                          />
                          {h.name}
                        </td>
                        <td className="mono" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                          {(h.lastStatus?.engineVersion || h.engine).replace(
                            /^(sing-box|mihomo)\s+/,
                            '$1 ',
                          )}
                        </td>
                        <td className="num" style={{ whiteSpace: 'nowrap' }}>
                          {h.lastStatus?.activeConnections ?? '·'}
                        </td>
                        <td className="num" style={{ whiteSpace: 'nowrap' }}>
                          {formatRateBps(
                            (h.lastStatus?.uploadRateBps || 0) +
                              (h.lastStatus?.downloadRateBps || 0),
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head">
          <h2>User Quotas & Recent Activity</h2>
          <span className="note">Per-user traffic limits and live subscription fetches</span>
        </div>

        <div className="grid-12">
          <div className="card col-6">
            <div className="card-head">
              <h3>Quota Utilization</h3>
              <span className="sub">Top {Math.min(12, data.userQuotas.length)} users</span>
              <div className="tools">
                <button className="btn sm" onClick={() => onNavigate('subscriptions')}>
                  All Users
                </button>
              </div>
            </div>
            {data.userQuotas.length === 0 ? (
              <div className="empty-box">No subscriptions configured yet</div>
            ) : (
              <div>
                <div className="caphead">
                  <div>User</div>
                  <div>Status</div>
                  <div>Quota Usage</div>
                  <div className="num">Used / Cap</div>
                </div>
                {data.userQuotas.slice(0, 12).map((u) => {
                  const fillColor =
                    u.overQuota || u.percent >= 95
                      ? 'var(--critical)'
                      : u.percent >= 80
                        ? 'var(--warn)'
                        : 'var(--accent)';
                  const barPct = u.limit > 0 ? Math.min(100, u.percent) : 0;
                  return (
                    <div key={u.id} className="cap">
                      <div className="who" title={u.name}>
                        {u.name}
                      </div>
                      <div>
                        {!u.enabled ? (
                          <span className="tag critical">Disabled</span>
                        ) : u.expired ? (
                          <span className="tag critical">Expired</span>
                        ) : u.overQuota ? (
                          <span className="tag critical">Over</span>
                        ) : (
                          <span className="tag good">Active</span>
                        )}
                      </div>
                      <div className="track">
                        {u.limit > 0 ? (
                          <>
                            <div
                              className="fill"
                              style={{ width: `${barPct}%`, background: fillColor }}
                            />
                            {u.overQuota && <div className="over" />}
                          </>
                        ) : (
                          <div
                            style={{
                              fontSize: 10.5,
                              color: 'var(--ink-3)',
                              paddingLeft: 6,
                              lineHeight: '8px',
                            }}
                          >
                            Unlimited
                          </div>
                        )}
                      </div>
                      <div className="num">
                        <span style={{ color: 'var(--ink)', fontWeight: 500 }}>
                          {formatBytes(u.used)}
                        </span>{' '}
                        / {u.limit > 0 ? formatBytes(u.limit) : '∞'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card col-6">
            <div className="card-head">
              <h3>Recent Subscription Fetches</h3>
              <span className="sub">Latest {data.recentAccess.length} requests</span>
            </div>
            {data.recentAccess.length === 0 ? (
              <div className="empty-box">No subscription downloads recorded yet</div>
            ) : (
              <div style={{ maxHeight: 380, overflowY: 'auto' }}>
                {data.recentAccess.slice(0, 20).map((ev) => (
                  <div key={ev.id} className="chg">
                    <div className="when">{formatTimeShort(ev.createdAt)}</div>
                    <div className="rail-line">
                      <i className={ev.statusCode >= 400 ? 'err' : ''} />
                    </div>
                    <div className="body">
                      <div
                        style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}
                      >
                        <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{ev.subName}</span>
                        <span className="tag">{ev.format}</span>
                        <span className={`tag ${ev.statusCode >= 400 ? 'critical' : 'good'}`}>
                          {ev.statusCode}
                        </span>
                        {ev.blockedReason && (
                          <span className="tag critical">{ev.blockedReason}</span>
                        )}
                      </div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 11.5,
                          color: 'var(--ink-3)',
                          marginTop: 3,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {ev.clientIp || '·'} · {ev.userAgent || 'Unknown client'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
