import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LeafData, PlantInfographicProps } from './types';
import { PRESET_4_LEAVES, getPresetByCount } from '../../utils/presets';
import { ProceduralGrowthCanvas } from './ProceduralGrowthCanvas';
import { DataCardGroup } from './DataCardGroup';
import { AnimationControls } from './AnimationControls';
import { clamp } from '../../utils/proceduralCurves';

export const PlantInfographic: React.FC<PlantInfographicProps> = ({
  data: propData,
  title = "Whole Self-Care",
  subtitle = "Roots Behavioral Health takes a unique approach to well-being.\n\nCombining empathy, innovation, personalization, and preventative mental healthcare, we treat the whole individual to help people live happier, healthier, more fulfilling lives.",
  autoPlay = true,
  loop = false,
  playbackSpeed = 1,
  showControls = true,
  className = "",
  onLeafSelect
}) => {
  const [leafCount, setLeafCount] = useState<number>(propData ? propData.length : 4);
  const [data, setData] = useState<LeafData[]>(propData || PRESET_4_LEAVES);

  const [progress, setProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [speed, setSpeed] = useState<number>(playbackSpeed);
  const [activeLeafId, setActiveLeafId] = useState<string | null>(null);

  // When external data changes, update state
  useEffect(() => {
    if (propData) {
      setData(propData);
      setLeafCount(propData.length);
    }
  }, [propData]);

  // Handle changing leaf count dynamically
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
  const totalDuration = 6.0; // 6 seconds for full botanical lifecycle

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

  // Card opacity smoothly fades in during phase 4 (progress 0.8 -> 1.0)
  const cardOpacity = clamp((progress - 0.78) / 0.22, 0, 1);

  return (
    <div className={`w-full max-w-6xl mx-auto px-4 py-8 md:py-16 ${className}`}>
      {/* Botanical Header */}
      <div className="text-center max-w-3xl mx-auto mb-10 md:mb-14">
        <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-emerald-950 font-sans mb-5">
          {title}
        </h2>
        <div className="space-y-3 text-neutral-600 text-sm md:text-base leading-relaxed max-w-2xl mx-auto font-normal">
          {subtitle.split('\n\n').map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      </div>

      {/* Main Interactive Stage */}
      <div className="relative min-h-[520px] flex items-center justify-center">
        {/* Procedural Canvas Layer */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-auto z-10">
          <ProceduralGrowthCanvas
            data={data}
            progress={progress}
            width={540}
            height={520}
            activeLeafId={activeLeafId}
            onHoverLeaf={handleHoverLeaf}
            onClickLeaf={handleClickLeaf}
          />
        </div>

        {/* Flanking Data Cards Layer (Left and Right) */}
        <div className="relative w-full z-20 pointer-events-none">
          <DataCardGroup
            data={data}
            activeLeafId={activeLeafId}
            onHoverLeaf={handleHoverLeaf}
            onClickLeaf={handleClickLeaf}
            opacity={cardOpacity}
          />
        </div>
      </div>

      {/* Control Bar (Replay, Scrub, Leaf count test) */}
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
