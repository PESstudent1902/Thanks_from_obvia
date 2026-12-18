import type { MutableRefObject } from 'react';

export interface CharmSceneProps {
  visible?: boolean;
  tapSignal?: number;
  dragImpulseRef?: MutableRefObject<{ rx: number; ry: number }>;
}

export type CharmId =
  | 'powerbank'
  | 'blueant'
  | 'redbull'
  | 'goat'
  | 'sportbike'
  | 'hooktrophy'
  | 'sugarcanebulb'
  | 'brassstamp'
  | 'reelphone'
  | 'twinstars'
  | 'vadapav'
  | 'marigold'
  | 'compass'
  | 'toyrocket'
  | 'apartmentkey'
  | 'ladyjustice'
  | 'twinducks'
  | 'basketball'
  | 'energycans'
  | 'tabbycat';

export interface PersonTheme {
  mood: string;
  primary: string;
  secondary: string;
  tertiary: string;
  newsprint?: string;
  inkOnPrimary: string;
  inkOnSecondary: string;
  accent: string;
  surfaceAlt: string;
}

export interface PersonPayload {
  id: string;
  name: string;
  charmId: CharmId;
  charmCaption: string;
  monoSubtitle: string;
  special: boolean;
  noBloom?: boolean;
  rapidBeats?: number[];
  theme: PersonTheme;
  beats: string[];
}

export interface VaultEntry {
  id: string;
  salt: string;
  iv: string;
  data: string;
}

export interface VaultFile {
  version: number;
  iterations: number;
  globalSalt: string;
  entries: VaultEntry[];
}

export type OpeningSlideId = 'gate' | 'intro-brand' | 'intro-thanks' | 'intro-code' | 'intro-unlock';

export type PersonalSlideKind =
  | { kind: 'name' }
  | { kind: 'beat'; beatIndex: number; layout: BeatLayoutVariant }
  | { kind: 'charm' }
  | { kind: 'signoff' };

export type BeatLayoutVariant =
  | 'broadside-editorial'
  | 'rotated-anchor'
  | 'cropped-numeral'
  | 'bottom-pinned'
  | 'split-duotone'
  | 'stepped-stack'
  | 'framed-asymmetry'
  | 'vadapav-press';
