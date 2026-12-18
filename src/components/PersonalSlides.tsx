import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { BeatLayoutVariant, PersonPayload } from '../types/story';
import { getNameComposition } from '../story/layoutAssignment';
import { pickReadableInk } from '../utils/colorContrast';
import { MaskedText } from './MaskedText';
import { useStoryStore } from '../store/useStoryStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { gsapEaseOut, gsapEaseInOut } from '../styles/motionEase';
import { UI_COPY } from '../copy/uiCopy';
import { audioEngine } from '../audio/AudioEngine';
import { CharmFallback2D } from './CharmFallback2D';
import { exportCharmCard } from '../utils/exportCharmCard';

// 1. Personal Name Slide — unique architectural composition per person
export function NameSlide({ person }: { person: PersonPayload }) {
  const paused = useStoryStore((s) => s.paused || s.holdPaused);
  const reduced = useReducedMotion();
  const comp = getNameComposition(person);
  const blockRef = useRef<HTMLDivElement | null>(null);

  const bg = person.special && person.theme.newsprint
    ? person.theme.newsprint
    : comp.useInvertedSurface
    ? person.theme.secondary
    : person.theme.primary;
  const fg = pickReadableInk(bg, [
    person.theme.inkOnPrimary,
    person.theme.inkOnSecondary,
    person.theme.tertiary,
  ]);
  const accent = person.special ? person.theme.tertiary : person.theme.accent;
  const nameSize =
    person.name.length >= 7
      ? 'clamp(46px, 14.5vw, 76px)'
      : 'clamp(56px, 18vw, 94px)';

  useEffect(() => {
    const el = blockRef.current;
    if (!el) return;
    if (reduced) {
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.45 });
      return;
    }
    gsap.fromTo(
      el,
      { y: 26, opacity: 0.01 },
      { y: 0, opacity: 1, duration: 0.84, ease: gsapEaseOut }
    );
  }, [person.id, reduced]);

  if (person.special) {
    // Yash vada pav themed newsprint front page
    return (
      <section
        className="slide-frame yash-newsprint-rules"
        aria-label={person.name}
        style={{
          backgroundColor: bg,
          color: fg,
          justifyContent: 'space-between',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: `3px solid ${fg}`,
            borderBottom: `1px solid ${fg}`,
            padding: '8px 0',
          }}
        >
          <span className="t-mono" style={{ fontSize: '11px', letterSpacing: '0.1em' }}>
            SPECIAL EDITION
          </span>
          <span
            className="t-mono"
            style={{
              fontSize: '11px',
              backgroundColor: person.theme.secondary,
              color: '#F4ECD8',
              padding: '2px 8px',
            }}
          >
            GARAM
          </span>
        </div>

        <div ref={blockRef} style={{ position: 'relative' }}>
          <div
            style={{
              backgroundColor: person.theme.primary,
              color: '#1A1713',
              padding: '20px 16px',
              border: `2px solid #1A1713`,
            }}
          >
            <h1
              className="t-display"
              style={{
                margin: 0,
                fontSize: 'clamp(64px, 21vw, 108px)',
                lineHeight: 0.88,
                color: '#1A1713',
              }}
            >
              {person.name}
            </h1>
          </div>
          <p
            className="t-mono"
            style={{
              marginTop: '14px',
              marginBottom: 0,
              fontSize: '13px',
              color: person.theme.tertiary,
              letterSpacing: '0.04em',
            }}
          >
            {person.monoSubtitle}
          </p>
        </div>

        <div
          style={{
            height: '12px',
            width: '100%',
            backgroundColor: accent,
          }}
        />
      </section>
    );
  }

  return (
    <section
      className="slide-frame"
      aria-label={person.name}
      style={{
        backgroundColor: bg,
        color: fg,
        justifyContent:
          comp.variant === 'band-cut'
            ? 'center'
            : comp.variant === 'corner-poster'
            ? 'flex-end'
            : 'space-between',
        pointerEvents: 'none',
      }}
    >
      {/* Decorative cropped watermark in overflow-hidden background */}
      <span
        aria-hidden="true"
        className="t-display"
        style={{
          position: 'absolute',
          top: comp.variant === 'corner-poster' ? '14%' : '-6%',
          right: '-18%',
          fontSize: 'clamp(140px, 42vw, 210px)',
          lineHeight: 0.82,
          opacity: 0.075,
          transform: `rotate(${comp.rotateGhostDeg}deg)`,
          whiteSpace: 'nowrap',
          color: fg,
          pointerEvents: 'none',
        }}
      >
        {person.name}
      </span>

      {comp.variant === 'vertical-rail' ? (
        <div
          className="t-mono"
          style={{
            position: 'absolute',
            left: '16px',
            bottom: '36px',
            writingMode: 'vertical-rl',
            transform: 'rotate(180deg)',
            fontSize: '12px',
            letterSpacing: '0.1em',
            opacity: 0.72,
          }}
        >
          {person.monoSubtitle}
        </div>
      ) : (
        <div style={{ marginTop: '8px' }}>
          <span
            className="t-mono"
            style={{
              fontSize: '11px',
              letterSpacing: '0.09em',
              opacity: 0.76,
            }}
          >
            {person.theme.mood}
          </span>
        </div>
      )}

      <div
        ref={blockRef}
        style={{
          textAlign: comp.align,
          paddingLeft: comp.variant === 'vertical-rail' ? '36px' : '0',
          marginBottom: comp.variant === 'corner-poster' ? '28px' : '0',
        }}
      >
        <MaskedText
          as="h1"
          text={person.name}
          className={
            comp.variant === 'giant-bleed-serif' ? 't-serif' : 't-display'
          }
          delaySec={0.08}
          staggerSec={0.08}
          paused={paused}
          style={{
            margin: 0,
            fontSize: nameSize,
            lineHeight: comp.variant === 'giant-bleed-serif' ? 0.96 : 0.9,
            color: fg,
          }}
        />
        {comp.variant !== 'vertical-rail' ? (
          <p
            className="t-mono"
            style={{
              marginTop: '16px',
              marginBottom: 0,
              fontSize: '13px',
              lineHeight: 1.45,
              opacity: 0.84,
              color: fg,
            }}
          >
            {person.monoSubtitle}
          </p>
        ) : null}
      </div>

      {comp.variant !== 'corner-poster' && comp.variant !== 'band-cut' ? (
        <div
          style={{
            width: '56px',
            height: '4px',
            backgroundColor: pickReadableInk(bg, [accent, fg]) === fg ? fg : accent,
            alignSelf: comp.align === 'right' ? 'flex-end' : 'flex-start',
          }}
        />
      ) : null}
    </section>
  );
}

// 2. Personal Beat Slide — 8 distinct non-repeating editorial compositions
interface BeatSlideProps {
  person: PersonPayload;
  beatIndex: number;
  layout: BeatLayoutVariant;
  rapid?: boolean;
  slowReturn?: boolean;
}

export function BeatSlide({
  person,
  beatIndex,
  layout,
  rapid = false,
  slowReturn = false,
}: BeatSlideProps) {
  const paused = useStoryStore((s) => s.paused || s.holdPaused);
  const reduced = useReducedMotion();
  const text = person.beats[beatIndex];
  const numeral = String(beatIndex + 1).padStart(2, '0');
  const frameRef = useRef<HTMLDivElement | null>(null);

  const textDelay = rapid ? 0.01 : slowReturn ? 0.22 : 0.08;
  const textStagger = rapid ? 0.02 : slowReturn ? 0.055 : 0.036;
  const textDuration = rapid ? 0.18 : slowReturn ? 0.94 : 0.72;

  useEffect(() => {
    const el = frameRef.current;
    if (!el || reduced) return;
    if (layout === 'rotated-anchor') {
      gsap.fromTo(
        el,
        { x: rapid ? 12 : 26 },
        { x: 0, duration: rapid ? 0.16 : 0.72, ease: gsapEaseOut }
      );
    } else if (layout === 'split-duotone') {
      gsap.fromTo(
        el,
        { y: rapid ? 10 : 18 },
        { y: 0, duration: rapid ? 0.18 : 0.78, ease: gsapEaseInOut }
      );
    }
  }, [layout, beatIndex, rapid, reduced]);

  // Adaptive readable text size depending on message length
  const fontSize =
    text.length > 115
      ? 'clamp(22px, 5.8vw, 29px)'
      : text.length > 75
      ? 'clamp(25px, 6.6vw, 33px)'
      : 'clamp(29px, 7.6vw, 40px)';

  const primaryBg = person.theme.primary;
  const secondaryBg = person.theme.secondary;
  const altBg = person.theme.surfaceAlt;

  const renderByLayout = () => {
    switch (layout) {
      case 'broadside-editorial': {
        const bg = primaryBg;
        const fg = pickReadableInk(bg, [person.theme.inkOnPrimary, person.theme.tertiary]);
        return (
          <section
            className="slide-frame"
            style={{ backgroundColor: bg, color: fg, justifyContent: 'space-between', pointerEvents: 'none' }}
          >
            <span
              aria-hidden="true"
              className="t-display"
              style={{
                position: 'absolute',
                top: '-24px',
                right: '-14px',
                fontSize: 'clamp(140px, 42vw, 200px)',
                lineHeight: 0.85,
                opacity: 0.09,
                color: fg,
              }}
            >
              {numeral}
            </span>
            <div style={{ height: '24px' }} />
            <div ref={frameRef} style={{ maxWidth: '94%' }}>
              <MaskedText
                as="p"
                text={text}
                className="t-serif"
                delaySec={textDelay}
                staggerSec={textStagger}
                durationSec={textDuration}
                paused={paused}
                style={{ margin: 0, fontSize, lineHeight: 1.28, color: fg }}
              />
            </div>
            <span className="t-mono" style={{ fontSize: '12px', opacity: 0.72 }}>
              {numeral} / {person.name}
            </span>
          </section>
        );
      }

      case 'rotated-anchor': {
        const bg = person.special && person.theme.newsprint ? person.theme.newsprint : secondaryBg;
        const fg = pickReadableInk(bg, [person.theme.inkOnSecondary, person.theme.inkOnPrimary]);
        return (
          <section
            className={`slide-frame ${person.special ? 'yash-newsprint-rules' : ''}`}
            style={{ backgroundColor: bg, color: fg, justifyContent: 'flex-end', pointerEvents: 'none' }}
          >
            <span
              aria-hidden="true"
              className="t-mono"
              style={{
                position: 'absolute',
                top: '84px',
                left: '16px',
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                fontSize: '12px',
                letterSpacing: '0.12em',
                opacity: 0.72,
              }}
            >
              NOTE {numeral}
            </span>
            <div ref={frameRef} style={{ paddingLeft: '32px', paddingBottom: '20px', textAlign: 'right' }}>
              <MaskedText
                as="p"
                text={text}
                className="t-display"
                delaySec={textDelay}
                staggerSec={textStagger}
                durationSec={textDuration}
                paused={paused}
                style={{
                  margin: 0,
                  fontSize: text.length > 95 ? 'clamp(22px, 5.8vw, 28px)' : 'clamp(26px, 6.8vw, 35px)',
                  lineHeight: 1.06,
                  color: fg,
                }}
              />
            </div>
          </section>
        );
      }

      case 'cropped-numeral': {
        const bg = altBg;
        const fg = pickReadableInk(bg, [person.theme.tertiary, person.theme.inkOnPrimary, person.theme.secondary]);
        const numColor = person.theme.accent;
        return (
          <section
            className="slide-frame"
            style={{ backgroundColor: bg, color: fg, justifyContent: 'center', pointerEvents: 'none' }}
          >
            <span
              aria-hidden="true"
              className="t-display"
              style={{
                position: 'absolute',
                left: '-26px',
                bottom: '32px',
                fontSize: 'clamp(160px, 46vw, 220px)',
                lineHeight: 0.78,
                color: numColor,
                opacity: 0.16,
              }}
            >
              {numeral}
            </span>
            <div ref={frameRef} style={{ paddingLeft: '24px' }}>
              <MaskedText
                as="p"
                text={text}
                className="t-serif"
                delaySec={textDelay}
                staggerSec={textStagger}
                durationSec={textDuration}
                paused={paused}
                style={{ margin: 0, fontSize, lineHeight: 1.3, color: fg }}
              />
            </div>
          </section>
        );
      }

      case 'bottom-pinned': {
        const bg = person.special ? person.theme.secondary : primaryBg;
        const fg = pickReadableInk(bg, [person.theme.inkOnPrimary, person.theme.inkOnSecondary, person.theme.tertiary]);
        return (
          <section
            className="slide-frame"
            style={{ backgroundColor: bg, color: fg, justifyContent: 'flex-end', pointerEvents: 'none' }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '12px',
                backgroundColor: person.theme.accent,
              }}
            />
            <div ref={frameRef} style={{ marginBottom: '20px' }}>
              <div style={{ width: '100%', height: '1px', backgroundColor: fg, opacity: 0.35, marginBottom: '18px' }} />
              <MaskedText
                as="p"
                text={text}
                className="t-serif"
                delaySec={textDelay}
                staggerSec={textStagger}
                durationSec={textDuration}
                paused={paused}
                style={{ margin: 0, fontSize, lineHeight: 1.28, color: fg }}
              />
              <div className="t-mono" style={{ marginTop: '18px', fontSize: '11px', opacity: 0.72 }}>
                {numeral}
              </div>
            </div>
          </section>
        );
      }

      case 'split-duotone': {
        const topBg = person.special ? person.theme.primary : secondaryBg;
        const bottomBg = person.special ? person.theme.tertiary : primaryBg;
        const topFg = pickReadableInk(topBg, [person.theme.inkOnSecondary, person.theme.inkOnPrimary]);
        const bottomFg = pickReadableInk(bottomBg, [person.theme.inkOnPrimary, '#F4ECD8']);
        return (
          <section
            className="slide-frame"
            style={{ padding: 0, backgroundColor: bottomBg, color: bottomFg, pointerEvents: 'none' }}
          >
            <div
              style={{
                height: '36%',
                backgroundColor: topBg,
                color: topFg,
                padding: 'calc(env(safe-area-inset-top, 0px) + 68px) 24px 20px',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
              }}
            >
              <span className="t-display" style={{ fontSize: '64px', lineHeight: 0.86 }}>
                {numeral}
              </span>
              <span className="t-mono" style={{ fontSize: '12px', opacity: 0.8 }}>
                {person.name}
              </span>
            </div>
            <div
              ref={frameRef}
              style={{
                flex: 1,
                padding: '32px 24px calc(env(safe-area-inset-bottom, 0px) + 28px)',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <MaskedText
                as="p"
                text={text}
                className="t-serif"
                delaySec={textDelay}
                staggerSec={textStagger}
                durationSec={textDuration}
                paused={paused}
                style={{ margin: 0, fontSize, lineHeight: 1.28, color: bottomFg }}
              />
            </div>
          </section>
        );
      }

      case 'stepped-stack': {
        const bg = altBg;
        const fg = pickReadableInk(bg, [person.theme.tertiary, person.theme.inkOnPrimary]);
        const mid = Math.ceil(text.length / 2);
        const splitAt = text.indexOf(' ', mid);
        const partA = splitAt > 0 ? text.slice(0, splitAt) : text;
        const partB = splitAt > 0 ? text.slice(splitAt + 1) : '';
        return (
          <section
            className="slide-frame"
            style={{ backgroundColor: bg, color: fg, justifyContent: 'center', gap: '28px', pointerEvents: 'none' }}
          >
            <div style={{ maxWidth: '88%' }}>
              <MaskedText
                as="p"
                text={partA}
                className="t-display"
                delaySec={textDelay}
                staggerSec={textStagger}
                durationSec={textDuration}
                paused={paused}
                style={{
                  margin: 0,
                  fontSize: text.length > 90 ? 'clamp(22px, 5.8vw, 28px)' : 'clamp(26px, 6.8vw, 34px)',
                  lineHeight: 1.06,
                  color: fg,
                }}
              />
            </div>
            {partB ? (
              <div style={{ maxWidth: '88%', alignSelf: 'flex-end', textAlign: 'right' }}>
                <MaskedText
                  as="p"
                  text={partB}
                  className="t-serif"
                  delaySec={rapid ? 0.06 : slowReturn ? 0.36 : 0.28}
                  staggerSec={textStagger}
                  durationSec={textDuration}
                  paused={paused}
                  style={{ margin: 0, fontSize, lineHeight: 1.26, color: fg }}
                />
              </div>
            ) : null}
          </section>
        );
      }

      case 'framed-asymmetry': {
        const bg = primaryBg;
        const fg = pickReadableInk(bg, [person.theme.inkOnPrimary, person.theme.tertiary]);
        return (
          <section
            className="slide-frame"
            style={{ backgroundColor: bg, color: fg, justifyContent: 'center', pointerEvents: 'none' }}
          >
            <div
              ref={frameRef}
              style={{
                border: `2px solid ${fg}`,
                padding: '28px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="t-mono" style={{ fontSize: '11px', opacity: 0.78 }}>
                  {numeral}
                </span>
                <span style={{ width: '24px', height: '3px', backgroundColor: fg }} />
              </div>
              <MaskedText
                as="p"
                text={text}
                className="t-serif"
                delaySec={textDelay}
                staggerSec={textStagger}
                durationSec={textDuration}
                paused={paused}
                style={{ margin: 0, fontSize, lineHeight: 1.3, color: fg }}
              />
            </div>
          </section>
        );
      }

      case 'vadapav-press': {
        const bg = person.theme.newsprint ?? '#F4ECD8';
        const fg = '#1A1713';
        return (
          <section
            className="slide-frame yash-newsprint-rules"
            style={{ backgroundColor: bg, color: fg, justifyContent: 'space-between', pointerEvents: 'none' }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                borderBottom: `2px solid ${fg}`,
                paddingBottom: '8px',
              }}
            >
              <span className="t-mono" style={{ fontSize: '11px' }}>MUMBAI PRESS</span>
              <span className="t-mono" style={{ fontSize: '11px', color: person.theme.tertiary }}>
                NO {numeral}
              </span>
            </div>

            <div
              ref={frameRef}
              style={{
                borderLeft: `6px solid ${person.theme.primary}`,
                paddingLeft: '16px',
              }}
            >
              <MaskedText
                as="p"
                text={text}
                className="t-serif"
                paused={paused}
                style={{ margin: 0, fontSize: 'clamp(28px, 7.6vw, 38px)', lineHeight: 1.24, color: fg }}
              />
            </div>

            <div
              style={{
                display: 'inline-block',
                alignSelf: 'flex-end',
                backgroundColor: person.theme.secondary,
                color: '#F4ECD8',
                padding: '4px 10px',
              }}
            >
              <span className="t-mono" style={{ fontSize: '11px' }}>EXTRA CHUTNEY</span>
            </div>
          </section>
        );
      }
    }
  };

  return renderByLayout();
}

// 3. Personal Charm Slide — transparent showcase over real-time 3D charm + drag rotate
interface CharmSlideProps {
  person: PersonPayload;
  onDragDelta: (dx: number, dy: number) => void;
  onCharmTap?: () => void;
  isOutgoing?: boolean;
}

export function CharmSlide({
  person,
  onDragDelta,
  onCharmTap,
  isOutgoing = false,
}: CharmSlideProps) {
  const webglAvailable = useStoryStore((s) => s.webglAvailable);
  const charmReady = useStoryStore((s) => s.charmReady);
  const setDragPaused = useStoryStore((s) => s.setDragPaused);
  const paused = useStoryStore((s) => s.paused || s.holdPaused);
  const nextSlide = useStoryStore((s) => s.nextSlide);
  const prevSlide = useStoryStore((s) => s.prevSlide);

  const bg = person.theme.surfaceAlt;
  const fg = pickReadableInk(bg, [person.theme.tertiary, person.theme.inkOnPrimary, person.theme.secondary]);

  const dragRef = useRef<{ active: boolean; x: number; y: number; moved: number; downX: number }>({
    active: false,
    x: 0,
    y: 0,
    moved: 0,
    downX: 0,
  });

  useEffect(() => {
    if (isOutgoing) return;
    audioEngine.setDucked(true);
    const hasCustomPurr = person.charmId === 'tabbycat';

    const revealTimer = window.setTimeout(() => {
      if (hasCustomPurr) {
        audioEngine.playChime(true);
        audioEngine.startPurr();
      } else if (person.charmId !== 'twinducks' && person.charmId !== 'energycans') {
        audioEngine.playChime(false);
      }
    }, 45);

    return () => {
      window.clearTimeout(revealTimer);
      if (hasCustomPurr) {
        audioEngine.stopPurr();
      }
      audioEngine.setDucked(false);
    };
  }, [person.id, person.charmId, isOutgoing]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      moved: 0,
      downX: e.clientX,
    };
    setDragPaused(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    dragRef.current.moved += Math.hypot(dx, dy);
    onDragDelta(dx, dy);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const wasTap = dragRef.current.moved < 8;
    const stageEl = e.currentTarget.closest('.story-stage');
    const rect = (stageEl ?? e.currentTarget).getBoundingClientRect();
    const relX = (dragRef.current.downX - rect.left) / rect.width;
    dragRef.current.active = false;
    setDragPaused(false);

    if (wasTap) {
      if (relX < 0.3) {
        audioEngine.playWhoosh(-1);
        prevSlide();
      } else if (relX > 0.68) {
        audioEngine.playWhoosh(1);
        nextSlide();
      } else {
        onCharmTap?.();
      }
    }
  };

  const hintText =
    person.charmId === 'twinducks' ||
    person.charmId === 'basketball' ||
    person.charmId === 'energycans'
      ? UI_COPY.charmTapDragHint
      : UI_COPY.charmDragHint;

  return (
    <section
      className="slide-frame"
      aria-label={person.charmCaption}
      style={{
        backgroundColor: webglAvailable ? 'transparent' : bg,
        color: fg,
        justifyContent: 'space-between',
        pointerEvents: 'auto',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current.active = false;
        setDragPaused(false);
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="t-mono" style={{ fontSize: '11px', opacity: 0.72 }}>
          {hintText}
        </span>
        <span className="t-mono" style={{ fontSize: '11px', opacity: 0.72 }}>
          {person.name}
        </span>
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'grab',
        }}
      >
        {!webglAvailable || !charmReady ? (
          <CharmFallback2D charmId={person.charmId} theme={person.theme} />
        ) : null}
      </div>

      <div style={{ marginBottom: '12px', textAlign: 'center' }}>
        <MaskedText
          as="p"
          text={person.charmCaption}
          className="t-serif"
          delaySec={0.08}
          staggerSec={0.024}
          durationSec={0.82}
          paused={paused}
          style={{
            margin: 0,
            fontSize: 'clamp(22px, 5.8vw, 28px)',
            lineHeight: 1.32,
            color: fg,
          }}
        />
      </div>
    </section>
  );
}

// 4. Sign Off Slide — hand drawn Vansh signature + save your charm + watch again
interface SignOffSlideProps {
  person: PersonPayload;
  captureCharmSnapshot: () => Promise<string | null>;
}

export function SignOffSlide({ person, captureCharmSnapshot }: SignOffSlideProps) {
  const watchAgain = useStoryStore((s) => s.watchAgain);
  const reduced = useReducedMotion();
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const sigPathRef = useRef<SVGPathElement | null>(null);

  const bg = person.special && person.theme.newsprint
    ? person.theme.newsprint
    : person.theme.primary;
  const fg = pickReadableInk(bg, [
    person.theme.inkOnPrimary,
    person.theme.inkOnSecondary,
    person.theme.tertiary,
  ]);

  useEffect(() => {
    const path = sigPathRef.current;
    if (!path) return;
    const len = path.getTotalLength();
    if (reduced) {
      gsap.set(path, { strokeDasharray: len, strokeDashoffset: 0 });
      return;
    }
    gsap.fromTo(
      path,
      { strokeDasharray: len, strokeDashoffset: len },
      { strokeDashoffset: 0, duration: 1.35, delay: 0.35, ease: gsapEaseOut }
    );
  }, [person.id, reduced]);

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (saveState === 'saving') return;
    setSaveState('saving');
    try {
      const snap = await captureCharmSnapshot();
      await exportCharmCard(person, snap);
      setSaveState('saved');
      window.setTimeout(() => setSaveState('idle'), 2200);
    } catch {
      setSaveState('idle');
    }
  };

  const handleWatchAgain = (e: React.MouseEvent) => {
    e.stopPropagation();
    audioEngine.playWhoosh(-1);
    watchAgain();
  };

  return (
    <section
      className={`slide-frame ${person.special ? 'yash-newsprint-rules' : ''}`}
      aria-label={`${UI_COPY.signoffBeat1} ${UI_COPY.signoffBeat2}`}
      style={{
        backgroundColor: bg,
        color: fg,
        justifyContent: 'space-between',
      }}
    >
      <div style={{ marginTop: '12px' }}>
        <span className="t-mono" style={{ fontSize: '11px', opacity: 0.72 }}>
          2027
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <MaskedText
          as="h2"
          text={UI_COPY.signoffBeat1}
          className="t-display"
          delaySec={0.1}
          staggerSec={0.07}
          style={{
            margin: 0,
            fontSize: 'clamp(44px, 12.5vw, 68px)',
            lineHeight: 0.94,
            color: fg,
          }}
        />

        <MaskedText
          as="p"
          text={UI_COPY.signoffBeat2}
          className="t-serif"
          delaySec={0.28}
          staggerSec={0.06}
          style={{
            margin: 0,
            fontSize: 'clamp(26px, 7vw, 34px)',
            color: fg,
            opacity: 0.92,
          }}
        />

        {/* Hand drawn Vansh signature */}
        <svg
          viewBox="0 0 240 84"
          width="196"
          height="68"
          aria-hidden="true"
          style={{ marginTop: '8px', overflow: 'visible' }}
        >
          <path
            ref={sigPathRef}
            d="M 14 26 L 34 64 L 62 18 C 66 42 54 60 72 58 C 82 56 84 44 92 48 C 98 52 96 60 106 58 C 114 56 118 44 126 48 C 134 52 134 60 144 54 C 154 46 154 22 152 16 C 150 36 154 62 168 56 C 178 52 184 44 216 42"
            fill="none"
            stroke={fg}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '8px',
        }}
      >
        <button
          type="button"
          onClick={handleSave}
          className="t-mono"
          style={{
            flex: 1,
            height: '48px',
            borderRadius: '8px',
            border: `1.5px solid ${fg}`,
            backgroundColor: fg,
            color: bg,
            fontSize: '12px',
            letterSpacing: '0.04em',
            cursor: 'pointer',
          }}
        >
          {saveState === 'saving'
            ? UI_COPY.savingCharmAction
            : saveState === 'saved'
            ? UI_COPY.savedCharmAction
            : UI_COPY.saveCharmAction}
        </button>

        <button
          type="button"
          onClick={handleWatchAgain}
          className="t-mono"
          style={{
            flex: 1,
            height: '48px',
            borderRadius: '8px',
            border: `1.5px solid ${fg}`,
            backgroundColor: 'transparent',
            color: fg,
            fontSize: '12px',
            letterSpacing: '0.04em',
            cursor: 'pointer',
          }}
        >
          {UI_COPY.watchAgainAction}
        </button>
      </div>
    </section>
  );
}
