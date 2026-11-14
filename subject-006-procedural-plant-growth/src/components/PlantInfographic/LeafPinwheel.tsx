import React from 'react';
import { LeafData } from './types';
import {
  USER_INFO_CENTER,
  USER_INFOGRAPHIC_LEAVES
} from '../../utils/userSvgExtractor';
import { INTERSTITIAL_LEAF_COLORS } from '../../utils/colorPalettes';

interface LeafPinwheelProps {
  data: LeafData[];
  activeLeafId: string | null;
  onHoverLeaf: (id: string | null) => void;
  onClickLeaf: (leaf: LeafData) => void;
  scale?: number;
  opacity?: number;
}

// 4 Interstitial Gaps situated between adjacent primary leaves:
// - North: between Top-Left (Empathy) and Top-Right (Innovation)
// - East: between Top-Right (Innovation) and Bottom-Right (Personalization)
// - South: between Bottom-Right (Personalization) and Bottom-Left (Prevention)
// - West: between Bottom-Left (Prevention) and Top-Left (Empathy)
const INTERSTITIAL_GAPS: Array<{
  slot: 'north' | 'east' | 'south' | 'west';
  rotationAngle: number; // Rotates TR base petal (-45°) to target gap
  defaultColor: string;
}> = [
  { slot: 'north', rotationAngle: -45, defaultColor: INTERSTITIAL_LEAF_COLORS[0].color }, // Points North (-90°)
  { slot: 'east', rotationAngle: 45, defaultColor: INTERSTITIAL_LEAF_COLORS[1].color },   // Points East (0°)
  { slot: 'south', rotationAngle: 135, defaultColor: INTERSTITIAL_LEAF_COLORS[2].color }, // Points South (90°)
  { slot: 'west', rotationAngle: 225, defaultColor: INTERSTITIAL_LEAF_COLORS[3].color },  // Points West (180°)
];

export const LeafPinwheel: React.FC<LeafPinwheelProps> = ({
  data,
  activeLeafId,
  onHoverLeaf,
  onClickLeaf,
  scale = 1,
  opacity = 1
}) => {
  const count = data.length;
  const viewBoxHalf = 150;
  const infoScale = 4.05;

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
          {/* Elevation drop shadow cast by front leaves onto the under-layer leaves */}
          <filter id="front-leaf-elevation-shadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="3.5" stdDeviation="4.2" floodColor="#071b0e" floodOpacity="0.48" />
          </filter>

          {/* Active / hover selection glow */}
          <filter id="hover-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodOpacity="0.38" floodColor="#1e3a1e" />
          </filter>
        </defs>

        <g className="leaf-pie-chart">
          {/* ========================================================================= */}
          {/* LAYER 1: UNDER-LAYER LEAVES (N > 4)                                       */}
          {/* Positioned in gaps between front leaves, tucked 50% behind them           */}
          {/* ========================================================================= */}
          {count > 4 && (
            <g id="under-leaves-layer">
              {data.slice(4).map((leaf, i) => {
                const gap = INTERSTITIAL_GAPS[i % 4];
                const isActive = activeLeafId === leaf.id;
                const isAnyActive = activeLeafId !== null;
                const isDimmed = isAnyActive && !isActive;

                // Under-leaves extend outward (~110% radius), showing their outer half while base stays tucked
                const pScale = infoScale * 1.10 * (isActive ? 1.08 : isDimmed ? 0.94 : 1.0);
                const pAlpha = isDimmed ? 0.35 : 1.0;
                const leafColor = leaf.color || gap.defaultColor;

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
                        rotate(${gap.rotationAngle})
                        scale(${pScale})
                        translate(${-USER_INFO_CENTER.x}, ${-USER_INFO_CENTER.y})
                      `}
                    >
                      <path
                        d={USER_INFOGRAPHIC_LEAVES.tr.d}
                        fill={leafColor}
                        className="transition-transform duration-300 ease-out"
                      />
                    </g>
                  </g>
                );
              })}
            </g>
          )}

          {/* ========================================================================= */}
          {/* LAYER 2: FRONT 4 PRIMARY LEAVES                                           */}
          {/* Elevated above the under-leaves and casting a soft shadow across them     */}
          {/* ========================================================================= */}
          <g
            id="front-leaves-layer"
            filter={count > 4 ? "url(#front-leaf-elevation-shadow)" : undefined}
          >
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
        </g>
      </svg>
    </div>
  );
};
