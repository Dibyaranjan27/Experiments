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

// Symmetrical leaf geometry whose base starts at origin (0, -3) and tip points to (0, -105).
// When rotated by 0° (North), 90° (East), 180° (South), 270° (West) around center (0, 0),
// its inner 50% base and flanks are covered by the two front leaves, while its outer half emerges between them.
const UNDER_LEAF_PATH =
  "M 0 -105 C 18 -90, 28 -68, 26 -46 C 24 -24, 12 -8, 0 -3 C -12 -8, -24 -24, -26 -46 C -28 -68, -18 -90, 0 -105 Z";

const INTERSTITIAL_GAPS: Array<{
  slot: 'north' | 'east' | 'south' | 'west';
  rotationAngle: number;
  defaultColor: string;
}> = [
  { slot: 'north', rotationAngle: 0,   defaultColor: INTERSTITIAL_LEAF_COLORS[0].color }, // Between Top-Left and Top-Right
  { slot: 'east',  rotationAngle: 90,  defaultColor: INTERSTITIAL_LEAF_COLORS[1].color }, // Between Top-Right and Bottom-Right
  { slot: 'south', rotationAngle: 180, defaultColor: INTERSTITIAL_LEAF_COLORS[2].color }, // Between Bottom-Right and Bottom-Left
  { slot: 'west',  rotationAngle: 270, defaultColor: INTERSTITIAL_LEAF_COLORS[3].color }, // Between Bottom-Left and Top-Left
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
        <defs />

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

                const leafColor = leaf.color || gap.defaultColor;
                const scaleVal = isActive ? 1.06 : isDimmed ? 0.94 : 1.0;
                const leafAlpha = isDimmed ? 0.35 : 1.0;

                return (
                  <g
                    key={leaf.id}
                    id={`leaf-${leaf.id}`}
                    className="cursor-pointer transition-all duration-300 ease-out"
                    style={{
                      opacity: leafAlpha
                    }}
                    onMouseEnter={() => onHoverLeaf(leaf.id)}
                    onMouseLeave={() => onHoverLeaf(null)}
                    onClick={() => onClickLeaf(leaf)}
                    transform={`rotate(${gap.rotationAngle}) scale(${scaleVal})`}
                  >
                    <path
                      d={UNDER_LEAF_PATH}
                      fill={leafColor}
                      stroke={isActive ? '#ffffff' : 'none'}
                      strokeWidth={isActive ? 2 : 0}
                      className="transition-all duration-300 ease-out"
                    />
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
            style={{
              filter: count > 4 ? 'drop-shadow(0px 3.5px 5px rgba(5, 25, 10, 0.45))' : undefined
            }}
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
                    opacity: leafOpacity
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
                      stroke={isActive ? '#ffffff' : 'none'}
                      strokeWidth={isActive ? 1.5 / infoScale : 0}
                      className="transition-all duration-300 ease-out"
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
