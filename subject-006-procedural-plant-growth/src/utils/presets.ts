import { LeafData } from '../components/PlantInfographic/types';

// Exact match for the user's reference image
export const PRESET_4_LEAVES: LeafData[] = [
  {
    id: 'innovation',
    title: 'Innovation',
    description: 'We possess a deep knowledge of traditional psychiatric care while also pursuing new and emerging methods of treatment.',
    color: '#8FB78D', // Soft Sage Green (Top-Right)
    accentColor: '#a8d1a6'
  },
  {
    id: 'personalization',
    title: 'Personalization',
    description: 'Every person is unique, something we never lose sight of. We develop personalized care plans aimed at treating the individual.',
    color: '#8CCD8B', // Bright Mint Green (Bottom-Right)
    accentColor: '#a9e8a8'
  },
  {
    id: 'prevention',
    title: 'Prevention',
    description: "Sometimes the best treatments occur before there's even a problem. We practice preventative rather than reactionary care whenever possible.",
    color: '#385846', // Deep Dark Emerald Green (Bottom-Left)
    accentColor: '#4f7860'
  },
  {
    id: 'empathy',
    title: 'Empathy',
    description: 'At the core of everything we do is an authentic yearning to understand—and consider—your unique needs in developing a care plan.',
    color: '#558D51', // Rich Forest Green (Top-Left)
    accentColor: '#72b26d'
  }
];

export const PRESET_5_LEAVES: LeafData[] = [
  ...PRESET_4_LEAVES,
  {
    id: 'vital-renewal',
    title: 'Vital Renewal',
    description: 'Cyclical rest, deep nervous system recovery, and restorative wellness routines.',
    color: '#1B4332', // Deep Forest Pine (North gap: between Empathy #558D51 & Innovation #8FB78D)
    accentColor: '#2d6a4f'
  }
];

export const PRESET_6_LEAVES: LeafData[] = [
  ...PRESET_4_LEAVES,
  {
    id: 'vital-renewal',
    title: 'Vital Renewal',
    description: 'Cyclical rest, deep nervous system recovery, and restorative wellness routines.',
    color: '#1B4332', // Deep Forest Pine (North gap)
    accentColor: '#2d6a4f'
  },
  {
    id: 'nurture',
    title: 'Continuous Nurture',
    description: 'Ongoing community support, preventative checkups, and sustained mental wellness.',
    color: '#2D6A4F', // Rich Dark Emerald (East gap: between Innovation #8FB78D & Personalization #8CCD8B)
    accentColor: '#40916c'
  }
];

export const PRESET_8_LEAVES: LeafData[] = [
  ...PRESET_4_LEAVES,
  {
    id: 'vital-renewal',
    title: 'Vital Renewal',
    description: 'Cyclical rest, deep nervous system recovery, and restorative wellness routines.',
    color: '#1B4332', // North Gap: between Empathy #558D51 & Innovation #8FB78D
    accentColor: '#2d6a4f'
  },
  {
    id: 'nurture',
    title: 'Continuous Nurture',
    description: 'Ongoing community support, preventative checkups, and sustained mental wellness.',
    color: '#2D6A4F', // East Gap: between Innovation #8FB78D & Personalization #8CCD8B
    accentColor: '#40916c'
  },
  {
    id: 'environmental-zen',
    title: 'Environmental Zen',
    description: 'Creating biophilic, calming spaces that naturally mitigate sensory overload.',
    color: '#7A8D54', // South Gap: between Personalization #8CCD8B & Prevention #385846
    accentColor: '#95a76e'
  },
  {
    id: 'existential-purpose',
    title: 'Meaning & Purpose',
    description: 'Aligning intentional choices with deep values and enduring human connection.',
    color: '#52B788', // West Gap: between Prevention #385846 & Empathy #558D51
    accentColor: '#74c69d'
  }
];

export function getPresetByCount(count: number): LeafData[] {
  switch (count) {
    case 4:
      return PRESET_4_LEAVES;
    case 5:
      return PRESET_5_LEAVES;
    case 6:
      return PRESET_6_LEAVES;
    case 8:
      return PRESET_8_LEAVES;
    default:
      return PRESET_4_LEAVES;
  }
}
