import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { UI_COPY } from '../copy/uiCopy';
import { BRAND_COLORS } from '../styles/tokens';
import { gsapEaseOut } from '../styles/motionEase';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface GateScreenProps {
  onStart: () => void;
}

export function GateScreen({ onStart }: GateScreenProps) {
  const promptRef = useRef<HTMLParagraphElement | null>(null);
  const triggeredRef = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = promptRef.current;
    if (!el) return;

    if (reduced) {
      gsap.fromTo(el, { opacity: 0 }, { opacity: 0.9, duration: 0.5 });
      return;
    }

    gsap.fromTo(
      el,
      { y: 18, opacity: 0 },
      { y: 0, opacity: 0.92, duration: 0.85, ease: gsapEaseOut, delay: 0.15 }
    );
  }, [reduced]);

  const handleActivate = () => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    onStart();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleActivate();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
      aria-label={UI_COPY.gatePrompt}
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: BRAND_COLORS.inkBlack,
        color: BRAND_COLORS.bone,
        cursor: 'pointer',
        padding: '24px',
        zIndex: 20,
      }}
    >
      <p
        ref={promptRef}
        className="t-mono"
        style={{
          margin: 0,
          fontSize: '14px',
          letterSpacing: '0.08em',
          textTransform: 'lowercase',
          textAlign: 'center',
        }}
      >
        {UI_COPY.gatePrompt}
      </p>
    </div>
  );
}
