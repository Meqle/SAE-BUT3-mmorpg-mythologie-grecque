// mer de l'Agora en pixel art, sans IA : degrade de profondeur calcule depuis la distance au rivage,
// bandes de bleu fondues par tramage (Bayer 4x4), fond de sable visible sous l'eau claire,
// puis couches animees pre-rendues (ressac, lignes d'ecume, sable mouille, caustiques) le long des cotes.
import { Texture } from 'pixi.js';

type Rect = { x: number; y: number; w: number; h: number };

export const SEA_FRAMES = 6;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

// bandes : turquoise pres du sable -> bleu profond au large
const BANDS = [0x6fd3d6, 0x3fb8c4, 0x2a8fa6, 0x2a66a8, 0x1d4f8f, 0x163b73].map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]);
const LIMITS = [16, 44, 96, 170, 280]; // distance au rivage (px) des changements de bande
const ALPHA = [0.5, 0.74, 0.93, 1, 1, 1]; // l'eau peu profonde laisse voir le fond
const BLEND = 16; // largeur de tramage entre deux bandes

function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// bruit doux (valeurs aleatoires sur une grille, interpolees)
function makeNoise(cell: number) {
  return (x: number, y: number) => {
    const gx = Math.floor(x / cell);
    const gy = Math.floor(y / cell);
    const fx = x / cell - gx;
    const fy = y / cell - gy;
    const a = hash(gx, gy);
    const b = hash(gx + 1, gy);
    const c = hash(gx, gy + 1);
    const d = hash(gx + 1, gy + 1);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

function imageData(src: CanvasImageSource, w: number, h: number): Uint8ClampedArray {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, 0);
  return g.getImageData(0, 0, w, h).data;
}

// distance de chanfrein (passes avant / arriere) : 0 sur les cellules "source"
function chamfer(src: Uint8Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = src[i] ? 0 : 1e9;
  const D = 1.414;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + 1);
      if (y > 0) {
        v = Math.min(v, d[i - w] + 1);
        if (x > 0) v = Math.min(v, d[i - w - 1] + D);
        if (x < w - 1) v = Math.min(v, d[i - w + 1] + D);
      }
      d[i] = v;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i];
      if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < h - 1) {
        v = Math.min(v, d[i + w] + 1);
        if (x < w - 1) v = Math.min(v, d[i + w + 1] + D);
        if (x > 0) v = Math.min(v, d[i + w - 1] + D);
      }
      d[i] = v;
    }
  }
  return d;
}

export interface SeaOptions {
  W: number; // taille du canvas (monde + marges)
  H: number;
  margin: number;
  traceWater: (ctx: CanvasRenderingContext2D) => void; // contour de l'eau (rempli ensuite)
  land: Rect[]; // terre posee sur l'eau (rectangles)
  landSprites: { tex: Texture; x: number; y: number; flip?: boolean }[]; // silhouettes posees sur l'eau (falaises, rochers, phare, quai) : pose par le pied
  hulls: { x: number; y: number; rx: number; ry: number }[]; // ombre sombre sous les coques
  shadows: Rect[]; // ombre portee des falaises sur l'eau
  sand: Texture;
  shallowTile: Texture;
  deepTile: Texture;
  strips: Rect[]; // bandes cotieres animees (coordonnees du monde)
}

export interface Sea {
  base: Texture;
  strips: { x: number; y: number; frames: Texture[] }[];
  depthAt: (x: number, y: number) => number; // distance au rivage (px), -1 sur la terre
}

export function buildSea(o: SeaOptions): Sea {
  const { W, H, margin } = o;
  const W2 = Math.ceil(W / 2);
  const H2 = Math.ceil(H / 2);

  // masque de l'eau a demi-resolution
  const mc = document.createElement('canvas');
  mc.width = W2;
  mc.height = H2;
  const mg = mc.getContext('2d')!;
  mg.scale(0.5, 0.5);
  mg.translate(margin, margin);
  mg.fillStyle = '#ffffff';
  o.traceWater(mg);
  mg.fillStyle = '#000000';
  for (const r of o.land) mg.fillRect(r.x, r.y, r.w, r.h);
  // la silhouette exacte des sprites poses dans l'eau devient de la terre (l'ecume suit leur contour)
  mg.globalCompositeOperation = 'destination-out';
  for (const l of o.landSprites) {
    const w = l.tex.width;
    const h = l.tex.height;
    mg.save();
    mg.translate(l.x, l.y);
    if (l.flip) mg.scale(-1, 1);
    mg.drawImage(l.tex.source.resource as CanvasImageSource, -w / 2, -h);
    mg.restore();
  }
  mg.globalCompositeOperation = 'source-over';
  const md = mg.getImageData(0, 0, W2, H2).data;
  const water = new Uint8Array(W2 * H2);
  const landM = new Uint8Array(W2 * H2);
  for (let i = 0; i < water.length; i++) {
    water[i] = md[i * 4] > 127 ? 1 : 0;
    landM[i] = 1 - water[i];
  }
  const dw = chamfer(landM, W2, H2); // dans l'eau : distance a la terre
  const dl = chamfer(water, W2, H2); // sur la terre : distance a l'eau
  const cell = (x: number, y: number) => Math.min(H2 - 1, Math.max(0, y >> 1)) * W2 + Math.min(W2 - 1, Math.max(0, x >> 1));

  const noise = makeNoise(18);
  const noise2 = makeNoise(7);
  const sand = imageData(o.sand.source.resource as CanvasImageSource, o.sand.width, o.sand.height);
  const sw = o.sand.width;
  const sh = o.sand.height;
  const shal = imageData(o.shallowTile.source.resource as CanvasImageSource, o.shallowTile.width, o.shallowTile.height);
  const deep = imageData(o.deepTile.source.resource as CanvasImageSource, o.deepTile.width, o.deepTile.height);
  const lum = (d: Uint8ClampedArray, i: number) => (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15);
  const meanLum = (d: Uint8ClampedArray) => {
    let t = 0;
    for (let i = 0; i < d.length; i += 4) t += lum(d, i);
    return t / (d.length / 4);
  };
  const mShal = meanLum(shal);
  const mDeep = meanLum(deep);

  // --- couche de base (une fois) ---
  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bg = bc.getContext('2d')!;
  const img = bg.createImageData(W, H);
  const out = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ci = cell(x, y);
      if (!water[ci]) continue;
      const d = dw[ci] * 2 + (noise(x, y) - 0.5) * 30;
      // bande avec tramage ordonne dans la zone de transition
      let b = LIMITS.length;
      for (let k = 0; k < LIMITS.length; k++) {
        if (d < LIMITS[k]) {
          b = k;
          break;
        }
      }
      if (b < LIMITS.length) {
        const f = (d - (LIMITS[b] - BLEND)) / BLEND;
        if (f > 0 && f > bayer(x, y)) b++;
      }
      const col = BANDS[b];
      // texture de vaguelettes reprise des tuiles d'eau
      const tile = b <= 2 ? shal : deep;
      const tw = 160;
      const ti = ((y % tw) * tw + (x % tw)) * 4;
      const dv = (lum(tile, ti) - (b <= 2 ? mShal : mDeep)) * 0.42;
      let r = col[0] + dv;
      let g = col[1] + dv;
      let bl = col[2] + dv;
      const a = ALPHA[b];
      if (a < 1) {
        // fond de sable vu a travers l'eau, avec galets et algues immerges
        const si = ((y % sh) * sw + (x % sw)) * 4;
        let sr = sand[si];
        let sg = sand[si + 1];
        let sb = sand[si + 2];
        const gx = Math.floor(x / 22);
        const gy = Math.floor(y / 22);
        const h = hash(gx, gy);
        if (h < 0.09) {
          const cx = gx * 22 + 11 + (hash(gx + 7, gy) - 0.5) * 10;
          const cy = gy * 22 + 11 + (hash(gx, gy + 7) - 0.5) * 10;
          const rr = 2 + h * 30;
          const q = (x - cx) * (x - cx) + (y - cy) * (y - cy) * 1.6;
          if (q < rr * rr) {
            const algae = h < 0.035;
            sr = algae ? 70 : 120;
            sg = algae ? 120 : 112;
            sb = algae ? 60 : 98;
          }
        }
        r = sr * (1 - a) + r * a;
        g = sg * (1 - a) + g * a;
        bl = sb * (1 - a) + bl * a;
      }
      const oi = (y * W + x) * 4;
      out[oi] = r;
      out[oi + 1] = g;
      out[oi + 2] = bl;
      out[oi + 3] = 255;
    }
  }
  bg.putImageData(img, 0, 0);
  bg.translate(margin, margin);
  // ombre sombre sous les coques et au pied des falaises
  bg.fillStyle = 'rgba(8, 26, 58, 0.38)';
  for (const h of o.hulls) {
    bg.beginPath();
    bg.ellipse(h.x, h.y, h.rx, h.ry, 0, 0, Math.PI * 2);
    bg.fill();
  }
  for (const s of o.shadows) {
    bg.fillStyle = 'rgba(8, 26, 58, 0.34)';
    bg.fillRect(s.x, s.y, s.w, s.h * 0.5);
    bg.fillStyle = 'rgba(8, 26, 58, 0.18)';
    bg.fillRect(s.x, s.y + s.h * 0.5, s.w, s.h * 0.5);
  }
  const base = Texture.from(bc);
  base.source.scaleMode = 'nearest';

  // --- bandes cotieres animees : ressac (lignes d'ecume qui avancent puis se retirent), sable mouille, caustiques ---
  const strips = o.strips.map((s) => {
    const w = Math.ceil(s.w);
    const h = Math.ceil(s.h);
    const frames: Texture[] = [];
    for (let f = 0; f < SEA_FRAMES; f++) {
      const ph = (f / SEA_FRAMES) * Math.PI * 2;
      const surge = 0.5 - 0.5 * Math.cos(ph); // 0 -> 1 -> 0
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      const im = g.createImageData(w, h);
      const px = im.data;
      for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) {
          const x = Math.round(s.x + xx) + margin;
          const y = Math.round(s.y + yy) + margin;
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const ci = cell(x, y);
          const oi = (yy * w + xx) * 4;
          if (water[ci]) {
            const d = dw[ci] * 2 + (noise2(x, y) - 0.5) * 3;
            if (d > 80) continue;
            let a = 0;
            // lignes d'ecume paralleles au rivage
            for (let k = 0; k < 3; k++) {
              const L = 2 + surge * 9 + k * 12 + k * k * 3;
              const width = k === 0 ? 1.4 : 0.9;
              if (Math.abs(d - L) < width && noise2(x + k * 31, y) > 0.22 + k * 0.12) a = Math.max(a, [235, 175, 120][k]);
            }
            // reseau de caustiques qui glisse dans l'eau claire
            if (!a && d < 60) {
              const t = ph;
              const v = Math.sin(x * 0.1 + Math.sin(y * 0.06 + t) * 2.2) + Math.sin(y * 0.12 + Math.sin(x * 0.05 - t) * 2.2);
              if (Math.abs(v) < 0.2 && bayer(x, y) < (1 - d / 60) * 0.9) a = 95;
            }
            if (a) {
              px[oi] = 240;
              px[oi + 1] = 252;
              px[oi + 2] = 255;
              px[oi + 3] = a;
            }
          } else {
            // sable mouille qui suit le ressac, avec un liseré d'ecume quand la vague se retire
            const dd = dl[ci] * 2;
            const wet = 2 + surge * 9;
            if (dd < wet + 1 && Math.abs(dd - wet) < 1 && noise2(x, y) > 0.3) {
              px[oi] = 240;
              px[oi + 1] = 250;
              px[oi + 2] = 255;
              px[oi + 3] = 150;
            } else if (dd < wet) {
              px[oi] = 70;
              px[oi + 1] = 48;
              px[oi + 2] = 26;
              px[oi + 3] = 70;
            }
          }
        }
      }
      g.putImageData(im, 0, 0);
      const t = Texture.from(c);
      t.source.scaleMode = 'nearest';
      frames.push(t);
    }
    return { x: s.x, y: s.y, frames };
  });

  return {
    base,
    strips,
    depthAt: (x, y) => {
      const ci = cell(Math.round(x) + margin, Math.round(y) + margin);
      return water[ci] ? dw[ci] * 2 : -1;
    }
  };
}
