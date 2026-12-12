// cite de l'Agora en pixel art : sol peint une fois dans une texture (tuiles MYTHOS),
// decor en sprites tries par y avec les acteurs (le joueur passe derriere les maisons).
// Finitions du sol dessinees a la peinture : bordures de pierres taillees, trottoirs et caniveaux,
// touffes d'herbe qui debordent, sable mouille. L'eau (mer, ecume) est animee a part, sans repeindre le sol.
import { Container, Graphics, Rectangle, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import { buildSea, SEA_FRAMES } from './agoraWater';
import type { ZoneDefinition, ZonePortal } from '../../data/zones';
import { placeLayer, View } from '../../camera';
import type { Scene } from '../index';
import { COLORS } from '../palette';
import { decorTexture, getVillagerFrames, solTexture, type VillagerAccessory } from '../../assets/mythos';
import { templeTexture } from '../../assets/temple';
import { TEMPLE_PORTAL } from '../../data/zones';
import { DECOR_SIZES } from '../../data/mythosSizes';
import {
  AGORA_GROUND,
  AGORA_H,
  AGORA_PROPS,
  AGORA_STAMPS,
  AGORA_VILLAGERS,
  AgoraVillager,
  AGORA_W,
  GroundLayer,
  GroundShape,
  isFlatProp,
  isWaterProp,
  QUAY_X,
  QUAY_Y0,
  SEA_Y
} from '../../data/agoraLayout';

const MARGIN = 200; // sol peint au-dela des bords de la carte (marge de camera)
type Pt = [number, number];

// bruit doux et reproductible pour des bords irreguliers
const wave = (t: number, seed: number) => Math.sin(t * 0.021 + seed) * 0.55 + Math.sin(t * 0.057 + seed * 2.3) * 0.3 + Math.sin(t * 0.13 + seed * 4.1) * 0.15;

function seeded(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// points du contour d'une forme fermee (rectangle / polygone ondules, cercle)
function outline(shape: GroundShape, grow: number, wobble: number, seed: number): Pt[] {
  if (shape.kind === 'circle') {
    const n = Math.max(24, Math.round((shape.r * Math.PI * 2) / 8));
    return Array.from({ length: n }, (_, i): Pt => {
      const a = (i / n) * Math.PI * 2;
      return [shape.cx + Math.cos(a) * (shape.r + grow), shape.cy + Math.sin(a) * (shape.r + grow)];
    });
  }
  if (shape.kind === 'rect') {
    const x0 = shape.x - grow;
    const y0 = shape.y - grow;
    const x1 = shape.x + shape.w + grow;
    const y1 = shape.y + shape.h + grow;
    if (!wobble) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const step = 12;
    const pts: Pt[] = [];
    for (let x = x0; x < x1; x += step) pts.push([x, y0 + wave(x, seed) * wobble]);
    for (let y = y0; y < y1; y += step) pts.push([x1 + wave(y, seed + 1) * wobble, y]);
    for (let x = x1; x > x0; x -= step) pts.push([x, y1 + wave(x, seed + 2) * wobble]);
    for (let y = y1; y > y0; y -= step) pts.push([x0 + wave(y, seed + 3) * wobble, y]);
    return pts;
  }
  if (shape.kind === 'poly') {
    const p = shape.pts;
    const cx = p.reduce((t, q) => t + q[0], 0) / p.length;
    const cy = p.reduce((t, q) => t + q[1], 0) / p.length;
    const pts: Pt[] = [];
    for (let i = 0; i < p.length; i++) {
      const [ax, ay] = p[i];
      const [bx, by] = p[(i + 1) % p.length];
      const steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 12));
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        let x = ax + (bx - ax) * t;
        let y = ay + (by - ay) * t;
        const d = Math.hypot(x - cx, y - cy) || 1;
        const off = grow + (wobble ? wave(x + y, seed) * wobble : 0);
        x += ((x - cx) / d) * off;
        y += ((y - cy) / d) * off;
        pts.push([x, y]);
      }
    }
    return pts;
  }
  return [];
}

// points le long d'une rue (meme courbe lissee que la peinture : quadratiques entre les milieux)
function streetPoints(shape: Extract<GroundShape, { kind: 'path' }>): Pt[] {
  const p = shape.pts;
  const out: Pt[] = [];
  const quad = (a: Pt, c: Pt, b: Pt) => {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(b[0] - c[0], b[1] - c[1]);
    const n = Math.max(2, Math.round(len / 6));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      out.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]);
    }
  };
  let start: Pt = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const mid: Pt = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    quad(start, p[i], mid);
    start = mid;
  }
  const last = p[p.length - 1];
  quad(start, [(start[0] + last[0]) / 2, (start[1] + last[1]) / 2], last);
  out.push(last);
  return out;
}

function tracePts(ctx: CanvasRenderingContext2D, pts: Pt[], closed: boolean): void {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  if (closed) ctx.closePath();
}

function traceShape(ctx: CanvasRenderingContext2D, shape: GroundShape, grow: number, wobble: number, seed: number): void {
  if (shape.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(shape.cx, shape.cy, shape.r + grow, 0, Math.PI * 2);
    return;
  }
  if (shape.kind === 'path') {
    tracePts(ctx, streetPoints(shape), false);
    return;
  }
  tracePts(ctx, outline(shape, grow, wobble, seed), true);
}

function imageOf(tex: Texture): CanvasImageSource {
  return tex.source.resource as CanvasImageSource;
}

// --- petits elements dessines pixel par pixel -----------------------------
const GRASS = ['#3f6a22', '#55862c', '#6f9a3a', '#8cb94a'];
// touffe d'herbe : quelques brins de 1 px de large, base sombre
function tuft(ctx: CanvasRenderingContext2D, x: number, y: number, r: () => number): void {
  const bx = Math.round(x);
  const by = Math.round(y);
  const blades = 3 + Math.floor(r() * 3);
  for (let b = 0; b < blades; b++) {
    const h = 2 + Math.floor(r() * 4);
    const dx = b - Math.floor(blades / 2);
    ctx.fillStyle = GRASS[1 + Math.floor(r() * 3)];
    ctx.fillRect(bx + dx, by - h, 1, h);
  }
  ctx.fillStyle = GRASS[0];
  ctx.fillRect(bx - Math.floor(blades / 2), by, blades, 1);
}

// normale vers l'exterieur pour chaque point d'un contour ferme (teste de quel cote est l'interieur)
function outwardNormals(ctx: CanvasRenderingContext2D, pts: Pt[]): Pt[] {
  tracePts(ctx, pts, true);
  return pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let nx = -(q[1] - p[1]) / len;
    let ny = (q[0] - p[0]) / len;
    if (ctx.isPointInPath(p[0] + nx * 4 + MARGIN, p[1] + ny * 4 + MARGIN)) {
      nx = -nx;
      ny = -ny;
    }
    return [nx, ny];
  });
}

// touffes le long d'un contour, decalees vers l'exterieur (side = 1) ou l'interieur (side = -1)
function tuftsAlong(ctx: CanvasRenderingContext2D, pts: Pt[], side: 1 | -1, density: number, r: () => number): void {
  const normals = outwardNormals(ctx, pts);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const steps = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5));
    for (let k = 0; k < steps; k++) {
      if (r() > density) continue;
      const t = k / steps;
      const off = side * (r() * 4 - 0.5);
      tuft(ctx, p[0] + (q[0] - p[0]) * t + normals[i][0] * off, p[1] + (q[1] - p[1]) * t + normals[i][1] * off + 2, r);
    }
  });
}

// bordure de pierres taillees : ligne d'ombre (bas-droite), pierres claires avec joints, surlignage (haut-gauche)
function curbStroke(ctx: CanvasRenderingContext2D, trace: () => void, width: number): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.translate(1, 2);
  trace();
  ctx.strokeStyle = 'rgba(38, 26, 16, 0.55)';
  ctx.lineWidth = width + 1;
  ctx.stroke();
  ctx.translate(-1, -2);
  trace();
  ctx.strokeStyle = '#cdbd9c';
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.setLineDash([1, 9]);
  ctx.strokeStyle = '#7a6b55';
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.translate(-1, -1);
  trace();
  ctx.strokeStyle = 'rgba(250, 243, 226, 0.75)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

// peint tout le sol de la cite dans un canvas, puis en fait une texture nette
// (les zones d'eau sont decoupees : l'eau animee est dessous)
function paintGround(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = AGORA_W + MARGIN * 2;
  canvas.height = AGORA_H + MARGIN * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(MARGIN, MARGIN);

  const patterns = new Map<string, CanvasPattern>();
  const pattern = (tile: GroundLayer['tile']) => {
    let p = patterns.get(tile);
    if (!p) {
      p = ctx.createPattern(imageOf(solTexture(tile)), 'repeat')!;
      patterns.set(tile, p);
    }
    return p;
  };

  const paintLayer = (layer: GroundLayer, i: number) => {
    const seed = i * 7.31;
    const r = seeded(i + 1);
    const wob = layer.wobble ?? 0;
    const shape = layer.shape;

    if (shape.kind === 'path') {
      const w = shape.w;
      const trace = () => traceShape(ctx, shape, 0, 0, seed);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (layer.trim === 'street') {
        // trottoir de pierres claires + caniveau sombre le long de la chaussee
        curbStroke(ctx, trace, w + 8);
        trace();
        ctx.strokeStyle = '#6a5c4a';
        ctx.lineWidth = w + 2;
        ctx.stroke();
      } else if (layer.trim === 'dirt') {
        trace();
        ctx.strokeStyle = '#7d5230';
        ctx.lineWidth = w + 4;
        ctx.stroke();
      }
      trace();
      ctx.strokeStyle = pattern(layer.tile);
      ctx.lineWidth = w;
      ctx.stroke();
      if (layer.tint) {
        ctx.strokeStyle = layer.tint;
        ctx.stroke();
      }
      if (layer.trim === 'dirt') {
        // cailloux sur les bords du chemin
        const pts = streetPoints(shape);
        for (let k = 0; k < pts.length; k += 2) {
          if (r() > 0.45) continue;
          const [x, y] = pts[k];
          const a = r() * Math.PI * 2;
          const d = w / 2 - 2 - r() * 6;
          ctx.fillStyle = r() < 0.5 ? '#a89c88' : '#6b5f50';
          ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 2, 1);
        }
      }
      return;
    }

    const trace = (grow = 0) => traceShape(ctx, shape, grow, wob, seed);
    if (layer.trim === 'shore') {
      // sable mouille sous le bord de l'eau
      trace();
      ctx.strokeStyle = 'rgba(122, 82, 42, 0.32)';
      ctx.lineWidth = 14;
      ctx.stroke();
    }
    if (layer.border) {
      trace(layer.border.width);
      ctx.fillStyle = pattern(layer.border.tile);
      ctx.fill();
    }
    trace();
    ctx.fillStyle = pattern(layer.tile);
    ctx.fill();
    if (layer.tint) {
      ctx.fillStyle = layer.tint;
      ctx.fill();
    }
    if (layer.edge) {
      ctx.strokeStyle = layer.edge.color;
      ctx.lineWidth = layer.edge.width;
      ctx.stroke();
    }
    const pts = shape.kind === 'circle' ? outline(shape, 0, 0, seed) : outline(shape, 0, wob, seed);
    if (layer.trim === 'curb') {
      curbStroke(ctx, () => trace(), 4);
      // bord de la ville vers la campagne : l'herbe deborde sur les pierres
      if (layer.tile === 'paves_mixtes') tuftsAlong(ctx, outline(shape, 3, wob, seed), 1, 0.55, r);
    } else if (layer.trim === 'grass') {
      // jardin sur le pave : margelle cote pave, touffes qui debordent
      curbStroke(ctx, () => trace(2), 3);
      tuftsAlong(ctx, outline(shape, 4, wob, seed), 1, 0.5, r);
    } else if (layer.trim === 'sand') {
      // limite herbe / sable : liseré de sable sombre, touffes sur le sable
      ctx.strokeStyle = '#c4935a';
      ctx.lineWidth = 2;
      trace();
      ctx.stroke();
      tuftsAlong(ctx, pts, -1, 0.5, r);
    }
  };

  AGORA_GROUND.forEach(paintLayer);

  // medaillon pose une fois, decoupe en disque avec une margelle de pierre
  for (const s of AGORA_STAMPS) {
    // decor unique rond (fond transparent), centre exactement, agrandi d'un facteur entier
    const tex = solTexture(s.tile);
    const size = tex.width * s.scale;
    const { cx, cy } = s;
    ctx.drawImage(imageOf(tex), Math.round(cx - size / 2), Math.round(cy - size / 2), size, size);
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 + 1, 0, Math.PI * 2);
    ctx.strokeStyle = '#e3c04b';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ombres douces au pied des objets (lumiere en haut a gauche : ombre vers le bas a droite)
  for (const p of AGORA_PROPS) {
    if (isFlatProp(p.k) || isWaterProp(p.k)) continue;
    const [w] = DECOR_SIZES[p.k];
    const k = p.k as string;
    if (k.startsWith('sol_')) continue;
    if (/^(mur_|quai_|rempart|falaise)/.test(k)) {
      // ombre portee au pied des murs de soutenement / remparts (bande sombre sur le niveau bas)
      ctx.fillStyle = 'rgba(30, 20, 10, 0.30)';
      ctx.fillRect(Math.round(p.x - w / 2), p.y - 2, w, 8);
      ctx.fillStyle = 'rgba(30, 20, 10, 0.16)';
      ctx.fillRect(Math.round(p.x - w / 2), p.y + 6, w, 8);
      continue;
    }
    const tree = /^(olivier|pin|citronnier|figuier|cypres)/.test(k);
    const building = /^(maison|temple|stoa|tour|appentis)/.test(k);
    const rx = tree ? (k.startsWith('cypres') ? 22 : 38) : building ? w * 0.54 : w * 0.42;
    const ry = tree ? 10 : building ? 11 : Math.max(3, Math.min(7, w * 0.12));
    ctx.fillStyle = building ? 'rgba(40, 26, 14, 0.26)' : tree ? 'rgba(30, 40, 14, 0.30)' : 'rgba(40, 26, 14, 0.22)';
    ctx.beginPath();
    ctx.ellipse(p.x + rx * 0.16, p.y - (tree ? 5 : 1), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // margelle du quai (pierres de bord, cote mer)
  const paintQuayEdge = () => {
    ctx.fillStyle = '#5b5047';
    ctx.fillRect(QUAY_X - 4, QUAY_Y0 - 30, 8, SEA_Y - QUAY_Y0 - 50);
    ctx.fillStyle = '#c9bca6';
    for (let y = QUAY_Y0 - 26; y < SEA_Y - 84; y += 18) ctx.fillRect(QUAY_X - 3, y, 6, 14);
  };

  // decoupe de l'eau (l'eau animee est sous le sol), puis on repeint le quai qui deborde sur l'eau
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000000'; // opaque : decoupe complete
  AGORA_GROUND.forEach((layer, i) => {
    if (layer.water !== 'shallow') return;
    traceShape(ctx, layer.shape, 0, layer.wobble ?? 0, i * 7.31);
    ctx.fill();
  });
  ctx.restore();
  AGORA_GROUND.forEach((layer, i) => {
    if (layer.quay) paintLayer(layer, i);
  });
  paintQuayEdge();

  const tex = Texture.from(canvas);
  tex.source.scaleMode = 'nearest';
  return tex;
}

// --- ecume animee -------------------------------------------------------------
// seuil d'alpha : pixels entiers, pas de fondu
function hardenAlpha(c: HTMLCanvasElement, rgb: [number, number, number] = [244, 251, 255], cut = 90): void {
  const g = c.getContext('2d')!;
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > cut) {
      d[i] = rgb[0];
      d[i + 1] = rgb[1];
      d[i + 2] = rgb[2];
      d[i + 3] = d[i + 3] > 200 ? 235 : 150;
    } else d[i + 3] = 0;
  }
  g.putImageData(img, 0, 0);
}

const FOAM_FRAMES = 4;

// anneau d'ecume (bateaux, phare, rochers) ou ligne d'ecume (pontons)
function foamRing(rx: number, ry: number): Texture[] {
  const frames: Texture[] = [];
  for (let f = 0; f < FOAM_FRAMES; f++) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(rx * 2 + 10);
    c.height = Math.ceil(ry * 2 + 10);
    const g = c.getContext('2d')!;
    g.beginPath();
    g.ellipse(c.width / 2, c.height / 2, rx + (f % 2), ry + (f % 2) * 0.5, 0, 0, Math.PI * 2);
    g.strokeStyle = '#ffffff';
    g.setLineDash([6, 4, 3, 6]);
    g.lineDashOffset = -f * 3;
    g.lineWidth = 2.2;
    g.stroke();
    hardenAlpha(c);
    const t = Texture.from(c);
    t.source.scaleMode = 'nearest';
    frames.push(t);
  }
  return frames;
}

function makeDoorLabel(text: string, x: number, y: number): Text {
  const label = new Text({
    text,
    resolution: 3,
    style: new TextStyle({
      fontFamily: 'Cinzel, serif',
      fontSize: 9,
      fontWeight: '700',
      fill: COLORS.gold,
      stroke: { color: COLORS.ink, width: 3, join: 'round' }
    })
  });
  label.anchor.set(0.5, 1);
  label.position.set(x, y);
  return label;
}

// marqueur de portail : lueur doree au sol + etiquette
function portalVisual(portal: ZonePortal) {
  const cx = portal.x + portal.w / 2;
  const cy = portal.y + portal.h / 2;
  const isDoor = portal.h < 40;
  const glow = new Graphics();
  glow.position.set(cx, isDoor ? portal.y + 10 : cy);
  glow.blendMode = 'add';
  if (isDoor) {
    glow.ellipse(0, 0, 20, 7).fill({ color: COLORS.gold, alpha: 0.35 });
    glow.ellipse(0, 0, 11, 4).fill({ color: COLORS.sun, alpha: 0.4 });
  } else {
    glow.ellipse(0, 0, 34, portal.h / 2).fill({ color: COLORS.gold, alpha: 0.18 });
    glow.ellipse(0, 0, 18, portal.h / 3).fill({ color: COLORS.sun, alpha: 0.18 });
  }
  const label = isDoor
    ? makeDoorLabel(portal.label, cx, portal.y - (portal.toZone === 'temple_dieux' ? 84 : 52))
    : makeDoorLabel(portal.label, cx + (cx < AGORA_W / 2 ? 70 : -70), portal.y - 8);
  return { glow, label };
}


// petits endroits d'eau des bassins et fontaines (pour les reflets qui scintillent)
function basinWater(): { x: number; y: number; rx: number; ry: number }[] {
  const out: { x: number; y: number; rx: number; ry: number }[] = [];
  for (const p of AGORA_PROPS) {
    if (p.k === 'bassin') out.push({ x: p.x, y: p.y - 24, rx: 24, ry: 6 });
    if (p.k === 'fontaine_poseidon') out.push({ x: p.x, y: p.y - 34, rx: 30, ry: 6 });
  }
  return out;
}

// villageois de decor : marche lente le long d'un chemin (aller-retour ou boucle) avec des pauses, ou immobile
interface Walker {
  v: AgoraVillager;
  c: Container;
  sprite: Sprite;
  frames: NonNullable<ReturnType<typeof getVillagerFrames>>;
  seg: number;
  dirSign: 1 | -1;
  pause: number;
  face: 'bas' | 'haut' | 'gauche' | 'droite';
  x: number;
  y: number;
  r: () => number;
}

// accessoire par villageois (meme index que AGORA_VILLAGERS ; undefined = version de base), deterministe :
// paniers/cruches/sacs vers le marche et la fontaine, chapeaux de paille/pecheur aux quais et a la plage,
// jamais le meme accessoire pour deux villageois voisins (11 sur 16 equipes)
const VILLAGER_ACC: (VillagerAccessory | undefined)[] = [
  'chapeau_paille', // 0 bleu : avenue ouest, vers le quai
  undefined, // 1 rouge : tour de la place
  'sac_grain', // 2 ocre : avenue est
  undefined, // 3 blanc : allee du point d'arrivee
  'bonnet_laine', // 4 olive : montee nord-ouest
  'panier', // 5 safran : tour du marche
  'chapeau_pecheur', // 6 gris : quai ouest
  'chapeau_paille', // 7 brun : bord de plage
  'bandeau_rouge', // 8 rouge : montee nord-est
  'sac_grain', // 9 bleu : chemin vers le marche
  'bonnet_laine', // 10 gris : immobile au marche, vu de dos (un objet porte serait cache)
  undefined, // 11 blanc : immobile nord-ouest
  undefined, // 12 ocre : immobile devant le temple
  'cruche', // 13 olive : immobile pres de la fontaine
  'chapeau_pecheur', // 14 safran : immobile a la plage
  undefined // 15 brun : immobile pres du quai ouest
];

function createVillagers(): Walker[] {
  return AGORA_VILLAGERS.flatMap((v, i) => {
    const frames = getVillagerFrames(v.color, v.kind ? undefined : VILLAGER_ACC[i], v.kind);
    if (!frames) return [];
    const c = new Container();
    const kid = v.kind === 'garcon' || v.kind === 'fille';
    const shadow = new Graphics().ellipse(0, -1, kid ? 8 : 11, kid ? 3 : 4).fill({ color: 0x1a1423, alpha: 0.28 });
    const sprite = new Sprite(frames.bas[0]);
    sprite.anchor.set(0.5, 1);
    c.addChild(shadow, sprite);
    const start = v.at ?? v.path![0];
    const r = seeded(500 + i);
    const w: Walker = { v, c, sprite, frames, seg: 0, dirSign: 1, pause: r() * 2, face: v.face ?? 'bas', x: start[0], y: start[1], r };
    c.position.set(w.x, w.y);
    c.zIndex = w.y;
    return [w];
  });
}

function stepVillager(w: Walker, dt: number, time: number): void {
  const frames = w.frames;
  const path = w.v.path;
  let moving = false;
  if (path && path.length > 1) {
    if (w.pause > 0) w.pause -= dt;
    else {
      const n = path.length;
      const nextIdx = w.v.loop ? (w.seg + 1) % n : w.seg + w.dirSign;
      const [tx, ty] = path[nextIdx];
      const dx = tx - w.x;
      const dy = ty - w.y;
      const d = Math.hypot(dx, dy);
      const step = (w.v.speed ?? 28) * dt;
      if (d <= step) {
        w.x = tx;
        w.y = ty;
        w.seg = nextIdx;
        if (!w.v.loop && (w.seg === 0 || w.seg === n - 1)) w.dirSign = w.seg === 0 ? 1 : -1;
        // petite pause de temps en temps (regarder autour de soi)
        if (w.r() < 0.45) w.pause = 0.6 + w.r() * 2.6;
      } else {
        w.x += (dx / d) * step;
        w.y += (dy / d) * step;
        moving = true;
        w.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'droite' : 'gauche') : dy > 0 ? 'bas' : 'haut';
      }
    }
  }
  const fi = moving ? Math.floor(time * 8 + w.x * 0.01) % 4 : 0;
  w.sprite.texture = frames[w.face][fi];
  w.c.position.set(Math.round(w.x), Math.round(w.y));
  w.c.zIndex = w.y;
}

export function createAgoraPixelScene(zone: ZoneDefinition): Scene {
  const back = new Container();
  const front = new Container();
  const W = AGORA_W + MARGIN * 2;
  const H = AGORA_H + MARGIN * 2;

  const groundTex = paintGround();
  const ground = new Sprite(groundTex);
  ground.position.set(-MARGIN, -MARGIN);

  // mer pre-rendue sous le sol (degrade de profondeur trame, fond visible) + bandes cotieres animees
  const landOnWater: { x: number; y: number; w: number; h: number }[] = [];
  const landSprites: { tex: Texture; x: number; y: number; flip?: boolean }[] = [];
  const hulls: { x: number; y: number; rx: number; ry: number }[] = [];
  const cliffShadows: { x: number; y: number; w: number; h: number }[] = [];
  for (const p of AGORA_PROPS) {
    const [w] = DECOR_SIZES[p.k];
    const k = p.k as string;
    if (k.startsWith('falaise') || k.startsWith('quai_droit') || k === 'rochers_mer' || k === 'phare' || (k === 'rocher' && p.y > SEA_Y)) {
      landSprites.push({ tex: decorTexture(p.k), x: p.x, y: p.y, flip: p.flip });
      if (k.startsWith('falaise')) cliffShadows.push({ x: p.x - w / 2 + 8, y: p.y - 8, w, h: 30 });
    }
    if (k === 'trireme' || k === 'marchand') hulls.push({ x: p.x + 6, y: p.y - 24, rx: w * 0.4, ry: 16 });
    if (k === 'barque' || k === 'barque_filet') hulls.push({ x: p.x + 4, y: p.y - 14, rx: w * 0.44, ry: 12 });

    if (k === 'ponton_v' || k === 'ponton_h') hulls.push({ x: p.x + 4, y: p.y + 2, rx: w * 0.55, ry: 6 });
  }
  const sea = buildSea({
    W,
    H,
    margin: MARGIN,
    traceWater: (g) => {
      AGORA_GROUND.forEach((layer, i) => {
        if (layer.water !== 'shallow') return;
        traceShape(g, layer.shape, 0, layer.wobble ?? 0, i * 7.31);
        g.fill();
      });
    },
    land: landOnWater,
    landSprites,
    hulls,
    shadows: cliffShadows,
    sand: solTexture('sable'),
    shallowTile: solTexture('eau_claire'),
    deepTile: solTexture('eau_profonde'),
    strips: [
      { x: -MARGIN, y: QUAY_Y0 - 60, w: QUAY_X + MARGIN + 160, h: SEA_Y - QUAY_Y0 - 20 },
      { x: -MARGIN, y: SEA_Y - 80, w: AGORA_W + MARGIN * 2, h: 240 }
    ]
  });
  const seaBase = new Sprite(sea.base);
  seaBase.position.set(-MARGIN, -MARGIN);
  back.addChild(seaBase, ground);

  // ressac anime le long des cotes (6 images) et anneaux d'ecume autour des bateaux / pontons / rochers (4 images)
  const foamSprites: { s: Sprite; frames: Texture[]; ph: number; n: number }[] = [];
  for (const strip of sea.strips) {
    const s = new Sprite(strip.frames[0]);
    s.position.set(strip.x, strip.y);
    back.addChild(s);
    foamSprites.push({ s, frames: strip.frames, ph: 0, n: SEA_FRAMES });
  }
  const ringCache = new Map<string, Texture[]>();
  const ring = (rx: number, ry: number) => {
    const key = `${Math.round(rx)}x${Math.round(ry)}`;
    let t = ringCache.get(key);
    if (!t) {
      t = foamRing(Math.round(rx), Math.round(ry));
      ringCache.set(key, t);
    }
    return t;
  };
  const foamAt = (x: number, y: number, rx: number, ry: number, ph: number) => {
    const frames = ring(rx, ry);
    const s = new Sprite(frames[0]);
    s.anchor.set(0.5);
    s.position.set(Math.round(x), Math.round(y));
    back.addChild(s);
    foamSprites.push({ s, frames, ph, n: FOAM_FRAMES });
  };
  AGORA_PROPS.forEach((p, i) => {
    const [w] = DECOR_SIZES[p.k];
    if (p.k === 'trireme' || p.k === 'marchand') foamAt(p.x, p.y - 34, w * 0.36, 12, i);
    else if (p.k === 'barque' || p.k === 'barque_filet') foamAt(p.x, p.y - 20, w * 0.42, 9, i);

    else if (p.k === 'ponton_v') foamAt(p.x, p.y - 4, w * 0.55, 4, i);
    else if (p.k === 'ponton_h') foamAt(p.x, p.y - 3, w * 0.5, 4, i);
  });

  // reflets scintillants sur la mer et dans les bassins (pixels blancs qui clignotent)
  const glints = new Graphics();
  const glintSpots: [number, number, number][] = [];
  const r = seeded(99);
  for (let tries = 0; glintSpots.length < 120 && tries < 4000; tries++) {
    const x = Math.round(-150 + r() * (AGORA_W + 300));
    const y = Math.round(QUAY_Y0 + r() * (AGORA_H - QUAY_Y0 + 150));
    if (sea.depthAt(x, y) > 70) glintSpots.push([x, y, r() * 6.28]);
  }
  for (const b of basinWater()) {
    for (let k = 0; k < 5; k++) glintSpots.push([Math.round(b.x + (r() - 0.5) * b.rx * 2), Math.round(b.y + (r() - 0.5) * b.ry * 2), r() * 6.28]);
  }
  back.addChild(glints);

  // objets plats au sol (filets, pontons...) : toujours sous les acteurs
  const depth: Container[] = [];
  for (const p of AGORA_PROPS) {
    const full = decorTexture(p.k);
    const tex = p.crop
      ? new Texture({ source: full.source, frame: new Rectangle(full.frame.x + p.crop[0], full.frame.y, p.crop[1], full.frame.height) })
      : full;
    const s = new Sprite(tex);
    s.anchor.set(0.5, 1);
    s.position.set(p.x, p.y);
    if (p.flip) s.scale.x = -1;
    if (isFlatProp(p.k) && p.z === undefined) {
      back.addChild(s);
    } else {
      s.zIndex = p.z ?? p.y;
      depth.push(s);
    }
  }

  const walkers = createVillagers();
  depth.push(...walkers.map((w) => w.c));

  // portail du Sanctuaire des Six (4 images en boucle) et ses deux piliers a flamme bleue
  const templeGate = zone.portals.some((p) => p.toZone === 'temple_dieux')
    ? (() => {
        const frames = [1, 2, 3, 4].map((i) => templeTexture(`portail_${i}`));
        const gate = new Sprite(frames[0]);
        gate.anchor.set(0.5, 1);
        gate.position.set(TEMPLE_PORTAL.x, TEMPLE_PORTAL.y);
        gate.zIndex = TEMPLE_PORTAL.y;
        const piliers = [-44, 44].map((dx, i) => {
          const p = new Sprite(templeTexture(`pilier_${i + 1}`));
          p.anchor.set(0.5, 1);
          p.position.set(TEMPLE_PORTAL.x + dx, TEMPLE_PORTAL.y - 2);
          p.zIndex = TEMPLE_PORTAL.y - 2;
          return p;
        });
        const halo = new Graphics();
        for (let r = 46; r > 0; r -= 8) halo.ellipse(TEMPLE_PORTAL.x, TEMPLE_PORTAL.y - 40, r * 0.7, r).fill({ color: 0x9fd8ff, alpha: 0.04 });
        halo.blendMode = 'add';
        back.addChild(halo);
        depth.push(gate, ...piliers);
        return { gate, frames, piliers, halo };
      })()
    : null;

  const portals = zone.portals.map(portalVisual);
  back.addChild(...portals.map((p) => p.glow));
  front.addChild(...portals.map((p) => p.label));

  // poussiere doree dans la lumiere
  const motes: Graphics[] = [];
  for (let i = 0; i < 18; i++) {
    const m = new Graphics().rect(0, 0, 2, 2).fill({ color: i % 2 === 0 ? COLORS.gold : COLORS.marbleLit });
    front.addChild(m);
    motes.push(m);
  }

  let lastFrame = -1;
  let lastTime = -1;
  return {
    back,
    front,
    depth,
    destroy: () => {
      groundTex.destroy(true);
      for (const frames of ringCache.values()) frames.forEach((t) => t.destroy(true));
      foamSprites.forEach((f) => f.frames.forEach((t) => !t.destroyed && t.destroy(true)));
    },
    update: (view: View, time: number) => {
      placeLayer(back, view);
      placeLayer(front, view);

      const dt = lastTime < 0 ? 0 : Math.min(0.1, time - lastTime);
      lastTime = time;
      for (const w of walkers) stepVillager(w, dt, time);

      // ressac : 6 images par cycle (~2,4 s) ; anneaux d'ecume : 4 images a 4 img/s
      const frame = Math.floor(time * 4);
      if (frame !== lastFrame) {
        lastFrame = frame;
        const surf = Math.floor(time * 2.5);
        for (const f of foamSprites) f.s.texture = f.frames[((f.n === SEA_FRAMES ? surf : frame) + Math.round(f.ph)) % f.n];
      }

      glints.clear();
      for (const [x, y, ph] of glintSpots) {
        const a = Math.sin(time * 1.8 + ph);
        // petite crete de vague : apparait, s'etire, disparait
        if (a > 0.55) {
          const len = a > 0.85 ? 4 : a > 0.7 ? 3 : 2;
          glints.rect(x, y, len, 1).fill({ color: 0xffffff, alpha: 0.85 });
          if (a > 0.8) glints.rect(x + 1, y - 1, len - 2, 1).fill({ color: 0xd8f4ff, alpha: 0.7 });
        }
      }

      portals.forEach((p, i) => {
        p.glow.alpha = 0.7 + Math.sin(time * 2.6 + i) * 0.3;
      });
      if (templeGate) {
        templeGate.gate.texture = templeGate.frames[Math.floor(time * 6) % 4];
        templeGate.piliers.forEach((p, i) => { p.texture = templeTexture(`pilier_${((Math.floor(time * 4) + i) % 2) + 1}`); });
        templeGate.halo.alpha = 0.7 + Math.sin(time * 2) * 0.3;
      }
      motes.forEach((m, i) => {
        m.position.set(Math.round((i * 223 + time * 14) % AGORA_W), Math.round((i * 151 + Math.sin(time + i) * 26) % AGORA_H));
        m.alpha = 0.35 + Math.sin(time * 2.5 + i) * 0.25;
      });
    }
  };
}
