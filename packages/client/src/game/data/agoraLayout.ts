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
export const AGORA_EDGE_SPAWN = { west: { x: 120, y: 776 }, east: { x: 2270, y: 768 } };

// ---------------------------------------------------------------------------
// Rues (polylignes lissees a la peinture ; largeur en px)
// ---------------------------------------------------------------------------
type Pt = [number, number];
interface Street { pts: Pt[]; w: number }
const AVE_W: Street = { pts: [[-200, 782], [160, 774], [420, 752], [700, 764], [980, 812]], w: 124 };
const AVE_E: Street = { pts: [[1420, 812], [1700, 776], [1960, 784], [2200, 764], [2600, 772]], w: 116 };
const AVE_S: Street = { pts: [[1200, 1060], [1186, 1250], [1214, 1390], [1200, 1494]], w: 120 };
const AVE_N: Street = { pts: [[1200, 580], [1200, 392]], w: 124 };
const RUE_NW: Street = { pts: [[706, 760], [744, 640], [706, 520], [648, 420], [618, 300], [646, 130]], w: 88 };
const RUE_NE: Street = { pts: [[1792, 778], [1824, 640], [1776, 500], [1802, 360], [1766, 140]], w: 88 };
const RUE_MARCHE: Street = { pts: [[1760, 790], [1792, 900], [1836, 1010]], w: 92 };
const RUE_SUD: Street = { pts: [[1206, 1320], [1420, 1300], [1652, 1240]], w: 92 };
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
  // sol de la cite (pave irregulier) : bordure de pierres taillees et herbe qui deborde vers la campagne
  {
    tile: 'paves_mixtes',
    shape: poly([380, 330], [520, 190], [760, 140], [1000, 150], [1430, 140], [1700, 180], [1980, 230], [2150, 330], [2330, 470], [2330, 1390], [1500, 1396], [1000, 1392], [430, 1394], [380, 900]),
    wobble: 16,
    trim: 'curb',
    tint: 'rgba(70, 45, 25, 0.10)'
  },
  // quai de pierre grise du port
  { tile: 'paves_gris', shape: rect(QUAY_X, QUAY_Y0 - 40, 130, SEA_Y - QUAY_Y0 - 30), edge: { color: '#4a4038', width: 3 }, quay: true },
  // jardins et jardinets (herbe sur le pave : margelle de pierre + touffes)
  { tile: 'herbe', shape: poly([660, 900], [1080, 930], [1100, 1380], [650, 1384], [610, 1140]), wobble: 14, trim: 'grass' },
  { tile: 'herbe_fleurie', shape: poly([700, 1130], [960, 1120], [990, 1320], [720, 1330]), wobble: 16 },
  { tile: 'herbe', shape: poly([890, 420], [1010, 430], [1020, 560], [910, 572]), wobble: 10, trim: 'grass' },
  { tile: 'herbe', shape: poly([1400, 430], [1560, 420], [1590, 560], [1410, 576]), wobble: 10, trim: 'grass' },
  { tile: 'herbe', shape: poly([2160, 880], [2330, 880], [2330, 1150], [2190, 1170], [2140, 1020]), wobble: 14, trim: 'grass' },
  { tile: 'herbe', shape: poly([440, 280], [560, 250], [580, 330], [460, 350]), wobble: 10, trim: 'grass' },
  { tile: 'herbe', shape: poly([2040, 380], [2190, 360], [2210, 470], [2060, 490]), wobble: 10, trim: 'grass' },
  // chemins de terre (bord sombre et cailloux)
  { tile: 'chemin_terre', shape: path(CHEMIN_JARDIN), trim: 'dirt' },
  { tile: 'chemin_terre', shape: path(CHEMIN_FORET), trim: 'dirt' },
  // ruelles en pave gris, rues secondaires claires (trottoir + caniveau)
  { tile: 'paves_gris', shape: path(RUELLE_W), trim: 'street' },
  { tile: 'paves_gris', shape: path(RUELLE_E), trim: 'street' },
  { tile: 'paves_clairs', shape: path(RUE_NW), trim: 'street', tint: 'rgba(255, 250, 235, 0.16)' },
  { tile: 'paves_clairs', shape: path(RUE_NE), trim: 'street', tint: 'rgba(255, 250, 235, 0.16)' },
  { tile: 'paves_clairs', shape: path(RUE_MARCHE), trim: 'street', tint: 'rgba(255, 250, 235, 0.16)' },
  { tile: 'paves_clairs', shape: path(RUE_SUD), trim: 'street', tint: 'rgba(255, 250, 235, 0.16)' },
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
  { tile: 'paves_clairs', shape: path(AVE_W), trim: 'street', tint: 'rgba(255, 250, 235, 0.22)' },
  { tile: 'paves_clairs', shape: path(AVE_E), trim: 'street', tint: 'rgba(255, 250, 235, 0.22)' },
  { tile: 'paves_clairs', shape: path(AVE_S), trim: 'street', tint: 'rgba(255, 250, 235, 0.22)' },
  { tile: 'paves_clairs', shape: path(AVE_N), trim: 'street', tint: 'rgba(255, 250, 235, 0.22)' },
  // parvis du temple
  { tile: 'dalles', shape: poly([1040, 386], [1360, 386], [1336, 474], [1066, 474]), trim: 'curb' },
  // grande place circulaire
  { tile: 'paves_gris', shape: circle(PLAZA.x, PLAZA.y, PLAZA.r + 10), trim: 'curb' },
  { tile: 'dalles', shape: circle(PLAZA.x, PLAZA.y, PLAZA.r), edge: { color: '#7d6a52', width: 2 } },
  { tile: 'dalles_losanges', shape: circle(PLAZA.x, PLAZA.y, 150), trim: 'curb' }
];

// tuiles posees une seule fois (pas en repetition)
export const AGORA_STAMPS: { tile: SolName; x: number; y: number }[] = [
  { tile: 'medaillon_trident', x: PLAZA.x - 40, y: PLAZA.y - 40 }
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
}

// objets plats poses au sol : jamais devant le joueur, pas de collision
const FLAT = new Set<DecorName>([
  'filet', 'ponton_h', 'ponton_v', 'ponton_angle', 'ponton_echelle',
  'corde', 'filet_petit', 'ancre', 'rames', 'parchemins', 'carte_1', 'parchemin', 'carte_2',
  'cor', 'couronne', 'epee', 'masse'
]);
// objets dans l'eau (pas de collision : l'eau bloque deja)
const IN_WATER = new Set<DecorName>(['trireme', 'marchand', 'barque', 'barque_filet', 'phare']);

export const isFlatProp = (k: DecorName) => FLAT.has(k);
export const isWaterProp = (k: DecorName) => IN_WATER.has(k);

const P = (k: DecorName, x: number, y: number, flip = false): AgoraProp => ({ k, x, y, flip });

// portes des maisons vues de face (fraction de la largeur ou se trouve la porte principale)
export const DOOR_AT: Partial<Record<DecorName, number>> = {
  maison_1: 0.74,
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
export const TAVERNE = P('maison_4', 582, 692);
export const FORGE = P('maison_1', 2190, 1236);
export const INFIRMERIE = P('maison_5', 724, 1046);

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
// Marche rond : etals tournes vers le centre (face au nord, de cote a l'est / ouest, de dos au sud)
// ---------------------------------------------------------------------------
function stallFacing(deg: number, color: number): { k: DecorName; flip: boolean } {
  const c = ((color % 4) + 1) as 1 | 2 | 3 | 4;
  const a = ((deg % 360) + 360) % 360; // 0 = est, 90 = sud (y vers le bas)
  if (a > 245 && a < 295) return { k: `etal_${c}` as DecorName, flip: false }; // nord : de face
  if (a >= 295 && a < 338) return { k: `etal_diag_${c}` as DecorName, flip: false }; // nord-est : diagonale vers le sud-ouest
  if (a > 202 && a <= 245) return { k: `etal_diag_${c}` as DecorName, flip: true }; // nord-ouest : diagonale vers le sud-est
  if (a >= 338 || a < 40) return { k: `etal_cote_${c}` as DecorName, flip: false }; // est : comptoir vers l'ouest
  if (a > 140 && a <= 202) return { k: `etal_cote_${c}` as DecorName, flip: true }; // ouest : comptoir vers l'est
  return { k: `etal_dos_${c}` as DecorName, flip: a > 90 }; // sud : vus de dos
}

const marketStalls: AgoraProp[] = (() => {
  const r = seeded(77);
  const out: AgoraProp[] = [];
  // angles irreguliers, ouvertures vers la rue du marche (nord-ouest) et la rue du sud (ouest)
  const angles = [250, 287, 322, 354, 22, 52, 82, 108, 136, 174, 214];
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
export const AGORA_PROPS: AgoraProp[] = [
  // === temple de Poseidon et allee de cypres ===
  P('temple_poseidon', 1200, 392),
  ...grove(1200, 70, 300, 46, 9, 11, ['pin_1', 'pin_2', 'cypres_1', 'olivier_1'], 0),
  P('cypres_1', 1112, 446), P('cypres_2', 1288, 448), P('cypres_2', 1114, 520), P('cypres_1', 1290, 522),
  P('autel_votif', 1050, 404), P('autel_votif', 1350, 404), P('pot_fleurs', 1072, 470), P('pot_fleurs', 1330, 470),
  P('banniere_bleue', 1062, 548), P('banniere_bleue', 1338, 548, true),

  // === grande place ===
  P('statue_guerrier', 1036, 666), P('statue_athena', 1364, 666),
  P('statue_athlete', 1036, 994), P('statue_guerrier', 1364, 994, true),
  ...[32, 58, 122, 148, 212, 238, 302, 328].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return P('banc', Math.round(PLAZA.x + Math.cos(a) * 206), Math.round(PLAZA.y + Math.sin(a) * 206 + 8));
  }),
  P('brasero_trepied', 1150, 788), P('brasero_trepied', 1250, 788),
  P('plante_pot', 1010, 610), P('plante_pot', 1392, 612), P('pot_fleurs', 990, 1050), P('pot_fleurs', 1410, 1048),

  // === quartier nord-ouest ===
  // facades sur l'avenue (auvent, taverne), maison d'angle sur la rue nord-ouest
  P('maison_auvent', 404, 700), TAVERNE, P('maison_1', 866, 728),
  ...heap(492, 714, ['tonneau', 'tonneau', 'amphore_1', 'jarre'], 3),
  ...heap(660, 712, ['amphore_2', 'amphore_3', 'plante_pot'], 4),
  P('banniere_rouge', 950, 752),
  // le long de la rue nord-ouest : maisons de cote (facade vers la rue a l'ouest)
  P('maison_cote_2', 850, 562, true), P('maison_cote_1', 776, 386, true),
  ...heap(920, 580, ['caisse', 'sac_1', 'panier'], 5),
  // placette nord-ouest (puits) et maisons autour
  P('maison_3', 470, 424), P('maison_cote_3', 380, 588),
  P('puits', 600, 520), P('banc', 560, 456), ...heap(652, 560, ['seau', 'jarre', 'sac_2'], 6),
  P('olivier_2', 510, 600),
  // cour fermee au nord (maison de face, muret a portail, treille, appentis)
  P('maison_2', 760, 236), P('muret_portail', 760, 318), P('treille', 860, 318), P('appentis', 556, 262),
  ...heap(700, 300, ['tonneau', 'bois'], 7),
  // jardinet entre la rue et le temple
  ...grove(950, 492, 46, 50, 3, 21, ['cypres_1', 'citronnier', 'figuier'], 0.7),

  // === petit bois du nord-ouest (bord de carte) ===
  ...grove(170, 330, 175, 300, 26, 31, ['pin_1', 'pin_2', 'olivier_1', 'olivier_2', 'cypres_1', 'cypres_2', 'pin_1']),
  ...grove(440, 120, 120, 60, 6, 32, ['pin_2', 'olivier_1', 'cypres_2']),
  P('colonne_brisee', 240, 640), P('colonne_couchee', 120, 680), P('rocher', 60, 650),

  // === quartier nord-est ===
  P('stoa', 1590, 726),
  P('maison_3', 1962, 724), P('maison_auvent', 2140, 712, true), P('tour_garde', 2340, 712),
  ...heap(1880, 740, ['caisse', 'tonneau', 'sac_1'], 8),
  ...heap(2056, 730, ['amphore_1', 'jarre'], 9),
  // rue nord-est : maison de cote (facade vers la rue a l'est), placette avec bassin
  P('maison_cote_1', 1664, 560), P('maison_cote_3', 1700, 364),
  P('maison_5', 1966, 404), P('maison_cote_2', 2094, 560, true),
  P('bassin', 1912, 520), P('statue_athena', 1990, 590), ...heap(1850, 572, ['vase', 'plante_pot', 'amphore_2'], 10),
  // cour au nord-est
  P('maison_2', 2200, 330, true), P('muret_portail', 2206, 420), P('treille', 2112, 424, true),
  ...heap(2290, 410, ['tonneau', 'caisse', 'cageot_1'], 12),
  // jardinet et bosquets
  ...grove(1490, 500, 70, 52, 4, 41, ['olivier_1', 'citronnier', 'cypres_2'], 0.7),
  ...grove(1500, 250, 140, 70, 7, 42),
  // petite foret du nord-est
  ...grove(2230, 150, 200, 110, 16, 43, ['pin_1', 'pin_2', 'cypres_1', 'olivier_2', 'pin_2']),

  // === porte est (vers les plaines) ===
  P('banniere_rouge', 2262, 708), P('banniere_rouge', 2266, 858, true), P('colonne', 2352, 880),
  P('ratelier_lances', 2320, 960), P('bouclier', 2286, 950),

  // === sud de l'avenue est : maisons vues de dos (leur facade donne sur l'avenue) ===
  P('maison_dos_2', 1556, 1012), P('maison_dos_1', 2030, 990), P('maison_dos_3', 2196, 1010, true),
  ...heap(1640, 1020, ['tonneau', 'seau'], 13),
  // maisons de face sur la rue du sud (vers le marche), jardinet derriere
  P('maison_5', 1340, 1258), P('maison_1', 1532, 1224, true),
  ...heap(1420, 1268, ['amphore_1', 'jarre', 'plante_pot'], 29), ...heap(1620, 1236, ['caisse', 'sac_1'], 30),
  ...grove(1470, 1118, 70, 40, 4, 81, ['olivier_1', 'cypres_2', 'citronnier'], 0.5),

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
  FORGE, P('enclume', 2120, 1290), P('brasero_bas', 2100, 1262), P('bois', 2290, 1300), P('ratelier_lances', 2300, 1210),
  P('appentis', 2300, 1150, true), P('bouclier', 2140, 1318),
  ...grove(2250, 1010, 70, 60, 4, 51, ['olivier_2', 'cypres_1', 'figuier'], 0.8),

  // === sud-ouest : maisons de dos le long de l'avenue, jardin de soins ===
  P('maison_dos_1', 452, 960), P('maison_dos_3', 596, 974),
  ...heap(520, 984, ['tonneau', 'caisse'], 19),
  P('fontaine_poseidon', FOUNTAIN.x, FOUNTAIN.y + 40),
  INFIRMERIE,
  ...grove(990, 1000, 70, 60, 5, 61, ['olivier_1', 'olivier_2', 'citronnier'], 0.6),
  ...grove(1010, 1300, 70, 60, 5, 62, ['cypres_1', 'figuier', 'olivier_2'], 0.6),
  ...grove(700, 1320, 60, 40, 4, 63, ['citronnier', 'cypres_2', 'olivier_1'], 0.7),
  P('pot_fleurs', 760, 1236), P('pot_fleurs', 900, 1236), P('banc', 790, 1270), P('banc', 880, 1268),
  P('vigne', 600, 1214), P('chouette', 1060, 1180),
  P('maison_3', 536, 1360), ...heap(616, 1372, ['tonneau', 'plante_pot', 'seau'], 28),

  // === port ouest : placette des pecheurs, quai, pontons ===
  P('tente_marchand', 520, 1090), P('etal_cote_2', 616, 1040, true), P('etal_dos_4', 500, 1170),
  ...heap(580, 1130, ['tonneau', 'tonneau', 'caisse', 'panier'], 22),
  ...heap(460, 1010, ['caisses_2', 'filet_petit', 'seau'], 23),
  P('ponton_h', 268, 960), P('ponton_h', 184, 960), P('ponton_h', 100, 960),
  P('ponton_h', 268, 1220), P('ponton_h', 184, 1220), P('ponton_h', 100, 1220),
  P('bitte', 326, 958), P('bitte', 326, 1218),
  P('barque_filet', 170, 1110), P('barque', 170, 1360, true), P('marchand', 90, 1640),
  P('filet', 404, 1066), P('corde', 340, 1010), P('ancre', 362, 1130), P('rames', 410, 1300),
  ...heap(364, 900, ['caisses_1', 'tonneau', 'sac_2'], 24), ...heap(380, 1260, ['tonneau', 'caisse', 'amphore_1'], 25),
  ...heap(400, 1410, ['caisses_2', 'cageot_2'], 26),

  // === plage et mer au sud ===
  P('ponton_v', 1183, 1532), P('ponton_v', 1217, 1532), P('ponton_v', 1183, 1582), P('ponton_v', 1217, 1582),
  P('ponton_v', 1183, 1632), P('ponton_v', 1217, 1632),
  P('bitte', 1154, 1478), P('bitte', 1246, 1478),
  P('trireme', 650, 1750), P('marchand', 1730, 1734, true), P('barque', 1420, 1620), P('barque_filet', 940, 1610, true),
  P('phare', 2250, 1660), P('rocher', 2100, 1550), P('rocher', 330, 1590), P('rocher', 1570, 1546),
  P('filet_petit', 1520, 1440), P('rames', 950, 1450), P('corde', 1620, 1430),
  ...grove(1490, 1430, 60, 16, 3, 71, ['buisson_vert', 'laurier', 'buisson_creme'], 0),
  ...grove(560, 1430, 80, 16, 3, 72, ['buisson_creme', 'rocher', 'buisson_vert'], 0),
  ...heap(1300, 1434, ['cageot_1', 'panier'], 27),

  // === lampadaires : le long des avenues et autour de la grande place ===
  ...lampsAlong(AVE_W, [300, 540, 860]),
  ...lampsAlong(AVE_E, [300, 620, 860]),
  ...lampsAlong(AVE_S, [80, 230, 380]),
  ...[200, 160, 340, 20, 248, 292].map((deg) => {
    const a = (deg * Math.PI) / 180;
    const px = PLAZA.x + Math.cos(a) * (PLAZA.r + 30);
    return lamp(px, PLAZA.y + Math.sin(a) * (PLAZA.r + 30) + 20, PLAZA.x);
  })
];

// emplacements des PNJ (hors collisions, verifies par le test de parcours)
export const AGORA_NPC = {
  lycos: { x: ALTAR.x - 96, y: ALTAR.y + 12 },
  damon: { x: 2150, y: 1276 },
  elena: { x: MARKET.x - 4, y: MARKET.y + 62 },
  cassandre: { x: FOUNTAIN.x, y: FOUNTAIN.y + 84 },
  theron: { x: 2236, y: 866 },
  iris: { x: 1870, y: 470 },
  philon: { x: 610, y: 470 },
  neree: { x: 372, y: 1050 }
};

// ---------------------------------------------------------------------------
// Collisions
// ---------------------------------------------------------------------------
export type FootLook = 'house' | 'stall' | 'olive' | 'cypress' | 'fountain' | 'column' | 'block' | 'rock';

// emprise au sol d'un objet (rectangle de collision) ; null = pas de collision
export function propFootprint(p: AgoraProp): (Rect & { look: FootLook }) | null {
  const [W, H] = DECOR_SIZES[p.k];
  const k = p.k as string;
  if (FLAT.has(p.k) || IN_WATER.has(p.k)) return null;
  const box = (w: number, h: number, look: FootLook, lift = 2, cx = p.x) => ({
    x: Math.round(cx - w / 2),
    y: Math.round(p.y - lift - h),
    w: Math.round(w),
    h: Math.round(h),
    look
  });
  if (k === 'temple_poseidon') return box(W - 34, 190, 'house');
  if (k === 'stoa') return box(W - 20, 84, 'house');
  if (k.startsWith('maison')) return box(W - 16, Math.round(H * 0.4), 'house');
  if (k === 'tour_garde' || k === 'phare') return box(W - 20, 56, 'house');
  if (k === 'muret_portail') return box(W * 0.94, 16, 'block');
  if (k === 'treille') return box(W * 0.9, 16, 'block');
  if (k === 'appentis') return box(W * 0.85, 32, 'house');
  if (k.startsWith('etal_cote')) return box(W - 6, 34, 'stall');
  if (k.startsWith('etal_diag') || k === 'etal_angle') return box(W * 0.78, 30, 'stall');
  if (k.startsWith('etal') || k === 'tente_marchand') return box(W - 12, 24, 'stall');
  if (k === 'charrette_marchand') return box(W * 0.8, 14, 'block');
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
  if (k === 'autel_brasero' || k === 'estrade' || k === 'panneau') return box(W * 0.85, 22, 'block', 2);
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
