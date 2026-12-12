import { useEffect, useMemo, useRef, useState } from 'react';
import { formatRateBps } from '../utils/format';
import { PixelUptimeBar, type UptimeSlot } from './PixelUptimeBar';

export interface TopologyNode {
  id: string;
  kind: 'clients' | 'hub' | 'relay' | 'egress';
  label: string;
  sublabel: string;
  region: string;
  engine: string;
  status: 'online' | 'degraded' | 'offline' | 'maintenance';
  latencyMs: number;
  uptime24h: number;
  cpuPercent: number;
  memPercent: number;
  activeConnections: number;
  downloadRateBps: number;
  uploadRateBps: number;
  recentChecks: UptimeSlot[];
  hostId?: string;
}

export interface TopologyEdge {
  id: string;
  from: string;
  to: string;
  status: 'online' | 'degraded' | 'offline';
  rateBps: number;
  latencyMs: number;
}

interface PositionedNode extends TopologyNode {
  x: number;
  y: number;
  w: number;
  h: number;
}

function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  kind: TopologyNode['kind'],
  cx: number,
  cy: number,
  accent: string,
  good: string,
  ink: string,
) {
  const s = 3; // 3px per virtual pixel
  const ox = Math.round(cx - 4 * s);
  const oy = Math.round(cy - 4 * s);
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x * s, oy + y * s, w * s, h * s);
  };

  if (kind === 'clients') {
    px(1, 1, 6, 4, ink);
    px(2, 2, 4, 2, accent);
    px(0, 5, 8, 2, ink);
    px(3, 6, 2, 1, good);
  } else if (kind === 'hub') {
    px(1, 1, 6, 6, accent);
    px(2, 2, 4, 4, ink);
    px(3, 3, 2, 2, good);
    px(3, 0, 2, 1, ink);
    px(3, 7, 2, 1, ink);
  } else if (kind === 'relay') {
    px(0, 2, 8, 4, ink);
    px(1, 3, 6, 2, accent);
    px(2, 3, 1, 1, '#ffd43b');
    px(5, 3, 1, 1, good);
    px(3, 0, 2, 2, ink);
  } else {
    px(1, 0, 6, 8, ink);
    px(2, 1, 4, 2, accent);
    px(2, 4, 4, 1, good);
    px(2, 6, 2, 1, '#ffd43b');
    px(5, 6, 1, 1, good);
  }
}

export function PixelTopologyCanvas({
  nodes,
  edges,
  onSelectHost,
}: {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  onSelectHost?: (hostId: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [themeTick, setThemeTick] = useState(0);

  // Re-read CSS variables whenever Light/Dark theme toggles
  useEffect(() => {
    const obs = new MutationObserver(() => setThemeTick((n) => n + 1));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  const layout = useMemo(() => {
    const W = 980;
    const H = 360;
    const clients = nodes.filter((n) => n.kind === 'clients');
    const hubs = nodes.filter((n) => n.kind === 'hub');
    const relays = nodes.filter((n) => n.kind === 'relay');
    const egress = nodes.filter((n) => n.kind === 'egress');

    const hasRelays = relays.length > 0;
    const cols: Array<{ list: TopologyNode[]; x: number; w: number; h: number }> = hasRelays
      ? [
          { list: clients, x: 96, w: 162, h: 68 },
          { list: hubs, x: 330, w: 184, h: 74 },
          { list: relays, x: 584, w: 174, h: 68 },
          { list: egress, x: 848, w: 182, h: 68 },
        ]
      : [
          { list: clients, x: 136, w: 168, h: 68 },
          { list: hubs, x: 452, w: 192, h: 74 },
          { list: egress, x: 800, w: 192, h: 68 },
        ];

    const positioned: PositionedNode[] = [];
    for (const col of cols) {
      const count = col.list.length;
      if (count === 0) continue;
      const topPad = 32;
      const usableH = H - topPad * 2;
      const step = usableH / count;
      col.list.forEach((n, idx) => {
        const y = Math.round(topPad + step * (idx + 0.5));
        positioned.push({ ...n, x: col.x, y, w: col.w, h: col.h });
      });
    }
    return { W, H, positioned };
  }, [nodes]);

  const posMap = useMemo(() => new Map(layout.positioned.map((n) => [n.id, n])), [layout]);
  const selectedNode = useMemo(
    () =>
      layout.positioned.find((n) => n.id === selectedId) ||
      layout.positioned.find((n) => n.kind === 'egress') ||
      layout.positioned[0] ||
      null,
    [layout, selectedId],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const cBg = styles.getPropertyValue('--recessed').trim() || '#ece4ce';
    const cSurface = styles.getPropertyValue('--surface').trim() || '#fffdf7';
    const cBorder = styles.getPropertyValue('--border').trim() || '#1d1b2a';
    const cShadow = styles.getPropertyValue('--shadow').trim() || '#1d1b2a';
    const cInk = styles.getPropertyValue('--ink').trim() || '#1d1b2a';
    const cMuted = styles.getPropertyValue('--ink-3').trim() || '#6a647e';
    const cAccent = styles.getPropertyValue('--accent').trim() || '#2c6bed';
    const cGood = styles.getPropertyValue('--good').trim() || '#16864a';
    const cWarn = styles.getPropertyValue('--warn').trim() || '#d97706';
    const cCrit = styles.getPropertyValue('--critical').trim() || '#c82838';
    const cGrid = styles.getPropertyValue('--chart-grid').trim() || 'rgba(29,27,42,0.09)';

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const urlT = new URLSearchParams(window.location.search).get('t');
    const fixedTime = urlT ? Number(urlT) : null;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = layout.W * dpr;
    canvas.height = layout.H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;

    const statusColor = (st: string) =>
      st === 'offline' ? cCrit : st === 'degraded' || st === 'maintenance' ? cWarn : cGood;

    const render = (nowMs: number) => {
      const t = fixedTime !== null ? fixedTime : reducedMotion ? 1200 : nowMs;
      ctx.clearRect(0, 0, layout.W, layout.H);
      ctx.fillStyle = cBg;
      ctx.fillRect(0, 0, layout.W, layout.H);

      // Subtle 16px pixel coordinate dots
      ctx.fillStyle = cGrid;
      for (let gx = 16; gx < layout.W; gx += 20) {
        for (let gy = 16; gy < layout.H; gy += 20) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }

      // Draw orthogonal stepped pixel routes + animated data packets
      for (let ei = 0; ei < edges.length; ei++) {
        const e = edges[ei];
        const a = posMap.get(e.from);
        const b = posMap.get(e.to);
        if (!a || !b) continue;

        const x1 = Math.round(a.x + a.w / 2);
        const y1 = Math.round(a.y);
        const x2 = Math.round(b.x - b.w / 2);
        const y2 = Math.round(b.y);
        const midX = Math.round((x1 + x2) / 2);

        const isHighlighted =
          hoverId === e.from || hoverId === e.to || selectedId === e.from || selectedId === e.to;
        const color = statusColor(e.status);

        ctx.save();
        ctx.strokeStyle = isHighlighted ? cAccent : color;
        ctx.lineWidth = isHighlighted ? 3 : 2;
        if (e.status === 'offline') {
          ctx.setLineDash([6, 6]);
        }
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(midX, y1);
        ctx.lineTo(midX, y2);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();

        // Corner pixel joints
        ctx.fillStyle = isHighlighted ? cAccent : color;
        ctx.fillRect(midX - 2, y1 - 2, 5, 5);
        ctx.fillRect(midX - 2, y2 - 2, 5, 5);

        // Animated 8-bit packet blocks traveling along healthy/degraded paths
        if (e.status !== 'offline') {
          const seg1 = Math.abs(midX - x1);
          const seg2 = Math.abs(y2 - y1);
          const seg3 = Math.abs(x2 - midX);
          const totalLen = Math.max(1, seg1 + seg2 + seg3);
          const speedFactor = e.rateBps > 5e6 ? 0.00042 : 0.00028;
          const packetCount = e.rateBps > 15e6 ? 3 : 2;

          for (let p = 0; p < packetCount; p++) {
            const prog = (((t * speedFactor + ei * 0.19 + p / packetCount) % 1) + 1) % 1;
            const dist = prog * totalLen;
            let px = x1;
            let py = y1;
            if (dist <= seg1) {
              px = x1 + dist;
              py = y1;
            } else if (dist <= seg1 + seg2) {
              px = midX;
              py = y1 + (y2 >= y1 ? 1 : -1) * (dist - seg1);
            } else {
              px = midX + (dist - seg1 - seg2);
              py = y2;
            }
            ctx.fillStyle = cBorder;
            ctx.fillRect(Math.round(px) - 4, Math.round(py) - 4, 8, 8);
            ctx.fillStyle = p % 2 === 0 ? cAccent : color;
            ctx.fillRect(Math.round(px) - 3, Math.round(py) - 3, 6, 6);
          }
        }

        // Latency tag on segment midpoint
        if (e.latencyMs > 0) {
          const lx = Math.round(midX + (x2 - midX) * 0.5);
          const ly = y2 - 12;
          const txt = `${e.latencyMs}ms`;
          ctx.font = 'bold 10px "Silkscreen", monospace';
          const tw = ctx.measureText(txt).width + 8;
          ctx.fillStyle = cSurface;
          ctx.fillRect(lx - tw / 2, ly - 8, tw, 14);
          ctx.strokeStyle = cBorder;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(lx - tw / 2, ly - 8, tw, 14);
          ctx.fillStyle = e.latencyMs > 250 ? cWarn : cInk;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, lx, ly - 1);
        }
      }

      // Draw pixel node cards
      for (const n of layout.positioned) {
        const left = Math.round(n.x - n.w / 2);
        const top = Math.round(n.y - n.h / 2);
        const isActive = selectedId === n.id || hoverId === n.id;
        const stCol = statusColor(n.status);

        // Stepped pixel drop shadow
        ctx.fillStyle = isActive ? cAccent : cShadow;
        ctx.fillRect(left + 4, top + 4, n.w, n.h);

        // Node box
        ctx.fillStyle = cSurface;
        ctx.fillRect(left, top, n.w, n.h);
        ctx.strokeStyle = isActive ? cAccent : cBorder;
        ctx.lineWidth = 2;
        ctx.strokeRect(left, top, n.w, n.h);

        // Left pixel sprite
        drawPixelSprite(ctx, n.kind, left + 20, top + 24, cAccent, cGood, cInk);

        // Status LED pulse (top-right)
        const pulse = Math.floor(t / 700) % 2 === 0;
        ctx.fillStyle = cBorder;
        ctx.fillRect(left + n.w - 14, top + 8, 8, 8);
        ctx.fillStyle = n.status === 'online' && !pulse ? cAccent : stCol;
        ctx.fillRect(left + n.w - 13, top + 9, 6, 6);

        // Label
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = cInk;
        ctx.font = 'bold 10.5px "Silkscreen", monospace';
        const shortLabel = n.label.length > 14 ? `${n.label.slice(0, 13)}…` : n.label;
        ctx.fillText(shortLabel, left + 36, top + 11);

        // Sublabel
        ctx.fillStyle = cMuted;
        ctx.font = '10px "SF Mono", ui-monospace, monospace';
        const shortSub = n.sublabel.length > 17 ? `${n.sublabel.slice(0, 16)}…` : n.sublabel;
        ctx.fillText(shortSub, left + 36, top + 27);

        // Bottom mini health/CPU bar or uptime badge
        const barX = left + 10;
        const barY = top + n.h - 16;
        const barW = n.w - 20;
        ctx.fillStyle = cBg;
        ctx.fillRect(barX, barY, barW, 8);
        ctx.strokeStyle = cBorder;
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, 8);

        const fillRatio =
          n.kind === 'egress' || n.kind === 'relay'
            ? Math.max(0.08, Math.min(1, (n.uptime24h || 0) / 100))
            : 1;
        ctx.fillStyle = stCol;
        ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * fillRatio), 6);
      }

      if (fixedTime === null && !reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    render(performance.now());
    return () => cancelAnimationFrame(rafId);
  }, [layout, edges, posMap, selectedId, hoverId, themeTick]);

  const hitTest = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * layout.W;
    const y = ((e.clientY - rect.top) / rect.height) * layout.H;
    for (const n of layout.positioned) {
      if (x >= n.x - n.w / 2 && x <= n.x + n.w / 2 && y >= n.y - n.h / 2 && y <= n.y + n.h / 2) {
        return n;
      }
    }
    return null;
  };

  return (
    <div>
      <div className="topo-stage">
        <canvas
          ref={canvasRef}
          className="topo-canvas"
          onMouseMove={(e) => setHoverId(hitTest(e)?.id || null)}
          onMouseLeave={() => setHoverId(null)}
          onClick={(e) => {
            const hit = hitTest(e);
            if (hit) setSelectedId(hit.id);
          }}
        />
      </div>

      {selectedNode && (
        <div
          style={{
            marginTop: 12,
            padding: '12px 14px',
            border: '2px solid var(--border)',
            background: 'var(--surface-2)',
            display: 'flex',
            gap: 16,
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ minWidth: 160 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                className={`dot ${
                  selectedNode.status === 'online'
                    ? 'good'
                    : selectedNode.status === 'offline'
                      ? 'critical'
                      : 'warn'
                }`}
              />
              <span className="pixel" style={{ fontSize: 12.5, fontWeight: 700 }}>
                {selectedNode.label}
              </span>
              <span className="tag accent">{selectedNode.region}</span>
            </div>
            <div className="mono dim" style={{ fontSize: 11.5, marginTop: 4 }}>
              {selectedNode.engine} · {selectedNode.latencyMs}ms · {selectedNode.uptime24h}% 24h
            </div>
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12 }}>
            <div>
              <span className="lbl">CONNS </span>
              <strong className="mono">{selectedNode.activeConnections}</strong>
            </div>
            <div>
              <span className="lbl">RATE </span>
              <strong className="mono">
                ↓ {formatRateBps(selectedNode.downloadRateBps)} · ↑{' '}
                {formatRateBps(selectedNode.uploadRateBps)}
              </strong>
            </div>
            {selectedNode.cpuPercent > 0 && (
              <div>
                <span className="lbl">CPU </span>
                <strong className="mono">{selectedNode.cpuPercent}%</strong>
                <span className="lbl" style={{ marginLeft: 10 }}>
                  MEM{' '}
                </span>
                <strong className="mono">{selectedNode.memPercent}%</strong>
              </div>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 180 }}>
            <PixelUptimeBar
              checks={selectedNode.recentChecks}
              slots={30}
              fallbackOnline={selectedNode.status === 'online'}
            />
          </div>

          {selectedNode.hostId && onSelectHost && (
            <button
              className="btn sm primary"
              onClick={() => onSelectHost(selectedNode.hostId || '')}
            >
              Manage Host
            </button>
          )}
        </div>
      )}
    </div>
  );
}
