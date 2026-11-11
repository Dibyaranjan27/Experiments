// Curated botanical color palettes

export const REFERENCE_QUADRANT_PALETTE = [
  {
    name: 'Innovation (Top-Right)',
    color: '#4e8656',
    accentColor: '#6da976',
    textColor: '#1a3a1f'
  },
  {
    name: 'Personalization (Bottom-Right)',
    color: '#82c982',
    accentColor: '#a1dfa1',
    textColor: '#1b4d24'
  },
  {
    name: 'Prevention (Bottom-Left)',
    color: '#214732',
    accentColor: '#326649',
    textColor: '#0f291a'
  },
  {
    name: 'Empathy (Top-Left)',
    color: '#3d7c43',
    accentColor: '#539d5b',
    textColor: '#173f1c'
  }
];

// Generates N distinct botanical green shades with high contrast and natural warmth
export function generateBotanicalPalette(count: number): Array<{ color: string; accentColor: string }> {
  if (count === 4) {
    return REFERENCE_QUADRANT_PALETTE.map(item => ({
      color: item.color,
      accentColor: item.accentColor
    }));
  }

  // Curated botanical hues from deep spruce to lively spring buds
  const baseGreens = [
    { color: '#214732', accentColor: '#346d4d' }, // Deep Spruce
    { color: '#3d7c43', accentColor: '#539d5b' }, // Foliage Green
    { color: '#4e8656', accentColor: '#6fa878' }, // Fern Green
    { color: '#68ad65', accentColor: '#88c985' }, // Meadow Green
    { color: '#88cb82', accentColor: '#a8dfa3' }, // Soft Mint
    { color: '#2a5a3c', accentColor: '#3d7a54' }, // Forest Moss
    { color: '#5b9967', accentColor: '#79b785' }, // Jade Mist
    { color: '#9cd698', accentColor: '#bce8b8' }, // Spring Sprout
  ];

  if (count <= baseGreens.length) {
    return baseGreens.slice(0, count);
  }

  // Dynamic HSL interpolation if count > 8
  const palette: Array<{ color: string; accentColor: string }> = [];
  for (let i = 0; i < count; i++) {
    const hue = 120 + (i * 28) % 45; // 120-165 range (natural greens)
    const sat = 40 + (i * 7) % 25;   // 40%-65% saturation
    const light = 25 + ((i * 12) % 45); // 25%-70% lightness
    palette.push({
      color: `hsl(${hue}, ${sat}%, ${light}%)`,
      accentColor: `hsl(${hue}, ${sat + 15}%, ${Math.min(light + 12, 85)}%)`
    });
  }
  return palette;
}
