// heros de profil en pixel art (feuilles hero_side_repos / hero_side_course, 64x48, regard vers la droite)
// le sprite est pose par les pieds sur le bas de la boite de collision (PLAYER_HALF sous le centre)
import { Container, Graphics, Sprite } from 'pixi.js';
import { PLAYER_HALF } from '@greek-myth/shared';
import { getHeroSideFrames, HeroSideFrames } from '../assets/mythos';
import { COLORS } from '../scenes/palette';

const REPOS_FPS = 3;
const COURSE_FPS = 12;
const ATTAQUE_FPS = 16;
const TOUCHE_FPS = 18;
const MORT_FPS = 7;
const REPOS_CYCLE = [0, 1, 2, 1];
// saut : image selon la vitesse verticale (4 = impulsion, 5 = sommet, 6 = chute)
const sautImage = (vy: number) => (vy < -120 ? 4 : vy < 120 ? 5 : 6);

export function createSidePixelHero(color: number, isLocal: boolean, heroClass?: string) {
  const frames = getHeroSideFrames(heroClass) as HeroSideFrames;
  const view = new Container();
  const shadow = new Graphics();
  shadow.ellipse(0, PLAYER_HALF - 1, 11, 3).fill({ color: COLORS.shadow, alpha: 0.35 });
  shadow.ellipse(0, PLAYER_HALF - 1, 14, 4).stroke({ width: isLocal ? 1.2 : 0.8, color, alpha: isLocal ? 0.8 : 0.5 });
  const sprite = new Sprite(frames.repos[0]);
  sprite.anchor.set(0.5, 1);
  sprite.y = PLAYER_HALF;
  view.addChild(shadow, sprite);
  let attackPending = false;
  let attackStart = -1;
  let hurtPending = false;
  let hurtStart = -1;
  let deathStart = -1;

  return {
    view,
    face: (dir: number) => {
      sprite.scale.x = dir < 0 ? -1 : 1;
    },
    attack: () => {
      attackPending = true;
    },
    hurt: () => {
      hurtPending = true;
    },
    die: (time: number) => {
      deathStart = time;
    },
    revive: () => {
      deathStart = -1;
    },
    animate: (moving: boolean, airborne: boolean, time: number, _attackPulse = 0, vy = 0) => {
      shadow.alpha = airborne ? 0 : 1;
      if (deathStart >= 0) {
        sprite.texture = frames.mort[Math.min(frames.mort.length - 1, Math.floor((time - deathStart) * MORT_FPS))];
        return;
      }
      if (attackPending) {
        attackPending = false;
        attackStart = time;
      }
      if (hurtPending) {
        hurtPending = false;
        hurtStart = time;
      }
      const fa = attackStart >= 0 ? Math.floor((time - attackStart) * ATTAQUE_FPS) : 99;
      if (fa < frames.attaque.length) {
        sprite.texture = frames.attaque[fa];
        return;
      }
      attackStart = -1;
      const fh = hurtStart >= 0 ? Math.floor((time - hurtStart) * TOUCHE_FPS) : 99;
      if (fh < frames.touche.length) {
        sprite.texture = frames.touche[fh];
        return;
      }
      hurtStart = -1;
      if (airborne) sprite.texture = frames.saut[sautImage(vy)];
      else if (moving) sprite.texture = frames.course[Math.floor(time * COURSE_FPS) % frames.course.length];
      else sprite.texture = frames.repos[REPOS_CYCLE[Math.floor(time * REPOS_FPS) % REPOS_CYCLE.length]];
    }
  };
}
