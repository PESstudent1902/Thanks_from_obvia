import type { BeatLayoutVariant, PersonPayload } from '../types/story';

const STANDARD_LAYOUTS: BeatLayoutVariant[] = [
  'broadside-editorial',
  'rotated-anchor',
  'cropped-numeral',
  'bottom-pinned',
  'split-duotone',
  'stepped-stack',
  'framed-asymmetry',
];

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function assignBeatLayouts(person: PersonPayload): BeatLayoutVariant[] {
  if (person.special) {
    const yashPool: BeatLayoutVariant[] = [
      'vadapav-press',
      'split-duotone',
      'rotated-anchor',
      'bottom-pinned',
      'cropped-numeral',
    ];
    return person.beats.map((_, idx) => yashPool[idx % yashPool.length]);
  }

  const seed = hashId(person.id);
  const start = seed % STANDARD_LAYOUTS.length;
  const stride = (seed % 3) + 1; // 1, 2, or 3 (coprime with 7!)
  const result: BeatLayoutVariant[] = [];

  for (let i = 0; i < person.beats.length; i += 1) {
    let candidate = STANDARD_LAYOUTS[(start + i * stride) % STANDARD_LAYOUTS.length];
    if (i > 0 && candidate === result[i - 1]) {
      candidate = STANDARD_LAYOUTS[(start + i * stride + 1) % STANDARD_LAYOUTS.length];
    }
    result.push(candidate);
  }

  return result;
}

export interface NameComposition {
  variant:
    | 'giant-bleed-serif'
    | 'vertical-rail'
    | 'split-monolith'
    | 'stacked-echo'
    | 'corner-poster'
    | 'band-cut'
    | 'vadapav-headline';
  align: 'left' | 'right' | 'center';
  useInvertedSurface: boolean;
  rotateGhostDeg: number;
}

const NAME_VARIANTS: NameComposition['variant'][] = [
  'giant-bleed-serif',
  'vertical-rail',
  'split-monolith',
  'stacked-echo',
  'corner-poster',
  'band-cut',
];

export function getNameComposition(person: PersonPayload): NameComposition {
  if (person.special) {
    return {
      variant: 'vadapav-headline',
      align: 'left',
      useInvertedSurface: false,
      rotateGhostDeg: -6,
    };
  }
  const h = hashId(person.id);
  const variant = NAME_VARIANTS[h % NAME_VARIANTS.length];
  const aligns: Array<'left' | 'right' | 'center'> = ['left', 'right', 'center'];
  return {
    variant,
    align: aligns[(h >>> 3) % aligns.length],
    useInvertedSurface: (h & 2) === 2,
    rotateGhostDeg: ((h % 5) - 2) * 3,
  };
}
