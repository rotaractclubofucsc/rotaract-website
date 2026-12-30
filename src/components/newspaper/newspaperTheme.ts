export type CardStyle = 'markup' | 'leading' | 'cutpaste';

export interface EditionPlate {
  key: string;
  label: string;
  shortLabel: string;
  color: string;
  category: string;
  cardStyle: CardStyle;
}

export const EDITION_PLATES: EditionPlate[] = [
  {
    key: 'front',
    label: 'FRONT',
    shortLabel: 'FRONT',
    color: '#E8E3D5',
    category: 'All Stories',
    cardStyle: 'leading'
  },
  {
    key: 'leadership',
    label: 'LEADERSHIP',
    shortLabel: 'LEADERSHIP',
    color: '#66C3E5',
    category: 'Leadership',
    cardStyle: 'markup'
  },
  {
    key: 'community',
    label: 'COMMUNITY',
    shortLabel: 'COMMUNITY',
    color: '#E88CAB',
    category: 'Community',
    cardStyle: 'markup'
  },
  {
    key: 'projects',
    label: 'PROJECTS',
    shortLabel: 'PROJECTS',
    color: '#EAE06A',
    category: 'Projects',
    cardStyle: 'leading'
  },
  {
    key: 'culture',
    label: 'CULTURE',
    shortLabel: 'CULTURE',
    color: '#E4DCF7',
    category: 'Culture',
    cardStyle: 'cutpaste'
  },
  {
    key: 'profdev',
    label: 'PROF. DEV',
    shortLabel: 'PROF. DEV',
    color: '#8EC5A2',
    category: 'Professional Development',
    cardStyle: 'leading'
  },
  {
    key: 'international',
    label: 'GLOBAL',
    shortLabel: 'GLOBAL',
    color: '#E9D9B4',
    category: 'International',
    cardStyle: 'cutpaste'
  }
];

const CARD_STYLE_CYCLE: CardStyle[] = ['markup', 'leading', 'cutpaste'];

export function getPlateForCategory(category: string, index?: number): EditionPlate {
  const normalized = (category || '').trim().toLowerCase();
  const match = EDITION_PLATES.find(
    (p) => p.category.toLowerCase() === normalized || p.key === normalized
  );
  if (match) {
    if (typeof index === 'number') {
      return { ...match, cardStyle: CARD_STYLE_CYCLE[index % CARD_STYLE_CYCLE.length] };
    }
    return match;
  }
  const fallbackPlate =
    EDITION_PLATES[(typeof index === 'number' ? index % (EDITION_PLATES.length - 1) : 0) + 1];
  return {
    ...fallbackPlate,
    category: category || 'General',
    label: (category || 'DISPATCH').toUpperCase(),
    cardStyle: typeof index === 'number' ? CARD_STYLE_CYCLE[index % CARD_STYLE_CYCLE.length] : 'leading'
  };
}

export function formatEditionDate(date = new Date()): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export function formatDatelineCity(dateStr: string): string {
  if (!dateStr) return 'COLOMBO';
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return `COLOMBO, ${dateStr.toUpperCase()}`;
  const formatted = new Date(parsed).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric'
  });
  return `COLOMBO, ${formatted.toUpperCase()}`;
}

export function padPage(num: number): string {
  return String(Math.max(1, num)).padStart(2, '0');
}
