import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { LeafData, PlantInfographicProps, AnimationMode, ScaleCalibration } from './types';
import { PRESET_4_LEAVES, getPresetByCount } from '../../utils/presets';
import { ProceduralGrowthCanvas } from './ProceduralGrowthCanvas';
import { AnimationControls } from './AnimationControls';
import { LeafScaleCalibratorDrawer } from './LeafScaleCalibratorDrawer';
import { ChartLeaderLines } from './ChartLeaderLines';
import { getSpatialLeafColumns, SpatialLeafInfo } from '../../utils/leafSpatialLayout';
import { ChevronDown, Sparkles, X, Activity, PieChart, Info } from 'lucide-react';

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function prepareLeafData(raw: LeafData[], sortByValue: boolean): LeafData[] {
  const capped = raw.slice(0, 15);
  if (!sortByValue) return capped;
  return [...capped].sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
}

export const PlantInfographic: React.FC<PlantInfographicProps> = ({
  data: propData,
  title = "Whole Self-Care",
  subtitle = "Roots Behavioral Health takes a unique approach to well-being.\n\nCombining empathy, innovation, personalization, and preventative mental healthcare,\nwe treat the whole individual to help people live happier, healthier, more fulfilling lives.",
  autoPlay = true,
  loop = false,
  playbackSpeed = 1,
  showControls = true,
  sortByValue = true,
  className = "",
  onLeafSelect
}) => {
  const initialData = useMemo(
    () => prepareLeafData(propData || PRESET_4_LEAVES, sortByValue),
    [propData, sortByValue]
  );
  const [leafCount, setLeafCount] = useState<number>(initialData.length);
  const [data, setData] = useState<LeafData[]>(initialData);

  const [progress, setProgress] = useState<number>(autoPlay ? 0 : 1.0);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [speed, setSpeed] = useState<number>(playbackSpeed);
  const [activeLeafId, setActiveLeafId] = useState<string | null>(null);

  // Feature States
  const [animationMode, setAnimationMode] = useState<AnimationMode>('swirl');
  const [dataDrivenSizing, setDataDrivenSizing] = useState<boolean>(true);
  const [calibration, setCalibration] = useState<ScaleCalibration>({
    minScale: 0.65,
    maxScale: 1.15
  });
  const [cardsDrawerMode, setCardsDrawerMode] = useState<boolean>(true);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [isCalibratorOpen, setIsCalibratorOpen] = useState<boolean>(false);
  const [showLeaderLines, setShowLeaderLines] = useState<boolean>(true);

  // DOM Refs for dynamic leader line positioning between plant and cards
  const containerRef = useRef<HTMLDivElement>(null);
  const centerCanvasRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (propData) {
      const prepared = prepareLeafData(propData, sortByValue);
      setData(prepared);
      setLeafCount(prepared.length);
    }
  }, [propData, sortByValue]);

  const handleLeafCountChange = (count: number) => {
    const safe = Math.max(4, Math.min(15, count));
    setLeafCount(safe);
    const newData = prepareLeafData(getPresetByCount(safe), sortByValue);
    setData(newData);
    setActiveLeafId(null);
    setExpandedCardId(null);
  };

  const hoverTimeoutRef = useRef<number | null>(null);

  const handleHoverLeaf = useCallback((id: string | null) => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }

    if (id !== null) {
      setActiveLeafId(id);
      if (onLeafSelect) {
        const selected = data.find(l => l.id === id) || null;
        onLeafSelect(selected);
      }
    } else {
      hoverTimeoutRef.current = window.setTimeout(() => {
        setActiveLeafId(null);
        if (onLeafSelect) {
          onLeafSelect(null);
        }
        hoverTimeoutRef.current = null;
      }, 40);
    }
  }, [data, onLeafSelect]);

  const handleClickLeaf = useCallback((leaf: LeafData) => {
    setActiveLeafId(prev => (prev === leaf.id ? null : leaf.id));
    setExpandedCardId(prev => (prev === leaf.id ? null : leaf.id));
    if (onLeafSelect) {
      onLeafSelect(activeLeafId === leaf.id ? null : leaf);
    }
  }, [activeLeafId, onLeafSelect]);

  // Snappy, organic botanical growth loop (3.5s for central bloom, with explicit 0.5s pause)
  const lastTimeRef = useRef<number | null>(null);
  const totalDuration = animationMode === 'bloom' ? 3.5 : 7.5;

  useEffect(() => {
    if (!isPlaying) {
      lastTimeRef.current = null;
      return;
    }

    let animationFrameId: number;

    const animate = (time: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = time;
      }
      const deltaTime = (time - lastTimeRef.current) / 1000;
      lastTimeRef.current = time;

      setProgress((prev) => {
        const next = prev + (deltaTime / totalDuration) * speed;
        if (next >= 1) {
          if (loop) {
            return 0;
          } else {
            setIsPlaying(false);
            return 1;
          }
        }
        return next;
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isPlaying, speed, loop, totalDuration]);

  const handleTogglePlay = () => {
    if (progress >= 1) {
      setProgress(0);
      setIsPlaying(true);
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleReplay = () => {
    setProgress(0);
    setIsPlaying(true);
  };

  const handleScrub = (val: number) => {
    setProgress(clamp(val, 0, 1));
  };

  const cardOpacity = animationMode === 'swirl'
    ? clamp((progress - 0.80) / 0.16, 0, 1)
    : clamp((progress - 0.28) / 0.40, 0, 1);
  const leaderLineOpacity = showLeaderLines
    ? animationMode === 'swirl'
      ? clamp((progress - 0.84) / 0.14, 0, 1)
      : clamp((progress - 0.32) / 0.35, 0, 1)
    : 0;

  // Group data cards into Left and Right columns evenly and cleanly using spatial layout
  const { leftCards, rightCards } = useMemo(() => {
    return getSpatialLeafColumns(data);
  }, [data]);

  // Selected leaf object for Clean Focus Mode inspector
  const activeSelectedLeaf = data.find(l => l.id === activeLeafId) || null;

  // Drawer Accordion Card renderer
  const renderDrawerCard = (item: { leaf: LeafData; index: number; isLayered: boolean }) => {
    const { leaf, isLayered } = item;
    const isSpotlighted = activeLeafId === leaf.id;
    const isAnyActive = activeLeafId !== null;
    const isDimmed = isAnyActive && !isSpotlighted;
    const isExpanded = expandedCardId === leaf.id;

    return (
      <div
        key={leaf.id}
        ref={(el) => {
          cardRefs.current[leaf.id] = el;
        }}
        onMouseEnter={() => handleHoverLeaf(leaf.id)}
        onMouseLeave={() => handleHoverLeaf(null)}
        onClick={() => handleClickLeaf(leaf)}
        className={`group text-left cursor-pointer transition-colors duration-200 p-3.5 rounded-2xl border ${
          isSpotlighted
            ? 'bg-white shadow-md border-emerald-300 ring-2 ring-emerald-400/30'
            : isDimmed
            ? 'opacity-40 hover:opacity-85 bg-white/60 border-neutral-200/50'
            : 'bg-white/85 hover:bg-white border-neutral-200/80 hover:shadow-xs'
        }`}
      >
        {/* Card Header & Short Label Drawer Handle */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {/* Color Accent Pill */}
            <div
              className="w-3.5 h-3.5 rounded-full shrink-0 shadow-2xs transition-transform group-hover:scale-110"
              style={{ backgroundColor: leaf.color }}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  className="text-base font-bold tracking-tight text-neutral-900 transition-colors"
                  style={{ color: isSpotlighted ? leaf.color : '#1e3d29' }}
                >
                  {leaf.title}
                </h3>
                {isLayered && (
                  <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                    Layered
                  </span>
                )}
              </div>
              {/* Short Label Pill */}
              {leaf.shortLabel && (
                <div className="text-[11px] font-semibold text-neutral-500 mt-0.5 flex items-center gap-1.5">
                  <span>{leaf.shortLabel}</span>
                  {leaf.value !== undefined && (
                    <span className="text-emerald-700 font-mono font-bold">
                      • {leaf.value}%
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Expand / Collapse Chevron */}
            <div
              className={`p-1 rounded-lg text-neutral-400 group-hover:text-neutral-700 transition-transform duration-300 ${
                isExpanded ? 'rotate-180 text-emerald-700' : ''
              }`}
            >
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Drawer Sliding Body */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out ${
            isExpanded ? 'max-h-56 opacity-100 mt-3 pt-2.5 border-t border-neutral-100' : 'max-h-0 opacity-0'
          }`}
        >
          {/* Progress / Value Bar */}
          {leaf.value !== undefined && (
            <div className="mb-2">
              <div className="flex justify-between items-center text-[10px] font-bold text-neutral-500 mb-1">
                <span>Metric Weight</span>
                <span className="font-mono text-emerald-800">{leaf.value}%</span>
              </div>
              <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${leaf.value}%`,
                    backgroundColor: leaf.color
                  }}
                />
              </div>
            </div>
          )}

          {/* Metric Highlight Badge */}
          {leaf.metricLabel && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900 bg-emerald-50/80 px-2.5 py-1 rounded-lg mb-2 border border-emerald-100">
              <Activity className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="truncate">{leaf.metricLabel}</span>
            </div>
          )}

          {/* Full Description */}
          <p className="text-[13px] text-neutral-600 leading-relaxed font-normal">
            {leaf.description}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className={`w-full max-w-5xl mx-auto px-2 sm:px-4 py-4 md:py-12 ${className}`}>
      {/* Header matching authentic reference */}
      <div className="text-center max-w-3xl mx-auto mb-6 md:mb-12">
        <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold tracking-tight text-[#1e3d29] font-sans mb-3 md:mb-4">
          {title}
        </h2>
        <div className="space-y-3 text-neutral-600 text-sm md:text-base leading-relaxed max-w-2xl mx-auto font-normal">
          {subtitle.split('\n\n').map((paragraph, idx) => (
            <p key={idx} className={idx === 0 ? "font-semibold text-neutral-700" : ""}>
              {paragraph}
            </p>
          ))}
        </div>
      </div>

      {/* Main Presentation Area */}
      {cardsDrawerMode ? (
        // MODE 1: 3-Column Layout with Smooth Drawer Accordion Cards & Chart Leader Lines
        <div
          ref={containerRef}
          className="relative flex flex-col lg:flex-row items-center justify-between gap-4 sm:gap-6 lg:gap-8 min-h-[320px] lg:min-h-[380px] my-4 md:my-6"
        >
          {/* Chart Leader Lines Layer with Circle Ends connecting leaves to cards */}
          <ChartLeaderLines
            containerRef={containerRef}
            centerRef={centerCanvasRef}
            cardRefs={cardRefs}
            data={data}
            leftCards={leftCards}
            rightCards={rightCards}
            activeLeafId={activeLeafId}
            onHoverLeaf={handleHoverLeaf}
            onClickLeaf={handleClickLeaf}
            visible={showLeaderLines}
            opacity={leaderLineOpacity}
            dataDrivenSizing={dataDrivenSizing}
            calibration={calibration}
          />

          {/* Left Column (after plant on mobile, left on desktop) */}
          <div
            className="order-2 lg:order-none w-full lg:w-[310px] flex flex-col justify-center gap-3 md:gap-5 py-1 md:py-2 transition-opacity duration-500 relative z-10"
            style={{ opacity: cardOpacity }}
          >
            {leftCards.map((item: SpatialLeafInfo) => renderDrawerCard(item))}
          </div>

          {/* Center Canvas (320x320, scaled cleanly on narrow <360px mobile) */}
          <div
            ref={centerCanvasRef}
            className="order-1 lg:order-none relative flex items-center justify-center shrink-0 w-[320px] h-[320px] scale-[0.84] sm:scale-100 origin-center z-10"
          >
            <ProceduralGrowthCanvas
              data={data}
              progress={progress}
              width={320}
              height={320}
              activeLeafId={activeLeafId}
              onHoverLeaf={handleHoverLeaf}
              onClickLeaf={handleClickLeaf}
              animationMode={animationMode}
              dataDrivenSizing={dataDrivenSizing}
              calibration={calibration}
            />
          </div>

          {/* Right Column (after left column on mobile, right on desktop) */}
          <div
            className="order-3 lg:order-none w-full lg:w-[310px] flex flex-col justify-center gap-3 md:gap-5 py-1 md:py-2 transition-opacity duration-500 relative z-10"
            style={{ opacity: cardOpacity }}
          >
            {rightCards.map((item: SpatialLeafInfo) => renderDrawerCard(item))}
          </div>
        </div>
      ) : (
        // MODE 2: Clean Focus Mode (Canvas Centered, Left Prompt, Right Slide-Out Detail Card)
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4 sm:gap-6 lg:gap-8 min-h-[320px] lg:min-h-[380px] my-4 md:my-6">
          {/* Left: Interactive Guidance Prompt (shown after inspector on mobile) */}
          <div
            className="order-3 lg:order-none w-full lg:w-[280px] p-5 rounded-3xl bg-emerald-50/60 border border-emerald-100 transition-opacity duration-500"
            style={{ opacity: cardOpacity }}
          >
            <div className="flex items-center gap-2 mb-2 text-emerald-900 font-bold text-sm">
              <Sparkles className="w-4 h-4 text-emerald-700" />
              <span>Interactive Leaf Graphic</span>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Click any leaf in the center rosette to open its full intelligence card and data breakdown.
            </p>
            {dataDrivenSizing && (
              <div className="mt-3 pt-3 border-t border-emerald-200/60 flex items-center gap-2 text-[11px] font-semibold text-emerald-800">
                <PieChart className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>Leaves are proportionally scaled by data weight</span>
              </div>
            )}
          </div>

          {/* Center Canvas (320x320, scaled cleanly on narrow mobile) */}
          <div className="order-1 lg:order-none relative flex items-center justify-center shrink-0 w-[320px] h-[320px] scale-[0.84] sm:scale-100 origin-center">
            <ProceduralGrowthCanvas
              data={data}
              progress={progress}
              width={320}
              height={320}
              activeLeafId={activeLeafId}
              onHoverLeaf={handleHoverLeaf}
              onClickLeaf={handleClickLeaf}
              animationMode={animationMode}
              dataDrivenSizing={dataDrivenSizing}
              calibration={calibration}
            />
          </div>

          {/* Right: Floating Selected Leaf Drawer Card */}
          <div
            className="order-2 lg:order-none w-full lg:w-[300px] transition-opacity duration-500 min-h-[180px] lg:min-h-[220px] flex items-center"
            style={{ opacity: cardOpacity }}
          >
            {activeSelectedLeaf ? (
              <div className="w-full p-5 rounded-3xl bg-white border border-emerald-200 shadow-xl shadow-emerald-950/5 animate-in fade-in slide-in-from-right duration-300">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-100 mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full shadow-2xs"
                      style={{ backgroundColor: activeSelectedLeaf.color }}
                    />
                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                      Leaf Insight
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveLeafId(null)}
                    className="p-1 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h3
                  className="text-xl font-bold tracking-tight mb-1"
                  style={{ color: activeSelectedLeaf.color }}
                >
                  {activeSelectedLeaf.title}
                </h3>
                {activeSelectedLeaf.shortLabel && (
                  <p className="text-xs font-semibold text-neutral-500 mb-3">
                    {activeSelectedLeaf.shortLabel}
                  </p>
                )}

                {activeSelectedLeaf.value !== undefined && (
                  <div className="mb-3 bg-neutral-50 p-2.5 rounded-xl border border-neutral-100">
                    <div className="flex justify-between items-center text-xs font-bold text-neutral-600 mb-1">
                      <span>Proportional Share</span>
                      <span className="font-mono text-emerald-800 font-extrabold">{activeSelectedLeaf.value}%</span>
                    </div>
                    <div className="w-full h-2 bg-neutral-200 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${activeSelectedLeaf.value}%`,
                          backgroundColor: activeSelectedLeaf.color
                        }}
                      />
                    </div>
                  </div>
                )}

                {activeSelectedLeaf.metricLabel && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 px-3 py-1.5 rounded-xl mb-3 border border-emerald-100">
                    <Activity className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{activeSelectedLeaf.metricLabel}</span>
                  </div>
                )}

                <p className="text-xs text-neutral-600 leading-relaxed font-normal">
                  {activeSelectedLeaf.description}
                </p>
              </div>
            ) : (
              <div className="w-full p-6 rounded-3xl border border-dashed border-neutral-300 text-center text-neutral-400">
                <Info className="w-6 h-6 mx-auto mb-2 text-neutral-300" />
                <p className="text-xs font-semibold">No leaf selected</p>
                <p className="text-[11px] text-neutral-400 mt-1">
                  Click or hover any leaf on the plant to reveal its intelligence drawer
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Control Bar */}
      {showControls && (
        <AnimationControls
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          onReplay={handleReplay}
          progress={progress}
          onScrub={handleScrub}
          leafCount={leafCount}
          onChangeLeafCount={handleLeafCountChange}
          speed={speed}
          onChangeSpeed={setSpeed}
          animationMode={animationMode}
          onChangeAnimationMode={setAnimationMode}
          dataDrivenSizing={dataDrivenSizing}
          onToggleDataDrivenSizing={() => setDataDrivenSizing(prev => !prev)}
          cardsDrawerMode={cardsDrawerMode}
          onToggleCardsDrawerMode={() => setCardsDrawerMode(prev => !prev)}
          showLeaderLines={showLeaderLines}
          onToggleLeaderLines={() => setShowLeaderLines(prev => !prev)}
          onOpenCalibrator={() => setIsCalibratorOpen(true)}
        />
      )}

      {/* Single Leaf Scale Calibrator Drawer */}
      <LeafScaleCalibratorDrawer
        isOpen={isCalibratorOpen}
        onClose={() => setIsCalibratorOpen(false)}
        calibration={calibration}
        onApplyCalibration={(newCal) => setCalibration(newCal)}
      />
    </div>
  );
};
