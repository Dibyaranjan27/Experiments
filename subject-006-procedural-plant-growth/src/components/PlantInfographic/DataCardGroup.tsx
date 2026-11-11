import React from 'react';
import { LeafData } from './types';
import { getTwoLayerRosetteLayout, LeafPosition } from '../../utils/leafGeometry';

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
  const positions: LeafPosition[] = getTwoLayerRosetteLayout(count, 0, 0, 100, 12);

  const leftCards: Array<{ leaf: LeafData; index: number; pos: LeafPosition }> = [];
  const rightCards: Array<{ leaf: LeafData; index: number; pos: LeafPosition }> = [];

  if (count === 4) {
    // Exact mapping for reference image:
    // data[3] is Empathy (Top-Left)
    // data[2] is Prevention (Bottom-Left)
    // data[0] is Innovation (Top-Right)
    // data[1] is Personalization (Bottom-Right)
    leftCards.push(
      { leaf: data[3], index: 3, pos: positions[3] },
      { leaf: data[2], index: 2, pos: positions[2] }
    );
    rightCards.push(
      { leaf: data[0], index: 0, pos: positions[0] },
      { leaf: data[1], index: 1, pos: positions[1] }
    );
  } else {
    // Dynamic grouping for arbitrary N
    data.forEach((leaf, i) => {
      const pos = positions[i];
      if (!pos) return;
      if (pos.side === 'left') {
        leftCards.push({ leaf, index: i, pos });
      } else {
        rightCards.push({ leaf, index: i, pos });
      }
    });

    // Sort: Front leaves first, then Behind leaves
    leftCards.sort((a, b) => (a.pos.isBehind ? 1 : 0) - (b.pos.isBehind ? 1 : 0));
    rightCards.sort((a, b) => (a.pos.isBehind ? 1 : 0) - (b.pos.isBehind ? 1 : 0));
  }

  const renderCard = (item: { leaf: LeafData; index: number; pos: LeafPosition }, align: 'left' | 'right') => {
    const { leaf, pos } = item;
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
            : pos.isBehind
            ? 'bg-emerald-50/40 border-emerald-100/50 hover:bg-white/80 hover:shadow-md'
            : 'bg-white/40 border-transparent hover:bg-white/80 hover:border-emerald-200/60 hover:shadow-md'
        }`}
      >
        {/* Accent border bar on active */}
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
              className="w-3.5 h-3.5 rounded-full transition-transform duration-300 group-hover:scale-125"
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
              className="w-3.5 h-3.5 rounded-full transition-transform duration-300 group-hover:scale-125"
              style={{ backgroundColor: leaf.color }}
            />
          )}
        </div>

        <p className="text-sm md:text-base text-neutral-600 leading-relaxed max-w-sm font-normal">
          {leaf.description}
        </p>

        {/* Badge area */}
        <div className={`mt-3 flex items-center gap-2 ${align === 'left' ? 'justify-end' : 'justify-start'}`}>
          {pos.isBehind && (
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 border border-stone-200">
              Layer: Behind
            </span>
          )}
          {leaf.value && (
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
              style={{
                backgroundColor: `${leaf.color}18`,
                color: leaf.color
              }}
            >
              Weight: {leaf.value}
            </span>
          )}
        </div>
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
        {leftCards.map(item => renderCard(item, 'left'))}
      </div>

      {/* Right Column Cards */}
      <div className="flex flex-col justify-around gap-6 md:gap-12">
        {rightCards.map(item => renderCard(item, 'right'))}
      </div>
    </div>
  );
};
