import React from 'react';
import { Play, Pause, RotateCcw, Sprout, Trees, Wind, Orbit, Flower2 } from 'lucide-react';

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
  onChangeSpeed
}) => {
  const stages = [
    { label: 'Sprout', progress: 0.10, icon: Sprout },
    { label: 'Mature Tree', progress: 0.40, icon: Trees },
    { label: 'Falling Sway', progress: 0.58, icon: Wind },
    { label: 'Clockwise Swirl', progress: 0.76, icon: Orbit },
    { label: 'Flower Graphic', progress: 1.0, icon: Flower2 },
  ];

  const presetCounts = [4, 5, 6, 8];

  return (
    <div className="w-full max-w-4xl mx-auto mt-10 p-4 md:p-6 rounded-3xl bg-white/80 backdrop-blur-md border border-neutral-200/80 shadow-lg shadow-emerald-950/5">
      {/* Top Row: Playback Buttons & Phase Jumps */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-100">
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
            title="Replay from seed"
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
        <div className="flex items-center gap-1.5 overflow-x-auto py-1">
          {stages.map(stage => {
            const Icon = stage.icon;
            const isCurrent = Math.abs(progress - stage.progress) < 0.12 || (stage.progress === 1.0 && progress >= 0.88);

            return (
              <button
                key={stage.label}
                onClick={() => onScrub(stage.progress)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  isCurrent
                    ? 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-600/30 font-semibold'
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

      {/* Middle Row: Continuous Timeline Scrubber */}
      <div className="py-4">
        <div className="flex items-center justify-between text-xs font-medium text-neutral-500 mb-1.5">
          <span>Life Cycle Timeline (Sprout $\to$ Tree $\to$ Falling Leaf Sway $\to$ Clockwise Swirl $\to$ Flower)</span>
          <span className="font-mono text-emerald-800 font-semibold">{Math.round(progress * 100)}%</span>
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

      {/* Bottom Row: Dynamic Leaves Count Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-neutral-100 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-neutral-600">Leaves in Infographic:</span>
          <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-xl">
            {presetCounts.map(count => (
              <button
                key={count}
                onClick={() => onChangeLeafCount(count)}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  leafCount === count
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {count} Leaves {count > 4 ? '(Corner Petals)' : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="text-neutral-400 text-[11px]">
          Hover or click on leaves to spotlight data
        </div>
      </div>
    </div>
  );
};
