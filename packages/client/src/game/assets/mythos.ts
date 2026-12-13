// chargement des sprites pixel art MYTHOS (public/assets/mythos) : decor, sols, heros
// tout est charge une fois au demarrage du jeu, en "nearest" pour garder les vrais pixels
import { Assets, Rectangle, Texture } from 'pixi.js';
import { DECOR_SIZES, DecorName, SOL_NAMES, SolName } from '../data/mythosSizes';
import { loadNpcFrames } from './mythosPnj';
import { loadTemple } from './temple';
import TAVERNE_PLAN from '../data/interieurs/taverne.json';
import FORGE_PLAN from '../data/interieurs/forge.json';
import INFIRMERIE_PLAN from '../data/interieurs/infirmerie.json';

const BASE = '/assets/mythos';

export type HeroDir = 'bas' | 'haut' | 'gauche' | 'droite';
export const HERO_DIRS: HeroDir[] = ['bas', 'haut', 'gauche', 'droite'];

export interface HeroFrames {
  repos: Record<HeroDir, Texture[]>;
  marche: Record<HeroDir, Texture[]>;
  attaque: Record<HeroDir, Texture[]>;
  mort: Texture[];
}

// ennemis en sprites (labyrinthe, vue de dessus) ; une seule ligne = vers le bas
export interface EnemyFrames {
  squelette: { marche: Record<HeroDir, Texture[]>; attaque: Record<HeroDir, Texture[]>; touche: Record<HeroDir, Texture[]>; mort: Texture[] };
  minotaure: { marche: Record<HeroDir, Texture[]>; repos: Texture[]; frappe: Texture[]; touche: Record<HeroDir, Texture[]>; enrage: Record<HeroDir, Texture[]>; mort: Texture[] };
  // monstres P16 (cases 80x72) : marche/vol, attaque, mort ; sideMort = mort de profil (zones en vue de cote)
  autres: Record<string, MonsterFrames>;
}
export interface MonsterFrames { marche: Record<HeroDir, Texture[]>; attaque: Record<HeroDir, Texture[]>; mort: Texture[]; sideMort?: Texture[] }
// nom du fichier -> nombre d'images de la mort de profil (0 = pas de vue de cote)
export const MONSTER_SHEETS: Record<string, number> = { satyre: 0, harpie: 6, automate: 0, serpent_lerne: 0, centaure: 0, gardien_airain: 0, hydre_lerne: 0, sentinelle_poseidon: 4 };
// taille des cases par monstre (defaut 80x72) : l'automate leve une grande epee
export const MONSTER_CELL: Record<string, [number, number]> = { automate: [80, 96], centaure: [128, 128], gardien_airain: [128, 128], hydre_lerne: [128, 128], sentinelle_poseidon: [128, 128] };
// villageois de decor : 8 couleurs, marche 4 images par direction, repos = image 0
export const VILLAGER_COLORS = ['blanc', 'bleu', 'brun', 'gris', 'ocre', 'olive', 'rouge', 'safran'] as const;
export type VillagerColor = (typeof VILLAGER_COLORS)[number];

const decor = new Map<string, Texture>();
let enemyFrames: EnemyFrames | null = null;
// accessoires des villageois (feuilles 48x56 : 8 px de marge au-dessus pour les chapeaux)
export const VILLAGER_ACCESSORIES = ['chapeau_paille', 'chapeau_pecheur', 'bonnet_laine', 'bandeau_rouge', 'panier', 'cruche', 'sac_grain'] as const;
export type VillagerAccessory = (typeof VILLAGER_ACCESSORIES)[number];
const villagers = new Map<string, Record<HeroDir, Texture[]>>();
const villagerKey = (c: VillagerColor, a?: VillagerAccessory) => (a ? `${c}__${a}` : c);
const villagerUrl = (key: string) => `${BASE}/pnj/villageois/pnj_villageois_${key}.png`;
// femmes, anciens, enfants : memes feuilles 48x56 (pnj/familles/pnj_<type>_<couleur>.png)
export const PNJ_KINDS = ['femme', 'vieux', 'vieille', 'garcon', 'fille'] as const;
export type PnjKind = (typeof PNJ_KINDS)[number];
const kindKey = (k: PnjKind, c: VillagerColor) => `${k}:${c}`;
const kindUrl = (k: PnjKind, c: VillagerColor) => `${BASE}/pnj/familles/pnj_${k}_${c}.png`;
const sols = new Map<string, Texture>();
let heroFrames: HeroFrames | null = null;
// autres classes vues du dessus (archer, mage, assassin) : memes formats que l'hoplite
export const HERO_CLASS_SHEETS = { ARCHER: 'archer', MAGE: 'mage', ASSASSIN: 'assassin' } as const;
const classFrames = new Map<string, HeroFrames>();
const classSide = new Map<string, HeroSideFrames>();
// labyrinthe en pixel art : sol pre-rendu, atlas des morceaux de murs et des objets (public/assets/mythos/labyrinthe)
export interface LabyTextures { sol: Texture; murs: Texture; objets: Texture; pilier: Texture }
let labyTex: LabyTextures | null = null;
const LABY_URLS = ['sol', 'murs', 'objets', 'pilier'].map((n) => `${BASE}/labyrinthe/${n}.png`);
// plaines en pixel art : sol pre-rendu + atlas des objets
export interface PlainesTextures { sol: Texture; objets: Texture }
let plainesTex: PlainesTextures | null = null;
const PLAINES_URLS = ['sol', 'objets'].map((n) => `${BASE}/plaines/${n}.png`);
// heros de profil (interieurs et zones en vue de cote) : feuilles 64x48, regard vers la droite
export interface HeroSideFrames { repos: Texture[]; course: Texture[]; attaque: Texture[]; touche: Texture[]; saut: Texture[]; mort: Texture[] }
let heroSide: HeroSideFrames | null = null;
// interieurs en vue de cote : mur, sol, rambarde et meubles de chaque piece (public/assets/mythos/interieurs)
const interieur = new Map<string, Texture>();
export interface InterieurPlan {
  cfg: { RW: number; RH: number; WALL: number; HG: number; HM?: number; MEZZ: boolean; STOP: number | null; MX0?: number; MEZZ_Y?: number; FIRE: number[] | null; EMB: number[] | null; WIN: number[][] };
  meubles: { k: string; x: number; b: number; w: number; h: number; up: boolean }[];
}
export const INTERIEUR_PLANS: Record<string, InterieurPlan> = { taverne: TAVERNE_PLAN, forge: FORGE_PLAN, infirmerie: INFIRMERIE_PLAN };
// decalage vertical des pieds de chaque image du heros (pieds remis sur la meme ligne entre repos et marche)
const footLift = new Map<Texture, number>();
function measureFeet(sheet: Texture, frames: Texture[], cell: number): void {
  const c = document.createElement('canvas');
  c.width = sheet.width;
  c.height = sheet.height;
  const g = c.getContext('2d')!;
  g.drawImage(sheet.source.resource as CanvasImageSource, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  for (const t of frames) {
    const { x, y, width, height } = t.frame;
    let bottom = -1;
    for (let yy = height - 1; yy >= 0 && bottom < 0; yy--) {
      for (let xx = 0; xx < width; xx++) {
        if (data[((y + yy) * c.width + x + xx) * 4 + 3] > 0) {
          bottom = yy;
          break;
        }
      }
    }
    footLift.set(t, bottom >= 0 ? cell - 1 - bottom : 0);
  }
}
export const heroFootLift = (t: Texture) => footLift.get(t) ?? 0;
let loading: Promise<boolean> | null = null;

// decoupe une feuille en cases egales (ligne = direction)
function cut(sheet: Texture, cw: number, ch: number, row: number, cols: number[]): Texture[] {
  return cols.map((c) => new Texture({ source: sheet.source, frame: new Rectangle(c * cw, row * ch, cw, ch) }));
}

function byDir(sheet: Texture, cw: number, ch: number, cols: number[]): Record<HeroDir, Texture[]> {
  return {
    bas: cut(sheet, cw, ch, 0, cols),
    haut: cut(sheet, cw, ch, 1, cols),
    gauche: cut(sheet, cw, ch, 2, cols),
    droite: cut(sheet, cw, ch, 3, cols)
  };
}

async function loadAll(): Promise<boolean> {
  const decorUrls = (Object.keys(DECOR_SIZES) as DecorName[]).map((n) => `${BASE}/decor/${n}.png`);
  const solUrls = SOL_NAMES.map((n) => `${BASE}/sols/${n}.png`);
  const classNames = Object.values(HERO_CLASS_SHEETS).flatMap((c) => [`hero_${c}_top`, `hero_${c}_top_attaque`, `hero_${c}_top_mort`, ...['repos', 'course', 'attaque', 'mort'].map((a) => `hero_${c}_side_${a}`)]);
  const heroUrls = ['hero_top', 'hero_top_attaque', 'hero_top_mort', ...classNames].map((n) => `${BASE}/heros/${n}.png`);
  const enemyNames = ['squelette_top', 'squelette_top_attaque', 'squelette_top_mort', 'squelette_top_touche', 'minotaure_top_marche', 'minotaure_top_repos', 'minotaure_top_frappe', 'minotaure_top_mort', 'minotaure_top_touche', 'minotaure_top_enrage'];
  const monsterNames = Object.entries(MONSTER_SHEETS).flatMap(([m, side]) => [`${m}_top`, `${m}_top_attaque`, `${m}_top_mort`, ...(side ? [`${m}_side_mort`] : [])]);
  const enemyUrls = [...enemyNames, ...monsterNames].map((n) => `${BASE}/ennemis/${n}.png`);
  const villagerKeys = VILLAGER_COLORS.flatMap((c) => [villagerKey(c), ...VILLAGER_ACCESSORIES.map((a) => villagerKey(c, a))]);
  const villagerUrls = villagerKeys.map(villagerUrl);
  const kindPairs = PNJ_KINDS.flatMap((k) => VILLAGER_COLORS.map((c) => [k, c] as const));
  const kindUrls = kindPairs.map(([k, c]) => kindUrl(k, c));
  const sideUrls = ['hero_side_repos', 'hero_side_course', 'hero_side_attaque', 'hero_side_touche', 'hero_side_saut', 'hero_side_mort'].map((n) => `${BASE}/heros/${n}.png`);
  const interieurUrls = Object.entries(INTERIEUR_PLANS).flatMap(([piece, plan]) => [
    ...['mur', 'sol', ...(plan.cfg.MEZZ ? ['rambarde'] : [])].map((n) => `${BASE}/interieurs/${piece}/${n}.png`),
    ...[...new Set(plan.meubles.map((m) => m.k))].map((k) => `${BASE}/interieurs/${piece}/meubles/${k}.png`)
  ]);
  try {
    const loaded: Record<string, Texture> = await Assets.load([...decorUrls, ...solUrls, ...heroUrls, ...enemyUrls, ...villagerUrls, ...kindUrls, ...sideUrls, ...LABY_URLS, ...PLAINES_URLS, ...interieurUrls]);
    for (const tex of Object.values(loaded)) {
      tex.source.scaleMode = 'nearest';
    }
    for (const n of Object.keys(DECOR_SIZES)) decor.set(n, loaded[`${BASE}/decor/${n}.png`]);
    for (const n of SOL_NAMES) sols.set(n, loaded[`${BASE}/sols/${n}.png`]);
    const top = loaded[`${BASE}/heros/hero_top.png`];
    const atk = loaded[`${BASE}/heros/hero_top_attaque.png`];
    const mort = loaded[`${BASE}/heros/hero_top_mort.png`];
    heroFrames = {
      repos: byDir(top, 48, 48, [0, 1]),
      marche: byDir(top, 48, 48, [2, 3, 4, 5]),
      attaque: byDir(atk, 64, 48, [0, 1, 2, 3]),
      mort: cut(mort, 64, 48, 0, [0, 1, 2, 3])
    };
    const walkFrames = [heroFrames.repos, heroFrames.marche].flatMap((r) => Object.values(r).flat());
    measureFeet(top, walkFrames, 48);
    const range = (n: number) => Array.from({ length: n }, (_, i) => i);
    for (const [id, c] of Object.entries(HERO_CLASS_SHEETS)) {
      const h = (n: string) => loaded[`${BASE}/heros/hero_${c}_${n}.png`];
      const f: HeroFrames = {
        repos: byDir(h('top'), 48, 48, [0, 1]),
        marche: byDir(h('top'), 48, 48, [2, 3, 4, 5]),
        attaque: byDir(h('top_attaque'), 64, 48, [0, 1, 2, 3]),
        mort: cut(h('top_mort'), 64, 48, 0, [0, 1, 2, 3])
      };
      measureFeet(h('top'), [f.repos, f.marche].flatMap((r) => Object.values(r).flat()), 48);
      classFrames.set(id, f);
      // profil : pas d'images "touche" (teinte rouge en code), le saut reprend la course
      const course = cut(h('side_course'), 64, 48, 0, range(8));
      classSide.set(id, {
        repos: cut(h('side_repos'), 64, 48, 0, range(5)),
        course,
        attaque: cut(h('side_attaque'), 64, 48, 0, range(4)),
        touche: [],
        saut: course,
        mort: cut(h('side_mort'), 64, 48, 0, range(6))
      });
    }
    const e = (n: string) => loaded[`${BASE}/ennemis/${n}.png`];
    enemyFrames = {
      squelette: {
        marche: byDir(e('squelette_top'), 48, 48, range(4)),
        attaque: byDir(e('squelette_top_attaque'), 64, 56, range(4)),
        touche: byDir(e('squelette_top_touche'), 56, 52, range(5)),
        mort: cut(e('squelette_top_mort'), 64, 48, 0, range(6))
      },
      minotaure: {
        marche: byDir(e('minotaure_top_marche'), 112, 104, range(4)),
        repos: cut(e('minotaure_top_repos'), 112, 104, 0, range(4)),
        frappe: cut(e('minotaure_top_frappe'), 120, 112, 0, range(6)),
        touche: byDir(e('minotaure_top_touche'), 112, 104, range(5)),
        // enrage : cases 120x120 avec 8 px sous les pieds (la hache descend plus bas)
        enrage: byDir(e('minotaure_top_enrage'), 120, 120, range(7)),
        mort: cut(e('minotaure_top_mort'), 120, 104, 0, range(7))
      },
      autres: Object.fromEntries(
        Object.entries(MONSTER_SHEETS).map(([m, side]) => [
          m,
          (([cw, ch]) => ({
            marche: byDir(e(`${m}_top`), cw, ch, range(4)),
            attaque: byDir(e(`${m}_top_attaque`), cw, ch, range(4)),
            mort: cut(e(`${m}_top_mort`), cw, ch, 0, range(4)),
            ...(side ? { sideMort: cut(e(`${m}_side_mort`), cw, ch, 0, range(side)) } : {})
          }))(MONSTER_CELL[m] ?? [80, 72])
        ])
      )
    };
    heroSide = {
      repos: cut(loaded[`${BASE}/heros/hero_side_repos.png`], 64, 48, 0, range(5)),
      course: cut(loaded[`${BASE}/heros/hero_side_course.png`], 64, 48, 0, range(8)),
      attaque: cut(loaded[`${BASE}/heros/hero_side_attaque.png`], 64, 48, 0, range(7)),
      touche: cut(loaded[`${BASE}/heros/hero_side_touche.png`], 64, 48, 0, range(5)),
      saut: cut(loaded[`${BASE}/heros/hero_side_saut.png`], 64, 48, 0, range(9)),
      mort: cut(loaded[`${BASE}/heros/hero_side_mort.png`], 64, 48, 0, range(9))
    };
    for (const u of interieurUrls) interieur.set(u.slice(BASE.length + '/interieurs/'.length, -4), loaded[u]);
    for (const k of villagerKeys) villagers.set(k, byDir(loaded[villagerUrl(k)], 48, 56, range(4)));
    const [sol, murs, objets, pilier] = LABY_URLS.map((u) => loaded[u]);
    labyTex = { sol, murs, objets, pilier };
    plainesTex = { sol: loaded[PLAINES_URLS[0]], objets: loaded[PLAINES_URLS[1]] };
    for (const [k, c] of kindPairs) villagers.set(kindKey(k, c), byDir(loaded[kindUrl(k, c)], 48, 56, range(4)));
    return true;
  } catch (err) {
    console.warn('[mythos] sprites introuvables, on garde le rendu vectoriel', err);
    return false;
  }
}

// a appeler (et attendre) avant de creer les scenes et les heros
export function loadMythos(): Promise<boolean> {
  if (!loading) loading = loadAll().then(async (ok) => { await Promise.all([loadNpcFrames(), loadTemple()]); return ok; });
  return loading;
}

export const mythosReady = () => heroFrames !== null;
export const decorTexture = (name: DecorName) => decor.get(name) ?? Texture.EMPTY;
export const solTexture = (name: SolName) => sols.get(name) ?? Texture.EMPTY;
// classe sans feuille (ou GUERRIER) : l'hoplite
export const getHeroFrames = (heroClass?: string) => (heroClass && classFrames.get(heroClass)) || heroFrames;
export const getEnemyFrames = () => enemyFrames;
export const getLabyTextures = () => labyTex;
export const getPlainesTextures = () => plainesTex;
// sous-texture d'un atlas [x, y, w, h]
export const subTexture = (t: Texture, [x, y, w, h]: number[]) => new Texture({ source: t.source, frame: new Rectangle(x, y, w, h) });
export const getHeroSideFrames = (heroClass?: string) => (heroClass && classSide.get(heroClass)) || heroSide;
// ex. interieurTexture('taverne/mur'), interieurTexture('taverne/meubles/2_comptoir')
export const interieurTexture = (name: string) => interieur.get(name) ?? Texture.EMPTY;
export const getVillagerFrames = (c: VillagerColor, acc?: VillagerAccessory, kind?: PnjKind) =>
  villagers.get(kind ? kindKey(kind, c) : villagerKey(c, acc)) ?? null;

// autel du brasero : version eteinte (flamme effacee, braises sombres) generee une fois depuis le sprite allume
let brazierOff: Texture | null = null;
export function brazierTexture(lit: boolean): Texture {
  const on = decorTexture('autel_brasero');
  if (lit || on === Texture.EMPTY) return on;
  if (brazierOff) return brazierOff;
  const w = on.width;
  const h = on.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(on.source.resource as CanvasImageSource, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  // zone de la flamme (sprite 51x64) : au-dessus de la vasque, entre les deux colonnettes
  for (let y = 0; y < 27; y++) {
    for (let x = 13; x < 39; x++) {
      const i = (y * w + x) * 4;
      const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
      if (a === 0) continue;
      const flame = (r > 150 && g > 60 && b < 140 && r - b > 70) || (r > 215 && g > 190 && x >= 17 && x <= 34);
      if (y < 20 && (y < 18 || flame)) {
        d[i + 3] = 0;
      } else if (y >= 20 && flame) {
        const hot = (x + y) % 3 === 0;
        d[i] = hot ? 140 : 70;
        d[i + 1] = hot ? 50 : 30;
        d[i + 2] = 20;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  brazierOff = Texture.from(canvas);
  brazierOff.source.scaleMode = 'nearest';
  return brazierOff;
}
