import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import type { CharmSceneProps } from '../types/story';

function createBasketballTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base worn basketball leather
  cCtx.fillStyle = '#C96D2E';
  cCtx.fillRect(0, 0, size, size);

  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(148, 148, 148)';
  rCtx.fillRect(0, 0, size, size);

  // Deterministic PRNG for pebbled leather dimples + scuffs
  let seed = 19022026;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Pebbled grip bumps (painted into procedural normal map + subtle leather sheen)
  for (let i = 0; i < 4200; i += 1) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 2.1 + rand() * 1.4;

    const grad = nCtx.createRadialGradient(px - 0.6, py - 0.6, 0.2, px, py, r);
    grad.addColorStop(0, 'rgb(176, 176, 255)');
    grad.addColorStop(0.65, 'rgb(128, 128, 255)');
    grad.addColorStop(1, 'rgb(88, 88, 225)');
    nCtx.fillStyle = grad;
    nCtx.beginPath();
    nCtx.arc(px, py, r, 0, Math.PI * 2);
    nCtx.fill();

    cCtx.fillStyle = rand() > 0.5 ? 'rgba(218, 140, 74, 0.16)' : 'rgba(130, 56, 18, 0.14)';
    cCtx.beginPath();
    cCtx.arc(px, py, r * 0.85, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Light scuffs and played-with wear streaks
  for (let s = 0; s < 36; s += 1) {
    const sx = rand() * size;
    const sy = rand() * size;
    const len = 18 + rand() * 44;
    const ang = rand() * Math.PI * 2;
    cCtx.strokeStyle =
      s % 3 === 0 ? 'rgba(244, 241, 234, 0.15)' : 'rgba(56, 32, 16, 0.18)';
    cCtx.lineWidth = 1.5 + rand() * 2.4;
    cCtx.beginPath();
    cCtx.moveTo(sx, sy);
    cCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    cCtx.stroke();

    rCtx.strokeStyle = 'rgba(210, 210, 210, 0.35)';
    rCtx.lineWidth = 3;
    rCtx.beginPath();
    rCtx.moveTo(sx, sy);
    rCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    rCtx.stroke();
  }

  // Deep black basketball seam channels (equator + vertical meridian + curved twin side ribs)
  const drawSeam = (drawFn: (ctx: CanvasRenderingContext2D) => void) => {
    nCtx.strokeStyle = 'rgb(70, 70, 185)';
    nCtx.lineWidth = 11;
    nCtx.beginPath();
    drawFn(nCtx);
    nCtx.stroke();

    cCtx.strokeStyle = '#121826';
    cCtx.lineWidth = 8.5;
    cCtx.beginPath();
    drawFn(cCtx);
    cCtx.stroke();

    rCtx.strokeStyle = 'rgb(225, 225, 225)';
    rCtx.lineWidth = 10;
    rCtx.beginPath();
    drawFn(rCtx);
    rCtx.stroke();
  };

  // Equator seam
  drawSeam((ctx) => {
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, size * 0.5);
  });

  // Two vertical seams (0 and 180 deg)
  drawSeam((ctx) => {
    ctx.moveTo(size * 0.25, 0);
    ctx.lineTo(size * 0.25, size);
    ctx.moveTo(size * 0.75, 0);
    ctx.lineTo(size * 0.75, size);
  });

  // Curved lateral side seams
  drawSeam((ctx) => {
    ctx.moveTo(0, size * 0.24);
    ctx.bezierCurveTo(size * 0.2, size * 0.42, size * 0.3, size * 0.58, size * 0.5, size * 0.76);
    ctx.bezierCurveTo(size * 0.7, size * 0.58, size * 0.8, size * 0.42, size, size * 0.24);
  });
  drawSeam((ctx) => {
    ctx.moveTo(0, size * 0.76);
    ctx.bezierCurveTo(size * 0.2, size * 0.58, size * 0.3, size * 0.42, size * 0.5, size * 0.24);
    ctx.bezierCurveTo(size * 0.7, size * 0.42, size * 0.8, size * 0.58, size, size * 0.76);
  });

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  return { map, normalMap, roughnessMap };
}

function createDpsTagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 224;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#121826';
    ctx.fillRect(0, 0, 224, 112);
    ctx.strokeStyle = '#C98A4B';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 208, 96);
    ctx.fillStyle = '#F4F1EA';
    ctx.font = '800 56px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DPS', 112, 58);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHardwoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#C98A4B';
    ctx.fillRect(0, 0, 256, 256);

    const shades = ['#BD7E41', '#D49556', '#C28244', '#CC8E4F'];
    for (let row = 0; row < 8; row += 1) {
      ctx.fillStyle = shades[row % shades.length];
      ctx.fillRect(0, row * 32, 256, 31);
      ctx.fillStyle = 'rgba(18, 24, 38, 0.25)';
      ctx.fillRect(0, row * 32 + 31, 256, 1);
      const joint = (row * 73) % 200 + 28;
      ctx.fillRect(joint, row * 32, 2, 31);
    }

    // Court black key stripe across corner
    ctx.fillStyle = '#121826';
    ctx.fillRect(0, 204, 256, 18);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function BasketballCharm({ visible = true, tapSignal = 0 }: CharmSceneProps) {
  const textures = useMemo(() => createBasketballTextures(), []);
  const dpsTex = useMemo(() => createDpsTagTexture(), []);
  const floorTex = useMemo(() => createHardwoodTexture(), []);

  const ballGroupRef = useRef<THREE.Group | null>(null);
  const spinMeshRef = useRef<THREE.Group | null>(null);
  const tagPendulumRef = useRef<THREE.Group | null>(null);

  const bounceRef = useRef<{
    active: boolean;
    t: number;
    thumped: boolean;
  }>({
    active: true,
    t: 0,
    thumped: false,
  });

  const prevVisibleRef = useRef(false);
  const prevTapRef = useRef(tapSignal);

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      bounceRef.current = { active: true, t: 0, thumped: false };
    }
    prevVisibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    if (tapSignal !== prevTapRef.current && visible) {
      prevTapRef.current = tapSignal;
      bounceRef.current = { active: true, t: 0, thumped: false };
    }
  }, [tapSignal, visible]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const b = bounceRef.current;

    if (ballGroupRef.current) {
      const floorContactY = -0.26;
      let y = floorContactY + 0.08;
      let sy = 1;
      let sxz = 1;

      if (b.active && visible) {
        b.t += dt;
        // Phase 1 (0 -> 0.34s): drop from 1.15 down to floorContactY
        if (b.t < 0.34) {
          const p = b.t / 0.34;
          y = THREE.MathUtils.lerp(1.15, floorContactY, p * p);
          sy = 1 + p * 0.05;
          sxz = 1 / Math.sqrt(sy);
        }
        // Phase 2 (0.34 -> 0.46s): floor impact squash & bounce thump
        else if (b.t < 0.46) {
          if (!b.thumped) {
            b.thumped = true;
            audioEngine.playBounceThump();
          }
          const p = (b.t - 0.34) / 0.12;
          const squeeze = Math.sin(p * Math.PI);
          y = floorContactY - squeeze * 0.08;
          sy = 1 - squeeze * 0.22;
          sxz = 1 / Math.sqrt(sy);
        }
        // Phase 3 (0.46 -> 1.05s): one crisp rebound arc & gentle settle
        else if (b.t < 1.05) {
          const p = (b.t - 0.46) / 0.59;
          const arc = Math.sin(p * Math.PI);
          y = floorContactY + arc * 0.56 + (1 - arc) * 0.06;
          sy = 1 + arc * 0.06;
          sxz = 1 / Math.sqrt(sy);
        } else {
          b.active = false;
          y = floorContactY + 0.08;
        }
      }

      ballGroupRef.current.position.y = y;
      ballGroupRef.current.scale.set(sxz, sy, sxz);
    }

    if (spinMeshRef.current && !b.active) {
      spinMeshRef.current.rotation.y += dt * 0.38;
    }

    if (tagPendulumRef.current) {
      tagPendulumRef.current.rotation.z =
        0.18 + Math.sin(state.clock.elapsedTime * 2.1) * 0.09;
    }
  });

  const ballChainBeads = useMemo<Array<[number, number, number]>>(
    () => [
      [0.08, 0.58, 0.06],
      [0.2, 0.56, 0.14],
      [0.32, 0.51, 0.21],
      [0.44, 0.43, 0.27],
      [0.54, 0.33, 0.31],
      [0.6, 0.22, 0.33],
      [0.62, 0.11, 0.34],
    ],
    []
  );

  return (
    <group position={[0, -0.05, 0]}>
      {/* Hardwood gym floor patch underneath */}
      <mesh position={[0, -0.82, 0]}>
        <boxGeometry args={[1.56, 0.08, 1.38]} />
        <meshPhysicalMaterial
          map={floorTex}
          roughness={0.26}
          clearcoat={0.72}
          clearcoatRoughness={0.18}
        />
      </mesh>
      <mesh position={[0, -0.84, 0]}>
        <boxGeometry args={[1.58, 0.04, 1.4]} />
        <meshStandardMaterial color="#121826" roughness={0.6} />
      </mesh>

      {/* Bouncing basketball + DPS ball-chain keychain */}
      <group ref={ballGroupRef} position={[0, -0.18, 0]}>
        <group ref={spinMeshRef}>
          <mesh>
            <sphereGeometry args={[0.52, 40, 32]} />
            <meshPhysicalMaterial
              map={textures.map}
              normalMap={textures.normalMap}
              normalScale={new THREE.Vector2(1.4, 1.4)}
              roughnessMap={textures.roughnessMap}
              roughness={0.72}
              clearcoat={0.14}
              clearcoatRoughness={0.62}
            />
          </mesh>

          {/* Top steel eyelet */}
          <mesh position={[0, 0.53, 0]}>
            <torusGeometry args={[0.052, 0.014, 10, 20]} />
            <meshPhysicalMaterial color="#E2E6EC" metalness={0.94} roughness={0.16} />
          </mesh>

          {/* Ball chain beads draping over upper side */}
          {ballChainBeads.map((pos, idx) => (
            <mesh key={idx} position={pos}>
              <sphereGeometry args={[0.022, 10, 8]} />
              <meshPhysicalMaterial color="#E2E6EC" metalness={0.95} roughness={0.14} />
            </mesh>
          ))}

          {/* Dangling DPS keychain tag cleanly outside basketball surface */}
          <group ref={tagPendulumRef} position={[0.62, 0.09, 0.34]}>
            <mesh position={[0, -0.13, 0]} rotation={[0, 0.35, 0]}>
              <boxGeometry args={[0.3, 0.16, 0.028]} />
              <meshPhysicalMaterial
                map={dpsTex}
                roughness={0.24}
                clearcoat={0.85}
              />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
