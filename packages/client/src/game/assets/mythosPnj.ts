// sprites pixel art des PNJ de quete (public/assets/mythos/pnj_quete/<id>.png)
// feuille 384x48 : 8 cases 48x48 dans l'ordre south, south-west, west, north-west, north, north-east, east, south-east
import { Assets, Rectangle, Texture } from 'pixi.js';

const BASE = '/assets/mythos/pnj_quete';
export const NPC_DIRS = ['south', 'south-west', 'west', 'north-west', 'north', 'north-east', 'east', 'south-east'] as const;
export type NpcDir = (typeof NPC_DIRS)[number];
export const NPC_SPRITE_IDS = ['lycos', 'damon', 'elena', 'cassandre', 'theron', 'iris', 'philon', 'dionysios', 'homere', 'neree', 'echo_promethee'];

const frames = new Map<string, Texture[]>();

export async function loadNpcFrames(): Promise<void> {
  try {
    const urls = NPC_SPRITE_IDS.map((id) => `${BASE}/${id}.png`);
    const loaded: Record<string, Texture> = await Assets.load(urls);
    NPC_SPRITE_IDS.forEach((id, i) => {
      const sheet = loaded[urls[i]];
      sheet.source.scaleMode = 'nearest';
      frames.set(id, NPC_DIRS.map((_, k) => new Texture({ source: sheet.source, frame: new Rectangle(k * 48, 0, 48, 48) })));
    });
  } catch (err) {
    console.warn('[mythosPnj] sprites PNJ introuvables, rendu vectoriel', err);
  }
}

// 8 textures (ordre NPC_DIRS) ou null si non chargees
export const getNpcFrames = (npcId: string): Texture[] | null => frames.get(npcId) ?? null;
