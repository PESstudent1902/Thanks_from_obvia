import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildVaultFromSource } from '../scripts/seal';
import { unsealCode } from '../src/vault/unseal';
import { assignBeatLayouts } from '../src/story/layoutAssignment';
import { buildPersonalSlides } from '../src/store/useStoryStore';
import { contrastRatio, pickReadableInk } from '../src/utils/colorContrast';
import type { PersonPayload, VaultFile } from '../src/types/story';

interface SourcePerson extends PersonPayload {
  code: string;
}

const ROOT = process.cwd();
const SOURCE_PATH = resolve(ROOT, 'content/people.source.json');
const VAULT_PATH = resolve(ROOT, 'public/vault.json');

describe('OBVIA Vault & Story Integrity', () => {
  const sourcePeople = JSON.parse(readFileSync(SOURCE_PATH, 'utf8')) as SourcePerson[];
  const vault = JSON.parse(readFileSync(VAULT_PATH, 'utf8')) as VaultFile;

  it('has exactly 20 unique people with 8-digit codes', () => {
    expect(sourcePeople).toHaveLength(20);
    const codes = new Set(sourcePeople.map((p) => p.code));
    expect(codes.size).toBe(20);
    for (const p of sourcePeople) {
      expect(p.code).toMatch(/^\d{8}$/);
    }
  });

  it('seals and unseals all 20 people accurately with zero code leakage', async () => {
    const tmpOut = resolve(ROOT, 'node_modules/.cache/test-vault.json');
    const sealed = buildVaultFromSource(SOURCE_PATH, tmpOut);
    expect(sealed.entries).toHaveLength(20);
    expect(sealed.iterations).toBeGreaterThanOrEqual(310_000);

    const serialized = JSON.stringify(sealed);
    for (const p of sourcePeople) {
      expect(serialized).not.toContain(p.code);
      expect(serialized).not.toContain(p.name);
      expect(serialized).not.toContain(p.charmCaption);
      for (const beat of p.beats) {
        if (beat.length > 16) {
          expect(serialized).not.toContain(beat.slice(0, 16));
        }
      }
    }

    for (const expected of sourcePeople) {
      const unlocked = await unsealCode(expected.code, sealed);
      expect(unlocked).not.toBeNull();
      expect(unlocked?.id).toBe(expected.id);
      expect(unlocked?.name).toBe(expected.name);
      expect(unlocked?.charmId).toBe(expected.charmId);
      expect(unlocked?.charmCaption).toBe(expected.charmCaption);
      expect(unlocked?.beats).toEqual(expected.beats);
      expect((unlocked as unknown as Record<string, unknown>).code).toBeUndefined();
    }
  }, 60_000);

  it('unseals every entry from production public/vault.json and rejects invalid codes', async () => {
    for (const expected of sourcePeople) {
      const unlocked = await unsealCode(expected.code, vault);
      expect(unlocked?.name).toBe(expected.name);

      // Mutate 1 digit on each valid code -> must fail identically
      const mutatedDigit = expected.code[0] === '9' ? '0' : String(Number(expected.code[0]) + 1);
      const oneOff = mutatedDigit + expected.code.slice(1);
      expect(await unsealCode(oneOff, vault)).toBeNull();
    }

    expect(await unsealCode('', vault)).toBeNull();
    expect(await unsealCode('1234', vault)).toBeNull();
    expect(await unsealCode('00000000', vault)).toBeNull();
    expect(await unsealCode('abcdefgh', vault)).toBeNull();
  }, 60_000);

  it('never places two identical beat layouts in a row for any person', () => {
    for (const p of sourcePeople) {
      const layouts = assignBeatLayouts(p);
      expect(layouts).toHaveLength(p.beats.length);
      for (let i = 1; i < layouts.length; i += 1) {
        expect(layouts[i]).not.toBe(layouts[i - 1]);
      }
    }
  });

  it('passes WCAG AA text contrast (>= 4.5:1) across every theme surface', () => {
    for (const p of sourcePeople) {
      const surfaces = [p.theme.primary, p.theme.secondary, p.theme.surfaceAlt];
      if (p.theme.newsprint) surfaces.push(p.theme.newsprint);

      for (const bg of surfaces) {
        const chosen = pickReadableInk(bg, [
          p.theme.inkOnPrimary,
          p.theme.inkOnSecondary,
          p.theme.tertiary,
        ]);
        expect(contrastRatio(bg, chosen)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('configures rapid-fire timings and slow return beats accurately when rapidBeats is set', () => {
    for (const p of sourcePeople) {
      if (!p.rapidBeats?.length) continue;
      const slides = buildPersonalSlides(p);
      const beatSlides = slides.filter((s) => s.kind === 'beat');
      expect(beatSlides).toHaveLength(p.beats.length);

      for (const idx of p.rapidBeats) {
        expect(beatSlides[idx].rapid).toBe(true);
        expect(beatSlides[idx].durationMs).toBe(1500);
      }

      const lastRapid = Math.max(...p.rapidBeats);
      if (lastRapid + 1 < beatSlides.length) {
        expect(beatSlides[lastRapid + 1].rapid).toBe(false);
        expect(beatSlides[lastRapid + 1].slowReturn).toBe(true);
        expect(beatSlides[lastRapid + 1].durationMs).toBeGreaterThanOrEqual(4000);
      }
    }
  });
});
