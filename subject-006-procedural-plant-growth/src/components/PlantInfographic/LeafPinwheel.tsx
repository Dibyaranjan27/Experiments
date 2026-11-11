import React, { useMemo } from 'react';
import { LeafData } from './types';
import { createQuadrantLeafPath, getTwoLayerRosetteLayout, LeafPosition } from '../../utils/leafGeometry';

interface LeafPinwheelProps {
  data: LeafData[];
  activeLeafId: string | null;
  onHoverLeaf: (id: string | null) => void;
  onClickLeaf: (leaf: LeafData) => void;
  scale?: number;
  opacity?: number;
}

export const LeafPinwheel: React.FC<LeafPinwheelProps> = ({
  data,
  activeLeafId,
  onHoverLeaf,
  onClickLeaf,
  scale = 1,
  opacity = 1
}) => {
  const count = data.length;
  const viewBoxSize = 420;
  const center = viewBoxSize / 2;

  // Blade dimensions matching reference image proportions
  const bladeSize = 100;
  const crossGap = 12;

  const positions: LeafPosition[] = useMemo(() => {
    return getTwoLayerRosetteLayout(count, center, center, bladeSize, crossGap);
  }, [count, center, bladeSize, crossGap]);

  const quadrantPath = useMemo(() => {
    return createQuadrantLeafPath(bladeSize, crossGap);
  }, [bladeSize, crossGap]);

  // Sort draw order so BEHIND leaves are rendered first, FRONT leaves on top,
  // and ACTIVE leaf is rendered last (highest z-order)
  const sortedIndices = useMemo(() => {
    return data.map((_, i) => i).sort((a, b) => {
      const posA = positions[a];
      const posB = positions[b];
      const isAActive = activeLeafId === data[a].id;
      const isBActive = activeLeafId === data[b].id;

      if (isAActive) return 1;
      if (isBActive) return -1;
      return (posA?.layerIndex || 0) - (posB?.layerIndex || 0);
    });
  }, [data, positions, activeLeafId]);

  return (
    <div
      className="relative flex items-center justify-center transition-all duration-700 ease-out select-none"
      style={{
        width: `${viewBoxSize}px`,
        height: `${viewBoxSize}px`,
        transform: `scale(${scale})`,
        opacity
      }}
    >
      <svg
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        className="w-full h-full overflow-visible drop-shadow-sm"
      >
        <defs>
          {/* Subtle soft shadow filter for active and behind leaves */}
          <filter id="leaf-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodOpacity="0.25" floodColor="#142b17" />
          </filter>
          <filter id="behind-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="4" floodOpacity="0.18" floodColor="#142b17" />
          </filter>
        </defs>

        {/* Dynamic Leaves Group */}
        <g className="leaf-pie-chart">
          {sortedIndices.map(index => {
            const leaf = data[index];
            const pos = positions[index];
            if (!leaf || !pos) return null;

            const isActive = activeLeafId === leaf.id;
            const isAnyActive = activeLeafId !== null;
            const isDimmed = isAnyActive && !isActive;

            // Behind leaves are slightly darker and scaled down unless active
            const currentScale = isActive
              ? (pos.isBehind ? 1.08 : 1.06)
              : isDimmed
              ? pos.scale * 0.94
              : pos.scale;

            const currentOpacity = isDimmed ? 0.35 : 1;

            return (
              <g
                key={leaf.id}
                id={`leaf-${leaf.id}`}
                className="cursor-pointer transition-all duration-300 ease-out"
                style={{
                  transformOrigin: `${center}px ${center}px`,
                  opacity: currentOpacity,
                  filter: isActive ? 'url(#leaf-shadow)' : pos.isBehind ? 'url(#behind-shadow)' : 'none'
                }}
                onMouseEnter={() => onHoverLeaf(leaf.id)}
                onMouseLeave={() => onHoverLeaf(null)}
                onClick={() => onClickLeaf(leaf)}
              >
                {/* Asymmetrical Quadrant Leaf Blade */}
                <path
                  d={quadrantPath}
                  fill={leaf.color}
                  transform={`
                    translate(${center}, ${center})
                    rotate(${pos.rotationDeg})
                    scale(${currentScale})
                  `}
                  className="transition-transform duration-300 ease-out"
                />

                {/* Subtle behind indicator ring if leaf is in background layer */}
                {pos.isBehind && !isActive && (
                  <circle
                    cx={pos.tipOffset.x}
                    cy={pos.tipOffset.y}
                    r={3}
                    fill={leaf.accentColor || '#ffffff'}
                    fillOpacity={0.6}
                    className="pointer-events-none"
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* Note: ZERO seed circle in the center! Clean white cross space only. */}
      </svg>
    </div>
  );
};
