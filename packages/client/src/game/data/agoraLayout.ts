// plan de la cite de l'Agora en pixel art (sprites MYTHOS) : sols, objets de decor et collisions
// 1 px de sprite = 1 px du monde (heros 46 px). Chaque objet est pose par le milieu de sa base (x, y = pied).
// Les collisions (solids) sont calculees depuis l'emprise au sol du sprite (bas de l'image).
// Ville organique : rues courbes (polylignes lissees), ilots de maisons orientees vers leur rue,
// cours fermees, placettes irregulieres, bosquets et petit bois.
import type { Rect } from '@greek-myth/shared';
import { DECOR_SIZES, DecorName, SolName } from './mythosSizes';

export const AGORA_W = 2400;
export const AGORA_H = 1760;

// --- reperes de la cite ---
export const PLAZA = { x: 1200, y: 830, r: 262 };
export const AVENUE_EO = { y0: 720, y1: 830 }; // bande commune aux deux bouts de l'avenue (portails ouest / est)
export const QUAY_X = 310; // bord du quai ouest (eau a gauche)
export const QUAY_Y0 = 870; // debut de l'eau du port
export const SEA_Y = 1480; // debut de la mer au sud
export const PIER = { x0: 1180, x1: 1220, y1: 1630 }; // ponton sud praticable (2 ponton_v cote a cote)
export const ALTAR = { x: 1200, y: 782 }; // autel du brasero de Promethee (pied), juste au nord du medaillon
export const FOUNTAIN = { x: 830, y: 1190 }; // centre de la fontaine de Cassandre (soins)
export const MARKET = { x: 1840, y: 1205 }; // place ronde du marche
export const AGORA_SPAWN = { x: 1196, y: 1230 };
// murs de soutenement (bas du mur = sol du niveau bas ; haut du mur, 83 px plus haut = sol du niveau haut)
// ends : extremites du mur (le mur du temple tourne vers le nord ; celui de la plage a un coin rentrant a l'ouest, un pilier a l'est)
export const TERRACE_TEMPLE = { y: 500, x0: 919, x1: 1481, stairX: 1200, ends: ['pilier', 'pilier'] as ['pilier', 'pilier'] }; // terrasse haute du temple (piliers : pas de mur nord-sud apres un coin)
export const TERRACE_BEACH = { y: 1423, x0: 616, x1: 1481, stairX: 1200, ends: ['rentrant', 'pilier'] as ['rentrant', 'pilier'] }; // la ville au-dessus de la plage
const WALL_H = 83;
const STAIR_W = 157;
export const AGORA_EDGE_SPAWN = { west: { x: 120, y: 776 }, east: { x: 2270, y: 768 } };

// ---------------------------------------------------------------------------
// Rues (polylignes lissees a la peinture ; largeur en px)
// ---------------------------------------------------------------------------
type Pt = [number, number];
interface Street { pts: Pt[]; w: number }
const AVE_W: Street = { pts: [[-200, 782], [160, 774], [420, 752], [700, 764], [980, 812]], w: 124 };
const AVE_E: Street = { pts: [[1420, 812], [1700, 776], [1960, 784], [2200, 764], [2600, 772]], w: 116 };
const AVE_S: Street = { pts: [[1200, 1060], [1186, 1220], [1206, 1346]], w: 120 };
const AVE_N: Street = { pts: [[1200, 590], [1200, 540]], w: 124 };
const RUE_NW: Street = { pts: [[706, 760], [744, 640], [706, 520], [648, 420], [618, 300], [646, 130]], w: 88 };
const RUE_NE: Street = { pts: [[1792, 778], [1824, 640], [1776, 500], [1802, 360], [1766, 140]], w: 88 };
const RUE_MARCHE: Street = { pts: [[1760, 790], [1792, 900], [1836, 1010]], w: 92 };
const RUE_SUD: Street = { pts: [[1206, 1282], [1420, 1262], [1652, 1206]], w: 92 };
const RUELLE_W: Street = { pts: [[300, 770], [262, 650], [300, 560], [272, 470]], w: 72 };
const RUELLE_E: Street = { pts: [[1962, 782], [2014, 660], [2110, 600], [2200, 600]], w: 72 };
const CHEMIN_JARDIN: Street = { pts: [[1140, 1176], [1010, 1150], [900, 1120], [800, 1086], [742, 1060]], w: 58 };
const CHEMIN_FORET: Street = { pts: [[272, 470], [210, 380], [230, 260], [170, 150]], w: 54 };

// ---------------------------------------------------------------------------
// Sols
// ---------------------------------------------------------------------------
export type GroundShape =
  | { kind: 'rect'; x: number; y: number; w: number; h: number }
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'poly'; pts: Pt[] }
  | { kind: 'path'; pts: Pt[]; w: number };

export interface GroundLayer {
  tile: SolName;
  shape: GroundShape;
  wobble?: number; // bord irregulier (px)
  border?: { tile: SolName; width: number }; // bande de transition peinte sous la forme, un peu plus large
  edge?: { color: string; width: number }; // trait de bordure (margelle, quai)
  foam?: boolean; // ecume blanche sur le bord (eau)
  // finition dessinee du bord : bordure de pierres (curb), trottoir + caniveau (street), touffes d'herbe (grass, sand),
  // sable mouille (shore), bord de terre et cailloux (dirt)
  trim?: 'curb' | 'street' | 'grass' | 'sand' | 'shore' | 'dirt';
  tint?: string; // voile de couleur pose sur la tuile (contraste des rues)
  water?: 'shallow' | 'deep'; // zone d'eau animee
  quay?: boolean; // repeint apres la decoupe de l'eau
}

const rect = (x: number, y: number, w: number, h: number): GroundShape => ({ kind: 'rect', x, y, w, h });
const circle = (cx: number, cy: number, r: number): GroundShape => ({ kind: 'circle', cx, cy, r });
const poly = (...pts: Pt[]): GroundShape => ({ kind: 'poly', pts });
const path = (s: Street): GroundShape => ({ kind: 'path', pts: s.pts, w: s.w });
const BIG = 400; // debord autour de la carte (vu par la marge de camera)

export const AGORA_GROUND: GroundLayer[] = [
  { tile: 'herbe', shape: rect(-BIG, -BIG, AGORA_W + BIG * 2, AGORA_H + BIG * 2) },
  // plage de sable au bord de la mer (ouest et sud) : touffes d'herbe qui debordent sur le sable
  { tile: 'sable', shape: rect(-BIG, QUAY_Y0 - 60, QUAY_X + 100 + BIG, AGORA_H + BIG), wobble: 14, trim: 'sand' },
  { tile: 'sable', shape: rect(-BIG, SEA_Y - 90, AGORA_W + BIG * 2, AGORA_H + BIG), wobble: 14, trim: 'sand' },
  // mer : eau claire pres du bord (sable mouille), eau profonde au large ; l'eau est animee (voir agoraPixel)
  { tile: 'eau_claire', shape: rect(-BIG, QUAY_Y0, QUAY_X + BIG, AGORA_H + BIG), wobble: 4, trim: 'shore', water: 'shallow' },
  { tile: 'eau_claire', shape: rect(-BIG, SEA_Y, AGORA_W + BIG * 2, AGORA_H + BIG), wobble: 10, trim: 'shore', water: 'shallow' },
  { tile: 'eau_profonde', shape: rect(-BIG, QUAY_Y0 + 70, QUAY_X - 150 + BIG, AGORA_H + BIG), wobble: 26, water: 'deep' },
  { tile: 'eau_profonde', shape: rect(-BIG, SEA_Y + 120, AGORA_W + BIG * 2, AGORA_H + BIG), wobble: 26, water: 'deep' },
  // haut des falaises du sud-est : herbe jusqu'a la crete
  { tile: 'herbe', shape: poly([1700, 1370], [2460, 1350], [2460, 1470], [1700, 1470]), wobble: 8 },
  // sol de la cite (pave irregulier) : bordure de pierres taillees et herbe qui deborde vers la campagne
  {
    tile: 'paves_mixtes',
    shape: poly([380, 330], [520, 190], [760, 140], [1000, 150], [1430, 140], [1700, 180], [1980, 230], [2150, 330], [2330, 470], [2330, 1390], [1500, 1396], [1000, 1392], [430, 1394], [380, 900]),
    wobble: 16,
    trim: 'curb',
    tint: 'rgba(70, 45, 25, 0.2)'
  },
  // quai de pierre grise du port
  { tile: 'paves_gris', shape: rect(QUAY_X, QUAY_Y0 - 40, 130, SEA_Y - QUAY_Y0 - 30), edge: { color: '#4a4038', width: 3 }, quay: true },
  // jardins et jardinets (herbe sur le pave : margelle de pierre + touffes)
  { tile: 'herbe', shape: poly([660, 900], [1080, 930], [1100, 1350], [650, 1350], [610, 1140]), wobble: 14, trim: 'grass' },
  { tile: 'herbe_fleurie', shape: poly([700, 1130], [960, 1120], [990, 1320], [720, 1330]), wobble: 16 },
  { tile: 'herbe', shape: poly([2160, 880], [2330, 880], [2330, 1150], [2190, 1170], [2140, 1020]), wobble: 14, trim: 'grass' },
  { tile: 'herbe', shape: poly([440, 280], [560, 250], [580, 330], [460, 350]), wobble: 10, trim: 'grass' },
  { tile: 'herbe', shape: poly([2040, 380], [2190, 360], [2210, 470], [2060, 490]), wobble: 10, trim: 'grass' },
  // chemins de terre (bord sombre et cailloux)
  { tile: 'chemin_terre', shape: path(CHEMIN_JARDIN), trim: 'dirt' },
  { tile: 'chemin_terre', shape: path(CHEMIN_FORET), trim: 'dirt' },
  // ruelles en pave gris, rues secondaires claires (trottoir + caniveau)
  { tile: 'paves_gris', shape: path(RUELLE_W), trim: 'street' },
  { tile: 'paves_gris', shape: path(RUELLE_E), trim: 'street' },
  { tile: 'paves_clairs', shape: path(RUE_NW), trim: 'street', tint: 'rgba(255, 250, 235, 0.26)' },
  { tile: 'paves_clairs', shape: path(RUE_NE), trim: 'street', tint: 'rgba(255, 250, 235, 0.26)' },
  { tile: 'paves_clairs', shape: path(RUE_MARCHE), trim: 'street', tint: 'rgba(255, 250, 235, 0.26)' },
  { tile: 'paves_clairs', shape: path(RUE_SUD), trim: 'street', tint: 'rgba(255, 250, 235, 0.26)' },
  // placettes irregulieres
  { tile: 'dalles', shape: poly([520, 440], [640, 404], [700, 470], [690, 566], [600, 590], [520, 548]), wobble: 6, trim: 'curb' },
  { tile: 'dalles', shape: poly([1830, 430], [1950, 404], [2014, 480], [1990, 566], [1880, 586], [1822, 520]), wobble: 6, trim: 'curb' },
  { tile: 'paves_gris', shape: poly([430, 980], [600, 960], [646, 1060], [604, 1160], [430, 1166]), wobble: 6, trim: 'curb' },
  // place ronde du marche (sud-est) et cour de la forge
  { tile: 'paves_gris', shape: circle(MARKET.x, MARKET.y, 214), trim: 'curb' },
  { tile: 'dalles_chevrons', shape: circle(MARKET.x, MARKET.y, 204), edge: { color: '#8a7559', width: 2 } },
  { tile: 'dalles', shape: circle(MARKET.x, MARKET.y, 66), trim: 'curb' },
  { tile: 'dalles', shape: poly([2090, 1244], [2296, 1240], [2310, 1334], [2084, 1338]), trim: 'curb' },
  // avenues principales (legerement courbes, plus claires que le sol de la ville)
  { tile: 'paves_clairs', shape: path(AVE_W), trim: 'street', tint: 'rgba(255, 250, 235, 0.32)' },
  { tile: 'paves_clairs', shape: path(AVE_E), trim: 'street', tint: 'rgba(255, 250, 235, 0.32)' },
  { tile: 'paves_clairs', shape: path(AVE_S), trim: 'street', tint: 'rgba(255, 250, 235, 0.32)' },
  { tile: 'paves_clairs', shape: path(AVE_N), trim: 'street', tint: 'rgba(255, 250, 235, 0.32)' },
  // parvis du temple
  { tile: 'dalles', shape: poly([1030, 318], [1370, 318], [1356, 420], [1044, 420]), trim: 'curb' },
  // grande place circulaire
  { tile: 'paves_gris', shape: circle(PLAZA.x, PLAZA.y, PLAZA.r + 10), trim: 'curb' },
  { tile: 'dalles', shape: circle(PLAZA.x, PLAZA.y, PLAZA.r), edge: { color: '#7d6a52', width: 2 } },
  { tile: 'dalles_losanges', shape: circle(PLAZA.x, PLAZA.y, 150), trim: 'curb' }
];

// tuiles posees une seule fois (pas en repetition)
export const AGORA_STAMPS: { tile: SolName; cx: number; cy: number; scale: number }[] = [
  { tile: 'medaillon_trident', cx: PLAZA.x, cy: PLAZA.y, scale: 1 }
];

// couleur moyenne de chaque sol (minimap / carte du monde)
export const SOL_COLORS: Partial<Record<SolName, string>> = {
  herbe: '#6f9a3a',
  herbe_fleurie: '#7aa344',
  sable: '#e2b877',
  eau_claire: '#3fb7d8',
  eau_profonde: '#1d5fb0',
  paves_mixtes: '#d9c2a0',
  paves_gris: '#9a958c',
  paves_clairs: '#e6d2b0',
  dalles: '#e9d6b4',
  dalles_losanges: '#dcc5a2',
  dalles_chevrons: '#e3cfae',
  chemin_terre: '#c8955a'
};

// ---------------------------------------------------------------------------
// Objets de decor
// ---------------------------------------------------------------------------
export interface AgoraProp {
  k: DecorName;
  x: number; // milieu de la base
  y: number; // bas de l'image (pied)
  flip?: boolean; // miroir horizontal
  z?: number; // ordre de dessin force (ex. buisson sur la crete d'une falaise, dessine devant elle)
  crop?: [number, number]; // ne garder que les colonnes [x, x + largeur] de l'image
  deco?: boolean; // purement visuel : jamais de collision
}

// objets plats poses au sol : jamais devant le joueur, pas de collision
const FLAT = new Set<DecorName>([
  'filet', 'ponton_h', 'ponton_v', 'ponton_angle', 'ponton_echelle',
  'corde', 'filet_petit', 'ancre', 'rames', 'parchemins', 'carte_1', 'parchemin', 'carte_2',
  'cor', 'couronne', 'epee', 'masse', 'escalier_large', 'escalier_etroit', 'escalier_mur', 'rampe'
]);
// objets dans l'eau (pas de collision : l'eau bloque deja)
const IN_WATER = new Set<DecorName>(['trireme', 'marchand', 'barque', 'barque_filet', 'phare', 'rochers_mer']);

// details de sol (sol_*) : plats, sauf le lierre qui se pose sur les murs et facades (trie juste devant eux)
export const isFlatProp = (k: DecorName) => FLAT.has(k) || (k.startsWith('sol_') && !k.startsWith('sol_lierre'));
export const isWaterProp = (k: DecorName) => IN_WATER.has(k);

const P = (k: DecorName, x: number, y: number, flip = false): AgoraProp => ({ k, x, y, flip });

// portes des maisons vues de face (fraction de la largeur ou se trouve la porte principale)
export const DOOR_AT: Partial<Record<DecorName, number>> = {
  maison_1: 0.74,
  taverne: 0.24,
  forge: 0.45,
  apothicaire: 0.2,
  entrepot: 0.37,
  maison_2: 0.28,
  maison_3: 0.5,
  maison_4: 0.28,
  maison_5: 0.35,
  maison_auvent: 0.76
};
export function doorX(p: AgoraProp): number {
  const w = DECOR_SIZES[p.k][0];
  const f = DOOR_AT[p.k] ?? 0.5;
  return Math.round(p.x - w / 2 + (p.flip ? 1 - f : f) * w);
}

// batiments qui portent une entree (portails devant leur vraie porte, facade vue de face)
export const TAVERNE = P('taverne', 582, 692);
export const FORGE = P('forge', 2190, 1236);
export const INFIRMERIE = P('apothicaire', 724, 1046);

// hasard reproductible (meme ville a chaque chargement)
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Lampadaires : poteau a 20 % de la largeur, lanterne suspendue a droite (miroir = a gauche)
// ---------------------------------------------------------------------------
const LAMP_POST = 0.2;
const lampOffset = () => (0.5 - LAMP_POST) * DECOR_SIZES.lanterne_pied[0];
// lampadaire pose par son poteau ; lanterne tournee vers towardX
const lamp = (postX: number, y: number, towardX: number) => {
  const flip = towardX < postX;
  return P('lanterne_pied', Math.round(flip ? postX - lampOffset() : postX + lampOffset()), Math.round(y), flip);
};

// paires de lampadaires le long d'une rue, a intervalle regulier sur la courbe
// dists = distances le long de la rue (choisies pour ne jamais tomber devant une porte)
function lampsAlong(s: Street, dists: number[]): AgoraProp[] {
  const out: AgoraProp[] = [];
  const segs: { a: Pt; b: Pt; len: number; at: number }[] = [];
  let total = 0;
  for (let i = 0; i < s.pts.length - 1; i++) {
    const a = s.pts[i];
    const b = s.pts[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, len, at: total });
    total += len;
  }
  for (const d of dists.filter((v) => v <= total)) {
    const seg = segs.find((g) => d >= g.at && d <= g.at + g.len) ?? segs[segs.length - 1];
    const t = (d - seg.at) / seg.len;
    const x = seg.a[0] + (seg.b[0] - seg.a[0]) * t;
    const y = seg.a[1] + (seg.b[1] - seg.a[1]) * t;
    const tx = (seg.b[0] - seg.a[0]) / seg.len;
    const ty = (seg.b[1] - seg.a[1]) / seg.len;
    const off = s.w / 2 - 8; // juste a l'interieur du bord de la rue
    for (const side of [-1, 1]) {
      const px = x - ty * off * side;
      const py = y + tx * off * side;
      // rue plutot horizontale : lanterne vers l'avant de la rue ; plutot verticale : vers son axe
      const toward = Math.abs(tx) > Math.abs(ty) ? px + tx * 10 : x;
      out.push(lamp(px, py, toward));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Petits groupements (tas d'accessoires, bosquets)
// ---------------------------------------------------------------------------
// tas d'accessoires autour d'un point (decales, jamais alignes)
function heap(x: number, y: number, kinds: DecorName[], seed: number, spread = 22): AgoraProp[] {
  const r = seeded(seed);
  return kinds.map((k, i) => {
    const a = i * 2.39996 + r() * 0.8;
    const d = i === 0 ? 0 : spread * (0.55 + r() * 0.6) * Math.sqrt(i);
    return P(k, Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * 0.55), r() < 0.3);
  });
}

const BIG_TREES: DecorName[] = ['olivier_1', 'olivier_2', 'pin_1', 'pin_2'];
const EDGE_PLANTS: DecorName[] = ['buisson_vert', 'buisson_creme', 'laurier', 'buisson_rouge', 'buisson_blanc', 'rocher'];

// bosquet : arbres serres qui se chevauchent dans une ellipse, buissons et rochers en lisiere
function grove(cx: number, cy: number, rx: number, ry: number, n: number, seed: number, kinds: DecorName[] = BIG_TREES, edge = 0.4): AgoraProp[] {
  const r = seeded(seed);
  const pts: AgoraProp[] = [];
  let guard = 0;
  while (pts.length < n && guard++ < n * 60) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    if (pts.some((p) => Math.abs(p.x - x) < 42 && Math.abs(p.y - y) < 26)) continue;
    pts.push(P(kinds[Math.floor(r() * kinds.length)], Math.round(x), Math.round(y), r() < 0.5));
  }
  const ne = Math.round(n * edge);
  for (let i = 0; i < ne; i++) {
    const a = r() * Math.PI * 2;
    const x = cx + Math.cos(a) * rx * (1 + r() * 0.15);
    const y = cy + Math.sin(a) * ry * (1 + r() * 0.15) + 8;
    pts.push(P(EDGE_PLANTS[Math.floor(r() * EDGE_PLANTS.length)], Math.round(x), Math.round(y), r() < 0.5));
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Relief : murs de soutenement raccordables, escaliers, falaises, quais, remparts
// ---------------------------------------------------------------------------
// rangee de troncons raccordables posee par le bas, de x0 vers x1 (longueur arrondie a la largeur)
function run(k: DecorName, x0: number, x1: number, y: number): AgoraProp[] {
  const w = DECOR_SIZES[k][0];
  const n = Math.max(1, Math.round((x1 - x0) / w));
  return Array.from({ length: n }, (_, i) => P(k, Math.round(x0 + w / 2 + i * w), y));
}
// extremites d'un mur de terrasse : en pente, coin sortant (le mur tourne vers le nord ; miroir a gauche),
// coin rentrant (P13v2, retour vers le sud a gauche) ou pilier carre de fin de mur (P13v2)
type WallEnd = 'pente' | 'coin' | 'rentrant' | 'pilier';
const END_SPRITE: Record<WallEnd, DecorName> = { pente: 'mur_fin_pente', coin: 'mur_coin_sortant', rentrant: 'mur_coin_rentrant_b', pilier: 'mur_pilier' };
function wallEnd(e: WallEnd, edge: number, y: number, left: boolean): AgoraProp {
  const k = END_SPRITE[e];
  const w = DECOR_SIZES[k][0];
  // colle au dernier troncon (3 px de recouvrement) ; les sprites dessines pour la droite sont retournes a gauche
  const flip = (e === 'pente' || e === 'coin') ? left : false;
  return P(k, Math.round(left ? edge - w / 2 + 3 : edge + w / 2 - 3), y, flip);
}
// mur de terrasse : troncons de part et d'autre d'un escalier large, extremites au choix
function terrace(t: { y: number; x0: number; x1: number; stairX: number; ends?: [WallEnd, WallEnd] }): AgoraProp[] {
  const tw = DECOR_SIZES.mur_droit_troncon[0];
  const [endL, endR] = t.ends ?? ['pente', 'pente'];
  const sx0 = t.stairX - STAIR_W / 2;
  const sx1 = t.stairX + STAIR_W / 2;
  // les troncons s'enfoncent de OV px sous les piliers de l'escalier (pas de vide entre mur et escalier)
  const OV = 12;
  const nl = Math.round((sx0 + OV - t.x0) / tw);
  const nr = Math.round((t.x1 - (sx1 - OV)) / tw);
  const left = run('mur_droit_troncon', sx0 + OV - nl * tw, sx0 + OV, t.y);
  const right = run('mur_droit_troncon', sx1 - OV, sx1 - OV + nr * tw, t.y);
  const lx = left.length ? left[0].x - tw / 2 : sx0;
  const rx = right.length ? right[right.length - 1].x + tw / 2 : sx1;
  const [sw, sh] = DECOR_SIZES.escalier_large;
  const sy = t.y + (sh - WALL_H); // l'escalier depasse en bas du mur (marches qui descendent sur le niveau bas)
  const PIL = 26; // largeur des piliers de l'escalier, redessines devant les troncons
  return [
    ...left,
    ...right,
    wallEnd(endL, lx, t.y, true),
    wallEnd(endR, rx, t.y, false),
    P('escalier_large', t.stairX, sy),
    { k: 'escalier_large', x: Math.round(t.stairX - sw / 2 + PIL / 2), y: sy, crop: [0, PIL], z: t.y + 1, deco: true },
    { k: 'escalier_large', x: Math.round(t.stairX + sw / 2 - PIL / 2), y: sy, crop: [sw - PIL, PIL], z: t.y + 1, deco: true }
  ];
}

// falaise continue : troncons raccordables (haute / basse) en alternance irreguliere, ligne de crete qui ondule,
// coin a l'extremite ouest, vegetation sur la crete (dessinee devant la falaise), eboulis au pied dans l'eau
export const CLIFF = { x0: 1806, x1: 2470, y: 1538 };
function cliffBand(): AgoraProp[] {
  const r = seeded(808);
  const out: AgoraProp[] = [];
  const crest: DecorName[] = ['buisson_vert', 'buisson_creme', 'laurier', 'sol_fleur_3', 'sol_herbe_7', 'sol_fleur_8', 'sol_herbe_2', 'buisson_rouge'];
  const k: DecorName = 'falaise_droite_troncon';
  const [w, h] = DECOR_SIZES[k];
  const bottom = CLIFF.y;
  // un seul type de troncon, bout a bout, meme hauteur : pas de couture
  for (let x = CLIFF.x0; x < CLIFF.x1; x += w) {
    out.push(P(k, Math.round(x + w / 2), bottom));
    // vegetation de crete (1 a 2 par troncon), dessinee juste devant la falaise
    const n = 1 + Math.floor(r() * 2);
    for (let j = 0; j < n; j++) {
      out.push({ k: pick(r, crest), x: Math.round(x + 14 + r() * (w - 28)), y: bottom - h + 22 + Math.round(r() * 10), flip: r() < 0.5, z: bottom + 2 });
    }
    // jonction avec le troncon precedent (ou le coin) : lierre qui pend et touffe sur la crete
    {
      out.push({ k: pick(r, ['sol_lierre_2', 'sol_lierre_3', 'sol_lierre_4'] as DecorName[]), x: Math.round(x), y: bottom - 4, flip: r() < 0.5, z: bottom + 3 });
      out.push({ k: pick(r, ['buisson_vert', 'laurier', 'buisson_creme'] as DecorName[]), x: Math.round(x), y: bottom - h + 30, flip: r() < 0.5, z: bottom + 3 });
    }
    // eboulis au pied, dans l'eau
    if (r() < 0.5) out.push(P('rochers_mer', Math.round(x + r() * w), bottom + 60 + Math.round(r() * 40), r() < 0.5));
  }
  // avancees ponctuelles devant la bande
  out.push(P('falaise_basse_troncon', 2000, bottom + 34), P('falaise_basse_troncon', 2330, bottom + 30, true));
  out.unshift(P('falaise_coin', CLIFF.x0 - 74, bottom + 2, true));
  return out;
}

// ---------------------------------------------------------------------------
// Details de sol semes au hasard (jamais en grille)
// ---------------------------------------------------------------------------
const pick = <T,>(r: () => number, list: T[]) => list[Math.floor(r() * list.length)];
const nums = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}_${i + 1}` as DecorName);
const HERBES = [...nums('sol_herbe', 8), ...nums('sol_fleur', 9)];
const MOUSSES = [...nums('sol_mousse', 5), ...nums('sol_paves_casses', 6)];
const FLAQUES = nums('sol_flaque', 13);
const FEUILLES = nums('sol_feuilles', 15);
const OMBRES = nums('sol_ombre', 6);
// seme des details autour de points (x, y) avec un ecart aleatoire
function sprinkle(points: Pt[], kinds: DecorName[], seed: number, spread: number, keep = 1): AgoraProp[] {
  const r = seeded(seed);
  const out: AgoraProp[] = [];
  for (const [x, y] of points) {
    if (r() > keep) continue;
    out.push(P(pick(r, kinds), Math.round(x + (r() - 0.5) * spread * 2), Math.round(y + (r() - 0.5) * spread), r() < 0.5));
  }
  return out;
}
// points le long d'une polyligne (tous les step px)
function along(pts: Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Marche rond : etals tournes vers le centre (face au nord, de cote a l'est / ouest, de dos au sud)
// ---------------------------------------------------------------------------
function stallFacing(deg: number, color: number): { k: DecorName; flip: boolean } {
  const c = ((color % 4) + 1) as 1 | 2 | 3 | 4;
  const a = ((deg % 360) + 360) % 360; // 0 = est, 90 = sud (y vers le bas)
  if (a > 245 && a < 295) return { k: `etal_${c}` as DecorName, flip: false }; // nord : de face
  if (a >= 295 && a < 338) return { k: `etal_diag_${c}` as DecorName, flip: false }; // nord-est : diagonale vers le sud-ouest
  if (a > 202 && a <= 245) return { k: `etal_diag_${c}` as DecorName, flip: true }; // nord-ouest : diagonale vers le sud-est
  // etals de cote larges (66 px, P13v3) : _droite = fond a gauche, comptoir ouvert vers la droite (est) ; _gauche = miroir
  const col = ['bleu', 'rouge', 'ocre', 'vert'][c - 1];
  if (a >= 338 || a < 40) return { k: `etal_cote_large_${col}_gauche` as DecorName, flip: false }; // est : comptoir vers l'ouest
  if (a > 140 && a <= 202) return { k: `etal_cote_large_${col}_droite` as DecorName, flip: false }; // ouest : comptoir vers l'est
  return { k: `etal_dos_${c}` as DecorName, flip: a > 90 }; // sud : vus de dos
}

const marketStalls: AgoraProp[] = (() => {
  const r = seeded(77);
  const out: AgoraProp[] = [];
  // angles irreguliers, ouvertures vers la rue du marche (nord-ouest) et la rue du sud (ouest)
  const angles = [250, 287, 322, 348, 26, 52, 82, 108, 136, 174, 214]; // etals de cote larges a l'est : un peu ecartes
  angles.forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const rad = 150 + r() * 22;
    const { k, flip } = stallFacing(deg, i);
    out.push(P(k, Math.round(MARKET.x + Math.cos(a) * rad), Math.round(MARKET.y + Math.sin(a) * rad * 0.76), flip));
  });
  return out;
})();

// ---------------------------------------------------------------------------
// Plan de la ville
// ---------------------------------------------------------------------------
const BASE_PROPS: AgoraProp[] = [
  // === temple de Poseidon et allee de cypres ===
  P('temple_poseidon', 1200, 330),
  ...grove(1200, 60, 320, 40, 9, 11, ['pin_1', 'pin_2', 'cypres_1', 'olivier_1'], 0),
  // terrasse haute : mur de soutenement, grand escalier dans l'axe du temple, allee de cypres en bas et en haut
  ...terrace(TERRACE_TEMPLE),
  P('cypres_1', 1092, 404), P('cypres_2', 1308, 406), P('cypres_2', 1090, 584), P('cypres_1', 1310, 586),
  P('autel_votif', 1040, 390), P('autel_votif', 1360, 390), P('pot_fleurs', 1140, 410), P('pot_fleurs', 1262, 410),
  P('banniere_bleue', 1104, 560), P('banniere_bleue', 1296, 560, true),
  P('fontaine_murale', 990, 536), ...sprinkle([[960, 548], [1020, 552], [990, 560]], FLAQUES, 301, 14),
  ...sprinkle(along([[700, 504], [1110, 504]], 34), HERBES, 302, 10, 0.6),
  ...sprinkle(along([[1290, 504], [1700, 504]], 34), HERBES, 303, 10, 0.6),
  P('sol_lierre_2', 1440, 501), P('sol_lierre_5', 1340, 501), P('sol_lierre_3', 1070, 501),

  // === grande place ===
  P('statue_guerrier', 1036, 666), P('statue_athena', 1364, 666),
  P('statue_athlete', 1036, 994), P('statue_guerrier', 1364, 994, true),
  ...[32, 58, 122, 148, 212, 238, 302, 328].map((deg) => {
    const a = (deg * Math.PI) / 180;
    // sur les cotes est / ouest le banc longe la place du nord au sud (vu en long)
    const side = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a));
    return P(side ? 'banc_cote' : 'banc', Math.round(PLAZA.x + Math.cos(a) * 206), Math.round(PLAZA.y + Math.sin(a) * 206 + (side ? 16 : 8)));
  }),
  P('brasero_trepied', 1150, 788), P('brasero_trepied', 1250, 788),
  P('plante_pot', 1010, 610), P('plante_pot', 1392, 612), P('pot_fleurs', 990, 1050), P('pot_fleurs', 1410, 1048),

  // === quartier nord-ouest ===
  // facades sur l'avenue (auvent, taverne), maison d'angle sur la rue nord-ouest
  P('maison_auvent', 404, 700), TAVERNE, P('maison_angle', 866, 730),
  ...heap(492, 714, ['tonneau', 'tonneau', 'amphore_1', 'jarre'], 3),
  ...heap(660, 712, ['amphore_2', 'amphore_3', 'plante_pot'], 4),
  P('banniere_rouge', 950, 752),
  // le long de la rue nord-ouest : maisons de cote (facade vers la rue a l'ouest)
  P('maison_cote_2', 850, 562, true), P('maison_cote_1', 820, 395, true), // (decalee : son toit ne recouvre plus la cour ni la maison du sud)
  ...heap(920, 580, ['caisse', 'sac_1', 'panier'], 5),
  // placette nord-ouest (puits) et maisons autour
  P('maison_3', 486, 410), P('maison_cote_3', 372, 560), // (sa facade n'est plus cachee par le toit de la maison a auvent)
  P('puits', 600, 520), P('banc', 560, 456), ...heap(652, 560, ['seau', 'jarre', 'sac_2'], 6),
  P('olivier_2', 510, 600),
  // cour fermee au nord (maison de face, muret a portail, treille, appentis)
  P('maison_2', 760, 176), P('muret_portail', 720, 250), P('treille', 820, 250), P('appentis', 556, 262),
  ...heap(770, 214, ['tonneau', 'bois'], 7),

  // === petit bois du nord-ouest (bord de carte) ===
  ...grove(170, 330, 175, 300, 26, 31, ['pin_1', 'pin_2', 'olivier_1', 'olivier_2', 'cypres_1', 'cypres_2', 'pin_1']),
  ...grove(440, 120, 120, 60, 6, 32, ['pin_2', 'olivier_1', 'cypres_2']),
  P('colonne_brisee', 240, 640), P('colonne_couchee', 120, 680), P('rocher', 60, 650),
  P('borne_milliaire', 196, 714), // borne au bord de la route de l'ouest

  // === quartier nord-est ===
  P('stoa', 1590, 726),
  P('maison_3', 1962, 724), P('maison_auvent', 2110, 712, true),
  ...heap(1880, 740, ['caisse', 'tonneau', 'sac_1'], 8),
  ...heap(2056, 730, ['amphore_1', 'jarre'], 9),
  // rue nord-est : maison de cote (facade vers la rue a l'est), placette avec bassin
  P('maison_cote_1', 1664, 560), P('maison_cote_3', 1700, 364),
  P('sanctuaire', 1956, 414), P('maison_cote_2', 2094, 560, true),
  P('bassin', 1912, 520), P('statue_athena', 1990, 590), ...heap(1850, 572, ['vase', 'plante_pot', 'amphore_2'], 10),
  // cour au nord-est
  P('maison_2', 2200, 330, true), P('muret_portail', 2206, 420), P('treille', 2112, 424, true),
  ...heap(2290, 410, ['tonneau', 'caisse', 'cageot_1'], 12),
  // jardinet et bosquets
  ...grove(1500, 250, 140, 70, 7, 42),
  // petite foret du nord-est
  ...grove(2230, 150, 200, 110, 16, 43, ['pin_1', 'pin_2', 'cypres_1', 'olivier_2', 'pin_2']),

  // === porte est (vers les plaines) ===
  // remparts de part et d'autre de la porte (tours aux extremites interieures)
  ...run('rempart_troncon', 2254, 2448, 708), P('tour_rempart', 2230, 716),
  ...run('rempart_troncon', 2254, 2448, 942), P('tour_rempart', 2230, 950),
  P('banniere_rouge', 2190, 712), P('banniere_rouge', 2190, 858, true),
  // panneau au carrefour de l'avenue est et de la rue du marche
  P('panneau_route', 1712, 852),
  P('sol_lierre_4', 2290, 709), P('sol_lierre_1', 2370, 943),

  // === sud de l'avenue est : maisons vues de dos (leur facade donne sur l'avenue) ===
  P('maison_dos_2', 1556, 1012), P('maison_dos_1', 2030, 990), P('maison_dos_3', 2196, 1010, true),
  ...heap(1640, 1020, ['tonneau', 'seau'], 13),
  // maisons de face sur la rue du sud (vers le marche), jardinet derriere
  P('maison_5', 1340, 1218), P('maison_1', 1532, 1186, true),
  ...heap(1420, 1228, ['amphore_1', 'jarre', 'plante_pot'], 29), ...heap(1620, 1198, ['caisse', 'sac_1'], 30),
  ...grove(1470, 1080, 70, 34, 4, 81, ['olivier_1', 'cypres_2', 'citronnier'], 0.5),

  // === marche rond (sud-est) ===
  P('bassin', MARKET.x, MARKET.y + 22),
  ...marketStalls,
  P('etal_angle', 1700, 1372), P('etal_double', 1996, 1368),
  P('charrette_marchand', 1716, 1100),
  ...heap(1694, 1210, ['caisses_1', 'cageot_1', 'panier', 'sac_1'], 14),
  ...heap(1990, 1050, ['caisses_2', 'tonneau', 'amphore_1'], 15),
  ...heap(1880, 1290, ['cageot_2', 'panier', 'vase', 'sac_2'], 16),
  ...heap(1786, 1290, ['amphore_2', 'amphore_3', 'jarre'], 17),
  ...heap(1904, 1134, ['cageot_1', 'pot'], 18),
  // forge de Damon (facade de face, cour dallee)
  FORGE, P('brasero_bas', 2096, 1262), P('bois', 2290, 1300), P('ratelier_lances', 2300, 1210),
  P('appentis', 2300, 1150, true), P('bouclier', 2136, 1318), P('tonneau', 2268, 1246),
  ...grove(2250, 1010, 70, 60, 4, 51, ['olivier_2', 'cypres_1', 'figuier'], 0.8),
  // petite ferme au bord de la falaise, derriere la cour de la forge : meule, enclos a chevres, abreuvoir, poulailler
  P('meule_foin', 2086, 1388), P('enclos_chevres', 2162, 1390), P('abreuvoir', 2228, 1384), P('poulailler', 2290, 1388, true),
  P('sol_herbe_3', 2120, 1394), P('sol_herbe_6', 2250, 1392),
  // charrette de foin a l'entree du marche (rue du sud)
  P('charrette_foin', 1620, 1300),

  // === sud-ouest : maisons de dos le long de l'avenue, jardin de soins ===
  P('maison_dos_1', 452, 960),
  ...heap(520, 984, ['tonneau', 'caisse'], 19),
  P('fontaine_poseidon', FOUNTAIN.x, FOUNTAIN.y + 40),
  INFIRMERIE,
  ...grove(990, 1000, 70, 60, 5, 61, ['olivier_1', 'olivier_2', 'citronnier'], 0.6),
  ...grove(1010, 1262, 70, 40, 5, 62, ['cypres_1', 'figuier', 'olivier_2'], 0.6),
  ...grove(700, 1290, 60, 26, 4, 63, ['citronnier', 'cypres_2', 'olivier_1'], 0.7),
  P('pot_fleurs', 760, 1236), P('pot_fleurs', 900, 1236), P('banc', 752, 1292), P('banc', 912, 1290),
  P('vigne', 600, 1214), P('chouette', 1060, 1180),
  ...heap(560, 1458, ['tonneau', 'seau', 'panier'], 28),

  // === port ouest : placette des pecheurs, quai, pontons ===
  P('entrepot', 566, 1110), P('grue', 378, 1352), P('tente_marchand', 486, 1232), P('etal_dos_4', 600, 1236),
  ...heap(640, 1130, ['tonneau', 'tonneau', 'caisse', 'panier'], 22),
  ...heap(470, 1010, ['caisses_2', 'filet_petit', 'seau'], 23),
  // bord nord du port : quai de pierre raccordable
  ...run('quai_droit_troncon', -94, 310, 920),
  ...sprinkle(along([[330, 900], [420, 1400]], 60), FLAQUES, 304, 14, 0.7),
  P('ponton_h', 268, 960), P('ponton_h', 184, 960), P('ponton_h', 100, 960),
  P('ponton_h', 268, 1220), P('ponton_h', 184, 1220), P('ponton_h', 100, 1220),
  P('bitte', 326, 958), P('bitte', 326, 1218),
  P('barque_filet', 170, 1110), P('barque', 170, 1360, true), P('marchand', 90, 1640),
  P('filet', 404, 1066), P('corde', 340, 1010), P('ancre', 362, 1130), P('rames', 410, 1300),
  P('filets_nasses', 338, 1176), // filets et nasses au bord du quai
  ...heap(364, 900, ['caisses_1', 'tonneau', 'sac_2'], 24), ...heap(390, 1196, ['tonneau', 'caisse', 'amphore_1'], 25),
  ...heap(400, 1410, ['caisses_2', 'cageot_2'], 26),

  // === plage et mer au sud ===
  P('ponton_v', 1183, 1532), P('ponton_v', 1217, 1532), P('ponton_v', 1183, 1582), P('ponton_v', 1217, 1582),
  P('ponton_v', 1183, 1632), P('ponton_v', 1217, 1632),
  ...terrace(TERRACE_BEACH),
  P('sol_lierre_2', 700, 1424), P('sol_lierre_6', 860, 1410), P('sol_lierre_3', 1400, 1424),
  // falaises du sud-est au-dessus de la mer, rochers dans l'eau
  ...cliffBand(),
  P('trireme', 650, 1750), P('marchand', 1730, 1734, true), P('barque', 1420, 1620), P('barque_filet', 940, 1610, true),
  P('phare', 2190, 1720), P('rocher', 330, 1590), P('rocher', 1570, 1546),
  P('filet_petit', 1520, 1440), P('rames', 950, 1450), P('corde', 1620, 1430),
  ...grove(1490, 1430, 60, 16, 3, 71, ['buisson_vert', 'laurier', 'buisson_creme'], 0),
  ...grove(560, 1430, 80, 16, 3, 72, ['buisson_creme', 'rocher', 'buisson_vert'], 0),
  ...heap(1300, 1434, ['cageot_1', 'panier'], 27),

  // === lampadaires : le long des avenues et autour de la grande place ===
  ...lampsAlong(AVE_W, [300, 540, 860]),
  ...lampsAlong(AVE_E, [300, 620]),
  ...lampsAlong(AVE_S, [150]),
  ...[200, 160, 340, 20, 248, 292].map((deg) => {
    const a = (deg * Math.PI) / 180;
    const px = PLAZA.x + Math.cos(a) * (PLAZA.r + 30);
    return lamp(px, PLAZA.y + Math.sin(a) * (PLAZA.r + 30) + 20, PLAZA.x);
  })
];

// details semes : ombres et feuilles sous les arbres, mousse et paves casses dans les ruelles,
// herbe et fleurs en bord de jardins et au pied des murs, flaques pres des fontaines, lierre sur quelques facades
function details(base: AgoraProp[]): AgoraProp[] {
  const r = seeded(4242);
  const out: AgoraProp[] = [];
  for (const p of base) {
    const k = p.k as string;
    if (/^(olivier|pin_|citronnier|figuier)/.test(k)) {
      if (r() < 0.85) out.push(P(pick(r, OMBRES), p.x + 6 + Math.round(r() * 8), p.y + 4, r() < 0.5));
      if (r() < 0.6) out.push(P(pick(r, FEUILLES), p.x + Math.round((r() - 0.5) * 70), p.y + 4 + Math.round(r() * 12), r() < 0.5));
    } else if (k.startsWith('cypres')) {
      if (r() < 0.5) out.push(P(pick(r, OMBRES), p.x + 6, p.y + 3));
    } else if (k === 'fontaine_poseidon' || k === 'bassin' || k === 'puits') {
      out.push(P(pick(r, FLAQUES), p.x - 40 + Math.round(r() * 20), p.y + 6), P(pick(r, FLAQUES), p.x + 30 + Math.round(r() * 14), p.y + 10));
    } else if ((k.startsWith('maison_cote') || k.startsWith('maison_dos') || k === 'maison_angle' || k === 'entrepot') && r() < 0.55) {
      const [w] = DECOR_SIZES[p.k];
      out.push(P(pick(r, ['sol_lierre_1', 'sol_lierre_5', 'sol_lierre_2'] as DecorName[]), Math.round(p.x + (r() < 0.5 ? -1 : 1) * w * 0.4), p.y + 1));
      out.push(P(pick(r, HERBES), Math.round(p.x + (r() - 0.5) * w * 0.8), p.y + 6));
    }
  }
  for (const st of [RUELLE_W, RUELLE_E, RUE_NW, RUE_NE, RUE_MARCHE]) out.push(...sprinkle(along(st.pts, 64), MOUSSES, Math.round(st.pts[0][0]), st.w * 0.3, 0.55));
  out.push(...sprinkle(along([[TERRACE_BEACH.x0 - 140, TERRACE_BEACH.y + 6], [TERRACE_BEACH.x1 + 140, TERRACE_BEACH.y + 6]], 44), HERBES, 311, 8, 0.55));
  for (const g of AGORA_GROUND) {
    if (g.trim !== 'grass' || g.shape.kind !== 'poly') continue;
    out.push(...sprinkle(along([...g.shape.pts, g.shape.pts[0]], 46), HERBES, Math.round(g.shape.pts[0][0]), 12, 0.6));
  }
  void r;
  return out;
}

export const AGORA_PROPS: AgoraProp[] = [...BASE_PROPS, ...details(BASE_PROPS)];

// ---------------------------------------------------------------------------
// Villageois de decor (client seulement, aucune interaction) : promeneurs sur des chemins libres, ou immobiles
// ---------------------------------------------------------------------------
export type VillagerDir = 'bas' | 'haut' | 'gauche' | 'droite';
export interface AgoraVillager {
  color: 'blanc' | 'bleu' | 'brun' | 'gris' | 'ocre' | 'olive' | 'rouge' | 'safran';
  path?: Pt[]; // chemin parcouru (aller-retour, ou boucle si loop)
  loop?: boolean;
  speed?: number;
  at?: Pt; // immobile
  face?: VillagerDir; // ce qu'il regarde
  kind?: 'femme' | 'vieux' | 'vieille' | 'garcon' | 'fille'; // absent = villageois homme
}
const ring = (cx: number, cy: number, rx: number, ry: number, n: number): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [Math.round(cx + Math.cos((i / n) * Math.PI * 2) * rx), Math.round(cy + Math.sin((i / n) * Math.PI * 2) * ry)]);
export const AGORA_VILLAGERS: AgoraVillager[] = [
  { color: 'bleu', path: [[220, 784], [480, 762], [700, 770]], speed: 32 },
  { color: 'rouge', path: ring(PLAZA.x, PLAZA.y + 10, 128, 118, 14), loop: true, speed: 26 },
  { color: 'ocre', path: [[1480, 800], [1760, 782], [2080, 778]], speed: 30 },
  { color: 'blanc', path: [[1196, 1100], [1190, 1230], [1204, 1320]], speed: 24 },
  { color: 'olive', path: [[712, 744], [742, 640], [706, 520], [654, 432]], speed: 28 },
  { color: 'safran', path: ring(MARKET.x, MARKET.y + 2, 92, 54, 12), loop: true, speed: 22 },
  { color: 'gris', path: [[372, 890], [372, 995]], speed: 20 }, // s'arrete avant Neree (372, 1050)
  { color: 'brun', path: [[660, 1454], [1100, 1456]], speed: 30 },
  { color: 'rouge', path: [[1792, 772], [1822, 640], [1778, 500]], speed: 27 },
  { color: 'bleu', path: [[1240, 1282], [1420, 1262], [1600, 1218]], speed: 29 },
  { color: 'gris', at: [MARKET.x - 40, MARKET.y - 58], face: 'haut' },
  { color: 'blanc', at: [556, 542], face: 'droite' },
  { color: 'ocre', at: [1160, 384], face: 'haut' },
  { color: 'olive', at: [904, 1176], face: 'gauche' },
  { color: 'safran', at: [1010, 1470], face: 'bas' },
  { color: 'brun', at: [520, 1152], face: 'haut' },
  // femmes, anciens et enfants (pas d'accessoire) : anciens lents, enfants rapides autour de la place
  { kind: 'femme', color: 'rouge', path: [[220, 800], [480, 778], [700, 786]], speed: 30 },
  { kind: 'femme', color: 'safran', path: ring(MARKET.x, MARKET.y + 2, 140, 88, 14), loop: true, speed: 22 },
  { kind: 'femme', color: 'bleu', at: [MARKET.x + 52, MARKET.y - 62], face: 'bas' },
  { kind: 'femme', color: 'ocre', path: [[1480, 816], [1760, 798], [2080, 794]], speed: 28 },
  { kind: 'vieux', color: 'blanc', path: [[1214, 1110], [1208, 1240]], speed: 14 },
  { kind: 'vieux', color: 'brun', at: [PLAZA.x + 150, PLAZA.y + 150], face: 'gauche' },
  { kind: 'vieille', color: 'gris', path: [[700, 1470], [1000, 1472]], speed: 13 },
  { kind: 'vieille', color: 'olive', at: [FOUNTAIN.x + 72, FOUNTAIN.y + 72], face: 'gauche' },
  { kind: 'garcon', color: 'bleu', path: ring(PLAZA.x, PLAZA.y + 10, 190, 170, 16), loop: true, speed: 40 },
  { kind: 'fille', color: 'safran', path: [...ring(PLAZA.x, PLAZA.y + 10, 206, 184, 16).slice(8), ...ring(PLAZA.x, PLAZA.y + 10, 206, 184, 16).slice(0, 8)], loop: true, speed: 38 },
  { kind: 'garcon', color: 'ocre', path: [[1240, 1300], [1420, 1280], [1600, 1236]], speed: 36 },
  { kind: 'fille', color: 'rouge', at: [FOUNTAIN.x + 40, FOUNTAIN.y + 80], face: 'droite' }
];

// emplacements des PNJ (hors collisions, verifies par le test de parcours)
export const AGORA_NPC = {
  lycos: { x: ALTAR.x - 96, y: ALTAR.y + 12 },
  damon: { x: 2150, y: 1276 },
  elena: { x: MARKET.x - 4, y: MARKET.y + 62 },
  cassandre: { x: FOUNTAIN.x, y: FOUNTAIN.y + 84 },
  theron: { x: 2140, y: 852 },
  iris: { x: 1838, y: 448 },
  philon: { x: 662, y: 462 },
  neree: { x: 372, y: 1050 }
};

// ---------------------------------------------------------------------------
// Collisions
// ---------------------------------------------------------------------------
export type FootLook = 'house' | 'stall' | 'olive' | 'cypress' | 'fountain' | 'column' | 'block' | 'rock';

// emprise au sol d'un objet (rectangle de collision) ; null = pas de collision
export function propFootprint(p: AgoraProp): (Rect & { look: FootLook }) | null {
  return propFootprints(p)[0] ?? null;
}

// emprises au sol (plusieurs rectangles pour les escaliers : seulement les rampes laterales)
export function propFootprints(p: AgoraProp): (Rect & { look: FootLook })[] {
  const one = footprintOne(p);
  const k = p.k as string;
  const [W, H] = DECOR_SIZES[p.k];
  if (k === 'escalier_large' && !p.deco) {
    const side = (cx: number) => ({ x: Math.round(cx - 9), y: p.y - H + 4, w: 18, h: H - 6, look: 'block' as FootLook });
    return [side(p.x - W / 2 + 9), side(p.x + W / 2 - 9)];
  }
  return one ? [one] : [];
}

function footprintOne(p: AgoraProp): (Rect & { look: FootLook }) | null {
  const [W, H] = DECOR_SIZES[p.k];
  const k = p.k as string;
  if (p.deco || FLAT.has(p.k) || IN_WATER.has(p.k) || k.startsWith('sol_')) return null;
  const box = (w: number, h: number, look: FootLook, lift = 2, cx = p.x) => ({
    x: Math.round(cx - w / 2),
    y: Math.round(p.y - lift - h),
    w: Math.round(w),
    h: Math.round(h),
    look
  });
  if (k === 'temple_poseidon') return box(W - 34, 190, 'house');
  if (k === 'stoa') return box(W - 20, 84, 'house');
  if (k.startsWith('maison') || ['forge', 'taverne', 'apothicaire', 'entrepot'].includes(k)) return box(W - 16, Math.round(H * 0.4), 'house');
  // relief : la face entiere du mur bloque (on ne passe que par les escaliers)
  if (k === 'mur_droit_troncon' || k === 'mur_droit') return box(W, WALL_H - 2, 'block', 0);
  if (k === 'mur_fin_pente') return box(W * 0.92, H - 10, 'block', 0);
  if (k === 'mur_coin_sortant' || k === 'mur_coin_rentrant' || k === 'mur_coin_rentrant_b') return box(W, WALL_H - 2, 'block', 0);
  if (k === 'mur_pilier') return box(W - 4, WALL_H - 2, 'block', 0);
  if (k.startsWith('falaise')) return box(W, H - 24, 'rock', 0);
  if (k.startsWith('quai_droit')) return box(W, H - 6, 'block', 0);
  if (k === 'rempart_troncon' || k === 'rempart') return box(W, H - 10, 'block', 0);
  if (k === 'tour_rempart') return box(W - 10, 60, 'house');
  if (k === 'grue') return box(W * 0.7, 28, 'block');
  if (k === 'sanctuaire') return box(W * 0.85, 50, 'house');
  if (k === 'fontaine_murale') return box(W * 0.95, 60, 'fountain', 0);
  if (k === 'tour_garde' || k === 'phare') return box(W - 20, 56, 'house');
  if (k === 'muret_portail') return box(W * 0.94, 16, 'block');
  if (k === 'treille') return box(W * 0.9, 16, 'block');
  if (k === 'appentis') return box(W * 0.85, 32, 'house');
  if (k.startsWith('etal_cote')) return box(k.includes('large') ? W - 14 : W - 6, 32, 'stall');
  if (k.startsWith('etal_diag') || k === 'etal_angle') return box(W * 0.78, 30, 'stall');
  if (k.startsWith('etal') || k === 'tente_marchand') return box(W - 12, 24, 'stall');
  if (k === 'charrette_marchand') return box(W * 0.8, 14, 'block');
  // P13 : ferme et divers
  if (k === 'panneau_route') return box(8, 6, 'column', 1);
  if (k === 'borne_milliaire') return box(W * 0.7, 10, 'column', 2);
  if (k === 'charrette_foin') return box(W * 0.8, 16, 'block');
  if (k === 'filets_nasses') return box(W * 0.8, 14, 'block');
  if (k === 'enclos_chevres') return box(W - 4, 30, 'block');
  if (k === 'poulailler') return box(W * 0.85, 22, 'house');
  if (k === 'abreuvoir') return box(W * 0.9, 14, 'block');
  if (k === 'meule_foin') return box(W * 0.8, 18, 'block');
  if (k === 'fontaine_poseidon') return box(W - 18, 56, 'fountain', 4);
  if (['olivier_1', 'olivier_2', 'pin_1', 'pin_2'].includes(k)) return box(30, 16, 'olive', 3);
  if (k === 'citronnier' || k === 'figuier') return box(20, 12, 'olive', 3);
  if (k.startsWith('cypres')) return box(26, 14, 'cypress', 2);
  if (k.startsWith('buisson') || k === 'laurier') return box(W * 0.75, 18, 'olive', 3);
  if (k === 'puits') return box(W * 0.85, 26, 'rock', 3);
  if (k === 'rocher') return box(W * 0.85, 22, 'rock', 3);
  if (k === 'vigne') return box(W * 0.85, 12, 'rock', 2);
  if (k === 'lanterne_pied') return box(8, 6, 'column', 1, p.flip ? p.x + lampOffset() : p.x - lampOffset());
  if (k.startsWith('statue') || k.startsWith('colonne') || k === 'obelisque' || k === 'buste') return box(W * 0.75, 14, 'column', 2);
  if (k.startsWith('banniere') || k.startsWith('oriflamme')) return box(10, 8, 'column', 1);
  if (k === 'bassin') return box(W * 0.92, 26, 'fountain', 2);
  if (k.startsWith('caisses')) return box(W * 0.85, 18, 'block', 2);
  if (k === 'bitte') return box(W * 0.6, 12, 'block', 2);
  if (k === 'autel_brasero') return box(W * 0.7, 14, 'block', 2); // base reelle de l'autel (marches)
  if (k === 'banc_cote') return box(10, 22, 'block', 3);
  if (k === 'estrade' || k === 'panneau') return box(W * 0.85, 22, 'block', 2);
  // petits objets (moins de 24 px de large) : on les contourne ou on passe a cote, jamais bloquants
  if (W < 24) return null;
  // petits accessoires : collision seulement s'ils ne sont pas minuscules
  if (W * H < 330) return null;
  return box(Math.max(8, W * 0.8), Math.min(10, H * 0.4), 'block', 2);
}

// rectangles d'eau infranchissables (le ponton sud reste praticable)
export const AGORA_WATER: Rect[] = [
  { x: -BIG, y: QUAY_Y0, w: QUAY_X + BIG, h: AGORA_H + BIG },
  { x: QUAY_X, y: SEA_Y + 10, w: PIER.x0 - QUAY_X, h: AGORA_H },
  { x: PIER.x1, y: SEA_Y + 10, w: AGORA_W - PIER.x1 + BIG, h: AGORA_H },
  { x: PIER.x0, y: PIER.y1, w: PIER.x1 - PIER.x0, h: AGORA_H }
];
