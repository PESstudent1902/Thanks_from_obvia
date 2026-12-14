import { useMemo } from 'react';
import * as THREE from 'three';

function createAPlusPrintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#081236';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#3DDCFF';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 232, 136);
    ctx.fillStyle = '#3DDCFF';
    ctx.font = '800 84px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A+', 128, 84);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function BrassStampCharm() {
  const printTex = useMemo(() => createAPlusPrintTexture(), []);

  const handlePoints = useMemo(
    () => [
      new THREE.Vector2(0.01, 0.98),
      new THREE.Vector2(0.22, 0.92),
      new THREE.Vector2(0.26, 0.72),
      new THREE.Vector2(0.14, 0.42),
      new THREE.Vector2(0.11, 0.16),
      new THREE.Vector2(0.18, 0.0),
    ],
    []
  );

  return (
    <group position={[0, -0.08, 0]} rotation={[0.12, -0.3, 0]}>
      {/* Turned brass stamp floating tilted slightly above imprint card */}
      <group position={[0, 0.24, 0]} rotation={[0.12, 0, -0.08]}>
        <mesh>
          <latheGeometry args={[handlePoints, 32]} />
          <meshPhysicalMaterial
            color="#D9A84E"
            metalness={0.94}
            roughness={0.18}
            clearcoat={0.7}
          />
        </mesh>

        {/* Cyan collar accent */}
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.135, 0.135, 0.06, 28]} />
          <meshPhysicalMaterial
            color="#3DDCFF"
            roughness={0.18}
            clearcoat={0.95}
          />
        </mesh>

        {/* Heavy rectangular brass stamp block */}
        <mesh position={[0, -0.14, 0]}>
          <boxGeometry args={[0.96, 0.24, 0.62]} />
          <meshPhysicalMaterial
            color="#E0B45A"
            metalness={0.94}
            roughness={0.16}
            clearcoat={0.6}
          />
        </mesh>

        {/* Cyan rubber die pad */}
        <mesh position={[0, -0.29, 0]}>
          <boxGeometry args={[0.9, 0.07, 0.56]} />
          <meshPhysicalMaterial color="#3DDCFF" roughness={0.42} clearcoat={0.3} />
        </mesh>
      </group>

      {/* Crisp stamped A+ imprint resting beneath */}
      <mesh position={[0, -0.58, 0.08]} rotation={[-Math.PI / 2 + 0.06, 0, 0.04]}>
        <boxGeometry args={[1.18, 0.74, 0.06]} />
        <meshPhysicalMaterial color="#12215A" roughness={0.48} />
      </mesh>
      <mesh position={[0, -0.545, 0.08]} rotation={[-Math.PI / 2 + 0.06, 0, 0.04]}>
        <planeGeometry args={[1.08, 0.66]} />
        <meshPhysicalMaterial
          map={printTex}
          emissiveMap={printTex}
          emissive="#3DDCFF"
          emissiveIntensity={0.42}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}
