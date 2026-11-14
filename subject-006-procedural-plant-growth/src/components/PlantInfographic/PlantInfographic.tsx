import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LeafData, PlantInfographicProps } from './types';
import { PRESET_4_LEAVES, getPresetByCount } from '../../utils/presets';
import { ProceduralGrowthCanvas } from './ProceduralGrowthCanvas';
import { AnimationControls } from './AnimationControls';
import { getTwoLayerRosetteLayout, LeafPosition } from '../../utils/leafGeometry';
import { clamp } from '../../utils/proceduralCurves';

export const PlantInfographic: React.FC<PlantInfographicProps> = ({
  data: propData,
  title = "Whole Self-Care",
  subtitle = "Roots Behavioral Health takes a unique approach to well-being.\n\nCombining empathy, innovation, personalization, and preventative mental healthcare,\nwe treat the whole individual to help people live happier, healthier, more fulfilling lives.",
  autoPlay = true,
  loop = false,
  playbackSpeed = 1,
  showControls = true,
  className = "",
  onLeafSelect
}) => {
  const [leafCount, setLeafCount] = useState<number>(propData ? propData.length : 4);
  const [data, setData] = useState<LeafData[]>(propData || PRESET_4_LEAVES);

  const [progress, setProgress] = useState<number>(autoPlay ? 0 : 1.0);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [speed, setSpeed] = useState<number>(playbackSpeed);
  const [activeLeafId, setActiveLeafId] = useState<string | null>(null);

  useEffect(() => {
    if (propData) {
      setData(propData);
      setLeafCount(propData.length);
    }
  }, [propData]);

  const handleLeafCountChange = (count: number) => {
    setLeafCount(count);
    const newData = getPresetByCount(count);
    setData(newData);
    setActiveLeafId(null);
  };

  const handleHoverLeaf = useCallback((id: string | null) => {
    setActiveLeafId(id);
    if (onLeafSelect) {
      const selected = data.find(l => l.id === id) || null;
      onLeafSelect(selected);
    }
  }, [data, onLeafSelect]);

  const handleClickLeaf = useCallback((leaf: LeafData) => {
    setActiveLeafId(prev => (prev === leaf.id ? null : leaf.id));
    if (onLeafSelect) {
      onLeafSelect(activeLeafId === leaf.id ? null : leaf);
    }
  }, [activeLeafId, onLeafSelect]);

  // Animation RAF loop
  const lastTimeRef = useRef<number | null>(null);
  const totalDuration = 7.5;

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
  }, [isPlaying, speed, loop]);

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

  const cardOpacity = clamp((progress - 0.70) / 0.30, 0, 1);

  // Group data cards into Left and Right columns
  const positions: LeafPosition[] = getTwoLayerRosetteLayout(data.length, 0, 0);
  const leftCards: Array<{ leaf: LeafData; index: number; pos: LeafPosition }> = [];
  const rightCards: Array<{ leaf: LeafData; index: number; pos: LeafPosition }> = [];

  if (data.length === 4) {
    // Exact reference mapping:
    // Left: Empathy (TL, index 3), Prevention (BL, index 2)
    // Right: Innovation (TR, index 0), Personalization (BR, index 1)
    leftCards.push(
      { leaf: data[3], index: 3, pos: positions[3] },
      { leaf: data[2], index: 2, pos: positions[2] }
    );
    rightCards.push(
      { leaf: data[0], index: 0, pos: positions[0] },
      { leaf: data[1], index: 1, pos: positions[1] }
    );
  } else {
    data.forEach((leaf, i) => {
      const pos = positions[i];
      if (!pos) return;
      if (pos.side === 'left') {
        leftCards.push({ leaf, index: i, pos });
      } else {
        rightCards.push({ leaf, index: i, pos });
      }
    });
  }

  const renderCard = (item: { leaf: LeafData; index: number; pos: LeafPosition }) => {
    const { leaf, pos } = item;
    const isActive = activeLeafId === leaf.id;
    const isAnyActive = activeLeafId !== null;
    const isDimmed = isAnyActive && !isActive;

    return (
      <div
        key={leaf.id}
        onMouseEnter={() => handleHoverLeaf(leaf.id)}
        onMouseLeave={() => handleHoverLeaf(null)}
        onClick={() => handleClickLeaf(leaf)}
        className={`group text-left cursor-pointer transition-all duration-300 ease-out py-2 px-3 rounded-xl ${
          isActive
            ? 'bg-emerald-50/90 shadow-sm ring-1 ring-emerald-400/40 translate-x-1'
            : isDimmed
            ? 'opacity-35 hover:opacity-75'
            : 'hover:bg-neutral-50/80'
        }`}
      >
        <div className="flex items-center gap-2 mb-1.5">
          <h3
            className="text-xl md:text-2xl font-bold tracking-tight transition-colors duration-200"
            style={{ color: isActive ? leaf.color : '#1e3d29' }}
          >
            {leaf.title}
          </h3>
          {pos.isPetal && (
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
              Layered Leaf
            </span>
          )}
        </div>

        <p className="text-[14px] md:text-[15px] text-neutral-600 leading-relaxed font-normal max-w-[280px]">
          {leaf.description}
        </p>
      </div>
    );
  };

  return (
    <div className={`w-full max-w-5xl mx-auto px-4 py-8 md:py-14 ${className}`}>
      {/* Header matching reference */}
      <div className="text-center max-w-3xl mx-auto mb-10 md:mb-14">
        <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-[#1e3d29] font-sans mb-5">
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

      {/* 3-Column Layout: Left Cards | Center Plant/Leaf Graphic | Right Cards */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-8 min-h-[360px] my-6">
        {/* Left Column (Empathy & Prevention) */}
        <div
          className="w-full lg:w-[310px] flex flex-col justify-between gap-8 md:gap-14 py-2 transition-opacity duration-500"
          style={{ opacity: cardOpacity }}
        >
          {leftCards.map(item => renderCard(item))}
        </div>

        {/* Center Canvas (320x320) */}
        <div className="relative flex items-center justify-center shrink-0 w-[320px] h-[320px]">
          <ProceduralGrowthCanvas
            data={data}
            progress={progress}
            width={320}
            height={320}
            activeLeafId={activeLeafId}
            onHoverLeaf={handleHoverLeaf}
            onClickLeaf={handleClickLeaf}
          />
        </div>

        {/* Right Column (Innovation & Personalization) */}
        <div
          className="w-full lg:w-[310px] flex flex-col justify-between gap-8 md:gap-14 py-2 transition-opacity duration-500"
          style={{ opacity: cardOpacity }}
        >
          {rightCards.map(item => renderCard(item))}
        </div>
      </div>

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
        />
      )}
    </div>
  );
};
