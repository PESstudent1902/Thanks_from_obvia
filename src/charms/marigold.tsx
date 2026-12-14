import { useMemo } from 'react';

export default function MarigoldCharm() {
  const blooms = useMemo(() => {
    const count = 14;
    const radius = 0.66;
    return Array.from({ length: count }, (_, idx) => {
      const angle = (idx / count) * Math.PI * 2;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        z: Math.sin(idx * 2.1) * 0.05,
        isSaffron: idx % 2 === 0,
        rotZ: angle,
      };
    });
  }, []);

  const beads = useMemo(() => {
    const count = 14;
    const radius = 0.66;
    return Array.from({ length: count }, (_, idx) => {
      const angle = ((idx + 0.5) / count) * Math.PI * 2;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      };
    });
  }, []);

  return (
    <group rotation={[0.12, 0.25, 0]}>
      {/* Golden thread core loop */}
      <mesh>
        <torusGeometry args={[0.66, 0.025, 10, 48]} />
        <meshPhysicalMaterial color="#D9A84E" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Top hanging loop & maroon tassel */}
      <mesh position={[0, 0.92, 0]}>
        <torusGeometry args={[0.11, 0.02, 10, 24]} />
        <meshPhysicalMaterial color="#F4A300" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.96, 0]}>
        <coneGeometry args={[0.11, 0.34, 16]} />
        <meshPhysicalMaterial color="#6B0F2A" roughness={0.62} sheen={0.8} />
      </mesh>

      {/* Layered ruffled marigold blossoms */}
      {blooms.map((b, idx) => (
        <group key={idx} position={[b.x, b.y, b.z]} rotation={[0, 0, b.rotZ]}>
          <mesh scale={[1, 1, 0.78]}>
            <dodecahedronGeometry args={[0.17, 1]} />
            <meshPhysicalMaterial
              color={b.isSaffron ? '#F4A300' : '#FF7B00'}
              roughness={0.52}
              sheen={0.55}
              flatShading
            />
          </mesh>
          <mesh position={[0, 0, 0.07]} scale={[0.7, 0.7, 0.55]}>
            <dodecahedronGeometry args={[0.14, 0]} />
            <meshPhysicalMaterial
              color={b.isSaffron ? '#FFBF2E' : '#F4A300'}
              roughness={0.46}
              flatShading
            />
          </mesh>
        </group>
      ))}

      {/* Deep maroon accent beads between marigolds */}
      {beads.map((bead, idx) => (
        <mesh key={idx} position={[bead.x, bead.y, 0]}>
          <sphereGeometry args={[0.065, 14, 12]} />
          <meshPhysicalMaterial
            color="#6B0F2A"
            roughness={0.18}
            clearcoat={0.95}
          />
        </mesh>
      ))}
    </group>
  );
}
