import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  OPENING_SLIDES,
  useStoryStore,
  type ActiveSlideDescriptor,
} from './store/useStoryStore';
import { MOTION_TOKENS, BRAND_COLORS } from './styles/tokens';
import { audioEngine } from './audio/AudioEngine';
import { useReducedMotion } from './hooks/useReducedMotion';
import { GateScreen } from './components/GateScreen';
import { StoryChrome } from './components/StoryChrome';
import {
  Slide1Brand,
  Slide2Thanks,
  Slide3CodeIntro,
  Slide4Unlock,
} from './components/OpeningSlides';
import {
  BeatSlide,
  CharmSlide,
  NameSlide,
  SignOffSlide,
} from './components/PersonalSlides';
import type { PersistentStageHandle } from './three/PersistentStage';
import { getNameComposition } from './story/layoutAssignment';
import { pickReadableInk } from './utils/colorContrast';
import { UI_COPY } from './copy/uiCopy';

const LazyPersistentStage = lazy(() =>
  import('./three/PersistentStage').then((m) => ({ default: m.PersistentStage }))
);

function getSlideThemeColors(
  slide: ActiveSlideDescriptor,
  person: ReturnType<typeof useStoryStore.getState>['person']
): { bg: string; fg: string; accent: string; backdrop: string } {
  if (!person || slide.phase === 'opening') {
    if (slide.kind === 'intro-thanks') {
      return {
        bg: BRAND_COLORS.bone,
        fg: BRAND_COLORS.inkBlack,
        accent: BRAND_COLORS.signalOrange,
        backdrop: '#26211B',
      };
    }
    return {
      bg: BRAND_COLORS.inkBlack,
      fg: BRAND_COLORS.bone,
      accent: BRAND_COLORS.signalOrange,
      backdrop: '#141210',
    };
  }

  const t = person.theme;
  if (slide.kind === 'name') {
    const comp = getNameComposition(person);
    const bg = person.special && t.newsprint
      ? t.newsprint
      : comp.useInvertedSurface
      ? t.secondary
      : t.primary;
    return { bg, fg: t.inkOnPrimary, accent: t.accent, backdrop: t.surfaceAlt };
  }

  if (slide.kind === 'charm') {
    const fg = pickReadableInk(t.surfaceAlt, [t.tertiary, t.inkOnPrimary, t.secondary]);
    return {
      bg: t.surfaceAlt,
      fg,
      accent: t.accent,
      backdrop: t.primary,
    };
  }

  if (slide.kind === 'signoff') {
    const bg = person.special && t.newsprint ? t.newsprint : t.primary;
    return {
      bg,
      fg: t.inkOnPrimary,
      accent: t.accent,
      backdrop: t.surfaceAlt,
    };
  }

  // Beat layouts
  switch (slide.beatLayout) {
    case 'rotated-anchor':
      return {
        bg: person.special && t.newsprint ? t.newsprint : t.secondary,
        fg: t.inkOnSecondary,
        accent: t.accent,
        backdrop: t.primary,
      };
    case 'cropped-numeral':
    case 'stepped-stack':
      return {
        bg: t.surfaceAlt,
        fg: t.tertiary,
        accent: t.accent,
        backdrop: t.primary,
      };
    case 'vadapav-press':
      return {
        bg: t.newsprint ?? '#F4ECD8',
        fg: '#1A1713',
        accent: t.tertiary,
        backdrop: t.primary,
      };
    default:
      return {
        bg: t.primary,
        fg: t.inkOnPrimary,
        accent: t.accent,
        backdrop: t.surfaceAlt,
      };
  }
}

export function App() {
  const started = useStoryStore((s) => s.started);
  const phase = useStoryStore((s) => s.phase);
  const slideIndex = useStoryStore((s) => s.slideIndex);
  const direction = useStoryStore((s) => s.direction);
  const muted = useStoryStore((s) => s.muted);
  const person = useStoryStore((s) => s.person);
  const personalSlides = useStoryStore((s) => s.personalSlides);
  const webglAvailable = useStoryStore((s) => s.webglAvailable);

  const startStory = useStoryStore((s) => s.startStory);
  const nextSlide = useStoryStore((s) => s.nextSlide);
  const prevSlide = useStoryStore((s) => s.prevSlide);
  const togglePaused = useStoryStore((s) => s.togglePaused);
  const setHoldPaused = useStoryStore((s) => s.setHoldPaused);
  const goToOpeningIndex = useStoryStore((s) => s.goToOpeningIndex);
  const goToPersonalIndex = useStoryStore((s) => s.goToPersonalIndex);

  const reduced = useReducedMotion();
  const [tabHidden, setTabHidden] = useState(
    typeof document !== 'undefined' && document.visibilityState === 'hidden'
  );
  const [mount3D, setMount3D] = useState(false);
  const [charmTapSignal, setCharmTapSignal] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const threeHandleRef = useRef<PersistentStageHandle | null>(null);
  const dragDeltaRef = useRef({ rx: 0, ry: 0 });
  const activeLayerRef = useRef<HTMLDivElement | null>(null);
  const outgoingLayerRef = useRef<HTMLDivElement | null>(null);

  const activeList = phase === 'opening' ? OPENING_SLIDES : personalSlides;
  const currentSlide = activeList[slideIndex] ?? OPENING_SLIDES[0];

  // Track previous slide for directional outgoing animation
  const prevSlideRef = useRef<ActiveSlideDescriptor | null>(null);
  const [outgoingSlide, setOutgoingSlide] = useState<ActiveSlideDescriptor | null>(null);

  useEffect(() => {
    if (!started) return;
    const prev = prevSlideRef.current;
    if (prev && prev.key !== currentSlide.key) {
      const isRapidCut = direction === 1 && Boolean(currentSlide.rapid);
      setOutgoingSlide(prev);
      const t = window.setTimeout(() => setOutgoingSlide(null), isRapidCut ? 105 : 580);
      prevSlideRef.current = currentSlide;
      return () => window.clearTimeout(t);
    }
    prevSlideRef.current = currentSlide;
  }, [started, currentSlide, direction]);

  // Animate active & outgoing slide containers on the compositor via Web Animations API
  useEffect(() => {
    if (!started) return;
    const incoming = activeLayerRef.current;
    if (!incoming) return;

    const isRapidCut = direction === 1 && Boolean(currentSlide.rapid);
    const isSlowReturn = direction === 1 && Boolean(currentSlide.slowReturn);

    if (reduced) {
      const anim = incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: isRapidCut ? 90 : 280,
        easing: 'ease-out',
        fill: 'none',
      });
      return () => anim.cancel();
    }

    if (isRapidCut) {
      const anim = incoming.animate(
        [
          { transform: 'translate3d(4%, 0, 0) scale(1.035)', opacity: 0.55 },
          { transform: 'translate3d(0%, 0, 0) scale(1)', opacity: 1 },
        ],
        {
          duration: 125,
          easing: MOTION_TOKENS.easeOutCss,
          fill: 'none',
        }
      );
      return () => anim.cancel();
    }

    const anim = incoming.animate(
      [
        { transform: `translate3d(${direction * 18}%, 0, 0) scale(0.985)`, opacity: 0.35 },
        { transform: 'translate3d(0%, 0, 0) scale(1)', opacity: 1 },
      ],
      {
        duration: isSlowReturn ? 680 : 520,
        easing: MOTION_TOKENS.easeInOutCss,
        fill: 'none',
      }
    );
    return () => anim.cancel();
  }, [started, currentSlide.key, currentSlide.rapid, currentSlide.slowReturn, direction, reduced]);

  useEffect(() => {
    const outgoing = outgoingLayerRef.current;
    if (!outgoing) return;
    const isRapidCut = direction === 1 && Boolean(currentSlide.rapid);

    if (reduced) {
      const anim = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: isRapidCut ? 75 : 240,
        easing: 'ease-out',
        fill: 'forwards',
      });
      return () => anim.cancel();
    }

    if (isRapidCut) {
      const anim = outgoing.animate(
        [
          { transform: 'translate3d(0%, 0, 0) scale(1)', opacity: 1 },
          { transform: 'translate3d(-5%, 0, 0) scale(0.96)', opacity: 0 },
        ],
        {
          duration: 90,
          easing: MOTION_TOKENS.easeOutCss,
          fill: 'forwards',
        }
      );
      return () => anim.cancel();
    }

    const anim = outgoing.animate(
      [
        { transform: 'translate3d(0%, 0, 0) scale(1)', opacity: 1 },
        { transform: `translate3d(${direction * -16}%, 0, 0) scale(0.95)`, opacity: 0 },
      ],
      {
        duration: 500,
        easing: MOTION_TOKENS.easeInOutCss,
        fill: 'forwards',
      }
    );
    return () => anim.cancel();
  }, [outgoingSlide?.key, currentSlide.rapid, direction, reduced]);

  // Keep 3D stage unmounted until Gate is tapped so initial load stays lean and fast
  // (mounted in handleGateStart)

  // Tab visibility lifecycle (pause audio & WebGL cleanly)
  useEffect(() => {
    const onVis = () => {
      const hidden = document.visibilityState === 'hidden';
      setTabHidden(hidden);
      void audioEngine.handleVisibilityChange(hidden);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Browser history integration so Back button steps cleanly without leaving site
  const ignorePopRef = useRef(false);
  useEffect(() => {
    if (!started) return;
    if (ignorePopRef.current) {
      ignorePopRef.current = false;
      return;
    }
    const state = { obvia: true, phase, slideIndex };
    try {
      window.history.pushState(state, '');
    } catch {
      // ignore sandbox history errors
    }
  }, [started, phase, slideIndex]);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (!started) return;
      const st = e.state as { obvia?: boolean; phase?: 'opening' | 'personal'; slideIndex?: number } | null;
      ignorePopRef.current = true;
      if (st && st.obvia && st.phase) {
        if (st.phase === 'opening' && typeof st.slideIndex === 'number') {
          goToOpeningIndex(st.slideIndex, -1);
          return;
        }
        if (st.phase === 'personal' && typeof st.slideIndex === 'number') {
          goToPersonalIndex(st.slideIndex, -1);
          return;
        }
      }
      prevSlide();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [started, goToOpeningIndex, goToPersonalIndex, prevSlide]);

  // Desktop keyboard navigation
  useEffect(() => {
    if (!started) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (currentSlide.kind === 'intro-unlock' || currentSlide.kind === 'signoff') return;
        e.preventDefault();
        const upcoming = activeList[slideIndex + 1];
        if (upcoming?.rapid) {
          audioEngine.playPunchHit(upcoming.rapidStep ?? 0);
        } else {
          audioEngine.playWhoosh(1);
        }
        nextSlide();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        audioEngine.playWhoosh(-1);
        prevSlide();
      } else if (e.key === ' ' && currentSlide.kind !== 'intro-unlock') {
        e.preventDefault();
        togglePaused();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, currentSlide.kind, activeList, slideIndex, nextSlide, prevSlide, togglePaused]);

  const handleGateStart = useCallback(() => {
    setMount3D(true);
    void audioEngine.start(muted);
    startStory();
  }, [muted, startStory]);

  // Pointer tap left/right & press-and-hold to pause
  const holdTimerRef = useRef<number | null>(null);
  const pointerDownInfo = useRef<{ x: number; didHold: boolean } | null>(null);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!started || currentSlide.kind === 'intro-unlock' || currentSlide.kind === 'charm') {
      return;
    }
    pointerDownInfo.current = { x: e.clientX, didHold: false };
    holdTimerRef.current = window.setTimeout(() => {
      if (pointerDownInfo.current) {
        pointerDownInfo.current.didHold = true;
        setHoldPaused(true);
      }
    }, 180);
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    const info = pointerDownInfo.current;
    pointerDownInfo.current = null;
    if (!info) return;

    if (info.didHold) {
      setHoldPaused(false);
      return;
    }

    if (currentSlide.kind === 'intro-unlock' || currentSlide.kind === 'charm') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;

    if (relX < 0.34) {
      audioEngine.playWhoosh(-1);
      prevSlide();
    } else if (currentSlide.kind !== 'signoff') {
      const upcoming = activeList[slideIndex + 1];
      if (upcoming?.rapid) {
        audioEngine.playPunchHit(upcoming.rapidStep ?? 0);
      } else {
        audioEngine.playWhoosh(1);
      }
      nextSlide();
    }
  };

  const handleCharmDragDelta = useCallback((dx: number, dy: number) => {
    dragDeltaRef.current.ry += dx * 0.012;
    dragDeltaRef.current.rx += dy * 0.008;
  }, []);

  const captureCharmSnapshot = useCallback(async () => {
    if (!threeHandleRef.current) return null;
    return threeHandleRef.current.captureCharmSnapshot();
  }, []);

  const themeColors = useMemo(
    () => getSlideThemeColors(currentSlide, person),
    [currentSlide, person]
  );

  // Sync CSS variables for stage & desktop backdrop color echo
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--stage-bg', started ? themeColors.bg : BRAND_COLORS.inkBlack);
    root.style.setProperty('--stage-fg', started ? themeColors.fg : BRAND_COLORS.bone);
    root.style.setProperty('--stage-accent', started ? themeColors.accent : BRAND_COLORS.signalOrange);
    root.style.setProperty('--backdrop-bg', started ? themeColors.backdrop : '#141210');
  }, [started, themeColors]);

  const renderSlideContent = (slide: ActiveSlideDescriptor, isOutgoing = false) => {
    switch (slide.kind) {
      case 'intro-brand':
        return <Slide1Brand />;
      case 'intro-thanks':
        return <Slide2Thanks />;
      case 'intro-code':
        return <Slide3CodeIntro />;
      case 'intro-unlock':
        return <Slide4Unlock />;
      case 'name':
        return person ? <NameSlide person={person} /> : null;
      case 'beat':
        return person && typeof slide.beatIndex === 'number' && slide.beatLayout ? (
          <BeatSlide
            person={person}
            beatIndex={slide.beatIndex}
            layout={slide.beatLayout}
            rapid={slide.rapid}
            slowReturn={slide.slowReturn}
          />
        ) : null;
      case 'charm':
        return person ? (
          <CharmSlide
            person={person}
            onDragDelta={handleCharmDragDelta}
            onCharmTap={() => setCharmTapSignal((c) => c + 1)}
            isOutgoing={isOutgoing}
          />
        ) : null;
      case 'signoff':
        return person ? (
          <SignOffSlide
            person={person}
            captureCharmSnapshot={captureCharmSnapshot}
          />
        ) : null;
      default:
        return null;
    }
  };

  return (
    <>
      <div className="desktop-backdrop" aria-hidden="true">
        <div className="desktop-backdrop-shade" />
      </div>

      <main
        ref={stageRef}
        className="story-stage"
        onPointerDown={handleStagePointerDown}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={() => {
          if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
          pointerDownInfo.current = null;
          setHoldPaused(false);
        }}
      >
        {/* Persistent 3D Canvas behind story UI */}
        {mount3D && webglAvailable ? (
          <Suspense
            fallback={
              started && (currentSlide.kind === 'intro-brand' || currentSlide.kind === 'charm') ? (
                <div
                  className="t-mono"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    opacity: 0.6,
                    pointerEvents: 'none',
                  }}
                >
                  {UI_COPY.loadingScene}
                </div>
              ) : null
            }
          >
            <LazyPersistentStage
              ref={threeHandleRef}
              currentSlideKind={started ? currentSlide.kind : 'gate'}
              dragDeltaRef={dragDeltaRef}
              charmTapSignal={charmTapSignal}
              tabHidden={tabHidden}
            />
          </Suspense>
        ) : null}

        {!started ? (
          <GateScreen onStart={handleGateStart} />
        ) : (
          <>
            <StoryChrome
              currentSlide={currentSlide}
              totalSegments={activeList.length}
              activeSegmentIndex={slideIndex}
            />

            {outgoingSlide ? (
              <div
                ref={outgoingLayerRef}
                key={`out-${outgoingSlide.key}`}
                aria-hidden="true"
                style={{ position: 'absolute', inset: 0, zIndex: 9, pointerEvents: 'none' }}
              >
                {renderSlideContent(outgoingSlide, true)}
              </div>
            ) : null}

            <div
              ref={activeLayerRef}
              key={currentSlide.key}
              data-active-slide="true"
              style={{ position: 'absolute', inset: 0, zIndex: 10 }}
            >
              {renderSlideContent(currentSlide, false)}
            </div>
          </>
        )}

        <div className="grain-overlay" aria-hidden="true" />
      </main>
    </>
  );
}
export default App;
