import React, { useMemo } from 'react';
import { LeafData } from './types';
import { getPinwheelLayout, createLeafPath } from '../../utils/proceduralCurves';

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

  // Spacing and radius tuned for proportional clover/pie aesthetics
  // For 4 leaves, matches the reference image spacing and quadrant angles
  const radius = count === 4 ? 44 : Math.max(34, 48 - count * 1.5);
  const leafWidth = count <= 4 ? 68 : Math.max(42, 68 - (count - 4) * 4);
  const leafHeight = count <= 4 ? 104 : Math.max(68, 104 - (count - 4) * 5);

  const layout = useMemo(() => {
    return getPinwheelLayout(count, center, center, radius);
  }, [count, center, radius]);

  const leafPath = useMemo(() => {
    return createLeafPath(leafWidth, leafHeight);
  }, [leafWidth, leafHeight]);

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
          {/* Soft ambient blur filter for hover glow */}
          <filter id="leaf-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="6" stdDeviation="8" floodOpacity="0.22" floodColor="#1e3a1e" />
          </filter>

          {/* Core negative space radial gradient */}
          <radialGradient id="center-soft-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="80%" stopColor="#ffffff" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ambient center aura */}
        <circle
          cx={center}
          cy={center}
          r={radius + 30}
          fill="url(#center-soft-glow)"
          className="pointer-events-none"
        />

        {/* Dynamic Leaves Group */}
        <g className="leaf-group">
          {data.map((leaf, index) => {
            const pos = layout[index];
            if (!pos) return null;

            const isActive = activeLeafId === leaf.id;
            const isAnyActive = activeLeafId !== null;
            const isDimmed = isAnyActive && !isActive;

            // In screen coordinates:
            // angleDeg is angle of direction vector.
            // When oriented pointing along -Y (up), rotation is angleDeg + 90
            let rotationDeg = pos.angleDeg + 90;
            if (count === 4) {
              // Exact angle adjustments for the 4-leaf reference image:
              // Top-Right: 45° | Bottom-Right: 315° (-45°) | Bottom-Left: 225° (-135°) | Top-Left: 135°
              // The reference leaves have their rounded backs curved outwards
              if (pos.angleDeg === 45) rotationDeg = 45 + 90;
              if (pos.angleDeg === 315) rotationDeg = 315 + 90;
              if (pos.angleDeg === 225) rotationDeg = 225 + 90;
              if (pos.angleDeg === 135) rotationDeg = 135 + 90;
            }

            // Layering ("behind and all"):
            // Each leaf can have subtle depth stacking.
            // Active leaf pops to the front with higher scale and shadow.
            const leafTransform = `
              translate(${pos.centerPos.x}, ${pos.centerPos.y})
              rotate(${rotationDeg})
              scale(${isActive ? 1.09 : isDimmed ? 0.94 : 1})
            `;

            return (
              <g
                key={leaf.id}
                id={`leaf-${leaf.id}`}
                className="cursor-pointer transition-all duration-300 ease-out group"
                style={{
                  transformOrigin: `${pos.centerPos.x}px ${pos.centerPos.y}px`,
                  filter: isActive ? 'url(#leaf-glow)' : 'none',
                  opacity: isDimmed ? 0.45 : 1,
                  zIndex: isActive ? 40 : 10 + index
                }}
                onMouseEnter={() => onHoverLeaf(leaf.id)}
                onMouseLeave={() => onHoverLeaf(null)}
                onClick={() => onClickLeaf(leaf)}
              >
                {/* Main Leaf Body */}
                <path
                  d={leafPath}
                  fill={leaf.color}
                  stroke={isActive ? (leaf.accentColor || '#ffffff') : 'transparent'}
                  strokeWidth={isActive ? 2.5 : 0}
                  className="transition-colors duration-300"
                  transform={leafTransform}
                />

                {/* Subtle Leaf Spine / Center Vein */}
                <line
                  x1="0"
                  y1={-leafHeight * 0.15}
                  x2="0"
                  y2={-leafHeight * 0.78}
                  stroke={leaf.accentColor || 'rgba(255, 255, 255, 0.35)'}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeOpacity="0.4"
                  transform={leafTransform}
                  className="pointer-events-none transition-opacity duration-300"
                />

                {/* Optional Value or Icon Badge on Leaf tip or center */}
                {leaf.value && (
                  <text
                    x="0"
                    y={-leafHeight * 0.5}
                    transform={leafTransform}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#ffffff"
                    fontSize={count <= 4 ? "12" : "10"}
                    fontWeight="700"
                    fillOpacity={isActive ? "1" : "0.75"}
                    className="pointer-events-none transition-all duration-300 select-none font-sans"
                    style={{
                      // Counter-rotate text so it stays upright and legible!
                      transform: `${leafTransform} rotate(${-rotationDeg})`
                    }}
                  >
                    {leaf.value}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* Central Botanical Seed Core / Nodule */}
        <circle
          cx={center}
          cy={center}
          r={count === 4 ? 7 : 8}
          fill="#ffffff"
          stroke="#3d7a42"
          strokeWidth="2.5"
          className="drop-shadow-sm transition-transform duration-300 hover:scale-125 cursor-pointer"
        >
          <title>Seed Core</title>
        </circle>
        <circle
          cx={center}
          cy={center}
          r={count === 4 ? 3 : 3.5}
          fill="#4e8656"
          className="pointer-events-none"
        />
      </svg>
    </div>
  );
};
