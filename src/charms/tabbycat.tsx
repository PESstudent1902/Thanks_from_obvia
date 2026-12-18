import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharmSceneProps } from '../types/story';

function createRng(seedInit: number) {
  let seed = seedInit >>> 0;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/**
 * Extrude a base geometry along welded vertex normals so UV seam vertices
 * shift identically without cracking, with optional downward gravity droop.
 */
function createFurShellGeometry(
  baseGeo: THREE.BufferGeometry,
  offset: number,
  droopFactor = -0.3
): THREE.BufferGeometry {
  const geo = baseGeo.clone();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;

  const accum = new Map<string, THREE.Vector3>();
  for (let i = 0; i < pos.count; i += 1) {
    const key = `${Math.round(pos.getX(i) * 5000)},${Math.round(pos.getY(i) * 5000)},${Math.round(pos.getZ(i) * 5000)}`;
    let v = accum.get(key);
    if (!v) {
      v = new THREE.Vector3();
      accum.set(key, v);
    }
    v.x += norm.getX(i);
    v.y += norm.getY(i);
    v.z += norm.getZ(i);
  }
  for (const v of accum.values()) {
    if (v.lengthSq() > 1e-8) v.normalize();
  }

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 5000)},${Math.round(y * 5000)},${Math.round(z * 5000)}`;
    const n = accum.get(key);
    if (!n) continue;
    pos.setXYZ(
      i,
      x + n.x * offset,
      y + n.y * offset + droopFactor * offset,
      z + n.z * offset
    );
    norm.setXYZ(i, n.x, n.y, n.z);
  }
  pos.needsUpdate = true;
  norm.needsUpdate = true;
  return geo;
}

/**
 * Create a tapered TubeGeometry along a CatmullRomCurve3 with optional closed rounded tip cap.
 */
function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  rStart: number,
  rEnd: number,
  capEnd = false
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const vertices: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i += 1) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    // Smooth dome taper at the very end if capped
    let radius = THREE.MathUtils.lerp(rStart, rEnd, u);
    if (capEnd && u > 0.88) {
      const capT = (u - 0.88) / 0.12;
      radius *= Math.cos(capT * Math.PI * 0.46);
    }

    for (let j = 0; j <= radialSegments; j += 1) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      normals.push(normal.x, normal.y, normal.z);
      vertices.push(
        P.x + radius * normal.x,
        P.y + radius * normal.y,
        P.z + radius * normal.z
      );
      uvs.push(u, v);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capEnd) {
    const endPoint = curve.getPointAt(1);
    const tangent = curve.getTangentAt(1).normalize();
    const tipIndex = vertices.length / 3;
    vertices.push(
      endPoint.x + tangent.x * 0.014,
      endPoint.y + tangent.y * 0.014,
      endPoint.z + tangent.z * 0.014
    );
    normals.push(tangent.x, tangent.y, tangent.z);
    uvs.push(1, 0.5);

    const lastRingStart = tubularSegments * stride;
    for (let j = 0; j < radialSegments; j += 1) {
      indices.push(lastRingStart + j, tipIndex, lastRingStart + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared dense hair-follicle density alphaMap for multi-layer shell texturing.
 * Disables mipmaps so sparse outer hair tips remain crisp without blurring away.
 */
function createFurShellAlphaMap(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const rand = createRng(99417723);
  for (let i = 0; i < 11500; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const val = Math.floor(45 + Math.pow(rand(), 0.72) * 210);
    const r = 0.75 + rand() * 1.15;
    ctx.fillStyle = `rgb(${val},${val},${val})`;

    // Wrap across tile edges for seamless tiling
    for (const ox of [-size, 0, size]) {
      if (x + ox < -4 || x + ox > size + 4) continue;
      for (const oy of [-size, 0, size]) {
        if (y + oy < -4 || y + oy > size + 4) continue;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function paintFurStrokes(
  cCtx: CanvasRenderingContext2D,
  bCtx: CanvasRenderingContext2D,
  rCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  angleFn: (x: number, y: number) => number,
  strokeCount: number
) {
  const rand = createRng(seed);
  cCtx.lineCap = 'round';
  bCtx.lineCap = 'round';
  rCtx.lineCap = 'round';

  for (let i = 0; i < strokeCount; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 5 + rand() * 9;
    const ang = angleFn(x, y) + (rand() - 0.5) * 0.28;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;

    const shadeRoll = rand();
    cCtx.strokeStyle =
      shadeRoll < 0.34
        ? 'rgba(255, 224, 186, 0.22)'
        : shadeRoll < 0.68
        ? 'rgba(132, 66, 28, 0.16)'
        : 'rgba(235, 162, 98, 0.20)';
    cCtx.lineWidth = 0.8 + rand() * 1.1;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + dx, y + dy);
    cCtx.stroke();

    const bVal = Math.floor(92 + rand() * 88);
    bCtx.strokeStyle = `rgba(${bVal},${bVal},${bVal},0.48)`;
    bCtx.lineWidth = 0.9 + rand() * 0.9;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + dx, y + dy);
    bCtx.stroke();

    const rVal = Math.floor(205 + rand() * 42);
    rCtx.strokeStyle = `rgba(${rVal},${rVal},${rVal},0.35)`;
    rCtx.lineWidth = 1.1;
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + dx, y + dy);
    rCtx.stroke();
  }
}

/**
 * Body coat: warm apricot-ginger fur, cream chest bib/belly, subtle mackerel tabby saddle stripes.
 * LatheGeometry uses phiStart = Math.PI so u=0.5 (x=256) is dead-center front chest!
 */
function createBodyFurTextures() {
  const s = 512;
  const cCan = document.createElement('canvas');
  cCan.width = s;
  cCan.height = s;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = s;
  bCan.height = s;
  const bCtx = bCan.getContext('2d')!;

  const rCan = document.createElement('canvas');
  rCan.width = s;
  rCan.height = s;
  const rCtx = rCan.getContext('2d')!;

  // Base warm apricot-ginger tabby coat
  const bgGrad = cCtx.createLinearGradient(0, 0, 0, s);
  bgGrad.addColorStop(0, '#DF9355');
  bgGrad.addColorStop(0.5, '#D58445');
  bgGrad.addColorStop(1, '#C5753B');
  cCtx.fillStyle = bgGrad;
  cCtx.fillRect(0, 0, s, s);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, s, s);

  rCtx.fillStyle = '#DCDCDC';
  rCtx.fillRect(0, 0, s, s);

  // Subtle dorsal spine stripe along back edge (x near 0 and 512)
  cCtx.fillStyle = 'rgba(130, 64, 28, 0.56)';
  cCtx.fillRect(0, 0, 26, s);
  cCtx.fillRect(s - 26, 0, 26, s);

  // Soft curved tabby flank stripes wrapping from dorsal spine toward chest
  cCtx.strokeStyle = 'rgba(138, 69, 30, 0.44)';
  cCtx.lineCap = 'round';
  for (let row = 0; row < 5; row += 1) {
    const y0 = 96 + row * 72;
    cCtx.lineWidth = 18 - row * 1.1;
    // Left flank stripe
    cCtx.beginPath();
    cCtx.moveTo(10, y0 - 16);
    cCtx.quadraticCurveTo(95, y0 + 26, 176, y0 + 8);
    cCtx.stroke();
    // Right flank stripe
    cCtx.beginPath();
    cCtx.moveTo(s - 10, y0 - 16);
    cCtx.quadraticCurveTo(s - 95, y0 + 26, s - 176, y0 + 8);
    cCtx.stroke();
  }

  // Cozy cream chest bib & belly puff centered at u=0.5 (x=256)
  const chestGrad = cCtx.createRadialGradient(256, 235, 14, 256, 255, 96);
  chestGrad.addColorStop(0, 'rgba(250, 241, 226, 0.98)');
  chestGrad.addColorStop(0.58, 'rgba(248, 233, 210, 0.88)');
  chestGrad.addColorStop(1, 'rgba(223, 147, 85, 0)');
  cCtx.fillStyle = chestGrad;
  cCtx.beginPath();
  cCtx.ellipse(256, 252, 74, 178, 0, 0, Math.PI * 2);
  cCtx.fill();

  // Combed downward fur hairs blending markings naturally
  paintFurStrokes(
    cCtx,
    bCtx,
    rCtx,
    s,
    s,
    774401,
    (x, y) => Math.PI * 0.5 + Math.sin(x * 0.03 + y * 0.01) * 0.14,
    7500
  );

  const map = new THREE.CanvasTexture(cCan);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCan);
  const roughnessMap = new THREE.CanvasTexture(rCan);
  return { map, bumpMap, roughnessMap };
}

/**
 * Head coat: forehead "M" tabby markings, soft cheek eyeliner streaks, cream muzzle/chin.
 * SphereGeometry uses phiStart = -Math.PI/2 so u=0.5 (x=256) is dead-center face front!
 */
function createHeadFurTextures() {
  const s = 512;
  const cCan = document.createElement('canvas');
  cCan.width = s;
  cCan.height = s;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = s;
  bCan.height = s;
  const bCtx = bCan.getContext('2d')!;

  const rCan = document.createElement('canvas');
  rCan.width = s;
  rCan.height = s;
  const rCtx = rCan.getContext('2d')!;

  cCtx.fillStyle = '#DF9356';
  cCtx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#DCDCDC';
  rCtx.fillRect(0, 0, s, s);

  // Subtle darker ginger crown & back-of-head stripe lines
  cCtx.strokeStyle = 'rgba(134, 67, 29, 0.45)';
  cCtx.lineCap = 'round';
  cCtx.lineWidth = 11;
  // Classic tabby "M" forehead marking (x centered at 256, forehead around y=145..205)
  cCtx.beginPath();
  cCtx.moveTo(222, 198);
  cCtx.lineTo(234, 152);
  cCtx.lineTo(256, 184);
  cCtx.lineTo(278, 152);
  cCtx.lineTo(290, 198);
  cCtx.stroke();

  // Soft crown stripes sweeping up and back
  [-1, 1].forEach((side) => {
    cCtx.lineWidth = 9;
    cCtx.beginPath();
    cCtx.moveTo(256 + side * 24, 146);
    cCtx.quadraticCurveTo(256 + side * 34, 108, 256 + side * 52, 72);
    cCtx.stroke();

    // Soft tabby cheek streaks curving outward from outer eye corners
    cCtx.lineWidth = 7.5;
    cCtx.beginPath();
    cCtx.moveTo(256 + side * 54, 248);
    cCtx.quadraticCurveTo(256 + side * 94, 260, 256 + side * 124, 286);
    cCtx.stroke();

    cCtx.lineWidth = 6;
    cCtx.beginPath();
    cCtx.moveTo(256 + side * 52, 266);
    cCtx.quadraticCurveTo(256 + side * 88, 284, 256 + side * 116, 312);
    cCtx.stroke();
  });

  // Soft cream whisker pads & chin around lower muzzle (x=256, y=292..420)
  const muzzleGrad = cCtx.createRadialGradient(256, 318, 12, 256, 326, 78);
  muzzleGrad.addColorStop(0, 'rgba(250, 241, 226, 0.98)');
  muzzleGrad.addColorStop(0.65, 'rgba(247, 232, 208, 0.85)');
  muzzleGrad.addColorStop(1, 'rgba(223, 147, 86, 0)');
  cCtx.fillStyle = muzzleGrad;
  cCtx.beginPath();
  cCtx.ellipse(256, 336, 76, 94, 0, 0, Math.PI * 2);
  cCtx.fill();

  // Warm cream inner brow highlights above eyes
  [-1, 1].forEach((side) => {
    const browGrad = cCtx.createRadialGradient(
      256 + side * 34,
      215,
      3,
      256 + side * 34,
      215,
      24
    );
    browGrad.addColorStop(0, 'rgba(251, 236, 214, 0.72)');
    browGrad.addColorStop(1, 'rgba(223, 147, 86, 0)');
    cCtx.fillStyle = browGrad;
    cCtx.beginPath();
    cCtx.arc(256 + side * 34, 215, 24, 0, Math.PI * 2);
    cCtx.fill();
  });

  // Fur combing radiating outward from muzzle center (256, 280)
  paintFurStrokes(
    cCtx,
    bCtx,
    rCtx,
    s,
    s,
    774402,
    (x, y) => {
      const dx = x - 256;
      const dy = y - 275;
      if (Math.hypot(dx, dy) < 12) return -Math.PI * 0.5;
      return Math.atan2(dy, dx);
    },
    7800
  );

  const map = new THREE.CanvasTexture(cCan);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCan);
  const roughnessMap = new THREE.CanvasTexture(rCan);
  return { map, bumpMap, roughnessMap };
}

/**
 * Tail / leg coat with subtle tabby rings and soft cream tip.
 */
function createTailFurTextures() {
  const s = 256;
  const cCan = document.createElement('canvas');
  cCan.width = s;
  cCan.height = s;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = s;
  bCan.height = s;
  const bCtx = bCan.getContext('2d')!;

  const rCan = document.createElement('canvas');
  rCan.width = s;
  rCan.height = s;
  const rCtx = rCan.getContext('2d')!;

  cCtx.fillStyle = '#DC8E50';
  cCtx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#DCDCDC';
  rCtx.fillRect(0, 0, s, s);

  // Subtle cinnamon tabby tail rings along u (x axis), with cream tip only on distal end
  for (let i = 0; i < 6; i += 1) {
    const rx = 24 + i * 32;
    const ringGrad = cCtx.createLinearGradient(rx - 10, 0, rx + 10, 0);
    ringGrad.addColorStop(0, 'rgba(130, 64, 28, 0)');
    ringGrad.addColorStop(0.5, 'rgba(130, 64, 28, 0.54)');
    ringGrad.addColorStop(1, 'rgba(130, 64, 28, 0)');
    cCtx.fillStyle = ringGrad;
    cCtx.fillRect(rx - 10, 0, 20, s);
  }

  // Soft cream tail tip at u -> 1
  const tipGrad = cCtx.createLinearGradient(s - 48, 0, s, 0);
  tipGrad.addColorStop(0, 'rgba(250, 241, 226, 0)');
  tipGrad.addColorStop(0.62, 'rgba(250, 241, 226, 0.92)');
  tipGrad.addColorStop(1, '#FAF1E2');
  cCtx.fillStyle = tipGrad;
  cCtx.fillRect(s - 48, 0, 48, s);

  paintFurStrokes(cCtx, bCtx, rCtx, s, s, 774403, () => 0, 2800);

  const map = new THREE.CanvasTexture(cCan);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCan);
  const roughnessMap = new THREE.CanvasTexture(rCan);
  return { map, bumpMap, roughnessMap };
}

/**
 * Foreleg & hind thigh coat: warm apricot-ginger fur with soft horizontal tabby rings.
 */
function createLegFurTextures() {
  const s = 256;
  const cCan = document.createElement('canvas');
  cCan.width = s;
  cCan.height = s;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = s;
  bCan.height = s;
  const bCtx = bCan.getContext('2d')!;

  const rCan = document.createElement('canvas');
  rCan.width = s;
  rCan.height = s;
  const rCtx = rCan.getContext('2d')!;

  cCtx.fillStyle = '#DC8E50';
  cCtx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#DCDCDC';
  rCtx.fillRect(0, 0, s, s);

  // Subtle horizontal tabby leg bracelets
  for (let i = 0; i < 3; i += 1) {
    const ry = 54 + i * 56;
    const band = cCtx.createLinearGradient(0, ry - 11, 0, ry + 11);
    band.addColorStop(0, 'rgba(130, 64, 28, 0)');
    band.addColorStop(0.5, 'rgba(130, 64, 28, 0.45)');
    band.addColorStop(1, 'rgba(130, 64, 28, 0)');
    cCtx.fillStyle = band;
    cCtx.fillRect(0, ry - 11, s, 22);
  }

  // Soft cream ankle cuff transition only at the bottom wrist (canvas y -> s)
  const cuffGrad = cCtx.createLinearGradient(0, s - 32, 0, s);
  cuffGrad.addColorStop(0, 'rgba(250, 241, 226, 0)');
  cuffGrad.addColorStop(0.75, 'rgba(250, 241, 226, 0.72)');
  cuffGrad.addColorStop(1, 'rgba(250, 241, 226, 0.95)');
  cCtx.fillStyle = cuffGrad;
  cCtx.fillRect(0, s - 32, s, 32);

  paintFurStrokes(cCtx, bCtx, rCtx, s, s, 774404, () => Math.PI * 0.5, 2600);

  const map = new THREE.CanvasTexture(cCan);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCan);
  const roughnessMap = new THREE.CanvasTexture(rCan);
  return { map, bumpMap, roughnessMap };
}

/**
 * Cozy mossy-olive-amber feline iris with vertical pupil and subtle wet corneal glint.
 * Scaled 1:2 in UV space (rx = 0.5 * ry) to project circular onto SphereGeometry equirectangular UVs.
 */
function createCatEyeTexture(): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1B1A19';
  ctx.fillRect(0, 0, s, s);

  const cx = s * 0.5;
  const cy = s * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.5, 1.0);

  const irisR = 64;
  const irisGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, irisR);
  irisGrad.addColorStop(0, '#D49E42');
  irisGrad.addColorStop(0.45, '#9BA44E');
  irisGrad.addColorStop(0.84, '#5E723C');
  irisGrad.addColorStop(1, '#2B3620');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(0, 0, irisR, 0, Math.PI * 2);
  ctx.fill();

  const rand = createRng(774405);
  for (let i = 0; i < 84; i += 1) {
    const a = (i / 84) * Math.PI * 2 + rand() * 0.04;
    const r0 = 22 + rand() * 8;
    const r1 = 52 + rand() * 9;
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(240, 210, 128, 0.24)' : 'rgba(42, 54, 28, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }

  // Deep feline vertical almond pupil
  ctx.fillStyle = '#090A0D';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle wet tear-film catchlight dots (painted natural reflection, not emissive)
  ctx.fillStyle = 'rgba(255, 250, 240, 0.94)';
  ctx.beginPath();
  ctx.ellipse(-18, -22, 8.5, 6.5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 240, 0.56)';
  ctx.beginPath();
  ctx.arc(15, 19, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Woven slate upholstery texture for the small plush cushion.
 */
function createCushionTextures() {
  const s = 256;
  const cCan = document.createElement('canvas');
  cCan.width = s;
  cCan.height = s;
  const cCtx = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = s;
  bCan.height = s;
  const bCtx = bCan.getContext('2d')!;

  cCtx.fillStyle = '#2A3044';
  cCtx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, s, s);

  for (let i = 0; i < s; i += 4) {
    cCtx.fillStyle = i % 8 === 0 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(12, 14, 22, 0.09)';
    cCtx.fillRect(i, 0, 2, s);
    cCtx.fillRect(0, i, s, 2);

    bCtx.fillStyle = i % 8 === 0 ? 'rgba(165, 165, 165, 0.4)' : 'rgba(95, 95, 95, 0.4)';
    bCtx.fillRect(i, 0, 2, s);
    bCtx.fillRect(0, i, s, 2);
  }

  const map = new THREE.CanvasTexture(cCan);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);

  const bumpMap = new THREE.CanvasTexture(bCan);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  return { map, bumpMap };
}

function createSculptedBodyGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.20, 0.008),
    new THREE.Vector2(0.27, 0.065),
    new THREE.Vector2(0.262, 0.16),
    new THREE.Vector2(0.222, 0.27),
    new THREE.Vector2(0.178, 0.37),
    new THREE.Vector2(0.142, 0.445),
    new THREE.Vector2(0.105, 0.50),
    new THREE.Vector2(0.001, 0.52),
  ];
  const geo = new THREE.LatheGeometry(pts, 40, Math.PI, Math.PI * 2);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Rounded seated haunches toward back-lower (-Z)
    if (z < 0 && y < 0.28) {
      const haunchWeight = Math.sin(Math.min(1, y / 0.28) * Math.PI * 0.7) * Math.min(1, -z / 0.24);
      z -= 0.048 * haunchWeight;
      x *= 1 + 0.08 * haunchWeight;
    }

    // Upright chest puff (+Z)
    if (z > 0 && y > 0.12 && y < 0.44) {
      const chestWeight = Math.sin(((y - 0.12) / 0.32) * Math.PI);
      z += 0.032 * chestWeight * Math.min(1, z / 0.2);
    }

    // Gentle cushion contact flattening at bottom
    if (y < 0.024) {
      y *= 0.45;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.232, 42, 30, -Math.PI / 2);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Plump cheeks & softly domed cranium
    const cheekBand = Math.exp(-Math.pow((y + 0.035) / 0.11, 2));
    x *= 1.04 + 0.11 * cheekBand;
    y *= 0.92;

    // Gentle chin tuck
    if (y < -0.1) {
      const chinT = Math.min(1, (-y - 0.1) / 0.12);
      x *= 1 - 0.12 * chinT;
      z += 0.015 * chinT;
    }

    // Sculpted muzzle snout protruding forward (+Z)
    if (z > 0.08) {
      const muzzleMask =
        Math.exp(-Math.pow(x / 0.095, 2) - Math.pow((y + 0.048) / 0.082, 2)) *
        Math.min(1, (z - 0.08) / 0.12);
      z += 0.056 * muzzleMask;
      y -= 0.008 * muzzleMask;

      // Twin plump whisker pads flanking mouth
      const padL = Math.exp(-Math.pow((x + 0.042) / 0.042, 2) - Math.pow((y + 0.064) / 0.036, 2));
      const padR = Math.exp(-Math.pow((x - 0.042) / 0.042, 2) - Math.pow((y + 0.064) / 0.036, 2));
      z += 0.022 * (padL + padR);

      // Gentle eye socket recesses so furry brow/cheek frame glossy eyes cleanly
      const eyeL = Math.exp(-Math.pow((x + 0.092) / 0.052, 2) - Math.pow((y - 0.028) / 0.046, 2));
      const eyeR = Math.exp(-Math.pow((x - 0.092) / 0.052, 2) - Math.pow((y - 0.028) / 0.046, 2));
      z -= 0.026 * (eyeL + eyeR);
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedEarGeometry(): THREE.BufferGeometry {
  // Rounded triangular cat ear shell built from tapered cone flattened on Z
  const geo = new THREE.ConeGeometry(0.088, 0.185, 18, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i) * 0.56;

    // Shift origin to base & soften tip into rounded cat ear silhouette
    y += 0.082;
    if (y > 0.13) {
      const tipT = (y - 0.13) / 0.045;
      y -= 0.012 * tipT * tipT;
    }
    // Slight inward pinna cup on front face
    const frontCup = z > 0 ? -0.016 * Math.exp(-Math.pow(x / 0.045, 2)) : 0;
    x *= 1.05;
    pos.setXYZ(i, x, y, z + frontCup);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCushionGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.36, 0.006),
    new THREE.Vector2(0.425, 0.032),
    new THREE.Vector2(0.45, 0.075),
    new THREE.Vector2(0.42, 0.124),
    new THREE.Vector2(0.32, 0.146),
    new THREE.Vector2(0.16, 0.142),
    new THREE.Vector2(0.001, 0.130), // Gentle seated weight dip at center
  ];
  const geo = new THREE.LatheGeometry(pts, 44);
  geo.computeVertexNormals();
  return geo;
}

function createGamepadShellGeometry(): THREE.ExtrudeGeometry {
  // Smooth ergonomic twin-grip gamepad silhouette (completely unbranded)
  const s = new THREE.Shape();
  s.moveTo(-0.14, 0.13);
  s.quadraticCurveTo(0, 0.142, 0.14, 0.13);
  s.bezierCurveTo(0.225, 0.125, 0.258, 0.06, 0.262, -0.01);
  s.bezierCurveTo(0.268, -0.095, 0.245, -0.175, 0.195, -0.185);
  s.bezierCurveTo(0.145, -0.192, 0.125, -0.13, 0.105, -0.078);
  s.quadraticCurveTo(0.058, -0.054, 0, -0.054);
  s.quadraticCurveTo(-0.058, -0.054, -0.105, -0.078);
  s.bezierCurveTo(-0.125, -0.13, -0.145, -0.192, -0.195, -0.185);
  s.bezierCurveTo(-0.245, -0.175, -0.268, -0.095, -0.262, -0.01);
  s.bezierCurveTo(-0.258, 0.06, -0.225, 0.125, -0.14, 0.13);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 5,
    curveSegments: 24,
  });
  geo.translate(0, 0, -0.029);
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createThumbstickCapGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.014, 0.0),
    new THREE.Vector2(0.014, 0.018),
    new THREE.Vector2(0.036, 0.024),
    new THREE.Vector2(0.038, 0.031),
    new THREE.Vector2(0.030, 0.033),
    new THREE.Vector2(0.015, 0.029),
    new THREE.Vector2(0.001, 0.028),
  ];
  return new THREE.LatheGeometry(pts, 22);
}

const SHELL_OFFSETS = [0.004, 0.0085, 0.013, 0.018, 0.023, 0.0285];
const SHELL_ALPHA_TESTS = [0.16, 0.30, 0.44, 0.58, 0.72, 0.85];
const SHELL_TINTS = ['#E8DDD0', '#EFE6DB', '#F5EFE7', '#FAF5EE', '#FFFBF6', '#FFFFFF'];

interface FurShellLayerSetProps {
  baseGeo: THREE.BufferGeometry;
  shellGeos: THREE.BufferGeometry[];
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
}

function FurShellMeshSet({
  baseGeo,
  shellGeos,
  map,
  bumpMap,
  roughnessMap,
  alphaMap,
}: FurShellLayerSetProps) {
  return (
    <>
      <mesh geometry={baseGeo}>
        <meshPhysicalMaterial
          map={map}
          bumpMap={bumpMap}
          bumpScale={0.016}
          roughnessMap={roughnessMap}
          roughness={0.92}
          metalness={0}
          clearcoat={0}
          sheen={1.0}
          sheenRoughness={0.64}
          sheenColor="#FFE4C2"
        />
      </mesh>
      {shellGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshPhysicalMaterial
            map={map}
            alphaMap={alphaMap}
            alphaTest={SHELL_ALPHA_TESTS[idx]}
            color={SHELL_TINTS[idx]}
            roughness={0.90}
            metalness={0}
            clearcoat={0}
            sheen={0.95}
            sheenRoughness={0.62}
            sheenColor="#FFE5C6"
          />
        </mesh>
      ))}
    </>
  );
}

export default function TabbyCatCharm({
  visible = true,
  tapSignal = 0,
  dragImpulseRef,
}: CharmSceneProps) {
  // Textures
  const furAlphaBody = useMemo(() => createFurShellAlphaMap(6, 6), []);
  const furAlphaTail = useMemo(() => createFurShellAlphaMap(4, 2), []);
  const bodyTex = useMemo(() => createBodyFurTextures(), []);
  const headTex = useMemo(() => createHeadFurTextures(), []);
  const tailTex = useMemo(() => createTailFurTextures(), []);
  const legTex = useMemo(() => createLegFurTextures(), []);
  const eyeTex = useMemo(() => createCatEyeTexture(), []);
  const cushionTex = useMemo(() => createCushionTextures(), []);

  // Geometries + Shell Layers
  const bodyGeo = useMemo(() => createSculptedBodyGeometry(), []);
  const bodyShellGeos = useMemo(
    () => SHELL_OFFSETS.map((o) => createFurShellGeometry(bodyGeo, o, -0.34)),
    [bodyGeo]
  );

  const headGeo = useMemo(() => createSculptedHeadGeometry(), []);
  const headShellGeos = useMemo(
    () => SHELL_OFFSETS.map((o) => createFurShellGeometry(headGeo, o, -0.26)),
    [headGeo]
  );

  const thighGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.145, 24, 18);
    g.scale(0.76, 1.05, 1.15);
    g.computeVertexNormals();
    return g;
  }, []);
  const thighShellGeos = useMemo(
    () => SHELL_OFFSETS.slice(0, 4).map((o) => createFurShellGeometry(thighGeo, o, -0.3)),
    [thighGeo]
  );

  const forelegGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.044, 0.01),
      new THREE.Vector2(0.046, 0.07),
      new THREE.Vector2(0.054, 0.16),
      new THREE.Vector2(0.058, 0.23),
      new THREE.Vector2(0.048, 0.27),
      new THREE.Vector2(0.001, 0.285),
    ];
    const g = new THREE.LatheGeometry(pts, 20);
    g.computeVertexNormals();
    return g;
  }, []);
  const forelegShellGeos = useMemo(
    () => SHELL_OFFSETS.slice(0, 4).map((o) => createFurShellGeometry(forelegGeo, o, -0.25)),
    [forelegGeo]
  );

  const earGeo = useMemo(() => createSculptedEarGeometry(), []);
  const earShellGeos = useMemo(
    () => SHELL_OFFSETS.slice(0, 3).map((o) => createFurShellGeometry(earGeo, o, -0.2)),
    [earGeo]
  );

  // Curled tail split seamlessly at forward bend pivot [-0.21, 0.036, 0.325]
  const tailPivot = useMemo(() => new THREE.Vector3(-0.21, 0.036, 0.325), []);
  const tailBaseGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.06, -0.22),
      new THREE.Vector3(-0.19, 0.045, -0.26),
      new THREE.Vector3(-0.33, 0.038, -0.09),
      new THREE.Vector3(-0.31, 0.036, 0.17),
      new THREE.Vector3(-0.21, 0.036, 0.325),
      new THREE.Vector3(-0.195, 0.036, 0.334),
    ]);
    const g = createTaperedTubeGeometry(curve, 26, 14, 0.054, 0.045, false);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) {
      uv.setX(i, uv.getX(i) * 0.56);
    }
    uv.needsUpdate = true;
    return g;
  }, []);
  const tailBaseShellGeos = useMemo(
    () => SHELL_OFFSETS.slice(0, 5).map((o) => createFurShellGeometry(tailBaseGeo, o, -0.22)),
    [tailBaseGeo]
  );

  const tailTipGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.17, 0.004, 0.048),
      new THREE.Vector3(0.33, 0.015, 0.008),
      new THREE.Vector3(0.40, 0.042, -0.075),
    ]);
    const g = createTaperedTubeGeometry(curve, 18, 14, 0.045, 0.032, true);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) {
      uv.setX(i, 0.56 + uv.getX(i) * 0.44);
    }
    uv.needsUpdate = true;
    return g;
  }, []);
  const tailTipShellGeos = useMemo(
    () => SHELL_OFFSETS.slice(0, 5).map((o) => createFurShellGeometry(tailTipGeo, o, -0.2)),
    [tailTipGeo]
  );

  // Whiskers (thin curved geometry) + cute mouth
  const cheekWhiskerGeos = useMemo(() => {
    const specs = [
      { y0: 0.125, z0: 0.255, dy: 0.025, dz: -0.035, len: 0.175 },
      { y0: 0.114, z0: 0.258, dy: -0.008, dz: -0.042, len: 0.195 },
      { y0: 0.104, z0: 0.254, dy: -0.038, dz: -0.048, len: 0.165 },
    ];
    return specs.map((w) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.052, w.y0, w.z0),
        new THREE.Vector3(0.052 + w.len * 0.45, w.y0 + w.dy * 0.35, w.z0 + w.dz * 0.4),
        new THREE.Vector3(0.052 + w.len, w.y0 + w.dy, w.z0 + w.dz),
      ]);
      return new THREE.TubeGeometry(curve, 8, 0.0023, 5, false);
    });
  }, []);

  const browWhiskerGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.072, 0.238, 0.215),
      new THREE.Vector3(0.11, 0.285, 0.198),
      new THREE.Vector3(0.155, 0.31, 0.165),
    ]);
    return new THREE.TubeGeometry(curve, 7, 0.0019, 5, false);
  }, []);

  const mouthGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.026, 0.112, 0.285),
      new THREE.Vector3(-0.014, 0.104, 0.292),
      new THREE.Vector3(0.0, 0.114, 0.296),
      new THREE.Vector3(0.014, 0.104, 0.292),
      new THREE.Vector3(0.026, 0.112, 0.285),
    ]);
    return new THREE.TubeGeometry(curve, 12, 0.0038, 6, false);
  }, []);

  const cushionGeo = useMemo(() => createCushionGeometry(), []);
  const gamepadShellGeo = useMemo(() => createGamepadShellGeometry(), []);
  const stickCapGeo = useMemo(() => createThumbstickCapGeometry(), []);

  // Dispose geometries & textures cleanly on unmount
  useEffect(() => {
    return () => {
      furAlphaBody.dispose();
      furAlphaTail.dispose();
      bodyTex.map.dispose();
      bodyTex.bumpMap.dispose();
      bodyTex.roughnessMap.dispose();
      headTex.map.dispose();
      headTex.bumpMap.dispose();
      headTex.roughnessMap.dispose();
      tailTex.map.dispose();
      tailTex.bumpMap.dispose();
      tailTex.roughnessMap.dispose();
      legTex.map.dispose();
      legTex.bumpMap.dispose();
      legTex.roughnessMap.dispose();
      eyeTex.dispose();
      cushionTex.map.dispose();
      cushionTex.bumpMap.dispose();
      [
        bodyGeo,
        ...bodyShellGeos,
        headGeo,
        ...headShellGeos,
        thighGeo,
        ...thighShellGeos,
        forelegGeo,
        ...forelegShellGeos,
        earGeo,
        ...earShellGeos,
        tailBaseGeo,
        ...tailBaseShellGeos,
        tailTipGeo,
        ...tailTipShellGeos,
        ...cheekWhiskerGeos,
        browWhiskerGeo,
        mouthGeo,
        cushionGeo,
        gamepadShellGeo,
        stickCapGeo,
      ].forEach((g) => g.dispose());
    };
  }, [
    furAlphaBody,
    furAlphaTail,
    bodyTex,
    headTex,
    tailTex,
    legTex,
    eyeTex,
    cushionTex,
    bodyGeo,
    bodyShellGeos,
    headGeo,
    headShellGeos,
    thighGeo,
    thighShellGeos,
    forelegGeo,
    forelegShellGeos,
    earGeo,
    earShellGeos,
    tailBaseGeo,
    tailBaseShellGeos,
    tailTipGeo,
    tailTipShellGeos,
    cheekWhiskerGeos,
    browWhiskerGeo,
    mouthGeo,
    cushionGeo,
    gamepadShellGeo,
    stickCapGeo,
  ]);

  // Animation refs
  const catBreathRef = useRef<THREE.Group | null>(null);
  const headGroupRef = useRef<THREE.Group | null>(null);
  const leftEarRef = useRef<THREE.Group | null>(null);
  const rightEarRef = useRef<THREE.Group | null>(null);
  const leftUpperLidRef = useRef<THREE.Group | null>(null);
  const rightUpperLidRef = useRef<THREE.Group | null>(null);
  const leftLowerLidRef = useRef<THREE.Group | null>(null);
  const rightLowerLidRef = useRef<THREE.Group | null>(null);
  const tailTipRef = useRef<THREE.Group | null>(null);

  const headFollow = useRef({ targetX: 0, targetY: 0, curX: 0, curY: 0, tapTilt: 0 });
  const blinkState = useRef({ nextAt: 2.2, active: false, t: 0, duration: 1.15 });
  const earTwitchState = useRef({ nextAt: 3.1, side: 1, active: false, t: 0 });
  const tailFlickState = useRef({ nextAt: 2.7, active: false, t: 0 });
  const prevTapRef = useRef(tapSignal);

  useEffect(() => {
    if (tapSignal !== prevTapRef.current && visible) {
      prevTapRef.current = tapSignal;
      // Cute curious reaction on tap: slow affectionate blink, ear perk, and gentle head tilt
      blinkState.current.active = true;
      blinkState.current.t = 0;
      earTwitchState.current.active = true;
      earTwitchState.current.t = 0;
      earTwitchState.current.side = tapSignal % 2 === 0 ? 1 : -1;
      headFollow.current.tapTilt = tapSignal % 2 === 0 ? 0.16 : -0.14;
    }
  }, [tapSignal, visible]);

  useFrame((state, delta) => {
    if (!visible) return;
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;

    // 1. Subtle cozy chest breathing
    if (catBreathRef.current) {
      const breath = Math.sin(elapsed * 2.15);
      catBreathRef.current.scale.set(1 + breath * 0.012, 1 + breath * 0.008, 1 + breath * 0.014);
    }

    // 2. Head gently follows the user's drag
    const imp = dragImpulseRef?.current;
    if (imp) {
      headFollow.current.targetY = THREE.MathUtils.clamp(
        headFollow.current.targetY + imp.ry * 2.4,
        -0.46,
        0.46
      );
      headFollow.current.targetX = THREE.MathUtils.clamp(
        headFollow.current.targetX + imp.rx * 1.9,
        -0.26,
        0.30
      );
    }
    const relax = Math.exp(-dt * 1.45);
    headFollow.current.targetY *= relax;
    headFollow.current.targetX *= relax;
    headFollow.current.tapTilt *= Math.exp(-dt * 3.2);

    const smooth = 1 - Math.exp(-dt * 8.5);
    headFollow.current.curY = THREE.MathUtils.lerp(
      headFollow.current.curY,
      headFollow.current.targetY,
      smooth
    );
    headFollow.current.curX = THREE.MathUtils.lerp(
      headFollow.current.curX,
      headFollow.current.targetX,
      smooth
    );

    if (headGroupRef.current) {
      const idleLook = Math.sin(elapsed * 0.65) * 0.035;
      const idleBob = Math.sin(elapsed * 2.15 - 0.5) * 0.012;
      headGroupRef.current.rotation.y = 0.06 + headFollow.current.curY + idleLook;
      headGroupRef.current.rotation.x = 0.04 + headFollow.current.curX + idleBob;
      headGroupRef.current.rotation.z =
        -headFollow.current.curY * 0.24 + headFollow.current.tapTilt;
    }

    // 3. Slow affectionate blinking
    const bl = blinkState.current;
    if (!bl.active && elapsed >= bl.nextAt) {
      bl.active = true;
      bl.t = 0;
      bl.duration = 1.05 + ((Math.floor(elapsed * 13) % 4) * 0.09);
      bl.nextAt = elapsed + 4.4 + (Math.floor(elapsed * 7) % 3) * 0.9;
    }
    let blinkClose = 0;
    if (bl.active) {
      bl.t += dt;
      const p = bl.t / bl.duration;
      if (p >= 1) {
        bl.active = false;
      } else if (p < 0.36) {
        // Slow smooth eyelid close
        const t = p / 0.36;
        blinkClose = t * t * (3 - 2 * t);
      } else if (p < 0.58) {
        // Brief peaceful shut pause
        blinkClose = 1;
      } else {
        // Slow gentle open
        const t = (p - 0.58) / 0.42;
        blinkClose = 1 - t * t * (3 - 2 * t);
      }
    }
    const upperLidAngle = THREE.MathUtils.lerp(-1.12, 0.16, blinkClose);
    const lowerLidAngle = THREE.MathUtils.lerp(0.08, -0.18, blinkClose);
    if (leftUpperLidRef.current) leftUpperLidRef.current.rotation.x = upperLidAngle;
    if (rightUpperLidRef.current) rightUpperLidRef.current.rotation.x = upperLidAngle;
    if (leftLowerLidRef.current) leftLowerLidRef.current.rotation.x = lowerLidAngle;
    if (rightLowerLidRef.current) rightLowerLidRef.current.rotation.x = lowerLidAngle;

    // 4. Occasional ear twitch
    const et = earTwitchState.current;
    if (!et.active && elapsed >= et.nextAt) {
      et.active = true;
      et.t = 0;
      et.side = Math.floor(elapsed * 11) % 2 === 0 ? 1 : -1;
      et.nextAt = elapsed + 3.4 + (Math.floor(elapsed * 17) % 4) * 0.85;
    }
    let twitch = 0;
    if (et.active) {
      et.t += dt;
      if (et.t >= 0.32) {
        et.active = false;
      } else {
        // Sharp crisp flick with subtle double-flick echo
        const p = et.t / 0.32;
        twitch = Math.sin(p * Math.PI * 2.5) * Math.exp(-p * 3.4) * 0.22;
      }
    }
    if (leftEarRef.current) {
      const lTwitch = et.side < 0 ? twitch : 0;
      leftEarRef.current.rotation.z = 0.26 + lTwitch;
      leftEarRef.current.rotation.x = 0.06 - Math.abs(lTwitch) * 0.45;
    }
    if (rightEarRef.current) {
      const rTwitch = et.side > 0 ? twitch : 0;
      rightEarRef.current.rotation.z = -0.26 - rTwitch;
      rightEarRef.current.rotation.x = 0.06 - Math.abs(rTwitch) * 0.45;
    }

    // 5. Lazy tail flick
    const tf = tailFlickState.current;
    if (!tf.active && elapsed >= tf.nextAt) {
      tf.active = true;
      tf.t = 0;
      tf.nextAt = elapsed + 3.5 + (Math.floor(elapsed * 13) % 4) * 0.75;
    }
    let flickLift = 0;
    let flickCurl = 0;
    if (tf.active) {
      tf.t += dt;
      const dur = 1.25;
      if (tf.t >= dur) {
        tf.active = false;
      } else {
        const p = tf.t / dur;
        const env = Math.sin(p * Math.PI);
        flickLift = env * env * 0.16;
        flickCurl = Math.sin(p * Math.PI * 2) * 0.09;
      }
    }
    if (tailTipRef.current) {
      const idleSway = Math.sin(elapsed * 1.15) * 0.025;
      tailTipRef.current.rotation.x = -flickLift * 0.8 + idleSway;
      tailTipRef.current.rotation.z = flickLift + flickCurl * 0.5;
      tailTipRef.current.rotation.y = flickCurl + idleSway * 0.8;
    }
  });

  return (
    <group position={[-0.04, -0.02, 0]} scale={1.28}>
      {/* Small plush slate & apricot cushion under the cat */}
      <group position={[-0.22, -0.52, 0.02]} scale={[1.06, 1, 0.96]}>
        <mesh geometry={cushionGeo}>
          <meshPhysicalMaterial
            map={cushionTex.map}
            bumpMap={cushionTex.bumpMap}
            bumpScale={0.008}
            roughness={0.92}
            metalness={0}
            clearcoat={0}
            sheen={0.62}
            sheenRoughness={0.78}
            sheenColor="#C2CCE2"
          />
        </mesh>
        {/* Apricot stitched waist piping cord */}
        <mesh position={[0, 0.075, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.448, 0.012, 10, 48]} />
          <meshPhysicalMaterial
            color="#FFB26B"
            roughness={0.72}
            sheen={0.4}
            sheenColor="#FFE6CA"
          />
        </mesh>
        {/* Cozy cream center-front cushion tag stitch */}
        <mesh position={[0.14, 0.075, 0.422]} rotation={[0.12, 0.32, 0]}>
          <boxGeometry args={[0.048, 0.024, 0.014]} />
          <meshStandardMaterial color="#FAF1E2" roughness={0.85} />
        </mesh>
      </group>

      {/* Plain unbranded gamepad guarded right beside the cushion */}
      <group position={[0.45, -0.43, 0.14]} rotation={[0.50, -0.30, 0.04]}>
        {/* Matte cream sculpted ergonomic shell */}
        <mesh geometry={gamepadShellGeo}>
          <meshPhysicalMaterial
            color="#EFE5D3"
            roughness={0.44}
            metalness={0.02}
            clearcoat={0.14}
            clearcoatRoughness={0.42}
          />
        </mesh>

        {/* Textured dark slate lower palm grip sleeves */}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.195, -0.004, 0.115]}
            rotation={[0.06, side * -0.26, 0]}
            scale={[0.85, 0.72, 1.35]}
          >
            <sphereGeometry args={[0.054, 16, 12]} />
            <meshStandardMaterial color="#232839" roughness={0.82} />
          </mesh>
        ))}

        {/* Shoulder bumpers & triggers along back top edge */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.148, 0.012, -0.128]}>
            <mesh rotation={[0, side * -0.1, 0]}>
              <boxGeometry args={[0.105, 0.024, 0.036]} />
              <meshStandardMaterial color="#252A3C" roughness={0.55} />
            </mesh>
            <mesh position={[0, -0.022, -0.012]} rotation={[0.38, side * -0.1, 0]}>
              <boxGeometry args={[0.088, 0.028, 0.032]} />
              <meshStandardMaterial color="#1E2230" roughness={0.62} />
            </mesh>
          </group>
        ))}

        {/* Left molded D-pad (blank, unbranded) */}
        <group position={[-0.138, 0.044, -0.016]}>
          <mesh>
            <boxGeometry args={[0.078, 0.018, 0.026]} />
            <meshStandardMaterial color="#232839" roughness={0.52} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.026, 0.018, 0.078]} />
            <meshStandardMaterial color="#232839" roughness={0.52} />
          </mesh>
        </group>

        {/* Dual concave thumbsticks with subtle apricot collar rings */}
        {[-0.068, 0.068].map((sx, idx) => (
          <group key={idx} position={[sx, 0.036, 0.044]}>
            <mesh position={[0, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.036, 0.005, 8, 22]} />
              <meshStandardMaterial color="#FFB26B" roughness={0.58} />
            </mesh>
            <mesh geometry={stickCapGeo}>
              <meshStandardMaterial color="#252A3C" roughness={0.76} />
            </mesh>
          </group>
        ))}

        {/* Four blank matte face buttons (zero symbols or brand marks) */}
        {[
          { x: 0, z: -0.034, color: '#232839' },
          { x: 0.034, z: 0, color: '#FFB26B' },
          { x: 0, z: 0.034, color: '#232839' },
          { x: -0.034, z: 0, color: '#232839' },
        ].map((btn, idx) => (
          <mesh key={idx} position={[0.138 + btn.x, 0.044, -0.016 + btn.z]}>
            <cylinderGeometry args={[0.014, 0.0155, 0.016, 16]} />
            <meshStandardMaterial color={btn.color} roughness={0.48} />
          </mesh>
        ))}

        {/* Plain unlit center home nub (zero glow) */}
        <mesh position={[0, 0.041, -0.012]}>
          <cylinderGeometry args={[0.015, 0.016, 0.012, 16]} />
          <meshStandardMaterial color="#2B3145" roughness={0.58} />
        </mesh>
      </group>

      {/* Guarding Tabby Cat seated upright on the cushion */}
      <group position={[-0.22, -0.39, 0.02]} rotation={[0, 0.20, 0]}>
        {/* Breathing torso & haunches */}
        <group ref={catBreathRef}>
          <FurShellMeshSet
            baseGeo={bodyGeo}
            shellGeos={bodyShellGeos}
            map={bodyTex.map}
            bumpMap={bodyTex.bumpMap}
            roughnessMap={bodyTex.roughnessMap}
            alphaMap={furAlphaBody}
          />

          {/* Tucked left & right hind thigh haunches */}
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * 0.185, 0.125, -0.022]}
              rotation={[0.16, side * 0.24, side * -0.14]}
            >
              <FurShellMeshSet
                baseGeo={thighGeo}
                shellGeos={thighShellGeos}
                map={legTex.map}
                bumpMap={legTex.bumpMap}
                roughnessMap={legTex.roughnessMap}
                alphaMap={furAlphaTail}
              />
              {/* Tucked hind paw tip */}
              <mesh position={[side * 0.015, -0.105, 0.145]} scale={[0.9, 0.55, 1.3]}>
                <sphereGeometry args={[0.052, 16, 12]} />
                <meshPhysicalMaterial
                  color="#FAF1E2"
                  roughness={0.9}
                  sheen={0.95}
                  sheenColor="#FFE8CC"
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Upright front legs & cream paws */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <group position={[side * 0.082, 0.036, 0.246]} rotation={[-0.14, 0, side * -0.04]}>
              <FurShellMeshSet
                baseGeo={forelegGeo}
                shellGeos={forelegShellGeos}
                map={legTex.map}
                bumpMap={legTex.bumpMap}
                roughnessMap={legTex.roughnessMap}
                alphaMap={furAlphaTail}
              />
            </group>
            {/* Cozy cream front paw mitten */}
            <group position={[side * 0.084, 0.042, 0.262]}>
              <mesh scale={[0.92, 0.62, 1.24]}>
                <sphereGeometry args={[0.06, 20, 14]} />
                <meshPhysicalMaterial
                  color="#FAF1E2"
                  roughness={0.9}
                  sheen={1.0}
                  sheenRoughness={0.62}
                  sheenColor="#FFF4E4"
                />
              </mesh>
              {/* Subtle toe puffs */}
              {[-0.022, 0, 0.022].map((tx, ti) => (
                <mesh
                  key={ti}
                  position={[tx, -0.01, 0.056]}
                  scale={[0.75, 0.65, 0.9]}
                >
                  <sphereGeometry args={[0.022, 10, 8]} />
                  <meshPhysicalMaterial
                    color="#FAF1E2"
                    roughness={0.9}
                    sheen={0.9}
                    sheenColor="#FFF4E4"
                  />
                </mesh>
              ))}
            </group>
          </group>
        ))}

        {/* Curled tail wrapping from back around left haunch and in front of paws */}
        <FurShellMeshSet
          baseGeo={tailBaseGeo}
          shellGeos={tailBaseShellGeos}
          map={tailTex.map}
          bumpMap={tailTex.bumpMap}
          roughnessMap={tailTex.roughnessMap}
          alphaMap={furAlphaTail}
        />

        {/* Animated lazy tail tip */}
        <group ref={tailTipRef} position={[tailPivot.x, tailPivot.y, tailPivot.z]}>
          <FurShellMeshSet
            baseGeo={tailTipGeo}
            shellGeos={tailTipShellGeos}
            map={tailTex.map}
            bumpMap={tailTex.bumpMap}
            roughnessMap={tailTex.roughnessMap}
            alphaMap={furAlphaTail}
          />
        </group>

        {/* Cat head (gently follows drag) */}
        <group ref={headGroupRef} position={[0, 0.49, 0.045]}>
          <group position={[0, 0.155, 0.015]}>
            <FurShellMeshSet
              baseGeo={headGeo}
              shellGeos={headShellGeos}
              map={headTex.map}
              bumpMap={headTex.bumpMap}
              roughnessMap={headTex.roughnessMap}
              alphaMap={furAlphaBody}
            />
          </group>

          {/* Left & Right Ears with occasional ear twitch */}
          <group ref={leftEarRef} position={[-0.14, 0.31, -0.005]} rotation={[0.06, -0.22, 0.26]}>
            <FurShellMeshSet
              baseGeo={earGeo}
              shellGeos={earShellGeos}
              map={headTex.map}
              bumpMap={headTex.bumpMap}
              roughnessMap={headTex.roughnessMap}
              alphaMap={furAlphaTail}
            />
            {/* Velvety dusty-peach inner ear */}
            <mesh position={[0, 0.068, 0.036]} scale={[0.62, 0.72, 0.28]}>
              <coneGeometry args={[0.072, 0.145, 14]} />
              <meshPhysicalMaterial
                color="#DF9A87"
                roughness={0.86}
                sheen={0.75}
                sheenColor="#F6CFC3"
              />
            </mesh>
            {/* Tiny cream ear furnishing tuft */}
            <mesh position={[0.024, 0.022, 0.048]} rotation={[0.25, 0, -0.45]}>
              <coneGeometry args={[0.018, 0.055, 8]} />
              <meshPhysicalMaterial color="#FAF1E2" roughness={0.9} sheen={0.9} />
            </mesh>
          </group>

          <group ref={rightEarRef} position={[0.14, 0.31, -0.005]} rotation={[0.06, 0.22, -0.26]}>
            <FurShellMeshSet
              baseGeo={earGeo}
              shellGeos={earShellGeos}
              map={headTex.map}
              bumpMap={headTex.bumpMap}
              roughnessMap={headTex.roughnessMap}
              alphaMap={furAlphaTail}
            />
            <mesh position={[0, 0.068, 0.036]} scale={[0.62, 0.72, 0.28]}>
              <coneGeometry args={[0.072, 0.145, 14]} />
              <meshPhysicalMaterial
                color="#DF9A87"
                roughness={0.86}
                sheen={0.75}
                sheenColor="#F6CFC3"
              />
            </mesh>
            <mesh position={[-0.024, 0.022, 0.048]} rotation={[0.25, 0, 0.45]}>
              <coneGeometry args={[0.018, 0.055, 8]} />
              <meshPhysicalMaterial color="#FAF1E2" roughness={0.9} sheen={0.9} />
            </mesh>
          </group>

          {/* Left & Right Eyes (wet specular shine + slow-blinking fur eyelids) */}
          {[-1, 1].map((side) => {
            const upperRef = side < 0 ? leftUpperLidRef : rightUpperLidRef;
            const lowerRef = side < 0 ? leftLowerLidRef : rightLowerLidRef;
            return (
              <group
                key={side}
                position={[side * 0.09, 0.186, 0.198]}
                rotation={[-0.04, side * 0.22, 0]}
              >
                {/* Iris & pupil */}
                <mesh rotation={[0, -Math.PI / 2, 0]}>
                  <sphereGeometry args={[0.046, 24, 20]} />
                  <meshPhysicalMaterial
                    map={eyeTex}
                    roughness={0.04}
                    metalness={0}
                    clearcoat={1.0}
                    clearcoatRoughness={0.02}
                    ior={1.45}
                    reflectivity={1.0}
                  />
                </mesh>

                {/* Thin transparent wet cornea tear-film layer */}
                <mesh>
                  <sphereGeometry args={[0.0485, 22, 18]} />
                  <meshPhysicalMaterial
                    color="#FFFFFF"
                    transparent
                    opacity={0.14}
                    roughness={0.01}
                    metalness={0}
                    clearcoat={1.0}
                    clearcoatRoughness={0.01}
                    ior={1.38}
                    depthWrite={false}
                  />
                </mesh>

                {/* Upper fur eyelid for slow blinking */}
                <group ref={upperRef} rotation={[-1.12, 0, 0]}>
                  <mesh>
                    <sphereGeometry args={[0.0525, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                    <meshPhysicalMaterial
                      color="#DA8D51"
                      roughness={0.88}
                      sheen={0.95}
                      sheenRoughness={0.62}
                      sheenColor="#FFE4C2"
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  {/* Dark lash line along lid edge */}
                  <mesh position={[0, -0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.052, 0.0038, 6, 20, Math.PI]} />
                    <meshStandardMaterial color="#59301B" roughness={0.65} />
                  </mesh>
                </group>

                {/* Lower eyelid rim */}
                <group ref={lowerRef} rotation={[0.06, 0, 0]}>
                  <mesh>
                    <sphereGeometry
                      args={[0.0515, 20, 10, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28]}
                    />
                    <meshPhysicalMaterial
                      color="#E29B62"
                      roughness={0.88}
                      sheen={0.9}
                      sheenColor="#FFE4C2"
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              </group>
            );
          })}

          {/* Dusty rose-terracotta sculpted leather nose */}
          <mesh position={[0, 0.136, 0.292]} rotation={[0.32, 0, Math.PI]} scale={[1.28, 0.9, 0.78]}>
            <coneGeometry args={[0.025, 0.028, 12]} />
            <meshPhysicalMaterial
              color="#CA6E63"
              roughness={0.28}
              clearcoat={0.55}
              clearcoatRoughness={0.22}
            />
          </mesh>

          {/* Subtle cute feline "ω" mouth */}
          <mesh geometry={mouthGeo}>
            <meshStandardMaterial color="#6B3A24" roughness={0.7} />
          </mesh>

          {/* Thin geometry whiskers (3 cheek whiskers + 1 brow whisker per side) */}
          {cheekWhiskerGeos.map((wGeo, idx) => (
            <group key={idx}>
              <mesh geometry={wGeo}>
                <meshPhysicalMaterial
                  color="#FAF2E4"
                  roughness={0.35}
                  clearcoat={0.3}
                />
              </mesh>
              <mesh geometry={wGeo} scale={[-1, 1, 1]}>
                <meshPhysicalMaterial
                  color="#FAF2E4"
                  roughness={0.35}
                  clearcoat={0.3}
                />
              </mesh>
            </group>
          ))}
          <mesh geometry={browWhiskerGeo}>
            <meshPhysicalMaterial color="#FAF2E4" roughness={0.35} clearcoat={0.3} />
          </mesh>
          <mesh geometry={browWhiskerGeo} scale={[-1, 1, 1]}>
            <meshPhysicalMaterial color="#FAF2E4" roughness={0.35} clearcoat={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
