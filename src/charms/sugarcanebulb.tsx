import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function SugarcaneBulbCharm() {
  const filamentRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const caneGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i += 1) {
      const t = i / 48;
      const angle = t * Math.PI * 3.1 - 0.5;
      const radius = 0.52 - Math.sin(t * Math.PI) * 0.04;
      const y = -0.82 + t * 1.72;
      pts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 64, 0.068, 12, false);
  }, []);

  const nodePositions = useMemo(() => {
    const out: Array<[number, number, number]> = [];
    for (let i = 1; i <= 5; i += 1) {
      const t = i / 6;
      const angle = t * Math.PI * 3.1 - 0.5;
      const radius = 0.52 - Math.sin(t * Math.PI) * 0.04;
      const y = -0.82 + t * 1.72;
      out.push([Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
    }
    return out;
  }, []);

  useFrame((state) => {
    if (filamentRef.current) {
      filamentRef.current.emissiveIntensity =
        1.5 + Math.sin(state.clock.elapsedTime * 2.4) * 0.25;
    }
  });

  return (
    <group position={[0, -0.05, 0]}>
      {/* Warm inner glow */}
      <pointLight position={[0, 0.25, 0]} intensity={2.2} distance={3.5} color="#F2D45C" />

      {/* Glass bulb globe */}
      <mesh position={[0, 0.28, 0]}>
        <sphereGeometry args={[0.46, 32, 28]} />
        <meshPhysicalMaterial
          color="#FFF7D6"
          transparent
          opacity={0.36}
          roughness={0.06}
          metalness={0.05}
          clearcoat={1}
          transmission={0.55}
        />
      </mesh>
      {/* Glass neck */}
      <mesh position={[0, -0.18, 0]}>
        <cylinderGeometry args={[0.25, 0.21, 0.3, 24]} />
        <meshPhysicalMaterial
          color="#FFF7D6"
          transparent
          opacity={0.4}
          roughness={0.08}
          clearcoat={1}
        />
      </mesh>

      {/* Glowing golden filament inside */}
      <mesh position={[0, 0.28, 0]}>
        <torusGeometry args={[0.15, 0.018, 10, 28]} />
        <meshStandardMaterial
          ref={filamentRef}
          color="#FFE885"
          emissive="#F2D45C"
          emissiveIntensity={1.6}
        />
      </mesh>

      {/* Brass screw socket */}
      <mesh position={[0, -0.45, 0]}>
        <cylinderGeometry args={[0.21, 0.19, 0.3, 24]} />
        <meshPhysicalMaterial color="#BFA254" metalness={0.88} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.63, 0]}>
        <coneGeometry args={[0.14, 0.12, 20]} />
        <meshPhysicalMaterial color="#252822" roughness={0.4} metalness={0.4} />
      </mesh>

      {/* Fresh green sugarcane stalk twisting around bulb */}
      <mesh geometry={caneGeo}>
        <meshPhysicalMaterial
          color="#6FA83A"
          roughness={0.38}
          clearcoat={0.45}
          clearcoatRoughness={0.25}
        />
      </mesh>

      {/* Sugarcane bamboo-style joint nodes */}
      {nodePositions.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.082, 12, 12]} />
          <meshPhysicalMaterial color="#87C44D" roughness={0.42} />
        </mesh>
      ))}

      {/* Two sprouting cane leaves near top */}
      <mesh position={[0.45, 0.92, 0.12]} rotation={[0.4, 0.3, -0.8]} scale={[0.18, 0.42, 0.04]}>
        <sphereGeometry args={[1, 14, 12]} />
        <meshPhysicalMaterial color="#7BC043" roughness={0.35} clearcoat={0.3} />
      </mesh>
      <mesh position={[0.28, 0.98, -0.18]} rotation={[-0.3, 0.2, -0.5]} scale={[0.14, 0.34, 0.04]}>
        <sphereGeometry args={[1, 14, 12]} />
        <meshPhysicalMaterial color="#5B942D" roughness={0.35} clearcoat={0.3} />
      </mesh>
    </group>
  );
}
