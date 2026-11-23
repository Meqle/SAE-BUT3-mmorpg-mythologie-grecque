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
export const PIER = { x0: 938, x1: 982, y1: 1372 }; // ponton sud praticable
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
  // place du marche (sud-est)
  { tile: 'dalles_chevrons', shape: rect(1176, 736, 520, 372), edge: { color: '#8a7559', width: 2 } },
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
  'objet_23', 'objet_24', 'objet_25', 'objet_26', 'objet_52', 'objet_53', 'objet_54', 'objet_55',
  'objet_58', 'objet_59', 'objet_61', 'objet_62', 'objet_63', 'objet_64'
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

const lanterns: AgoraProp[] = [];
for (const x of [340, 520, 1400, 1580, 1760]) {
  lanterns.push(P('objet_06', x, AVENUE_EO.y0 - 2), P('objet_06', x + 60, AVENUE_EO.y1 + 40));
}
for (const y of [900, 1040]) {
  lanterns.push(P('objet_06', AVENUE_NS.x0 - 10, y), P('objet_06', AVENUE_NS.x1 + 10, y));
}

export const AGORA_PROPS: AgoraProp[] = [
  // --- temple de Poseidon au nord ---
  P('temple_poseidon', 960, 330),
  P('cypres_1', 806, 300), P('cypres_2', 1114, 300),
  P('banniere_bleue', 826, 388), P('banniere_bleue', 1094, 388, true),
  P('pin_1', 760, 196), P('pin_2', 1160, 196),
  P('cypres_1', 712, 130), P('cypres_2', 1210, 130),

  // --- grande place : statues, bancs, braseros ---
  P('statue_guerrier', 818, 486), P('statue_athena', 1102, 486),
  P('statue_athlete', 818, 778), P('statue_guerrier', 1102, 778, true),
  P('objet_20', 866, 420), P('objet_20', 1054, 420),
  P('objet_20', 866, 836), P('objet_20', 1054, 836),
  P('objet_01', 760, 548), P('objet_01', 1160, 548),
  P('objet_01', 760, 706), P('objet_01', 1160, 706),
  P('pot_fleurs', 1180, 430), P('pot_fleurs', 740, 430),

  // --- quartier nord-ouest (survivants), rangee du fond ---
  P('maison_1', 352, 250), P('maison_5', 472, 250), P('maison_2', 590, 250, true), P('maison_3', 710, 250),
  P('cypres_1', 290, 140), P('pin_1', 412, 130), P('cypres_2', 532, 128), P('olivier_2', 650, 132),
  P('objet_33', 410, 262), P('objet_36', 430, 266), P('objet_47', 652, 266),
  // ruelle entre les deux rangees
  P('laurier', 380, 380), P('olivier_1', 560, 372), P('buisson_vert', 330, 448), P('buisson_blanc', 650, 450),
  P('objet_49', 450, 330), P('objet_49', 700, 330), P('objet_22', 600, 300), P('objet_21', 630, 300),
  // rangee sur l'avenue (taverne au milieu)
  P('maison_auvent', 345, 530), TAVERNE, P('maison_1', 590, 530, true), P('maison_5', 698, 530),
  P('objet_33', 408, 540), P('objet_34', 532, 542), P('objet_35', 548, 542), P('banniere_rouge', 640, 546),

  // --- colline ouest (au-dessus du port) ---
  P('pin_2', 110, 190), P('olivier_1', 200, 330), P('cypres_1', 60, 420), P('cypres_2', 250, 450),
  P('puits', 110, 520), P('buisson_creme', 220, 540), P('pin_1', 230, 120), P('buisson_rouge', 60, 280),
  P('colonne_brisee', 150, 420), P('objet_14', 40, 540),

  // --- quartier nord-est (stoa, maisons) ---
  P('stoa', 1294, 530),
  P('maison_3', 1462, 530), P('maison_2', 1580, 530), P('maison_auvent', 1702, 530, true),
  P('maison_5', 1250, 250), P('maison_4', 1370, 250), P('maison_1', 1490, 250, true), P('tour_garde', 1590, 250),
  P('maison_3', 1690, 250), P('maison_2', 1800, 250, true),
  P('pin_2', 1306, 128), P('cypres_1', 1430, 130), P('olivier_1', 1630, 132), P('cypres_2', 1750, 128),
  P('citronnier', 1660, 420), P('figuier', 1780, 440), P('buisson_vert', 1620, 456),
  P('objet_44', 1420, 300), P('objet_48', 1530, 290), P('objet_49', 1250, 300), P('objet_42', 1560, 542),
  P('banniere_bleue', 1400, 548), P('objet_38', 1770, 548),

  // --- porte est (vers les plaines) ---
  P('tour_garde', 1880, 556), P('tour_garde', 1880, 742),
  P('banniere_rouge', 1830, 548), P('banniere_rouge', 1830, 722, true),

  // --- marche (sud-est) ---
  P('etal_1', 1250, 830), P('etal_2', 1370, 830), P('etal_3', 1490, 830), P('etal_7', 1614, 830),
  P('etal_4', 1250, 1010), P('etal_5', 1370, 1010), P('etal_6', 1490, 1010),
  P('caisses_1', 1620, 1000), P('objet_47', 1190, 846), P('objet_43', 1680, 846),
  P('objet_41', 1200, 1026), P('objet_40', 1546, 1028), P('objet_50', 1310, 1030),
  P('objet_38', 1440, 1090),
  // forge de Damon
  FORGE, P('objet_29', 1686, 1092), P('objet_37', 1820, 1080), P('objet_31', 1840, 990),
  // jardin est
  P('olivier_2', 1770, 830), P('buisson_rouge', 1740, 930), P('cypres_1', 1840, 880),
  P('pin_1', 1080, 1050), P('olivier_1', 1110, 920),

  // --- jardin de soins de Cassandre (sud-ouest) ---
  P('fontaine_poseidon', FOUNTAIN.x, FOUNTAIN.y + 30),
  INFIRMERIE,
  P('olivier_1', 440, 790), P('olivier_2', 740, 800), P('figuier', 800, 1080),
  P('cypres_1', 420, 940), P('cypres_2', 780, 950),
  P('buisson_rouge', 520, 990), P('buisson_blanc', 690, 990), P('vigne', 560, 1090), P('buisson_creme', 660, 1090),
  P('pot_fleurs', 520, 860), P('pot_fleurs', 680, 860), P('rocher', 600, 760),

  // --- port ouest ---
  P('ponton_h', 186, 790), P('ponton_h', 186, 1030),
  P('barque_filet', 110, 945), P('barque', 120, 1186, true),
  P('bitte', 300, 1130), P('caisses_2', 318, 720), P('objet_33', 292, 1000), P('objet_39', 320, 1004),
  P('filet', 330, 880), P('objet_23', 280, 820), P('objet_25', 300, 940),
  P('caisses_1', 860, 1110), P('objet_34', 380, 1120),

  // --- plage et mer au sud ---
  P('ponton_v', 960, 1285), P('ponton_v', 960, 1372),
  P('trireme', 520, 1470), P('marchand', 1380, 1450, true), P('barque', 1110, 1350),
  P('phare', 1820, 1330), P('puits', 1690, 1250), P('puits', 260, 1290),
  P('objet_24', 1220, 1160), P('objet_26', 760, 1170),
  P('buisson_vert', 1580, 1140), P('buisson_creme', 360, 1150),

  ...lanterns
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
  const box = (w: number, h: number, look: FootLook, lift = 2) => ({
    x: Math.round(p.x - w / 2),
    y: Math.round(p.y - lift - h),
    w: Math.round(w),
    h: Math.round(h),
    look
  });
  if (k === 'temple_poseidon') return box(W - 24, 128, 'house');
  if (k === 'stoa') return box(W - 14, 62, 'house');
  if (k.startsWith('maison')) return box(W - 12, Math.round(H * 0.42), 'house');
  if (k === 'tour_garde' || k === 'phare') return box(W - 14, 40, 'house');
  if (k.startsWith('etal')) return box(W - 14, 34, 'stall');
  if (k === 'fontaine_poseidon') return box(W - 16, 48, 'fountain', 4);
  if (['olivier_1', 'olivier_2', 'pin_1', 'pin_2', 'citronnier', 'figuier'].includes(k)) return box(26, 14, 'olive', 3);
  if (k.startsWith('cypres')) return box(22, 12, 'cypress', 2);
  if (k.startsWith('buisson') || k === 'vigne') return box(W * 0.7, 26, 'olive', 4);
  if (k === 'laurier') return box(W * 0.8, 34, 'rock', 4); // (image = puits)
  if (k === 'puits') return box(W * 0.82, 40, 'rock', 4); // (image = rocher)
  if (k === 'rocher') return box(W * 0.9, 18, 'rock', 2); // (image = treille)
  if (k.startsWith('statue') || k.startsWith('colonne') || k === 'pot_fleurs') return box(W * 0.7, 18, 'column', 2);
  if (k.startsWith('banniere')) return box(10, 8, 'column', 1);
  if (k.startsWith('caisses')) return box(W * 0.85, 40, 'block', 3);
  if (k === 'bitte') return box(W * 0.5, 22, 'block', 3);
  if (k === 'autel_brasero' || k === 'estrade' || k === 'bassin' || k === 'panneau') return box(W * 0.85, 30, 'block', 2);
  if (k.startsWith('objet')) return box(Math.max(10, W * 0.7), Math.min(14, H * 0.35), 'block', 2);
  return box(W * 0.8, 20, 'block', 2);
}

// rectangles d'eau infranchissables (le ponton sud reste praticable)
export const AGORA_WATER: Rect[] = [
  { x: -BIG, y: 700, w: QUAY_X + BIG, h: AGORA_H + BIG },
  { x: QUAY_X, y: SEA_Y + 10, w: PIER.x0 - QUAY_X, h: AGORA_H },
  { x: PIER.x1, y: SEA_Y + 10, w: AGORA_W - PIER.x1 + BIG, h: AGORA_H },
  { x: PIER.x0, y: PIER.y1, w: PIER.x1 - PIER.x0, h: AGORA_H }
];
