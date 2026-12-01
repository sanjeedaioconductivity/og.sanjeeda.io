'use client';

import { useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  FolderKanban,
  Globe,
  GraduationCap,
  Presentation,
  Sparkles,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { DIMENSIONS, type DimensionId } from '../_lib/dimensions';

/**
 * The product idea as a maths chart: a career profile has three axes, and the
 * nine dimensions are points plotted in that 3D space.
 *
 *   X · Capability   Knowledge, Skills, Attribute Fitness
 *   Y · Credentials  Education, Certifications, Trainings
 *   Z · Real-world   Projects, Experience, Exposure
 *
 * Drawn as an isometric projection with a floor grid, two back-wall grids, tick
 * numbers and arrowheads, so it reads as a coordinate system. Each point has a
 * dashed drop line to the floor, like a plotted (x, y, z) value. Pure SVG: sharp
 * at any size and no image file to load. Lines use the page's border/foreground
 * tokens, so it follows light and dark themes.
 *
 * The point positions are illustrative, not data.
 */

const U = 54; // pixels per unit
const KX = 0.866 * U; // isometric: cos 30°
const KY = 0.5 * U; // isometric: sin 30°
// The plot sits right of centre so the legend has the left side (x 0–200).
const OX = 435;
const OY = 255;
const RANGE = 4;

const P = (x: number, y: number, z: number) => ({
  sx: OX + (x - z) * KX,
  sy: OY + (x + z) * KY - y * U,
});

type AxisId = 'x' | 'y' | 'z';
const AXES: Record<AxisId, { name: string; color: string }> = {
  x: { name: 'Capability', color: '#2563eb' },
  y: { name: 'Credentials', color: '#E83444' },
  z: { name: 'Real-world', color: '#0d9488' },
};

const POINTS: { id: DimensionId; axis: AxisId; icon: LucideIcon; at: [number, number, number] }[] = [
  { id: 'knowledge', axis: 'x', icon: BookOpen, at: [1.7, 0.6, 0.4] },
  { id: 'skills', axis: 'x', icon: Wrench, at: [2.9, 1.5, 0.5] },
  { id: 'attributes', axis: 'x', icon: Sparkles, at: [4.0, 2.4, 0.6] },
  { id: 'education', axis: 'y', icon: GraduationCap, at: [0.5, 1.5, 0.5] },
  { id: 'certifications', axis: 'y', icon: Award, at: [0.5, 2.6, 0.5] },
  { id: 'trainings', axis: 'y', icon: Presentation, at: [0.5, 3.7, 0.5] },
  { id: 'projects', axis: 'z', icon: FolderKanban, at: [0.4, 0.6, 1.7] },
  { id: 'experience', axis: 'z', icon: Briefcase, at: [0.5, 1.5, 2.9] },
  { id: 'exposure', axis: 'z', icon: Globe, at: [0.6, 2.4, 4.0] },
];

const line = (a: [number, number, number], b: [number, number, number]) => {
  const p = P(...a);
  const q = P(...b);
  return { x1: p.sx, y1: p.sy, x2: q.sx, y2: q.sy };
};

const range = Array.from({ length: RANGE + 1 }, (_, i) => i);
const ticks = range.slice(1);

/** A small filled arrowhead at `to`, pointing away from `from`. */
function Arrow({ from, to, color }: { from: [number, number, number]; to: [number, number, number]; color: string }) {
  const a = P(...from);
  const b = P(...to);
  const dx = b.sx - a.sx;
  const dy = b.sy - a.sy;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const s = 9;
  const pts = [
    [b.sx + ux * 3, b.sy + uy * 3],
    [b.sx - ux * s - uy * 4, b.sy - uy * s + ux * 4],
    [b.sx - ux * s + uy * 4, b.sy - uy * s - ux * 4],
  ];
  return <polygon points={pts.map((p) => p.join(',')).join(' ')} fill={color} />;
}

/**
 * spread pushes the plot 220 units to the right and widens the picture to match, so the
 * legend keeps the far left and the plot keeps its size. For wide containers (the landing
 * page); the default suits the narrow signup column.
 */
export default function DimensionsArt({
  className = '',
  spread = false,
  legendRight = false,
}: {
  className?: string;
  spread?: boolean;
  legendRight?: boolean;
}) {
  // legendRight: the plot moves to the left edge and the legend takes the right side.
  // The dimension under the cursor, from a point in the cube or a row in the legend:
  // both wiggle together.
  const [active, setActive] = useState<DimensionId | null>(null);
  const hover = (id: DimensionId | null) => ({
    onMouseEnter: () => setActive(id),
    onMouseLeave: () => setActive(null),
  });
  const dx = legendRight ? -200 : spread ? 220 : 0;
  const lx = legendRight ? 520 : 0;
  const grid = 'stroke-border';
  const origin = P(0, 0, 0);

  return (
    <svg
      viewBox={`-20 -30 ${(legendRight ? 755 : 740 + dx)} 540`}
      className={`overflow-visible ${className}`}
      role="img"
      aria-label="A 3D coordinate chart of a career profile. The X axis is capability (knowledge, skills, attribute fitness), the Y axis is credentials (education, certifications, trainings) and the Z axis is real-world proof (projects, experience, exposure)."
    >
      <style>{`
        @keyframes da-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes da-wiggle {
          0%,100% { transform: rotate(0) scale(1.18); }
          20% { transform: rotate(-16deg) scale(1.28); }
          40% { transform: rotate(14deg) scale(1.28); }
          60% { transform: rotate(-9deg) scale(1.22); }
          80% { transform: rotate(6deg) scale(1.2); }
        }
        .da-float { animation: da-float 3.4s ease-in-out infinite; }
        .da-wiggle { animation: da-wiggle 0.55s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
        .da-hit { cursor: pointer; }
        @keyframes da-flow { to { stroke-dashoffset: -28; } }
        @keyframes da-glow { 0%,100% { opacity: 0.72; } 50% { opacity: 1; } }
        .da-grid { stroke-dasharray: 6 8; stroke-linecap: round; opacity: 0.85; animation: da-flow 2.4s linear infinite, da-glow 4s ease-in-out infinite; }
        .da-grid-b { animation-delay: 0s, -1.3s; }
        .da-grid-c { animation-delay: 0s, -2.6s; }
        @media (prefers-reduced-motion: reduce) { .da-float, .da-wiggle, .da-grid { animation: none; } }
      `}</style>
      {/* The plot: everything except the legend moves together with spread. */}
      <g transform={`translate(${dx} 0)`}>
      {/* Floor grid (y = 0) */}
      <g className="da-grid" stroke="#1d4ed8" strokeWidth="1.8" fill="none">
        {range.map((i) => (
          <g key={`f${i}`}>
            <line {...line([i, 0, 0], [i, 0, RANGE])} />
            <line {...line([0, 0, i], [RANGE, 0, i])} />
          </g>
        ))}
      </g>

      {/* Back walls: z = 0 (coral, with the Y axis) and x = 0 (teal) */}
      <g className="da-grid da-grid-b" stroke="#cf1f30" strokeWidth="1.6" fill="none">
        {range.map((i) => (
          <g key={`w${i}`}>
            <line {...line([i, 0, 0], [i, RANGE, 0])} />
            <line {...line([0, i, 0], [RANGE, i, 0])} />
          </g>
        ))}
      </g>
      <g className="da-grid da-grid-c" stroke="#0b7f75" strokeWidth="1.6" fill="none">
        {range.map((i) => (
          <g key={`v${i}`}>
            <line {...line([0, 0, i], [0, RANGE, i])} />
            <line {...line([0, i, 0], [0, i, RANGE])} />
          </g>
        ))}
      </g>

      {/* Axes */}
      {(
        [
          ['x', [RANGE + 0.5, 0, 0]],
          ['y', [0, RANGE + 0.5, 0]],
          ['z', [0, 0, RANGE + 0.5]],
        ] as const
      ).map(([axis, end]) => (
        <g key={axis}>
          <line {...line([0, 0, 0], [...end])} stroke={AXES[axis].color} strokeWidth="2.25" strokeLinecap="round" />
          <Arrow from={[0, 0, 0]} to={[...end]} color={AXES[axis].color} />
        </g>
      ))}

      {/* Tick numbers */}
      <g className="fill-muted-foreground" fontSize="10" fontFamily="inherit">
        {ticks.map((i) => {
          const px = P(i, 0, 0);
          const py = P(0, i, 0);
          const pz = P(0, 0, i);
          return (
            <g key={`t${i}`}>
              <text x={px.sx + 7} y={px.sy + 9}>{i}</text>
              <text x={py.sx - 8} y={py.sy + 3} textAnchor="end">{i}</text>
              <text x={pz.sx - 7} y={pz.sy + 9} textAnchor="end">{i}</text>
            </g>
          );
        })}
        <text x={origin.sx - 8} y={origin.sy + 12} textAnchor="end">0</text>
      </g>

      {/* Axis names */}
      <g fontSize="16" fontWeight="700" fontFamily="inherit" textAnchor="middle">
        <text x={P(RANGE + 0.5, 0, 0).sx + 6} y={P(RANGE + 0.5, 0, 0).sy + 22} fill={AXES.x.color}>
          X · {AXES.x.name}
        </text>
        <text x={P(0, RANGE + 0.5, 0).sx} y={P(0, RANGE + 0.5, 0).sy - 10} fill={AXES.y.color}>
          Y · {AXES.y.name}
        </text>
        <text x={P(0, 0, RANGE + 0.5).sx - 6} y={P(0, 0, RANGE + 0.5).sy + 22} fill={AXES.z.color}>
          Z · {AXES.z.name}
        </text>
      </g>

      {/* The nine dimensions, as plotted points with drop lines to the floor. */}
      {POINTS.map(({ id, axis, icon: Icon, at: [x, y, z] }, pi) => {
        const p = P(x, y, z);
        const floor = P(x, 0, z);
        const color = AXES[axis].color;
        return (
          <g key={id} className="da-hit" {...hover(id)}>
            <title>{DIMENSIONS[id].label}</title>
            <line x1={p.sx} y1={p.sy + 14} x2={floor.sx} y2={floor.sy} stroke={color} strokeWidth="1.25" strokeDasharray="3 3" opacity="0.7" />
            <ellipse cx={floor.sx} cy={floor.sy} rx="4" ry="2" fill={color} opacity="0.55" />
            <g className="da-float" style={{ animationDelay: `${pi * -0.4}s` }}>
              <g className={active === id ? 'da-wiggle' : ''}>
                <circle cx={p.sx} cy={p.sy} r="14" fill={color} className="stroke-background" strokeWidth="2.5" />
                <Icon x={p.sx - 8} y={p.sy - 8} width={16} height={16} stroke="#fff" strokeWidth={2} />
              </g>
            </g>
          </g>
        );
      })}

      </g>

      {/* Legend, on the left */}
      <g fontFamily="inherit" transform={`translate(${lx} 0)`}>
        {(['x', 'y', 'z'] as const).map((axis, gi) => {
          const top = 30 + gi * 146;
          return (
            <g key={axis}>
              <text x="10" y={top} fontSize="14" fontWeight="700" fill={AXES[axis].color}>
                {axis.toUpperCase()} · {AXES[axis].name}
              </text>
              {POINTS.filter((p) => p.axis === axis).map(({ id, icon: Icon }, i) => (
                <g key={id} className="da-hit" {...hover(id)}>
                  <rect x="8" y={top + 8 + i * 33} width="190" height="32" fill="transparent" />
                  <g className={active === id ? 'da-wiggle' : ''}>
                    <circle cx="22" cy={top + 26 + i * 33} r="12" fill={AXES[axis].color} />
                    <Icon x={14.5} y={top + 18.5 + i * 33} width={15} height={15} stroke="#fff" strokeWidth={2.2} />
                  </g>
                  <text x="44" y={top + 31 + i * 33} fontSize="14" fontWeight={active === id ? 700 : 500} className="fill-foreground">
                    {DIMENSIONS[id].label}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
