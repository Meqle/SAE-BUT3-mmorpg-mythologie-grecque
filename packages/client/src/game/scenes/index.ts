import { Container } from 'pixi.js';
import type { GodAffinity, ViewMode } from '@greek-myth/shared';
import type { ZoneDefinition } from '../data/zones';
import { View } from '../camera';
import { createSideView } from './sideView';
import { createTopDown } from './topDown';
import { createZoneScene } from './zones/zoneScenes';

export interface Scene {
  back: Container;
  front: Container;
  update: (view: View, time: number) => void;
  // objets de decor tries par y avec les acteurs (zIndex = pied) ; places dans la couche des acteurs
  depth?: Container[];
  // liberation des ressources propres a la scene (textures generees)
  destroy?: () => void;
  // temple des dieux : hologramme du dieu devant la colonne proche, rayon sur le dieu actif, eclat
  setFocus?: (key: string | null) => void;
  setActiveGod?: (god: GodAffinity | null) => void;
  pulse?: (god: GodAffinity) => void;
}

export function createScene(mode: ViewMode): Scene {
  return mode === 'top-down' ? createTopDown() : createSideView();
}

export { createZoneScene };
export type { ZoneDefinition };
