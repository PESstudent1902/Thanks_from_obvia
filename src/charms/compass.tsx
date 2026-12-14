import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1F2A37';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#F2A83B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 256, 224, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick marks
    for (let i = 0; i < 36; i += 1) {
      const a = (i / 36) * Math.PI * 2;
      const r1 = i % 3 === 0 ? 192 : 208;
      const r2 = 220;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
      ctx.lineTo(256 + Math.cos(a) * r2, 256 + Math.sin(a) * r2);
      ctx.strokeStyle = i % 9 === 0 ? '#F2A83B' : 'rgba(242, 168, 59, 0.45)';
      ctx.lineWidth = i % 9 === 0 ? 4 : 2;
      ctx.stroke();
    }

    ctx.fillStyle = '#F2F4F6';
    ctx.font = '800 40px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 256, 94);
    ctx.fillText('S', 256, 418);
    ctx.fillText('E', 418, 256);
    ctx.fillText('W', 94, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function CompassCharm() {
  const dialTex = useMemo(() => createDialTexture(), []);
  const needleRef = useRef<THREE.Group | null>(null);
  const headingRef = useRef({ current: 0.4, target: 1.6, timer: 0 });

  useFrame((_, delta) => {
    const h = headingRef.current;
    h.timer += delta;
    if (h.timer > 2.2) {
      h.timer = 0;
      h.target += 1.35 + Math.sin(Date.now() * 0.001) * 0.9;
    }
    h.current = THREE.MathUtils.lerp(h.current, h.target, 0.045);
    if (needleRef.current) {
      needleRef.current.rotation.z = h.current;
    }
  });

  return (
    <group rotation={[-0.2, 0.25, 0]}>
      {/* Brass outer casing */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.84, 0.84, 0.24, 48]} />
        <meshPhysicalMaterial
          color="#F2A83B"
          metalness={0.94}
          roughness={0.18}
          clearcoat={0.65}
        />
      </mesh>

      {/* Bezel rim */}
      <mesh position={[0, 0, 0.1]}>
        <torusGeometry args={[0.8, 0.07, 16, 48]} />
        <meshPhysicalMaterial
          color="#FFD07B"
          metalness={0.95}
          roughness={0.14}
        />
      </mesh>

      {/* Top winder crown & bail ring */}
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.16, 16]} />
        <meshPhysicalMaterial color="#F2A83B" metalness={0.94} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <torusGeometry args={[0.15, 0.028, 12, 28]} />
        <meshPhysicalMaterial color="#F2A83B" metalness={0.94} roughness={0.16} />
      </mesh>

      {/* Slate dial face */}
      <mesh position={[0, 0, 0.125]}>
        <circleGeometry args={[0.74, 48]} />
        <meshStandardMaterial map={dialTex} roughness={0.42} />
      </mesh>

      {/* Compass needle seeking new directions */}
      <group ref={needleRef} position={[0, 0, 0.15]}>
        {/* North red pointer */}
        <mesh position={[0, 0.24, 0]}>
          <coneGeometry args={[0.075, 0.48, 4]} />
          <meshPhysicalMaterial color="#E8432E" roughness={0.2} clearcoat={0.8} />
        </mesh>
        {/* South brass pointer */}
        <mesh position={[0, -0.24, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.075, 0.48, 4]} />
          <meshPhysicalMaterial color="#F2A83B" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Center jewel cap */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
          <meshPhysicalMaterial color="#F2F4F6" metalness={0.95} roughness={0.12} />
        </mesh>
      </group>

      {/* Glass crystal lens */}
      <mesh position={[0, 0, 0.18]}>
        <circleGeometry args={[0.75, 48]} />
        <meshPhysicalMaterial
          color="#FFFFFF"
          transparent
          opacity={0.14}
          roughness={0.04}
          clearcoat={1}
        />
      </mesh>
    </group>
  );
}
