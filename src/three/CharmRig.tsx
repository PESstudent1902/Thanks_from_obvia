import { useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface CharmRigProps {
  children: ReactNode;
  dragDeltaRef: React.MutableRefObject<{ rx: number; ry: number }>;
  dragImpulseRef?: React.MutableRefObject<{ rx: number; ry: number }>;
  reducedMotion: boolean;
  paused: boolean;
  visible?: boolean;
}

export function CharmRig({
  children,
  dragDeltaRef,
  dragImpulseRef,
  reducedMotion,
  paused,
  visible = true,
}: CharmRigProps) {
  const { viewport } = useThree();
  const groupRef = useRef<THREE.Group | null>(null);
  const velRef = useRef({ rx: 0, ry: 0 });
  const rotRef = useRef({ rx: 0.14, ry: -0.25 });

  // Fit charms cleanly inside 9:16 mobile portrait viewports as well as desktop
  const fitScale = Math.min(1, (viewport.width * 0.84) / 2.1);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g || !visible) return;

    // Consume accumulated pointer drag with smooth inertia
    const drag = dragDeltaRef.current;
    if (Math.abs(drag.rx) > 0.0001 || Math.abs(drag.ry) > 0.0001) {
      velRef.current.rx = drag.rx;
      velRef.current.ry = drag.ry;
      drag.rx = 0;
      drag.ry = 0;
    }

    rotRef.current.ry += velRef.current.ry;
    rotRef.current.rx = THREE.MathUtils.clamp(
      rotRef.current.rx + velRef.current.rx,
      -0.75,
      0.85
    );

    velRef.current.rx *= 0.88;
    velRef.current.ry *= 0.88;

    if (dragImpulseRef) {
      dragImpulseRef.current.rx = velRef.current.rx;
      dragImpulseRef.current.ry = velRef.current.ry;
    }

    if (!paused && !reducedMotion && Math.abs(velRef.current.ry) < 0.002) {
      rotRef.current.ry += delta * 0.42;
    }

    g.rotation.y = rotRef.current.ry;
    g.rotation.x = rotRef.current.rx;

    if (!reducedMotion && !paused) {
      g.position.y = Math.sin(state.clock.elapsedTime * 1.4) * 0.06;
    } else {
      g.position.y = 0;
    }
  });

  return (
    <group ref={groupRef} visible={visible} scale={fitScale}>
      {children}
    </group>
  );
}
