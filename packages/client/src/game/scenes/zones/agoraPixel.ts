// cite de l'Agora en pixel art : sol peint une fois dans une texture (tuiles MYTHOS),
// decor en sprites tries par y avec les acteurs (le joueur passe derriere les maisons)
import { Container, Graphics, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import type { ZoneDefinition, ZonePortal } from '../../data/zones';
import { placeLayer, View } from '../../camera';
import type { Scene } from '../index';
import { COLORS } from '../palette';
import { decorTexture, solTexture } from '../../assets/mythos';
import { DECOR_SIZES } from '../../data/mythosSizes';
import {
  AGORA_GROUND,
  AGORA_H,
  AGORA_PROPS,
  AGORA_STAMPS,
  AGORA_W,
  FOUNTAIN,
  GroundLayer,
  GroundShape,
  isFlatProp,
  isWaterProp,
  QUAY_X,
  QUAY_Y0,
  SEA_Y
} from '../../data/agoraLayout';

const MARGIN = 200; // sol peint au-dela des bords de la carte (marge de camera)

// bruit doux et reproductible pour des bords irreguliers
const wave = (t: number, seed: number) => Math.sin(t * 0.021 + seed) * 0.55 + Math.sin(t * 0.057 + seed * 2.3) * 0.3 + Math.sin(t * 0.13 + seed * 4.1) * 0.15;

function shapePath(ctx: CanvasRenderingContext2D, shape: GroundShape, grow: number, wobble: number, seed: number): void {
  ctx.beginPath();
  if (shape.kind === 'circle') {
    ctx.arc(shape.cx, shape.cy, shape.r + grow, 0, Math.PI * 2);
    return;
  }
  if (shape.kind === 'path') {
    // rue : ligne brisee lissee (courbes de Bezier entre les milieux), peinte en trait epais
    const p = shape.pts;
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {
      const mx = (p[i][0] + p[i + 1][0]) / 2;
      const my = (p[i][1] + p[i + 1][1]) / 2;
      ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my);
    }
    ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    return;
  }
  if (shape.kind === 'poly') {
    // polygone (placette, ilot) aux bords legerement irreguliers
    const p = shape.pts;
    const cx = p.reduce((t, q) => t + q[0], 0) / p.length;
    const cy = p.reduce((t, q) => t + q[1], 0) / p.length;
    const pts: [number, number][] = [];
    for (let i = 0; i < p.length; i++) {
      const [ax, ay] = p[i];
      const [bx, by] = p[(i + 1) % p.length];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.max(1, Math.round(len / 12));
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
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.closePath();
    return;
  }
  const x0 = shape.x - grow;
  const y0 = shape.y - grow;
  const x1 = shape.x + shape.w + grow;
  const y1 = shape.y + shape.h + grow;
  if (!wobble) {
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    return;
  }
  const step = 12;
  const pts: [number, number][] = [];
  for (let x = x0; x < x1; x += step) pts.push([x, y0 + wave(x, seed) * wobble]);
  for (let y = y0; y < y1; y += step) pts.push([x1 + wave(y, seed + 1) * wobble, y]);
  for (let x = x1; x > x0; x -= step) pts.push([x, y1 + wave(x, seed + 2) * wobble]);
  for (let y = y1; y > y0; y -= step) pts.push([x0 + wave(y, seed + 3) * wobble, y]);
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.closePath();
}

function imageOf(tex: Texture): CanvasImageSource {
  return tex.source.resource as CanvasImageSource;
}

// peint tout le sol de la cite dans un canvas, puis en fait une texture nette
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

  AGORA_GROUND.forEach((layer, i) => {
    const seed = i * 7.31;
    if (layer.shape.kind === 'path') {
      const w = layer.shape.w;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      shapePath(ctx, layer.shape, 0, 0, seed);
      if (layer.border) {
        ctx.strokeStyle = pattern(layer.border.tile);
        ctx.lineWidth = w + layer.border.width * 2;
        ctx.stroke();
      }
      if (layer.edge) {
        ctx.strokeStyle = layer.edge.color;
        ctx.lineWidth = w + layer.edge.width * 2;
        ctx.stroke();
      }
      ctx.strokeStyle = pattern(layer.tile);
      ctx.lineWidth = w;
      ctx.stroke();
      return;
    }
    if (layer.border) {
      shapePath(ctx, layer.shape, layer.border.width, layer.wobble ?? 0, seed);
      ctx.fillStyle = pattern(layer.border.tile);
      ctx.fill();
    }
    shapePath(ctx, layer.shape, 0, layer.wobble ?? 0, seed);
    ctx.fillStyle = pattern(layer.tile);
    ctx.fill();
    if (layer.edge) {
      ctx.strokeStyle = layer.edge.color;
      ctx.lineWidth = layer.edge.width;
      ctx.stroke();
    }
    if (layer.foam) {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  // medaillon pose une fois, decoupe en disque avec une margelle de pierre
  for (const s of AGORA_STAMPS) {
    const img = imageOf(solTexture(s.tile));
    const size = solTexture(s.tile).width;
    const cx = s.x + size / 2;
    const cy = s.y + size / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, s.x, s.y);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 - 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#6b5a48';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2 + 1, 0, Math.PI * 2);
    ctx.strokeStyle = '#e3c04b';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ombres douces au pied des objets (lumiere en haut a gauche : ombre vers le bas a droite)
  ctx.fillStyle = 'rgba(40, 26, 14, 0.22)';
  for (const p of AGORA_PROPS) {
    if (isFlatProp(p.k) || isWaterProp(p.k)) continue;
    const [w] = DECOR_SIZES[p.k];
    const k = p.k as string;
    const tree = /^(olivier|pin|citronnier|figuier)/.test(k);
    const building = /^(maison|temple|stoa|tour|etal)/.test(k);
    const rx = tree ? 34 : building ? w * 0.52 : w * 0.42;
    const ry = tree ? 9 : building ? 9 : Math.max(3, Math.min(7, w * 0.12));
    ctx.beginPath();
    ctx.ellipse(p.x + rx * 0.12, p.y - (tree ? 6 : 2), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // margelle du quai (pierres de bord, cote mer)
  ctx.fillStyle = '#5b5047';
  ctx.fillRect(QUAY_X - 4, QUAY_Y0 - 30, 8, SEA_Y - QUAY_Y0 - 50);
  ctx.fillStyle = '#c9bca6';
  for (let y = QUAY_Y0 - 26; y < SEA_Y - 84; y += 18) ctx.fillRect(QUAY_X - 3, y, 6, 14);

  const tex = Texture.from(canvas);
  tex.source.scaleMode = 'nearest';
  return tex;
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
    ? makeDoorLabel(portal.label, cx, portal.y - 52)
    : makeDoorLabel(portal.label, cx + (cx < AGORA_W / 2 ? 70 : -70), portal.y - 8);
  return { glow, label };
}

export function createAgoraPixelScene(zone: ZoneDefinition): Scene {
  const back = new Container();
  const front = new Container();

  const groundTex = paintGround();
  const ground = new Sprite(groundTex);
  ground.position.set(-MARGIN, -MARGIN);
  back.addChild(ground);

  // reflets scintillants sur la mer
  const glints = new Graphics();
  const glintSpots: [number, number, number][] = [];
  for (let i = 0; i < 70; i++) {
    const west = i % 3 === 0;
    const x = west ? -180 + ((i * 97) % (QUAY_X + 150)) : -150 + ((i * 263) % (AGORA_W + 300));
    const y = west ? QUAY_Y0 + 20 + ((i * 131) % (AGORA_H - QUAY_Y0)) : SEA_Y + 30 + ((i * 53) % 260);
    glintSpots.push([x, y, i * 1.7]);
  }
  back.addChild(glints);

  // objets plats au sol (filets, pontons...) : toujours sous les acteurs
  const depth: Container[] = [];
  for (const p of AGORA_PROPS) {
    const s = new Sprite(decorTexture(p.k));
    s.anchor.set(0.5, 1);
    s.position.set(p.x, p.y);
    if (p.flip) s.scale.x = -1;
    if (isFlatProp(p.k)) {
      back.addChild(s);
    } else {
      s.zIndex = p.y;
      depth.push(s);
    }
  }

  // eau de la fontaine qui ondule (petit cercle d'ecume)
  const ripple = new Graphics();
  back.addChild(ripple);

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

  return {
    back,
    front,
    depth,
    destroy: () => {
      groundTex.destroy(true);
    },
    update: (view: View, time: number) => {
      placeLayer(back, view);
      placeLayer(front, view);

      glints.clear();
      for (const [x, y, ph] of glintSpots) {
        const a = Math.sin(time * 1.6 + ph);
        if (a > 0.55) glints.rect(Math.round(x + Math.sin(time * 0.5 + ph) * 6), y, 4, 1).fill({ color: 0xffffff, alpha: (a - 0.55) * 1.6 });
      }

      ripple.clear();
      const r = 10 + ((time * 10) % 14);
      ripple.ellipse(FOUNTAIN.x, FOUNTAIN.y + 8, r * 1.6, r * 0.6).stroke({ width: 1, color: 0xffffff, alpha: Math.max(0, 0.6 - (r - 10) / 24) });

      portals.forEach((p, i) => {
        p.glow.alpha = 0.7 + Math.sin(time * 2.6 + i) * 0.3;
      });
      motes.forEach((m, i) => {
        m.position.set(Math.round((i * 223 + time * 14) % AGORA_W), Math.round((i * 151 + Math.sin(time + i) * 26) % AGORA_H));
        m.alpha = 0.35 + Math.sin(time * 2.5 + i) * 0.25;
      });
    }
  };
}
