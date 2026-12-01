import { Container, Text, TextStyle } from 'pixi.js';
import { ViewMode } from '@greek-myth/shared';
import type { HeroClassId } from './data/classes';
import { COLORS } from './scenes/palette';
import { createAboveHero } from './hero/above';
import { createSideHero } from './hero/side';
import { createAbovePixelHero } from './hero/abovePixel';
import { createSidePixelHero } from './hero/sidePixel';
import { getHeroSideFrames, mythosReady } from './assets/mythos';

export interface HeroSprite {
  container: Container;
  label: Text;
  labelY: number;
  setView: (mode: ViewMode) => void;
  face: (dx: number) => void;
  aimAngle: (angle: number) => void;
  animate: (moving: boolean, airborne: boolean, time: number, vy?: number) => void;
  setHitFlash: (active: boolean) => void;
  pulseAttack: () => void;
  die: (time: number) => void;
  revive: () => void;
}

function createLabel(name: string, isLocal: boolean): Text {
  const label = new Text({
    text: name,
    resolution: 3,
    style: new TextStyle({
      fontFamily: 'Cinzel, serif',
      fontSize: isLocal ? 11 : 10,
      fontWeight: '700',
      letterSpacing: 0.4,
      fill: isLocal ? 0xffe7a3 : COLORS.marbleLit,
      stroke: { color: COLORS.ink, width: 3, join: 'round' },
      dropShadow: { color: COLORS.shadow, alpha: 0.45, blur: 1.5, distance: 1.2, angle: Math.PI / 3 }
    })
  });
  label.anchor.set(0.5, 1);
  return label;
}

export function createHero(name: string, color: number, isLocal: boolean, heroClass: HeroClassId = 'GUERRIER'): HeroSprite {
  // vue du dessus : sprite pixel art si les images MYTHOS sont chargees, sinon dessin vectoriel
  const pixel = mythosReady() ? createAbovePixelHero(color, isLocal, heroClass) : null;
  const above = pixel ?? createAboveHero(color, isLocal, heroClass);
  const sidePixel = getHeroSideFrames() ? createSidePixelHero(color, isLocal, heroClass) : null;
  const side = sidePixel ?? createSideHero(color, isLocal, heroClass);
  const label = createLabel(name, isLocal);
  const bodyWrap = new Container();
  bodyWrap.addChild(above.view, side.view);
  const container = new Container();
  container.addChild(bodyWrap, label);
  let mode: ViewMode = 'top-down';
  let attackPulse = 0;
  let deathStart = -1;

  const hero: HeroSprite = {
    container,
    label,
    labelY: 0,
    setView: (m) => {
      mode = m;
      above.view.visible = m === 'top-down';
      side.view.visible = m === 'side-view';
      hero.labelY = m === 'top-down' ? (pixel ? -40 : -20) : sidePixel ? -36 : -33;
      label.position.y = hero.labelY;
    },
    face: (dx) => {
      if (Math.abs(dx) < 0.5) return;
      side.face(Math.sign(dx));
      above.face(Math.sign(dx));
    },
    aimAngle: (angle) => {
      above.setAngle(angle);
    },
    animate: (moving, airborne, time, vy = 0) => {
      if (deathStart >= 0 && !(mode === 'top-down' && pixel) && !(mode === 'side-view' && sidePixel)) {
        // pas d'images de mort de profil (ni vectorielles) : le heros bascule et s'efface
        const t = Math.min(1, (time - deathStart) / 0.6);
        bodyWrap.rotation = (mode === 'side-view' ? -1 : 1) * t * Math.PI / 2;
        bodyWrap.alpha = 1 - t * 0.6;
        return;
      }
      if (attackPulse > 0) attackPulse = Math.max(0, attackPulse - 0.11);
      if (mode === 'top-down') above.animate(moving, time, attackPulse);
      else if (sidePixel) sidePixel.animate(moving, airborne, time, attackPulse, vy);
      else side.animate(moving, airborne, time, attackPulse);
    },
    setHitFlash: (active) => {
      if (active && bodyWrap.tint !== 0xffb4b4) sidePixel?.hurt();
      bodyWrap.tint = active ? 0xffb4b4 : 0xffffff;
    },
    die: (time) => {
      deathStart = time;
      bodyWrap.tint = 0xffffff;
      pixel?.die(time);
      sidePixel?.die(time);
    },
    revive: () => {
      deathStart = -1;
      bodyWrap.rotation = 0;
      bodyWrap.alpha = 1;
      pixel?.revive();
      sidePixel?.revive();
    },
    pulseAttack: () => {
      attackPulse = 1;
      pixel?.attack();
      sidePixel?.attack();
    }
  };
  hero.setView('top-down');
  return hero;
}

export function stackLabels(heroes: HeroSprite[]): void {
  const sorted = [...heroes].sort((a, b) => a.container.y - b.container.y);
  sorted.forEach((hero, i) => {
    let shift = 0;
    for (let j = 0; j < i; j++) {
      const other = sorted[j].container;
      const close = Math.abs(hero.container.x - other.x) < 120 && Math.abs(hero.container.y - other.y) < 40;
      if (close) shift++;
    }
    hero.label.position.y = hero.labelY - shift * 14;
  });
}

export const hexColor = (color: string) => parseInt(color.replace('#', ''), 16);
