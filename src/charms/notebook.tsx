import { useMemo } from 'react';
import * as THREE from 'three';

function createSorryCoverTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#9DB4A0';
    ctx.fillRect(0, 0, 512, 680);

    // Subtle linen weave texture lines
    ctx.strokeStyle = 'rgba(24, 33, 26, 0.06)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 680; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Small SORRY ink stamp tilted slightly
    ctx.save();
    ctx.translate(274, 320);
    ctx.rotate(-0.1);
    ctx.strokeStyle = '#7A251B';
    ctx.lineWidth = 7;
    ctx.strokeRect(-112, -46, 224, 92);
    ctx.fillStyle = '#7A251B';
    ctx.font = '800 50px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SORRY', 0, 2);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function NotebookCharm() {
  const coverTex = useMemo(() => createSorryCoverTexture(), []);

  return (
    <group rotation={[-0.12, -0.35, 0.06]}>
      {/* Front & back sage cloth cover */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1.08, 1.48, 0.24]} />
        <meshPhysicalMaterial
          map={coverTex}
          roughness={0.78}
          metalness={0.02}
          clearcoat={0.08}
        />
      </mesh>

      {/* Dark ink bookbinding spine */}
      <mesh position={[-0.51, 0, 0]}>
        <boxGeometry args={[0.14, 1.49, 0.25]} />
        <meshPhysicalMaterial color="#18211A" roughness={0.62} />
      </mesh>

      {/* Cream paper block recessed slightly on right/top/bottom */}
      <mesh position={[0.04, 0, 0]}>
        <boxGeometry args={[0.98, 1.41, 0.21]} />
        <meshStandardMaterial color="#F3EEE3" roughness={0.9} />
      </mesh>

      {/* Elastic band strap */}
      <mesh position={[0.35, 0, 0]}>
        <boxGeometry args={[0.075, 1.5, 0.258]} />
        <meshStandardMaterial color="#18211A" roughness={0.55} />
      </mesh>

      {/* Ribbon bookmark hanging out the bottom */}
      <mesh position={[0.18, -0.88, 0.02]} rotation={[0.12, 0, -0.06]}>
        <boxGeometry args={[0.09, 0.36, 0.015]} />
        <meshPhysicalMaterial color="#B54032" roughness={0.45} sheen={0.6} />
      </mesh>
    </group>
  );
}
