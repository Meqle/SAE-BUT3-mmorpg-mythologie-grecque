// sprites du temple des dieux (public/assets/mythos/temple, exportes par SAE_BUT3 graphismes/outils/temple_export.py)
// salle en vue de cote, colonnes des 6 dieux, hologrammes, autel d'offrande, portail de l'Agora
import { Assets, Texture } from 'pixi.js';
import type { GodAffinity } from '@greek-myth/shared';
import PLAN from '../data/temple.json';

const BASE = '/assets/mythos/temple';

export interface TempleColumn { dieu: GodAffinity; x: number; base: number; w: number; h: number; prof: number; lum: number }
export interface TemplePlan {
  W: number;
  H: number;
  SOL: number;
  colonnes: TempleColumn[];
  decor: { k: string; x: number; b: number }[];
  autel: { x: number; b: number };
  portail: { x: number; b: number }; // portail vers l'Agora (arrivee et depart), au centre
}
export const TEMPLE_PLAN = PLAN as TemplePlan;

const GODS = TEMPLE_PLAN.colonnes.map((c) => c.dieu.toLowerCase());
const NAMES = [
  'fond', 'frise', 'autel_eteint', 'autel_allume', 'porte', 'brasero', 'vase',
  'flamme_1', 'flamme_2', 'flamme_3', 'flamme_4', 'portail_1', 'portail_2', 'portail_3', 'portail_4', 'pilier_1', 'pilier_2',
  ...GODS.map((g) => `colonne_${g}`),
  ...GODS.map((g) => `holo_${g}`)
];

const textures = new Map<string, Texture>();
let loading: Promise<boolean> | null = null;

export function loadTemple(): Promise<boolean> {
  if (!loading) {
    loading = Assets.load<Texture>(NAMES.map((n) => `${BASE}/${n}.png`))
      .then((loaded) => {
        for (const n of NAMES) {
          const t = loaded[`${BASE}/${n}.png`];
          t.source.scaleMode = 'nearest';
          textures.set(n, t);
        }
        return true;
      })
      .catch((err) => {
        console.warn('[temple] sprites introuvables', err);
        return false;
      });
  }
  return loading;
}

export const templeReady = () => textures.size > 0;
export const templeTexture = (name: string) => textures.get(name) ?? Texture.EMPTY;
