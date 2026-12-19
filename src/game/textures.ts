import * as THREE from 'three';
import { Ktx2LoadStats, Ktx2TexturePipeline } from './ktx2Assets';

export interface GameTextureSet {
  earthMap: THREE.Texture;
  earthNormal: THREE.Texture;
  earthRoughness: THREE.Texture;
  timberMap: THREE.Texture;
  timberNormal: THREE.Texture;
  timberRoughness: THREE.Texture;
  stoneMap: THREE.Texture;
  stoneNormal: THREE.Texture;
  stoneRoughness: THREE.Texture;
  metalNormal: THREE.Texture;
  metalRoughness: THREE.Texture;
  clothNormal: THREE.Texture;
  clothRoughness: THREE.Texture;
  barkNormal: THREE.Texture;
  barkRoughness: THREE.Texture;
  mailNormal: THREE.Texture;
  mailRoughness: THREE.Texture;
  lamellarNormal: THREE.Texture;
  lamellarRoughness: THREE.Texture;
  wolfFurNormal: THREE.Texture;
  wolfFurRoughness: THREE.Texture;
  damascusNormal: THREE.Texture;
  damascusRoughness: THREE.Texture;
  brigandineNormal: THREE.Texture;
  brigandineRoughness: THREE.Texture;
  chitinNormal: THREE.Texture;
  chitinRoughness: THREE.Texture;
  skinAlbedoMap: THREE.Texture;
  eyeIrisMap: THREE.Texture;
  cloakEmbroideredMap: THREE.Texture;
  vedunyaRobeMap: THREE.Texture;
  vedunyaFaceMap: THREE.Texture;
  volkhvRobeMap: THREE.Texture;
  navArmorMap: THREE.Texture;
  heroShieldMap: THREE.Texture;
  heroFaceMap: THREE.Texture;
  shieldMap: THREE.Texture;
  windowMap: THREE.Texture;
  courtyardDecalTex: THREE.Texture;
  cursedDecalTex: THREE.Texture;
  mistTex: THREE.Texture;
  contactShadowTex: THREE.Texture;
  selectionRingTex: THREE.Texture;
  bindKtx2Slot: (
    slotKey: string,
    material: { map: THREE.Texture | null; needsUpdate: boolean },
    opts?: { srgb?: boolean; repeatX?: number; repeatY?: number; maxAniso?: number },
  ) => void;
  getKtx2Stats: () => Ktx2LoadStats;
  dispose: () => void;
}

type ProceduralSurface = HTMLCanvasElement | OffscreenCanvas;
type Procedural2DContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

// Модульный кэш процедурных поверхностей (OffscreenCanvas) и сырых PBR-буферов,
// чтобы карты не пересчитывались при повторном спавне или перезапуске.
const _proceduralSurfaceCache = new Map<string, ProceduralSurface>();
const _pbrByteCache = new Map<string, Uint8Array>();

function createProceduralSurface(width: number, height: number): ProceduralSurface {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function get2DContext(surface: ProceduralSurface): Procedural2DContext {
  const ctx = surface.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return ctx as Procedural2DContext;
}

function buildCachedProceduralTexture(
  cacheKey: string,
  width: number,
  height: number,
  draw: (ctx: Procedural2DContext, sizeW: number, sizeH: number) => void,
  opts?: {
    srgb?: boolean;
    maxAniso?: number;
    repeatX?: number;
    repeatY?: number;
  },
): THREE.Texture {
  let surface = _proceduralSurfaceCache.get(cacheKey);
  if (!surface) {
    surface = createProceduralSurface(width, height);
    const ctx = get2DContext(surface);
    draw(ctx, width, height);
    _proceduralSurfaceCache.set(cacheKey, surface);
  }

  const tex = new THREE.CanvasTexture(surface as unknown as HTMLCanvasElement);
  tex.needsUpdate = true;
  tex.colorSpace = opts?.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (opts?.repeatX !== undefined && opts?.repeatY !== undefined) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeatX, opts.repeatY);
  }
  if (opts?.maxAniso) {
    tex.anisotropy = Math.max(1, opts.maxAniso);
  }
  return tex;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const _coarseScratch = new Float32Array(16 * 16);
let _heightScratch: Float32Array | null = null;

function fastPulse(s: number, k: number): number {
  const t = 1 - Math.min(1, s * s * k);
  return t * t * t;
}

function sampleCoarseGrid(
  coarse: Float32Array,
  uScaled: number,
  row0: number,
  row1: number,
  sy: number,
): number {
  const x0 = Math.floor(uScaled);
  const tx = uScaled - x0;
  const sx = tx * tx * (3 - 2 * tx);
  const x0w = x0 & 15;
  const x1w = (x0w + 1) & 15;
  const a = coarse[row0 + x0w];
  const b = coarse[row0 + x1w];
  const c = coarse[row1 + x0w];
  const d = coarse[row1 + x1w];
  const top = a + (b - a) * sx;
  const bot = c + (d - c) * sx;
  return top + (bot - top) * sy;
}

type PbrHeightMode =
  | 'earth'
  | 'timber'
  | 'stone'
  | 'metal'
  | 'cloth'
  | 'bark'
  | 'mail'
  | 'lamellar'
  | 'wolffur'
  | 'damascus'
  | 'brigandine'
  | 'chitin';

const PBR_MODE_ID: Record<PbrHeightMode, number> = {
  earth: 0,
  timber: 1,
  stone: 2,
  metal: 3,
  cloth: 4,
  bark: 5,
  mail: 6,
  lamellar: 7,
  wolffur: 8,
  damascus: 9,
  brigandine: 10,
  chitin: 11,
};

function buildHeightGrid(size: number, seed: number, mode: PbrHeightMode): Float32Array {
  const rand = makeRng(seed);
  const needed = size * size;
  if (!_heightScratch || _heightScratch.length !== needed) {
    _heightScratch = new Float32Array(needed);
  }
  const grid = _heightScratch;

  const coarseSize = 16;
  const coarseMask = 15;
  const coarse = _coarseScratch;
  for (let i = 0; i < coarse.length; i++) coarse[i] = rand();

  const invSize = 1 / size;
  const PI = Math.PI;
  const PI2 = PI * 2;
  const modeId = PBR_MODE_ID[mode] ?? 0;

  for (let y = 0; y < size; y++) {
    const v = y * invSize;
    const rowOff = y * size;

    // Precompute coarse row indices & vertical interpolation weights once per scanline
    const fy0 = v * coarseSize;
    const y0 = Math.floor(fy0);
    const ty0 = fy0 - y0;
    const sy0 = ty0 * ty0 * (3 - 2 * ty0);
    const y0w0 = y0 & coarseMask;
    const y1w0 = (y0w0 + 1) & coarseMask;
    const mRow0 = y0w0 * coarseSize;
    const mRow1 = y1w0 * coarseSize;

    const fyMid = v * 48.0; // v * 3.0 * 16
    const ym0 = Math.floor(fyMid);
    const tym = fyMid - ym0;
    const sym = tym * tym * (3 - 2 * tym);
    const ym0w = ym0 & coarseMask;
    const ym1w = (ym0w + 1) & coarseMask;
    const midRow0 = ym0w * coarseSize;
    const midRow1 = ym1w * coarseSize;

    // Scanline-invariant terms for specific modes
    const plankRow = modeId === 1 ? Math.floor(v * 6) : 0;
    const plankSeam = modeId === 1 ? (Math.abs(((v * 6) % 1) - 0.5) > 0.45 ? -0.35 : 0) : 0;
    const plankOffset = plankRow * 1.7;
    const v48sin = modeId === 1 ? v * PI * 48 : 0;
    const metalVTerm = modeId === 3 ? v * PI * 4 : 0;
    const weftTerm = modeId === 4 ? Math.sin(v * PI * 72) * 0.18 : 0;
    const mailGy = modeId === 6 ? v * 16 : 0;
    const mailShift = modeId === 6 ? (Math.floor(mailGy) & 1) * 0.5 : 0;
    const mailCy = modeId === 6 ? (mailGy % 1) - 0.5 : 0;
    const mailCySq = mailCy * mailCy;
    const lamRow = modeId === 7 ? Math.floor(v * 12) : 0;
    const lamShift = modeId === 7 ? (lamRow & 1) * 0.5 : 0;
    const lamLv = modeId === 7 ? (v * 12) % 1 : 0;
    const lamRdySq = (lamLv - 0.32) * (lamLv - 0.32);
    const lamArchBase = (1 - lamLv) * 0.16;
    const furClusterSin = modeId === 8 ? Math.sin(v * PI * 6) * 2.4 : 0;
    const furFlowV = modeId === 8 ? v * PI * 22 : 0;
    const fyFur = modeId === 8 ? v * 40.0 : 0; // v * 2.5 * 16
    const yf0 = Math.floor(fyFur);
    const tyf = fyFur - yf0;
    const syf = tyf * tyf * (3 - 2 * tyf);
    const furRow0 = (yf0 & coarseMask) * coarseSize;
    const furRow1 = ((yf0 + 1) & coarseMask) * coarseSize;
    const damSinV = modeId === 9 ? Math.sin(v * PI * 5) * 0.9 : 0;
    const brigLv = modeId === 10 ? (v * 8) % 1 : 0;
    const brigVEdge = brigLv < 0.08 || brigLv > 0.92;
    const brigCySq = (brigLv - 0.5) * (brigLv - 0.5);
    const brigC1ySq = (brigLv - 0.22) * (brigLv - 0.22);
    const brigC2ySq = (brigLv - 0.78) * (brigLv - 0.78);
    const chiCosV = modeId === 11 ? Math.cos(v * PI * 8) * 2.2 : 0;

    for (let x = 0; x < size; x++) {
      const u = x * invSize;
      const macro = sampleCoarseGrid(coarse, u * coarseSize, mRow0, mRow1, sy0);
      const mid = sampleCoarseGrid(coarse, u * 48.0, midRow0, midRow1, sym);
      const fine = rand();
      let h = 0.5;

      switch (modeId) {
        case 1: {
          // timber
          const grain = Math.sin(u * PI * 10 + mid * 4.5 + plankOffset) * 0.2;
          const knots = Math.sin(v48sin + Math.sin(u * PI * 8) * 1.5) * 0.14;
          h = 0.52 + grain + knots + plankSeam + (fine - 0.5) * 0.12;
          break;
        }
        case 2: {
          // stone
          const cracks = Math.abs(Math.sin(u * PI * 8 + macro * 3.2) * Math.cos(v * PI * 8 + mid * 2.5));
          const pitted = cracks < 0.12 ? -0.35 : 0.12;
          h = 0.45 + macro * 0.3 + mid * 0.2 + pitted + (fine - 0.5) * 0.14;
          break;
        }
        case 3: {
          // metal
          const brush = Math.sin(u * PI * 64 + fine * 0.8) * 0.08 + Math.sin(metalVTerm + u * 6) * 0.05;
          const sa = Math.sin((u * 3.4 + v * 1.9 + macro * 0.4) * PI * 6);
          const sb = Math.sin((u * 1.7 - v * 4.2 + mid * 0.3) * PI * 5);
          const scratchA = fastPulse(sa, 24) * 0.22;
          const scratchB = fastPulse(sb, 26) * 0.18;
          const dings = macro * 0.22 + (mid > 0.72 ? -0.15 : 0.05);
          h = 0.5 + brush + dings - scratchA - scratchB + (fine - 0.5) * 0.09;
          break;
        }
        case 4: {
          // cloth
          const warp = Math.sin(u * PI * 72) * 0.18;
          h = 0.5 + warp + weftTerm + (macro - 0.5) * 0.25 + (fine - 0.5) * 0.08;
          break;
        }
        case 5: {
          // bark
          const furrow = Math.sin(u * PI * 24 + macro * 5.0) * 0.28;
          h = 0.5 + furrow + (mid - 0.5) * 0.35 + (fine - 0.5) * 0.16;
          break;
        }
        case 6: {
          // mail
          const gx = u * 16;
          const cx = ((gx + mailShift) % 1) - 0.5;
          const dist = Math.sqrt(cx * cx + mailCySq);
          const ringDelta = (dist - 0.34) / 0.11;
          const ring = Math.max(0, 1 - ringDelta * ringDelta * 0.55);
          const crossLink = Math.sin((u + v) * PI2 * 16) * 0.08;
          h = 0.22 + ring * ring * 0.66 + crossLink + (fine - 0.5) * 0.06;
          break;
        }
        case 7: {
          // lamellar
          const lu = ((u * 10 + lamShift) % 1) - 0.5;
          const edgeDist = Math.max(Math.abs(lu) * 1.9, lamLv * 0.92);
          const seam = edgeDist > 0.88 ? -0.32 : 0;
          const arch = Math.cos(lu * PI * 0.85) * 0.22 + lamArchBase;
          const rivet = lu * lu + lamRdySq < 0.0121 ? 0.26 : 0;
          const sc = Math.sin((u * 4.5 - v * 2.8) * PI * 5);
          const scratch = fastPulse(sc, 24) * 0.16;
          h = 0.44 + arch + seam + rivet - scratch + (fine - 0.5) * 0.05;
          break;
        }
        case 8: {
          // wolffur
          const tuft = Math.sin(u * PI * 46 + furClusterSin) * 0.24;
          const flow = Math.sin(furFlowV + u * 8.0 + macro * 3.0) * 0.18;
          const cluster = sampleCoarseGrid(coarse, u * 96.0, furRow0, furRow1, syf);
          h = 0.38 + tuft + flow + (cluster - 0.5) * 0.34 + (fine - 0.5) * 0.14;
          break;
        }
        case 9: {
          // damascus
          const fold = Math.sin((u * 14 + damSinV + macro * 2.4) * PI) * 0.17;
          const hone = Math.sin(u * PI * 96 + fine * 0.4) * 0.04;
          const na = Math.sin((u * 4.8 - v * 2.3 + macro * 0.25) * PI * 6);
          const nb = Math.sin((u * 2.1 + v * 5.2 + mid * 0.2) * PI * 5);
          const nickA = fastPulse(na, 28) * 0.24;
          const nickB = fastPulse(nb, 27) * 0.19;
          h = 0.52 + fold + hone - nickA - nickB + (fine - 0.5) * 0.04;
          break;
        }
        case 10: {
          // brigandine
          const lu = (u * 8) % 1;
          const bevel = lu < 0.08 || lu > 0.92 || brigVEdge ? -0.28 : 0.16;
          const cx = lu - 0.5;
          const stud = cx * cx + brigCySq < 0.0196 ? 0.3 : 0;
          const c1x = lu - 0.22;
          const c2x = lu - 0.78;
          const cornerStud = c1x * c1x + brigC1ySq < 0.0049 || c2x * c2x + brigC2ySq < 0.0049 ? 0.22 : 0;
          h = 0.45 + bevel + stud + cornerStud + (macro - 0.5) * 0.12 + (fine - 0.5) * 0.06;
          break;
        }
        case 11: {
          // chitin
          const sinew = Math.sin(u * PI * 18 + chiCosV) * 0.24;
          const fissure = Math.abs(Math.sin(v * PI * 12 + macro * 4.0)) < 0.14 ? -0.35 : 0.12;
          h = 0.48 + sinew + fissure + (mid - 0.5) * 0.28 + (fine - 0.5) * 0.12;
          break;
        }
        default: {
          h = 0.42 * macro + 0.33 * mid + 0.25 * fine;
          break;
        }
      }

      grid[rowOff + x] = h < 0 ? 0 : h > 1 ? 1 : h;
    }
  }
  return grid;
}

function createPbrMapsFromHeight(
  size: number,
  seed: number,
  mode: PbrHeightMode,
  strength: number,
  roughMin: number,
  roughMax: number,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
): { normal: THREE.Texture; roughness: THREE.Texture } {
  const nKey = `pbr-n:${mode}:${size}:${seed}:${strength.toFixed(2)}`;
  const rKey = `pbr-r:${mode}:${size}:${seed}:${roughMin.toFixed(2)}:${roughMax.toFixed(2)}`;

  let nData = _pbrByteCache.get(nKey);
  let rData = _pbrByteCache.get(rKey);

  if (!nData || !rData) {
    const height = buildHeightGrid(size, seed, mode);
    const byteLen = size * size * 4;
    nData = new Uint8Array(byteLen);
    rData = new Uint8Array(byteLen);

    const mask = size - 1;
    const roughSpan = roughMax - roughMin;
    for (let y = 0; y < size; y++) {
      const ym1 = ((y - 1) & mask) * size;
      const y0 = y * size;
      const yp1 = ((y + 1) & mask) * size;
      for (let x = 0; x < size; x++) {
        const xm1 = (x - 1) & mask;
        const xp1 = (x + 1) & mask;
        const idx = (y0 + x) << 2;

        const tl = height[ym1 + xm1];
        const t = height[ym1 + x];
        const tr = height[ym1 + xp1];
        const l = height[y0 + xm1];
        const r = height[y0 + xp1];
        const bl = height[yp1 + xm1];
        const b = height[yp1 + x];
        const br = height[yp1 + xp1];

        const nx = -(tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
        const ny = -(bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
        const invLen = 127.5 / Math.sqrt(nx * nx + ny * ny + 1.0);

        nData[idx] = (nx * invLen + 127.5) | 0;
        nData[idx + 1] = (ny * invLen + 127.5) | 0;
        nData[idx + 2] = (invLen + 127.5) | 0;
        nData[idx + 3] = 255;

        const roughVal = ((roughMax - height[y0 + x] * roughSpan) * 255) | 0;
        rData[idx] = roughVal;
        rData[idx + 1] = roughVal;
        rData[idx + 2] = roughVal;
        rData[idx + 3] = 255;
      }
    }

    _pbrByteCache.set(nKey, nData);
    _pbrByteCache.set(rKey, rData);
  }

  const configurePbrDataTexture = (bytes: Uint8Array): THREE.DataTexture => {
    const tex = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = Math.max(1, maxAniso);
    tex.flipY = false;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    normal: configurePbrDataTexture(nData),
    roughness: configurePbrDataTexture(rData),
  };
}

function createSlavicShieldTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'slavicShield:256',
    256,
    256,
    (ctx, size) => {
      const c = size / 2;

      ctx.fillStyle = '#5a1814';
      ctx.fillRect(0, 0, size, size);

      // Subtle plank lines & battle wear
      ctx.strokeStyle = 'rgba(20, 10, 8, 0.45)';
      ctx.lineWidth = 3;
      for (let i = 1; i < 6; i++) {
        const x = (i / 6) * size;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }

      // Golden Slavic solar ring & eight-ray Perun star
      ctx.strokeStyle = '#d49e3f';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(c, c, 86, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 7;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a) * 28, c + Math.sin(a) * 28);
        ctx.lineTo(c + Math.cos(a) * 80, c + Math.sin(a) * 80);
        ctx.stroke();
      }

      // Scratches
      const rand = makeRng(88);
      ctx.strokeStyle = 'rgba(215, 200, 175, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const x1 = rand() * size;
        const y1 = rand() * size;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + (rand() - 0.5) * 45, y1 + (rand() - 0.5) * 45);
        ctx.stroke();
      }
    },
    { srgb: true, maxAniso },
  );
}

function createWindowMap(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'windowMap:128',
    128,
    128,
    (ctx, size) => {
      const grad = ctx.createRadialGradient(size * 0.5, size * 0.55, 6, size * 0.5, size * 0.55, size * 0.56);
      grad.addColorStop(0, '#fff2b2');
      grad.addColorStop(0.45, '#ff9830');
      grad.addColorStop(0.85, '#c24614');
      grad.addColorStop(1, '#3b180a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = '#1c1410';
      ctx.lineWidth = 10;
      ctx.strokeRect(4, 4, size - 8, size - 8);
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, 0);
      ctx.lineTo(size * 0.5, size);
      ctx.moveTo(0, size * 0.52);
      ctx.lineTo(size, size * 0.52);
      ctx.stroke();
    },
    { srgb: true, maxAniso },
  );
}

function createCourtyardDecalTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'courtyardDecal:256',
    256,
    256,
    (ctx, size) => {
      const c = size / 2;
      const rand = makeRng(31415);

      ctx.clearRect(0, 0, size, size);
      const baseGrad = ctx.createRadialGradient(c, c, 24, c, c, c - 8);
      baseGrad.addColorStop(0, 'rgba(26, 20, 15, 0.86)');
      baseGrad.addColorStop(0.65, 'rgba(34, 27, 20, 0.58)');
      baseGrad.addColorStop(1, 'rgba(25, 20, 15, 0)');
      ctx.fillStyle = baseGrad;
      ctx.beginPath();
      ctx.arc(c, c, c - 6, 0, Math.PI * 2);
      ctx.fill();

      // Scattered radial flagstones & worn mud
      for (let i = 0; i < 42; i++) {
        const a = rand() * Math.PI * 2;
        const dist = 26 + rand() * 82;
        const sx = c + Math.cos(a) * dist;
        const sy = c + Math.sin(a) * dist;
        const w = 10 + rand() * 14;
        const h = 8 + rand() * 12;
        const alpha = Math.max(0.15, (1 - dist / 118) * 0.72);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a + rand() * 0.6);
        ctx.fillStyle = `rgba(${78 + Math.round(rand() * 24)}, ${72 + Math.round(rand() * 20)}, ${64 + Math.round(rand() * 16)}, ${alpha})`;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeStyle = `rgba(12, 10, 8, ${alpha * 0.8})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      }
    },
    { srgb: true, maxAniso },
  );
}

function createCursedDecalTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'cursedDecal:256',
    256,
    256,
    (ctx, size) => {
      const c = size / 2;

      ctx.clearRect(0, 0, size, size);
      const grad = ctx.createRadialGradient(c, c, 24, c, c, c - 4);
      grad.addColorStop(0, 'rgba(6, 14, 10, 0.96)');
      grad.addColorStop(0.6, 'rgba(10, 20, 14, 0.78)');
      grad.addColorStop(1, 'rgba(8, 16, 12, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c, c, c - 4, 0, Math.PI * 2);
      ctx.fill();

      // Jagged cracked emerald veins radiating outward into cursed earth
      ctx.save();
      ctx.shadowColor = 'rgba(24, 196, 92, 0.65)';
      ctx.shadowBlur = 9;
      ctx.strokeStyle = 'rgba(32, 184, 92, 0.52)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.15;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a) * 34, c + Math.sin(a) * 34);
        ctx.lineTo(c + Math.cos(a + 0.12) * 66, c + Math.sin(a + 0.12) * 66);
        ctx.lineTo(c + Math.cos(a - 0.08) * 96, c + Math.sin(a - 0.08) * 96);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a + 0.12) * 66, c + Math.sin(a + 0.12) * 66);
        ctx.lineTo(c + Math.cos(a + 0.34) * 86, c + Math.sin(a + 0.34) * 86);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(28, 168, 84, 0.38)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.arc(c, c, 70, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    },
    { srgb: true, maxAniso },
  );
}

function createMistTexture(): THREE.Texture {
  return buildCachedProceduralTexture(
    'mist:256',
    256,
    256,
    (ctx, size) => {
      const rand = makeRng(777);

      ctx.clearRect(0, 0, size, size);
      for (let i = 0; i < 20; i++) {
        const x = size * (0.24 + rand() * 0.52);
        const y = size * (0.24 + rand() * 0.52);
        const r = size * (0.15 + rand() * 0.25);
        const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
        grad.addColorStop(0, 'rgba(175, 200, 215, 0.2)');
        grad.addColorStop(0.55, 'rgba(130, 160, 180, 0.08)');
        grad.addColorStop(1, 'rgba(100, 130, 150, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { srgb: true },
  );
}

function createContactShadowTexture(): THREE.Texture {
  return buildCachedProceduralTexture(
    'contactShadow:128',
    128,
    128,
    (ctx, size) => {
      const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.84)');
      grad.addColorStop(0.52, 'rgba(0, 0, 0, 0.42)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    },
    { srgb: true },
  );
}

function createSelectionRingTexture(): THREE.Texture {
  return buildCachedProceduralTexture(
    'selectionRing:128',
    128,
    128,
    (ctx, size) => {
      const c = size / 2;

      ctx.clearRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(c, c, 52, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a) * 43, c + Math.sin(a) * 43);
        ctx.lineTo(c + Math.cos(a) * 58, c + Math.sin(a) * 58);
        ctx.stroke();
      }
    },
    { srgb: true },
  );
}

function createEmbroideredCloakMap(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'embroideredCloak:512',
    512,
    512,
    (ctx, size) => {
      const rand = makeRng(4411);

      // Rich crimson velvet base with subtle vertical fold gradient
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#4f110f');
      grad.addColorStop(0.55, '#661814');
      grad.addColorStop(1, '#3b0c0a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Woven vertical cloth striations
      for (let i = 0; i < 420; i++) {
        const x = rand() * size;
        const alpha = 0.04 + rand() * 0.06;
        ctx.fillStyle = rand() > 0.5 ? `rgba(20, 4, 4, ${alpha})` : `rgba(170, 42, 34, ${alpha})`;
        ctx.fillRect(x, 0, 2 + rand() * 3, size);
      }

      // Ornate Slavic gold ruschnik border along bottom hem & side edges
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 6;
      ctx.strokeRect(18, 16, size - 36, size - 34);

      ctx.strokeStyle = '#f2cf78';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(28, 26, size - 56, size - 54);

      // Geometric Slavic diamond & solar embroidery along the bottom hem
      const hemY = size - 56;
      ctx.strokeStyle = '#e5b852';
      ctx.fillStyle = '#c83428';
      ctx.lineWidth = 3;
      for (let x = 44; x <= size - 44; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, hemY - 14);
        ctx.lineTo(x + 14, hemY);
        ctx.lineTo(x, hemY + 14);
        ctx.lineTo(x - 14, hemY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f5d87e';
        ctx.beginPath();
        ctx.arc(x, hemY, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c83428';
      }

      // Subtle side-border chevrons
      ctx.strokeStyle = 'rgba(235, 188, 88, 0.85)';
      ctx.lineWidth = 2.2;
      for (let y = 44; y < size - 80; y += 28) {
        ctx.beginPath();
        ctx.moveTo(22, y);
        ctx.lineTo(34, y + 10);
        ctx.lineTo(22, y + 20);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(size - 22, y);
        ctx.lineTo(size - 34, y + 10);
        ctx.lineTo(size - 22, y + 20);
        ctx.stroke();
      }

      // Central gilded Perun emblem near upper back
      const cx = size * 0.5;
      const cy = size * 0.34;
      ctx.strokeStyle = 'rgba(232, 186, 82, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
        ctx.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
        ctx.stroke();
      }
    },
    { srgb: true, maxAniso },
  );
}

function createHeroShieldTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'heroShield:512',
    512,
    512,
    (ctx, size) => {
      const c = size / 2;
      const rand = makeRng(909);

      // Quartered deep crimson & charcoal stained oak backdrop
      ctx.fillStyle = '#4e1310';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#241c17';
      ctx.fillRect(c, 0, c, c);
      ctx.fillRect(0, c, c, c);

      // Heavy oak plank seams + wood grain
      ctx.strokeStyle = 'rgba(14, 9, 6, 0.7)';
      ctx.lineWidth = 4;
      for (let i = 1; i < 8; i++) {
        const x = (i / 8) * size;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = `rgba(18, 10, 8, ${0.05 + rand() * 0.08})`;
        ctx.fillRect(rand() * size, rand() * size, 2, 24 + rand() * 48);
      }

      // Concentric gilded bronze ring & riveted rim
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(c, c, 214, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#f5d882';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(c, c, 198, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#d49d3b';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(c, c, 128, 0, Math.PI * 2);
      ctx.stroke();

      // Eight-ray Perun thunder-sun emblem
      ctx.strokeStyle = '#f1cb72';
      ctx.lineWidth = 11;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a) * 46, c + Math.sin(a) * 46);
        ctx.lineTo(c + Math.cos(a) * 188, c + Math.sin(a) * 188);
        ctx.stroke();

        // Diamond arrowheads
        ctx.fillStyle = '#f5d986';
        ctx.beginPath();
        ctx.arc(c + Math.cos(a) * 158, c + Math.sin(a) * 158, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rim studs
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.fillStyle = '#ffe59c';
        ctx.beginPath();
        ctx.arc(c + Math.cos(a) * 214, c + Math.sin(a) * 214, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Realistic battle notches and steel gouges
      ctx.strokeStyle = 'rgba(224, 216, 200, 0.34)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 24; i++) {
        const x1 = 48 + rand() * (size - 96);
        const y1 = 48 + rand() * (size - 96);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + (rand() - 0.5) * 65, y1 + (rand() - 0.5) * 65);
        ctx.stroke();
      }
    },
    { srgb: true, maxAniso },
  );
}

function createSkinAlbedoTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'skinAlbedo:256',
    256,
    256,
    (ctx, size) => {
      const rand = makeRng(2107);
      const grad = ctx.createRadialGradient(
        size * 0.5,
        size * 0.48,
        14,
        size * 0.5,
        size * 0.5,
        size * 0.62,
      );
      grad.addColorStop(0, '#cca080');
      grad.addColorStop(0.62, '#b68465');
      grad.addColorStop(1, '#8c5d45');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Warm sub-dermal flush along cheeks & brow
      const cheek = ctx.createRadialGradient(size * 0.5, size * 0.52, 8, size * 0.5, size * 0.52, size * 0.34);
      cheek.addColorStop(0, 'rgba(196, 98, 82, 0.14)');
      cheek.addColorStop(1, 'rgba(196, 98, 82, 0)');
      ctx.fillStyle = cheek;
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 460; i++) {
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(90, 42, 24, 0.045)' : 'rgba(232, 186, 152, 0.045)';
        ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 3, 2 + rand() * 2);
      }
    },
    { srgb: true, maxAniso },
  );
}

function createEyeIrisTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'eyeIris:128',
    128,
    128,
    (ctx, size) => {
      const c = size * 0.5;
      ctx.fillStyle = '#0c141b';
      ctx.fillRect(0, 0, size, size);

      const irisGrad = ctx.createRadialGradient(c, c, 8, c, c, size * 0.46);
      irisGrad.addColorStop(0, '#121920');
      irisGrad.addColorStop(0.28, '#284a5f');
      irisGrad.addColorStop(0.74, '#517e94');
      irisGrad.addColorStop(0.92, '#1d3340');
      irisGrad.addColorStop(1, '#0b141a');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(c, c, size * 0.46, 0, Math.PI * 2);
      ctx.fill();

      // Golden-amber collarette ring around pupil
      ctx.strokeStyle = 'rgba(210, 178, 112, 0.32)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(c, c, size * 0.22, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(182, 224, 242, 0.30)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a) * 14, c + Math.sin(a) * 14);
        ctx.lineTo(c + Math.cos(a) * 49, c + Math.sin(a) * 49);
        ctx.stroke();
      }

      ctx.fillStyle = '#07090b';
      ctx.beginPath();
      ctx.arc(c, c, size * 0.17, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(248, 252, 255, 0.84)';
      ctx.beginPath();
      ctx.arc(c - size * 0.12, c - size * 0.12, size * 0.06, 0, Math.PI * 2);
      ctx.fill();
    },
    { srgb: true, maxAniso },
  );
}

function createHeroFaceTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'heroFace:256',
    256,
    256,
    (ctx, size) => {
      // Тёплая детализированная кожа героя со скулами и шрамом
      const skinGrad = ctx.createRadialGradient(
        size * 0.5,
        size * 0.45,
        16,
        size * 0.5,
        size * 0.5,
        size * 0.6,
      );
      skinGrad.addColorStop(0, '#d2a181');
      skinGrad.addColorStop(0.65, '#ba8868');
      skinGrad.addColorStop(1, '#8c5d45');
      ctx.fillStyle = skinGrad;
      ctx.fillRect(0, 0, size, size);

      ctx.fillStyle = 'rgba(84, 42, 26, 0.25)';
      ctx.fillRect(0, size * 0.34, size, 16);
      ctx.fillRect(size * 0.2, size * 0.55, size * 0.16, 18);
      ctx.fillRect(size * 0.64, size * 0.55, size * 0.16, 18);

      ctx.fillStyle = 'rgba(34, 28, 25, 0.42)';
      ctx.fillRect(size * 0.28, size * 0.44, 34, 9);
      ctx.fillRect(size * 0.58, size * 0.44, 34, 9);

      ctx.strokeStyle = 'rgba(155, 58, 52, 0.72)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(size * 0.31, size * 0.36);
      ctx.lineTo(size * 0.39, size * 0.62);
      ctx.stroke();
    },
    { srgb: true, maxAniso },
  );
}

function createVedunyaRobeTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'vedunyaRobe:512',
    512,
    512,
    (ctx, size) => {
      const rand = makeRng(5120);

      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#14291d');
      grad.addColorStop(0.55, '#1b3827');
      grad.addColorStop(1, '#0e1e15');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 320; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(10, 20, 14, 0.09)' : 'rgba(65, 130, 96, 0.06)';
        ctx.fillRect(rand() * size, 0, 2 + rand() * 3, size);
      }

      // Gold & Frost-Cyan Slavic Vyshyvanka hem embroidery & lunar diamonds
      ctx.strokeStyle = '#d9aa4b';
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, size - 28, size - 28);

      const hemY = size - 54;
      ctx.lineWidth = 3;
      for (let x = 36; x <= size - 36; x += 40) {
        ctx.strokeStyle = '#e5bc5b';
        ctx.fillStyle = '#33889e';
        ctx.beginPath();
        ctx.moveTo(x, hemY - 16);
        ctx.lineTo(x + 15, hemY);
        ctx.lineTo(x, hemY + 16);
        ctx.lineTo(x - 15, hemY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#a4e8ff';
        ctx.beginPath();
        ctx.arc(x, hemY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vertical chest embroidery strip
      for (let y = 32; y < size - 80; y += 32) {
        ctx.strokeStyle = 'rgba(229, 188, 91, 0.85)';
        ctx.beginPath();
        ctx.moveTo(size * 0.5 - 12, y);
        ctx.lineTo(size * 0.5, y + 12);
        ctx.lineTo(size * 0.5 + 12, y);
        ctx.stroke();
      }
    },
    { srgb: true, maxAniso },
  );
}

function createVedunyaFaceTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'vedunyaFace:256',
    256,
    256,
    (ctx, size) => {
      const grad = ctx.createRadialGradient(
        size * 0.5,
        size * 0.45,
        14,
        size * 0.5,
        size * 0.5,
        size * 0.58,
      );
      grad.addColorStop(0, '#ead0be');
      grad.addColorStop(0.68, '#d4b39c');
      grad.addColorStop(1, '#a3826d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      ctx.fillStyle = 'rgba(196, 102, 92, 0.24)';
      ctx.beginPath();
      ctx.ellipse(size * 0.32, size * 0.56, 18, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(size * 0.68, size * 0.56, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(92, 206, 236, 0.72)';
      ctx.lineWidth = 2.6;
      for (const sx of [-1, 1]) {
        const cx = size * 0.5 + sx * 42;
        ctx.beginPath();
        ctx.moveTo(cx, size * 0.52);
        ctx.lineTo(cx + sx * 10, size * 0.64);
        ctx.stroke();
      }
    },
    { srgb: true, maxAniso },
  );
}

function createVolkhvRobeTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'volkhvRobe:512',
    512,
    512,
    (ctx, size) => {
      ctx.fillStyle = '#c4b89f';
      ctx.fillRect(0, 0, size, size);

      // Homespun linen weave + crimson-gold Rod sun-cross stole
      ctx.fillStyle = '#6c1814';
      ctx.fillRect(size * 0.42, 0, size * 0.16, size);
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 5;
      ctx.strokeRect(size * 0.42, 0, size * 0.16, size);

      ctx.fillStyle = '#6c1814';
      ctx.fillRect(0, size - 78, size, 48);
      ctx.strokeStyle = '#e8bf60';
      ctx.lineWidth = 3;
      for (let x = 28; x < size; x += 48) {
        ctx.beginPath();
        ctx.arc(x, size - 54, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    { srgb: true, maxAniso },
  );
}

function createNavArmorTexture(maxAniso: number): THREE.Texture {
  return buildCachedProceduralTexture(
    'navArmor:256',
    256,
    256,
    (ctx, size) => {
      const rand = makeRng(6661);

      ctx.fillStyle = '#1b2123';
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 65; i++) {
        ctx.strokeStyle = rand() > 0.4 ? 'rgba(10, 12, 14, 0.7)' : 'rgba(62, 74, 80, 0.4)';
        ctx.lineWidth = 1.5 + rand() * 2;
        const x = rand() * size;
        const y = rand() * size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 44, y + (rand() - 0.5) * 44);
        ctx.stroke();
      }

      // Etched emerald Nav curse veins
      ctx.strokeStyle = 'rgba(34, 210, 108, 0.55)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 8; i++) {
        const y = 24 + i * 28;
        ctx.beginPath();
        ctx.moveTo(20, y);
        ctx.lineTo(size * 0.5, y + (i % 2 === 0 ? 12 : -12));
        ctx.lineTo(size - 20, y);
        ctx.stroke();
      }
    },
    { srgb: true, maxAniso },
  );
}

export function loadGameTextures(
  renderer: THREE.WebGLRenderer,
  onProgress?: (percent: number, stage: string) => void,
): GameTextureSet {
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const ktx2 = new Ktx2TexturePipeline(renderer);

  onProgress?.(14, 'textures_pbr');

  const configureColor = (url: string, repeatX: number, repeatY: number): THREE.Texture => {
    const tex = loader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    return tex;
  };

  const earthMap = configureColor('/src/assets/images/tex_slavic_earth_1795393097826.jpg', 18, 18);
  const earthPbr = createPbrMapsFromHeight(256, 101, 'earth', 2.6, 0.74, 0.98, 18, 18, maxAniso);

  onProgress?.(24, 'textures_pbr');

  const timberMap = configureColor('/src/assets/images/tex_dark_timber_1795393098578.jpg', 2, 2);
  const timberPbr = createPbrMapsFromHeight(128, 202, 'timber', 3.2, 0.66, 0.95, 2, 2, maxAniso);

  const stoneMap = configureColor('/src/assets/images/tex_mossy_stone_1795393098707.jpg', 2, 2);
  const stonePbr = createPbrMapsFromHeight(128, 303, 'stone', 3.5, 0.62, 0.96, 2, 2, maxAniso);

  onProgress?.(36, 'textures_pbr');

  const metalPbr = createPbrMapsFromHeight(128, 404, 'metal', 2.6, 0.16, 0.5, 2, 2, maxAniso);
  const clothPbr = createPbrMapsFromHeight(128, 505, 'cloth', 2.4, 0.78, 0.98, 3, 3, maxAniso);
  const barkPbr = createPbrMapsFromHeight(128, 606, 'bark', 3.4, 0.78, 0.98, 2, 2, maxAniso);
  const mailPbr = createPbrMapsFromHeight(256, 707, 'mail', 3.8, 0.2, 0.68, 3, 3, maxAniso);
  const lamellarPbr = createPbrMapsFromHeight(256, 808, 'lamellar', 3.6, 0.18, 0.56, 2, 2, maxAniso);

  onProgress?.(46, 'textures_pbr');

  const wolfFurPbr = createPbrMapsFromHeight(128, 909, 'wolffur', 3.5, 0.78, 0.99, 2, 2, maxAniso);
  const damascusPbr = createPbrMapsFromHeight(256, 1010, 'damascus', 2.9, 0.14, 0.44, 2, 2, maxAniso);
  const brigandinePbr = createPbrMapsFromHeight(128, 1111, 'brigandine', 3.2, 0.34, 0.78, 2, 2, maxAniso);
  const chitinPbr = createPbrMapsFromHeight(128, 1212, 'chitin', 3.6, 0.58, 0.92, 2, 2, maxAniso);

  onProgress?.(54, 'textures_pbr');

  const skinAlbedoMap = createSkinAlbedoTexture(maxAniso);
  const eyeIrisMap = createEyeIrisTexture(maxAniso);
  const cloakEmbroideredMap = createEmbroideredCloakMap(maxAniso);
  const vedunyaRobeMap = createVedunyaRobeTexture(maxAniso);
  const vedunyaFaceMap = createVedunyaFaceTexture(maxAniso);
  const volkhvRobeMap = createVolkhvRobeTexture(maxAniso);
  const navArmorMap = createNavArmorTexture(maxAniso);
  const heroShieldMap = createHeroShieldTexture(maxAniso);
  const heroFaceMap = createHeroFaceTexture(maxAniso);
  const shieldMap = createSlavicShieldTexture(maxAniso);
  const windowMap = createWindowMap(maxAniso);
  const courtyardDecalTex = createCourtyardDecalTexture(maxAniso);
  const cursedDecalTex = createCursedDecalTexture(maxAniso);
  const mistTex = createMistTexture();
  const contactShadowTex = createContactShadowTexture();
  const selectionRingTex = createSelectionRingTexture();

  onProgress?.(64, 'textures_pbr');

  return {
    earthMap,
    earthNormal: earthPbr.normal,
    earthRoughness: earthPbr.roughness,
    timberMap,
    timberNormal: timberPbr.normal,
    timberRoughness: timberPbr.roughness,
    stoneMap,
    stoneNormal: stonePbr.normal,
    stoneRoughness: stonePbr.roughness,
    metalNormal: metalPbr.normal,
    metalRoughness: metalPbr.roughness,
    clothNormal: clothPbr.normal,
    clothRoughness: clothPbr.roughness,
    barkNormal: barkPbr.normal,
    barkRoughness: barkPbr.roughness,
    mailNormal: mailPbr.normal,
    mailRoughness: mailPbr.roughness,
    lamellarNormal: lamellarPbr.normal,
    lamellarRoughness: lamellarPbr.roughness,
    wolfFurNormal: wolfFurPbr.normal,
    wolfFurRoughness: wolfFurPbr.roughness,
    damascusNormal: damascusPbr.normal,
    damascusRoughness: damascusPbr.roughness,
    brigandineNormal: brigandinePbr.normal,
    brigandineRoughness: brigandinePbr.roughness,
    chitinNormal: chitinPbr.normal,
    chitinRoughness: chitinPbr.roughness,
    skinAlbedoMap,
    eyeIrisMap,
    cloakEmbroideredMap,
    vedunyaRobeMap,
    vedunyaFaceMap,
    volkhvRobeMap,
    navArmorMap,
    heroShieldMap,
    heroFaceMap,
    shieldMap,
    windowMap,
    courtyardDecalTex,
    cursedDecalTex,
    mistTex,
    contactShadowTex,
    selectionRingTex,
    bindKtx2Slot: (slotKey, material, opts) => {
      ktx2.bindMaterialSlot(slotKey, material, { maxAniso, ...opts });
    },
    getKtx2Stats: () => ktx2.getLoadStats(),
    dispose: () => {
      earthMap.dispose();
      earthPbr.normal.dispose();
      earthPbr.roughness.dispose();
      timberMap.dispose();
      timberPbr.normal.dispose();
      timberPbr.roughness.dispose();
      stoneMap.dispose();
      stonePbr.normal.dispose();
      stonePbr.roughness.dispose();
      metalPbr.normal.dispose();
      metalPbr.roughness.dispose();
      clothPbr.normal.dispose();
      clothPbr.roughness.dispose();
      barkPbr.normal.dispose();
      barkPbr.roughness.dispose();
      mailPbr.normal.dispose();
      mailPbr.roughness.dispose();
      lamellarPbr.normal.dispose();
      lamellarPbr.roughness.dispose();
      wolfFurPbr.normal.dispose();
      wolfFurPbr.roughness.dispose();
      damascusPbr.normal.dispose();
      damascusPbr.roughness.dispose();
      brigandinePbr.normal.dispose();
      brigandinePbr.roughness.dispose();
      chitinPbr.normal.dispose();
      chitinPbr.roughness.dispose();
      skinAlbedoMap.dispose();
      eyeIrisMap.dispose();
      cloakEmbroideredMap.dispose();
      vedunyaRobeMap.dispose();
      vedunyaFaceMap.dispose();
      volkhvRobeMap.dispose();
      navArmorMap.dispose();
      heroShieldMap.dispose();
      heroFaceMap.dispose();
      shieldMap.dispose();
      windowMap.dispose();
      courtyardDecalTex.dispose();
      cursedDecalTex.dispose();
      mistTex.dispose();
      contactShadowTex.dispose();
      selectionRingTex.dispose();
      ktx2.dispose();
    },
  };
}
