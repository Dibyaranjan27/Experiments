import React from 'react';
import { DropletState, DropletPhysicsConfig } from '../../physics/dropletPhysics';

interface DropletCanvasProps {
  state: DropletState;
  config: DropletPhysicsConfig;
  width?: number;
  height?: number;
  showAirflow?: boolean;
}

export const DropletCanvas: React.FC<DropletCanvasProps> = ({
  state,
  config,
  width = 500,
  height = 700,
  showAirflow = true,
}) => {
  const { x, y, vy, ay, fGravity, fDrag, lifecycle, phaseProgress, vertices, nozzleRecoil } = state;
  const isFalling = lifecycle === 'falling';
  const isStretching = lifecycle === 'stretching';
  const isForming = lifecycle === 'forming';
  const isSplashing = lifecycle === 'splashing';
  const isVisible = isForming || isStretching || isFalling;

  // Ground pool line
  const groundY = height - 45;

  // Airflow stream lines moving upwards relative to falling droplet
  const streamOffsets = [-80, -50, -25, 25, 50, 80];
  const flowSpeed = Math.min(Math.abs(vy) * 0.08, 25);

  return (
    <div className="relative flex items-center justify-center select-none bg-slate-950/95 rounded-3xl border border-slate-800 shadow-2xl shadow-cyan-950/30 overflow-hidden">
      {/* Background Height Markers (Ruler) */}
      <div className="absolute left-4 top-0 bottom-0 flex flex-col justify-between py-8 text-[10px] font-mono text-slate-600 pointer-events-none select-none">
        <span>0.0 m (Nozzle)</span>
        <span>0.5 m</span>
        <span>1.0 m</span>
        <span>1.5 m</span>
        <span>2.0 m (Ground Pool)</span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: `${width}px`, height: `${height}px` }}
        className="w-full h-full overflow-visible"
      >
        <defs>
          {/* 3D Glassy Liquid Gradient */}
          <radialGradient id="waterDropGradient" cx="30%" cy="26%" r="75%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.98" />
            <stop offset="22%" stopColor="#7dd3fc" stopOpacity="0.94" />
            <stop offset="55%" stopColor="#0ea5e9" stopOpacity="0.90" />
            <stop offset="85%" stopColor="#0284c7" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#075985" stopOpacity="0.98" />
          </radialGradient>

          {/* Nozzle Metallic Gradient */}
          <linearGradient id="nozzleMetal" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="25%" stopColor="#475569" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="75%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>

          {/* Subtle Glow Filter */}
          <filter id="waterGlow" x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow dx="0" dy="8" stdDeviation="12" floodOpacity="0.45" floodColor="#0284c7" />
          </filter>

          <filter id="splashGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Height Guide Grid Lines */}
        {[120, 240, 360, 480, 600].map(h => (
          <line
            key={h}
            x1="55"
            y1={h}
            x2={width - 25}
            y2={h}
            stroke="#1e293b"
            strokeDasharray="4 6"
            strokeWidth="1"
          />
        ))}

        {/* Upward Airflow Stream Lines (Facing Falling Droplet) */}
        {showAirflow && isFalling && Math.abs(vy) > 80 && (
          <g opacity={Math.min(Math.abs(vy) / 600, 0.75)}>
            {streamOffsets.map((dx, i) => {
              const streamX = x + dx;
              const streamY = ((y + (i * 45) - (Date.now() * 0.001 * flowSpeed * 30)) % height + height) % height;
              const len = Math.min(Math.abs(vy) * 0.09, 50);

              return (
                <line
                  key={i}
                  x1={streamX}
                  y1={streamY}
                  x2={streamX}
                  y2={streamY + len}
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity={0.35}
                />
              );
            })}
          </g>
        )}

        {/* Dropper Nozzle at Top */}
        <g id="spigot-nozzle">
          {/* Main pipe cylinder */}
          <path
            d={`M ${x - 22} 0 L ${x - 22} 42 L ${x - 12} 68 L ${x + 12} 68 L ${x + 22} 42 L ${x + 22} 0 Z`}
            fill="url(#nozzleMetal)"
            stroke="#64748b"
            strokeWidth="1.5"
          />
          {/* Metallic nozzle rim */}
          <ellipse cx={x} cy="68" rx="12" ry="4" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
          <ellipse cx={x} cy="68" rx="8" ry="2.5" fill="#0284c7" opacity="0.6" />

          {/* Elastic Nozzle Meniscus & Recoil Snap */}
          {nozzleRecoil > 0 ? (
            <ellipse
              cx={x}
              cy={68 + nozzleRecoil * 5}
              rx={Math.max(9 - nozzleRecoil * 3, 4)}
              ry={Math.max(3.5 + nozzleRecoil * 3.5, 2)}
              fill="url(#waterDropGradient)"
              opacity={0.85}
            />
          ) : (
            <ellipse cx={x} cy="69" rx="6" ry="2" fill="#38bdf8" opacity="0.7" />
          )}
        </g>

        {/* Liquid Neck Bridge during stretching / dripping phase */}
        {isStretching && state.neckPath && (
          <path
            d={state.neckPath}
            fill="url(#waterDropGradient)"
            stroke="#bae6fd"
            strokeWidth="1.2"
            strokeOpacity="0.85"
            filter="url(#waterGlow)"
          />
        )}

        {/* Ground Water Pool & Surface Refraction */}
        <g id="ground-pool">
          <line x1="25" y1={groundY} x2={width - 25} y2={groundY} stroke="#38bdf8" strokeWidth="2.5" opacity="0.75" />
          <rect x="25" y={groundY} width={width - 50} height="40" fill="url(#waterDropGradient)" opacity="0.30" rx="6" />
          <line x1="30" y1={groundY + 1} x2={width - 30} y2={groundY + 1} stroke="#ffffff" strokeWidth="1" opacity="0.4" />
        </g>

        {/* ----------------------------------------------------------------- */}
        {/* THE WATER DROPLET SVG */}
        {/* ----------------------------------------------------------------- */}
        {isVisible && (
          <g id="droplet-container" filter="url(#waterGlow)">
            {/* Main Fluid Soft-Body Mesh Path (Cubic Bezier Spline) */}
            <path
              d={state.svgPath}
              fill="url(#waterDropGradient)"
              stroke="#bae6fd"
              strokeWidth="1.6"
              strokeOpacity="0.85"
            />

            {/* Specular Glint Reflection Arc along upper-left shoulder */}
            <path
              d={state.highlightPath}
              fill="#ffffff"
              opacity="0.82"
            />

            {/* Sparkling Apex Highlight near tapered tip */}
            <path
              d={state.apexHighlightPath}
              fill="#ffffff"
              opacity="0.9"
            />

            {/* Bottom Inner Caustic Refraction Glow */}
            <path
              d={state.causticPath}
              fill="#e0f2fe"
              opacity="0.4"
            />
          </g>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* SPLASH & RIPPLE EFFECT (ON IMPACT) */}
        {/* ----------------------------------------------------------------- */}
        {isSplashing && (
          <g id="splash-effect" filter="url(#splashGlow)">
            {/* Concentric Expanding Water Ripples */}
            <ellipse
              cx={x}
              cy={groundY}
              rx={phaseProgress * 85}
              ry={phaseProgress * 22}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={Math.max(3.5 * (1 - phaseProgress), 0.5)}
              opacity={1 - phaseProgress}
            />
            <ellipse
              cx={x}
              cy={groundY}
              rx={phaseProgress * 55}
              ry={phaseProgress * 15}
              fill="none"
              stroke="#7dd3fc"
              strokeWidth={Math.max(2.5 * (1 - phaseProgress), 0.5)}
              opacity={0.85 * (1 - phaseProgress)}
            />

            {/* Flying Splash Droplet Particles */}
            {[
              { angle: -Math.PI * 0.78, dist: 55 },
              { angle: -Math.PI * 0.60, dist: 72 },
              { angle: -Math.PI * 0.48, dist: 78 },
              { angle: -Math.PI * 0.28, dist: 58 },
              { angle: -Math.PI * 0.68, dist: 42 },
              { angle: -Math.PI * 0.38, dist: 46 },
            ].map((bead, i) => {
              const bx = x + Math.cos(bead.angle) * bead.dist * phaseProgress;
              const by = groundY + Math.sin(bead.angle) * bead.dist * phaseProgress - (1 - phaseProgress) * 22;
              const r = Math.max(5.5 * (1 - phaseProgress), 1);

              return (
                <circle
                  key={i}
                  cx={bx}
                  cy={by}
                  r={r}
                  fill="#7dd3fc"
                  opacity={1 - phaseProgress}
                />
              );
            })}
          </g>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* SOFT-BODY MESH & VERTEX OVERLAY (OPTIONAL DEBUG TOGGLE) */}
        {/* ----------------------------------------------------------------- */}
        {config.showMeshOverlay && isFalling && (
          <g id="argonaut-soft-body-mesh" opacity={0.85}>
            {/* Distance constraint spring lines connecting adjacent vertices */}
            {vertices.map((v, i) => {
              const next = vertices[(i + 1) % vertices.length];
              return (
                <line
                  key={`spring-${i}`}
                  x1={v.x + x}
                  y1={v.y + y}
                  x2={next.x + x}
                  y2={next.y + y}
                  stroke="#38bdf8"
                  strokeWidth="1.2"
                  strokeDasharray="2 2"
                />
              );
            })}

            {/* Spokes connecting center to vertices */}
            {vertices.map((v, i) => (
              <line
                key={`spoke-${i}`}
                x1={x}
                y1={y}
                x2={v.x + x}
                y2={v.y + y}
                stroke="#0284c7"
                strokeWidth="0.8"
                opacity={0.35}
              />
            ))}

            {/* Soft-body vertices */}
            {vertices.map((v, i) => (
              <circle
                key={`vert-${i}`}
                cx={v.x + x}
                cy={v.y + y}
                r={2.5}
                fill="#38bdf8"
                stroke="#0f172a"
                strokeWidth="1"
              />
            ))}

            {/* Center of Mass */}
            <circle cx={x} cy={y} r={4} fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
          </g>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* PHYSICS FORCE VECTORS (OPTIONAL DEBUG TOGGLE) */}
        {/* ----------------------------------------------------------------- */}
        {config.showForceVectors && isFalling && (
          <g id="force-vectors">
            {/* Gravity Force (Downward, Amber) */}
            <line
              x1={x + 35}
              y1={y}
              x2={x + 35}
              y2={y + Math.min(fGravity * 0.25, 90)}
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <polygon
              points={`${x + 35},${y + Math.min(fGravity * 0.25, 90) + 7} ${x + 31},${y + Math.min(fGravity * 0.25, 90)} ${x + 39},${y + Math.min(fGravity * 0.25, 90)}`}
              fill="#f59e0b"
            />
            <text x={x + 44} y={y + 35} fill="#f59e0b" fontSize="11" fontFamily="monospace" fontWeight="bold">
              Fg
            </text>

            {/* Aerodynamic Drag Force (Upward, Red) */}
            {fDrag > 2 && (
              <>
                <line
                  x1={x - 35}
                  y1={y}
                  x2={x - 35}
                  y2={y - Math.min(fDrag * 0.25, 90)}
                  stroke="#ef4444"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <polygon
                  points={`${x - 35},${y - Math.min(fDrag * 0.25, 90) - 7} ${x - 39},${y - Math.min(fDrag * 0.25, 90)} ${x - 31},${y - Math.min(fDrag * 0.25, 90)}`}
                  fill="#ef4444"
                />
                <text x={x - 62} y={y - 20} fill="#ef4444" fontSize="11" fontFamily="monospace" fontWeight="bold">
                  Fdrag
                </text>
              </>
            )}

            {/* Net Acceleration Indicator */}
            <text
              x={x + 44}
              y={y}
              fill="#10b981"
              fontSize="10"
              fontFamily="monospace"
            >
              a: {(ay / 350).toFixed(1)} m/s²
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
