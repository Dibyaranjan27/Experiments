import React from 'react';
import { DropletPhysicsConfig, DEFAULT_CONFIG } from '../../physics/dropletPhysics';
import { Play, Pause, RotateCcw, Droplets, Sliders, Eye, Sparkles } from '../icons';

interface DropletControlsProps {
  config: DropletPhysicsConfig;
  onChangeConfig: (newConfig: DropletPhysicsConfig) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  onTriggerDrop: () => void;
  isContinuous: boolean;
  onToggleContinuous: () => void;
  timeScale: number;
  onChangeTimeScale: (scale: number) => void;
  showAirflow: boolean;
  onToggleAirflow: () => void;
}

export const DropletControls: React.FC<DropletControlsProps> = ({
  config,
  onChangeConfig,
  isPlaying,
  onTogglePlay,
  onReset,
  onTriggerDrop,
  isContinuous,
  onToggleContinuous,
  timeScale,
  onChangeTimeScale,
  showAirflow,
  onToggleAirflow,
}) => {
  const update = <K extends keyof DropletPhysicsConfig>(key: K, value: DropletPhysicsConfig[K]) => {
    onChangeConfig({
      ...config,
      [key]: value,
    });
  };

  const applyPreset = (presetName: string) => {
    switch (presetName) {
      case 'earth':
        onChangeConfig({
          ...DEFAULT_CONFIG,
          radius: 46,
          gravity: 980,
          airDensity: 1.0,
          dragCoefficient: 0.47,
          surfaceTension: 240,
          showMeshOverlay: false,
          showForceVectors: false,
        });
        break;
      case 'vacuum':
        onChangeConfig({
          ...config,
          airDensity: 0.0,
          dragCoefficient: 0.0,
          gravity: 980,
          showMeshOverlay: false,
          showForceVectors: false,
        });
        break;
      case 'heavy-drag':
        onChangeConfig({
          ...config,
          radius: 54,
          airDensity: 2.2,
          dragCoefficient: 0.85,
          surfaceTension: 160,
          showMeshOverlay: false,
          showForceVectors: false,
        });
        break;
      case 'argonaut':
        onChangeConfig({
          ...config,
          radius: 46,
          airDensity: 1.4,
          surfaceTension: 180,
          showMeshOverlay: true,
          showForceVectors: true,
        });
        break;
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl text-slate-100 flex flex-col gap-5">
      {/* Playback & Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={onTogglePlay}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all shadow-md ${
              isPlaying
                ? 'bg-amber-600 hover:bg-amber-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            onClick={onTriggerDrop}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-700/80 hover:bg-cyan-600 text-white text-sm font-medium transition-all"
            title="Drop single droplet"
          >
            <Droplets className="w-4 h-4 text-cyan-200" />
            Drop Now
          </button>

          <button
            onClick={onReset}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
            title="Reset to top nozzle"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Speed Controls */}
        <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800 text-xs font-mono">
          {[0.25, 0.5, 1.0].map(s => (
            <button
              key={s}
              onClick={() => onChangeTimeScale(s)}
              className={`px-2 py-1 rounded-lg transition-all ${
                timeScale === s ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Preset Buttons */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Physics Presets</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            onClick={() => applyPreset('earth')}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 hover:border-cyan-500 border border-slate-700/70 text-left transition-all"
          >
            <div className="font-semibold text-cyan-300">Earth Atmosphere</div>
            <div className="text-[10px] text-slate-400">Standard raindrop balance</div>
          </button>

          <button
            onClick={() => applyPreset('vacuum')}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 hover:border-cyan-500 border border-slate-700/70 text-left transition-all"
          >
            <div className="font-semibold text-purple-300">Apollo 15 Vacuum</div>
            <div className="text-[10px] text-slate-400">Zero drag, pure g acceleration</div>
          </button>

          <button
            onClick={() => applyPreset('heavy-drag')}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 hover:border-cyan-500 border border-slate-700/70 text-left transition-all"
          >
            <div className="font-semibold text-rose-300">Dense Atmosphere</div>
            <div className="text-[10px] text-slate-400">High drag, flat hamburger bun</div>
          </button>

          <button
            onClick={() => applyPreset('argonaut')}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 hover:border-cyan-500 border border-slate-700/70 text-left transition-all"
          >
            <div className="font-semibold text-emerald-300">Argonaut Soft-Body</div>
            <div className="text-[10px] text-slate-400">Shoelace area & spring mesh</div>
          </button>
        </div>
      </div>

      {/* Parameter Sliders */}
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium border-t border-slate-800 pt-3">
          <Sliders className="w-3.5 h-3.5 text-cyan-400" />
          <span>Physics Environment Parameters</span>
        </div>

        {/* Droplet Radius */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-300">Droplet Radius (R₀)</span>
            <span className="text-cyan-400 font-semibold">{config.radius} px</span>
          </div>
          <input
            type="range"
            min="28"
            max="68"
            step="1"
            value={config.radius}
            onChange={e => update('radius', parseFloat(e.target.value))}
            className="w-full accent-cyan-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
          />
        </div>

        {/* Gravity */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-300">Gravity Acceleration (g)</span>
            <span className="text-amber-400 font-semibold">{config.gravity} px/s²</span>
          </div>
          <input
            type="range"
            min="200"
            max="1800"
            step="50"
            value={config.gravity}
            onChange={e => update('gravity', parseFloat(e.target.value))}
            className="w-full accent-amber-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
          />
        </div>

        {/* Air Density */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-300">Air Density (ρ_air)</span>
            <span className="text-sky-400 font-semibold">{config.airDensity.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0"
            max="2.5"
            step="0.05"
            value={config.airDensity}
            onChange={e => update('airDensity', parseFloat(e.target.value))}
            className="w-full accent-sky-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
          />
        </div>

        {/* Drag Coefficient */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-300">Drag Coefficient (Cd)</span>
            <span className="text-red-400 font-semibold">{config.dragCoefficient.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="1.2"
            step="0.02"
            value={config.dragCoefficient}
            onChange={e => update('dragCoefficient', parseFloat(e.target.value))}
            className="w-full accent-red-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
          />
        </div>

        {/* Surface Tension */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-300">Surface Tension Stiffness (σ)</span>
            <span className="text-teal-400 font-semibold">{config.surfaceTension}</span>
          </div>
          <input
            type="range"
            min="50"
            max="400"
            step="10"
            value={config.surfaceTension}
            onChange={e => update('surfaceTension', parseFloat(e.target.value))}
            className="w-full accent-teal-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
          />
        </div>
      </div>

      {/* Visual Toggles */}
      <div className="flex flex-col gap-2 border-t border-slate-800 pt-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
          <Eye className="w-3.5 h-3.5 text-indigo-400" />
          <span>Visual Display Overlays</span>
        </div>

        <label className="flex items-center justify-between text-xs cursor-pointer p-2 rounded-xl bg-slate-950/40 hover:bg-slate-950/80 transition-all">
          <span className="text-slate-300">Continuous Rain Dripping</span>
          <input
            type="checkbox"
            checked={isContinuous}
            onChange={onToggleContinuous}
            className="rounded accent-cyan-500 w-4 h-4 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between text-xs cursor-pointer p-2 rounded-xl bg-slate-950/40 hover:bg-slate-950/80 transition-all">
          <span className="text-slate-300">Argonaut Soft-Body Mesh ({config.vertexCount} Nodes)</span>
          <input
            type="checkbox"
            checked={config.showMeshOverlay}
            onChange={e => update('showMeshOverlay', e.target.checked)}
            className="rounded accent-emerald-500 w-4 h-4 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between text-xs cursor-pointer p-2 rounded-xl bg-slate-950/40 hover:bg-slate-950/80 transition-all">
          <span className="text-slate-300">Physics Force Vectors (Fg, Fdrag, a)</span>
          <input
            type="checkbox"
            checked={config.showForceVectors}
            onChange={e => update('showForceVectors', e.target.checked)}
            className="rounded accent-amber-500 w-4 h-4 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between text-xs cursor-pointer p-2 rounded-xl bg-slate-950/40 hover:bg-slate-950/80 transition-all">
          <span className="text-slate-300">Airflow Streamlines</span>
          <input
            type="checkbox"
            checked={showAirflow}
            onChange={onToggleAirflow}
            className="rounded accent-sky-500 w-4 h-4 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
};
