# OBVIA New Year Thank You — Design Notes

This document records every design, typographic, palette, motion, 3D, audio, and anti-slop decision before any application code is written.

---

## 1. AI Tells Audit & Anti-Slop Plan

Below is every typical AI-generated visual, structural, and copy tell that could creep into a Wrapped-style interactive site, paired with our concrete countermeasure:

1. **Purple/indigo/violet-to-pink gradients, glowing blobs, aurora fields, floating orbs, neon-on-black defaults**
   - *Plan*: Zero multi-hue gradients anywhere. Opening brand slides live strictly in Ink Black (`#0C0B0A`), Bone (`#EFE8DA`), and Signal Orange (`#FF4A1C`). Unlocked stories switch to solid, flat architectural color fields drawn strictly from each person's palette. Ambient texture comes from subtle low-opacity animated film grain (`svg` noise / procedural grain) and subtle same-hue radial light falloff only where noted, never neon glow blobs.

2. **Gradient text, sparkle icons, emoji chrome, floating pill badges, glassmorphism cards**
   - *Plan*: Pure flat solid ink fills for all typography. Zero emojis or sparkle icons anywhere in navigation, buttons, badges, or headings (emojis/emoticons appear strictly inside message beats only where Vansh wrote `:D` or `:C`). Zero frosted-glass cards or pill labels floating above headlines. Navigation chrome consists solely of thin segmented progress bars at the top and plain, quiet micro controls for pause and audio mute.

3. **Repetitive centered-hero or uniform card-grid layouts**
   - *Plan*: Every slide uses a distinct structural layout from a curated set of 8 asymmetrical editorial compositions (type-only monumental broadside, rotated 90-degree anchor with offset column, oversized cropped background numeral with foreground statement, bottom-pinned wide editorial, split two-tone block, stepped diagonal phrase stack, 3D-led stage, and frame-locked centered statement). Adjacent slides are guaranteed by rule and test never to share a layout archetype.

4. **Generic typography (Inter, Roboto, Arial, system fonts) and weak scale contrast**
   - *Plan*: Three deliberate, self-hosted, subsetted typefaces:
     - **Bricolage Grotesque** (Weight `800` ExtraBold): expressive, slightly quirky grotesque display face with warm ink traps for massive statements, names, and oversized numerals.
     - **Instrument Serif** (Weight `400` Italic): sharp, intimate editorial italic for emotional beats and personal voice lines.
     - **JetBrains Mono** (Weight `500` Medium): crisp tabular monospace for the 8-digit vault code, keypad digits, progress timing/counters, and small mono labels.
   - Strictly **3 weights total** (`400`, `500`, `800`) across the entire site.
   - Aggressive scale contrast: display numbers up to `160px–220px` next to `12px–14px` mono metadata, tight display tracking (`-0.04em`), generous message line-height (`1.38–1.5`).

5. **Cramped spacing, missed safe areas, and unintended horizontal scroll**
   - *Plan*: Strict `8px` spacing grid (`8, 16, 24, 32, 48, 64px`), `100dvh` stage container, `env(safe-area-inset-top/bottom/left/right)` respected on all notched devices, `overflow: hidden` on the `9:16` stage so intentional decorative bleed/cropped display elements never induce horizontal scrolling at `320px`, `390px`, `430px`, `768px`, or `1440px`.

6. **Generic fade-up motion and bouncy defaults**
   - *Plan*: Centralized motion tokens in `src/styles/tokens.ts`:
     - Entrance curve: `cubic-bezier(0.16, 1, 0.3, 1)`
     - Slide transition curve: `cubic-bezier(0.76, 0, 0.24, 1)`
     - Durations: `180ms` micro interactions, `600–900ms` entrances, `1200ms+` emotional moments.
   - Text choreography splits lines/words with masked vertical rise (`overflow: hidden` line/word masks), never plain opacity fade. Outgoing slides perform directional wipes/pushes/scale-aways synchronized with left/right tap direction.
   - Continuous subtle life on idle slides (slow drifting grain + gentle pointer/device tilt parallax).
   - Full `prefers-reduced-motion` support replacing spatial translation with calm cross-dissolves and slow static poses.

7. **Generic 3D primitives (floating spheres, torus knots, bare cubes) and external HDRIs**
   - *Plan*: One persistent `<Canvas>` behind the story stage that transitions smoothly between Slide 1's extruded OBVIA wordmark, Slide 3/4's rotating 8-tumbler lock ring & vault aperture, and each person's bespoke charm. All 15 charms are sculpted multi-part procedural geometries with `MeshPhysicalMaterial` (tuned clearcoat, roughness, metalness), procedural studio light panels (zero external HDRI fetches), soft contact shadows, DPR capped at `2` (adapting to `1.5` on frame drops), paused when hidden, and paired with layered 2D SVG/CSS parallax fallbacks when WebGL is unavailable.

8. **Templated AI copy, punctuation dashes, banned words, and rewritten user messages**
   - *Plan*: Every single beat and charm caption from the Content section is stored verbatim in `content/people.source.json` and rendered without changing a single character. All UI copy (gate, keypad prompts, wrong-code messages, sign-off actions) is written in Vansh's casual lowercase voice with zero em dashes, zero en dashes, zero hyphens used as punctuation, and zero banned words (`seamless`, `elevate`, `unlock the power`, `journey`, `curated`, `crafted`, `in today's world`, `delve`, `tapestry`, `vibrant`, `game changer`). An automated lint script enforces this across all source files and built artifacts.

9. **Fake data, uniform hover scales, generic spinners, decorative noise**
   - *Plan*: Zero placeholder names, stats, or stock images. No uniform `scale(1.05)` hover rules. Loading states use a clean hairline/mono readout that fits the vault story rather than spinning circles. Every line and mark has functional meaning.

---

## 2. Typography Pairing & Type Scale

- **Display**: `Bricolage Grotesque` (800) — tight tracking (`-0.035em` to `-0.045em`), line-height `0.92–1.02`. Used for OBVIA headers, person names, monumental statements, and oversized numerals (`72px–200px`).
- **Editorial Emotion**: `Instrument Serif` (400 italic) — tracking `-0.01em`, leading `1.32–1.45`. Used for Slide 2's thank-you line, intimate message beats, and charm captions.
- **Technical / Code**: `JetBrains Mono` (500) — tabular numerals (`font-variant-numeric: tabular-nums`), tracking `0.04em`. Used for the 8-digit code boxes, keypad, countdown, slide numbers, and subtle mono annotations (`12px–15px`).
- **Subsetting & Preloading**: Self-hosted `.woff2` files in `public/fonts/`, subsetted strictly to ASCII + punctuation actually used in UI and the 15 messages. Only the Slide 1 / Gate fonts (`Bricolage Grotesque 800` and `JetBrains Mono 500`) are preloaded in `index.html`; `Instrument Serif` loads immediately as non-blocking swap font.

---

## 3. Color System

### Opening Brand Palette (Gate + Slides 1–4)
- **Ink Black**: `#0C0B0A`
- **Bone**: `#EFE8DA`
- **Signal Orange**: `#FF4A1C`

### Personal Themes (Unlocked Sequentially)
Each unlocked theme defines explicit foreground/background roles verified to pass WCAG AA (`>= 4.5:1` body, `>= 3:1` oversized display):
- **Srijita**: Wine `#5A0F1E`, Blush `#F4C9C0`, Cream `#FAF3EB` (Warm and intimate)
- **Anusha**: Ocean Blue `#0B3C8C`, Ice `#DCE9FF`, Accent Orange `#FF5A1F` (Bright, grounded)
- **Nusha**: Sage `#9DB4A0`, Paper `#F3EEE3`, Deep Ink `#18211A` (Quiet and sincere)
- **Pranshu**: Black `#101010`, Gold `#E8B923`, Bone `#F4EFE2` (Bold, proud)
- **ClassPro**: Black `#0F0F0F`, Acid Green `#A6FF00`, Charcoal `#1C1E1A` (Fast, loud)
- **Sakina**: Hot Red `#E03A2F`, Cream `#FFF6EB`, Ink `#141010` (Cheeky)
- **Ganna**: Fresh Green `#6FA83A`, Warm Yellow `#F2D45C`, Forest Ink `#13200D` (Fresh, hopeful)
- **Arav**: Midnight Navy `#0E1B4D`, Cyan `#3DDCFF`, Mist `#E8F8FF` (Cool, focused)
- **Appu**: Cartoon Yellow `#FFD21F`, Ink Black `#111110`, Off-Cream `#FFF9DC` (Playful, chaotic)
- **Chaitra**: Peach `#FFB59E`, Deep Teal `#0F5257`, Soft Cream `#FFF4EE` (Soft but loud)
- **Yash (Special Theme)**: Mustard `#F2A900`, Chutney Green `#3C7A2E`, Chili Red `#D13B1F`, Newsprint `#F4ECD8`, Printer Ink `#1A1713` (Street food energy)
- **Vibha**: Marigold `#F4A300`, Deep Maroon `#6B0F2A`, Cream `#FFF4DC` (Warm, festive)
- **Harsh**: Slate `#1F2A37`, Amber `#F2A83B`, Chalk `#F2F4F6` (Steady, curious)
- **Inchara**: Cream `#FFF3C4`, Tomato Red `#E8432E`, Ink Black `#14110F` (Funny, warm)
- **Nimale**: Warm Brown `#3B2417`, Amber `#F28C38`, Cream `#F9EEDD` (Homey, nostalgic)

---

## 4. Motion Architecture

- **Tokens (`src/styles/tokens.ts`)**:
  - `EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)'` (`power4.out` / custom bezier in GSAP)
  - `EASE_IN_OUT = 'cubic-bezier(0.76, 0, 0.24, 1)'`
  - `DURATION_MICRO = 0.18` (`180ms`)
  - `DURATION_ENTRANCE = 0.72` (`600–900ms` range)
  - `DURATION_EMOTIONAL = 1.25` (`1200ms+`)
- **Slide Transitions**:
  - Forward tap (`+1`): incoming pushes in cleanly from right/bottom edge with `EASE_IN_OUT`, outgoing compresses/shifts opposite (`-18%` travel + subtle scale `0.96`).
  - Back tap (`-1`): reverses direction symmetrically.
- **Text Choreography**:
  - Split text into masked lines/words (`overflow: hidden` inner span translating from `108%` -> `0%` with staggered timing).
  - Slide 2 holds an editorial cadence across its words so the final `!` lands independently with a crisp `180ms` micro accent + chime.
- **Auto Advance**:
  - Timed beats run at `max(4000ms, round(chars / 15 * 1000))`.
  - Press-and-hold anywhere (or spacebar / pause button) freezes the progress segment and GSAP timeline immediately.

---

## 5. Persistent 3D & Audio Architecture

- **Single Persistent Canvas**:
  - Mounted lazily via `React.lazy` once the story boots from Gate into Slide 1 so initial JS stays well under `250KB` gzipped.
  - Hosts:
    1. **Slide 1**: Extruded bevelled `OBVIA` 3D letterforms sliding from staggered Z-depths under a sweeping Signal Orange + Bone key light.
    2. **Slide 3 & 4**: Ring of 8 metallic tumbler blocks textured with `JetBrains Mono` digits rotating in space; on Slide 4 unlock, tumblers snap straight and a segmented iris/vault aperture sweeps open to flood the stage with the person's theme.
    3. **Charm Slide**: Lazy-loaded per-person charm component (`src/charms/<id>.tsx`), rotatable via smooth pointer drag, lit by procedural studio light panels and grounded over a `ContactShadows` plane.
- **Audio Engine (`src/audio/AudioEngine.ts`)**:
  - Checks for `/audio/bed.mp3` (and `/audio/yash.mp3` when Yash unlocks).
  - Automatically falls back to a warm Web Audio generative ambient score (detuned warm triangle/sine pads through an LFO-modulated lowpass filter, 4-chord progression, soft sub pulse; Yash gets a slightly brighter rhythmic pluck feel).
  - Designed SFX: crisp key tick on digit tap, soft air whoosh on slide step, resonant metallic vault clunk on unlock, clear bell chime on charm reveal and Slide 2 `!`.
  - Ducks ambient bed ~40% on the Charm slide; fades smoothly on start, mute/unmute, and tab visibility changes.

---

## 6. Vault & Privacy Plan

- `content/people.source.json` holds all 15 entries verbatim and is excluded in `.gitignore` and never imported by `src/`.
- `scripts/seal.ts` reads `content/people.source.json`, computes `SHA-256(code + GLOBAL_SALT)` as `id`, generates random 16-byte `salt` and `iv`, derives AES-GCM-256 key via PBKDF2-SHA256 (`310,000` iterations), and writes `public/vault.json` containing only `{ globalSalt, entries: [{ id, salt, iv, data }] }`.
- Client (`src/vault/unseal.ts`) hashes the entered 8-digit code, looks up the slot (or runs a dummy PBKDF2 pass if no ID matches so timing/failure behavior stays uniform), and decrypts via `crypto.subtle`.
- Build guard (`scripts/verify-dist.ts`) scans `dist/` for any distinctive snippet from `content/people.source.json` and fails the build if anything leaks.
- Content lint (`scripts/lint-copy.ts`) fails if any visible string uses `-`, `–`, or `—` as punctuation or contains any banned word from Part 2.
