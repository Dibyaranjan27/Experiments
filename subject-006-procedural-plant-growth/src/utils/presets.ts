import { LeafData } from '../components/PlantInfographic/types';
import { REFERENCE_QUADRANT_PALETTE, generateBotanicalPalette } from './colorPalettes';

// Exact match for the user's reference image
export const PRESET_4_LEAVES: LeafData[] = [
  {
    id: 'innovation',
    title: 'Innovation',
    description: 'We possess a deep knowledge of traditional psychiatric care while also pursuing new and emerging methods of treatment.',
    color: REFERENCE_QUADRANT_PALETTE[0].color,
    accentColor: REFERENCE_QUADRANT_PALETTE[0].accentColor,
    value: '25%',
    icon: 'Lightbulb'
  },
  {
    id: 'personalization',
    title: 'Personalization',
    description: 'Every person is unique, something we never lose sight of. We develop personalized care plans aimed at treating the individual.',
    color: REFERENCE_QUADRANT_PALETTE[1].color,
    accentColor: REFERENCE_QUADRANT_PALETTE[1].accentColor,
    value: '25%',
    icon: 'UserCheck'
  },
  {
    id: 'prevention',
    title: 'Prevention',
    description: "Sometimes the best treatments occur before there's even a problem. We practice preventative rather than reactionary care whenever possible.",
    color: REFERENCE_QUADRANT_PALETTE[2].color,
    accentColor: REFERENCE_QUADRANT_PALETTE[2].accentColor,
    value: '25%',
    icon: 'ShieldCheck'
  },
  {
    id: 'empathy',
    title: 'Empathy',
    description: 'At the core of everything we do is an authentic yearning to understand—and consider—your unique needs in developing a care plan.',
    color: REFERENCE_QUADRANT_PALETTE[3].color,
    accentColor: REFERENCE_QUADRANT_PALETTE[3].accentColor,
    value: '25%',
    icon: 'HeartHandshake'
  }
];

export const PRESET_3_LEAVES: LeafData[] = [
  {
    id: 'mind',
    title: 'Cognitive Clarity',
    description: 'Cultivating mindfulness, strategic thinking, and emotional resilience through deliberate cognitive habits.',
    color: '#214732',
    accentColor: '#346d4d',
    value: '33%'
  },
  {
    id: 'body',
    title: 'Physical Vitality',
    description: 'Synchronizing sleep rhythms, natural nourishment, and restorative movement for sustained daily vigor.',
    color: '#4e8656',
    accentColor: '#6fa878',
    value: '34%'
  },
  {
    id: 'environment',
    title: 'Surrounding Harmony',
    description: 'Designing ergonomic, biophilic spaces that minimize ambient stress and elevate subconscious calm.',
    color: '#88cb82',
    accentColor: '#a8dfa3',
    value: '33%'
  }
];

export const PRESET_5_LEAVES: LeafData[] = [
  {
    id: 'root-foundation',
    title: 'Root Foundation',
    description: 'Grounding psychological safety, security, and establishing core behavioral baselines.',
    color: '#214732',
    accentColor: '#346d4d',
    value: '20%'
  },
  {
    id: 'adaptive-growth',
    title: 'Adaptive Growth',
    description: 'Flexible response mechanisms enabling rapid pivot under external environmental pressures.',
    color: '#3d7c43',
    accentColor: '#539d5b',
    value: '20%'
  },
  {
    id: 'creative-flow',
    title: 'Creative Flow',
    description: 'Unlocking intuitive lateral ideation and playful exploration without premature judgment.',
    color: '#4e8656',
    accentColor: '#6fa878',
    value: '20%'
  },
  {
    id: 'social-canopy',
    title: 'Social Canopy',
    description: 'Interconnected support networks, communal sharing, and reciprocal accountability structures.',
    color: '#68ad65',
    accentColor: '#88c985',
    value: '20%'
  },
  {
    id: 'vital-renewal',
    title: 'Vital Renewal',
    description: 'Cyclical rest, deep recovery cycles, and pruning non-essential cognitive overhead.',
    color: '#88cb82',
    accentColor: '#a8dfa3',
    value: '20%'
  }
];

export const PRESET_6_LEAVES: LeafData[] = [
  {
    id: 'discovery',
    title: 'Discovery',
    description: 'Uncovering root needs, historical precedent, and foundational qualitative insights.',
    color: '#214732',
    value: '16%'
  },
  {
    id: 'strategy',
    title: 'Strategy',
    description: 'Synthesizing evidence-based roadmaps and high-leverage intervention targets.',
    color: '#2a5a3c',
    value: '17%'
  },
  {
    id: 'design',
    title: 'Design',
    description: 'Crafting empathetic human-centered systems and organic visual architecture.',
    color: '#3d7c43',
    value: '17%'
  },
  {
    id: 'execution',
    title: 'Execution',
    description: 'Rigorous implementation with continuous feedback loops and micro-adjustments.',
    color: '#4e8656',
    value: '16%'
  },
  {
    id: 'nurture',
    title: 'Nurture',
    description: 'Long-term maintenance, preventative hygiene, and sustaining positive momentum.',
    color: '#68ad65',
    value: '17%'
  },
  {
    id: 'elevation',
    title: 'Elevation',
    description: 'Transmuting foundational stability into self-actualizing autonomy and growth.',
    color: '#88cb82',
    value: '17%'
  }
];

export const PRESET_8_LEAVES: LeafData[] = [
  { id: 'dim-1', title: 'Emotional Regulation', description: 'Recognizing affective shifts and balancing internal nervous system equilibrium.', color: '#1b3d29', value: '12.5%' },
  { id: 'dim-2', title: 'Intellectual Spark', description: 'Lifelong curiosity, critical inquiry, and cognitive expansion.', color: '#254e35', value: '12.5%' },
  { id: 'dim-3', title: 'Physical Resonance', description: 'Listening to bodily bio-signals and restoring restorative biological sleep.', color: '#316343', value: '12.5%' },
  { id: 'dim-4', title: 'Relational Depth', description: 'Fostering profound intimacy, empathy, and transparent communication.', color: '#407b52', value: '12.5%' },
  { id: 'dim-5', title: 'Vocational Purpose', description: 'Aligning daily output with deeply-held values and meaningful impact.', color: '#529665', value: '12.5%' },
  { id: 'dim-6', title: 'Environmental Zen', description: 'Cultivating surroundings that inspire tranquility and clear contemplation.', color: '#66af7a', value: '12.5%' },
  { id: 'dim-7', title: 'Financial Peace', description: 'Constructing intentional, sustainable security without persistent scarcity friction.', color: '#7ec691', value: '12.5%' },
  { id: 'dim-8', title: 'Existential Wonder', description: 'Connecting to broader cosmic continuity, humility, and awe in nature.', color: '#97dca9', value: '12.5%' },
];

export function getPresetByCount(count: number): LeafData[] {
  switch (count) {
    case 3:
      return PRESET_3_LEAVES;
    case 4:
      return PRESET_4_LEAVES;
    case 5:
      return PRESET_5_LEAVES;
    case 6:
      return PRESET_6_LEAVES;
    case 8:
      return PRESET_8_LEAVES;
    default: {
      const palette = generateBotanicalPalette(count);
      return Array.from({ length: count }, (_, i) => ({
        id: `leaf-${i + 1}`,
        title: `Dimension ${i + 1}`,
        description: `Dynamic botanical insight segment ${i + 1} detailing continuous systemic harmony and care.`,
        color: palette[i].color,
        accentColor: palette[i].accentColor,
        value: `${Math.round(100 / count)}%`
      }));
    }
  }
}
