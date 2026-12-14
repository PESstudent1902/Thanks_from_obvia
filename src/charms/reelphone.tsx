import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function drawPhoneScreen(ctx: CanvasRenderingContext2D, count: number) {
  ctx.fillStyle = '#151513';
  ctx.fillRect(0, 0, 256, 460);

  // Reel frame stripes
  ctx.fillStyle = '#242218';
  ctx.fillRect(16, 20, 224, 320);

  // Bold cartoon yellow accent strip
  ctx.fillStyle = '#FFD21F';
  ctx.fillRect(28, 36, 92, 16);

  // Big pink-red heart badge
  ctx.fillStyle = '#FF2D55';
  ctx.beginPath();
  ctx.moveTo(128, 220);
  ctx.bezierCurveTo(72, 180, 62, 130, 96, 108);
  ctx.bezierCurveTo(116, 96, 128, 118, 128, 124);
  ctx.bezierCurveTo(128, 118, 140, 96, 160, 108);
  ctx.bezierCurveTo(194, 130, 184, 180, 128, 220);
  ctx.fill();

  // Climbing notification counter
  ctx.fillStyle = '#FFD21F';
  ctx.font = '800 54px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`+${count}`, 128, 410);
}

export default function ReelPhoneCharm() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const texRef = useRef<THREE.CanvasTexture | null>(null);
  const countRef = useRef(104);
  const accumRef = useRef(0);

  const screenTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 460;
    const ctx = canvas.getContext('2d');
    if (ctx) drawPhoneScreen(ctx, 104);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    canvasRef.current = canvas;
    texRef.current = tex;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      screenTex.dispose();
    };
  }, [screenTex]);

  useFrame((_, delta) => {
    accumRef.current += delta;
    if (accumRef.current >= 0.14 && canvasRef.current && texRef.current) {
      accumRef.current = 0;
      countRef.current = countRef.current >= 998 ? 104 : countRef.current + 7;
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        drawPhoneScreen(ctx, countRef.current);
        texRef.current.needsUpdate = true;
      }
    }
  });

  const phoneGeo = useMemo(() => {
    const w = 0.86;
    const h = 1.62;
    const r = 0.12;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    g.center();
    return g;
  }, []);

  return (
    <group rotation={[0.06, -0.25, 0]}>
      {/* Chunky cartoon yellow bumper case */}
      <mesh geometry={phoneGeo}>
        <meshPhysicalMaterial
          color="#FFD21F"
          roughness={0.22}
          clearcoat={0.9}
          metalness={0.08}
        />
      </mesh>

      {/* Dark bezel */}
      <mesh position={[0, 0, 0.062]}>
        <boxGeometry args={[0.78, 1.5, 0.02]} />
        <meshPhysicalMaterial color="#111110" roughness={0.14} clearcoat={1} />
      </mesh>

      {/* Live climbing reel counter screen */}
      <mesh position={[0, 0, 0.075]}>
        <planeGeometry args={[0.72, 1.38]} />
        <meshPhysicalMaterial
          map={screenTex}
          emissiveMap={screenTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.62}
          roughness={0.1}
          clearcoat={1}
        />
      </mesh>

      {/* Camera island on back */}
      <mesh position={[-0.2, 0.52, -0.075]}>
        <boxGeometry args={[0.26, 0.28, 0.03]} />
        <meshPhysicalMaterial color="#111110" roughness={0.25} clearcoat={0.8} />
      </mesh>
    </group>
  );
}
