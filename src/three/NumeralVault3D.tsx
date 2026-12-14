import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BRAND_COLORS } from '../styles/tokens';

function createDigitTexture(digit: string, highlight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = highlight ? BRAND_COLORS.signalOrange : '#181614';
    ctx.fillRect(0, 0, 128, 160);

    ctx.strokeStyle = highlight ? '#0C0B0A' : 'rgba(239, 232, 218, 0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 120, 152);

    ctx.fillStyle = highlight ? '#0C0B0A' : BRAND_COLORS.bone;
    ctx.font = '500 84px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(digit, 64, 82);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface NumeralVault3DProps {
  mode: 'ring-intro' | 'unlock-ready' | 'unlock-opening';
  reducedMotion: boolean;
  paused: boolean;
  accentColor?: string;
}

const LOCKED_DIGITS = ['0', '8', '4', '1', '9', '2', '6', '3'];

export function NumeralVault3D({
  mode,
  reducedMotion,
  paused,
  accentColor = BRAND_COLORS.signalOrange,
}: NumeralVault3DProps) {
  const { viewport } = useThree();
  const ringRef = useRef<THREE.Group | null>(null);
  const fitFactor = Math.min(1, (viewport.width * 0.84) / 3.25);
  const doorLeftRef = useRef<THREE.Mesh | null>(null);
  const doorRightRef = useRef<THREE.Mesh | null>(null);
  const reelMeshesRef = useRef<Array<THREE.Mesh | null>>([]);
  const elapsedRef = useRef(0);
  const openProgressRef = useRef(0);

  const digitTextures = useMemo(() => {
    return Array.from({ length: 10 }, (_, d) =>
      createDigitTexture(String(d), d === 8 || d === 0)
    );
  }, []);

  const blockGeo = useMemo(() => new THREE.BoxGeometry(0.42, 0.56, 0.16), []);
  const irisRingGeo = useMemo(() => new THREE.TorusGeometry(0.92, 0.065, 16, 48), []);
  const doorHalfGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 0.88, -Math.PI / 2, Math.PI / 2, false);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
  }, []);

  useFrame((_, delta) => {
    if (!paused) {
      elapsedRef.current += delta;
    }

    const t = elapsedRef.current;

    if (ringRef.current) {
      if (mode === 'ring-intro') {
        const freezeFactor = reducedMotion ? 1 : Math.min(1, t / 2.6);
        const spinSpeed = THREE.MathUtils.lerp(1.4, 0.18, freezeFactor);
        ringRef.current.rotation.z = reducedMotion ? 0.15 : ringRef.current.rotation.z + delta * spinSpeed;
        ringRef.current.rotation.x = THREE.MathUtils.lerp(
          ringRef.current.rotation.x,
          0.32,
          0.08
        );
        ringRef.current.position.y = THREE.MathUtils.lerp(ringRef.current.position.y, -0.05, 0.08);
        ringRef.current.scale.setScalar(THREE.MathUtils.lerp(ringRef.current.scale.x, 0.88 * fitFactor, 0.08));
      } else if (mode === 'unlock-ready') {
        ringRef.current.rotation.z = THREE.MathUtils.lerp(ringRef.current.rotation.z, 0, 0.09);
        ringRef.current.rotation.x = THREE.MathUtils.lerp(ringRef.current.rotation.x, 0.12, 0.09);
        ringRef.current.position.y = THREE.MathUtils.lerp(ringRef.current.position.y, 0.62, 0.09);
        ringRef.current.scale.setScalar(THREE.MathUtils.lerp(ringRef.current.scale.x, 0.66 * fitFactor, 0.09));
      } else {
        // unlock-opening
        ringRef.current.rotation.z = THREE.MathUtils.lerp(ringRef.current.rotation.z, 0, 0.16);
        ringRef.current.rotation.x = THREE.MathUtils.lerp(ringRef.current.rotation.x, 0, 0.16);
        ringRef.current.position.y = THREE.MathUtils.lerp(ringRef.current.position.y, 0.35, 0.14);
        ringRef.current.scale.setScalar(THREE.MathUtils.lerp(ringRef.current.scale.x, 1.05 * fitFactor, 0.14));
      }
    }

    // Slot reel spin before settling in intro mode
    reelMeshesRef.current.forEach((mesh, idx) => {
      if (!mesh) return;
      if (mode === 'ring-intro' && !reducedMotion && t < 2.2 + idx * 0.14) {
        mesh.rotation.x += delta * 11;
      } else {
        mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, 0, 0.16);
      }
    });

    // Vault door opening animation
    const targetOpen = mode === 'unlock-opening' ? 1 : 0;
    openProgressRef.current = THREE.MathUtils.lerp(openProgressRef.current, targetOpen, 0.12);
    const openAngle = openProgressRef.current * 1.45;
    if (doorLeftRef.current) {
      doorLeftRef.current.rotation.y = -openAngle;
      doorLeftRef.current.position.x = -0.02 - openProgressRef.current * 0.48;
    }
    if (doorRightRef.current) {
      doorRightRef.current.rotation.y = openAngle;
      doorRightRef.current.position.x = 0.02 + openProgressRef.current * 0.48;
    }
  });

  return (
    <group ref={ringRef} position={[0, -0.05, 0]}>
      {/* Central lock ring frame */}
      <mesh geometry={irisRingGeo}>
        <meshPhysicalMaterial
          color={mode === 'unlock-opening' ? accentColor : '#252320'}
          metalness={0.85}
          roughness={0.24}
          clearcoat={0.4}
        />
      </mesh>

      {/* Vault doors inside the ring */}
      <mesh
        ref={doorLeftRef}
        geometry={doorHalfGeo}
        position={[-0.02, 0, -0.04]}
        rotation={[0, 0, Math.PI]}
      >
        <meshPhysicalMaterial
          color="#171513"
          metalness={0.72}
          roughness={0.32}
          clearcoat={0.3}
        />
      </mesh>
      <mesh ref={doorRightRef} geometry={doorHalfGeo} position={[0.02, 0, -0.04]}>
        <meshPhysicalMaterial
          color="#1F1C19"
          metalness={0.72}
          roughness={0.32}
          clearcoat={0.3}
        />
      </mesh>

      {/* Ring of 8 rotating numeral tumblers */}
      {LOCKED_DIGITS.map((digitChar, idx) => {
        const angle = (idx / 8) * Math.PI * 2;
        const radius = 1.32;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const tex = digitTextures[Number(digitChar)];

        return (
          <mesh
            key={idx}
            ref={(el) => {
              reelMeshesRef.current[idx] = el;
            }}
            position={[x, y, 0.04]}
            rotation={[0, 0, angle - Math.PI / 2]}
            geometry={blockGeo}
          >
            <meshPhysicalMaterial
              map={tex}
              roughness={0.3}
              metalness={0.22}
              clearcoat={0.45}
            />
          </mesh>
        );
      })}
    </group>
  );
}
