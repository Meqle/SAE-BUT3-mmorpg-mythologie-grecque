// plan de la cite de l'Agora en pixel art (sprites MYTHOS) : sols, objets de decor et collisions
// 1 px de sprite = 1 px du monde (heros 46 px). Chaque objet est pose par le milieu de sa base (x, y = pied).
// Les collisions (solids) sont calculees depuis l'emprise au sol du sprite (bas de l'image).
import type { Rect } from '@greek-myth/shared';
import { DECOR_SIZES, DecorName, SolName } from './mythosSizes';

export const AGORA_W = 2400;
export const AGORA_H = 1760;

// --- reperes de la cite ---
export const PLAZA = { x: 1200, y: 760, r: 262 };
export const AVENUE_EO = { y0: 694, y1: 826 }; // avenue est-ouest (132 px, environ 3 heros)
export const AVENUE_NS = { x0: 1134, x1: 1266 }; // avenue nord-sud
export const QUAY_X = 310; // bord du quai ouest (eau a gauche)
export const QUAY_Y0 = 860; // debut de l'eau du port
export const SEA_Y = 1480; // debut de la mer au sud
export const PIER = { x0: 1180, x1: 1220, y1: 1630 }; // ponton sud praticable (2 ponton_v cote a cote)
export const ALTAR = { x: 1200, y: 712 }; // autel du brasero de Promethee (pied), juste au nord du medaillon
export const FOUNTAIN = { x: 760, y: 1090 }; // centre de la fontaine de Cassandre (soins)
export const MARKET = { x: 1800, y: 1130 }; // place ronde du marche
export const AGORA_SPAWN = { x: 1200, y: 1200 };
// emplacements des PNJ (hors collisions, verifies par le test de parcours)
export const AGORA_NPC = {
  lycos: { x: ALTAR.x - 92, y: ALTAR.y + 10 },
  damon: { x: 2040, y: 1336 },
  elena: { x: MARKET.x, y: MARKET.y + 62 },
  cassandre: { x: FOUNTAIN.x, y: FOUNTAIN.y + 84 },
  theron: { x: 2200, y: 870 },
  iris: { x: 1700, y: 500 },
  philon: { x: 620, y: 500 },
  neree: { x: 372, y: 1040 }
};

// ---------------------------------------------------------------------------
// Sols
// ---------------------------------------------------------------------------
export type GroundShape =
  | { kind: 'rect'; x: number; y: number; w: number; h: number }
  | { kind: 'circle'; cx: number; cy: number; r: number };

export interface GroundLayer {
  tile: SolName;
  shape: GroundShape;
  wobble?: number; // bord irregulier (px)
  border?: { tile: SolName; width: number }; // bande de transition peinte sous la forme, un peu plus large
  edge?: { color: string; width: number }; // trait de bordure (margelle, quai)
  foam?: boolean; // ecume blanche sur le bord (eau)
}

const rect = (x: number, y: number, w: number, h: number): GroundShape => ({ kind: 'rect', x, y, w, h });
const circle = (cx: number, cy: number, r: number): GroundShape => ({ kind: 'circle', cx, cy, r });
const BIG = 400; // debord autour de la carte (vu par la marge de camera)

export const AGORA_GROUND: GroundLayer[] = [
  { tile: 'herbe', shape: rect(-BIG, -BIG, AGORA_W + BIG * 2, AGORA_H + BIG * 2) },
  // plage de sable au bord de la mer (ouest et sud)
  { tile: 'sable', shape: rect(-BIG, QUAY_Y0 - 60, QUAY_X + 100 + BIG, AGORA_H + BIG), wobble: 14 },
  { tile: 'sable', shape: rect(-BIG, SEA_Y - 90, AGORA_W + BIG * 2, AGORA_H + BIG), wobble: 14 },
  // mer : eau claire pres du bord, eau profonde au large
  { tile: 'eau_claire', shape: rect(-BIG, QUAY_Y0, QUAY_X + 12 + BIG, AGORA_H + BIG), wobble: 6, foam: true },
  { tile: 'eau_claire', shape: rect(-BIG, SEA_Y, AGORA_W + BIG * 2, AGORA_H + BIG), wobble: 10, foam: true },
  { tile: 'eau_profonde', shape: rect(-BIG, QUAY_Y0 + 70, QUAY_X - 150 + BIG, AGORA_H + BIG), wobble: 26 },
  { tile: 'eau_profonde', shape: rect(-BIG, SEA_Y + 120, AGORA_W + BIG * 2, AGORA_H + BIG), wobble: 26 },
  // pavage general de la cite
  { tile: 'paves_mixtes', shape: rect(340, 130, 1990, 1262), wobble: 12, border: { tile: 'paves_herbe', width: 22 } },
  // quai de pierre grise du port
  { tile: 'paves_gris', shape: rect(QUAY_X, QUAY_Y0 - 30, 130, SEA_Y - QUAY_Y0 - 50), edge: { color: '#4a4038', width: 3 } },
  // jardins
  { tile: 'herbe', shape: rect(480, 900, 570, 470), wobble: 16, border: { tile: 'paves_herbe', width: 18 } },
  { tile: 'herbe_fleurie', shape: rect(580, 990, 360, 300), wobble: 18 },
  { tile: 'herbe', shape: rect(352, 448, 150, 110), wobble: 14, border: { tile: 'paves_herbe', width: 12 } },
  { tile: 'herbe', shape: rect(2190, 450, 130, 140), wobble: 14, border: { tile: 'paves_herbe', width: 12 } },
  { tile: 'herbe', shape: rect(2060, 920, 260, 250), wobble: 16, border: { tile: 'paves_herbe', width: 14 } },
  { tile: 'herbe', shape: rect(880, 130, 120, 140), wobble: 14, border: { tile: 'paves_herbe', width: 12 } },
  { tile: 'herbe', shape: rect(1400, 130, 120, 140), wobble: 14, border: { tile: 'paves_herbe', width: 12 } },
  // place ronde du marche (sud-est)
  { tile: 'paves_gris', shape: circle(MARKET.x, MARKET.y, 232), edge: { color: '#4a4038', width: 2 } },
  { tile: 'dalles_chevrons', shape: circle(MARKET.x, MARKET.y, 224), edge: { color: '#8a7559', width: 2 } },
  { tile: 'dalles', shape: circle(MARKET.x, MARKET.y, 84), edge: { color: '#7d6a52', width: 2 } },
  // avenues
  { tile: 'paves_clairs', shape: rect(-BIG, AVENUE_EO.y0, AGORA_W + BIG * 2, AVENUE_EO.y1 - AVENUE_EO.y0), wobble: 3, border: { tile: 'paves_herbe', width: 10 } },
  { tile: 'paves_clairs', shape: rect(AVENUE_NS.x0, 440, AVENUE_NS.x1 - AVENUE_NS.x0, SEA_Y - 440 - 6), wobble: 3 },
  // parvis du temple
  { tile: 'dalles', shape: rect(990, 420, 420, 100), edge: { color: '#8a7559', width: 2 } },
  // grande place circulaire
  { tile: 'paves_gris', shape: circle(PLAZA.x, PLAZA.y, PLAZA.r + 10), edge: { color: '#4a4038', width: 2 } },
  { tile: 'dalles', shape: circle(PLAZA.x, PLAZA.y, PLAZA.r), edge: { color: '#7d6a52', width: 2 } },
  { tile: 'dalles_losanges', shape: circle(PLAZA.x, PLAZA.y, 150), edge: { color: '#7d6a52', width: 2 } }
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
  dalles_chevrons: '#e3cfae'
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

// portes des maisons (fraction de la largeur ou se trouve la porte principale)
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

// batiments qui portent une entree (portails devant leur vraie porte)
export const TAVERNE = P('maison_4', 600, 660);
export const FORGE = P('maison_1', 2170, 1300);
export const INFIRMERIE = P('maison_5', 600, 1380);

// lampadaire (lanterne_pied) pose par son poteau : le poteau est a 20 % de la largeur, la lanterne pend du cote oppose
const LAMP_POST = 0.2;
const lampOffset = () => (0.5 - LAMP_POST) * DECOR_SIZES.lanterne_pied[0];
const lamp = (postX: number, y: number, flip = false) => P('lanterne_pied', flip ? postX - lampOffset() : postX + lampOffset(), y, flip);

// petite rangee d'accessoires poses cote a cote a partir de x (bas commun y)
function row(x: number, y: number, kinds: DecorName[], gap = 2): AgoraProp[] {
  const out: AgoraProp[] = [];
  let cx = x;
  for (const k of kinds) {
    const w = DECOR_SIZES[k][0];
    out.push(P(k, Math.round(cx + w / 2), y));
    cx += w + gap;
  }
  return out;
}

// lampadaires : par paires de part et d'autre des allees principales et aux entrees de la place
const lamps: AgoraProp[] = [
  // entrees ouest, est et sud de la grande place
  lamp(920, AVENUE_EO.y0 - 2), lamp(920, AVENUE_EO.y1 + 30),
  lamp(1480, AVENUE_EO.y0 - 2, true), lamp(1480, AVENUE_EO.y1 + 30, true),
  lamp(AVENUE_NS.x0 - 12, 1062), lamp(AVENUE_NS.x1 + 12, 1062, true),
  // avenue est-ouest
  lamp(330, AVENUE_EO.y0 - 2), lamp(330, AVENUE_EO.y1 + 30),
  lamp(2110, AVENUE_EO.y0 - 2, true), lamp(2110, AVENUE_EO.y1 + 30, true),
  // avenue sud, vers le ponton
  lamp(AVENUE_NS.x0 - 12, 1340), lamp(AVENUE_NS.x1 + 12, 1340, true)
];

// bancs autour de la grande place, de part et d'autre de chaque statue
const benches: AgoraProp[] = [32, 58, 122, 148, 212, 238, 302, 328].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return P('banc', Math.round(PLAZA.x + Math.cos(a) * 206), Math.round(PLAZA.y + Math.sin(a) * 206 + 8));
});

// etals en cercle autour du bassin (ouvertures au nord, au sud, a l'est et a l'ouest)
const STALLS: DecorName[] = ['etal_1', 'etal_2', 'etal_3', 'etal_4', 'etal_5', 'etal_6', 'etal_7', 'etal_2'];
const market: AgoraProp[] = [200, 235, 305, 340, 20, 60, 120, 160].map((deg, i) => {
  const a = (deg * Math.PI) / 180;
  return P(STALLS[i], Math.round(MARKET.x + Math.cos(a) * 172), Math.round(MARKET.y + Math.sin(a) * 124));
});
// accessoire pose relativement au centre du marche
const M = (k: DecorName, dx: number, dy: number) => P(k, MARKET.x + dx, MARKET.y + dy);
const Mrow = (dx: number, dy: number, kinds: DecorName[]) => row(MARKET.x + dx, MARKET.y + dy, kinds);

export const AGORA_PROPS: AgoraProp[] = [
  // --- temple de Poseidon au nord ---
  P('temple_poseidon', 1200, 440),
  P('cypres_1', 996, 420), P('cypres_2', 1404, 420),
  P('banniere_bleue', 1030, 522), P('banniere_bleue', 1370, 522, true),
  P('autel_votif', 1040, 440), P('autel_votif', 1360, 440),
  P('pot_fleurs', 1000, 470), P('pot_fleurs', 1400, 470),
  P('pin_1', 940, 150), P('pin_2', 1460, 150),

  // --- grande place : statues, bancs, braseros pres de l'autel ---
  P('statue_guerrier', 1036, 596), P('statue_athena', 1364, 596),
  P('statue_athlete', 1036, 932), P('statue_guerrier', 1364, 932, true),
  ...benches,
  P('brasero_trepied', 1148, 716), P('brasero_trepied', 1252, 716),
  P('pot_fleurs', 960, 520), P('pot_fleurs', 1440, 520),
  P('plante_pot', 984, 540), P('plante_pot', 1416, 540),

  // --- quartier nord-ouest (survivants), rangee du fond ---
  P('maison_1', 420, 400), P('maison_5', 580, 400), P('maison_2', 740, 400, true), P('maison_3', 900, 400),
  P('cypres_1', 360, 196), P('pin_1', 506, 176), P('cypres_2', 664, 194), P('olivier_2', 820, 184),
  ...row(346, 414, ['tonneau', 'amphore_1', 'caisse']),
  ...row(604, 414, ['plante_pot', 'jarre']),
  ...row(680, 414, ['cageot_1', 'cageot_2', 'panier']),
  ...row(930, 414, ['amphore_3', 'vase']),
  // ruelle entre les deux rangees (environ 180 px)
  P('puits', 440, 524), P('olivier_1', 720, 546), P('laurier', 372, 574), P('buisson_blanc', 850, 570),
  P('table', 560, 470), P('tabouret', 542, 472), P('tabouret', 578, 472), P('amphore_2', 560, 454),
  P('plante_pot', 500, 452), P('plante_pot', 880, 452), P('charrette', 610, 570), ...row(470, 560, ['seau', 'sac_1']),
  // rangee sur l'avenue (taverne)
  P('maison_auvent', 425, 660), TAVERNE, P('maison_1', 775, 660, true),
  ...row(350, 676, ['tonneau', 'tonneau', 'amphore_1']),
  ...row(630, 676, ['amphore_2', 'amphore_3', 'jarre']),
  ...row(800, 676, ['plante_pot', 'pot']),
  P('banniere_rouge', 884, 680),

  // --- colline ouest (au-dessus du port) ---
  P('pin_2', 130, 240), P('olivier_1', 240, 420), P('cypres_1', 70, 520), P('cypres_2', 300, 560),
  P('rocher', 130, 650), P('buisson_creme', 262, 680), P('pin_1', 280, 160), P('buisson_rouge', 70, 350),
  P('colonne_brisee', 180, 540), P('colonne_couchee', 50, 680), P('laurier', 190, 320), P('buisson_vert', 40, 220),

  // --- quartier nord-est (stoa, maisons) ---
  P('stoa', 1612, 660), P('maison_3', 1842, 660), P('maison_auvent', 2012, 660, true),
  P('figuier', 2200, 640),
  P('maison_5', 1532, 400), P('maison_4', 1702, 400), P('maison_1', 1872, 400, true), P('tour_garde', 2012, 400),
  P('maison_3', 2150, 400), P('maison_2', 2310, 400, true),
  P('pin_2', 1560, 172), P('cypres_1', 1780, 190), P('olivier_1', 2090, 184), P('cypres_2', 2240, 190),
  ...row(1548, 414, ['vase', 'amphore_1', 'plante_pot']),
  ...row(1690, 414, ['cageot_2', 'cageot_1']),
  ...row(2184, 414, ['tonneau', 'caisse', 'sac_2']),
  P('puits', 1500, 524), P('banc', 1646, 470), P('statue_athena', 1900, 520), P('buste', 1960, 470),
  P('laurier', 2260, 580), P('cypres_2', 2340, 600), P('charrette', 1780, 470),
  ...row(1990, 470, ['tonneau', 'tonneau', 'caisse', 'sac_1']),
  ...row(1780, 676, ['jarre', 'amphore_2']),
  P('banniere_bleue', 1456, 680), ...row(2060, 676, ['caisse', 'tonneau', 'sac_1']),

  // --- porte est (vers les plaines) ---
  P('tour_garde', 2340, 690),
  P('banniere_rouge', 2262, 690), P('banniere_rouge', 2262, 866, true),
  P('colonne', 2350, 880), P('ratelier_lances', 2330, 960), P('bouclier', 2290, 950),

  // --- marche rond (sud-est) : etals autour du bassin ---
  P('bassin', MARKET.x, MARKET.y + 24),
  ...market,
  // marchandises entre les etals
  M('caisses_1', -234, -60), ...Mrow(-252, 82, ['cageot_1', 'tonneau', 'panier']),
  M('caisses_2', 234, -60), ...Mrow(200, 92, ['amphore_1', 'amphore_2', 'jarre']),
  ...Mrow(-164, 130, ['sac_1', 'panier', 'cageot_2']),
  ...Mrow(110, 130, ['sac_2', 'cageot_1', 'vase']),
  M('charrette', -150, -150), ...Mrow(110, -144, ['tonneau', 'caisse', 'caisse']),
  ...Mrow(-76, -60, ['amphore_3', 'pot']), ...Mrow(40, -60, ['vase', 'jarre']),
  ...Mrow(-60, 76, ['cageot_2', 'panier']), ...Mrow(26, 76, ['sac_2', 'amphore_1']),
  // forge de Damon
  FORGE, P('enclume', 2086, 1334), P('bois', 2280, 1322), P('ratelier_lances', 2296, 1222), P('bouclier', 2078, 1292),
  P('brasero_bas', 2058, 1302), P('tonneau', 2270, 1240),
  // jardin est
  P('olivier_2', 2150, 1030), P('buisson_rouge', 2096, 1130), P('cypres_1', 2296, 1080), P('laurier', 2236, 1150),
  P('pin_1', 1340, 1260), P('olivier_1', 1370, 1080), P('buisson_creme', 1410, 1360),

  // --- jardin de soins de Cassandre (sud-ouest) ---
  P('fontaine_poseidon', FOUNTAIN.x, FOUNTAIN.y + 40),
  INFIRMERIE,
  P('olivier_1', 560, 990), P('olivier_2', 970, 990), P('figuier', 1010, 1350), P('citronnier', 880, 1356),
  P('cypres_1', 540, 1160), P('cypres_2', 990, 1170),
  P('buisson_rouge', 660, 1196), P('buisson_blanc', 860, 1196), P('laurier', 700, 1340), P('buisson_creme', 790, 1350),
  P('buisson_vert', 640, 1060), P('buisson_rouge', 880, 1066), P('vigne', 760, 950),
  P('pot_fleurs', 680, 1052), P('pot_fleurs', 840, 1052), P('banc', 720, 1250), P('banc', 800, 1250),
  ...row(500, 1396, ['plante_pot', 'pot', 'seau']), ...row(650, 1394, ['jarre', 'vase']),
  P('chouette', 1060, 940),

  // --- port ouest ---
  P('ponton_h', 268, 960), P('ponton_h', 184, 960), P('ponton_h', 100, 960),
  P('ponton_h', 268, 1200), P('ponton_h', 184, 1200), P('ponton_h', 100, 1200),
  P('bitte', 326, 956), P('bitte', 326, 1196),
  P('barque_filet', 170, 1100), P('barque', 170, 1340, true), P('marchand', 90, 1620),
  P('caisses_2', 392, 862), ...row(336, 1240, ['tonneau', 'caisse', 'caisse']),
  P('filet', 404, 1060), P('corde', 340, 1010), P('ancre', 360, 1120), P('rames', 410, 1290),
  ...row(332, 1320, ['sac_1', 'cageot_2', 'amphore_1']), P('caisses_1', 404, 1404),
  ...row(450, 864, ['tonneau', 'tonneau', 'sac_2']),
  P('caisses_1', 1100, 1390), ...row(1040, 1396, ['tonneau']),

  // --- plage et mer au sud ---
  P('ponton_v', 1183, 1532), P('ponton_v', 1217, 1532), P('ponton_v', 1183, 1582), P('ponton_v', 1217, 1582),
  P('ponton_v', 1183, 1632), P('ponton_v', 1217, 1632),
  P('bitte', 1156, 1478), P('bitte', 1244, 1478),
  P('trireme', 650, 1750), P('marchand', 1730, 1734, true), P('barque', 1420, 1620), P('barque_filet', 940, 1610, true),
  P('phare', 2250, 1660), P('rocher', 2100, 1550), P('rocher', 330, 1590), P('rocher', 1570, 1546),
  P('filet_petit', 1520, 1440), P('rames', 950, 1450), P('corde', 1620, 1430),
  P('buisson_vert', 1980, 1420), P('buisson_creme', 470, 1432), P('laurier', 2050, 1426),
  ...row(1290, 1432, ['cageot_1', 'panier']),

  ...lamps
];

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
  if (k.startsWith('etal')) return box(W - 12, 24, 'stall');
  if (k === 'fontaine_poseidon') return box(W - 18, 56, 'fountain', 4);
  if (['olivier_1', 'olivier_2', 'pin_1', 'pin_2'].includes(k)) return box(30, 16, 'olive', 3);
  if (k === 'citronnier' || k === 'figuier') return box(20, 12, 'olive', 3);
  if (k.startsWith('cypres')) return box(26, 14, 'cypress', 2);
  if (k.startsWith('buisson') || k === 'laurier') return box(W * 0.75, 18, 'olive', 3);
  if (k === 'puits') return box(W * 0.85, 26, 'rock', 3);
  if (k === 'rocher') return box(W * 0.85, 22, 'rock', 3);
  if (k === 'vigne') return box(W * 0.85, 12, 'rock', 2);
  if (k === 'lanterne_pied') return box(10, 8, 'column', 1, p.flip ? p.x + lampOffset() : p.x - lampOffset());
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
