import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BRAND_COLORS } from '../styles/tokens';

function createLetterO(): THREE.Shape {
  const outer = new THREE.Shape();
  outer.absellipse(0, 0, 0.34, 0.48, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, 0.16, 0.29, 0, Math.PI * 2, true, 0);
  outer.holes.push(hole);
  return outer;
}

function createLetterB(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.28, -0.46);
  shape.lineTo(0.08, -0.46);
  shape.quadraticCurveTo(0.32, -0.46, 0.32, -0.22);
  shape.quadraticCurveTo(0.32, -0.02, 0.14, 0.01);
  shape.quadraticCurveTo(0.28, 0.05, 0.28, 0.24);
  shape.quadraticCurveTo(0.28, 0.46, 0.05, 0.46);
  shape.lineTo(-0.28, 0.46);
  shape.closePath();

  const topHole = new THREE.Path();
  topHole.moveTo(-0.11, 0.1);
  topHole.lineTo(0.02, 0.1);
  topHole.quadraticCurveTo(0.12, 0.1, 0.12, 0.22);
  topHole.quadraticCurveTo(0.12, 0.32, 0.02, 0.32);
  topHole.lineTo(-0.11, 0.32);
  topHole.closePath();

  const botHole = new THREE.Path();
  botHole.moveTo(-0.11, -0.32);
  botHole.lineTo(0.04, -0.32);
  botHole.quadraticCurveTo(0.15, -0.32, 0.15, -0.2);
  botHole.quadraticCurveTo(0.15, -0.08, 0.04, -0.08);
  botHole.lineTo(-0.11, -0.08);
  botHole.closePath();

  shape.holes.push(topHole, botHole);
  return shape;
}

function createLetterV(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.32, 0.46);
  shape.lineTo(-0.14, 0.46);
  shape.lineTo(0, -0.18);
  shape.lineTo(0.14, 0.46);
  shape.lineTo(0.32, 0.46);
  shape.lineTo(0.09, -0.46);
  shape.lineTo(-0.09, -0.46);
  shape.closePath();
  return shape;
}

function createLetterI(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.1, -0.46);
  shape.lineTo(0.1, -0.46);
  shape.lineTo(0.1, 0.46);
  shape.lineTo(-0.1, 0.46);
  shape.closePath();
  return shape;
}

function createLetterA(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.33, -0.46);
  shape.lineTo(-0.15, -0.46);
  shape.lineTo(-0.09, -0.22);
  shape.lineTo(0.09, -0.22);
  shape.lineTo(0.15, -0.46);
  shape.lineTo(0.33, -0.46);
  shape.lineTo(0.09, 0.46);
  shape.lineTo(-0.09, 0.46);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-0.05, -0.06);
  hole.lineTo(0.05, -0.06);
  hole.lineTo(0, 0.22);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

interface ObviaWordmark3DProps {
  reducedMotion: boolean;
  paused: boolean;
}

export function ObviaWordmark3D({ reducedMotion, paused }: ObviaWordmark3DProps) {
  const { viewport } = useThree();
  const groupRef = useRef<THREE.Group | null>(null);
  const sweepLightRef = useRef<THREE.PointLight | null>(null);
  const letterRefs = useRef<Array<THREE.Mesh | null>>([]);
  const progressRef = useRef(reducedMotion ? 1 : 0);

  // Fit all 5 extruded letters comfortably inside 9:16 portrait and desktop viewports
  const fitScale = Math.min(0.76, (viewport.width * 0.78) / 3.24);

  const letters = useMemo(() => {
    const extrudeOpts: THREE.ExtrudeGeometryOptions = {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.028,
      bevelThickness: 0.028,
    };

    const specs = [
      { key: 'O', shape: createLetterO(), x: -1.24, startZ: 4.5, orange: false },
      { key: 'B', shape: createLetterB(), x: -0.54, startZ: -4.0, orange: false },
      { key: 'V', shape: createLetterV(), x: 0.14, startZ: 5.5, orange: false },
      { key: 'I', shape: createLetterI(), x: 0.66, startZ: -3.2, orange: true },
      { key: 'A', shape: createLetterA(), x: 1.26, startZ: 4.0, orange: false },
    ];

    return specs.map((spec) => {
      const geo = new THREE.ExtrudeGeometry(spec.shape, extrudeOpts);
      geo.center();
      return { ...spec, geo };
    });
  }, []);

  useFrame((state, delta) => {
    if (!paused) {
      progressRef.current = Math.min(1, progressRef.current + delta * 0.72);
    }

    const t = progressRef.current;
    // Cubic ease out
    const eased = 1 - Math.pow(1 - t, 3.4);

    letterRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const spec = letters[idx];
      const staggerDelay = idx * 0.08;
      const localT = Math.max(0, Math.min(1, (t - staggerDelay) / (1 - staggerDelay * 0.6)));
      const localEased = reducedMotion ? 1 : 1 - Math.pow(1 - localT, 3.6);
      mesh.position.z = THREE.MathUtils.lerp(spec.startZ, 0, localEased);
      mesh.rotation.y = THREE.MathUtils.lerp((idx % 2 === 0 ? 0.5 : -0.5), 0, localEased);
    });

    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.55) * 0.14 * eased;
      groupRef.current.rotation.x = Math.cos(state.clock.elapsedTime * 0.42) * 0.05 * eased;
    }

    if (sweepLightRef.current && !reducedMotion) {
      sweepLightRef.current.position.x = Math.sin(state.clock.elapsedTime * 0.9) * 3.1;
      sweepLightRef.current.position.y = 0.8 + Math.cos(state.clock.elapsedTime * 0.7) * 0.6;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.28, 0]} scale={fitScale}>
      <pointLight
        ref={sweepLightRef}
        position={[0, 0.8, 2.4]}
        intensity={4.2}
        distance={8}
        color="#FFF5E6"
      />
      {letters.map((item, idx) => (
        <mesh
          key={item.key}
          ref={(el) => {
            letterRefs.current[idx] = el;
          }}
          position={[item.x, 0, reducedMotion ? 0 : item.startZ]}
          geometry={item.geo}
          castShadow
        >
          <meshPhysicalMaterial
            color={item.orange ? BRAND_COLORS.signalOrange : BRAND_COLORS.bone}
            roughness={item.orange ? 0.22 : 0.28}
            metalness={item.orange ? 0.12 : 0.08}
            clearcoat={0.55}
            clearcoatRoughness={0.2}
          />
        </mesh>
      ))}
    </group>
  );
}
