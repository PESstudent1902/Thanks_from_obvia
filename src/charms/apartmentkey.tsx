import { useMemo } from 'react';
import * as THREE from 'three';

export default function ApartmentKeyCharm() {
  const houseTagGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.28, -0.24);
    s.lineTo(0.28, -0.24);
    s.lineTo(0.28, 0.08);
    s.lineTo(0, 0.34);
    s.lineTo(-0.28, 0.08);
    s.closePath();

    // Little window cutout
    const win = new THREE.Path();
    win.moveTo(-0.07, -0.08);
    win.lineTo(0.07, -0.08);
    win.lineTo(0.07, 0.06);
    win.lineTo(-0.07, 0.06);
    win.closePath();
    s.holes.push(win);

    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.018,
      bevelThickness: 0.018,
    });
    g.center();
    return g;
  }, []);

  const keyBowGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.24, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.1, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    g.center();
    return g;
  }, []);

  return (
    <group position={[0, 0.05, 0]} rotation={[0.08, -0.22, 0]}>
      {/* Split steel keyring at top */}
      <mesh position={[0, 0.64, 0]} rotation={[0.15, 0, 0]}>
        <torusGeometry args={[0.28, 0.032, 14, 42]} />
        <meshPhysicalMaterial
          color="#E5D7C6"
          metalness={0.94}
          roughness={0.14}
          clearcoat={0.6}
        />
      </mesh>

      {/* Apartment key hanging slightly left */}
      <group position={[-0.24, 0.08, 0.04]} rotation={[0, 0, -0.16]}>
        <mesh geometry={keyBowGeo} position={[0, 0.22, 0]}>
          <meshPhysicalMaterial
            color="#F28C38"
            metalness={0.9}
            roughness={0.18}
            clearcoat={0.6}
          />
        </mesh>
        {/* Key shaft */}
        <mesh position={[0, -0.34, 0]}>
          <boxGeometry args={[0.08, 0.72, 0.048]} />
          <meshPhysicalMaterial color="#F28C38" metalness={0.9} roughness={0.18} />
        </mesh>
        {/* Key bitting notches */}
        <mesh position={[0.075, -0.46, 0]}>
          <boxGeometry args={[0.09, 0.12, 0.044]} />
          <meshPhysicalMaterial color="#F28C38" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0.065, -0.64, 0]}>
          <boxGeometry args={[0.07, 0.1, 0.044]} />
          <meshPhysicalMaterial color="#F28C38" metalness={0.9} roughness={0.18} />
        </mesh>
      </group>

      {/* House-shaped wooden/leather fob tag hanging slightly right */}
      <group position={[0.26, -0.02, -0.03]} rotation={[0, 0.12, 0.14]}>
        <mesh position={[0, 0.38, 0]}>
          <torusGeometry args={[0.06, 0.015, 10, 20]} />
          <meshPhysicalMaterial color="#E5D7C6" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh geometry={houseTagGeo} position={[0, 0.02, 0]}>
          <meshPhysicalMaterial
            color="#5C3824"
            roughness={0.44}
            clearcoat={0.35}
          />
        </mesh>
      </group>
    </group>
  );
}
