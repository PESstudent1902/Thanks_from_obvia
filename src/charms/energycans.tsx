import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import type { CharmSceneProps } from '../types/story';

// Seamless aluminum shell with concave punt bottom, micro dents, tapered neck, and crimped bevel rim
function createCanShellGeometry(
  radius: number,
  height: number,
  dents: Array<{ angle: number; yFrac: number; depth: number; sigma: number }>
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];

  // 1. Recessed domed punt bottom
  pts.push(new THREE.Vector2(0.001, 0.065));
  pts.push(new THREE.Vector2(radius * 0.35, 0.055));
  pts.push(new THREE.Vector2(radius * 0.62, 0.025));
  pts.push(new THREE.Vector2(radius * 0.76, 0.0)); // Stand chime ring
  pts.push(new THREE.Vector2(radius * 0.84, 0.012));
  pts.push(new THREE.Vector2(radius, 0.085)); // Lower chamfered heel

  // 2. Subdivided cylindrical sidewall for smooth micro-dents
  const wallSteps = 22;
  const wallStart = 0.085;
  const wallEnd = height - 0.14;
  for (let i = 1; i <= wallSteps; i += 1) {
    const t = i / wallSteps;
    pts.push(new THREE.Vector2(radius, THREE.MathUtils.lerp(wallStart, wallEnd, t)));
  }

  // 3. Tapered neck shoulder
  pts.push(new THREE.Vector2(radius * 0.94, height - 0.085));
  pts.push(new THREE.Vector2(radius * 0.865, height - 0.038));

  // 4. Crimped double-seamed top rim with bevel & recessed lid deck
  pts.push(new THREE.Vector2(radius * 0.895, height - 0.014));
  pts.push(new THREE.Vector2(radius * 0.885, height + 0.012));
  pts.push(new THREE.Vector2(radius * 0.845, height + 0.012));
  pts.push(new THREE.Vector2(radius * 0.825, height - 0.005));
  pts.push(new THREE.Vector2(radius * 0.81, height - 0.032));
  pts.push(new THREE.Vector2(0.001, height - 0.032));

  const geo = new THREE.LatheGeometry(pts, 72);

  // Sculpt subtle realistic dents into sidewall vertices
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r < radius * 0.92 || vy < wallStart + 0.04 || vy > wallEnd - 0.04) continue;

    const ang = Math.atan2(vz, vx);
    let radialOffset = 0;
    for (const dent of dents) {
      let dAng = Math.abs(ang - dent.angle);
      if (dAng > Math.PI) dAng = Math.PI * 2 - dAng;
      const dy = (vy - dent.yFrac * height) / height;
      const arcDist = dAng * 0.85;
      const distSq = arcDist * arcDist + dy * dy;
      radialOffset -= dent.depth * Math.exp(-distSq / (dent.sigma * dent.sigma));
    }

    if (radialOffset < -0.0001) {
      const scale = (r + radialOffset) / r;
      pos.setX(i, vx * scale);
      pos.setZ(i, vz * scale);
    }
  }

  geo.computeVertexNormals();

  // Map UV.y proportionally to physical height so label artwork aligns 1:1 with cylindrical wall
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const vy = pos.getY(i);
    uv.setY(i, THREE.MathUtils.clamp(vy / height, 0, 1));
  }
  uv.needsUpdate = true;

  return geo;
}

function createPullTabGeometry(): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  outer.moveTo(-0.048, -0.095);
  outer.quadraticCurveTo(-0.058, 0.0, -0.044, 0.088);
  outer.quadraticCurveTo(0, 0.115, 0.044, 0.088);
  outer.quadraticCurveTo(0.058, 0.0, 0.048, -0.095);
  outer.quadraticCurveTo(0, -0.112, -0.048, -0.095);

  const fingerHole = new THREE.Path();
  fingerHole.absellipse(0, -0.044, 0.028, 0.034, 0, Math.PI * 2, true, 0);
  outer.holes.push(fingerHole);

  const leverHole = new THREE.Path();
  leverHole.absellipse(0, 0.048, 0.018, 0.02, 0, Math.PI * 2, true, 0);
  outer.holes.push(leverHole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.008,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.003,
    bevelThickness: 0.003,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createLidBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle concentric lid stamping ring
  ctx.strokeStyle = '#9E9E9E';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  // Scored teardrop opening channel
  ctx.strokeStyle = '#202020';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 134);
  ctx.bezierCurveTo(170, 138, 178, 198, 128, 206);
  ctx.bezierCurveTo(78, 198, 86, 138, 128, 134);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function createObviaFuelTextures() {
  const w = 512;
  const h = 512;
  const cCan = document.createElement('canvas');
  cCan.width = w;
  cCan.height = h;
  const ctx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = w;
  bCan.height = h;
  const bCtx = bCan.getContext('2d')!;

  const rCan = document.createElement('canvas');
  rCan.width = w;
  rCan.height = h;
  const rCtx = rCan.getContext('2d')!;

  // Base brushed aluminum silver
  ctx.fillStyle = '#DFE6EE';
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#3D3D3D'; // brushed aluminum roughness ~0.24
  rCtx.fillRect(0, 0, w, h);

  // Fine horizontal brushed metal streaks for realistic micro-grain
  let seed = 42424242;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 900; i += 1) {
    const y = rand() * h;
    const alpha = 0.04 + rand() * 0.06;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(110,120,132,${alpha})`;
    ctx.fillRect(0, y, w, 1);

    bCtx.fillStyle = rand() > 0.5 ? 'rgba(155,155,155,0.22)' : 'rgba(105,105,105,0.22)';
    bCtx.fillRect(0, y, w, 1);
  }

  // Original midnight & coral geometric chevron band (cleanly framed on sidewall)
  ctx.fillStyle = '#0D1B2A';
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(w, 158);
  ctx.lineTo(w, 374);
  ctx.lineTo(0, 344);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FF6B5A';
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(w, 158);
  ctx.lineTo(w, 169);
  ctx.lineTo(0, 139);
  ctx.closePath();
  ctx.fill();

  // Embossed front emblem centered at u = 0.5 (x = 256)
  ctx.save();
  ctx.translate(256, 260);
  bCtx.save();
  bCtx.translate(256, 260);
  rCtx.save();
  rCtx.translate(256, 260);

  // Original minimal wing/spark arc icon sitting cleanly inside dark band
  ctx.strokeStyle = '#FF6B5A';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, -46, 20, Math.PI * 0.15, Math.PI * 0.85, true);
  ctx.stroke();

  bCtx.strokeStyle = '#D4D4D4';
  bCtx.lineWidth = 8;
  bCtx.beginPath();
  bCtx.arc(0, -46, 20, Math.PI * 0.15, Math.PI * 0.85, true);
  bCtx.stroke();

  ctx.fillStyle = '#EEF2F6';
  ctx.font = '800 44px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OBVIA', 0, -6);

  ctx.fillStyle = '#FF6B5A';
  ctx.font = '800 38px "Bricolage Grotesque", sans-serif';
  ctx.fillText('FUEL', 0, 38);

  ctx.fillStyle = 'rgba(201, 209, 217, 0.72)';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('STEADY SERIES', 0, 74);

  // Emboss wordmark into bump + glossier roughness map
  bCtx.fillStyle = '#DCDCDC';
  bCtx.font = '800 44px "Bricolage Grotesque", sans-serif';
  bCtx.textAlign = 'center';
  bCtx.fillText('OBVIA', 0, -6);
  bCtx.font = '800 38px "Bricolage Grotesque", sans-serif';
  bCtx.fillText('FUEL', 0, 38);

  rCtx.fillStyle = '#242424';
  rCtx.font = '800 44px "Bricolage Grotesque", sans-serif';
  rCtx.textAlign = 'center';
  rCtx.fillText('OBVIA', 0, -6);
  rCtx.font = '800 38px "Bricolage Grotesque", sans-serif';
  rCtx.fillText('FUEL', 0, 38);

  ctx.restore();
  bCtx.restore();
  rCtx.restore();

  // Bare polished aluminum top neck & bottom heel
  ctx.fillStyle = '#D6DCE3';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillRect(0, h - 48, w, 48);

  const map = new THREE.CanvasTexture(cCan);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCan);
  const roughnessMap = new THREE.CanvasTexture(rCan);
  return { map, bumpMap, roughnessMap };
}

function createNightShiftTextures() {
  const w = 512;
  const h = 512;
  const cCan = document.createElement('canvas');
  cCan.width = w;
  cCan.height = h;
  const ctx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = w;
  bCan.height = h;
  const bCtx = bCan.getContext('2d')!;

  const rCan = document.createElement('canvas');
  rCan.width = w;
  rCan.height = h;
  const rCtx = rCan.getContext('2d')!;

  // Matte black anodized body
  ctx.fillStyle = '#15181D';
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#A6A6A6'; // satin matte finish ~0.65 roughness
  rCtx.fillRect(0, 0, w, h);

  // Subtle vertical satin striations
  for (let i = 0; i < 420; i += 2) {
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, i, w, 1);
  }

  // Original night-owl crescent & coral horizon accent centered at u = 0.5 (x = 256)
  ctx.save();
  ctx.translate(256, 250);
  bCtx.save();
  bCtx.translate(256, 250);
  rCtx.save();
  rCtx.translate(256, 250);

  // Crescent ring emblem
  ctx.fillStyle = '#C9D1D9';
  ctx.beginPath();
  ctx.arc(0, -82, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#15181D';
  ctx.beginPath();
  ctx.arc(13, -90, 28, 0, Math.PI * 2);
  ctx.fill();

  // Coral accent rule
  ctx.fillStyle = '#FF6B5A';
  ctx.fillRect(-78, -28, 156, 5);

  ctx.fillStyle = '#C9D1D9';
  ctx.font = '800 42px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NIGHT', 0, 20);
  ctx.fillStyle = '#FF6B5A';
  ctx.fillText('SHIFT', 0, 62);

  ctx.fillStyle = 'rgba(201, 209, 217, 0.72)';
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText('0200 AM RESERVE', 0, 96);

  // Emboss lettering & gloss contrast on matte surface
  bCtx.fillStyle = '#E0E0E0';
  bCtx.font = '800 42px "Bricolage Grotesque", sans-serif';
  bCtx.textAlign = 'center';
  bCtx.fillText('NIGHT', 0, 20);
  bCtx.fillText('SHIFT', 0, 62);

  rCtx.fillStyle = '#383838'; // glossy embossed typography on matte black
  rCtx.font = '800 42px "Bricolage Grotesque", sans-serif';
  rCtx.textAlign = 'center';
  rCtx.fillText('NIGHT', 0, 20);
  rCtx.fillText('SHIFT', 0, 62);

  ctx.restore();
  bCtx.restore();
  rCtx.restore();

  // Bare metallic rim top/bottom
  ctx.fillStyle = '#BCC4CE';
  ctx.fillRect(0, 0, w, 52);
  ctx.fillRect(0, h - 42, w, 42);

  const map = new THREE.CanvasTexture(cCan);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCan);
  const roughnessMap = new THREE.CanvasTexture(rCan);
  return { map, bumpMap, roughnessMap };
}

function CondensationDroplets({
  radius,
  height,
  seedInit,
}: {
  radius: number;
  height: number;
  seedInit: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 26;

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    let seed = seedInit;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      const ang = rand() * Math.PI * 2;
      const y = height * (0.14 + rand() * 0.68);
      const rScale = 0.0065 + rand() * 0.0085;
      dummy.position.set(
        Math.cos(ang) * (radius + rScale * 0.35),
        y,
        Math.sin(ang) * (radius + rScale * 0.35)
      );
      dummy.rotation.set(0, -ang, 0);
      dummy.scale.set(rScale * 0.65, rScale * 1.15, rScale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [radius, height, seedInit]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshPhysicalMaterial
        color="#F4FAFF"
        transparent
        opacity={0.44}
        roughness={0.02}
        metalness={0.05}
        clearcoat={1}
        ior={1.33}
      />
    </instancedMesh>
  );
}

function CanTopDetail({
  radius,
  height,
  pullTabGeo,
  lidBump,
  accentColor,
}: {
  radius: number;
  height: number;
  pullTabGeo: THREE.ExtrudeGeometry;
  lidBump: THREE.CanvasTexture;
  accentColor: string;
}) {
  const lidY = height - 0.031;
  return (
    <group>
      {/* Scored lid deck */}
      <mesh position={[0, lidY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius * 0.805, 48]} />
        <meshPhysicalMaterial
          color="#C8CFD8"
          bumpMap={lidBump}
          bumpScale={0.006}
          metalness={0.95}
          roughness={0.22}
          clearcoat={0.3}
        />
      </mesh>

      {/* Central aluminum rivet stud */}
      <mesh position={[0, lidY + 0.008, 0]}>
        <cylinderGeometry args={[0.013, 0.015, 0.012, 16]} />
        <meshPhysicalMaterial color="#DCE2EA" metalness={0.96} roughness={0.14} />
      </mesh>

      {/* Real extruded ring pull tab */}
      <mesh
        geometry={pullTabGeo}
        position={[0, lidY + 0.008, -0.015]}
        scale={radius / 0.23}
      >
        <meshPhysicalMaterial
          color={accentColor}
          metalness={0.86}
          roughness={0.2}
          clearcoat={0.5}
        />
      </mesh>
    </group>
  );
}

export default function EnergyCansCharm({ visible = true, tapSignal = 0 }: CharmSceneProps) {
  const silverGeo = useMemo(
    () =>
      createCanShellGeometry(0.215, 1.38, [
        { angle: 0.75, yFrac: 0.68, depth: 0.009, sigma: 0.085 },
        { angle: -1.4, yFrac: 0.3, depth: 0.006, sigma: 0.07 },
      ]),
    []
  );
  const blackGeo = useMemo(
    () =>
      createCanShellGeometry(0.265, 1.12, [
        { angle: -0.6, yFrac: 0.56, depth: 0.01, sigma: 0.095 },
      ]),
    []
  );
  const pullTabGeo = useMemo(() => createPullTabGeometry(), []);
  const lidBump = useMemo(() => createLidBumpTexture(), []);
  const silverTex = useMemo(() => createObviaFuelTextures(), []);
  const blackTex = useMemo(() => createNightShiftTextures(), []);

  const silverGroupRef = useRef<THREE.Group | null>(null);
  const blackGroupRef = useRef<THREE.Group | null>(null);

  const clinkAnim = useRef({ active: true, t: 0, clinked: false });
  const prevVisibleRef = useRef(false);
  const prevTapRef = useRef(tapSignal);

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      clinkAnim.current = { active: true, t: 0, clinked: false };
    }
    prevVisibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    if (tapSignal !== prevTapRef.current && visible) {
      prevTapRef.current = tapSignal;
      clinkAnim.current = { active: true, t: 0, clinked: false };
    }
  }, [tapSignal, visible]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const st = clinkAnim.current;
    let extraLean = 0;

    if (st.active && visible) {
      st.t += dt;
      if (st.t < 0.42) {
        const p = st.t / 0.42;
        // Lean toward each other until upper rims touch
        extraLean = Math.sin(p * Math.PI * 0.5) * 0.075;
      } else if (st.t < 0.85) {
        if (!st.clinked) {
          st.clinked = true;
          audioEngine.playCanClink();
          audioEngine.playChime(true);
        }
        const p = (st.t - 0.42) / 0.43;
        extraLean = (1 - p) * 0.075;
      } else {
        st.active = false;
      }
    }

    if (silverGroupRef.current) {
      silverGroupRef.current.rotation.z = -0.042 - extraLean;
    }
    if (blackGroupRef.current) {
      blackGroupRef.current.rotation.z = 0.052 + extraLean;
    }
  });

  return (
    <group position={[0, -0.64, 0]}>
      {/* Slimmer, taller brushed silver can: OBVIA FUEL */}
      <group
        ref={silverGroupRef}
        position={[-0.255, 0, 0.03]}
        rotation={[0.04, Math.PI + 0.42, -0.042]}
      >
        <mesh geometry={silverGeo}>
          <meshPhysicalMaterial
            map={silverTex.map}
            bumpMap={silverTex.bumpMap}
            bumpScale={0.005}
            roughnessMap={silverTex.roughnessMap}
            metalness={0.9}
            roughness={0.34}
            clearcoat={0.32}
            clearcoatRoughness={0.22}
          />
        </mesh>
        <CanTopDetail
          radius={0.215}
          height={1.38}
          pullTabGeo={pullTabGeo}
          lidBump={lidBump}
          accentColor="#FF6B5A"
        />
        <CondensationDroplets radius={0.215} height={1.38} seedInit={1104} />
      </group>

      {/* Shorter, wider matte black can: NIGHT SHIFT */}
      <group
        ref={blackGroupRef}
        position={[0.275, 0, -0.02]}
        rotation={[0.04, Math.PI + 0.24, 0.052]}
      >
        <mesh geometry={blackGeo}>
          <meshPhysicalMaterial
            map={blackTex.map}
            bumpMap={blackTex.bumpMap}
            bumpScale={0.005}
            roughnessMap={blackTex.roughnessMap}
            metalness={0.44}
            roughness={0.62}
            clearcoat={0.14}
            clearcoatRoughness={0.45}
          />
        </mesh>
        <CanTopDetail
          radius={0.265}
          height={1.12}
          pullTabGeo={pullTabGeo}
          lidBump={lidBump}
          accentColor="#C9D1D9"
        />
        <CondensationDroplets radius={0.265} height={1.12} seedInit={2209} />
      </group>
    </group>
  );
}
