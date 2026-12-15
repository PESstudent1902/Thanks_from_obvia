import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { UI_COPY } from '../copy/uiCopy';
import { BRAND_COLORS, MOTION_TOKENS } from '../styles/tokens';
import { gsapEaseOut, gsapEaseInOut } from '../styles/motionEase';
import { MaskedText } from './MaskedText';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useStoryStore } from '../store/useStoryStore';
import { audioEngine } from '../audio/AudioEngine';
import { unsealCode } from '../vault/unseal';
import { VAULT_VERSION } from 'virtual:audio-tracks';
import type { VaultFile } from '../types/story';

// Slide 1: Greetings from Obvia (paired with 3D extruded OBVIA wordmark in persistent canvas)
export function Slide1Brand() {
  const paused = useStoryStore((s) => s.paused || s.holdPaused);
  const webglAvailable = useStoryStore((s) => s.webglAvailable);
  const reduced = useReducedMotion();
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!barRef.current) return;
    if (reduced) {
      gsap.fromTo(barRef.current, { opacity: 0 }, { opacity: 1, duration: 0.4 });
      return;
    }
    gsap.fromTo(
      barRef.current,
      { scaleX: 0, transformOrigin: 'left center' },
      { scaleX: 1, duration: 0.9, delay: 0.35, ease: gsapEaseOut }
    );
  }, [reduced]);

  return (
    <section
      className="slide-frame"
      aria-label={UI_COPY.slide1Text}
      style={{
        justifyContent: 'space-between',
        pointerEvents: 'none',
      }}
    >
      <div style={{ marginTop: '8px' }}>
        <span
          className="t-mono"
          style={{
            fontSize: '11px',
            letterSpacing: '0.14em',
            color: BRAND_COLORS.signalOrange,
            textTransform: 'uppercase',
          }}
        >
          2026 / 2027
        </span>
      </div>

      {/* Fallback 2D architectural OBVIA wordmark when WebGL is disabled */}
      {!webglAvailable ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
          }}
        >
          <span
            className="t-display"
            style={{
              fontSize: 'clamp(64px, 18vw, 108px)',
              color: BRAND_COLORS.bone,
              letterSpacing: '-0.05em',
            }}
          >
            {UI_COPY.slide1Brand}
          </span>
        </div>
      ) : (
        <div style={{ flex: 1 }} />
      )}

      <div style={{ marginBottom: '24px' }}>
        <div
          ref={barRef}
          style={{
            width: '48px',
            height: '3px',
            backgroundColor: BRAND_COLORS.signalOrange,
            marginBottom: '16px',
          }}
        />
        <MaskedText
          as="h1"
          text={UI_COPY.slide1Text}
          className="t-display"
          delaySec={0.22}
          staggerSec={0.07}
          paused={paused}
          style={{
            margin: 0,
            fontSize: 'clamp(34px, 9.5vw, 50px)',
            color: BRAND_COLORS.bone,
            maxWidth: '92%',
          }}
        />
      </div>
    </section>
  );
}

// Slide 2: Type only editorial broadside, word by word rhythm, ! lands last with hit + soft chime
export function Slide2Thanks() {
  const paused = useStoryStore((s) => s.paused || s.holdPaused);
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const words = el.querySelectorAll<HTMLElement>('.s2-word');
    const bang = el.querySelector<HTMLElement>('.s2-bang');
    if (!bang) return;

    tlRef.current?.kill();

    if (reduced || paused) {
      gsap.set([...words, bang], { yPercent: 0, opacity: 0 });
      tlRef.current = gsap
        .timeline({ delay: paused ? 0.05 : 0.12 })
        .to(words, { opacity: 1, duration: 0.32, stagger: 0.015, ease: 'none' })
        .to(bang, {
          opacity: 1,
          duration: 0.2,
          onStart: () => audioEngine.playChime(true),
        });
      return () => {
        tlRef.current?.kill();
      };
    }

    gsap.set(words, { yPercent: 115, opacity: 0.01 });
    gsap.set(bang, { yPercent: -110, scale: 1.32, opacity: 0 });

    const tl = gsap.timeline({ delay: 0.18 });
    tl.to(words, {
      yPercent: 0,
      opacity: 1,
      duration: 0.56,
      stagger: 0.145,
      ease: gsapEaseOut,
    }).to(
      bang,
      {
        yPercent: 0,
        scale: 1,
        opacity: 1,
        duration: MOTION_TOKENS.durationMicroSec * 1.4,
        ease: gsapEaseInOut,
        onStart: () => audioEngine.playChime(true),
      },
      '+=0.26'
    );

    tlRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [reduced]);

  return (
    <section
      className="slide-frame"
      aria-label={`${UI_COPY.slide2Words.join(' ')}${UI_COPY.slide2Bang}`}
      style={{
        justifyContent: 'center',
        backgroundColor: BRAND_COLORS.bone,
        color: BRAND_COLORS.inkBlack,
        pointerEvents: 'none',
      }}
    >
      <div
        ref={containerRef}
        style={{
          paddingLeft: '8px',
          paddingRight: '8px',
        }}
      >
        <p
          className="t-serif"
          style={{
            margin: 0,
            fontSize: 'clamp(31px, 8.6vw, 44px)',
            lineHeight: 1.24,
            letterSpacing: '-0.02em',
            color: BRAND_COLORS.inkBlack,
          }}
        >
          {UI_COPY.slide2Words.map((word, idx) => (
            <span key={`${idx}-${word}`}>
              <span className="mask-word-wrap">
                <span className="mask-word-inner s2-word">{word}</span>
              </span>
              {idx < UI_COPY.slide2Words.length - 1 ? ' ' : ''}
            </span>
          ))}
          <span className="mask-word-wrap" style={{ marginLeft: '2px' }}>
            <span
              className="mask-word-inner s2-bang"
              style={{
                color: BRAND_COLORS.signalOrange,
                fontFamily: 'var(--font-display)',
                fontStyle: 'normal',
                fontWeight: 800,
              }}
            >
              {UI_COPY.slide2Bang}
            </span>
          </span>
        </p>
      </div>
    </section>
  );
}

// Slide 3: 3D Numeral ring rotating + freezing into lock
export function Slide3CodeIntro() {
  const paused = useStoryStore((s) => s.paused || s.holdPaused);
  const webglAvailable = useStoryStore((s) => s.webglAvailable);

  return (
    <section
      className="slide-frame"
      aria-label={UI_COPY.slide3Text}
      style={{
        justifyContent: 'space-between',
        pointerEvents: 'none',
      }}
    >
      <div style={{ marginTop: '16px', maxWidth: '88%' }}>
        <MaskedText
          as="h2"
          text={UI_COPY.slide3Text}
          className="t-display"
          delaySec={0.14}
          staggerSec={0.055}
          paused={paused}
          style={{
            margin: 0,
            fontSize: 'clamp(28px, 7.6vw, 38px)',
            lineHeight: 1.04,
            color: BRAND_COLORS.bone,
          }}
        />
      </div>

      {!webglAvailable ? (
        <div
          className="t-mono"
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
            fontSize: '28px',
            color: BRAND_COLORS.signalOrange,
          }}
        >
          {'08419263'.split('').map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
      ) : null}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: '8px',
        }}
      >
        <span
          className="t-mono"
          style={{
            fontSize: '12px',
            color: BRAND_COLORS.signalOrange,
            letterSpacing: '0.08em',
          }}
        >
          8 digits
        </span>
        <span
          aria-hidden="true"
          className="t-display"
          style={{
            fontSize: 'clamp(112px, 32vw, 156px)',
            lineHeight: 0.78,
            color: 'rgba(239, 232, 218, 0.08)',
            marginRight: '-20px',
            marginBottom: '-18px',
          }}
        >
          08
        </span>
      </div>
    </section>
  );
}

// Slide 4: Interactive vault code entry + custom keypad
export function Slide4Unlock() {
  const [digits, setDigits] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [shaking, setShaking] = useState(false);
  const [countdown, setCountdown] = useState<number>(0);
  const [nativeFocused, setNativeFocused] = useState(false);
  const [colorFloodReady, setColorFloodReady] = useState(false);

  const vaultRef = useRef<VaultFile | null>(null);
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);
  const submittingRef = useRef(false);

  const unlockPhase = useStoryStore((s) => s.unlockPhase);
  const wrongAttempts = useStoryStore((s) => s.wrongAttempts);
  const lockoutUntil = useStoryStore((s) => s.lockoutUntil);
  const person = useStoryStore((s) => s.person);

  const setUnlockPhase = useStoryStore((s) => s.setUnlockPhase);
  const recordWrongAttempt = useStoryStore((s) => s.recordWrongAttempt);
  const clearLockoutIfExpired = useStoryStore((s) => s.clearLockoutIfExpired);
  const unlockPerson = useStoryStore((s) => s.unlockPerson);
  const enterPersonalSequence = useStoryStore((s) => s.enterPersonalSequence);

  // Fetch vault.json lazily on Slide 4 mount with version query + no-store to prevent stale CDN/browser cache
  useEffect(() => {
    let active = true;
    fetch(`/vault.json?v=${VAULT_VERSION}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: VaultFile) => {
        if (active) vaultRef.current = data;
      })
      .catch(() => {
        // handled on submit if missing
      });
    return () => {
      active = false;
    };
  }, []);

  // Lockout countdown interval
  useEffect(() => {
    if (!lockoutUntil) {
      setCountdown(0);
      return;
    }

    const updateCountdown = () => {
      const remaining = Math.ceil((lockoutUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setCountdown(0);
        clearLockoutIfExpired();
        setErrorMsg('');
      } else {
        setCountdown(remaining);
      }
    };

    updateCountdown();
    const id = window.setInterval(updateCountdown, 250);
    return () => window.clearInterval(id);
  }, [lockoutUntil, clearLockoutIfExpired]);

  const submitCode = async (code: string) => {
    if (submittingRef.current || countdown > 0) return;
    submittingRef.current = true;
    setUnlockPhase('checking');
    setErrorMsg('');

    try {
      if (!vaultRef.current) {
        const res = await fetch(`/vault.json?v=${VAULT_VERSION}`, { cache: 'no-store' });
        vaultRef.current = (await res.json()) as VaultFile;
      }

      const result = await unsealCode(code, vaultRef.current);

      if (result) {
        audioEngine.playVaultClunk();
        unlockPerson(result);
        void audioEngine.setMode(result.special ? 'playful' : 'default');
        // Let 3D vault door swing open (~380ms), then flood screen with person's color theme
        window.setTimeout(() => {
          setColorFloodReady(true);
        }, 380);
        window.setTimeout(() => {
          enterPersonalSequence();
        }, 1220);
      } else {
        recordWrongAttempt();
        setDigits('');
        setShaking(true);
        const msgList = UI_COPY.wrongCodeLines;
        setErrorMsg(msgList[wrongAttempts % msgList.length]);
        window.setTimeout(() => setShaking(false), 380);
      }
    } catch {
      recordWrongAttempt();
      setDigits('');
      setShaking(true);
      setErrorMsg(UI_COPY.wrongCodeLines[0]);
      window.setTimeout(() => setShaking(false), 380);
    } finally {
      submittingRef.current = false;
    }
  };

  const pushDigit = (digit: string) => {
    if (countdown > 0 || unlockPhase === 'checking' || unlockPhase === 'opening') return;
    if (!/^\d$/.test(digit) || digits.length >= 8) return;

    const next = digits + digit;
    audioEngine.playTick(next.length);
    setErrorMsg('');
    setDigits(next);

    if (next.length === 8) {
      void submitCode(next);
    }
  };

  const popDigit = () => {
    if (countdown > 0 || unlockPhase === 'checking' || unlockPhase === 'opening') return;
    if (digits.length === 0) return;
    audioEngine.playTick(-2);
    setDigits((prev) => prev.slice(0, -1));
  };

  const clearDigits = () => {
    if (countdown > 0 || unlockPhase === 'checking' || unlockPhase === 'opening') return;
    if (digits.length === 0) return;
    audioEngine.playTick(-3);
    setDigits('');
  };

  // Desktop keyboard typing & pasting (without requiring focus inside input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Ignore if hidden input already focused and handles it via onChange/onKeyDown
      if (document.activeElement === hiddenInputRef.current) return;

      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        popDigit();
      } else if (e.key === 'Delete' || e.key === 'Escape') {
        e.preventDefault();
        clearDigits();
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      const raw = e.clipboardData?.getData('text') ?? '';
      const clean = raw.replace(/\D/g, '').slice(0, 8);
      if (clean.length > 0) {
        e.preventDefault();
        if (countdown > 0 || unlockPhase === 'checking' || unlockPhase === 'opening') return;
        audioEngine.playTick(clean.length);
        setErrorMsg('');
        setDigits(clean);
        if (clean.length === 8) {
          void submitCode(clean);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  });

  const handleBoxTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Only open system keyboard when user specifically taps one of the digit boxes
    hiddenInputRef.current?.focus();
  };

  const handleHiddenInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = e.target.value.replace(/\D/g, '').slice(0, 8);
    if (clean.length > digits.length) {
      audioEngine.playTick(clean.length);
    }
    setErrorMsg('');
    setDigits(clean);
    if (clean.length === 8) {
      hiddenInputRef.current?.blur();
      void submitCode(clean);
    }
  };

  const isOpening = unlockPhase === 'opening' && Boolean(person);
  const isFlooded = isOpening && colorFloodReady && Boolean(person);

  return (
    <section
      className="slide-frame"
      aria-label={UI_COPY.slide4Prompt}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        justifyContent: 'space-between',
        backgroundColor: isFlooded && person ? person.theme.primary : 'transparent',
        color: isFlooded && person ? person.theme.inkOnPrimary : BRAND_COLORS.bone,
        transition: `background-color 520ms ${MOTION_TOKENS.easeOutCss}, color 420ms ${MOTION_TOKENS.easeOutCss}`,
      }}
    >
      {/* Hidden input used ONLY when user taps a digit box */}
      <input
        ref={hiddenInputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        aria-label={UI_COPY.slide4Prompt}
        value={digits}
        onChange={handleHiddenInputChange}
        onFocus={() => setNativeFocused(true)}
        onBlur={() => setNativeFocused(false)}
        style={{
          position: 'absolute',
          opacity: 0,
          pointerEvents: 'none',
          width: '1px',
          height: '1px',
        }}
      />

      <div style={{ marginTop: '4px' }}>
        <p
          className="t-serif"
          style={{
            margin: 0,
            fontSize: 'clamp(26px, 7.2vw, 36px)',
            lineHeight: 1.15,
            color: isFlooded && person ? person.theme.inkOnPrimary : BRAND_COLORS.bone,
          }}
        >
          {isOpening ? UI_COPY.slide4Unlocked : UI_COPY.slide4Prompt}
        </p>
      </div>

      {/* Breathing window for the 3D numeral lock & vault aperture behind */}
      <div style={{ flex: '1 1 36px', minHeight: '28px' }} />

      {/* 8 digit boxes */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div
          className={shaking ? 'animate-shake' : ''}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 1fr)',
            gap: '6px',
          }}
        >
          {Array.from({ length: 8 }).map((_, idx) => {
            const char = digits[idx] ?? '';
            const isCurrent = idx === digits.length && unlockPhase === 'locked';
            return (
              <button
                key={idx}
                type="button"
                onClick={handleBoxTap}
                aria-label={`digit ${idx + 1} ${char ? char : 'empty'}`}
                style={{
                  height: '52px',
                  borderRadius: '6px',
                  border: isCurrent
                    ? `2px solid ${BRAND_COLORS.signalOrange}`
                    : `1px solid ${
                        isFlooded && person
                          ? person.theme.inkOnPrimary
                          : 'rgba(239, 232, 218, 0.35)'
                      }`,
                  backgroundColor: char
                    ? isFlooded && person
                      ? 'rgba(255, 255, 255, 0.14)'
                      : 'rgba(239, 232, 218, 0.1)'
                    : 'rgba(12, 11, 10, 0.45)',
                  color: isFlooded && person ? person.theme.inkOnPrimary : BRAND_COLORS.bone,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '20px',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'text',
                  padding: 0,
                  transition: `border-color 180ms ${MOTION_TOKENS.easeOutCss}`,
                }}
              >
                {char}
              </button>
            );
          })}
        </div>

        {/* Status / live error region */}
        <div
          aria-live="polite"
          className="t-mono"
          style={{
            minHeight: '24px',
            fontSize: '12px',
            lineHeight: 1.4,
            color:
              countdown > 0 || errorMsg
                ? BRAND_COLORS.signalOrange
                : 'rgba(239, 232, 218, 0.72)',
          }}
        >
          {countdown > 0
            ? `${UI_COPY.lockoutPrefix}${countdown}${UI_COPY.lockoutSuffix}`
            : unlockPhase === 'checking'
            ? UI_COPY.slide4Checking
            : errorMsg}
        </div>
      </div>

      {/* Custom on-screen keypad (never triggers mobile system keyboard; hides while native input focused) */}
      {!nativeFocused ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
            marginTop: '12px',
            marginBottom: '4px',
            opacity: isOpening ? 0 : 1,
            pointerEvents: isOpening ? 'none' : 'auto',
            transition: `opacity 240ms ${MOTION_TOKENS.easeOutCss}`,
          }}
        >
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
          <button
            key={num}
            type="button"
            disabled={countdown > 0 || unlockPhase === 'checking'}
            onClick={() => pushDigit(num)}
            className="t-mono"
            style={{
              height: '52px',
              borderRadius: '8px',
              border: '1px solid rgba(239, 232, 218, 0.22)',
              backgroundColor: 'rgba(239, 232, 218, 0.06)',
              color: BRAND_COLORS.bone,
              fontSize: '20px',
              cursor: countdown > 0 ? 'not-allowed' : 'pointer',
              opacity: countdown > 0 ? 0.4 : 1,
            }}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          disabled={countdown > 0 || digits.length === 0}
          onClick={clearDigits}
          className="t-mono"
          style={{
            height: '52px',
            borderRadius: '8px',
            border: '1px solid rgba(239, 232, 218, 0.16)',
            backgroundColor: 'transparent',
            color: 'rgba(239, 232, 218, 0.78)',
            fontSize: '12px',
            letterSpacing: '0.06em',
            cursor: 'pointer',
          }}
        >
          {UI_COPY.keypadClear}
        </button>

        <button
          type="button"
          disabled={countdown > 0 || unlockPhase === 'checking'}
          onClick={() => pushDigit('0')}
          className="t-mono"
          style={{
            height: '52px',
            borderRadius: '8px',
            border: '1px solid rgba(239, 232, 218, 0.22)',
            backgroundColor: 'rgba(239, 232, 218, 0.06)',
            color: BRAND_COLORS.bone,
            fontSize: '20px',
            cursor: countdown > 0 ? 'not-allowed' : 'pointer',
            opacity: countdown > 0 ? 0.4 : 1,
          }}
        >
          0
        </button>

        <button
          type="button"
          disabled={countdown > 0 || digits.length === 0}
          onClick={popDigit}
          className="t-mono"
          style={{
            height: '52px',
            borderRadius: '8px',
            border: '1px solid rgba(239, 232, 218, 0.16)',
            backgroundColor: 'transparent',
            color: BRAND_COLORS.signalOrange,
            fontSize: '12px',
            letterSpacing: '0.06em',
            cursor: 'pointer',
          }}
        >
          {UI_COPY.keypadDel}
        </button>
      </div>
      ) : null}
    </section>
  );
}
