import { useEffect, useRef } from 'react';
import { getLiveSheet, getTopNav, useNewspaper, type NewspaperEdition } from './NewspaperContext';

const INTRO_DURATION_MS = 3800;
const PLATE_COLORS = ['#E8E3D5', '#66C3E5', '#E88CAB', '#EAE06A', '#E4DCF7', '#8EC5A2', '#E9D9B4'];

// Unit coordinate space: paper width = 1.0 (x in [-0.5, +0.5]).
const WEB_R = 0.085; // slim precision bend radius
const WEB_TOP_BACK_Z = -1.62;
const WEB_TOP_FRONT_Z = 0.0;
const WEB_RISER_LEN = 1.05;
const WEB_FRONT_DROP = 2.75;
const ARC_BEND = (Math.PI / 2) * WEB_R;
const ARC_HORIZ = WEB_TOP_FRONT_Z - WEB_TOP_BACK_Z;
const TOTAL_WEB_ARC = WEB_RISER_LEN + ARC_HORIZ + ARC_BEND + WEB_FRONT_DROP;

/**
 * Exact power-of-two (1024 × 2048) procedural replica of "The UCSC Blog · RACUCSC".
 * Power-of-two enables WebGL1 gl.REPEAT + trilinear mipmapping (LINEAR_MIPMAP_LINEAR)
 * with zero seams, zero clipped text, and zero CORS tainting.
 */
function buildBroadsheetCanvas(edition: NewspaperEdition): HTMLCanvasElement {
  const w = 1024;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const isNight = edition === 'night';
  const paper = isNight ? '#1E1F21' : '#F3EFE4';
  const ink = isNight ? '#E8E3D5' : '#17181A';
  const muted = isNight ? 'rgba(232,227,213,0.54)' : 'rgba(23,24,26,0.54)';
  const rule = isNight ? 'rgba(232,227,213,0.28)' : 'rgba(23,24,26,0.25)';
  const slabBg = isNight ? '#E6E2D6' : '#17181A';
  const slabInk = isNight ? '#18191B' : '#F3EFE4';

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  const px = 52;
  const innerW = w - px * 2;

  // CMYK registration top strip
  const stripY = 36;
  const cellW = 74;
  PLATE_COLORS.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.fillRect(px + idx * (cellW + 4), stripY, cellW, 24);
  });
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(w - px - 16, stripY + 12, 8, 0, Math.PI * 2);
  ctx.moveTo(w - px - 28, stripY + 12);
  ctx.lineTo(w - px - 4, stripY + 12);
  ctx.moveTo(w - px - 16, stripY);
  ctx.lineTo(w - px - 16, stripY + 24);
  ctx.stroke();

  // Masthead row
  ctx.fillStyle = ink;
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillText('COLOMBO DESK', px, 118);
  ctx.font = '600 54px "Instrument Serif", Georgia, serif';
  ctx.fillText('28°', px, 172);
  ctx.fillStyle = muted;
  ctx.font = '400 13px "IBM Plex Mono", monospace';
  ctx.fillText('Reid Ave · UCSC', px, 198);

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = '400 112px "Instrument Serif", Georgia, serif';
  ctx.fillText('The UCSC Blog', w / 2, 176);
  ctx.fillStyle = muted;
  ctx.font = '500 12px "IBM Plex Mono", monospace';
  ctx.fillText('OFFICIAL DIGITAL BROADSHEET OF RACUCSC', w / 2, 206);

  ctx.textAlign = 'right';
  ctx.fillStyle = ink;
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillText('EDITION', w - px, 118);
  ctx.font = '400 54px "Instrument Serif", Georgia, serif';
  ctx.fillText('No.1', w - px, 172);
  ctx.fillStyle = muted;
  ctx.font = '400 13px "IBM Plex Mono", monospace';
  ctx.fillText('Free. Unfold to read.', w - px, 198);
  ctx.textAlign = 'left';

  // Double-ruled dateline
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(px, 232);
  ctx.lineTo(w - px, 232);
  ctx.moveTo(px, 270);
  ctx.lineTo(w - px, 270);
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText('RACUCSC · Rotaract Club of UCSC', px, 256);
  ctx.textAlign = 'center';
  ctx.fillText('Every story lived. Every voice printed.', w / 2, 256);
  ctx.textAlign = 'right';
  ctx.fillText('First Edition', w - px, 256);
  ctx.textAlign = 'left';

  // Monumental front-page banner headline
  ctx.fillStyle = ink;
  ctx.font = '400 156px "Instrument Serif", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('RACUCSC Voices', w / 2, 434);

  ctx.fillStyle = slabBg;
  ctx.fillRect(px, 472, innerW, 176);
  ctx.fillStyle = slabInk;
  ctx.font = '400 144px "Instrument Serif", Georgia, serif';
  ctx.fillText('fresh off the press', w / 2, 608);
  ctx.textAlign = 'left';

  ctx.fillStyle = muted;
  ctx.font = 'italic 22px "Newsreader", Georgia, serif';
  ctx.fillText('Popular headlines rise above the fold; latest dispatches unfold below.', px, 692);

  // Halftone lead box + right Popular columns
  const boxTop = 732;
  const leadW = Math.floor(innerW * 0.58);
  ctx.fillStyle = isNight ? '#131416' : '#DDD6C5';
  ctx.fillRect(px, boxTop, leadW, 380);

  const sunX = px + leadW * 0.68;
  const sunY = boxTop + 190;
  ctx.fillStyle = '#EAE06A';
  for (let y = boxTop + 20; y < boxTop + 362; y += 8) {
    for (let x = px + leadW * 0.34; x < px + leadW - 14; x += 8) {
      const dist = Math.hypot(x - sunX, y - sunY);
      if (dist < 138) {
        const r = Math.max(0.9, (1 - dist / 160) * 3.5);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.fillStyle = isNight ? 'rgba(232,227,213,0.22)' : 'rgba(23,24,26,0.18)';
  for (let y = boxTop + 8; y < boxTop + 372; y += 9) {
    for (let x = px + 8; x < px + leadW - 8; x += 9) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  ctx.fillStyle = isNight ? '#1E1F21' : '#FFFFFF';
  ctx.fillRect(px + 56, boxTop + 56, 224, 236);
  ctx.fillStyle = ink;
  ctx.font = '400 38px "Instrument Serif", Georgia, serif';
  ctx.fillText('RACUCSC', px + 80, boxTop + 108);
  ctx.fillStyle = muted;
  for (let i = 0; i < 7; i++) {
    ctx.fillRect(px + 80, boxTop + 132 + i * 20, i % 2 === 0 ? 168 : 132, 7);
  }

  // Right column boxes
  const rightX = px + leadW + 24;
  const rightW = innerW - leadW - 24;
  ctx.fillStyle = slabBg;
  ctx.fillRect(rightX, boxTop, rightW, 68);
  ctx.fillStyle = slabInk;
  ctx.font = '400 36px "Instrument Serif", Georgia, serif';
  ctx.fillText('Top Read 02', rightX + 18, boxTop + 46);
  ctx.fillStyle = '#66C3E5';
  ctx.fillRect(rightX + rightW - 66, boxTop + 26, 48, 14);

  ctx.fillStyle = ink;
  ctx.font = '400 38px "Instrument Serif", Georgia, serif';
  ctx.fillText('Youth reshaping', rightX, boxTop + 124);
  ctx.fillText('community service', rightX, boxTop + 164);
  ctx.fillStyle = muted;
  ctx.fillRect(rightX, boxTop + 186, rightW - 12, 9);
  ctx.fillRect(rightX, boxTop + 206, rightW - 58, 9);

  ctx.fillStyle = '#E88CAB';
  ctx.fillRect(rightX, boxTop + 252, 102, 12);
  ctx.fillStyle = ink;
  ctx.font = '400 34px "Instrument Serif", Georgia, serif';
  ctx.fillText('Inside Life Drops', rightX, boxTop + 300);
  ctx.fillStyle = muted;
  ctx.fillRect(rightX, boxTop + 322, rightW - 24, 9);
  ctx.fillRect(rightX, boxTop + 342, rightW - 84, 9);

  // Fold dashed seam
  ctx.setLineDash([10, 7]);
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px, 1170);
  ctx.lineTo(w - px, 1170);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4 Stats row
  const stats = [
    { num: '06', label: 'STORIES' },
    { num: '6.7K', label: 'READS' },
    { num: '1.2K', label: 'LIKES' },
    { num: '2026', label: 'EDITION' }
  ];
  const statW = innerW / 4;
  stats.forEach((st, i) => {
    const sx = px + i * statW;
    if (i > 0) {
      ctx.strokeStyle = rule;
      ctx.beginPath();
      ctx.moveTo(sx, 1218);
      ctx.lineTo(sx, 1388);
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    ctx.font = '400 94px "Instrument Serif", Georgia, serif';
    ctx.fillText(st.num, sx + 14, 1322);
    ctx.fillStyle = muted;
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.fillText(st.label, sx + 14, 1358);
  });

  ctx.strokeStyle = rule;
  ctx.beginPath();
  ctx.moveTo(px, 1424);
  ctx.lineTo(w - px, 1424);
  ctx.stroke();

  // 3-Column story boxes filling evenly to bottom seam for seamless gl.REPEAT wrapping
  const colGap = 24;
  const colW = (innerW - colGap * 2) / 3;
  const cardMeta = [
    { label: 'Markup', color: '#E88CAB', accent: '#66C3E5' },
    { label: 'Leading', color: '#EAE06A', accent: '#EAE06A' },
    { label: 'Cut & paste', color: '#E4DCF7', accent: '#EAE06A' }
  ];
  cardMeta.forEach((card, i) => {
    const cx = px + i * (colW + colGap);
    const cy = 1472;
    ctx.fillStyle = isNight ? '#131416' : '#DDD6C5';
    ctx.fillRect(cx, cy, colW, 194);

    ctx.fillStyle = card.accent;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(cx + 22, cy + 106, colW - 44, 22);
    ctx.globalAlpha = 1;

    ctx.fillStyle = card.color;
    ctx.fillRect(cx, cy + 220, 108, 15);
    ctx.fillStyle = ink;
    ctx.font = '400 54px "Instrument Serif", Georgia, serif';
    ctx.fillText(card.label, cx, cy + 292);

    ctx.fillStyle = muted;
    for (let r = 0; r < 5; r++) {
      ctx.fillRect(cx, cy + 322 + r * 22, colW - (r % 2 === 0 ? 12 : 52), 10);
    }

    for (let s = 0; s < 5; s++) {
      ctx.fillStyle = PLATE_COLORS[(s + i) % PLATE_COLORS.length];
      ctx.fillRect(cx + s * 44, cy + 452, 38, 14);
    }
  });

  // Bottom rule closing repeat tile cleanly
  ctx.strokeStyle = rule;
  ctx.beginPath();
  ctx.moveTo(px, 2004);
  ctx.lineTo(w - px, 2004);
  ctx.stroke();

  // Subtle side press margins
  ctx.fillStyle = isNight ? 'rgba(0,0,0,0.34)' : 'rgba(23,24,26,0.08)';
  ctx.fillRect(0, 0, 10, h);
  ctx.fillRect(w - 10, 0, 10, h);

  return canvas;
}

function clearLiveElements() {
  const sheet = getLiveSheet();
  if (sheet) {
    sheet.style.transform = '';
    sheet.style.opacity = '';
    sheet.style.willChange = '';
  }
  const nav = getTopNav();
  if (nav) {
    nav.style.opacity = '';
    nav.style.willChange = '';
  }
  document.body.style.overflow = '';
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/* ── Minimal 4×4 Column-Major Matrix Helpers ────────────────────────────── */
function multiplyMat4(a: Float32Array, b: Float32Array, out: Float32Array) {
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
}

function makePerspective(fovYRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovYRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0
  ]);
}

function makeViewMatrix(
  camX: number,
  camY: number,
  camZ: number,
  yaw: number,
  pitch: number
): Float32Array {
  // Inverse camera transform: translate(-cam), rotateY(-yaw), rotateX(-pitch)
  // Note: world Y points DOWN in our broadsheet layout; flip Y in clip space via negative scale below
  const cy = Math.cos(-yaw);
  const sy = Math.sin(-yaw);
  const cp = Math.cos(-pitch);
  const sp = Math.sin(-pitch);

  const rotY = new Float32Array([
    cy, 0, -sy, 0,
    0, 1, 0, 0,
    sy, 0, cy, 0,
    0, 0, 0, 1
  ]);
  const rotX = new Float32Array([
    1, 0, 0, 0,
    0, cp, sp, 0,
    0, -sp, cp, 0,
    0, 0, 0, 1
  ]);
  const tr = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    -camX, -camY, -camZ, 1
  ]);
  // Flip Y so +Y in world points downward on screen (matching DOM coordinates)
  const flipY = new Float32Array([
    1, 0, 0, 0,
    0, -1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
  ]);
  const t1 = new Float32Array(16);
  const t2 = new Float32Array(16);
  const out = new Float32Array(16);
  multiplyMat4(rotY, tr, t1);
  multiplyMat4(rotX, t1, t2);
  multiplyMat4(flipY, t2, out);
  return out;
}

/* ── Shaders ────────────────────────────────────────────────────────────── */
const WEB_VS = `
  attribute vec3 aPos;
  attribute vec2 aUv;
  attribute vec2 aShade; // x = bend specular sheen, y = pressroom shadow darkening
  uniform mat4 uMvp;
  varying vec2 vUv;
  varying vec2 vShade;
  void main() {
    vUv = aUv;
    vShade = aShade;
    gl_Position = uMvp * vec4(aPos, 1.0);
  }
`;

const WEB_FS = `
  precision mediump float;
  uniform sampler2D uTex;
  uniform float uFeed;
  uniform float uBlur;
  uniform float uShadeStrength;
  varying vec2 vUv;
  varying vec2 vShade;
  void main() {
    vec2 baseUv = vec2(vUv.x, vUv.y - uFeed);
    vec4 col = vec4(0.0);
    // Smooth 9-tap directional Gaussian motion blur strictly along paper flow axis (vUv.y)
    col += texture2D(uTex, baseUv + vec2(0.0, -4.0 * uBlur)) * 0.05;
    col += texture2D(uTex, baseUv + vec2(0.0, -3.0 * uBlur)) * 0.08;
    col += texture2D(uTex, baseUv + vec2(0.0, -2.0 * uBlur)) * 0.12;
    col += texture2D(uTex, baseUv + vec2(0.0, -1.0 * uBlur)) * 0.16;
    col += texture2D(uTex, baseUv) * 0.18;
    col += texture2D(uTex, baseUv + vec2(0.0,  1.0 * uBlur)) * 0.16;
    col += texture2D(uTex, baseUv + vec2(0.0,  2.0 * uBlur)) * 0.12;
    col += texture2D(uTex, baseUv + vec2(0.0,  3.0 * uBlur)) * 0.08;
    col += texture2D(uTex, baseUv + vec2(0.0,  4.0 * uBlur)) * 0.05;

    // Subtle pressroom cylindrical specular + bottom depth falloff
    float sheen = vShade.x * uShadeStrength;
    float darken = 1.0 - vShade.y * uShadeStrength;
    vec3 rgb = col.rgb * darken + vec3(sheen);
    gl_FragColor = vec4(rgb, 1.0);
  }
`;

const ROLLER_VS = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute float aAlong; // 0 = left end, 1 = protruding right end
  uniform mat4 uMvp;
  varying vec3 vNormal;
  varying float vAlong;
  void main() {
    vNormal = aNormal;
    vAlong = aAlong;
    gl_Position = uMvp * vec4(aPos, 1.0);
  }
`;

const ROLLER_FS = `
  precision mediump float;
  uniform float uAlpha;
  varying vec3 vNormal;
  varying float vAlong;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 lightDir = normalize(vec3(0.28, -0.78, 0.56));
    vec3 viewDir = normalize(vec3(0.15, -0.22, 0.96));
    vec3 halfVec = normalize(lightDir + viewDir);
    float diff = max(dot(n, lightDir), 0.0);
    float spec = pow(max(dot(n, halfVec), 0.0), 34.0);
    float rim = pow(max(1.0 - abs(dot(n, viewDir)), 0.0), 3.0) * 0.35;
    vec3 base = vec3(0.06, 0.065, 0.075) + diff * vec3(0.32, 0.34, 0.37) + spec * vec3(0.95, 0.97, 1.0) + vec3(rim);
    // Gentle machined darkening near outer end cap
    float tipFade = 1.0 - smoothstep(0.86, 1.0, vAlong) * 0.32;
    gl_FragColor = vec4(base * tipFade, uAlpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function linkProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function sampleWebCurve(arc: number) {
  if (arc < WEB_RISER_LEN) {
    const dy = WEB_RISER_LEN - arc;
    const darken = (1 - arc / WEB_RISER_LEN) * 0.72;
    return { y: dy + 0.02, z: WEB_TOP_BACK_Z - 0.03, sheen: 0, darken };
  }
  const s1 = arc - WEB_RISER_LEN;
  if (s1 < ARC_HORIZ) {
    const z = WEB_TOP_BACK_Z + s1;
    const sheen = s1 < 0.14 ? (1 - s1 / 0.14) * 0.14 : 0;
    return { y: 0, z, sheen, darken: 0.08 * (1 - s1 / ARC_HORIZ) };
  }
  const s2 = s1 - ARC_HORIZ;
  if (s2 < ARC_BEND) {
    const theta = (s2 / ARC_BEND) * (Math.PI / 2);
    return {
      y: WEB_R - WEB_R * Math.cos(theta),
      z: WEB_R * Math.sin(theta),
      sheen: Math.sin(theta * Math.PI) * 0.24,
      darken: 0
    };
  }
  const s3 = s2 - ARC_BEND;
  const y = WEB_R + s3;
  const darken = y > 1.05 ? Math.min(0.66, (y - 1.05) * 0.36) : 0;
  return { y, z: WEB_R, sheen: 0, darken };
}

function buildWebGeometry(texAspect: number) {
  const SEGMENTS = 140;
  const positions: number[] = [];
  const uvs: number[] = [];
  const shades: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= SEGMENTS; i++) {
    const arc = (i / SEGMENTS) * TOTAL_WEB_ARC;
    const p = sampleWebCurve(arc);
    const v = arc / texAspect; // exact aspect-preserving repeat mapping

    // Left edge (x = -0.5)
    positions.push(-0.5, p.y, p.z);
    uvs.push(0, v);
    shades.push(p.sheen, p.darken);

    // Right edge (x = +0.5)
    positions.push(0.5, p.y, p.z);
    uvs.push(1, v);
    shades.push(p.sheen, p.darken);

    if (i < SEGMENTS) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  return {
    positions: new Float32Array(positions),
    uvs: new Float32Array(uvs),
    shades: new Float32Array(shades),
    indices: new Uint16Array(indices)
  };
}

function buildRollersGeometry() {
  // 3 slim, precision-proportioned brushed-chrome steel rollers sticking out on the right
  const specs = [
    { y: 0.042, z: -1.58, r: 0.026, xStart: -0.53, xEnd: 0.72 }, // rear guide roller
    { y: 0.038, z: -0.82, r: 0.022, xStart: -0.53, xEnd: 0.7 },  // mid support roller
    { y: WEB_R, z: 0.0, r: 0.048, xStart: -0.53, xEnd: 0.74 }    // slim front bend drum
  ];
  const RAD_SEGS = 28;
  const positions: number[] = [];
  const normals: number[] = [];
  const alongs: number[] = [];
  const indices: number[] = [];

  for (const sp of specs) {
    const baseIdx = positions.length / 3;
    for (let i = 0; i <= RAD_SEGS; i++) {
      const ang = (i / RAD_SEGS) * Math.PI * 2;
      const ny = Math.sin(ang);
      const nz = Math.cos(ang);

      positions.push(sp.xStart, sp.y + ny * sp.r, sp.z + nz * sp.r);
      normals.push(0, ny, nz);
      alongs.push(0);

      positions.push(sp.xEnd, sp.y + ny * sp.r, sp.z + nz * sp.r);
      normals.push(0, ny, nz);
      alongs.push(1);
    }
    for (let i = 0; i < RAD_SEGS; i++) {
      const a = baseIdx + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
    // Right-end flat dark cap
    const capCenter = positions.length / 3;
    positions.push(sp.xEnd, sp.y, sp.z);
    normals.push(1, 0, 0);
    alongs.push(1);
    for (let i = 0; i <= RAD_SEGS; i++) {
      const ang = (i / RAD_SEGS) * Math.PI * 2;
      positions.push(sp.xEnd, sp.y + Math.sin(ang) * sp.r, sp.z + Math.cos(ang) * sp.r);
      normals.push(1, 0, 0);
      alongs.push(1);
    }
    for (let i = 0; i < RAD_SEGS; i++) {
      indices.push(capCenter, capCenter + 1 + i, capCenter + 2 + i);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    alongs: new Float32Array(alongs),
    indices: new Uint16Array(indices)
  };
}

export function PrintingPressIntro() {
  const { pressIntroActive, finishPressIntro, edition, setDockState } = useNewspaper();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!pressIntroActive) return;

    let finished = false;
    let rafId = 0;

    const finishOnce = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      clearLiveElements();
      finishPressIntro();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishOnce();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    window.scrollTo({ top: 0, behavior: 'auto' });
    document.body.style.overflow = 'hidden';

    // Pre-stage real live broadsheet strictly with pure translate3d + opacity (NO filter/scale!)
    const initialSheet = getLiveSheet();
    if (initialSheet) {
      initialSheet.style.willChange = 'transform, opacity';
      initialSheet.style.transform = 'translate3d(0, -680px, 0)';
      initialSheet.style.opacity = '0';
    }
    const initialNav = getTopNav();
    if (initialNav) {
      initialNav.style.willChange = 'opacity';
      initialNav.style.opacity = '0';
    }

    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    const gl = canvas
      ? (canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'high-performance' }) ||
         (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null))
      : null;

    // WebGL setup (with clean fallback if WebGL is unavailable)
    let webProg: WebGLProgram | null = null;
    let rollerProg: WebGLProgram | null = null;
    let tex: WebGLTexture | null = null;
    const buffers: WebGLBuffer[] = [];
    let webIndexCount = 0;
    let rollerIndexCount = 0;

    let webPosBuf: WebGLBuffer | null = null;
    let webUvBuf: WebGLBuffer | null = null;
    let webShadeBuf: WebGLBuffer | null = null;
    let webIdxBuf: WebGLBuffer | null = null;

    let rPosBuf: WebGLBuffer | null = null;
    let rNormBuf: WebGLBuffer | null = null;
    let rAlongBuf: WebGLBuffer | null = null;
    let rIdxBuf: WebGLBuffer | null = null;

    if (gl && canvas) {
      webProg = linkProgram(gl, WEB_VS, WEB_FS);
      rollerProg = linkProgram(gl, ROLLER_VS, ROLLER_FS);

      if (webProg && rollerProg) {
        const sheetCanvas = buildBroadsheetCanvas(edition);
        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheetCanvas);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);

        const webGeo = buildWebGeometry(sheetCanvas.height / sheetCanvas.width);
        webIndexCount = webGeo.indices.length;
        webPosBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, webPosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, webGeo.positions, gl.STATIC_DRAW);

        webUvBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, webUvBuf);
        gl.bufferData(gl.ARRAY_BUFFER, webGeo.uvs, gl.STATIC_DRAW);

        webShadeBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, webShadeBuf);
        gl.bufferData(gl.ARRAY_BUFFER, webGeo.shades, gl.STATIC_DRAW);

        webIdxBuf = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, webIdxBuf);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, webGeo.indices, gl.STATIC_DRAW);

        const rollerGeo = buildRollersGeometry();
        rollerIndexCount = rollerGeo.indices.length;
        rPosBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, rPosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, rollerGeo.positions, gl.STATIC_DRAW);

        rNormBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, rNormBuf);
        gl.bufferData(gl.ARRAY_BUFFER, rollerGeo.normals, gl.STATIC_DRAW);

        rAlongBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, rAlongBuf);
        gl.bufferData(gl.ARRAY_BUFFER, rollerGeo.alongs, gl.STATIC_DRAW);

        rIdxBuf = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rIdxBuf);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, rollerGeo.indices, gl.STATIC_DRAW);

        [webPosBuf, webUvBuf, webShadeBuf, webIdxBuf, rPosBuf, rNormBuf, rAlongBuf, rIdxBuf].forEach(
          (b) => { if (b) buffers.push(b); }
        );

        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
    }

    let targetCenterX = window.innerWidth * 0.5;
    let targetSheetW = Math.min(window.innerWidth - 48, 1172);

    const measureSheet = () => {
      const el = getLiveSheet();
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 120) {
          targetCenterX = r.left + r.width / 2;
          targetSheetW = r.width;
          return;
        }
      }
      targetCenterX = window.innerWidth * 0.5;
      targetSheetW = Math.min(window.innerWidth - 48, 1172);
    };

    const resize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      measureSheet();
    };
    resize();
    window.addEventListener('resize', resize);

    const mvp = new Float32Array(16);
    const startTime = performance.now();
    let lastTime = startTime;
    let lastDockUpdate = 0;
    let feedUv = 0;

    const tick = (now: number) => {
      if (finished) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / INTRO_DURATION_MS);

      if (t < 0.56) {
        measureSheet();
      }

      // Smooth press speed curve (16,200 -> 200 -> Press slowing -> Above the fold)
      const speedNorm =
        t < 0.14 ? 1 : t < 0.94 ? Math.pow(1 - (t - 0.14) / 0.8, 1.55) : 0;

      // Monotonic downward UV flow (vUv.y - feedUv moves ink smoothly DOWNWARD)
      feedUv += speedNorm * 1.65 * dt;

      if (now - lastDockUpdate > 55) {
        lastDockUpdate = now;
        if (t >= 0.96) {
          setDockState({ pressCopiesPerHour: null, progress: 1 });
        } else if (t >= 0.86) {
          setDockState({ pressCopiesPerHour: 'slowing', progress: t });
        } else {
          setDockState({
            pressCopiesPerHour: Math.max(200, Math.round(speedNorm * 16200)),
            progress: t
          });
        }
      }

      // Real live broadsheet pure GPU translate3d deceleration (ZERO filter/scale stutter!)
      const liveSheet = getLiveSheet();
      if (liveSheet) {
        if (t < 0.56) {
          liveSheet.style.willChange = 'transform, opacity';
          liveSheet.style.transform = 'translate3d(0, -680px, 0)';
          liveSheet.style.opacity = '0';
        } else if (t < 0.96) {
          const u = (t - 0.56) / 0.4;
          const rem = Math.pow(1 - u, 3.6);
          const y = -680 * rem;
          const sheetOpacity = Math.min(1, u / 0.22);

          liveSheet.style.willChange = 'transform, opacity';
          liveSheet.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
          liveSheet.style.opacity = sheetOpacity.toFixed(3);
        } else {
          liveSheet.style.transform = 'translate3d(0, 0px, 0)';
          liveSheet.style.opacity = '1';
        }
      }

      // Smooth top-nav fade-in
      const liveNav = getTopNav();
      if (liveNav) {
        const navAlpha = t <= 0.74 ? 0 : smoothstep((t - 0.74) / 0.19);
        liveNav.style.opacity = navAlpha.toFixed(3);
      }

      // Overlay crossfade to live DOM (1.0 during 0..0.56, fades smoothly 0.56..0.72)
      const overlayAlpha = t <= 0.56 ? 1 : 1 - smoothstep((t - 0.56) / 0.16);
      if (wrapper) {
        wrapper.style.opacity = overlayAlpha.toFixed(3);
        wrapper.style.pointerEvents = overlayAlpha < 0.04 ? 'none' : 'auto';
      }

      // Hardware WebGL1 draw
      if (gl && webProg && rollerProg && tex && overlayAlpha > 0.008) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const aspect = vw / Math.max(1, vh);
        const fovY = 0.72; // ~41 deg natural editorial lens
        const focalPx = (vh * 0.5) / Math.tan(fovY * 0.5);
        const finalCamZ = WEB_R + focalPx / Math.max(240, targetSheetW);
        const finalCamX = -((targetCenterX - vw * 0.5) / Math.max(240, targetSheetW));
        // Pull camera slightly back on narrow portrait phone screens so rollers & web stay framed
        const portraitScale = aspect < 0.85 ? 0.85 / Math.max(0.42, aspect) : 1;

        let camX: number;
        let camY: number;
        let camZ: number;
        let yaw: number;
        let pitch: number;

        if (t < 0.18) {
          // Low grazing skim over fast horizontal top web (00:00.000)
          const e = smoothstep(t / 0.18);
          camX = lerp(0.06, -0.44, e);
          camY = lerp(-0.32, -0.28, e);
          camZ = lerp(0.76 * portraitScale, 1.38 * portraitScale, e);
          yaw = lerp(0.05, -0.34, e);
          pitch = lerp(0.30, 0.22, e);
        } else if (t < 0.36) {
          // Crisp 3/4 orbital view showing top web + 3 slim protruding chrome rollers + 90° bend
          const e = smoothstep((t - 0.18) / 0.18);
          camX = lerp(-0.44, -0.24, e);
          camY = lerp(-0.28, 0.18, e);
          camZ = lerp(1.38 * portraitScale, Math.max(1.42 * portraitScale, finalCamZ * 1.15), e);
          yaw = lerp(-0.34, -0.2, e);
          pitch = lerp(0.22, 0.06, e);
        } else {
          // Smooth swing dead-on to match exact liveSheet left & width pixel-for-pixel
          const e = smoothstep((t - 0.36) / 0.22);
          const startZ = Math.max(1.42 * portraitScale, finalCamZ * 1.15);
          camX = lerp(-0.24, finalCamX, e);
          camY = lerp(0.18, WEB_R + 0.56, e);
          camZ = lerp(startZ, finalCamZ, e);
          yaw = lerp(-0.2, 0, e);
          pitch = lerp(0.06, 0, e);
        }

        const proj = makePerspective(fovY, aspect, 0.08, 24);
        const view = makeViewMatrix(camX, camY, camZ, yaw, pitch);
        multiplyMat4(proj, view, mvp);

        gl.clearColor(0.02, 0.02, 0.027, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const rollerAlpha = t < 0.38 ? 1 : Math.max(0, 1 - smoothstep((t - 0.38) / 0.18));
        const shadeStrength = t < 0.38 ? 1 : Math.max(0, 1 - smoothstep((t - 0.38) / 0.2));

        // 1. Draw the 3 slim brushed-chrome steel rollers
        if (rollerAlpha > 0.01) {
          gl.useProgram(rollerProg);
          gl.uniformMatrix4fv(gl.getUniformLocation(rollerProg, 'uMvp'), false, mvp);
          gl.uniform1f(gl.getUniformLocation(rollerProg, 'uAlpha'), rollerAlpha);

          const rPosLoc = gl.getAttribLocation(rollerProg, 'aPos');
          const rNormLoc = gl.getAttribLocation(rollerProg, 'aNormal');
          const rAlongLoc = gl.getAttribLocation(rollerProg, 'aAlong');

          gl.bindBuffer(gl.ARRAY_BUFFER, rPosBuf);
          gl.enableVertexAttribArray(rPosLoc);
          gl.vertexAttribPointer(rPosLoc, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, rNormBuf);
          gl.enableVertexAttribArray(rNormLoc);
          gl.vertexAttribPointer(rNormLoc, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, rAlongBuf);
          gl.enableVertexAttribArray(rAlongLoc);
          gl.vertexAttribPointer(rAlongLoc, 1, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rIdxBuf);
          gl.drawElements(gl.TRIANGLES, rollerIndexCount, gl.UNSIGNED_SHORT, 0);
        }

        // 2. Draw the smooth 140-segment 3D L-shaped paper web with 9-tap motion blur
        gl.useProgram(webProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(webProg, 'uMvp'), false, mvp);
        gl.uniform1f(gl.getUniformLocation(webProg, 'uFeed'), feedUv);
        gl.uniform1f(gl.getUniformLocation(webProg, 'uBlur'), speedNorm * 0.0088);
        gl.uniform1f(gl.getUniformLocation(webProg, 'uShadeStrength'), shadeStrength);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(gl.getUniformLocation(webProg, 'uTex'), 0);

        const wPosLoc = gl.getAttribLocation(webProg, 'aPos');
        const wUvLoc = gl.getAttribLocation(webProg, 'aUv');
        const wShadeLoc = gl.getAttribLocation(webProg, 'aShade');

        gl.bindBuffer(gl.ARRAY_BUFFER, webPosBuf);
        gl.enableVertexAttribArray(wPosLoc);
        gl.vertexAttribPointer(wPosLoc, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, webUvBuf);
        gl.enableVertexAttribArray(wUvLoc);
        gl.vertexAttribPointer(wUvLoc, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, webShadeBuf);
        gl.enableVertexAttribArray(wShadeLoc);
        gl.vertexAttribPointer(wShadeLoc, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, webIdxBuf);
        gl.drawElements(gl.TRIANGLES, webIndexCount, gl.UNSIGNED_SHORT, 0);
      }

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finishOnce();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      clearLiveElements();
      if (gl) {
        buffers.forEach((b) => gl.deleteBuffer(b));
        if (tex) gl.deleteTexture(tex);
        if (webProg) gl.deleteProgram(webProg);
        if (rollerProg) gl.deleteProgram(rollerProg);
      }
    };
  }, [edition, finishPressIntro, pressIntroActive, setDockState]);

  if (!pressIntroActive) return null;

  return (
    <div
      ref={wrapperRef}
      role="dialog"
      aria-label="Printing The UCSC Blog"
      className="np-no-print fixed inset-0 z-[75] overflow-hidden bg-[#050507]"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      <button
        type="button"
        onClick={() => {
          clearLiveElements();
          finishPressIntro();
        }}
        className="absolute right-5 top-5 z-20 border border-[#E8E3D5]/30 bg-black/65 px-3.5 py-1.5 font-np-mono text-[10px] uppercase tracking-[0.18em] text-[#E8E3D5]/85 backdrop-blur-sm transition hover:border-[#EAE06A] hover:text-[#EAE06A]"
      >
        Skip Press (Esc)
      </button>

      <div className="pointer-events-none absolute left-5 top-5 z-20 font-np-mono text-[10px] uppercase tracking-[0.22em] text-[#E8E3D5]/55">
        RACUCSC Rotary Press · Web Offset Run
      </div>
    </div>
  );
}
