import { LeafData } from '../components/PlantInfographic/types';

// 4 Core Reference Leaves
export const PRESET_4_LEAVES: LeafData[] = [
  {
    id: 'innovation',
    title: 'Innovation',
    shortLabel: 'Innovation',
    metricLabel: '92% Efficacy',
    value: 92,
    description: 'We possess a deep knowledge of traditional psychiatric care while also pursuing new and emerging methods of treatment.',
    color: '#8FB78D', // Soft Sage Green (Top-Right)
    accentColor: '#a8d1a6'
  },
  {
    id: 'personalization',
    title: 'Personalization',
    shortLabel: 'Personal',
    metricLabel: '74% Tailored',
    value: 74,
    description: 'Every person is unique, something we never lose sight of. We develop personalized care plans aimed at treating the individual.',
    color: '#8CCD8B', // Bright Mint Green (Bottom-Right)
    accentColor: '#a9e8a8'
  },
  {
    id: 'prevention',
    title: 'Prevention',
    shortLabel: 'Prevention',
    metricLabel: '96% Proactive',
    value: 96,
    description: "Sometimes the best treatments occur before there's even a problem. We practice preventative rather than reactionary care whenever possible.",
    color: '#385846', // Deep Dark Emerald Green (Bottom-Left)
    accentColor: '#4f7860'
  },
  {
    id: 'empathy',
    title: 'Empathy',
    shortLabel: 'Empathy',
    metricLabel: '85% Authentic',
    value: 85,
    description: 'At the core of everything we do is an authentic yearning to understand—and consider—your unique needs in developing a care plan.',
    color: '#558D51', // Rich Forest Green (Top-Left)
    accentColor: '#72b26d'
  }
];

// Rich pool of authentic wellness & whole self-care leaves for N > 4
const EXTRA_LEAVES_POOL: Array<Omit<LeafData, 'id'> & { idPrefix: string }> = [
  {
    idPrefix: 'vital-renewal',
    title: 'Vital Renewal',
    shortLabel: 'Renewal',
    metricLabel: '68% Restored',
    value: 68,
    description: 'Cyclical rest, deep nervous system recovery, and restorative wellness routines.',
    color: '#1B4332', // Deep Forest Pine (North)
    accentColor: '#2d6a4f'
  },
  {
    idPrefix: 'nurture',
    title: 'Continuous Nurture',
    shortLabel: 'Nurture',
    metricLabel: '82% Sustained',
    value: 82,
    description: 'Ongoing community support, preventative checkups, and sustained mental wellness.',
    color: '#2D6A4F', // Rich Dark Emerald (East)
    accentColor: '#40916c'
  },
  {
    idPrefix: 'environmental-zen',
    title: 'Environmental Zen',
    shortLabel: 'Zen Space',
    metricLabel: '58% Calming',
    value: 58,
    description: 'Creating biophilic, calming spaces that naturally mitigate sensory overload.',
    color: '#7A8D54', // Golden Olive Moss (South)
    accentColor: '#95a76e'
  },
  {
    idPrefix: 'existential-purpose',
    title: 'Meaning & Purpose',
    shortLabel: 'Purpose',
    metricLabel: '90% Alignment',
    value: 90,
    description: 'Aligning intentional choices with deep values and enduring human connection.',
    color: '#52B788', // Vibrant Mint Jade (West)
    accentColor: '#74c69d'
  },
  {
    idPrefix: 'cognitive-clarity',
    title: 'Cognitive Clarity',
    shortLabel: 'Clarity',
    metricLabel: '76% Focus',
    value: 76,
    description: 'Evidence-based mindfulness techniques to sharpen cognitive focus and mental resilience.',
    color: '#19402F',
    accentColor: '#255e45'
  },
  {
    idPrefix: 'emotional-balance',
    title: 'Emotional Balance',
    shortLabel: 'Balance',
    metricLabel: '88% Resilience',
    value: 88,
    description: 'Nurturing neurobiological equilibrium and emotional regulation through somatic awareness.',
    color: '#346D4D',
    accentColor: '#4d996e'
  },
  {
    idPrefix: 'somatic-grounding',
    title: 'Somatic Grounding',
    shortLabel: 'Grounding',
    metricLabel: '72% Centered',
    value: 72,
    description: 'Embodied presence, nervous system regulation, and grounding breathwork protocols.',
    color: '#658240',
    accentColor: '#84a856'
  },
  {
    idPrefix: 'social-belonging',
    title: 'Social Belonging',
    shortLabel: 'Belonging',
    metricLabel: '84% Connected',
    value: 84,
    description: 'Fostering deep, authentic community relationships and positive mutual support.',
    color: '#38A379',
    accentColor: '#53be94'
  },
  {
    idPrefix: 'mindful-vitality',
    title: 'Mindful Vitality',
    shortLabel: 'Vitality',
    metricLabel: '94% Energy',
    value: 94,
    description: 'Synchronizing biological circadian rhythms, nutrition, and restorative movement.',
    color: '#214732',
    accentColor: '#346d4d'
  },
  {
    idPrefix: 'restorative-sleep',
    title: 'Restorative Sleep',
    shortLabel: 'Sleep',
    metricLabel: '86% Recharged',
    value: 86,
    description: 'Optimizing sleep hygiene and restorative neurological repair cycles.',
    color: '#4B7B58',
    accentColor: '#6da77d'
  },
  {
    idPrefix: 'creative-flow',
    title: 'Creative Flow',
    shortLabel: 'Flow',
    metricLabel: '79% Expression',
    value: 79,
    description: 'Cultivating expressive arts, expressive problem solving, and intellectual joy.',
    color: '#5C9065',
    accentColor: '#7db687'
  },
  {
    idPrefix: 'holistic-harmony',
    title: 'Holistic Harmony',
    shortLabel: 'Harmony',
    metricLabel: '91% Wholeness',
    value: 91,
    description: 'Integrating mental, physical, emotional, and social dimensions into sustained whole self-care.',
    color: '#1E3D29',
    accentColor: '#2d5c3d'
  }
];

export const PRESET_5_LEAVES: LeafData[] = [
  ...PRESET_4_LEAVES,
  { id: EXTRA_LEAVES_POOL[0].idPrefix, ...EXTRA_LEAVES_POOL[0] }
];

export const PRESET_6_LEAVES: LeafData[] = [
  ...PRESET_4_LEAVES,
  { id: EXTRA_LEAVES_POOL[0].idPrefix, ...EXTRA_LEAVES_POOL[0] },
  { id: EXTRA_LEAVES_POOL[1].idPrefix, ...EXTRA_LEAVES_POOL[1] }
];

export const PRESET_8_LEAVES: LeafData[] = [
  ...PRESET_4_LEAVES,
  { id: EXTRA_LEAVES_POOL[0].idPrefix, ...EXTRA_LEAVES_POOL[0] },
  { id: EXTRA_LEAVES_POOL[1].idPrefix, ...EXTRA_LEAVES_POOL[1] },
  { id: EXTRA_LEAVES_POOL[2].idPrefix, ...EXTRA_LEAVES_POOL[2] },
  { id: EXTRA_LEAVES_POOL[3].idPrefix, ...EXTRA_LEAVES_POOL[3] }
];

/**
 * Returns preset or generates arbitrary data-driven leaves (from 4 up to 16+ leaves)
 * Allows user to test ANY number of leaves (e.g. 5, 8, 10, etc.)
 */
export function getPresetByCount(count: number): LeafData[] {
  const safeCount = Math.max(4, Math.min(15, Math.round(count) || 4));

  if (safeCount === 4) return PRESET_4_LEAVES;
  if (safeCount === 5) return PRESET_5_LEAVES;
  if (safeCount === 6) return PRESET_6_LEAVES;
  if (safeCount === 8) return PRESET_8_LEAVES;

  const result: LeafData[] = [...PRESET_4_LEAVES];
  const needed = safeCount - 4;

  for (let i = 0; i < needed; i++) {
    const template = EXTRA_LEAVES_POOL[i % EXTRA_LEAVES_POOL.length];
    result.push({
      ...template,
      id: `${template.idPrefix}-${i + 1}`
    });
  }

  return result;
}
