import { lazy, type ComponentType } from 'react';
import type { CharmId } from '../types/story';

// Every charm splits into its own lazy chunk and loads only after unlock
export const CHARM_COMPONENTS: Record<CharmId, React.LazyExoticComponent<ComponentType>> = {
  powerbank: lazy(() => import('./powerbank')),
  blueant: lazy(() => import('./blueant')),
  notebook: lazy(() => import('./notebook')),
  goat: lazy(() => import('./goat')),
  sportbike: lazy(() => import('./sportbike')),
  hooktrophy: lazy(() => import('./hooktrophy')),
  sugarcanebulb: lazy(() => import('./sugarcanebulb')),
  brassstamp: lazy(() => import('./brassstamp')),
  reelphone: lazy(() => import('./reelphone')),
  twinstars: lazy(() => import('./twinstars')),
  vadapav: lazy(() => import('./vadapav')),
  marigold: lazy(() => import('./marigold')),
  compass: lazy(() => import('./compass')),
  toyrocket: lazy(() => import('./toyrocket')),
  apartmentkey: lazy(() => import('./apartmentkey')),
};
