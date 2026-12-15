import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import type { CharmSceneProps } from '../types/story';

function createZigzagHalves() {
  // Zigzag seam from top cleft (0, 0.32) to bottom tip (0, -0.62)
  const seam: Array<[number, number]> = [
    [0, 0.32],
    [0.075, 0.14],
    [-0.075, -0.05],
    [0.07, -0.25],
    [-0.06, -0.44],
    [0, -0.62],
  ];

  const leftShape = new THREE.Shape();
  leftShape.moveTo(seam[0][0], seam[0][1]);
  leftShape.bezierCurveTo(-0.18, 0.62, -0.78, 0.56, -0.74, 0.06);
  leftShape.bezierCurveTo(-0.7, -0.3, -0.28, -0.48, seam[5][0], seam[5][1]);
  for (let i = seam.length - 2; i >= 0; i -= 1) {
    leftShape.lineTo(seam[i][0], seam[i][1]);
  }

  const rightShape = new THREE.Shape();
  rightShape.moveTo(seam[0][0], seam[0][1]);
  rightShape.bezierCurveTo(0.18, 0.62, 0.78, 0.56, 0.74, 0.06);
  rightShape.bezierCurveTo(0.7, -0.3, 0.28, -0.48, seam[5][0], seam[5][1]);
  for (let i = seam.length - 2; i >= 0; i -= 1) {
    rightShape.lineTo(seam[i][0], seam[i][1]);
  }

  const enamelOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.024,
    bevelThickness: 0.024,
  };

  const rimOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.11,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.046,
    bevelThickness: 0.032,
  };

  const leftEnamel = new THREE.ExtrudeGeometry(leftShape, enamelOpts);
  const rightEnamel = new THREE.ExtrudeGeometry(rightShape, enamelOpts);
  const leftRim = new THREE.ExtrudeGeometry(leftShape, rimOpts);
  const rightRim = new THREE.ExtrudeGeometry(rightShape, rimOpts);

  return { leftEnamel, rightEnamel, leftRim, rightRim };
}

function createEtchedLetterTexture(
  letter: string,
  inkColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 160, 160);
    ctx.fillStyle = 'rgba(17, 29, 43, 0.25)';
    ctx.font = '800 110px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 82, 85);

    ctx.fillStyle = inkColor;
    ctx.fillText(letter, 80, 82);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function BffPendantCharm({ visible = true, tapSignal = 0 }: CharmSceneProps) {
  const geos = useMemo(() => createZigzagHalves(), []);
  const vTex = useMemo(() => createEtchedLetterTexture('V', '#111D2B'), []);
  const hTex = useMemo(() => createEtchedLetterTexture('H', '#111D2B'), []);

  const leftHalfRef = useRef<THREE.Group | null>(null);
  const rightHalfRef = useRef<THREE.Group | null>(null);

  const animRef = useRef<{
    phase: 'float-apart' | 'snapping' | 'locked' | 'tapped-apart';
    timer: number;
    gap: number;
    clicked: boolean;
  }>({
    phase: 'float-apart',
    timer: 0,
    gap: 0.26,
    clicked: false,
  });

  const prevVisibleRef = useRef(false);
  const prevTapRef = useRef(tapSignal);

  // Trigger magnetic reveal float -> click when slide appears
  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      animRef.current = {
        phase: 'float-apart',
        timer: 0,
        gap: 0.26,
        clicked: false,
      };
    }
    prevVisibleRef.current = visible;
  }, [visible]);

  // Trigger separate -> snap back together when user taps pendant
  useEffect(() => {
    if (tapSignal !== prevTapRef.current && visible) {
      prevTapRef.current = tapSignal;
      animRef.current = {
        phase: 'tapped-apart',
        timer: 0,
        gap: 0.04,
        clicked: false,
      };
    }
  }, [tapSignal, visible]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const st = animRef.current;
    st.timer += dt;

    if (st.phase === 'float-apart') {
      st.gap = THREE.MathUtils.lerp(st.gap, 0.28, 0.08);
      if (st.timer >= 0.42) {
        st.phase = 'snapping';
        st.timer = 0;
      }
    } else if (st.phase === 'tapped-apart') {
      st.gap = THREE.MathUtils.lerp(st.gap, 0.34, 0.18);
      if (st.timer >= 0.34) {
        st.phase = 'snapping';
        st.timer = 0;
      }
    } else if (st.phase === 'snapping') {
      st.gap = THREE.MathUtils.lerp(st.gap, 0, 0.24);
      if (st.gap <= 0.012 && !st.clicked) {
        st.gap = 0;
        st.clicked = true;
        st.phase = 'locked';
        audioEngine.playMagneticClick();
        audioEngine.playChime(true);
      }
    } else {
      st.gap = THREE.MathUtils.lerp(st.gap, 0, 0.2);
    }

    const halfOffset = st.gap * 0.5;
    const tilt = st.gap * 0.42;

    if (leftHalfRef.current) {
      leftHalfRef.current.position.x = -halfOffset;
      leftHalfRef.current.rotation.z = tilt;
    }
    if (rightHalfRef.current) {
      rightHalfRef.current.position.x = halfOffset;
      rightHalfRef.current.rotation.z = -tilt;
    }
  });

  const chainLinks = useMemo(() => {
    const links: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [];
    const count = 9;
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1);
      const ang = t * Math.PI;
      const x = -Math.cos(ang) * 0.36;
      const y = 0.54 + Math.sin(ang) * 0.44;
      links.push({
        pos: [x, y, 0.06],
        rot: [0, i % 2 === 0 ? Math.PI / 2 : 0, ang - Math.PI / 2],
      });
    }
    return links;
  }, []);

  return (
    <group position={[0, -0.06, 0]}>
      {/* Short chain loop on top */}
      {chainLinks.map((l, idx) => (
        <mesh key={idx} position={l.pos} rotation={l.rot}>
          <torusGeometry args={[0.062, 0.016, 10, 20]} />
          <meshPhysicalMaterial
            color="#E8EDF2"
            metalness={0.95}
            roughness={0.14}
            clearcoat={0.5}
          />
        </mesh>
      ))}

      {/* Left sky blue half (V) */}
      <group ref={leftHalfRef}>
        <mesh geometry={geos.leftRim} position={[0, 0, -0.01]}>
          <meshPhysicalMaterial color="#DDE4EC" metalness={0.94} roughness={0.16} />
        </mesh>
        <mesh geometry={geos.leftEnamel} position={[0, 0, 0.008]}>
          <meshPhysicalMaterial
            color="#7CC4F2"
            roughness={0.1}
            metalness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.06}
          />
        </mesh>
        {/* Etched V badge (front surface sits at z = 0.172) */}
        <mesh position={[-0.36, 0.06, 0.174]}>
          <planeGeometry args={[0.25, 0.25]} />
          <meshStandardMaterial map={vTex} transparent alphaTest={0.05} roughness={0.28} />
        </mesh>
        {/* Top jump ring */}
        <mesh position={[-0.36, 0.5, 0.06]}>
          <torusGeometry args={[0.065, 0.016, 10, 22]} />
          <meshPhysicalMaterial color="#DDE4EC" metalness={0.95} roughness={0.14} />
        </mesh>
      </group>

      {/* Right sunny yellow half (H) */}
      <group ref={rightHalfRef}>
        <mesh geometry={geos.rightRim} position={[0, 0, -0.01]}>
          <meshPhysicalMaterial color="#DDE4EC" metalness={0.94} roughness={0.16} />
        </mesh>
        <mesh geometry={geos.rightEnamel} position={[0, 0, 0.008]}>
          <meshPhysicalMaterial
            color="#FFE08A"
            roughness={0.1}
            metalness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.06}
          />
        </mesh>
        {/* Etched H badge (front surface sits at z = 0.172) */}
        <mesh position={[0.36, 0.06, 0.174]}>
          <planeGeometry args={[0.25, 0.25]} />
          <meshStandardMaterial map={hTex} transparent alphaTest={0.05} roughness={0.28} />
        </mesh>
        {/* Top jump ring */}
        <mesh position={[0.36, 0.5, 0.06]}>
          <torusGeometry args={[0.065, 0.016, 10, 22]} />
          <meshPhysicalMaterial color="#DDE4EC" metalness={0.95} roughness={0.14} />
        </mesh>
      </group>
    </group>
  );
}
