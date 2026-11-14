import React from 'react';
import { DropletState, DropletPhysicsConfig } from '../../physics/dropletPhysics';
import { Activity, Wind, ArrowDown, Gauge, Disc, ShieldAlert } from '../icons';

interface PhysicsTelemetryProps {
  state: DropletState;
  config: DropletPhysicsConfig;
}

export const PhysicsTelemetry: React.FC<PhysicsTelemetryProps> = ({ state, config }) => {
  const {
    vy,
    ay,
    fGravity,
    fDrag,
    fNet,
    terminalVelocity,
    aspectRatio,
    weberNumber,
    reynoldsNumber,
    area,
    restArea,
    lifecycle,
  } = state;

  // Scale px/s to human-friendly m/s (approx 350 px = 1 meter)
  const pxToMeters = 1 / 350;
  const speedMps = Math.abs(vy * pxToMeters);
  const terminalSpeedMps = terminalVelocity * pxToMeters;
  const accelMps2 = ay * pxToMeters;
  const gravityMps2 = config.gravity * pxToMeters;

  // Ratio of drag force to gravity force (approaches 1.00 at terminal velocity)
  const dragRatio = fGravity > 0 ? Math.min(Math.max(fDrag / fGravity, 0), 1) : 0;
  const terminalPercent = terminalVelocity > 0 ? Math.min(Math.round((Math.abs(vy) / terminalVelocity) * 100), 100) : 0;

  // Deformation level
  const deformationPct = Math.round((aspectRatio - 1.0) * 100);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl text-slate-100 flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
          <h3 className="text-sm font-semibold tracking-wide uppercase text-slate-300">
            Real-Time Physics Telemetry HUD
          </h3>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-medium ${
            lifecycle === 'falling'
              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
              : lifecycle === 'stretching'
              ? 'bg-sky-950 text-sky-400 border border-sky-800'
              : lifecycle === 'forming'
              ? 'bg-blue-950 text-blue-400 border border-blue-800'
              : lifecycle === 'splashing'
              ? 'bg-amber-950 text-amber-400 border border-amber-800'
              : 'bg-slate-900 text-slate-400 border border-slate-700'
          }`}
        >
          {lifecycle === 'forming'
            ? '1. GATHERING BEAD'
            : lifecycle === 'stretching'
            ? '2. NECK PINCH-OFF'
            : lifecycle === 'falling'
            ? '3. FREE FALL (WOBBLE & DRAG)'
            : lifecycle === 'splashing'
            ? '4. IMPACT SPLASH'
            : '5. NATURAL PAUSE'}
        </span>
      </div>

      {/* Main Velocity & Terminal Gauge */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <Gauge className="w-3.5 h-3.5 text-cyan-400" />
            <span>Velocity (v_y)</span>
          </div>
          <div className="text-2xl font-bold font-mono text-cyan-300">
            {speedMps.toFixed(2)}{' '}
            <span className="text-xs font-normal text-slate-400">m/s</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            {Math.round(vy)} px/s
          </div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <ArrowDown className="w-3.5 h-3.5 text-amber-400" />
            <span>Acceleration (a_y)</span>
          </div>
          <div className="text-2xl font-bold font-mono text-amber-300">
            {accelMps2.toFixed(2)}{' '}
            <span className="text-xs font-normal text-slate-400">m/s²</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            {((ay / (config.gravity || 1)) * 100).toFixed(0)}% of g ({gravityMps2.toFixed(2)} m/s²)
          </div>
        </div>
      </div>

      {/* Terminal Velocity Progress Meter */}
      <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3.5 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-slate-400 flex items-center gap-1.5">
            <Wind className="w-3.5 h-3.5 text-sky-400" />
            Terminal Velocity Proximity
          </span>
          <span className="text-sky-300 font-semibold">{terminalPercent}% (v_t: {terminalSpeedMps.toFixed(2)} m/s)</span>
        </div>
        <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-indigo-500 transition-all duration-75"
            style={{ width: `${terminalPercent}%` }}
          />
        </div>
      </div>

      {/* Dynamic Forces Breakdown */}
      <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3.5 flex flex-col gap-2.5">
        <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
          <span>Forces Balance (F_net = F_g - F_drag)</span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center font-mono">
          <div className="bg-slate-900/80 p-2 rounded-xl border border-amber-900/40">
            <div className="text-[10px] text-amber-400/80">Gravity F_g</div>
            <div className="text-sm font-bold text-amber-300">{fGravity.toFixed(1)}</div>
          </div>
          <div className="bg-slate-900/80 p-2 rounded-xl border border-red-900/40">
            <div className="text-[10px] text-red-400/80">Drag F_drag</div>
            <div className="text-sm font-bold text-red-300">{fDrag.toFixed(1)}</div>
          </div>
          <div className="bg-slate-900/80 p-2 rounded-xl border border-emerald-900/40">
            <div className="text-[10px] text-emerald-400/80">Net F_net</div>
            <div className="text-sm font-bold text-emerald-300">{fNet.toFixed(1)}</div>
          </div>
        </div>

        {/* Drag vs Gravity balance visual bar */}
        <div className="flex flex-col gap-1 mt-1">
          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>Drag vs Weight equilibrium</span>
            <span className="text-slate-200">{(dragRatio * 100).toFixed(1)}%</span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-red-400 transition-all duration-75"
              style={{ width: `${dragRatio * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Aerodynamic Deformation & Fluid Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <Disc className="w-3.5 h-3.5 text-indigo-400" />
            <span>Oblate Aspect (W/H)</span>
          </div>
          <div className="text-xl font-bold font-mono text-indigo-300">
            {aspectRatio.toFixed(2)}x
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            {deformationPct > 0 ? `+${deformationPct}% flattened` : 'Spherical'}
          </div>
        </div>

        <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <ShieldAlert className="w-3.5 h-3.5 text-teal-400" />
            <span>Area Preservation</span>
          </div>
          <div className="text-xl font-bold font-mono text-teal-300">
            {((area / (restArea || 1)) * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            Shoelace formula
          </div>
        </div>
      </div>

      {/* Non-dimensional numbers */}
      <div className="flex items-center justify-between text-xs font-mono px-1 text-slate-400">
        <span>Weber No. (We): <strong className="text-slate-200">{weberNumber.toFixed(2)}</strong></span>
        <span>Reynolds No. (Re): <strong className="text-slate-200">{Math.round(reynoldsNumber)}</strong></span>
      </div>
    </div>
  );
};
