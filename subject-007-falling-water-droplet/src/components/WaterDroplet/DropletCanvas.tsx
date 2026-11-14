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
  const { x, y, vy, ay, fGravity, fDrag, lifecycle, splashProgress, vertices } = state;
  const isFalling = lifecycle === 'falling';
  const isSplashing = lifecycle === 'splashing';

  // Ground pool line
  const groundY = height - 40;

  // Airflow stream lines moving upwards relative to falling droplet
  const streamOffsets = [-60, -35, -15, 15, 35, 60];
  const flowSpeed = Math.min(Math.abs(vy) * 0.08, 25);

  return (
    <div className="relative flex items-center justify-center select-none bg-slate-950/90 rounded-3xl border border-slate-800 shadow-2xl shadow-cyan-950/20 overflow-hidden">
      {/* Background Laboratory Height Markers (Ruler) */}
      <div className="absolute left-3 top-0 bottom-0 flex flex-col justify-between py-6 text-[10px] font-mono text-slate-600 pointer-events-none select-none">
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
          {/* Water Radial Gradient for 3D fluid volume */}
          <radialGradient id="waterDropGradient" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.90" />
            <stop offset="85%" stopColor="#0284c7" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0369a1" stopOpacity="0.95" />
          </radialGradient>

          {/* Glow filter */}
          <filter id="waterGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="6" stdDeviation="10" floodOpacity="0.45" floodColor="#0284c7" />
          </filter>

          <filter id="splashGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Height Guide Grid Lines */}
        {[100, 200, 300, 400, 500, 600].map(h => (
          <line
            key={h}
            x1="45"
            y1={h}
            x2={width - 20}
            y2={h}
            stroke="#1e293b"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
        ))}

        {/* Relative Airflow Stream Lines (Flowing Upwards Past Droplet) */}
        {showAirflow && isFalling && Math.abs(vy) > 80 && (
          <g opacity={Math.min(Math.abs(vy) / 600, 0.75)}>
            {streamOffsets.map((dx, i) => {
              const streamX = x + dx;
              const streamY = ((y + (i * 45) - (Date.now() * 0.001 * flowSpeed * 30)) % height + height) % height;
              const len = Math.min(Math.abs(vy) * 0.08, 45);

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

        {/* Faucet / Dropper Nozzle at Top */}
        <g id="spigot-nozzle">
          <path
            d={`M ${x - 18} 0 L ${x - 18} 35 L ${x - 10} 55 L ${x + 10} 55 L ${x + 18} 35 L ${x + 18} 0 Z`}
            fill="#334155"
            stroke="#475569"
            strokeWidth="2"
          />
          <ellipse cx={x} cy="55" rx="10" ry="3.5" fill="#1e293b" />
          {/* Subtle water meniscus inside nozzle */}
          {y > 120 && (
            <ellipse cx={x} cy="55" rx="6" ry="2" fill="#38bdf8" opacity="0.6" />
          )}
        </g>

        {/* Ground Water Pool & Caustic Rim */}
        <g id="ground-pool">
          <line x1="20" y1={groundY} x2={width - 20} y2={groundY} stroke="#0284c7" strokeWidth="2.5" opacity="0.6" />
          <rect x="20" y={groundY} width={width - 40} height="35" fill="url(#waterDropGradient)" opacity="0.25" rx="4" />
        </g>

        {/* ----------------------------------------------------------------- */}
        {/* THE WATER DROPLET SVG */}
        {/* ----------------------------------------------------------------- */}
        {isFalling && (
          <g id="droplet-container" filter="url(#waterGlow)">
            {/* Main Fluid Soft-Body Mesh Path (Cubic Bezier Spline) */}
            <path
              d={state.svgPath}
              fill="url(#waterDropGradient)"
              stroke="#bae6fd"
              strokeWidth="1.2"
              className="transition-all duration-75"
            />

            {/* Specular Glint Reflection Arc along top shoulder */}
            <path
              d={state.highlightPath}
              fill="#ffffff"
              opacity="0.75"
            />

            {/* Bottom Inner Caustic Refraction Glow */}
            <path
              d={state.causticPath}
              fill="#e0f2fe"
              opacity="0.35"
            />
          </g>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* SPLASH & RIPPLE EFFECT (ON IMPACT) */}
        {/* ----------------------------------------------------------------- */}
        {isSplashing && (
          <g id="splash-effect" filter="url(#splashGlow)">
            {/* Expanding Concentric Water Ripples */}
            <ellipse
              cx={x}
              cy={groundY}
              rx={splashProgress * 65}
              ry={splashProgress * 18}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={Math.max(3 * (1 - splashProgress), 0.5)}
              opacity={1 - splashProgress}
            />
            <ellipse
              cx={x}
              cy={groundY}
              rx={splashProgress * 42}
              ry={splashProgress * 12}
              fill="none"
              stroke="#7dd3fc"
              strokeWidth={Math.max(2.5 * (1 - splashProgress), 0.5)}
              opacity={0.8 * (1 - splashProgress)}
            />

            {/* Flying Water Droplet Beads radiating outwards */}
            {[
              { angle: -Math.PI * 0.75, dist: 38 },
              { angle: -Math.PI * 0.55, dist: 52 },
              { angle: -Math.PI * 0.45, dist: 55 },
              { angle: -Math.PI * 0.25, dist: 40 },
              { angle: -Math.PI * 0.65, dist: 30 },
              { angle: -Math.PI * 0.35, dist: 32 },
            ].map((bead, i) => {
              const bx = x + Math.cos(bead.angle) * bead.dist * splashProgress;
              const by = groundY + Math.sin(bead.angle) * bead.dist * splashProgress - (1 - splashProgress) * 15;
              const r = Math.max(4.5 * (1 - splashProgress), 1);

              return (
                <circle
                  key={i}
                  cx={bx}
                  cy={by}
                  r={r}
                  fill="#7dd3fc"
                  opacity={1 - splashProgress}
                />
              );
            })}
          </g>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* SOFT-BODY MESH & VERTEX OVERLAY (ARGONAUT VIDEO TECHNIQUE) */}
        {/* ----------------------------------------------------------------- */}
        {config.showMeshOverlay && isFalling && (
          <g id="argonaut-soft-body-mesh">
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
                  strokeWidth="1.5"
                  opacity="0.8"
                />
              );
            })}

            {/* Spoke lines from Center of Mass to vertices (area conservation links) */}
            {vertices.map((v, i) => (
              <line
                key={`spoke-${i}`}
                x1={x}
                y1={y}
                x2={v.x + x}
                y2={v.y + y}
                stroke="#0284c7"
                strokeWidth="0.8"
                strokeDasharray="2 2"
                opacity="0.5"
              />
            ))}

            {/* 16 Perimeter Vertices */}
            {vertices.map((v, i) => (
              <circle
                key={`vertex-${i}`}
                cx={v.x + x}
                cy={v.y + y}
                r="3.5"
                fill="#38bdf8"
                stroke="#0284c7"
                strokeWidth="1.5"
              />
            ))}

            {/* Center of Mass Point */}
            <circle cx={x} cy={y} r="4" fill="#f59e0b" />
          </g>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* DYNAMIC PHYSICAL FORCE VECTORS */}
        {/* ----------------------------------------------------------------- */}
        {config.showForceVectors && isFalling && (
          <g id="force-vectors">
            {/* 1. Gravity Vector (Amber Downward) */}
            <g id="vec-gravity">
              <line
                x1={x}
                y1={y}
                x2={x}
                y2={y + Math.min(fGravity * 0.45, 60)}
                stroke="#f59e0b"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <polygon
                points={`${x},${y + Math.min(fGravity * 0.45, 60) + 6} ${x - 4},${y + Math.min(fGravity * 0.45, 60)} ${x + 4},${y + Math.min(fGravity * 0.45, 60)}`}
                fill="#f59e0b"
              />
              <text x={x + 10} y={y + 35} fill="#f59e0b" fontSize="11" fontWeight="bold" fontFamily="monospace">
                Fg
              </text>
            </g>

            {/* 2. Aerodynamic Drag Vector (Red Upward pushing against bottom) */}
            {Math.abs(fDrag) > 2 && (
              <g id="vec-drag">
                <line
                  x1={x}
                  y1={y + 15}
                  x2={x}
                  y2={y + 15 - Math.min(fDrag * 0.45, 65)}
                  stroke="#ef4444"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <polygon
                  points={`${x},${y + 15 - Math.min(fDrag * 0.45, 65) - 6} ${x - 4},${y + 15 - Math.min(fDrag * 0.45, 65)} ${x + 4},${y + 15 - Math.min(fDrag * 0.45, 65)}`}
                  fill="#ef4444"
                />
                <text x={x - 38} y={y - 10} fill="#ef4444" fontSize="11" fontWeight="bold" fontFamily="monospace">
                  Fdrag
                </text>
              </g>
            )}

            {/* 3. Net Acceleration Vector (Emerald) */}
            <g id="vec-accel">
              <line
                x1={x + 35}
                y1={y}
                x2={x + 35}
                y2={y + Math.max(Math.min(ay * 0.05, 50), -20)}
                stroke="#10b981"
                strokeWidth="2"
                strokeDasharray="3 2"
              />
              <text x={x + 42} y={y + 15} fill="#10b981" fontSize="10" fontFamily="monospace">
                a: {(ay / 100).toFixed(1)} m/s²
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};
