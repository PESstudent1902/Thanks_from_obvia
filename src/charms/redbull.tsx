import { useMemo } from 'react';
import * as THREE from 'three';

function createRedBullCanTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Classic 4-panel silver & royal blue metallic checkerboard layout
    // Upper left: royal blue, Upper right: brushed silver
    // Lower left: brushed silver, Lower right: royal blue
    ctx.fillStyle = '#E2E6EC';
    ctx.fillRect(0, 0, 512, 512);

    // Royal blue diagonal panels (wrapped seamlessly around circumference)
    ctx.fillStyle = '#0D3EA8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillRect(256, 256, 256, 256);

    // Subtle metallic horizontal sheen bands on silver quarters
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(256, 0, 256, 48);
    ctx.fillRect(0, 256, 256, 48);

    // Golden sun disc + twin crimson silhouettes at seam center (front of can)
    ctx.save();
    ctx.translate(256, 256);

    // Golden sun circle
    ctx.fillStyle = '#F7C91E';
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();

    // Two stylized charging crimson silhouettes
    ctx.fillStyle = '#D91B38';
    // Left figure
    ctx.beginPath();
    ctx.ellipse(-38, 4, 34, 15, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-68, -6, 10, 0, Math.PI * 2);
    ctx.fill();
    // Right figure
    ctx.beginPath();
    ctx.ellipse(38, 4, 34, 15, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(68, -6, 10, 0, Math.PI * 2);
    ctx.fill();

    // Top crimson band accent
    ctx.fillStyle = '#D91B38';
    ctx.font = '800 34px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENERGY', 0, 128);
    ctx.restore();

    // Fine top/bottom aluminum lip stripes
    ctx.fillStyle = '#C8CED6';
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 496, 512, 16);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function RedBullCharm() {
  const canTex = useMemo(() => createRedBullCanTexture(), []);

  const droplets = useMemo<Array<[number, number, number, number]>>(
    () => [
      [0.14, 0.32, 0.235, 0.011],
      [-0.17, 0.18, 0.215, 0.009],
      [0.2, -0.06, 0.185, 0.012],
      [-0.08, -0.28, 0.262, 0.01],
      [0.07, 0.09, 0.265, 0.008],
      [-0.21, -0.12, 0.165, 0.01],
    ],
    []
  );

  return (
    <group rotation={[0.1, -0.28, 0.08]}>
      {/* Tall slim 250ml aluminum can body (sun crest at u=0.5 rotated cleanly to +Z front) */}
      <mesh rotation={[0, Math.PI + 0.26, 0]}>
        <cylinderGeometry args={[0.27, 0.27, 1.32, 36]} />
        <meshPhysicalMaterial
          map={canTex}
          metalness={0.72}
          roughness={0.2}
          clearcoat={0.78}
          clearcoatRoughness={0.14}
        />
      </mesh>

      {/* Tapered top aluminum shoulder */}
      <mesh position={[0, 0.71, 0]}>
        <cylinderGeometry args={[0.23, 0.27, 0.1, 36]} />
        <meshPhysicalMaterial
          color="#D8DFE8"
          metalness={0.94}
          roughness={0.15}
          clearcoat={0.5}
        />
      </mesh>

      {/* Top rim lip */}
      <mesh position={[0, 0.765, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.225, 0.016, 12, 36]} />
        <meshPhysicalMaterial color="#E5EAF0" metalness={0.96} roughness={0.12} />
      </mesh>

      {/* Recessed top lid */}
      <mesh position={[0, 0.755, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.015, 32]} />
        <meshPhysicalMaterial color="#CBD2DB" metalness={0.92} roughness={0.2} />
      </mesh>

      {/* Iconic blue-accented pull tab */}
      <mesh position={[0, 0.77, 0.03]}>
        <boxGeometry args={[0.075, 0.014, 0.14]} />
        <meshPhysicalMaterial color="#0D3EA8" metalness={0.85} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.77, -0.02]}>
        <cylinderGeometry args={[0.024, 0.024, 0.02, 16]} />
        <meshPhysicalMaterial color="#E5EAF0" metalness={0.95} roughness={0.15} />
      </mesh>

      {/* Tapered bottom aluminum base */}
      <mesh position={[0, -0.71, 0]}>
        <cylinderGeometry args={[0.27, 0.23, 0.1, 36]} />
        <meshPhysicalMaterial color="#C8CFD8" metalness={0.94} roughness={0.18} />
      </mesh>

      {/* Subtle condensation droplets */}
      {droplets.map(([x, y, z, r], idx) => (
        <mesh key={idx} position={[x, y, z]}>
          <sphereGeometry args={[r, 12, 10]} />
          <meshPhysicalMaterial
            color="#F2F7FF"
            transparent
            opacity={0.38}
            roughness={0.02}
            metalness={0.1}
            clearcoat={1}
          />
        </mesh>
      ))}
    </group>
  );
}
