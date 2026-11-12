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
  const positions: LeafPosition[] = getTwoLayerRosetteLayout(count, 0, 0);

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

    leftCards.sort((a, b) => (a.pos.isBehind ? 1 : 0) - (b.pos.isBehind ? 1 : 0));
    rightCards.sort((a, b) => (a.pos.isBehind ? 1 : 0) - (b.pos.isBehind ? 1 : 0));
  }

  const renderCard = (item: { leaf: LeafData; index: number; pos: LeafPosition }) => {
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
        className={`group text-left cursor-pointer transition-all duration-300 ease-out p-4 rounded-xl ${
          isActive
            ? 'bg-emerald-50/80 shadow-md ring-1 ring-emerald-500/20 translate-x-1'
            : isDimmed
            ? 'opacity-35 hover:opacity-75'
            : 'hover:bg-neutral-50/80'
        }`}
      >
        <div className="flex items-center gap-2 mb-2">
          <h3
            className="text-xl md:text-2xl font-bold tracking-tight transition-colors duration-200"
            style={{ color: isActive ? leaf.color : '#1f3d2a' }}
          >
            {leaf.title}
          </h3>
          {pos.isBehind && (
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
              Behind
            </span>
          )}
        </div>

        <p className="text-sm md:text-[15px] text-neutral-600 leading-relaxed font-normal max-w-sm">
          {leaf.description}
        </p>
      </div>
    );
  };

  return (
    <div
      className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-20 pointer-events-auto transition-opacity duration-700 ease-out"
      style={{ opacity }}
    >
      {/* Left Column (Empathy & Prevention) */}
      <div className="flex flex-col justify-between py-2 gap-8 md:gap-14">
        {leftCards.map(item => renderCard(item))}
      </div>

      {/* Right Column (Innovation & Personalization) */}
      <div className="flex flex-col justify-between py-2 gap-8 md:gap-14">
        {rightCards.map(item => renderCard(item))}
      </div>
    </div>
  );
};
