import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import type { CharmSceneProps } from '../types/story';

function createWingBadgeTexture(letter: string, bg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111D2B';
    ctx.font = '800 66px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 64, 68);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface DuckSculptureProps {
  color: string;
  wingBadge: THREE.CanvasTexture;
  mirrorX?: number;
}

function DuckSculpture({ color, wingBadge, mirrorX = 1 }: DuckSculptureProps) {
  return (
    <group scale={[mirrorX, 1, 1]}>
      {/* Plump glossy duck body */}
      <mesh position={[0, -0.06, 0]} scale={[1.02, 0.86, 1.24]}>
        <sphereGeometry args={[0.3, 28, 22]} />
        <meshPhysicalMaterial
          color={color}
          roughness={0.14}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </mesh>

      {/* Cute upturned tail tuft */}
      <mesh position={[0, 0.08, -0.34]} rotation={[-0.75, 0, 0]} scale={[0.6, 1, 0.7]}>
        <coneGeometry args={[0.14, 0.24, 14]} />
        <meshPhysicalMaterial color={color} roughness={0.16} clearcoat={0.95} />
      </mesh>

      {/* Sculpted wings */}
      <mesh position={[0.25, -0.04, -0.02]} rotation={[0.12, 0.12, -0.22]} scale={[0.35, 0.66, 0.96]}>
        <sphereGeometry args={[0.24, 18, 14]} />
        <meshPhysicalMaterial color={color} roughness={0.16} clearcoat={0.95} />
      </mesh>
      <mesh position={[-0.25, -0.04, -0.02]} rotation={[0.12, -0.12, 0.22]} scale={[0.35, 0.66, 0.96]}>
        <sphereGeometry args={[0.24, 18, 14]} />
        <meshPhysicalMaterial color={color} roughness={0.16} clearcoat={0.95} />
      </mesh>

      {/* Subtle V / H crest on outer wing */}
      <mesh position={[-0.338, -0.03, 0.02]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.16, 0.16]} />
        <meshStandardMaterial map={wingBadge} transparent alphaTest={0.1} roughness={0.3} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 0.3, 0.14]}>
        <sphereGeometry args={[0.21, 26, 22]} />
        <meshPhysicalMaterial
          color={color}
          roughness={0.14}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </mesh>

      {/* Glossy black button eyes */}
      <mesh position={[-0.1, 0.34, 0.31]}>
        <sphereGeometry args={[0.032, 12, 10]} />
        <meshPhysicalMaterial color="#111D2B" roughness={0.05} clearcoat={1} />
      </mesh>
      <mesh position={[0.1, 0.34, 0.31]}>
        <sphereGeometry args={[0.032, 12, 10]} />
        <meshPhysicalMaterial color="#111D2B" roughness={0.05} clearcoat={1} />
      </mesh>

      {/* Warm orange rounded bill */}
      <mesh position={[0, 0.26, 0.35]} scale={[1.22, 0.48, 1.35]}>
        <sphereGeometry args={[0.1, 18, 14]} />
        <meshPhysicalMaterial color="#FF8A34" roughness={0.22} clearcoat={0.85} />
      </mesh>

      {/* Little webbed orange feet */}
      {[-0.11, 0.11].map((fx, idx) => (
        <mesh key={idx} position={[fx, -0.34, 0.06]} scale={[1, 0.26, 1.45]}>
          <sphereGeometry args={[0.095, 14, 10]} />
          <meshPhysicalMaterial color="#FF8A34" roughness={0.32} clearcoat={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export default function TwinDucksCharm({ visible = true, tapSignal = 0 }: CharmSceneProps) {
  const vBadge = useMemo(() => createWingBadgeTexture('V', '#FFE08A'), []);
  const hBadge = useMemo(() => createWingBadgeTexture('H', '#7CC4F2'), []);

  const leftDuckRef = useRef<THREE.Group | null>(null);
  const rightDuckRef = useRef<THREE.Group | null>(null);

  const hopRef = useRef({ active: true, t: 0, chimed: false });
  const prevVisibleRef = useRef(false);
  const prevTapRef = useRef(tapSignal);

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      hopRef.current = { active: true, t: 0, chimed: false };
    }
    prevVisibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    if (tapSignal !== prevTapRef.current && visible) {
      prevTapRef.current = tapSignal;
      hopRef.current = { active: true, t: 0, chimed: false };
    }
  }, [tapSignal, visible]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const h = hopRef.current;
    let hopY = 0;
    let lean = 0;

    if (h.active && visible) {
      h.t += dt;
      if (h.t < 0.45) {
        const p = h.t / 0.45;
        hopY = Math.sin(p * Math.PI) * 0.18;
        lean = Math.sin(p * Math.PI) * 0.14;
      } else {
        if (!h.chimed) {
          h.chimed = true;
          audioEngine.playMagneticClick();
          audioEngine.playChime(true);
        }
        h.active = false;
      }
    }

    const idle = Math.sin(state.clock.elapsedTime * 2.2) * 0.03;

    if (leftDuckRef.current) {
      leftDuckRef.current.position.y = -0.02 + hopY + idle;
      leftDuckRef.current.rotation.z = -lean + Math.sin(state.clock.elapsedTime * 1.8) * 0.04;
    }
    if (rightDuckRef.current) {
      rightDuckRef.current.position.y = -0.02 + hopY * 0.9 - idle;
      rightDuckRef.current.rotation.z = lean - Math.sin(state.clock.elapsedTime * 1.8) * 0.04;
    }
  });

  return (
    <group position={[0, -0.06, 0]}>
      {/* Little pond ripple disc underneath both ducks */}
      <mesh position={[0, -0.41, 0]}>
        <cylinderGeometry args={[0.92, 0.96, 0.06, 40]} />
        <meshPhysicalMaterial
          color="#1B3654"
          roughness={0.18}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
        />
      </mesh>
      <mesh position={[0, -0.378, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.74, 0.8, 40]} />
        <meshStandardMaterial color="#7CC4F2" transparent opacity={0.45} />
      </mesh>

      {/* Sky blue duck on left */}
      <group ref={leftDuckRef} position={[-0.4, -0.02, 0.04]} rotation={[0, 0.32, 0]}>
        <DuckSculpture color="#7CC4F2" wingBadge={vBadge} mirrorX={1} />
      </group>

      {/* Sunny yellow duck on right */}
      <group ref={rightDuckRef} position={[0.4, -0.02, -0.02]} rotation={[0, -0.32, 0]}>
        <DuckSculpture color="#FFE08A" wingBadge={hBadge} mirrorX={-1} />
      </group>
    </group>
  );
}
