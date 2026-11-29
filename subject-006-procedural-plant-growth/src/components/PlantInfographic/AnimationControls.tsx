import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Sprout,
  Trees,
  Wind,
  Orbit,
  Flower2,
  Sliders,
  Sparkles,
  PieChart,
  LayoutTemplate,
  Layers,
  GitCommit
} from 'lucide-react';
import { AnimationMode } from './types';

interface AnimationControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReplay: () => void;
  progress: number;
  onScrub: (value: number) => void;
  leafCount: number;
  onChangeLeafCount: (count: number) => void;
  speed: number;
  onChangeSpeed: (speed: number) => void;
  animationMode: AnimationMode;
  onChangeAnimationMode: (mode: AnimationMode) => void;
  dataDrivenSizing: boolean;
  onToggleDataDrivenSizing: () => void;
  cardsDrawerMode: boolean;
  onToggleCardsDrawerMode: () => void;
  showLeaderLines?: boolean;
  onToggleLeaderLines?: () => void;
  onOpenCalibrator: () => void;
}

export const AnimationControls: React.FC<AnimationControlsProps> = ({
  isPlaying,
  onTogglePlay,
  onReplay,
  progress,
  onScrub,
  leafCount,
  onChangeLeafCount,
  speed,
  onChangeSpeed,
  animationMode,
  onChangeAnimationMode,
  dataDrivenSizing,
  onToggleDataDrivenSizing,
  cardsDrawerMode,
  onToggleCardsDrawerMode,
  showLeaderLines = true,
  onToggleLeaderLines,
  onOpenCalibrator
}) => {
  const swirlStages = [
    { label: 'Droplet', progress: 0.08, icon: Sprout },
    { label: 'Plant Growth', progress: 0.42, icon: Trees },
    { label: 'Wind Vortex', progress: 0.68, icon: Wind },
    { label: 'Leaf Bloom', progress: 1.0, icon: Flower2 },
  ];

  const bloomStages = [
    { label: '4 Front Leaves', progress: 0.31, icon: Sparkles },
    { label: '0.5s Pause', progress: 0.38, icon: Layers },
    { label: 'Secondary Leaves', progress: 0.65, icon: Flower2 },
    { label: 'Complete Graphic', progress: 1.0, icon: Flower2 },
  ];

  const currentStages = animationMode === 'bloom' ? bloomStages : swirlStages;
  const presetCounts = [4, 5, 6, 8, 10, 12];

  return (
    <div className="w-full max-w-4xl mx-auto mt-8 sm:mt-10 p-4 sm:p-5 md:p-7 rounded-3xl bg-white/85 backdrop-blur-md border border-neutral-200/90 shadow-xl shadow-emerald-950/5 space-y-5">
      {/* Top Bar: Animation Engine Selector & Feature Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-100">
        {/* Dual Animation Switcher */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Animation:
          </span>
          <div className="flex flex-wrap items-center bg-neutral-100/90 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => onChangeAnimationMode('bloom')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                animationMode === 'bloom'
                  ? 'bg-emerald-800 text-white shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Center Bloom</span>
            </button>
            <button
              onClick={() => onChangeAnimationMode('swirl')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                animationMode === 'swirl'
                  ? 'bg-emerald-800 text-white shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Orbit className="w-3.5 h-3.5 shrink-0" />
              <span>Tree & Swirl</span>
            </button>
          </div>
        </div>

        {/* Feature Switches: Data-Driven Sizing, Card Drawer Mode, Calibrator Drawer */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Data-Driven Sizing Toggle */}
          <button
            onClick={onToggleDataDrivenSizing}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-medium transition-all ${
              dataDrivenSizing
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
            }`}
            title="Toggle data-driven proportional leaf scale based on metric percentages"
          >
            <PieChart className="w-3.5 h-3.5 text-emerald-700" />
            <span>Data-Driven Sizing: {dataDrivenSizing ? 'ON (%)' : 'OFF (Uniform)'}</span>
          </button>

          {/* Cards Drawer Mode Toggle */}
          <button
            onClick={onToggleCardsDrawerMode}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-medium transition-all ${
              cardsDrawerMode
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100'
            }`}
            title="Toggle between drawer accordion cards and clean focus view"
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-emerald-700" />
            <span>Cards: {cardsDrawerMode ? 'Drawers' : 'Focus Mode'}</span>
          </button>

          {/* Chart Leader Lines Toggle */}
          {onToggleLeaderLines && (
            <button
              onClick={onToggleLeaderLines}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-medium transition-all ${
                showLeaderLines
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                  : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100'
              }`}
              title="Toggle chart callout lines with circle ends connecting leaves to cards"
            >
              <GitCommit className="w-3.5 h-3.5 text-emerald-700" />
              <span>Lines: {showLeaderLines ? 'ON' : 'OFF'}</span>
            </button>
          )}

          {/* Scale Calibrator Drawer Button */}
          <button
            onClick={onOpenCalibrator}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold hover:bg-amber-100 active:scale-95 transition-all shadow-2xs"
            title="Open single leaf scale tester and min/max bound calibrator"
          >
            <Sliders className="w-3.5 h-3.5 text-amber-700" />
            <span>Calibrator Tool</span>
          </button>
        </div>
      </div>

      {/* Row 2: Playback Controls & Milestone Jumps */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {/* Play/Pause Button */}
          <button
            onClick={onTogglePlay}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 text-white font-medium text-sm hover:bg-emerald-700 active:scale-95 transition-all shadow-sm"
            title={isPlaying ? 'Pause animation' : 'Play animation'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          {/* Replay Button */}
          <button
            onClick={onReplay}
            className="p-2 rounded-xl bg-neutral-100 text-neutral-700 hover:bg-neutral-200 active:scale-95 transition-all"
            title="Replay from beginning"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Speed Toggle */}
          <div className="hidden sm:flex items-center bg-neutral-100 rounded-xl p-0.5 text-xs font-semibold text-neutral-600">
            {[0.5, 1, 1.5, 2].map(s => (
              <button
                key={s}
                onClick={() => onChangeSpeed(s)}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  speed === s ? 'bg-white text-emerald-800 shadow-xs' : 'hover:text-neutral-900'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        {/* Phase Jump Stepper */}
        <div className="flex flex-wrap items-center gap-1.5 py-1">
          {currentStages.map(stage => {
            const Icon = stage.icon;
            const isCurrent = Math.abs(progress - stage.progress) < 0.12 || (stage.progress === 1.0 && progress >= 0.88);

            return (
              <button
                key={stage.label}
                onClick={() => onScrub(stage.progress)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                  isCurrent
                    ? 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-600/30 font-semibold shadow-2xs'
                    : 'bg-neutral-50 text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{stage.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 3: Continuous Timeline Scrubber */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
          <span>
            {animationMode === 'bloom'
              ? 'Bloom Timeline: 4 Front Leaves → 0.5s Pause → Secondary Leaves Bloom'
              : 'Swirl Timeline: Sprout → Mature Tree → Falling Flutter → Vortex Swirl → Infographic'}
          </span>
          <span className="font-mono text-emerald-800 font-bold">{Math.round(progress * 100)}%</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.005"
          value={progress}
          onChange={(e) => onScrub(parseFloat(e.target.value))}
          className="w-full h-2 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-emerald-700 focus:outline-none"
        />
      </div>

      {/* Row 4: Dynamic Leaves Count Selector & Custom Input Box */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-neutral-100 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-semibold text-neutral-600">Leaves Count:</span>
          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center gap-1 bg-neutral-100 p-1 rounded-xl max-w-full">
            {presetCounts.map(count => (
              <button
                key={count}
                onClick={() => onChangeLeafCount(count)}
                className={`px-2 sm:px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  leafCount === count
                    ? 'bg-white text-emerald-900 shadow-xs font-bold'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {count}L
              </button>
            ))}
          </div>

          {/* Direct Custom Leaf Count Input */}
          <div className="flex items-center gap-1.5 bg-emerald-50/90 px-2.5 py-1 rounded-xl border border-emerald-200">
            <span className="font-bold text-emerald-900 text-[11px]">Custom:</span>
            <input
              type="number"
              min={4}
              max={15}
              value={leafCount}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val)) {
                  onChangeLeafCount(Math.max(4, Math.min(15, val)));
                }
              }}
              className="w-12 px-1.5 py-0.5 rounded-md bg-white border border-emerald-300 font-mono text-center font-bold text-xs text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              placeholder="10"
            />
            <span className="text-[11px] text-emerald-700 font-medium">leaves</span>
          </div>
        </div>

        <div className="text-neutral-400 text-[11px]">
          Scale up from center to original look • Click leaf to inspect
        </div>
      </div>
    </div>
  );
};
