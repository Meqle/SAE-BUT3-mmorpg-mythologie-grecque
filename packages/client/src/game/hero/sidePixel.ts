// heros de profil en pixel art (feuilles hero_side_repos / hero_side_course, 64x48, regard vers la droite)
// le sprite est pose par les pieds sur le bas de la boite de collision (PLAYER_HALF sous le centre)
import { Container, Graphics, Sprite } from 'pixi.js';
import { PLAYER_HALF } from '@greek-myth/shared';
import { getHeroSideFrames, HeroSideFrames } from '../assets/mythos';
import { COLORS } from '../scenes/palette';

const REPOS_FPS = 3;
const COURSE_FPS = 12;
const REPOS_CYCLE = [0, 1, 2, 1];
// en l'air : images de la course reutilisees (2 = genou leve pour la montee, 4 = jambes repliees pour la chute)
const SAUT_IMG = 2;
const CHUTE_IMG = 4;

export function createSidePixelHero(color: number, isLocal: boolean) {
  const frames = getHeroSideFrames() as HeroSideFrames;
  const view = new Container();
  const shadow = new Graphics();
  shadow.ellipse(0, PLAYER_HALF - 1, 11, 3).fill({ color: COLORS.shadow, alpha: 0.35 });
  shadow.ellipse(0, PLAYER_HALF - 1, 14, 4).stroke({ width: isLocal ? 1.2 : 0.8, color, alpha: isLocal ? 0.8 : 0.5 });
  const sprite = new Sprite(frames.repos[0]);
  sprite.anchor.set(0.5, 1);
  sprite.y = PLAYER_HALF;
  view.addChild(shadow, sprite);

  return {
    view,
    face: (dir: number) => {
      sprite.scale.x = dir < 0 ? -1 : 1;
    },
    animate: (moving: boolean, airborne: boolean, time: number, _attackPulse = 0, vy = 0) => {
      if (airborne) sprite.texture = frames.course[vy < 0 ? SAUT_IMG : CHUTE_IMG];
      else if (moving) sprite.texture = frames.course[Math.floor(time * COURSE_FPS) % frames.course.length];
      else sprite.texture = frames.repos[REPOS_CYCLE[Math.floor(time * REPOS_FPS) % REPOS_CYCLE.length]];
      shadow.alpha = airborne ? 0 : 1;
    }
  };
}
