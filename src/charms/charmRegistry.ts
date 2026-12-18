import { lazy, type ComponentType } from 'react';
import type { CharmId, CharmSceneProps } from '../types/story';

const CHARM_LOADERS: Record<CharmId, () => Promise<{ default: ComponentType<CharmSceneProps> }>> = {
  powerbank: () => import('./powerbank'),
  blueant: () => import('./blueant'),
  redbull: () => import('./redbull'),
  goat: () => import('./goat'),
  sportbike: () => import('./sportbike'),
  hooktrophy: () => import('./hooktrophy'),
  sugarcanebulb: () => import('./sugarcanebulb'),
  brassstamp: () => import('./brassstamp'),
  reelphone: () => import('./reelphone'),
  twinstars: () => import('./twinstars'),
  vadapav: () => import('./vadapav'),
  marigold: () => import('./marigold'),
  compass: () => import('./compass'),
  toyrocket: () => import('./toyrocket'),
  apartmentkey: () => import('./apartmentkey'),
  ladyjustice: () => import('./ladyjustice'),
  twinducks: () => import('./twinducks'),
  basketball: () => import('./basketball'),
  energycans: () => import('./energycans'),
  tabbycat: () => import('./tabbycat'),
};

export function preloadCharm(charmId: CharmId): void {
  void CHARM_LOADERS[charmId]();
}

// Every charm splits into its own lazy chunk and loads only after unlock
export const CHARM_COMPONENTS: Record<
  CharmId,
  React.LazyExoticComponent<ComponentType<CharmSceneProps>>
> = {
  powerbank: lazy(CHARM_LOADERS.powerbank),
  blueant: lazy(CHARM_LOADERS.blueant),
  redbull: lazy(CHARM_LOADERS.redbull),
  goat: lazy(CHARM_LOADERS.goat),
  sportbike: lazy(CHARM_LOADERS.sportbike),
  hooktrophy: lazy(CHARM_LOADERS.hooktrophy),
  sugarcanebulb: lazy(CHARM_LOADERS.sugarcanebulb),
  brassstamp: lazy(CHARM_LOADERS.brassstamp),
  reelphone: lazy(CHARM_LOADERS.reelphone),
  twinstars: lazy(CHARM_LOADERS.twinstars),
  vadapav: lazy(CHARM_LOADERS.vadapav),
  marigold: lazy(CHARM_LOADERS.marigold),
  compass: lazy(CHARM_LOADERS.compass),
  toyrocket: lazy(CHARM_LOADERS.toyrocket),
  apartmentkey: lazy(CHARM_LOADERS.apartmentkey),
  ladyjustice: lazy(CHARM_LOADERS.ladyjustice),
  twinducks: lazy(CHARM_LOADERS.twinducks),
  basketball: lazy(CHARM_LOADERS.basketball),
  energycans: lazy(CHARM_LOADERS.energycans),
  tabbycat: lazy(CHARM_LOADERS.tabbycat),
};
