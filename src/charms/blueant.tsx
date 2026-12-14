import { useMemo } from 'react';
import * as THREE from 'three';

export default function BlueAntCharm() {
  const legGeos = useMemo(() => {
    const leftPts = [
      new THREE.Vector3(-0.14, 0.05, 0),
      new THREE.Vector3(-0.46, 0.12, 0.18),
      new THREE.Vector3(-0.62, -0.28, 0.32),
    ];
    const curve = new THREE.CatmullRomCurve3(leftPts);
    return new THREE.TubeGeometry(curve, 16, 0.036, 10, false);
  }, []);

  const antGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.56, 0.14),
      new THREE.Vector3(0.14, 0.78, 0.32),
      new THREE.Vector3(0.28, 0.84, 0.44),
    ]);
    return new THREE.TubeGeometry(curve, 14, 0.025, 8, false);
  }, []);

  return (
    <group position={[0, -0.05, 0]}>
      {/* Keychain split ring & bail at top */}
      <group position={[0, 1.02, -0.05]}>
        <mesh rotation={[0, 0.4, 0]}>
          <torusGeometry args={[0.24, 0.03, 14, 36]} />
          <meshPhysicalMaterial color="#DCE9FF" metalness={0.92} roughness={0.14} clearcoat={0.5} />
        </mesh>
        <mesh position={[0, -0.24, 0]}>
          <torusGeometry args={[0.075, 0.02, 12, 24]} />
          <meshPhysicalMaterial color="#DCE9FF" metalness={0.92} roughness={0.14} />
        </mesh>
      </group>

      {/* Ant head */}
      <mesh position={[0, 0.46, 0.1]} scale={[1.05, 0.96, 1.15]}>
        <sphereGeometry args={[0.24, 28, 24]} />
        <meshPhysicalMaterial
          color="#0F4EC2"
          roughness={0.14}
          metalness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>

      {/* Orange touch eyes */}
      <mesh position={[-0.12, 0.51, 0.31]}>
        <sphereGeometry args={[0.045, 16, 14]} />
        <meshPhysicalMaterial color="#FF5A1F" roughness={0.15} clearcoat={1} />
      </mesh>
      <mesh position={[0.12, 0.51, 0.31]}>
        <sphereGeometry args={[0.045, 16, 14]} />
        <meshPhysicalMaterial color="#FF5A1F" roughness={0.15} clearcoat={1} />
      </mesh>

      {/* Antennae */}
      <mesh geometry={antGeo}>
        <meshPhysicalMaterial color="#0B3C8C" roughness={0.2} clearcoat={0.9} />
      </mesh>
      <mesh geometry={antGeo} scale={[-1, 1, 1]}>
        <meshPhysicalMaterial color="#0B3C8C" roughness={0.2} clearcoat={0.9} />
      </mesh>

      {/* Thorax */}
      <mesh position={[0, 0.1, 0]} scale={[0.92, 1.25, 0.92]}>
        <sphereGeometry args={[0.2, 24, 20]} />
        <meshPhysicalMaterial color="#0B3C8C" roughness={0.16} clearcoat={0.95} />
      </mesh>

      {/* Gaster (abdomen) */}
      <mesh position={[0, -0.44, -0.14]} rotation={[0.45, 0, 0]} scale={[1.08, 1.38, 1.05]}>
        <sphereGeometry args={[0.31, 32, 24]} />
        <meshPhysicalMaterial color="#1255CC" roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} />
      </mesh>

      {/* Six jointed figurine legs */}
      {[-0.08, 0.08, 0.24].map((yOff, idx) => (
        <group key={idx} position={[0, yOff, (idx - 1) * -0.1]}>
          <mesh geometry={legGeos} rotation={[0, (idx - 1) * 0.42, 0]}>
            <meshPhysicalMaterial color="#0B3C8C" roughness={0.2} clearcoat={0.85} />
          </mesh>
          <mesh geometry={legGeos} scale={[-1, 1, 1]} rotation={[0, -(idx - 1) * 0.42, 0]}>
            <meshPhysicalMaterial color="#0B3C8C" roughness={0.2} clearcoat={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
