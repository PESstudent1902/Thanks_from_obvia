import {
  Component,
  Suspense,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { BRAND_COLORS } from '../styles/tokens';
import { StudioLights } from './StudioLights';
import { ObviaWordmark3D } from './ObviaWordmark3D';
import { NumeralVault3D } from './NumeralVault3D';
import { CharmRig } from './CharmRig';
import { CHARM_COMPONENTS, preloadCharm } from '../charms/charmRegistry';
import { useStoryStore } from '../store/useStoryStore';
import { useReducedMotion } from '../hooks/useReducedMotion';

class PostFxErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function CharmReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

export interface PersistentStageHandle {
  captureCharmSnapshot: () => Promise<string | null>;
}

class WebGLErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function SnapshotHelper({
  glRef,
}: {
  glRef: React.MutableRefObject<THREE.WebGLRenderer | null>;
}) {
  const { gl } = useThree();
  useEffect(() => {
    glRef.current = gl;
  }, [gl, glRef]);
  return null;
}

interface PersistentStageProps {
  currentSlideKind: string;
  dragDeltaRef: React.MutableRefObject<{ rx: number; ry: number }>;
  charmTapSignal: number;
  tabHidden: boolean;
}

export const PersistentStage = forwardRef<PersistentStageHandle, PersistentStageProps>(
  function PersistentStage(
    { currentSlideKind, dragDeltaRef, charmTapSignal, tabHidden },
    ref
  ) {
    const [dpr, setDpr] = useState<number>(() =>
      typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1.5
    );
    const [bloomEnabled, setBloomEnabled] = useState(true);
    const [forceCharmFrame, setForceCharmFrame] = useState(false);
    const [warmedCharmId, setWarmedCharmId] = useState<string | null>(null);

    const person = useStoryStore((s) => s.person);
    const unlockPhase = useStoryStore((s) => s.unlockPhase);
    const paused = useStoryStore((s) => s.paused || s.holdPaused || s.dragPaused);
    const setWebglAvailable = useStoryStore((s) => s.setWebglAvailable);
    const setCharmReady = useStoryStore((s) => s.setCharmReady);
    const webglAvailable = useStoryStore((s) => s.webglAvailable);
    const reduced = useReducedMotion();

    const glRef = useRef<THREE.WebGLRenderer | null>(null);
    const dragImpulseRef = useRef({ rx: 0, ry: 0 });

    // Preload the unlocked person's charm chunk immediately after unlock
    // so geometries, textures, and shaders are already hot before reaching the Charm slide.
    useEffect(() => {
      if (!person) {
        setWarmedCharmId(null);
        return;
      }
      preloadCharm(person.charmId);
    }, [person]);

    useEffect(() => {
      try {
        const probe = document.createElement('canvas');
        const ctx =
          probe.getContext('webgl2') ||
          probe.getContext('webgl') ||
          probe.getContext('experimental-webgl');
        if (!ctx) {
          setWebglAvailable(false);
        }
      } catch {
        setWebglAvailable(false);
      }
    }, [setWebglAvailable]);

    const captureCharmSnapshot = useCallback(async (): Promise<string | null> => {
      if (!webglAvailable || !glRef.current) return null;
      setForceCharmFrame(true);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      let url: string | null = null;
      try {
        url = glRef.current.domElement.toDataURL('image/png');
      } catch {
        url = null;
      }
      setForceCharmFrame(false);
      return url;
    }, [webglAvailable]);

    useImperativeHandle(ref, () => ({ captureCharmSnapshot }), [captureCharmSnapshot]);

    if (!webglAvailable) {
      return null;
    }

    const showWordmark = currentSlideKind === 'intro-brand';
    const showRing =
      currentSlideKind === 'intro-code' || currentSlideKind === 'intro-unlock';
    const showCharm =
      Boolean(person) && (currentSlideKind === 'charm' || forceCharmFrame);
    const preMountCharm = Boolean(person) && unlockPhase !== 'locked';
    const needsWarmup = Boolean(person) && preMountCharm && warmedCharmId !== person?.charmId;

    const handleCharmReady = useCallback(() => {
      if (!person) return;
      setCharmReady(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWarmedCharmId(person.charmId);
        });
      });
    }, [person, setCharmReady]);

    const activeStageBg = showCharm && person
      ? person.theme.surfaceAlt
      : BRAND_COLORS.inkBlack;

    const accentColor = person
      ? person.theme.accent
      : BRAND_COLORS.signalOrange;

    const CharmComponent = person ? CHARM_COMPONENTS[person.charmId] : null;

    // If an old cached vault ever supplies an unknown charmId, fall back to 2D view immediately
    useEffect(() => {
      if (person && !CharmComponent) {
        setWebglAvailable(false);
      }
    }, [person, CharmComponent, setWebglAvailable]);

    const has3DContent = showWordmark || showRing || showCharm;
    const shouldRenderLoop = !tabHidden && (has3DContent || needsWarmup);

    return (
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'none',
          opacity: has3DContent ? 1 : 0,
          transition: 'opacity 360ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <WebGLErrorBoundary onError={() => setWebglAvailable(false)}>
          <Canvas
            dpr={dpr}
            frameloop={shouldRenderLoop ? 'always' : 'never'}
            camera={{ position: [0, 0.15, 4.6], fov: 38 }}
            gl={{
              antialias: true,
              alpha: true,
              preserveDrawingBuffer: true,
              powerPreference: 'high-performance',
            }}
            onCreated={({ gl }) => {
              if (import.meta.env.PROD) {
                gl.debug.checkShaderErrors = false;
              }
              glRef.current = gl;
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setWebglAvailable(false);
              });
            }}
          >
            <color attach="background" args={[activeStageBg]} />
            <SnapshotHelper glRef={glRef} />

            <PerformanceMonitor
              onDecline={() => {
                setDpr(1.5);
                setBloomEnabled(false);
              }}
              onIncline={() => {
                setDpr(Math.min(window.devicePixelRatio || 1, 2));
                setBloomEnabled(true);
              }}
            />

            <StudioLights
              accentColor={accentColor}
              contactShadowY={showCharm ? -1.25 : -1.55}
              shadowKey={showCharm && person ? person.charmId : currentSlideKind}
            />

            {showWordmark ? (
              <ObviaWordmark3D reducedMotion={reduced} paused={paused} />
            ) : null}

            {showRing ? (
              <NumeralVault3D
                mode={
                  currentSlideKind === 'intro-code'
                    ? 'ring-intro'
                    : unlockPhase === 'opening' || unlockPhase === 'open'
                    ? 'unlock-opening'
                    : 'unlock-ready'
                }
                reducedMotion={reduced}
                paused={paused}
                accentColor={accentColor}
              />
            ) : null}

            {preMountCharm && CharmComponent ? (
              <CharmRig
                dragDeltaRef={dragDeltaRef}
                dragImpulseRef={dragImpulseRef}
                reducedMotion={reduced}
                paused={paused}
                visible={showCharm}
              >
                <Suspense fallback={null}>
                  <CharmComponent
                    visible={showCharm}
                    tapSignal={charmTapSignal}
                    dragImpulseRef={dragImpulseRef}
                  />
                  <CharmReadySignal onReady={handleCharmReady} />
                </Suspense>
              </CharmRig>
            ) : null}

            {showCharm && bloomEnabled && !person?.noBloom ? (
              <PostFxErrorBoundary onError={() => setBloomEnabled(false)}>
                <EffectComposer multisampling={0}>
                  <Bloom
                    intensity={0.22}
                    luminanceThreshold={0.86}
                    mipmapBlur
                  />
                </EffectComposer>
              </PostFxErrorBoundary>
            ) : null}
          </Canvas>
        </WebGLErrorBoundary>
      </div>
    );
  }
);
