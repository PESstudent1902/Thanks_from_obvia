import { create } from 'zustand';
import type { BeatLayoutVariant, OpeningSlideId, PersonPayload } from '../types/story';
import { assignBeatLayouts } from '../story/layoutAssignment';
import { getBeatDurationMs } from '../styles/tokens';

export type ActivePhase = 'opening' | 'personal';

export interface ActiveSlideDescriptor {
  key: string;
  phase: ActivePhase;
  kind:
    | OpeningSlideId
    | 'name'
    | 'beat'
    | 'charm'
    | 'signoff';
  beatIndex?: number;
  beatLayout?: BeatLayoutVariant;
  durationMs: number | null;
  rapid?: boolean;
  rapidStep?: number;
  slowReturn?: boolean;
}

export const OPENING_SLIDES: ActiveSlideDescriptor[] = [
  {
    key: 'intro-brand',
    phase: 'opening',
    kind: 'intro-brand',
    durationMs: 4600,
  },
  {
    key: 'intro-thanks',
    phase: 'opening',
    kind: 'intro-thanks',
    durationMs: 7400,
  },
  {
    key: 'intro-code',
    phase: 'opening',
    kind: 'intro-code',
    durationMs: 5200,
  },
  {
    key: 'intro-unlock',
    phase: 'opening',
    kind: 'intro-unlock',
    durationMs: null,
  },
];

export function buildPersonalSlides(person: PersonPayload): ActiveSlideDescriptor[] {
  const layouts = assignBeatLayouts(person);
  const slides: ActiveSlideDescriptor[] = [
    {
      key: `${person.id}-name`,
      phase: 'personal',
      kind: 'name',
      durationMs: 4200,
    },
  ];

  const rapidSet = new Set(person.rapidBeats ?? []);
  const rapidList = person.rapidBeats ?? [];

  person.beats.forEach((beatText, idx) => {
    const rapidPos = rapidList.indexOf(idx);
    const isRapid = rapidSet.has(idx);
    const prevWasRapid = idx > 0 && rapidSet.has(idx - 1);
    slides.push({
      key: `${person.id}-beat-${idx}`,
      phase: 'personal',
      kind: 'beat',
      beatIndex: idx,
      beatLayout: layouts[idx],
      durationMs: isRapid ? 1500 : getBeatDurationMs(beatText),
      rapid: isRapid,
      rapidStep: rapidPos >= 0 ? rapidPos : undefined,
      slowReturn: !isRapid && prevWasRapid,
    });
  });

  slides.push({
    key: `${person.id}-charm`,
    phase: 'personal',
    kind: 'charm',
    durationMs: 14000,
  });

  slides.push({
    key: `${person.id}-signoff`,
    phase: 'personal',
    kind: 'signoff',
    durationMs: null,
  });

  return slides;
}

interface StoryState {
  started: boolean;
  phase: ActivePhase;
  slideIndex: number;
  direction: 1 | -1;
  paused: boolean;
  holdPaused: boolean;
  dragPaused: boolean;
  muted: boolean;
  person: PersonPayload | null;
  personalSlides: ActiveSlideDescriptor[];
  unlockPhase: 'locked' | 'checking' | 'opening' | 'open';
  wrongAttempts: number;
  lockoutUntil: number | null;
  webglAvailable: boolean;
  charmReady: boolean;

  startStory: () => void;
  nextSlide: () => void;
  prevSlide: () => void;
  goToOpeningIndex: (index: number, direction?: 1 | -1) => void;
  goToPersonalIndex: (index: number, direction?: 1 | -1) => void;
  setPaused: (paused: boolean) => void;
  togglePaused: () => void;
  setHoldPaused: (holdPaused: boolean) => void;
  setDragPaused: (dragPaused: boolean) => void;
  setMuted: (muted: boolean) => void;
  toggleMuted: () => void;
  setUnlockPhase: (phase: 'locked' | 'checking' | 'opening' | 'open') => void;
  recordWrongAttempt: () => void;
  clearLockoutIfExpired: () => void;
  unlockPerson: (person: PersonPayload) => void;
  enterPersonalSequence: () => void;
  watchAgain: () => void;
  setWebglAvailable: (available: boolean) => void;
  setCharmReady: (ready: boolean) => void;
}

const SESSION_MUTE_KEY = 'obvia_muted';

function getInitialMuted(): boolean {
  try {
    return sessionStorage.getItem(SESSION_MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function detectWebglSupport(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    return Boolean(
      probe.getContext('webgl2') ||
        probe.getContext('webgl') ||
        probe.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}

export const useStoryStore = create<StoryState>((set, get) => ({
  started: false,
  phase: 'opening',
  slideIndex: 0,
  direction: 1,
  paused: false,
  holdPaused: false,
  dragPaused: false,
  muted: getInitialMuted(),
  person: null,
  personalSlides: [],
  unlockPhase: 'locked',
  wrongAttempts: 0,
  lockoutUntil: null,
  webglAvailable: detectWebglSupport(),
  charmReady: false,

  startStory: () => set({ started: true, phase: 'opening', slideIndex: 0, direction: 1 }),

  nextSlide: () => {
    const { started, phase, slideIndex, personalSlides } = get();
    if (!started) return;

    if (phase === 'opening') {
      if (slideIndex < OPENING_SLIDES.length - 1) {
        set({ slideIndex: slideIndex + 1, direction: 1 });
      }
      return;
    }

    if (slideIndex < personalSlides.length - 1) {
      set({ slideIndex: slideIndex + 1, direction: 1 });
    }
  },

  prevSlide: () => {
    const { started, phase, slideIndex } = get();
    if (!started) return;

    if (phase === 'opening') {
      if (slideIndex > 0) {
        set({ slideIndex: slideIndex - 1, direction: -1 });
      }
      return;
    }

    if (slideIndex > 0) {
      set({ slideIndex: slideIndex - 1, direction: -1 });
    } else {
      // Going back before personal Name slide returns cleanly to unlock slide
      set({
        phase: 'opening',
        slideIndex: OPENING_SLIDES.length - 1,
        direction: -1,
        unlockPhase: 'locked',
      });
    }
  },

  goToOpeningIndex: (index, direction = 1) => {
    const clamped = Math.max(0, Math.min(OPENING_SLIDES.length - 1, index));
    set({ phase: 'opening', slideIndex: clamped, direction });
  },

  goToPersonalIndex: (index, direction = 1) => {
    const { personalSlides } = get();
    if (personalSlides.length === 0) return;
    const clamped = Math.max(0, Math.min(personalSlides.length - 1, index));
    set({ phase: 'personal', slideIndex: clamped, direction });
  },

  setPaused: (paused) => set({ paused }),
  togglePaused: () => set((s) => ({ paused: !s.paused })),
  setHoldPaused: (holdPaused) => set({ holdPaused }),
  setDragPaused: (dragPaused) => set({ dragPaused }),

  setMuted: (muted) => {
    try {
      sessionStorage.setItem(SESSION_MUTE_KEY, muted ? '1' : '0');
    } catch {
      // ignore storage failure
    }
    set({ muted });
  },

  toggleMuted: () => {
    const next = !get().muted;
    get().setMuted(next);
  },

  setUnlockPhase: (unlockPhase) => set({ unlockPhase }),

  recordWrongAttempt: () => {
    const nextAttempts = get().wrongAttempts + 1;
    if (nextAttempts >= 5) {
      set({
        wrongAttempts: nextAttempts,
        lockoutUntil: Date.now() + 30_000,
        unlockPhase: 'locked',
      });
    } else {
      set({ wrongAttempts: nextAttempts, unlockPhase: 'locked' });
    }
  },

  clearLockoutIfExpired: () => {
    const { lockoutUntil } = get();
    if (lockoutUntil && Date.now() >= lockoutUntil) {
      set({ lockoutUntil: null, wrongAttempts: 0 });
    }
  },

  unlockPerson: (person) => {
    const personalSlides = buildPersonalSlides(person);
    set({
      person,
      personalSlides,
      unlockPhase: 'opening',
      wrongAttempts: 0,
      lockoutUntil: null,
      charmReady: false,
    });
  },

  enterPersonalSequence: () => {
    set({
      phase: 'personal',
      slideIndex: 0,
      direction: 1,
      unlockPhase: 'open',
      paused: false,
    });
  },

  watchAgain: () => {
    set({
      phase: 'personal',
      slideIndex: 0,
      direction: -1,
      paused: false,
    });
  },

  setWebglAvailable: (webglAvailable) => set({ webglAvailable }),
  setCharmReady: (charmReady) => set({ charmReady }),
}));
