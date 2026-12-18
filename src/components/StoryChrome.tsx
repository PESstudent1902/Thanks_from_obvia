import { useEffect, useRef } from 'react';
import { UI_COPY } from '../copy/uiCopy';
import { audioEngine } from '../audio/AudioEngine';
import { useStoryStore, OPENING_SLIDES, type ActiveSlideDescriptor } from '../store/useStoryStore';

interface StoryChromeProps {
  currentSlide: ActiveSlideDescriptor;
  totalSegments: number;
  activeSegmentIndex: number;
}

export function StoryChrome({
  currentSlide,
  totalSegments,
  activeSegmentIndex,
}: StoryChromeProps) {
  const paused = useStoryStore((s) => s.paused);
  const holdPaused = useStoryStore((s) => s.holdPaused);
  const dragPaused = useStoryStore((s) => s.dragPaused);
  const muted = useStoryStore((s) => s.muted);
  const togglePaused = useStoryStore((s) => s.togglePaused);
  const toggleMuted = useStoryStore((s) => s.toggleMuted);
  const nextSlide = useStoryStore((s) => s.nextSlide);
  const person = useStoryStore((s) => s.person);
  const phase = useStoryStore((s) => s.phase);
  const personalSlides = useStoryStore((s) => s.personalSlides);

  const isEffectivelyPaused = paused || holdPaused || dragPaused;
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);

  // Reset elapsed when slide changes
  useEffect(() => {
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    if (fillRef.current) {
      const isEndSignoff = currentSlide.kind === 'signoff';
      fillRef.current.style.transform = `scaleX(${isEndSignoff ? 1 : 0})`;
    }
  }, [currentSlide.key, currentSlide.kind]);

  // Smooth rAF progress loop respecting pause & auto-advance
  useEffect(() => {
    const duration = currentSlide.durationMs;
    if (!duration) return;

    let rafId = 0;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = now - lastFrameRef.current;
      lastFrameRef.current = now;

      if (!isEffectivelyPaused && document.visibilityState === 'visible') {
        elapsedRef.current += delta;
        const progress = Math.min(1, elapsedRef.current / duration);
        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${progress})`;
        }
        if (progress >= 1) {
          const upcoming =
            phase === 'personal' ? personalSlides[activeSegmentIndex + 1] : undefined;
          if (upcoming?.rapid) {
            audioEngine.playPunchHit(upcoming.rapidStep ?? 0);
          } else {
            audioEngine.playWhoosh(1);
          }
          nextSlide();
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    currentSlide.key,
    currentSlide.durationMs,
    isEffectivelyPaused,
    nextSlide,
    phase,
    personalSlides,
    activeSegmentIndex,
  ]);

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !muted;
    toggleMuted();
    audioEngine.setMuted(nextMuted);
  };

  const handleTogglePause = (e: React.MouseEvent) => {
    e.stopPropagation();
    togglePaused();
  };

  const showPauseControl = currentSlide.durationMs !== null;

  return (
    <header className="story-chrome-top">
      <div className="progress-row" aria-hidden="true">
        {Array.from({ length: totalSegments }).map((_, idx) => {
          const isPast = idx < activeSegmentIndex;
          const isCurrent = idx === activeSegmentIndex;
          return (
            <div
              key={idx}
              className={`progress-track ${isCurrent ? 'progress-track-active' : ''}`}
            >
              {isPast ? (
                <div className="progress-fill" style={{ transform: 'scaleX(1)' }} />
              ) : isCurrent ? (
                <div ref={fillRef} className="progress-fill" />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="chrome-controls-row">
        <span className="chrome-meta">
          {person ? person.name : 'OBVIA'} {String(activeSegmentIndex + 1).padStart(2, '0')}
          {' / '}
          {String(
            person ? totalSegments : OPENING_SLIDES.length
          ).padStart(2, '0')}
        </span>

        <div className="chrome-btn-group">
          {showPauseControl ? (
            <button
              type="button"
              className="chrome-btn"
              onClick={handleTogglePause}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={isEffectivelyPaused ? UI_COPY.resumeLabel : UI_COPY.pauseLabel}
              aria-pressed={isEffectivelyPaused}
            >
              {isEffectivelyPaused ? 'play' : 'pause'}
            </button>
          ) : null}

          <button
            type="button"
            className="chrome-btn"
            onClick={handleToggleMute}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={muted ? UI_COPY.unmuteLabel : UI_COPY.muteLabel}
            aria-pressed={muted}
          >
            {muted ? 'muted' : 'sound'}
          </button>
        </div>
      </div>
    </header>
  );
}
