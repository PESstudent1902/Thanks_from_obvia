import { useMemo } from 'react';
import * as THREE from 'three';

function createEnergyCanTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0F0F0F';
    ctx.fillRect(0, 0, 256, 256);
    // Unbranded sharp acid green claw-like racing stripes
    ctx.fillStyle = '#A6FF00';
    ctx.fillRect(88, 36, 16, 184);
    ctx.fillRect(118, 24, 20, 208);
    ctx.fillRect(152, 44, 14, 168);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function SportbikeCharm() {
  const canTex = useMemo(() => createEnergyCanTexture(), []);

  return (
    <group position={[0, -0.18, 0]} rotation={[0.08, -0.4, 0]}>
      {/* Small sport bike */}
      <group position={[-0.26, 0, 0]}>
        {/* Rear & front tires */}
        {[-0.56, 0.58].map((x, idx) => (
          <group key={idx} position={[x, 0.28, 0]}>
            <mesh>
              <torusGeometry args={[0.24, 0.075, 14, 32]} />
              <meshStandardMaterial color="#141414" roughness={0.85} />
            </mesh>
            {/* Acid green rim */}
            <mesh>
              <torusGeometry args={[0.16, 0.025, 10, 28]} />
              <meshPhysicalMaterial color="#A6FF00" roughness={0.22} clearcoat={0.8} />
            </mesh>
            {/* Hub */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.14, 16]} />
              <meshPhysicalMaterial color="#3A3A3A" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        ))}

        {/* Chassis / engine core */}
        <mesh position={[0, 0.44, 0]}>
          <boxGeometry args={[0.72, 0.3, 0.24]} />
          <meshPhysicalMaterial color="#1B1B1B" metalness={0.6} roughness={0.35} />
        </mesh>

        {/* Fairing & tank */}
        <mesh position={[0.14, 0.64, 0]} rotation={[0, 0, -0.25]}>
          <boxGeometry args={[0.56, 0.24, 0.28]} />
          <meshPhysicalMaterial color="#0F0F0F" roughness={0.16} clearcoat={1} />
        </mesh>

        {/* Acid green racing stripe on fairing */}
        <mesh position={[0.18, 0.65, 0]} rotation={[0, 0, -0.25]}>
          <boxGeometry args={[0.42, 0.07, 0.295]} />
          <meshPhysicalMaterial color="#A6FF00" roughness={0.2} clearcoat={0.9} />
        </mesh>

        {/* Tail section */}
        <mesh position={[-0.44, 0.66, 0]} rotation={[0, 0, 0.34]}>
          <boxGeometry args={[0.48, 0.12, 0.2]} />
          <meshPhysicalMaterial color="#A6FF00" roughness={0.18} clearcoat={0.95} />
        </mesh>

        {/* Front forks & windscreen */}
        <mesh position={[0.44, 0.56, 0]} rotation={[0, 0, 0.4]}>
          <cylinderGeometry args={[0.03, 0.03, 0.58, 12]} />
          <meshPhysicalMaterial color="#D8DEE6" metalness={0.92} roughness={0.14} />
        </mesh>
        <mesh position={[0.42, 0.82, 0]} rotation={[0, 0, -0.68]}>
          <boxGeometry args={[0.26, 0.03, 0.2]} />
          <meshPhysicalMaterial color="#A6FF00" transparent opacity={0.7} roughness={0.08} />
        </mesh>

        {/* Upswept exhaust */}
        <mesh position={[-0.36, 0.4, 0.16]} rotation={[0, 0, 0.45]}>
          <cylinderGeometry args={[0.04, 0.05, 0.42, 14]} />
          <meshPhysicalMaterial color="#C8CDD4" metalness={0.94} roughness={0.16} />
        </mesh>
      </group>

      {/* Unbranded black and green energy can beside bike */}
      <group position={[0.78, 0.34, 0.14]}>
        <mesh>
          <cylinderGeometry args={[0.17, 0.17, 0.66, 28]} />
          <meshPhysicalMaterial map={canTex} roughness={0.26} metalness={0.55} clearcoat={0.6} />
        </mesh>
        {/* Aluminum lid rim */}
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.155, 0.17, 0.03, 28]} />
          <meshPhysicalMaterial color="#D8DCE0" metalness={0.92} roughness={0.15} />
        </mesh>
        {/* Pull tab */}
        <mesh position={[0, 0.36, 0.03]}>
          <boxGeometry args={[0.06, 0.015, 0.09]} />
          <meshPhysicalMaterial color="#A6FF00" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}
