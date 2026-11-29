import React, { useState } from 'react';
import {
  USER_INFO_CENTER,
  USER_INFOGRAPHIC_LEAVES
} from '../../utils/userSvgExtractor';
import { ScaleCalibration } from './types';
const UNDER_LEAF_PATH =
  'M 0 -105 C 18 -90, 28 -68, 26 -46 C 24 -24, 12 -8, 0 -3 C -12 -8, -24 -24, -26 -46 C -28 -68, -18 -90, 0 -105 Z';
import { X, Sliders, Check, RotateCcw, Crosshair, Sparkles } from 'lucide-react';

interface LeafScaleCalibratorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  calibration: ScaleCalibration;
  onApplyCalibration: (newCalibration: ScaleCalibration) => void;
  infoScale?: number;
}

export const LeafScaleCalibratorDrawer: React.FC<LeafScaleCalibratorDrawerProps> = ({
  isOpen,
  onClose,
  calibration,
  onApplyCalibration,
  infoScale = 4.05
}) => {
  const [testScale, setTestScale] = useState<number>(1.0);
  const [leafType, setLeafType] = useState<'behind' | 'front'>('behind');
  const [minScale, setMinScale] = useState<number>(calibration.minScale);
  const [maxScale, setMaxScale] = useState<number>(calibration.maxScale);
  const [showPivot, setShowPivot] = useState<boolean>(true);
  const [appliedNotification, setAppliedNotification] = useState<boolean>(false);

  // Raw bounds of the authentic large leaf TR from leaves.svg
  const rawBounds = USER_INFOGRAPHIC_LEAVES.tr.bounds;
  const rawWidth = rawBounds.width;
  const rawHeight = rawBounds.height;
  const rawReach = Math.hypot(
    USER_INFOGRAPHIC_LEAVES.tr.bounds.maxX - USER_INFO_CENTER.x,
    USER_INFOGRAPHIC_LEAVES.tr.bounds.minY - USER_INFO_CENTER.y
  );

  // Measurements depending on leafType
  const currentPxWidth = leafType === 'behind'
    ? (56 * testScale).toFixed(1)
    : (rawWidth * infoScale * testScale).toFixed(1);

  const currentPxHeight = leafType === 'behind'
    ? (102 * testScale).toFixed(1)
    : (rawHeight * infoScale * testScale).toFixed(1);

  const currentReach = leafType === 'behind'
    ? (105 * testScale).toFixed(1)
    : (rawReach * infoScale * testScale).toFixed(1);

  const handleApply = () => {
    onApplyCalibration({ minScale, maxScale });
    setAppliedNotification(true);
    setTimeout(() => setAppliedNotification(false), 2000);
  };

  const setPreset = (min: number, max: number) => {
    setMinScale(min);
    setMaxScale(max);
    onApplyCalibration({ minScale: min, maxScale: max });
    setAppliedNotification(true);
    setTimeout(() => setAppliedNotification(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity duration-300">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto border-l border-emerald-950/10 animate-in slide-in-from-right duration-300">
        {/* Drawer Header */}
        <div className="p-6 border-b border-emerald-900/10 flex items-center justify-between bg-emerald-900/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-800 text-white flex items-center justify-center shadow-xs">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-emerald-950 leading-tight">
                Leaf Scale Calibrator
              </h3>
              <p className="text-xs text-neutral-500">
                Single Leaf Testing Lab & Bound Calibrator
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* Leaf Switcher: Behind Leaf vs Front Leaf */}
          <div className="flex items-center justify-between bg-neutral-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setLeafType('behind')}
              className={`flex-1 py-1.5 px-3 rounded-lg transition-all ${
                leafType === 'behind'
                  ? 'bg-white text-emerald-900 shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Behind Leaf (Previous Symmetrical)
            </button>
            <button
              onClick={() => setLeafType('front')}
              className={`flex-1 py-1.5 px-3 rounded-lg transition-all ${
                leafType === 'front'
                  ? 'bg-white text-emerald-900 shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Front Leaf (Handcrafted)
            </button>
          </div>

          {/* Live Single Leaf SVG Preview Box */}
          <div className="relative rounded-2xl bg-gradient-to-b from-stone-50 to-neutral-100/80 border border-neutral-200/80 p-4 flex flex-col items-center justify-center min-h-[260px] overflow-hidden shadow-inner">
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white border border-neutral-200 text-emerald-800 shadow-2xs">
                {leafType === 'behind' ? 'Behind Symmetrical Leaf' : 'Front Primary Leaf'}
              </span>
              <button
                onClick={() => setShowPivot(!showPivot)}
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border flex items-center gap-1 transition-all ${
                  showPivot
                    ? 'bg-emerald-100 border-emerald-300 text-emerald-900 font-bold'
                    : 'bg-white border-neutral-200 text-neutral-500'
                }`}
              >
                <Crosshair className="w-3 h-3" /> Pivot Anchor (0,0)
              </button>
            </div>

            <svg
              viewBox="-140 -140 280 280"
              className="w-56 h-56 overflow-visible filter drop-shadow(0 4px 8px rgba(10,35,15,0.18))"
            >
              {/* Origin Grid Axes */}
              {showPivot && (
                <g opacity="0.35">
                  <line x1="-130" y1="0" x2="130" y2="0" stroke="#052e16" strokeDasharray="3 3" strokeWidth="1" />
                  <line x1="0" y1="-130" x2="0" y2="130" stroke="#052e16" strokeDasharray="3 3" strokeWidth="1" />
                  <circle cx="0" cy="0" r="10" stroke="#052e16" fill="none" strokeDasharray="2 2" strokeWidth="0.8" />
                </g>
              )}

              {/* Render Selected Leaf Scaled */}
              {leafType === 'behind' ? (
                // Symmetrical Behind Leaf pointing North from (0, -3) to (0, -105)
                <g
                  transform={`scale(${testScale})`}
                  className="transition-transform duration-100 ease-out"
                >
                  <path
                    d={UNDER_LEAF_PATH}
                    fill="#1B4332"
                    stroke="#ffffff"
                    strokeWidth={2 / testScale}
                  />
                </g>
              ) : (
                // Handcrafted Front Leaf TR
                <g
                  transform={`
                    scale(${infoScale * testScale})
                    translate(${-USER_INFO_CENTER.x}, ${-USER_INFO_CENTER.y})
                  `}
                  className="transition-transform duration-100 ease-out"
                >
                  <path
                    d={USER_INFOGRAPHIC_LEAVES.tr.d}
                    fill="#488543"
                    stroke="#ffffff"
                    strokeWidth={1.5 / (infoScale * testScale)}
                  />
                </g>
              )}

              {/* Pivot Dot At Petiole Center (0, 0) */}
              {showPivot && (
                <g>
                  <circle cx="0" cy="0" r="4.5" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
                  <text x="7" y="3" fontSize="9" fontWeight="bold" fill="#ef4444">
                    Base (0,0)
                  </text>
                </g>
              )}
            </svg>

            {/* Readout Metrics Pill */}
            <div className="w-full mt-2 grid grid-cols-3 gap-2 bg-white/90 backdrop-blur-xs p-2.5 rounded-xl border border-neutral-200 text-center shadow-xs">
              <div>
                <p className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">Scale</p>
                <p className="text-xs font-bold text-emerald-950 font-mono">{testScale.toFixed(2)}x</p>
              </div>
              <div>
                <p className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">Dimensions</p>
                <p className="text-xs font-bold text-emerald-950 font-mono">{currentPxWidth} × {currentPxHeight}px</p>
              </div>
              <div>
                <p className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">Radial Reach</p>
                <p className="text-xs font-bold text-emerald-950 font-mono">{currentReach}px</p>
              </div>
            </div>
          </div>

          {/* Interactive Scale Testing Slider */}
          <div className="space-y-2 bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80">
            <div className="flex items-center justify-between text-xs font-semibold text-neutral-700">
              <span>Interactive Scale Slider:</span>
              <span className="font-mono text-emerald-800 text-sm font-bold">{testScale.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.20"
              max="2.50"
              step="0.01"
              value={testScale}
              onChange={(e) => setTestScale(parseFloat(e.target.value))}
              className="w-full h-2.5 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-emerald-800 focus:outline-none"
            />
            <div className="flex justify-between text-[11px] text-neutral-400 font-mono pt-1">
              <span>0.20x (Min test)</span>
              <span>1.00x (Baseline)</span>
              <span>2.50x (Max test)</span>
            </div>
          </div>

          {/* Preset Calibration Packs */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Calibration Presets
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPreset(0.80, 1.10)}
                className="p-2.5 rounded-xl border border-neutral-200 text-left hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors"
              >
                <p className="text-xs font-bold text-neutral-800">Subtle</p>
                <p className="text-[11px] text-neutral-500 font-mono">0.80x – 1.10x</p>
              </button>
              <button
                onClick={() => setPreset(0.65, 1.15)}
                className="p-2.5 rounded-xl border border-emerald-300 bg-emerald-50/70 text-left hover:border-emerald-600 transition-colors shadow-2xs"
              >
                <p className="text-xs font-bold text-emerald-900 flex items-center justify-between">
                  <span>Balanced</span>
                  <span className="text-[9px] uppercase font-bold bg-emerald-200/70 text-emerald-800 px-1.5 py-0.2 rounded">Default</span>
                </p>
                <p className="text-[11px] text-emerald-700 font-mono">0.65x – 1.15x</p>
              </button>
              <button
                onClick={() => setPreset(0.45, 1.35)}
                className="p-2.5 rounded-xl border border-neutral-200 text-left hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors"
              >
                <p className="text-xs font-bold text-neutral-800">High Dynamic</p>
                <p className="text-[11px] text-neutral-500 font-mono">0.45x – 1.35x</p>
              </button>
              <button
                onClick={() => setPreset(0.30, 1.60)}
                className="p-2.5 rounded-xl border border-neutral-200 text-left hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors"
              >
                <p className="text-xs font-bold text-neutral-800">Extreme</p>
                <p className="text-[11px] text-neutral-500 font-mono">0.30x – 1.60x</p>
              </button>
            </div>
          </div>

          {/* Manual Min/Max Bound Adjusters */}
          <div className="space-y-3 bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Custom Bounds (Used in Infographic)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-neutral-600 font-semibold block mb-1">
                  Min Scale (0% metric)
                </label>
                <input
                  type="number"
                  min="0.10"
                  max="1.00"
                  step="0.05"
                  value={minScale}
                  onChange={(e) => setMinScale(parseFloat(e.target.value) || 0.5)}
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 font-mono text-sm text-neutral-800 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="text-[11px] text-neutral-600 font-semibold block mb-1">
                  Max Scale (100% metric)
                </label>
                <input
                  type="number"
                  min="1.00"
                  max="2.50"
                  step="0.05"
                  value={maxScale}
                  onChange={(e) => setMaxScale(parseFloat(e.target.value) || 1.2)}
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-300 font-mono text-sm text-neutral-800 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-6 border-t border-neutral-100 bg-neutral-50/80 flex items-center justify-between gap-3">
          <button
            onClick={() => {
              setMinScale(0.65);
              setMaxScale(1.15);
              setTestScale(1.0);
              onApplyCalibration({ minScale: 0.65, maxScale: 1.15 });
            }}
            className="flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900 px-3 py-2 rounded-xl hover:bg-neutral-200/60 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>

          <button
            onClick={handleApply}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 text-white font-semibold text-sm hover:bg-emerald-700 active:scale-95 transition-all shadow-sm"
          >
            {appliedNotification ? (
              <>
                <Check className="w-4 h-4 text-emerald-200" />
                <span>Applied to Infographic!</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>Apply to Infographic</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
