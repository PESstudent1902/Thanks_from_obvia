import { useMemo } from 'react';
import * as THREE from 'three';

function createStarGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  const outer = 0.42;
  const inner = 0.19;

  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  });
  geo.center();
  return geo;
}

export default function TwinStarsCharm() {
  const starGeo = useMemo(() => createStarGeo(), []);

  const chainLinks = useMemo(() => {
    const links: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [];
    const count = 13;
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1);
      const x = THREE.MathUtils.lerp(-0.56, 0.56, t);
      const sag = Math.sin(t * Math.PI) * -0.22;
      const y = 0.42 + sag;
      links.push({
        pos: [x, y, 0],
        rot: [i % 2 === 0 ? Math.PI / 2 : 0, 0.2, 0],
      });
    }
    return links;
  }, []);

  return (
    <group position={[0, -0.05, 0]}>
      {/* Twin star 1 */}
      <group position={[-0.58, -0.1, 0]} rotation={[0, 0.18, 0.12]}>
        <mesh geometry={starGeo}>
          <meshPhysicalMaterial
            color="#FFB59E"
            roughness={0.14}
            metalness={0.18}
            clearcoat={0.95}
          />
        </mesh>
        {/* Top jump ring */}
        <mesh position={[0, 0.46, 0]}>
          <torusGeometry args={[0.075, 0.018, 12, 24]} />
          <meshPhysicalMaterial color="#0F5257" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Twin star 2 */}
      <group position={[0.58, -0.1, 0]} rotation={[0, -0.18, -0.12]}>
        <mesh geometry={starGeo}>
          <meshPhysicalMaterial
            color="#FFB59E"
            roughness={0.14}
            metalness={0.18}
            clearcoat={0.95}
          />
        </mesh>
        <mesh position={[0, 0.46, 0]}>
          <torusGeometry args={[0.075, 0.018, 12, 24]} />
          <meshPhysicalMaterial color="#0F5257" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Connecting chain between identical stars */}
      {chainLinks.map((link, idx) => (
        <mesh key={idx} position={link.pos} rotation={link.rot}>
          <torusGeometry args={[0.065, 0.016, 10, 20]} />
          <meshPhysicalMaterial
            color={idx % 2 === 0 ? '#0F5257' : '#FFB59E'}
            metalness={0.88}
            roughness={0.18}
          />
        </mesh>
      ))}
    </group>
  );
}
