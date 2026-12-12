import { useMemo, useState } from 'react';
import { formatRateBps, formatTimeShort } from '../utils/format';

export interface TrafficPoint {
  ts: string;
  uploadRateBps: number;
  downloadRateBps: number;
  activeConnections: number;
}

export function TrafficChart({ points }: { points: TrafficPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 820;
  const height = 180;
  const pad = { top: 14, right: 16, bottom: 24, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { maxY, downPath, upPath, downArea, coords } = useMemo(() => {
    if (!points.length) {
      return { maxY: 1, downPath: '', upPath: '', downArea: '', coords: [] };
    }
    // Use P97 cap with sensible floor so one spike doesn't flatten the chart
    const vals = points
      .flatMap((p) => [p.downloadRateBps || 0, p.uploadRateBps || 0])
      .sort((a, b) => a - b);
    const p97 = vals[Math.min(vals.length - 1, Math.floor(vals.length * 0.97))] || 0;
    const rawMax = Math.max(p97 * 1.15, vals[vals.length - 1] || 0, 1024);

    const stepX = points.length > 1 ? plotW / (points.length - 1) : 0;
    const cs = points.map((p, i) => {
      const x = pad.left + (points.length > 1 ? i * stepX : plotW / 2);
      const yDown =
        pad.top + plotH - Math.min(1, (p.downloadRateBps || 0) / rawMax) * plotH;
      const yUp =
        pad.top + plotH - Math.min(1, (p.uploadRateBps || 0) / rawMax) * plotH;
      return { x, yDown, yUp, p };
    });

    const dPath = cs
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.yDown.toFixed(1)}`)
      .join(' ');
    const uPath = cs
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.yUp.toFixed(1)}`)
      .join(' ');
    const dArea =
      cs.length > 1
        ? `${dPath} L${cs[cs.length - 1].x.toFixed(1)},${pad.top + plotH} L${cs[0].x.toFixed(1)},${pad.top + plotH} Z`
        : '';

    return { maxY: rawMax, downPath: dPath, upPath: uPath, downArea: dArea, coords: cs };
  }, [points, plotH, plotW]);

  if (!points.length) {
    return (
      <div className="empty-box">
        no fleet telemetry samples yet — register a sing-box / mihomo host with controllerUrl or run one-click setup
      </div>
    );
  }

  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;
  const yTicks = [0, 0.5, 1];

  return (
    <div style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * width;
          let best = 0;
          let bestDist = Infinity;
          for (let i = 0; i < coords.length; i++) {
            const dist = Math.abs(coords[i].x - relX);
            if (dist < bestDist) {
              bestDist = dist;
              best = i;
            }
          }
          setHoverIdx(best);
        }}
      >
        {yTicks.map((t) => {
          const y = pad.top + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(240,250,255,0.09)"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 3}
                textAnchor="end"
                fill="#787a7d"
                fontSize="9.5"
                fontFamily="ui-monospace, monospace"
              >
                {formatRateBps(maxY * t)}
              </text>
            </g>
          );
        })}

        {downArea && <path d={downArea} fill="rgba(25, 158, 112, 0.14)" />}
        {downPath && (
          <path d={downPath} fill="none" stroke="#199e70" strokeWidth="1.5" />
        )}
        {upPath && (
          <path d={upPath} fill="none" stroke="#3987e5" strokeWidth="1.5" />
        )}

        {hovered && (
          <g>
            <line
              x1={hovered.x}
              x2={hovered.x}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="rgba(240,250,255,0.30)"
              strokeWidth="1"
            />
            <circle cx={hovered.x} cy={hovered.yDown} r="3" fill="#199e70" />
            <circle cx={hovered.x} cy={hovered.yUp} r="3" fill="#3987e5" />
          </g>
        )}

        {coords.length > 0 && (
          <>
            <text
              x={pad.left}
              y={height - 6}
              fill="#787a7d"
              fontSize="9.5"
              fontFamily="ui-monospace, monospace"
            >
              {formatTimeShort(coords[0].p.ts)}
            </text>
            <text
              x={width - pad.right}
              y={height - 6}
              textAnchor="end"
              fill="#787a7d"
              fontSize="9.5"
              fontFamily="ui-monospace, monospace"
            >
              {formatTimeShort(coords[coords.length - 1].p.ts)}
            </text>
          </>
        )}
      </svg>

      <div
        className="mono"
        style={{
          display: 'flex',
          gap: 16,
          fontSize: 10.5,
          color: 'var(--ink-3)',
          marginTop: 6,
          flexWrap: 'wrap',
        }}
      >
        <span>
          <i className="dot" style={{ background: 'var(--s3)', marginRight: 5 }} />
          download
        </span>
        <span>
          <i className="dot" style={{ background: 'var(--s1)', marginRight: 5 }} />
          upload
        </span>
        <span style={{ marginLeft: 'auto', color: 'var(--ink-2)' }}>
          {hovered
            ? `${formatTimeShort(hovered.p.ts)} · ↓ ${formatRateBps(hovered.p.downloadRateBps)} · ↑ ${formatRateBps(hovered.p.uploadRateBps)} · ${hovered.p.activeConnections} conns`
            : `samples: ${points.length} · cap: ${formatRateBps(maxY)}`}
        </span>
      </div>
    </div>
  );
}
