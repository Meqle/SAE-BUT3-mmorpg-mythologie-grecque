// chargement des sprites pixel art MYTHOS (public/assets/mythos) : decor, sols, heros
// tout est charge une fois au demarrage du jeu, en "nearest" pour garder les vrais pixels
import { Assets, Rectangle, Texture } from 'pixi.js';
import { DECOR_SIZES, DecorName, SOL_NAMES, SolName } from '../data/mythosSizes';

const BASE = '/assets/mythos';

export type HeroDir = 'bas' | 'haut' | 'gauche' | 'droite';
export const HERO_DIRS: HeroDir[] = ['bas', 'haut', 'gauche', 'droite'];

export interface HeroFrames {
  repos: Record<HeroDir, Texture[]>;
  marche: Record<HeroDir, Texture[]>;
  attaque: Record<HeroDir, Texture[]>;
  mort: Texture[];
}

const decor = new Map<string, Texture>();
const sols = new Map<string, Texture>();
let heroFrames: HeroFrames | null = null;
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
  const heroUrls = ['hero_top', 'hero_top_attaque', 'hero_top_mort'].map((n) => `${BASE}/heros/${n}.png`);
  try {
    const loaded: Record<string, Texture> = await Assets.load([...decorUrls, ...solUrls, ...heroUrls]);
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
    return true;
  } catch (err) {
    console.warn('[mythos] sprites introuvables, on garde le rendu vectoriel', err);
    return false;
  }
}

// a appeler (et attendre) avant de creer les scenes et les heros
export function loadMythos(): Promise<boolean> {
  if (!loading) loading = loadAll();
  return loading;
}

export const mythosReady = () => heroFrames !== null;
export const decorTexture = (name: DecorName) => decor.get(name) ?? Texture.EMPTY;
export const solTexture = (name: SolName) => sols.get(name) ?? Texture.EMPTY;
export const getHeroFrames = () => heroFrames;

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
