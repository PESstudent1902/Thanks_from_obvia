import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createNewsprintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAE0C8';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#24201A';
    ctx.font = '800 22px serif';
    ctx.fillText('MUMBAI TIMES', 16, 36);
    ctx.fillRect(16, 46, 224, 3);

    // Printed fake-column lines (abstract ink bars, zero lorem ipsum)
    ctx.fillStyle = 'rgba(36, 32, 26, 0.55)';
    for (let row = 0; row < 12; row += 1) {
      const y = 66 + row * 14;
      ctx.fillRect(16, y, 96, 5);
      ctx.fillRect(132, y, 108, 5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function VadaPavCharm() {
  const newsprintTex = useMemo(() => createNewsprintTexture(), []);
  const steamRefs = useRef<Array<THREE.Mesh | null>>([]);

  const platePoints = useMemo(
    () => [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.86, 0.01),
      new THREE.Vector2(1.06, 0.14),
      new THREE.Vector2(1.12, 0.16),
      new THREE.Vector2(1.04, 0.17),
      new THREE.Vector2(0.82, 0.04),
      new THREE.Vector2(0, 0.03),
    ],
    []
  );

  const chiliGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.46, 0.09, 0.42),
      new THREE.Vector3(0.66, 0.11, 0.28),
      new THREE.Vector3(0.78, 0.14, 0.05),
      new THREE.Vector3(0.8, 0.19, -0.14),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.046, 12, false);
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    steamRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const cycle = ((t * 0.42 + idx * 0.33) % 1);
      mesh.position.y = 0.58 + cycle * 0.72;
      mesh.position.x = -0.12 + idx * 0.14 + Math.sin(t * 2.2 + idx) * 0.06;
      mesh.scale.setScalar(0.7 + cycle * 0.7);
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = Math.sin(cycle * Math.PI) * 0.38;
    });
  });

  return (
    <group position={[0, -0.22, 0]} rotation={[0.28, -0.35, 0]}>
      {/* Stainless steel plate */}
      <mesh>
        <latheGeometry args={[platePoints, 40]} />
        <meshPhysicalMaterial
          color="#D8DCE0"
          metalness={0.94}
          roughness={0.18}
          clearcoat={0.5}
        />
      </mesh>

      {/* Newspaper half wrap cradling bottom half of vada pav */}
      <mesh position={[-0.1, 0.16, 0.04]} rotation={[0.04, 0.2, -0.05]}>
        <cylinderGeometry args={[0.48, 0.42, 0.26, 20, 1, false, 0.4, Math.PI * 1.25]} />
        <meshStandardMaterial map={newsprintTex} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>

      {/* Bottom pav bun */}
      <mesh position={[-0.08, 0.16, 0.02]} scale={[1.05, 0.52, 0.96]}>
        <sphereGeometry args={[0.42, 24, 18]} />
        <meshPhysicalMaterial color="#E6B25E" roughness={0.65} />
      </mesh>

      {/* Chutney accents */}
      <mesh position={[-0.08, 0.24, 0.05]}>
        <cylinderGeometry args={[0.34, 0.34, 0.04, 20]} />
        <meshStandardMaterial color="#3C7A2E" roughness={0.7} />
      </mesh>
      <mesh position={[-0.04, 0.25, 0.08]}>
        <cylinderGeometry args={[0.28, 0.28, 0.04, 20]} />
        <meshStandardMaterial color="#D13B1F" roughness={0.75} />
      </mesh>

      {/* Golden crispy batata vada patty */}
      <mesh position={[-0.08, 0.31, 0.03]} scale={[1.02, 0.56, 0.94]}>
        <sphereGeometry args={[0.35, 24, 18]} />
        <meshPhysicalMaterial color="#F2A900" roughness={0.58} />
      </mesh>

      {/* Top fluffy pav bun (browned crust top) */}
      <mesh position={[-0.08, 0.47, 0.02]} scale={[1.06, 0.58, 0.96]}>
        <sphereGeometry args={[0.42, 26, 20]} />
        <meshPhysicalMaterial color="#D68E35" roughness={0.55} clearcoat={0.12} />
      </mesh>

      {/* Glossy green chili on the side */}
      <mesh geometry={chiliGeo}>
        <meshPhysicalMaterial
          color="#3C7A2E"
          roughness={0.22}
          clearcoat={0.85}
        />
      </mesh>
      <mesh position={[0.45, 0.09, 0.43]} rotation={[0.4, 0, 0.8]}>
        <cylinderGeometry args={[0.015, 0.018, 0.1, 8]} />
        <meshStandardMaterial color="#27541E" roughness={0.6} />
      </mesh>

      {/* Rising animated steam wisps */}
      {[0, 1, 2].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            steamRefs.current[idx] = el;
          }}
          position={[-0.12 + idx * 0.14, 0.65, 0]}
        >
          <sphereGeometry args={[0.09, 12, 10]} />
          <meshStandardMaterial
            color="#FFFDF7"
            transparent
            opacity={0.24}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
