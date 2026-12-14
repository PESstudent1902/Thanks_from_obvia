import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { MOTION_TOKENS } from '../styles/tokens';
import { gsapEaseOut } from '../styles/motionEase';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface MaskedTextProps {
  text: string;
  className?: string;
  as?: 'p' | 'h1' | 'h2' | 'div' | 'span';
  delaySec?: number;
  staggerSec?: number;
  durationSec?: number;
  by?: 'word' | 'line';
  paused?: boolean;
  style?: React.CSSProperties;
}

export function MaskedText({
  text,
  className = '',
  as: Tag = 'p',
  delaySec = 0.08,
  staggerSec = 0.036,
  durationSec = MOTION_TOKENS.durationEntranceSec,
  by = 'word',
  paused = false,
  style,
}: MaskedTextProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const targets = el.querySelectorAll<HTMLElement>('.mask-word-inner');
    if (targets.length === 0) return;

    tlRef.current?.kill();

    if (reduced) {
      gsap.set(targets, { yPercent: 0, opacity: 0 });
      tlRef.current = gsap.timeline({ delay: delaySec * 0.4 }).to(targets, {
        opacity: 1,
        duration: 0.36,
        stagger: 0.015,
        ease: 'none',
      });
    } else {
      gsap.set(targets, { yPercent: 112, opacity: 0.01 });
      tlRef.current = gsap.timeline({ delay: delaySec }).to(targets, {
        yPercent: 0,
        opacity: 1,
        duration: durationSec,
        stagger: staggerSec,
        ease: gsapEaseOut,
      });
    }

    return () => {
      tlRef.current?.kill();
    };
  }, [text, delaySec, staggerSec, durationSec, reduced]);

  useEffect(() => {
    if (!tlRef.current) return;
    if (paused) {
      tlRef.current.pause();
    } else {
      tlRef.current.play();
    }
  }, [paused]);

  const chunks = by === 'line' ? text.split('\n') : text.split(' ');

  return (
    <Tag
      ref={rootRef as React.RefObject<never>}
      className={className}
      style={style}
    >
      {chunks.map((chunk, idx) => (
        <span key={`${idx}-${chunk}`}>
          <span className="mask-word-wrap">
            <span className="mask-word-inner">{chunk}</span>
          </span>
          {idx < chunks.length - 1 ? (by === 'line' ? <br /> : ' ') : null}
        </span>
      ))}
    </Tag>
  );
}
