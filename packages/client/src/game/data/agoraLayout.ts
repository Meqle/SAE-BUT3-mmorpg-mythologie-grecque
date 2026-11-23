// plan de la cite de l'Agora en pixel art (sprites MYTHOS) : sols, objets de decor et collisions
// 1 px de sprite = 1 px du monde. Chaque objet est pose par le milieu de sa base (x, y = pied).
// Les collisions (solids) sont calculees depuis l'emprise au sol du sprite (bas de l'image).
import type { Rect } from '@greek-myth/shared';
import { DECOR_SIZES, DecorName, SolName } from './mythosSizes';

export const AGORA_W = 1920;
export const AGORA_H = 1440;

// --- reperes de la cite ---
export const PLAZA = { x: 960, y: 620, r: 226 };
export const AVENUE_EO = { y0: 562, y1: 678 }; // avenue est-ouest
export const AVENUE_NS = { x0: 902, x1: 1018 }; // avenue nord-sud
export const QUAY_X = 250; // bord du quai ouest (eau a gauche)
export const SEA_Y = 1196; // debut de la mer au sud
export const PIER = { x0: 940, x1: 980, y1: 1344 }; // ponton sud praticable (2 ponton_v cote a cote)
export const ALTAR = { x: 960, y: 578 }; // autel du brasero de Promethee (pied), juste au nord du medaillon
export const FOUNTAIN = { x: 600, y: 900 }; // centre de la fontaine de Cassandre (soins)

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
  { tile: 'sable', shape: rect(-BIG, 640, QUAY_X + 90 + BIG, AGORA_H + BIG), wobble: 14 },
  { tile: 'sable', shape: rect(-BIG, 1110, AGORA_W + BIG * 2, AGORA_H + BIG), wobble: 14 },
  // mer : eau claire pres du bord, eau profonde au large
  { tile: 'eau_claire', shape: rect(-BIG, 700, QUAY_X + 12 + BIG, AGORA_H + BIG), wobble: 6, foam: true },
  { tile: 'eau_claire', shape: rect(-BIG, SEA_Y, AGORA_W + BIG * 2, AGORA_H + BIG), wobble: 10, foam: true },
  { tile: 'eau_profonde', shape: rect(-BIG, 760, QUAY_X - 120 + BIG, AGORA_H + BIG), wobble: 26 },
  { tile: 'eau_profonde', shape: rect(-BIG, SEA_Y + 110, AGORA_W + BIG * 2, AGORA_H + BIG), wobble: 26 },
  // pavage general de la cite
  { tile: 'paves_mixtes', shape: rect(280, 96, 1580, 1024), wobble: 12, border: { tile: 'paves_herbe', width: 22 } },
  // quai de pierre grise du port
  { tile: 'paves_gris', shape: rect(QUAY_X, 676, 110, 470), edge: { color: '#4a4038', width: 3 } },
  // jardins
  { tile: 'herbe', shape: rect(400, 724, 430, 380), wobble: 16, border: { tile: 'paves_herbe', width: 18 } },
  { tile: 'herbe_fleurie', shape: rect(470, 800, 250, 230), wobble: 18 },
  { tile: 'herbe', shape: rect(300, 300, 160, 150), wobble: 16, border: { tile: 'paves_herbe', width: 14 } },
  { tile: 'herbe', shape: rect(1600, 300, 220, 150), wobble: 16, border: { tile: 'paves_herbe', width: 14 } },
  { tile: 'herbe', shape: rect(1100, 96, 120, 140), wobble: 14, border: { tile: 'paves_herbe', width: 12 } },
  { tile: 'herbe', shape: rect(700, 96, 120, 140), wobble: 14, border: { tile: 'paves_herbe', width: 12 } },
  { tile: 'herbe', shape: rect(1700, 700, 150, 200), wobble: 16, border: { tile: 'paves_herbe', width: 14 } },
  // place ronde du marche (sud-est)
  { tile: 'paves_gris', shape: circle(1440, 924, 196), edge: { color: '#4a4038', width: 2 } },
  { tile: 'dalles_chevrons', shape: circle(1440, 924, 188), edge: { color: '#8a7559', width: 2 } },
  { tile: 'dalles', shape: circle(1440, 924, 70), edge: { color: '#7d6a52', width: 2 } },
  // avenues
  { tile: 'paves_clairs', shape: rect(-BIG, AVENUE_EO.y0, AGORA_W + BIG * 2, AVENUE_EO.y1 - AVENUE_EO.y0), wobble: 3, border: { tile: 'paves_herbe', width: 10 } },
  { tile: 'paves_clairs', shape: rect(AVENUE_NS.x0, 330, AVENUE_NS.x1 - AVENUE_NS.x0, SEA_Y - 330 - 6), wobble: 3 },
  // parvis du temple
  { tile: 'dalles', shape: rect(800, 300, 320, 90), edge: { color: '#8a7559', width: 2 } },
  // grande place circulaire
  { tile: 'paves_gris', shape: circle(PLAZA.x, PLAZA.y, PLAZA.r + 10), edge: { color: '#4a4038', width: 2 } },
  { tile: 'dalles', shape: circle(PLAZA.x, PLAZA.y, PLAZA.r), edge: { color: '#7d6a52', width: 2 } },
  { tile: 'dalles_losanges', shape: circle(PLAZA.x, PLAZA.y, 128), edge: { color: '#7d6a52', width: 2 } }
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
  maison_4: 0.5,
  maison_5: 0.37,
  maison_auvent: 0.72
};
export function doorX(p: AgoraProp): number {
  const w = DECOR_SIZES[p.k][0];
  const f = DOOR_AT[p.k] ?? 0.5;
  return Math.round(p.x - w / 2 + (p.flip ? 1 - f : f) * w);
}

// batiments qui portent une entree (portails)
export const TAVERNE = P('maison_4', 470, 530);
export const FORGE = P('maison_1', 1760, 1062);
export const INFIRMERIE = P('maison_5', 446, 1094);

// place ronde du marche
export const MARKET = { x: 1440, y: 924 };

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
  lamp(722, AVENUE_EO.y0 - 2), lamp(722, AVENUE_EO.y1 + 26),
  lamp(1198, AVENUE_EO.y0 - 2, true), lamp(1198, AVENUE_EO.y1 + 26, true),
  lamp(AVENUE_NS.x0 - 12, 872), lamp(AVENUE_NS.x1 + 12, 872, true),
  // avenue est-ouest
  lamp(430, AVENUE_EO.y0 - 2), lamp(430, AVENUE_EO.y1 + 26),
  lamp(1500, AVENUE_EO.y0 - 2, true), lamp(1500, AVENUE_EO.y1 + 26, true),
  // avenue sud, vers le ponton
  lamp(AVENUE_NS.x0 - 12, 1080), lamp(AVENUE_NS.x1 + 12, 1080, true)
];

// bancs autour de la grande place, de part et d'autre de chaque statue
const benches: AgoraProp[] = [32, 58, 122, 148, 212, 238, 302, 328].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return P('banc', Math.round(PLAZA.x + Math.cos(a) * 176), Math.round(PLAZA.y + Math.sin(a) * 176 + 8));
});

// etals en cercle autour du bassin (ouvertures au nord, au sud, a l'est et a l'ouest)
const STALLS: DecorName[] = ['etal_1', 'etal_2', 'etal_3', 'etal_4', 'etal_5', 'etal_6', 'etal_7', 'etal_2'];
const market: AgoraProp[] = [200, 235, 305, 340, 20, 60, 120, 160].map((deg, i) => {
  const a = (deg * Math.PI) / 180;
  return P(STALLS[i], Math.round(MARKET.x + Math.cos(a) * 150), Math.round(MARKET.y + Math.sin(a) * 110));
});

export const AGORA_PROPS: AgoraProp[] = [
  // --- temple de Poseidon au nord ---
  P('temple_poseidon', 960, 330),
  P('cypres_1', 806, 300), P('cypres_2', 1114, 300),
  P('banniere_bleue', 832, 392), P('banniere_bleue', 1088, 392, true),
  P('pin_1', 760, 196), P('pin_2', 1160, 196),
  P('cypres_1', 712, 130), P('cypres_2', 1210, 130),
  P('autel_votif', 846, 330), P('autel_votif', 1074, 330),
  P('pot_fleurs', 812, 344), P('pot_fleurs', 1108, 344),

  // --- grande place : statues, bancs, braseros pres de l'autel ---
  P('statue_guerrier', 818, 486), P('statue_athena', 1102, 486),
  P('statue_athlete', 818, 778), P('statue_guerrier', 1102, 778, true),
  ...benches,
  P('brasero_trepied', 912, 582), P('brasero_trepied', 1008, 582),
  P('pot_fleurs', 1180, 430), P('pot_fleurs', 740, 430),
  P('plante_pot', 1160, 446), P('plante_pot', 760, 446),

  // --- quartier nord-ouest (survivants), rangee du fond ---
  P('maison_1', 352, 250), P('maison_5', 472, 250), P('maison_2', 590, 250, true), P('maison_3', 710, 250),
  P('cypres_1', 290, 140), P('pin_1', 412, 130), P('cypres_2', 532, 128), P('olivier_2', 650, 132),
  ...row(302, 264, ['tonneau', 'amphore_1', 'caisse']),
  ...row(428, 264, ['plante_pot', 'jarre']),
  ...row(616, 264, ['cageot_1', 'cageot_2', 'panier']),
  ...row(748, 264, ['amphore_3', 'vase']),
  // ruelle entre les deux rangees
  P('puits', 380, 380), P('olivier_1', 560, 372), P('laurier', 306, 410), P('buisson_vert', 340, 452), P('buisson_blanc', 660, 452),
  P('table', 600, 306), P('tabouret', 582, 308), P('tabouret', 618, 308), P('amphore_2', 600, 290),
  P('plante_pot', 450, 330), P('plante_pot', 704, 330),
  P('charrette', 480, 450), ...row(408, 386, ['seau', 'sac_1']),
  // rangee sur l'avenue (taverne au milieu)
  P('maison_auvent', 345, 530), TAVERNE, P('maison_1', 590, 530, true), P('maison_5', 698, 530),
  ...row(392, 548, ['tonneau', 'tonneau', 'amphore_1']),
  ...row(500, 546, ['amphore_2', 'amphore_3', 'jarre']),
  P('banniere_rouge', 640, 550),
  ...row(668, 546, ['plante_pot', 'pot']),

  // --- colline ouest (au-dessus du port) ---
  P('pin_2', 110, 190), P('olivier_1', 200, 330), P('cypres_1', 60, 420), P('cypres_2', 250, 450),
  P('rocher', 110, 520), P('buisson_creme', 220, 540), P('pin_1', 230, 120), P('buisson_rouge', 60, 280),
  P('colonne_brisee', 150, 430), P('colonne_couchee', 40, 540), P('laurier', 160, 272), P('buisson_vert', 30, 200),

  // --- quartier nord-est (stoa, maisons) ---
  P('stoa', 1294, 530),
  P('maison_3', 1462, 530), P('maison_2', 1580, 530), P('maison_auvent', 1702, 530, true),
  P('maison_5', 1250, 250), P('maison_4', 1370, 250), P('maison_1', 1490, 250, true), P('tour_garde', 1590, 250),
  P('maison_3', 1690, 250), P('maison_2', 1800, 250, true),
  P('pin_2', 1306, 128), P('cypres_1', 1430, 130), P('olivier_1', 1630, 132), P('cypres_2', 1750, 128),
  P('citronnier', 1660, 424), P('figuier', 1786, 440), P('buisson_vert', 1610, 456), P('laurier', 1720, 456),
  ...row(1300, 264, ['vase', 'amphore_1', 'plante_pot']),
  ...row(1416, 264, ['cageot_2', 'cageot_1']),
  ...row(1728, 264, ['tonneau', 'caisse', 'sac_2']),
  P('puits', 1250, 380), P('banc', 1400, 360), P('statue_athena', 1560, 400),
  P('charrette', 1344, 444), ...row(1420, 448, ['tonneau', 'tonneau', 'caisse', 'sac_1']), P('cypres_2', 1236, 470),
  P('oriflamme_bleue', 1196, 548), P('buste', 1530, 452), P('plante_pot', 1490, 300),
  ...row(1514, 546, ['jarre', 'amphore_2']),
  P('banniere_bleue', 1400, 552), ...row(1752, 548, ['caisse', 'tonneau', 'sac_1']),

  // --- porte est (vers les plaines) ---
  P('tour_garde', 1880, 556), P('tour_garde', 1880, 742),
  P('banniere_rouge', 1832, 550), P('banniere_rouge', 1832, 726, true),
  P('ratelier_lances', 1846, 812), P('bouclier', 1814, 806),

  // --- marche rond (sud-est) : etals autour du bassin ---
  P('bassin', MARKET.x, MARKET.y + 22),
  ...market,
  // marchandises entre les etals
  P('caisses_1', 1238, 872), ...row(1222, 996, ['cageot_1', 'tonneau', 'panier']),
  P('caisses_2', 1646, 872), ...row(1616, 1004, ['amphore_1', 'amphore_2', 'jarre']),
  ...row(1290, 1038, ['sac_1', 'panier', 'cageot_2']),
  ...row(1546, 1038, ['sac_2', 'cageot_1', 'vase']),
  P('charrette', 1300, 794), ...row(1566, 800, ['tonneau', 'caisse', 'caisse']),
  ...row(1366, 878, ['amphore_3', 'pot']), ...row(1484, 878, ['vase', 'jarre']),
  ...row(1384, 996, ['cageot_2', 'panier']), ...row(1462, 996, ['sac_2', 'amphore_1']),
  // forge de Damon
  FORGE, P('enclume', 1692, 1092), P('bois', 1822, 1084), P('ratelier_lances', 1844, 994), P('bouclier', 1712, 1060),
  P('brasero_bas', 1666, 1060), P('tonneau', 1814, 1004),
  // jardin est
  P('olivier_2', 1770, 830), P('buisson_rouge', 1740, 930), P('cypres_1', 1846, 880), P('laurier', 1800, 940),
  P('pin_1', 1080, 1050), P('olivier_1', 1110, 920), P('buisson_creme', 1160, 1090),

  // --- jardin de soins de Cassandre (sud-ouest) ---
  P('fontaine_poseidon', FOUNTAIN.x, FOUNTAIN.y + 30),
  INFIRMERIE,
  P('olivier_1', 440, 790), P('olivier_2', 750, 800), P('figuier', 800, 1080), P('citronnier', 700, 1086),
  P('cypres_1', 420, 940), P('cypres_2', 784, 950),
  P('buisson_rouge', 520, 996), P('buisson_blanc', 684, 996), P('laurier', 500, 1080), P('buisson_creme', 590, 1090),
  P('buisson_vert', 480, 870), P('buisson_rouge', 724, 878), P('vigne', 600, 774),
  P('pot_fleurs', 540, 870), P('pot_fleurs', 660, 870), P('banc', 560, 1040), P('banc', 640, 1040),
  ...row(392, 1110, ['plante_pot', 'pot', 'seau']), ...row(486, 1108, ['jarre', 'vase']),
  P('chouette', 840, 760),

  // --- port ouest ---
  P('ponton_h', 208, 790), P('ponton_h', 124, 790), P('ponton_h', 208, 980), P('ponton_h', 124, 980),
  P('bitte', 266, 786), P('bitte', 266, 976),
  P('barque_filet', 150, 920), P('barque', 150, 1100, true), P('marchand', 80, 1300),
  P('caisses_2', 318, 722), ...row(276, 1004, ['tonneau', 'caisse', 'caisse']),
  P('filet', 330, 880), P('corde', 280, 830), P('ancre', 300, 940), P('rames', 336, 1040),
  ...row(272, 1066, ['sac_1', 'cageot_2', 'amphore_1']), P('caisses_1', 330, 1130),
  ...row(370, 724, ['tonneau', 'tonneau', 'sac_2']),
  P('caisses_1', 868, 1110), ...row(820, 1116, ['tonneau']),

  // --- plage et mer au sud ---
  P('ponton_v', 943, 1246), P('ponton_v', 977, 1246), P('ponton_v', 943, 1296), P('ponton_v', 977, 1296),
  P('ponton_v', 943, 1346), P('ponton_v', 977, 1346),
  P('bitte', 918, 1196), P('bitte', 1002, 1196),
  P('trireme', 520, 1460), P('marchand', 1380, 1440, true), P('barque', 1120, 1320), P('barque_filet', 760, 1300, true),
  P('phare', 1820, 1330), P('rocher', 1690, 1250), P('rocher', 260, 1290), P('rocher', 1240, 1250),
  P('filet_petit', 1220, 1160), P('rames', 760, 1170), P('corde', 1300, 1150),
  P('buisson_vert', 1580, 1140), P('buisson_creme', 360, 1150), P('laurier', 1640, 1146),
  ...row(1040, 1150, ['cageot_1', 'panier']),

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
  if (k === 'temple_poseidon') return box(W - 24, 128, 'house');
  if (k === 'stoa') return box(W - 14, 62, 'house');
  if (k.startsWith('maison')) return box(W - 12, Math.round(H * 0.42), 'house');
  if (k === 'tour_garde' || k === 'phare') return box(W - 14, 40, 'house');
  if (k.startsWith('etal')) return box(W - 12, 24, 'stall');
  if (k === 'fontaine_poseidon') return box(W - 16, 48, 'fountain', 4);
  if (['olivier_1', 'olivier_2', 'pin_1', 'pin_2'].includes(k)) return box(26, 14, 'olive', 3);
  if (k === 'citronnier' || k === 'figuier') return box(20, 12, 'olive', 3);
  if (k.startsWith('cypres')) return box(22, 12, 'cypress', 2);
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
  { x: -BIG, y: 700, w: QUAY_X + BIG, h: AGORA_H + BIG },
  { x: QUAY_X, y: SEA_Y + 10, w: PIER.x0 - QUAY_X, h: AGORA_H },
  { x: PIER.x1, y: SEA_Y + 10, w: AGORA_W - PIER.x1 + BIG, h: AGORA_H },
  { x: PIER.x0, y: PIER.y1, w: PIER.x1 - PIER.x0, h: AGORA_H }
];
