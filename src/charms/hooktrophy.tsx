import { useMemo } from 'react';
import * as THREE from 'three';

export default function HookTrophyCharm() {
  const hookGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.25, 0),
      new THREE.Vector3(0, 0.68, 0),
      new THREE.Vector3(0, 0.84, 0),
      new THREE.Vector3(0.08, 0.96, 0),
      new THREE.Vector3(0.24, 0.94, 0),
      new THREE.Vector3(0.32, 0.78, 0),
      new THREE.Vector3(0.24, 0.64, 0),
      new THREE.Vector3(0.16, 0.69, 0),
    ]);
    return new THREE.TubeGeometry(curve, 36, 0.038, 12, false);
  }, []);

  const handleGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.34, 0.08, 0),
      new THREE.Vector3(0.56, 0.06, 0),
      new THREE.Vector3(0.58, -0.22, 0),
      new THREE.Vector3(0.26, -0.34, 0),
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.032, 10, false);
  }, []);

  return (
    <group position={[0, -0.1, 0]}>
      {/* Black plinth */}
      <mesh position={[0, -0.82, 0]}>
        <boxGeometry args={[0.74, 0.26, 0.74]} />
        <meshPhysicalMaterial color="#141010" roughness={0.28} clearcoat={0.7} />
      </mesh>
      {/* Hot red enamel plaque */}
      <mesh position={[0, -0.82, 0.378]}>
        <boxGeometry args={[0.48, 0.14, 0.02]} />
        <meshPhysicalMaterial color="#E03A2F" roughness={0.2} clearcoat={0.9} />
      </mesh>

      {/* Pedestal stem */}
      <mesh position={[0, -0.52, 0]}>
        <cylinderGeometry args={[0.1, 0.2, 0.34, 24]} />
        <meshPhysicalMaterial color="#E6B84D" metalness={0.94} roughness={0.16} clearcoat={0.6} />
      </mesh>

      {/* Trophy cup body */}
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.38, 0.14, 0.54, 28]} />
        <meshPhysicalMaterial color="#F2C85B" metalness={0.95} roughness={0.14} clearcoat={0.8} />
      </mesh>

      {/* Cup lid cap */}
      <mesh position={[0, 0.19, 0]}>
        <cylinderGeometry args={[0.16, 0.38, 0.1, 28]} />
        <meshPhysicalMaterial color="#E03A2F" roughness={0.2} clearcoat={0.9} />
      </mesh>

      {/* Trophy handles */}
      <mesh geometry={handleGeo}>
        <meshPhysicalMaterial color="#E6B84D" metalness={0.94} roughness={0.16} />
      </mesh>
      <mesh geometry={handleGeo} scale={[-1, 1, 1]}>
        <meshPhysicalMaterial color="#E6B84D" metalness={0.94} roughness={0.16} />
      </mesh>

      {/* Chrome fishing hook mounted on top instead of a figure */}
      <mesh geometry={hookGeo}>
        <meshPhysicalMaterial
          color="#F5F7FA"
          metalness={0.98}
          roughness={0.08}
          clearcoat={0.9}
        />
      </mesh>
      {/* Hook barb tip */}
      <mesh position={[0.16, 0.72, 0]} rotation={[0, 0, -0.7]}>
        <coneGeometry args={[0.04, 0.1, 8]} />
        <meshPhysicalMaterial color="#F5F7FA" metalness={0.98} roughness={0.08} />
      </mesh>
    </group>
  );
}
