import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Radio } from 'lucide-react';
import { api } from '../api/client';
import { TrafficChart, TrafficPoint } from '../components/TrafficChart';
import {
  formatBytes,
  formatRateBps,
  formatTimeShort,
  formatUptime,
} from '../utils/format';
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
      {/* 01 · KPI Strip */}
      <section className="sec">
        <div className="sec-head">
          <span className="idx">01</span>
          <h2>fleet overview</h2>
          <span className="note">
            uptime {formatUptime(data.uptimeSec)} · updated {formatTimeShort(data.ts)}
          </span>
          <button
            className="btn sm"
            onClick={handleProbeAll}
            disabled={probing}
          >
            <Radio size={11} />
            {probing ? 'probing...' : 'probe hosts'}
          </button>
          <button className="btn sm" onClick={() => void load()}>
            <RefreshCw size={11} />
            refresh
          </button>
        </div>

        <div className="grid-12">
          <div className="card col-3">
            <div className="lbl">managed hosts</div>
            <div className="kpi-val">
              <span style={{ color: data.counts.hostsOnline > 0 ? 'var(--good)' : 'var(--ink)' }}>
                {data.counts.hostsOnline}
              </span>
              <span className="dim"> / {data.counts.hostsTotal}</span>
            </div>
            <div className="kpi-sub">
              active conns: {data.fleet.activeConnections}
            </div>
          </div>

          <div className="card col-3">
            <div className="lbl">proxy nodes</div>
            <div className="kpi-val">
              {data.counts.nodesEnabled}
              <span className="dim"> / {data.counts.nodesTotal}</span>
            </div>
            <div className="kpi-sub">
              {data.counts.groupsTotal} groups · {data.counts.templatesTotal} templates
            </div>
          </div>

          <div className="card col-3">
            <div className="lbl">subscriptions</div>
            <div className="kpi-val">
              {data.counts.subsTotal}
              <span className="dim" style={{ fontSize: 13 }}>
                {' '}
                ({data.counts.subsActive30d} active 30d)
              </span>
            </div>
            <div className="kpi-sub">
              suspended: {data.counts.subsSuspended}
            </div>
          </div>

          <div className="card col-3">
            <div className="lbl">fleet throughput</div>
            <div className="kpi-val" style={{ fontSize: 16 }}>
              ↓ {formatRateBps(data.fleet.downloadRateBps)}
            </div>
            <div className="kpi-sub">
              ↑ {formatRateBps(data.fleet.uploadRateBps)} · total{' '}
              {formatBytes(
                data.fleet.totalUploadBytes + data.fleet.totalDownloadBytes,
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 02 · Live Throughput & Host Matrix */}
      <section className="sec">
        <div className="sec-head">
          <span className="idx">02</span>
          <h2>traffic & host status</h2>
          <span className="note">24h sampled fleet throughput · direct sing-box / clash api</span>
        </div>

        <div className="grid-12">
          <div className="card col-8">
            <div className="card-head">
              <h3>fleet throughput (24h)</h3>
              <span className="sub">bytes/sec · P97 upper bound</span>
            </div>
            <TrafficChart points={data.trafficSeries} />
          </div>

          <div className="card col-4">
            <div className="card-head">
              <h3>hosts health</h3>
              <span className="sub">{data.hosts.length} registered</span>
              <div className="tools">
                <button className="btn sm" onClick={() => onNavigate('hosts')}>
                  manage
                </button>
              </div>
            </div>
            {data.hosts.length === 0 ? (
              <div className="empty-box">
                no hosts registered yet
                <div style={{ marginTop: 8 }}>
                  <button
                    className="btn primary sm"
                    onClick={() => onNavigate('hosts')}
                  >
                    + add / setup host
                  </button>
                </div>
              </div>
            ) : (
              <div className="tbl-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>host</th>
                      <th>engine</th>
                      <th className="num">conns</th>
                      <th className="num">rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.hosts.map((h) => (
                      <tr key={h.id}>
                        <td className="mono" style={{ color: 'var(--ink)' }}>
                          <span
                            className={`dot ${h.lastStatus?.online ? 'good' : 'critical'}`}
                            style={{ marginRight: 6 }}
                          />
                          {h.name}
                        </td>
                        <td className="mono" style={{ fontSize: 10.5 }}>
                          {h.lastStatus?.engineVersion || h.engine}
                        </td>
                        <td className="num">
                          {h.lastStatus?.activeConnections ?? '·'}
                        </td>
                        <td className="num">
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

      {/* 03 · User Traffic Quota Waterlines & Subscription Access Timeline */}
      <section className="sec">
        <div className="sec-head">
          <span className="idx">03</span>
          <h2>user traffic quotas & subscription access</h2>
          <span className="note">per-user quota waterline · real client fetches</span>
        </div>

        <div className="grid-12">
          <div className="card col-6">
            <div className="card-head">
              <h3>traffic quota waterline</h3>
              <span className="sub">top {Math.min(12, data.userQuotas.length)} users</span>
              <div className="tools">
                <button
                  className="btn sm"
                  onClick={() => onNavigate('subscriptions')}
                >
                  all users
                </button>
              </div>
            </div>
            {data.userQuotas.length === 0 ? (
              <div className="empty-box">no subscriptions configured</div>
            ) : (
              <div>
                <div className="caphead">
                  <div>user</div>
                  <div>status</div>
                  <div>quota utilization</div>
                  <div className="num">used / cap</div>
                </div>
                {data.userQuotas.slice(0, 12).map((u) => {
                  const fillColor =
                    u.overQuota || u.percent >= 95
                      ? 'var(--critical)'
                      : u.percent >= 80
                        ? 'var(--warn)'
                        : 'var(--s1)';
                  const barPct = u.limit > 0 ? Math.min(100, u.percent) : 0;
                  return (
                    <div key={u.id} className="cap">
                      <div className="who" title={u.name}>
                        {u.name}
                      </div>
                      <div>
                        {!u.enabled ? (
                          <span className="tag critical">disabled</span>
                        ) : u.expired ? (
                          <span className="tag critical">expired</span>
                        ) : u.overQuota ? (
                          <span className="tag critical">over</span>
                        ) : (
                          <span className="tag good">active</span>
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
                              fontSize: 9.5,
                              color: 'var(--ink-3)',
                              paddingLeft: 5,
                              lineHeight: '10px',
                            }}
                          >
                            unlimited
                          </div>
                        )}
                      </div>
                      <div className="num">
                        <span style={{ color: 'var(--ink)' }}>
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
              <h3>subscription access timeline</h3>
              <span className="sub">latest {data.recentAccess.length} fetches</span>
            </div>
            {data.recentAccess.length === 0 ? (
              <div className="empty-box">
                no subscription downloads recorded yet since v2 boot
              </div>
            ) : (
              <div style={{ maxHeight: 360, overflowY: 'auto' }}>
                {data.recentAccess.slice(0, 20).map((ev) => (
                  <div key={ev.id} className="chg">
                    <div className="when">{formatTimeShort(ev.createdAt)}</div>
                    <div className="rail-line">
                      <i className={ev.statusCode >= 400 ? 'err' : ''} />
                    </div>
                    <div className="body">
                      <div>
                        <span style={{ color: 'var(--ink)', fontWeight: 600 }}>
                          {ev.subName}
                        </span>{' '}
                        <span className="tag">{ev.format}</span>{' '}
                        <span
                          className={`tag ${ev.statusCode >= 400 ? 'critical' : 'good'}`}
                        >
                          {ev.statusCode}
                        </span>
                        {ev.blockedReason && (
                          <span className="tag critical" style={{ marginLeft: 4 }}>
                            {ev.blockedReason}
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          color: 'var(--ink-3)',
                          marginTop: 2,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {ev.clientIp || '·'} · {ev.userAgent || 'unknown client'}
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
