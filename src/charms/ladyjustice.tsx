import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharmSceneProps } from '../types/story';

function createMarbleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAE3D5';
    ctx.fillRect(0, 0, 256, 256);

    // Organic marble veins
    for (let v = 0; v < 14; v += 1) {
      ctx.beginPath();
      let x = (v * 37) % 256;
      let y = 0;
      ctx.moveTo(x, y);
      for (let step = 0; step < 12; step += 1) {
        x += Math.sin(step * 0.9 + v) * 18;
        y += 24;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(20, 33, 61, 0.24)' : 'rgba(130, 124, 114, 0.26)';
      ctx.lineWidth = v % 4 === 0 ? 2.5 : 1.1;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPatinaTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 256;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d');

  if (cCtx && rCtx) {
    cCtx.fillStyle = '#C9A24B';
    cCtx.fillRect(0, 0, 256, 256);
    rCtx.fillStyle = '#484848'; // smooth rubbed brass highlights (~0.28 roughness)
    rCtx.fillRect(0, 0, 256, 256);

    // Subtle darkened antique bronze patina inside vertical robe folds
    for (let x = 0; x < 256; x += 16) {
      const grad = cCtx.createLinearGradient(x, 0, x + 16, 0);
      grad.addColorStop(0, 'rgba(72, 54, 18, 0.58)');
      grad.addColorStop(0.45, 'rgba(201, 162, 75, 0)');
      grad.addColorStop(1, 'rgba(72, 54, 18, 0.52)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(x, 0, 16, 256);

      const rGrad = rCtx.createLinearGradient(x, 0, x + 16, 0);
      rGrad.addColorStop(0, 'rgba(155, 155, 155, 0.72)');
      rGrad.addColorStop(0.5, 'rgba(60, 60, 60, 0)');
      rGrad.addColorStop(1, 'rgba(155, 155, 155, 0.7)');
      rCtx.fillStyle = rGrad;
      rCtx.fillRect(x, 0, 16, 256);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  return { map, roughnessMap };
}

export default function LadyJusticeCharm({ dragImpulseRef }: CharmSceneProps) {
  const marbleTex = useMemo(() => createMarbleTexture(), []);
  const patina = useMemo(() => createPatinaTextures(), []);

  const scaleBeamRef = useRef<THREE.Group | null>(null);
  const leftPanRef = useRef<THREE.Group | null>(null);
  const rightPanRef = useRef<THREE.Group | null>(null);
  const swayState = useRef({ angle: 0, vel: 0 });

  const robePoints = useMemo(
    () => [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.32, 0),
      new THREE.Vector2(0.28, 0.25),
      new THREE.Vector2(0.21, 0.55),
      new THREE.Vector2(0.15, 0.84),
      new THREE.Vector2(0.18, 1.04),
      new THREE.Vector2(0.12, 1.15),
      new THREE.Vector2(0.01, 1.16),
    ],
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const imp = dragImpulseRef?.current;
    if (imp) {
      const mag = imp.ry * 2.8 + imp.rx * 1.1;
      if (Math.abs(mag) > 0.0005) {
        swayState.current.vel += mag;
      }
    }

    // Damped pendulum physics + gentle ambient breath
    const target = Math.sin(state.clock.elapsedTime * 1.1) * 0.035;
    const force = (target - swayState.current.angle) * 14.0;
    swayState.current.vel = (swayState.current.vel + force * dt) * 0.91;
    swayState.current.angle = THREE.MathUtils.clamp(
      swayState.current.angle + swayState.current.vel * dt,
      -0.36,
      0.36
    );

    const beamTilt = swayState.current.angle * 0.42;
    if (scaleBeamRef.current) {
      scaleBeamRef.current.rotation.z = beamTilt;
    }
    if (leftPanRef.current) {
      leftPanRef.current.rotation.z = -beamTilt + swayState.current.angle * 0.85;
    }
    if (rightPanRef.current) {
      rightPanRef.current.rotation.z = -beamTilt + swayState.current.angle * 0.92;
    }
  });

  const brassMatProps = {
    map: patina.map,
    roughnessMap: patina.roughnessMap,
    metalness: 0.9,
    roughness: 0.42,
    clearcoat: 0.32,
    clearcoatRoughness: 0.35,
  };

  return (
    <group position={[0, -0.18, 0]} rotation={[0.04, -0.18, 0]}>
      {/* Warm side key light for dignified brass folds */}
      <pointLight position={[2.1, 1.2, 1.3]} intensity={3.8} distance={6} color="#FFD799" />

      {/* Veined marble desk base */}
      <mesh position={[0, -0.76, 0]}>
        <cylinderGeometry args={[0.5, 0.54, 0.16, 36]} />
        <meshPhysicalMaterial map={marbleTex} roughness={0.22} clearcoat={0.78} />
      </mesh>
      <mesh position={[0, -0.64, 0]}>
        <cylinderGeometry args={[0.42, 0.46, 0.08, 36]} />
        <meshPhysicalMaterial map={marbleTex} roughness={0.2} clearcoat={0.82} />
      </mesh>
      {/* Brass plinth collar */}
      <mesh position={[0, -0.59, 0]}>
        <cylinderGeometry args={[0.35, 0.38, 0.035, 32]} />
        <meshPhysicalMaterial {...brassMatProps} />
      </mesh>

      {/* Flowing sculpted robe + deep pleated vertical folds */}
      <group position={[0, -0.58, 0]}>
        <mesh>
          <latheGeometry args={[robePoints, 32]} />
          <meshPhysicalMaterial {...brassMatProps} />
        </mesh>

        {/* Deep vertical fold ribs around skirt */}
        {Array.from({ length: 10 }, (_, idx) => {
          const ang = (idx / 10) * Math.PI * 2;
          const r = 0.21;
          return (
            <mesh
              key={idx}
              position={[Math.cos(ang) * r, 0.42, Math.sin(ang) * r]}
              rotation={[Math.sin(ang) * -0.12, 0, Math.cos(ang) * 0.12]}
            >
              <cylinderGeometry args={[0.028, 0.052, 0.84, 10]} />
              <meshPhysicalMaterial {...brassMatProps} />
            </mesh>
          );
        })}

        {/* Draped waist sash */}
        <mesh position={[0, 0.82, 0.02]} rotation={[0.24, 0, 0.32]}>
          <torusGeometry args={[0.145, 0.032, 12, 24]} />
          <meshPhysicalMaterial {...brassMatProps} />
        </mesh>

        {/* Neck & serene head */}
        <mesh position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.052, 0.065, 0.1, 16]} />
          <meshPhysicalMaterial {...brassMatProps} />
        </mesh>
        <mesh position={[0, 1.33, 0.01]} scale={[0.92, 1.08, 0.96]}>
          <sphereGeometry args={[0.115, 24, 20]} />
          <meshPhysicalMaterial {...brassMatProps} />
        </mesh>

        {/* Sculpted blindfold wrap & knotted tails */}
        <mesh position={[0, 1.35, 0.015]} rotation={[0.08, 0, 0]}>
          <cylinderGeometry args={[0.118, 0.118, 0.055, 24]} />
          <meshPhysicalMaterial color="#D9B96B" metalness={0.78} roughness={0.34} />
        </mesh>
        <mesh position={[-0.03, 1.31, -0.14]} rotation={[0.45, 0, 0.2]}>
          <boxGeometry args={[0.032, 0.16, 0.018]} />
          <meshPhysicalMaterial color="#B8933F" metalness={0.82} roughness={0.38} />
        </mesh>

        {/* Brass shoulder caps & arms */}
        <mesh position={[-0.17, 1.07, 0.01]}>
          <sphereGeometry args={[0.048, 12, 10]} />
          <meshPhysicalMaterial {...brassMatProps} />
        </mesh>
        <mesh position={[0.17, 1.07, 0.01]}>
          <sphereGeometry args={[0.048, 12, 10]} />
          <meshPhysicalMaterial {...brassMatProps} />
        </mesh>

        {/* Right arm lowering down to hold sword pointing down */}
        <mesh position={[-0.24, 0.94, 0.06]} rotation={[0.15, 0, -0.34]}>
          <cylinderGeometry args={[0.04, 0.034, 0.36, 14]} />
          <meshPhysicalMaterial {...brassMatProps} />
        </mesh>
        <group position={[-0.33, 0.78, 0.12]} rotation={[0.05, 0, -0.06]}>
          {/* Sword hilt & pommel */}
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.16, 10]} />
            <meshPhysicalMaterial {...brassMatProps} />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <sphereGeometry args={[0.028, 12, 10]} />
            <meshPhysicalMaterial {...brassMatProps} />
          </mesh>
          {/* Crossguard */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.16, 0.025, 0.035]} />
            <meshPhysicalMaterial {...brassMatProps} />
          </mesh>
          {/* Long blade pointing down onto marble plinth */}
          <mesh position={[0, -0.38, 0]}>
            <boxGeometry args={[0.038, 0.74, 0.014]} />
            <meshPhysicalMaterial color="#DFBE6F" metalness={0.95} roughness={0.22} />
          </mesh>
        </group>

        {/* Left arm raised forward & outward holding the scales of justice clear of torso */}
        <mesh position={[0.29, 1.15, 0.09]} rotation={[0.26, 0, -0.78]}>
          <cylinderGeometry args={[0.04, 0.032, 0.4, 14]} />
          <meshPhysicalMaterial {...brassMatProps} />
        </mesh>

        <group position={[0.52, 1.32, 0.16]}>
          {/* Vertical grip rod */}
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.14, 10]} />
            <meshPhysicalMaterial {...brassMatProps} />
          </mesh>

          {/* Pivoting balance beam */}
          <group ref={scaleBeamRef} position={[0, 0.14, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.014, 0.014, 0.56, 12]} />
              <meshPhysicalMaterial color="#DFBE6F" metalness={0.94} roughness={0.2} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.028, 12, 12]} />
              <meshPhysicalMaterial color="#DFBE6F" metalness={0.94} roughness={0.2} />
            </mesh>

            {/* Left suspended scale pan */}
            <group ref={leftPanRef} position={[-0.27, 0, 0]}>
              {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a, i) => (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 0.05, -0.17, Math.sin(a) * 0.05]}
                  rotation={[Math.sin(a) * -0.28, 0, Math.cos(a) * 0.28]}
                >
                  <cylinderGeometry args={[0.004, 0.004, 0.35, 6]} />
                  <meshPhysicalMaterial color="#DFBE6F" metalness={0.92} roughness={0.25} />
                </mesh>
              ))}
              <mesh position={[0, -0.34, 0]}>
                <cylinderGeometry args={[0.115, 0.07, 0.036, 20]} />
                <meshPhysicalMaterial {...brassMatProps} />
              </mesh>
            </group>

            {/* Right suspended scale pan */}
            <group ref={rightPanRef} position={[0.27, 0, 0]}>
              {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a, i) => (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 0.05, -0.17, Math.sin(a) * 0.05]}
                  rotation={[Math.sin(a) * -0.28, 0, Math.cos(a) * 0.28]}
                >
                  <cylinderGeometry args={[0.004, 0.004, 0.35, 6]} />
                  <meshPhysicalMaterial color="#DFBE6F" metalness={0.92} roughness={0.25} />
                </mesh>
              ))}
              <mesh position={[0, -0.34, 0]}>
                <cylinderGeometry args={[0.115, 0.07, 0.036, 20]} />
                <meshPhysicalMaterial {...brassMatProps} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
