import { useMemo } from 'react';
import * as THREE from 'three';

function createOledTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#12080A';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#F4C9C0';
    ctx.font = '500 54px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100%', 128, 52);

    // Battery bar
    ctx.strokeStyle = '#F4C9C0';
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 90, 144, 14);
    ctx.fillStyle = '#F4C9C0';
    ctx.fillRect(60, 94, 136, 6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function PowerbankCharm() {
  const oledTex = useMemo(() => createOledTexture(), []);

  const bodyGeo = useMemo(() => {
    const w = 0.96;
    const h = 1.62;
    const r = 0.16;
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2 + r, -h / 2);
    shape.lineTo(w / 2 - r, -h / 2);
    shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    shape.lineTo(w / 2, h / 2 - r);
    shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    shape.lineTo(-w / 2 + r, h / 2);
    shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    shape.lineTo(-w / 2, -h / 2 + r);
    shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelSegments: 5,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    geo.center();
    return geo;
  }, []);

  const heartGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.09);
    s.bezierCurveTo(-0.08, -0.02, -0.14, 0.05, -0.08, 0.11);
    s.bezierCurveTo(-0.04, 0.15, 0, 0.11, 0, 0.07);
    s.bezierCurveTo(0, 0.11, 0.04, 0.15, 0.08, 0.11);
    s.bezierCurveTo(0.14, 0.05, 0.08, -0.02, 0, -0.09);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }, []);

  return (
    <group rotation={[0.05, 0.35, 0]}>
      {/* Glossy blush-cream chassis */}
      <mesh geometry={bodyGeo}>
        <meshPhysicalMaterial
          color="#F4C9C0"
          roughness={0.14}
          metalness={0.18}
          clearcoat={0.95}
          clearcoatRoughness={0.08}
        />
      </mesh>

      {/* Wine chamfer trim band */}
      <mesh position={[0, 0.82, 0]}>
        <boxGeometry args={[0.42, 0.04, 0.12]} />
        <meshPhysicalMaterial color="#181214" roughness={0.35} metalness={0.7} />
      </mesh>

      {/* USB-C slot recess */}
      <mesh position={[0, 0.845, 0]}>
        <boxGeometry args={[0.2, 0.015, 0.06]} />
        <meshStandardMaterial color="#090708" />
      </mesh>

      {/* Front OLED 100% display */}
      <mesh position={[0, 0.42, 0.178]}>
        <planeGeometry args={[0.64, 0.32]} />
        <meshPhysicalMaterial
          map={oledTex}
          emissiveMap={oledTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.65}
          roughness={0.08}
          clearcoat={1}
        />
      </mesh>

      {/* Side power button */}
      <mesh position={[0.52, 0.42, 0]}>
        <boxGeometry args={[0.03, 0.18, 0.09]} />
        <meshPhysicalMaterial color="#5A0F1E" metalness={0.5} roughness={0.25} />
      </mesh>

      {/* Tiny etched heart on the side */}
      <mesh
        geometry={heartGeo}
        position={[0.51, -0.28, 0]}
        rotation={[0, Math.PI / 2, 0]}
        scale={1.35}
      >
        <meshPhysicalMaterial
          color="#5A0F1E"
          roughness={0.22}
          metalness={0.35}
          clearcoat={0.7}
        />
      </mesh>
    </group>
  );
}
