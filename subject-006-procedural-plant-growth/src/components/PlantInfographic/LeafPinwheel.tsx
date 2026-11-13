import React from 'react';
import { LeafData } from './types';
import {
  USER_INFO_CENTER,
  USER_INFOGRAPHIC_LEAVES
} from '../../utils/userSvgExtractor';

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
  const infoScale = 4.05;

  // Corner petal openings (North, South, East, West)
  const petalAngles = [270, 90, 0, 180];

  const primaryLeaves: Array<{
    quad: 'tr' | 'br' | 'bl' | 'tl';
    dataIndex: number;
    pathDef: typeof USER_INFOGRAPHIC_LEAVES.tr;
  }> = [
    { quad: 'tr', dataIndex: 0, pathDef: USER_INFOGRAPHIC_LEAVES.tr },
    { quad: 'br', dataIndex: 1, pathDef: USER_INFOGRAPHIC_LEAVES.br },
    { quad: 'bl', dataIndex: 2, pathDef: USER_INFOGRAPHIC_LEAVES.bl },
    { quad: 'tl', dataIndex: 3, pathDef: USER_INFOGRAPHIC_LEAVES.tl },
  ];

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
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodOpacity="0.32" floodColor="#1e3a1e" />
          </filter>
        </defs>

        <g className="leaf-pie-chart">
          {/* Flower Petals in corner openings for N > 4 (FULLY VISIBLE, NOT HIDDEN!) */}
          {count > 4 &&
            data.slice(4).map((leaf, i) => {
              const pAngle = petalAngles[i % 4];
              const isActive = activeLeafId === leaf.id;
              const isAnyActive = activeLeafId !== null;
              const isDimmed = isAnyActive && !isActive;

              const pScale = infoScale * 0.94 * (isActive ? 1.08 : isDimmed ? 0.92 : 1.0);
              const pAlpha = isDimmed ? 0.35 : 1.0;

              return (
                <g
                  key={leaf.id}
                  id={`leaf-${leaf.id}`}
                  className="cursor-pointer transition-all duration-300 ease-out"
                  style={{
                    opacity: pAlpha,
                    filter: isActive ? 'url(#hover-glow)' : 'none'
                  }}
                  onMouseEnter={() => onHoverLeaf(leaf.id)}
                  onMouseLeave={() => onHoverLeaf(null)}
                  onClick={() => onClickLeaf(leaf)}
                >
                  <g
                    transform={`
                      rotate(${pAngle + 45})
                      scale(${pScale})
                      translate(${-USER_INFO_CENTER.x}, ${-USER_INFO_CENTER.y})
                    `}
                  >
                    <path
                      d={USER_INFOGRAPHIC_LEAVES.tr.d}
                      fill={leaf.color || '#385846'}
                      className="transition-transform duration-300 ease-out"
                    />
                  </g>
                </g>
              );
            })}

          {/* Core 4 Infographic Leaves */}
          {primaryLeaves.map(({ dataIndex, pathDef }) => {
            const leaf = data[dataIndex];
            if (!leaf) return null;

            const isActive = activeLeafId === leaf.id;
            const isAnyActive = activeLeafId !== null;
            const isDimmed = isAnyActive && !isActive;

            const activeScale = isActive ? 1.07 : isDimmed ? 0.94 : 1.0;
            const leafOpacity = isDimmed ? 0.35 : 1.0;

            const relX = pathDef.bounds.cx - USER_INFO_CENTER.x;
            const relY = pathDef.bounds.cy - USER_INFO_CENTER.y;

            return (
              <g
                key={leaf.id}
                id={`leaf-${leaf.id}`}
                className="cursor-pointer transition-all duration-300 ease-out"
                style={{
                  opacity: leafOpacity,
                  filter: isActive ? 'url(#hover-glow)' : 'none'
                }}
                onMouseEnter={() => onHoverLeaf(leaf.id)}
                onMouseLeave={() => onHoverLeaf(null)}
                onClick={() => onClickLeaf(leaf)}
              >
                <g
                  transform={`
                    scale(${infoScale})
                    ${isActive ? `translate(${relX}, ${relY}) scale(${activeScale}) translate(${-relX}, ${-relY})` : ''}
                    translate(${-USER_INFO_CENTER.x}, ${-USER_INFO_CENTER.y})
                  `}
                >
                  <path
                    d={pathDef.d}
                    fill={leaf.color || pathDef.fill}
                    className="transition-transform duration-300 ease-out"
                  />
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};
