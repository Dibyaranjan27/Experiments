import React, { useMemo } from 'react';
import { LeafData } from './types';
import { getTwoLayerRosetteLayout, LeafPosition } from '../../utils/leafGeometry';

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
  const viewBoxHalf = 130;

  const positions: LeafPosition[] = useMemo(() => {
    return getTwoLayerRosetteLayout(count, 0, 0);
  }, [count]);

  // Sort draw order: behind leaves first, front leaves next, active leaf last
  const sortedIndices = useMemo(() => {
    return data.map((_, i) => i).sort((a, b) => {
      const isAActive = activeLeafId === data[a].id;
      const isBActive = activeLeafId === data[b].id;
      if (isAActive) return 1;
      if (isBActive) return -1;
      return (positions[a]?.layerIndex || 0) - (positions[b]?.layerIndex || 0);
    });
  }, [data, positions, activeLeafId]);

  return (
    <div
      className="relative flex items-center justify-center transition-all duration-500 ease-out select-none"
      style={{
        width: '320px',
        height: '320px',
        transform: `scale(${scale})`,
        opacity
      }}
    >
      <svg
        viewBox={`-${viewBoxHalf} -${viewBoxHalf} ${viewBoxHalf * 2} ${viewBoxHalf * 2}`}
        className="w-full h-full overflow-visible"
      >
        <defs>
          <filter id="hover-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodOpacity="0.28" floodColor="#1e3a1e" />
          </filter>
        </defs>

        <g className="leaf-pie-chart">
          {sortedIndices.map((index) => {
            const leaf = data[index];
            const pos = positions[index];
            if (!leaf || !pos) return null;

            const isActive = activeLeafId === leaf.id;
            const isAnyActive = activeLeafId !== null;
            const isDimmed = isAnyActive && !isActive;

            const currentScale = isActive
              ? (pos.isBehind ? 1.09 : 1.05)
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
                  transformOrigin: '0px 0px',
                  opacity: currentOpacity,
                  filter: isActive ? 'url(#hover-glow)' : 'none'
                }}
                onMouseEnter={() => onHoverLeaf(leaf.id)}
                onMouseLeave={() => onHoverLeaf(null)}
                onClick={() => onClickLeaf(leaf)}
              >
                <path
                  d={pos.pathD}
                  fill={leaf.color || pos.color}
                  transform={`
                    ${pos.rotationDeg !== 0 ? `rotate(${pos.rotationDeg})` : ''}
                    scale(${currentScale})
                  `}
                  className="transition-transform duration-300 ease-out"
                />
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};
