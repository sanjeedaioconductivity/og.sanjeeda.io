import { DIMENSIONS, type DimensionId } from '../_lib/dimensions';

/**
 * The profile as a radar chart: nine spokes, one per dimension, with the filled shape
 * reaching further out the higher that dimension's score (0–100). The spokes are grouped
 * and coloured by the same three axes as the 3D chart: capability (blue), credentials
 * (coral) and real-world proof (teal), so a lopsided profile is visible at a glance.
 */

const GROUPS: { color: string; ids: DimensionId[] }[] = [
  { color: '#1e3a8a', ids: ['knowledge', 'skills', 'attributes'] },
  { color: '#E83444', ids: ['education', 'certifications', 'trainings'] },
  { color: '#0d9488', ids: ['projects', 'experience', 'exposure'] },
];

const SPOKES = GROUPS.flatMap((g) => g.ids.map((id) => ({ id, color: g.color })));
const W = 400;
const H = 410;
const CX = W / 2;
const CY = H / 2;
const R = 140;

const point = (i: number, r: number) => {
  // Start at the top and go clockwise.
  const a = (-90 + (360 / SPOKES.length) * i) * (Math.PI / 180);
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) };
};

export default function ScoreRadar({ scores, className = '' }: { scores: Record<DimensionId, number>; className?: string }) {
  const shape = SPOKES.map(({ id }, i) => {
    const p = point(i, (R * Math.max(0, Math.min(100, scores[id] ?? 0))) / 100);
    return `${p.x},${p.y}`;
  }).join(' ');

  return (
    <svg
      viewBox={`-100 0 ${W + 200} ${H}`}
      className={className}
      role="img"
      aria-label={`Radar chart of the nine dimension scores: ${SPOKES.map(({ id }) => `${DIMENSIONS[id].label} ${scores[id] ?? 0} percent`).join(', ')}.`}
    >
      <style>{`
        @keyframes rd-grow { from { transform: scale(0); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes rd-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.035); } }
        @keyframes rd-pop { from { transform: scale(0); } to { transform: scale(1); } }
        @keyframes rd-sweep { to { transform: rotate(360deg); } }
        @keyframes rd-ring { 0%,100% { opacity: 0.45; } 50% { opacity: 0.85; } }
        @keyframes rd-fade { from { opacity: 0; } to { opacity: 1; } }
        .rd-o { transform-box: view-box; transform-origin: ${CX}px ${CY}px; }
        .rd-shape { animation: rd-grow 1s cubic-bezier(0.22, 1, 0.36, 1) both, rd-breathe 5s ease-in-out 1s infinite; }
        .rd-sweep { animation: rd-sweep 7s linear infinite; }
        .rd-rings { animation: rd-ring 4s ease-in-out infinite; }
        .rd-label { animation: rd-fade 0.6s ease-out both; }
        .rd-pt { transform-box: fill-box; transform-origin: center; cursor: pointer; }
        .rd-pt circle { transform-box: fill-box; transform-origin: center; animation: rd-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both; transition: transform 0.2s; }
        .rd-pt:hover circle { transform: scale(1.7); }
        .rd-val { opacity: 0; transition: opacity 0.2s; pointer-events: none; }
        .rd-pt:hover .rd-val { opacity: 1; }
        @media (prefers-reduced-motion: reduce) { .rd-shape, .rd-sweep, .rd-rings, .rd-label, .rd-pt circle { animation: none; } }
      `}</style>

      {/* Rings at 25, 50, 75 and 100 */}
      <g className="rd-rings" fill="none" stroke="#94a3b8" strokeWidth="1" opacity="0.6">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon key={f} points={SPOKES.map((_, i) => `${point(i, R * f).x},${point(i, R * f).y}`).join(' ')} />
        ))}
      </g>

      {/* Spokes */}
      {SPOKES.map(({ id, color }, i) => {
        const end = point(i, R);
        return <line key={id} x1={CX} y1={CY} x2={end.x} y2={end.y} stroke={color} strokeWidth="1.5" opacity="0.55" />;
      })}

      {/* A faint sweep line turning round the chart, like a radar. */}
      <g className="rd-o rd-sweep" opacity="0.4">
        <line x1={CX} y1={CY} x2={CX} y2={CY - R} stroke="#1746b5" strokeWidth="2" strokeLinecap="round" />
        <path d={`M ${CX} ${CY} L ${CX} ${CY - R} A ${R} ${R} 0 0 0 ${CX - R * Math.sin(0.5)} ${CY - R * Math.cos(0.5)} Z`} fill="#1746b5" fillOpacity="0.18" />
      </g>

      {/* The profile: grows out from the centre, then breathes. */}
      <g className="rd-o rd-shape">
        <polygon points={shape} fill="#1746b5" fillOpacity="0.22" stroke="#1746b5" strokeWidth="3" strokeLinejoin="round" />
      </g>
      {SPOKES.map(({ id, color }, i) => {
        const score = Math.max(0, Math.min(100, scores[id] ?? 0));
        const p = point(i, (R * score) / 100);
        return (
          <g key={id} className="rd-pt">
            <title>{`${DIMENSIONS[id].label}: ${score}%`}</title>
            <circle cx={p.x} cy={p.y} r="6" fill={color} className="stroke-background" strokeWidth="2" style={{ animationDelay: `${0.5 + i * 0.07}s` }} />
            <text className="rd-val fill-foreground" x={p.x} y={p.y - 11} textAnchor="middle" fontSize="15" fontWeight="800">
              {score}%
            </text>
          </g>
        );
      })}

      {/* Labels */}
      <g fontFamily="inherit" fontSize="17" fontWeight="700" className="fill-foreground">
        {SPOKES.map(({ id, color }, i) => {
          const p = point(i, R + 18);
          const anchor = Math.abs(p.x - CX) < 6 ? 'middle' : p.x > CX ? 'start' : 'end';
          return (
            <text key={id} x={p.x} y={p.y + 4} textAnchor={anchor} fill={color} className="rd-label" style={{ animationDelay: `${0.3 + i * 0.06}s` }}>
              {DIMENSIONS[id].label}
            </text>
          );
        })}
      </g>
    </svg>
  );
}
