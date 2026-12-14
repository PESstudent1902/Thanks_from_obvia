import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createTagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFF3C4';
    ctx.fillRect(0, 0, 192, 96);
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 180, 84);
    ctx.fillStyle = '#E8432E';
    ctx.font = '800 32px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('20x', 96, 48);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function ToyRocketCharm() {
  const tagTex = useMemo(() => createTagTexture(), []);
  const tagRef = useRef<THREE.Group | null>(null);

  const hullPoints = useMemo(
    () => [
      new THREE.Vector2(0.001, 0.92),
      new THREE.Vector2(0.18, 0.68),
      new THREE.Vector2(0.38, 0.24),
      new THREE.Vector2(0.4, -0.22),
      new THREE.Vector2(0.28, -0.62),
      new THREE.Vector2(0.2, -0.7),
      new THREE.Vector2(0.001, -0.7),
    ],
    []
  );

  useFrame((state) => {
    if (tagRef.current) {
      tagRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 2.1) * 0.14;
    }
  });

  return (
    <group rotation={[0.1, -0.25, -0.14]} position={[0, 0.04, 0]}>
      {/* Glossy tomato red fuselage */}
      <mesh>
        <latheGeometry args={[hullPoints, 36]} />
        <meshPhysicalMaterial
          color="#E8432E"
          roughness={0.14}
          metalness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>

      {/* Cream nose tip */}
      <mesh position={[0, 0.72, 0]}>
        <coneGeometry args={[0.17, 0.42, 24]} />
        <meshPhysicalMaterial color="#FFF3C4" roughness={0.16} clearcoat={0.95} />
      </mesh>

      {/* Circular porthole */}
      <mesh position={[0, 0.14, 0.36]}>
        <torusGeometry args={[0.15, 0.032, 14, 28]} />
        <meshPhysicalMaterial color="#14110F" roughness={0.2} clearcoat={0.8} />
      </mesh>
      <mesh position={[0, 0.14, 0.35]}>
        <sphereGeometry args={[0.13, 20, 16]} />
        <meshPhysicalMaterial color="#FFF3C4" roughness={0.08} clearcoat={1} />
      </mesh>

      {/* Three black toy fins */}
      {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, idx) => (
        <group key={idx} rotation={[0, ang, 0]}>
          <mesh position={[0.38, -0.48, 0]} rotation={[0, 0, -0.35]}>
            <boxGeometry args={[0.28, 0.42, 0.055]} />
            <meshPhysicalMaterial color="#14110F" roughness={0.22} clearcoat={0.8} />
          </mesh>
        </group>
      ))}

      {/* Exhaust nozzle */}
      <mesh position={[0, -0.78, 0]}>
        <cylinderGeometry args={[0.16, 0.24, 0.18, 20]} />
        <meshPhysicalMaterial color="#14110F" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Cute cream ribbon bow tied around rocket waist */}
      <group position={[0, -0.22, 0.39]}>
        <mesh position={[-0.14, 0, 0]} rotation={[0, 0, 0.28]} scale={[1.2, 0.72, 0.55]}>
          <sphereGeometry args={[0.13, 18, 14]} />
          <meshPhysicalMaterial color="#FFF3C4" roughness={0.24} clearcoat={0.8} />
        </mesh>
        <mesh position={[0.14, 0, 0]} rotation={[0, 0, -0.28]} scale={[1.2, 0.72, 0.55]}>
          <sphereGeometry args={[0.13, 18, 14]} />
          <meshPhysicalMaterial color="#FFF3C4" roughness={0.24} clearcoat={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <sphereGeometry args={[0.075, 16, 14]} />
          <meshPhysicalMaterial color="#FFF3C4" roughness={0.22} clearcoat={0.9} />
        </mesh>
      </group>

      {/* Tiny dangling friendship tag */}
      <group ref={tagRef} position={[0.2, -0.36, 0.38]}>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.2, 8]} />
          <meshStandardMaterial color="#FFF3C4" />
        </mesh>
        <mesh position={[0, -0.28, 0]}>
          <boxGeometry args={[0.34, 0.18, 0.025]} />
          <meshPhysicalMaterial map={tagTex} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}
