// heros vu du dessus en pixel art (feuille hero_top.png) : repos / marche / attaque, 4 directions
// le sprite est pose par les pieds ; la teinte du dieu est un anneau au sol (le sprite garde ses couleurs)
import { Container, Graphics, Sprite } from 'pixi.js';
import { getHeroFrames, HeroDir, HeroFrames, heroFootLift } from '../assets/mythos';
import { COLORS } from '../scenes/palette';

// decalage des pieds sous le centre de la boite de collision (32 px) : le bas de la boite tombe juste sous les pieds
export const HERO_FEET_OFFSET = 12;
// etat d'animation du heros local (outil de dev : verification des captures)
export let debugHeroAnim = '';

const REPOS_FPS = 2;
const MARCHE_FPS = 8;
const ATTAQUE_FPS = 12;
const MORT_FPS = 6;

function dirFromVector(dx: number, dy: number): HeroDir {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'droite' : 'gauche';
  return dy > 0 ? 'bas' : 'haut';
}

export function createAbovePixelHero(color: number, isLocal: boolean, heroClass?: string) {
  const frames = getHeroFrames(heroClass) as HeroFrames;
  const view = new Container();

  const ground = new Graphics();
  ground.ellipse(0, HERO_FEET_OFFSET - 1, 13, 5).fill({ color: COLORS.shadow, alpha: 0.3 });
  ground.ellipse(0, HERO_FEET_OFFSET - 1, 16, 6.5).stroke({ width: isLocal ? 1.6 : 1, color, alpha: isLocal ? 0.9 : 0.6 });

  const sprite = new Sprite(frames.repos.bas[0]);
  sprite.anchor.set(0.5, 1);
  sprite.y = HERO_FEET_OFFSET;
  view.addChild(ground, sprite);

  let dir: HeroDir = 'bas';
  let aim = Math.PI / 2;
  let lastX = NaN;
  let lastY = NaN;
  let attackStart = -1;
  let attackPending = false;
  let lastTime = 0;
  let deathStart = -1;

  return {
    view,
    face: (_d: number) => {
      // la direction vient du deplacement (voir animate)
    },
    setAngle: (a: number) => {
      aim = a;
    },
    attack: () => {
      attackPending = true;
    },
    // mort : 4 images vers le bas, la derniere reste affichee jusqu'a revive()
    die: (time: number) => {
      deathStart = time;
    },
    revive: () => {
      deathStart = -1;
      dir = 'bas';
    },
    animate: (moving: boolean, time: number, _attackPulse = 0) => {
      lastTime = time;
      if (deathStart >= 0) {
        sprite.texture = frames.mort[Math.min(frames.mort.length - 1, Math.floor((time - deathStart) * MORT_FPS))];
        sprite.y = HERO_FEET_OFFSET;
        ground.alpha = 0;
        return;
      }
      const parent = view.parent?.parent;
      if (parent) {
        const dx = parent.x - lastX;
        const dy = parent.y - lastY;
        if (Math.hypot(dx, dy) > 0.3) dir = dirFromVector(dx, dy);
        lastX = parent.x;
        lastY = parent.y;
      }
      if (attackPending) {
        attackPending = false;
        attackStart = lastTime;
        dir = dirFromVector(Math.cos(aim), Math.sin(aim));
      }

      if (attackStart >= 0) {
        const f = Math.floor((time - attackStart) * ATTAQUE_FPS);
        if (f < frames.attaque[dir].length) {
          sprite.texture = frames.attaque[dir][f];
          sprite.y = HERO_FEET_OFFSET;
          return;
        }
        attackStart = -1;
      }
      const list = moving ? frames.marche[dir] : frames.repos[dir];
      const fps = moving ? MARCHE_FPS : REPOS_FPS;
      const fi = Math.floor(time * fps) % list.length;
      sprite.texture = list[fi];
      // rebond d'1 px a chaque pas : les images de marche haut / bas bougent peu les jambes, le pas reste lisible
      sprite.y = HERO_FEET_OFFSET + heroFootLift(list[fi]);
      if (isLocal) debugHeroAnim = `${moving ? 'marche' : 'repos'}:${dir}:${fi}`;
      ground.alpha = isLocal ? 0.8 + Math.sin(time * 3) * 0.2 : 1;
    }
  };
}
