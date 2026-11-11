import React from 'react';
import { LeafData } from './types';
import { getPinwheelLayout } from '../../utils/proceduralCurves';

interface DataCardGroupProps {
  data: LeafData[];
  activeLeafId: string | null;
  onHoverLeaf: (id: string | null) => void;
  onClickLeaf: (leaf: LeafData) => void;
  opacity?: number;
}

export const DataCardGroup: React.FC<DataCardGroupProps> = ({
  data,
  activeLeafId,
  onHoverLeaf,
  onClickLeaf,
  opacity = 1
}) => {
  const count = data.length;

  // Split cards into Left and Right flanks based on angles
  // When count is 4, match the exact positions of the reference image:
  // Left: Empathy (Top-Left), Prevention (Bottom-Left)
  // Right: Innovation (Top-Right), Personalization (Bottom-Right)
  const layout = getPinwheelLayout(count, 0, 0, 50);

  const leftCards: Array<{ leaf: LeafData; index: number; layoutPos: any }> = [];
  const rightCards: Array<{ leaf: LeafData; index: number; layoutPos: any }> = [];

  if (count === 4) {
    // Exact mapping for 4 leaves:
    // data[3] is Empathy (Top-Left)
    // data[2] is Prevention (Bottom-Left)
    // data[0] is Innovation (Top-Right)
    // data[1] is Personalization (Bottom-Right)
    leftCards.push(
      { leaf: data[3], index: 3, layoutPos: layout[3] },
      { leaf: data[2], index: 2, layoutPos: layout[2] }
    );
    rightCards.push(
      { leaf: data[0], index: 0, layoutPos: layout[0] },
      { leaf: data[1], index: 1, layoutPos: layout[1] }
    );
  } else {
    // Dynamic grouping for arbitrary N
    data.forEach((leaf, i) => {
      const pos = layout[i];
      if (pos.side === 'left') {
        leftCards.push({ leaf, index: i, layoutPos: pos });
      } else {
        rightCards.push({ leaf, index: i, layoutPos: pos });
      }
    });

    // Sort top-to-bottom within each column
    leftCards.sort((a, b) => a.layoutPos.angleRad - b.layoutPos.angleRad);
    rightCards.sort((a, b) => a.layoutPos.angleRad - b.layoutPos.angleRad);
  }

  const renderCard = (leaf: LeafData, align: 'left' | 'right') => {
    const isActive = activeLeafId === leaf.id;
    const isAnyActive = activeLeafId !== null;
    const isDimmed = isAnyActive && !isActive;

    return (
      <div
        key={leaf.id}
        onMouseEnter={() => onHoverLeaf(leaf.id)}
        onMouseLeave={() => onHoverLeaf(null)}
        onClick={() => onClickLeaf(leaf)}
        className={`group relative cursor-pointer p-5 rounded-2xl transition-all duration-300 ease-out border ${
          align === 'left' ? 'text-right' : 'text-left'
        } ${
          isActive
            ? 'bg-white/95 border-emerald-400 shadow-xl ring-2 ring-emerald-500/20 translate-y-[-2px]'
            : isDimmed
            ? 'opacity-35 bg-transparent border-transparent hover:opacity-75'
            : 'bg-white/40 border-transparent hover:bg-white/80 hover:border-emerald-200/60 hover:shadow-md'
        }`}
      >
        {/* Subtle accent border line on hover/active */}
        <div
          className={`absolute top-0 bottom-0 w-1 rounded-full transition-all duration-300 ${
            align === 'left' ? 'right-0' : 'left-0'
          }`}
          style={{
            backgroundColor: isActive ? leaf.color : 'transparent',
            opacity: isActive ? 1 : 0
          }}
        />

        <div className={`flex items-center gap-2 mb-2 ${align === 'left' ? 'justify-end' : 'justify-start'}`}>
          {align === 'right' && (
            <span
              className="w-3 h-3 rounded-full transition-transform duration-300 group-hover:scale-125"
              style={{ backgroundColor: leaf.color }}
            />
          )}
          <h3
            className="text-xl md:text-2xl font-bold tracking-tight transition-colors duration-200"
            style={{ color: isActive ? leaf.color : '#1a3a1f' }}
          >
            {leaf.title}
          </h3>
          {align === 'left' && (
            <span
              className="w-3 h-3 rounded-full transition-transform duration-300 group-hover:scale-125"
              style={{ backgroundColor: leaf.color }}
            />
          )}
        </div>

        <p className="text-sm md:text-base text-neutral-600 leading-relaxed max-w-sm font-normal">
          {leaf.description}
        </p>

        {leaf.value && (
          <div className={`mt-3 flex items-center gap-1.5 ${align === 'left' ? 'justify-end' : 'justify-start'}`}>
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
              style={{
                backgroundColor: `${leaf.color}18`,
                color: leaf.color
              }}
            >
              Weight: {leaf.value}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 pointer-events-auto transition-opacity duration-700 ease-out"
      style={{ opacity }}
    >
      {/* Left Column Cards */}
      <div className="flex flex-col justify-around gap-6 md:gap-12">
        {leftCards.map(item => renderCard(item.leaf, 'left'))}
      </div>

      {/* Right Column Cards */}
      <div className="flex flex-col justify-around gap-6 md:gap-12">
        {rightCards.map(item => renderCard(item.leaf, 'right'))}
      </div>
    </div>
  );
};
