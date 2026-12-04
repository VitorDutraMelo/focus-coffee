// Single-series bar chart: one hue (magnitude), 4px rounded data-ends on a baseline,
// recessive grid, hover/focus tooltip, and an accessible table view.
import { useState } from 'react';

export interface Bar {
  key: string;
  label: string;
  /** Short tick label (blank to skip). */
  tick: string;
  value: number;
  tip: string;
}

export function BarChart({ bars, title, height = 170, color = 'var(--color-chart)', highlight }: { bars: Bar[]; title: string; height?: number; color?: string; highlight?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const W = 340;
  const top = 18;
  const base = height - 22;
  const max = Math.max(1, ...bars.map((b) => b.value));
  const slot = W / bars.length;
  const barW = Math.max(3, Math.min(26, slot - 2));
  const shown = active !== null ? bars[active] : null;
  return (
    <figure className="m-0">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={title} onMouseLeave={() => setActive(null)}>
          {[0.5, 1].map((f) => (
            <line key={f} x1="0" x2={W} y1={base - (base - top) * f} y2={base - (base - top) * f} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 4" />
          ))}
          <line x1="0" x2={W} y1={base} y2={base} stroke="currentColor" strokeOpacity="0.18" />
          {bars.map((b, i) => {
            const h = b.value > 0 ? Math.max(4, ((base - top) * b.value) / max) : 0;
            const x = i * slot + (slot - barW) / 2;
            const r = Math.min(4, barW / 2, h);
            const on = active === i || (active === null && highlight === b.key);
            return (
              <g key={b.key}>
                {h > 0 && (
                  <path
                    d={`M${x} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${barW - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`}
                    fill={color}
                    opacity={active === null || on ? 1 : 0.45}
                  />
                )}
                {b.tick && (
                  <text x={x + barW / 2} y={height - 6} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity="0.6">
                    {b.tick}
                  </text>
                )}
                {/* hit target larger than the mark */}
                <rect
                  x={i * slot}
                  y={0}
                  width={slot}
                  height={base}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={b.tip}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  onTouchStart={() => setActive(i)}
                />
              </g>
            );
          })}
        </svg>
        {shown && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1.5 text-xs font-semibold text-surface shadow-card"
            style={{ left: `${(((active ?? 0) + 0.5) / bars.length) * 100}%` }}
            role="status"
          >
            {shown.tip}
          </div>
        )}
      </div>
      <details className="mt-1 text-xs text-muted">
        <summary className="cursor-pointer select-none">{title}</summary>
        <table className="mt-2 w-full text-left">
          <tbody>
            {bars.map((b) => (
              <tr key={b.key} className="border-t border-tint/5">
                <th className="py-1 font-normal">{b.label}</th>
                <td className="py-1 text-right tabular">{b.tip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
