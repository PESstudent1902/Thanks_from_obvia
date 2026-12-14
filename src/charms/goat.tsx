import { useMemo } from 'react';
import * as THREE from 'three';

export default function GoatCharm() {
  const hornGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, 0.42, 0.05),
      new THREE.Vector3(0.36, 0.72, -0.18),
      new THREE.Vector3(0.56, 0.68, -0.52),
      new THREE.Vector3(0.62, 0.38, -0.68),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.085, 6, false);
  }, []);

  const headGeo = useMemo(() => {
    // Sculpted faceted geometric goat head
    const geo = new THREE.IcosahedronGeometry(0.56, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      if (y < -0.1 && z > 0) {
        z *= 1.55;
        x *= 0.56;
        y *= 1.35;
      }
      if (y > 0.15) {
        x *= 0.88;
      }
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <group rotation={[0.05, 0.35, 0]} position={[0, -0.05, 0]}>
      {/* Faceted polished gold head */}
      <mesh geometry={headGeo}>
        <meshPhysicalMaterial
          color="#E8B923"
          metalness={0.94}
          roughness={0.14}
          clearcoat={0.85}
          flatShading
        />
      </mesh>

      {/* Sculpted angular goatee */}
      <mesh position={[0, -0.78, 0.36]} rotation={[0.35, 0, Math.PI]}>
        <coneGeometry args={[0.14, 0.42, 5]} />
        <meshPhysicalMaterial color="#E8B923" metalness={0.94} roughness={0.16} flatShading />
      </mesh>

      {/* Swept faceted horns */}
      <mesh geometry={hornGeo}>
        <meshPhysicalMaterial color="#F2CC49" metalness={0.92} roughness={0.18} flatShading />
      </mesh>
      <mesh geometry={hornGeo} scale={[-1, 1, 1]}>
        <meshPhysicalMaterial color="#F2CC49" metalness={0.92} roughness={0.18} flatShading />
      </mesh>

      {/* Angular ears */}
      <mesh position={[-0.44, 0.2, -0.05]} rotation={[0, 0, 0.9]}>
        <coneGeometry args={[0.09, 0.32, 4]} />
        <meshPhysicalMaterial color="#D9A81A" metalness={0.92} roughness={0.2} flatShading />
      </mesh>
      <mesh position={[0.44, 0.2, -0.05]} rotation={[0, 0, -0.9]}>
        <coneGeometry args={[0.09, 0.32, 4]} />
        <meshPhysicalMaterial color="#D9A81A" metalness={0.92} roughness={0.2} flatShading />
      </mesh>

      {/* Obsidian geometric eyes */}
      <mesh position={[-0.24, 0.12, 0.38]}>
        <boxGeometry args={[0.11, 0.05, 0.06]} />
        <meshPhysicalMaterial color="#101010" roughness={0.1} clearcoat={1} />
      </mesh>
      <mesh position={[0.24, 0.12, 0.38]}>
        <boxGeometry args={[0.11, 0.05, 0.06]} />
        <meshPhysicalMaterial color="#101010" roughness={0.1} clearcoat={1} />
      </mesh>
    </group>
  );
}
