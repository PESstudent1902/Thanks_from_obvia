/// <reference types="vite/client" />

declare module 'virtual:audio-tracks' {
  export const AUDIO_TRACKS: {
    hasBed: boolean;
    hasSpecial: boolean;
  };
  export const VAULT_VERSION: string;
}
