export const BRAND_COLORS = {
  inkBlack: '#0C0B0A',
  bone: '#EFE8DA',
  signalOrange: '#FF4A1C',
} as const;

export const MOTION_TOKENS = {
  easeOutCss: 'cubic-bezier(0.16, 1, 0.3, 1)',
  easeInOutCss: 'cubic-bezier(0.76, 0, 0.24, 1)',
  easeOutArray: [0.16, 1, 0.3, 1] as const,
  easeInOutArray: [0.76, 0, 0.24, 1] as const,
  durationMicroMs: 180,
  durationEntranceMs: 720,
  durationEmotionalMs: 1280,
  durationMicroSec: 0.18,
  durationEntranceSec: 0.72,
  durationEmotionalSec: 1.28,
} as const;

export const SPACING_GRID_PX = 8;

export function getBeatDurationMs(text: string): number {
  return Math.max(4000, Math.round((text.length / 15) * 1000));
}
