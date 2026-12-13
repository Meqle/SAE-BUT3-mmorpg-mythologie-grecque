import { Container, Graphics, Sprite, Text, TextStyle } from 'pixi.js';
import { getEnemyFrames, HeroDir } from '../assets/mythos';
import type { ViewMode } from '@greek-myth/shared';
import type { EnemyType, ZoneEnemySpawn } from '../data/zones';
import { BRONZE, BRONZE_LIT, BRONZE_SHADE, LINE, WOOD, dome, shaded } from '../hero/look';
import { COLORS } from '../scenes/palette';

export type EnemyAttackStyle = 'lunge' | 'ranged_fan' | 'charge' | 'fire_slam' | 'boss_burst' | 'poseidon' | 'minotaur' | 'venom_spit' | 'hydra';

export interface EnemyArchetype {
  type: EnemyType;
  name: string;
  maxHp: number;
  attack: number;
  speed: number;
  aggroRange: number;
  attackRange: number;
  attackCooldown: number;
  windupDuration: number;
  attackStyle: EnemyAttackStyle;
  xpReward: number;
  goldReward: number;
  radius: number;
  flying?: boolean;
  isBoss?: boolean;
}

export const ENEMY_ARCHETYPES: Record<EnemyType, EnemyArchetype> = {
  satyre: {
    type: 'satyre',
    name: 'Satyre belliqueux',
    maxHp: 85,
    attack: 11,
    speed: 110,
    aggroRange: 225,
    attackRange: 100,
    attackCooldown: 1.45,
    windupDuration: 0.44,
    attackStyle: 'lunge',
    xpReward: 36,
    goldReward: 5,
    radius: 15
  },
  harpie: {
    type: 'harpie',
    name: 'Harpie des tempêtes',
    maxHp: 72,
    attack: 11,
    speed: 134,
    aggroRange: 270,
    attackRange: 220,
    attackCooldown: 1.85,
    windupDuration: 0.46,
    attackStyle: 'ranged_fan',
    xpReward: 44,
    goldReward: 6,
    radius: 15,
    flying: true
  },
  centaure: {
    type: 'centaure',
    name: 'Centaure corrompu',
    maxHp: 260,
    attack: 22,
    speed: 120,
    aggroRange: 280,
    attackRange: 210,
    attackCooldown: 2.05,
    windupDuration: 0.65,
    attackStyle: 'charge',
    xpReward: 120,
    goldReward: 20,
    radius: 22
  },
  automate: {
    type: 'automate',
    name: "Automate d'Héphaïstos",
    maxHp: 230,
    attack: 20,
    speed: 84,
    aggroRange: 255,
    attackRange: 200,
    attackCooldown: 1.9,
    windupDuration: 0.6,
    attackStyle: 'fire_slam',
    xpReward: 95,
    goldReward: 14,
    radius: 20
  },
  gardien_airain: {
    type: 'gardien_airain',
    name: "Gardien d'Airain",
    maxHp: 1250,
    attack: 42,
    speed: 112,
    aggroRange: 340,
    attackRange: 255,
    attackCooldown: 1.45,
    windupDuration: 0.48,
    attackStyle: 'boss_burst',
    xpReward: 220,
    goldReward: 36,
    radius: 26,
    isBoss: true
  },
  sentinelle_poseidon: {
    type: 'sentinelle_poseidon',
    name: 'Sentinelle de Poséidon',
    maxHp: 1650,
    attack: 46,
    speed: 112,
    aggroRange: 520,
    attackRange: 72,
    attackCooldown: 1.85,
    windupDuration: 0.65,
    attackStyle: 'poseidon',
    xpReward: 350,
    goldReward: 60,
    radius: 28,
    isBoss: true
  },
  squelette: {
    type: 'squelette',
    name: 'Squelette hoplite',
    maxHp: 135,
    attack: 18,
    speed: 112,
    aggroRange: 230,
    attackRange: 96,
    attackCooldown: 1.35,
    windupDuration: 0.42,
    attackStyle: 'lunge',
    xpReward: 88,
    goldReward: 11,
    radius: 16
  },
  minotaure: {
    type: 'minotaure',
    name: 'Minotaure des Brumes',
    maxHp: 2200,
    attack: 52,
    speed: 130,
    aggroRange: 380,
    attackRange: 270,
    attackCooldown: 1.38,
    windupDuration: 0.45,
    attackStyle: 'minotaur',
    xpReward: 480,
    goldReward: 78,
    radius: 30,
    isBoss: true
  },
  serpent_lerne: {
    type: 'serpent_lerne',
    name: 'Vipère de Lerne',
    maxHp: 265,
    attack: 21,
    speed: 120,
    aggroRange: 270,
    attackRange: 215,
    attackCooldown: 1.75,
    windupDuration: 0.5,
    attackStyle: 'venom_spit',
    xpReward: 135,
    goldReward: 20,
    radius: 17
  },
  hydre_lerne: {
    type: 'hydre_lerne',
    name: 'Hydre de Lerne',
    maxHp: 2600,
    attack: 56,
    speed: 115,
    aggroRange: 390,
    attackRange: 290,
    attackCooldown: 1.4,
    windupDuration: 0.46,
    attackStyle: 'hydra',
    xpReward: 560,
    goldReward: 96,
    radius: 34,
    isBoss: true
  }
};

export interface EnemyEntity {
  spawnId: string;
  type: EnemyType;
  level: number;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  respawnSeconds: number;
  patrolRadius: number;
  patrolAngle: number;
  state: 'patrol' | 'chase' | 'windup' | 'dashing' | 'cooldown';
  stateTimer: number;
  aimAngle: number;
  dashVx: number;
  dashVy: number;
  dashHitDone: boolean;
  patternStep: number;
  waveCooldown: number;
  skyCooldown: number;
  hitFlash: number;
  stunTimer: number;
  shielded: boolean;
  container: Container;
  body: Container;
  hpFill: Graphics;
  telegraph: Graphics;
  shieldRing: Graphics;
  barY: number;
  rig?: EnemyRig;
}

// --- ennemis en sprites pixel art (squelette, minotaure en vue de dessus) ---
type SpriteKind = 'squelette' | 'minotaure' | 'satyre' | 'harpie' | 'automate' | 'serpent_lerne' | 'centaure' | 'gardien_airain' | 'hydre_lerne' | 'sentinelle_poseidon';
const MONSTRES = ['satyre', 'harpie', 'automate', 'serpent_lerne', 'centaure', 'gardien_airain', 'hydre_lerne', 'sentinelle_poseidon'] as const;
const isMonstre = (k: SpriteKind): k is (typeof MONSTRES)[number] => (MONSTRES as readonly string[]).includes(k);
// monstres qui existent aussi en vue de cote (une seule ligne, retournee par body.scale.x)
const SIDE_KINDS: SpriteKind[] = ['harpie', 'sentinelle_poseidon'];
// boss en sprites (cases 128x128) : ombre plus large
const BOSS_KINDS: SpriteKind[] = ['centaure', 'gardien_airain', 'hydre_lerne', 'sentinelle_poseidon'];
const MO_WALK_FPS = 8;
const MO_ATK_FPS = 12;
const MO_DEATH_FPS = 8;
interface EnemyRig {
  kind: SpriteKind;
  sprite: Sprite;
  flash: Sprite; // copie en addition : clignotement blanc quand l'ennemi est touche
  dir: HeroDir;
  attackStart: number;
  deathStart: number;
  hurtStart: number; // debut de l'animation "touche" (-1 = aucune)
  rageStart: number; // minotaure : rugissement joue une fois sous la moitie des PV
  raged: boolean;
  prevFlash: number;
  prevState: EnemyEntity['state'];
  hide: Container[]; // barre de vie, nom, telegraphe : caches pendant la mort
  side: boolean; // vue de cote : toujours la ligne 'droite', retournee par body.scale.x
}
// pieds du sprite sous le centre de collision, et hauteur de la barre de vie
// echelle d'affichage : le squelette est un peu plus petit que le heros (46 px)
const RIG_SCALE: Partial<Record<SpriteKind, number>> = { squelette: 0.82 };
const RIG_FEET: Record<SpriteKind, number> = { squelette: 12, minotaure: 24, satyre: 12, harpie: 12, automate: 12, serpent_lerne: 12, centaure: 16, gardien_airain: 18, hydre_lerne: 18, sentinelle_poseidon: 18 };
const RIG_BAR_Y: Record<SpriteKind, number> = { squelette: -36, minotaure: -88, satyre: -56, harpie: -62, automate: -64, serpent_lerne: -48, centaure: -96, gardien_airain: -112, hydre_lerne: -104, sentinelle_poseidon: -108 };
const SQ_WALK_FPS = 8;
const SQ_ATK_FPS = 12;
const SQ_DEATH_FPS = 8;
const MI_WALK_FPS = 6;
const MI_IDLE_FPS = 4;
const MI_HIT_FPS = 8;
const MI_DEATH_FPS = 7;
const HURT_FPS = 18; // touche : 5 images en ~0,28 s
const MI_RAGE_FPS = 8;
const MI_RAGE_DROP = 8; // feuille enrage : 8 px sous les pieds
const MI_RAGE_TINT = 0xffd6cc; // phase enragee : teinte rouge legere

const dirOf = (dx: number, dy: number): HeroDir => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'droite' : 'gauche') : dy > 0 ? 'bas' : 'haut');

function spriteKind(type: EnemyType, mode: ViewMode): SpriteKind | null {
  if (!getEnemyFrames()) return null;
  const k = (type === 'squelette' || type === 'minotaure' || (MONSTRES as readonly string[]).includes(type) ? type : null) as SpriteKind | null;
  if (!k) return null;
  if (mode === 'top-down') return k;
  return SIDE_KINDS.includes(k) ? k : null;
}

function drawEnemyVisual(type: EnemyType, mode: ViewMode): Container {
  const c = new Container();
  const g = new Graphics();

  if (type === 'satyre') {
    g.ellipse(0, 0, 9.5, 7.5).fill(shaded(0x9a6338, 0x5c361c)).stroke(LINE);
    g.circle(0, -1, 5.5).fill(dome(0xb87a4b, 0x87532d, 0x4f2e18)).stroke(LINE);
    g.moveTo(-3, -4).quadraticCurveTo(-8, -10, -10, -5).stroke({ width: 2.2, color: COLORS.marbleShade, cap: 'round' });
    g.moveTo(3, -4).quadraticCurveTo(8, -10, 10, -5).stroke({ width: 2.2, color: COLORS.marbleShade, cap: 'round' });
    g.moveTo(7, 2).lineTo(14, -6).stroke({ width: 3, color: WOOD, cap: 'round' });
  } else if (type === 'harpie') {
    const wing = mode === 'side-view' ? 16 : 19;
    g.poly([0, -2, -wing, -10, -wing + 4, 4, 0, 3]).fill(shaded(0x475569, 0x1e293b)).stroke(LINE);
    g.poly([0, -2, wing, -10, wing - 4, 4, 0, 3]).fill(shaded(0x475569, 0x1e293b)).stroke(LINE);
    g.ellipse(0, 0, 7, 9).fill(shaded(COLORS.tile, 0x7c2d12)).stroke(LINE);
    g.circle(0, -5, 4.5).fill(dome(0xf3c79e, 0xd89f72, 0x8a5a3a)).stroke(LINE);
    g.poly([0, -1, -2.5, 3, 2.5, 3]).fill(COLORS.gold);
  } else if (type === 'centaure') {
    g.ellipse(-4, 2, 16, 10).fill(shaded(0x7c4a26, 0x452611)).stroke(LINE);
    g.ellipse(6, -1, 9, 10).fill(shaded(BRONZE_LIT, BRONZE_SHADE)).stroke(LINE);
    g.circle(8, -2, 6).fill(dome(BRONZE_LIT, BRONZE, BRONZE_SHADE)).stroke(LINE);
    g.ellipse(8, -2, 2.2, 8).fill(0xdc2626).stroke({ ...LINE, width: 0.7 });
    g.moveTo(2, 9).lineTo(25, 9).stroke({ width: 2.8, color: WOOD, cap: 'round' });
    g.poly([24, 6, 31, 9, 24, 12]).fill(BRONZE_LIT).stroke(LINE);
  } else if (type === 'automate' || type === 'gardien_airain') {
    const sc = type === 'gardien_airain' ? 1.32 : 1;
    g.scale.set(sc);
    g.roundRect(-12, -11, 24, 22, 6).fill(shaded(BRONZE_LIT, BRONZE_SHADE)).stroke({ ...LINE, width: 1.5 });
    g.circle(0, 0, 6.5).fill(0xf97316).stroke(LINE);
    g.circle(0, 0, 3.2).fill(0xfff7ed);
    g.roundRect(-16, -6, 6, 12, 2).fill(BRONZE).stroke(LINE);
    g.roundRect(10, -6, 6, 12, 2).fill(BRONZE).stroke(LINE);
  } else if (type === 'sentinelle_poseidon') {
    g.roundRect(-14, -34, 28, 36, 6).fill(shaded(COLORS.marbleLit, COLORS.seaLight)).stroke({ ...LINE, width: 1.8 });
    g.roundRect(-16, -34, 32, 10, 4).fill(shaded(BRONZE_LIT, BRONZE_SHADE)).stroke(LINE);
    g.roundRect(-11, 0, 8, 16, 3).fill(COLORS.marbleShade).stroke(LINE);
    g.roundRect(3, 0, 8, 16, 3).fill(COLORS.marbleShade).stroke(LINE);
    g.circle(0, -42, 9).fill(dome(COLORS.marbleLit, COLORS.marble, COLORS.seaLight)).stroke(LINE);
    g.poly([-9, -48, -6, -56, -2, -49, 0, -58, 2, -49, 6, -56, 9, -48]).fill(COLORS.gold).stroke(LINE);
    g.moveTo(18, -54).lineTo(18, 14).stroke({ width: 3.4, color: COLORS.ink, cap: 'round' });
    g.moveTo(18, -54).lineTo(18, 14).stroke({ width: 2, color: COLORS.gold, cap: 'round' });
    g.moveTo(11, -46).lineTo(11, -57).moveTo(25, -46).lineTo(25, -57).moveTo(11, -46).lineTo(25, -46)
      .stroke({ width: 2.2, color: COLORS.gold, cap: 'round' });
    g.circle(18, -55, 5).fill({ color: COLORS.seaLight, alpha: 0.6 });
  } else if (type === 'squelette') {
    g.ellipse(0, 0, 8.5, 6.5).fill(COLORS.marbleShade).stroke(LINE);
    g.circle(0, -1, 5.4).fill(COLORS.marbleLit).stroke(LINE);
    g.circle(-2, -1.5, 1.1).fill(COLORS.ink);
    g.circle(2, -1.5, 1.1).fill(COLORS.ink);
    // bouclier fissure et lance
    g.circle(-9, 1, 6).fill(shaded(BRONZE, BRONZE_SHADE)).stroke(LINE);
    g.moveTo(8, -10).lineTo(8, 12).stroke({ width: 2.2, color: WOOD, cap: 'round' });
    g.poly([8, -14, 10.5, -9, 5.5, -9]).fill(BRONZE_LIT).stroke({ ...LINE, width: 0.7 });
  } else if (type === 'minotaure') {
    // epaules massives de taureau
    g.ellipse(0, 2, 22, 16).fill(shaded(0x6b3f23, 0x3b1f10)).stroke({ ...LINE, width: 1.8 });
    g.roundRect(-16, -6, 32, 12, 4).fill(shaded(BRONZE_LIT, BRONZE_SHADE)).stroke(LINE);
    // tete bovine + grandes cornes d'ivoire
    g.circle(0, -4, 10.5).fill(dome(0x7c4a2a, 0x522e18, 0x2b160a)).stroke({ ...LINE, width: 1.5 });
    g.moveTo(-7, -9).quadraticCurveTo(-22, -20, -24, -4).stroke({ width: 4, color: COLORS.marbleLit, cap: 'round' });
    g.moveTo(7, -9).quadraticCurveTo(22, -20, 24, -4).stroke({ width: 4, color: COLORS.marbleLit, cap: 'round' });
    g.circle(0, -1, 3.2).stroke({ width: 1.6, color: COLORS.gold });
    // double hache (Labrys) en bronze
    g.moveTo(16, -18).lineTo(16, 18).stroke({ width: 3.2, color: WOOD, cap: 'round' });
    g.poly([16, -12, 27, -18, 25, -4, 16, -8]).fill(shaded(BRONZE_LIT, BRONZE_SHADE)).stroke(LINE);
    g.poly([16, -12, 5, -18, 7, -4, 16, -8]).fill(shaded(BRONZE_LIT, BRONZE_SHADE)).stroke(LINE);
  } else if (type === 'serpent_lerne') {
    // corps sinueux de vipere emeraude
    g.ellipse(0, 6, 15, 9).fill(shaded(0x3f8f4d, 0x1e4d2b)).stroke({ ...LINE, width: 1.5 });
    g.moveTo(-12, 6).quadraticCurveTo(0, -14, 10, -6).stroke({ width: 7, color: 0x2f7d42, cap: 'round' });
    g.moveTo(-12, 6).quadraticCurveTo(0, -14, 10, -6).stroke({ width: 1.4, color: COLORS.ink, cap: 'round' });
    // tete triangulaire + yeux dores + langue
    g.poly([4, -12, 16, -8, 12, -1, 3, -5]).fill(shaded(0x4ade80, 0x166534)).stroke(LINE);
    g.circle(11, -8, 1.6).fill(COLORS.gold);
    g.moveTo(16, -7).lineTo(22, -9).moveTo(16, -7).lineTo(21, -4).stroke({ width: 1.2, color: 0xef4444 });
  } else if (type === 'hydre_lerne') {
    // corps massif ecailleux dans le marais
    g.ellipse(0, 8, 28, 18).fill(shaded(0x2d7a47, 0x123822)).stroke({ ...LINE, width: 2 });
    g.ellipse(0, 10, 18, 10).fill({ color: 0x4ade80, alpha: 0.25 });
    // trois cous et trois tetes serpentines
    const heads = [
      { cx: -20, cy: -16, neckX: -12, neckY: -2 },
      { cx: 0, cy: -24, neckX: 0, neckY: -6 },
      { cx: 20, cy: -16, neckX: 12, neckY: -2 }
    ];
    for (const h of heads) {
      g.moveTo(h.neckX * 0.5, 4).quadraticCurveTo(h.neckX, h.neckY, h.cx, h.cy)
        .stroke({ width: 8.5, color: 0x1e5c34, cap: 'round' });
      g.moveTo(h.neckX * 0.5, 4).quadraticCurveTo(h.neckX, h.neckY, h.cx, h.cy)
        .stroke({ width: 1.4, color: COLORS.ink, cap: 'round' });
      // tete et crete venimeuse
      g.ellipse(h.cx, h.cy, 8.5, 6.5).fill(dome(0x4ade80, 0x227541, 0x11361f)).stroke({ ...LINE, width: 1.5 });
      g.poly([h.cx - 4, h.cy - 6, h.cx, h.cy - 12, h.cx + 4, h.cy - 6]).fill(COLORS.gold).stroke({ ...LINE, width: 0.8 });
      g.circle(h.cx - 2.6, h.cy - 1, 1.8).fill(0xfef08a);
      g.circle(h.cx + 2.6, h.cy - 1, 1.8).fill(0xfef08a);
    }
  }

  c.addChild(g);
  return c;
}

export function createEnemyEntity(spawn: ZoneEnemySpawn, mode: ViewMode): EnemyEntity {
  const arch = ENEMY_ARCHETYPES[spawn.type];
  const container = new Container();
  container.position.set(spawn.x, spawn.y);

  const shadowY = mode === 'side-view' ? (spawn.type === 'sentinelle_poseidon' ? 16 : 12) : 6;
  const shadow = new Graphics()
    .ellipse(2, shadowY, arch.radius * 0.9, arch.radius * 0.45)
    .fill({ color: COLORS.shadow, alpha: 0.28 });

  const telegraph = new Graphics();
  telegraph.visible = false;

  const shieldRing = new Graphics();
  if (spawn.type === 'sentinelle_poseidon') {
    shieldRing.ellipse(0, -18, 38, 46).fill({ color: COLORS.seaLight, alpha: 0.18 });
    shieldRing.ellipse(0, -18, 38, 46).stroke({ width: 2.5, color: 0x7dd3fc, alpha: 0.9 });
  }
  shieldRing.visible = spawn.type === 'sentinelle_poseidon';

  const kind = spriteKind(spawn.type, mode);
  let rigParts: { sprite: Sprite; flash: Sprite } | null = null;
  let body: Container;
  if (kind) {
    const frames = getEnemyFrames()!;
    const first = isMonstre(kind) ? frames.autres[kind].marche.bas[0] : kind === 'squelette' ? frames.squelette.marche.bas[0] : frames.minotaure.repos[0];
    const sprite = new Sprite(first);
    sprite.anchor.set(0.5, 1);
    sprite.y = RIG_FEET[kind];
    const flash = new Sprite(first);
    flash.anchor.set(0.5, 1);
    flash.y = RIG_FEET[kind];
    flash.blendMode = 'add';
    flash.visible = false;
    body = new Container();
    body.addChild(sprite, flash);
    const sc = RIG_SCALE[kind] ?? 1;
    sprite.scale.set(sc);
    flash.scale.set(sc);
    rigParts = { sprite, flash };
    shadow.clear().ellipse(1, RIG_FEET[kind] - 2, kind === 'minotaure' ? 34 : BOSS_KINDS.includes(kind) ? 30 : 13, kind === 'minotaure' ? 11 : BOSS_KINDS.includes(kind) ? 10 : 5).fill({ color: COLORS.shadow, alpha: 0.32 });
  } else {
    body = drawEnemyVisual(spawn.type, mode);
  }

  const barY = kind ? RIG_BAR_Y[kind] : spawn.type === 'sentinelle_poseidon' ? -72 : -arch.radius - 15;
  const barW = arch.isBoss ? 56 : 36;
  const hpBg = new Graphics()
    .roundRect(-barW / 2, barY, barW, 5, 2)
    .fill({ color: COLORS.ink, alpha: 0.85 })
    .stroke({ width: 1, color: COLORS.marbleShade });
  const hpFill = new Graphics();

  const label = new Text({
    text: `${arch.name} (N.${spawn.level})`,
    resolution: 3,
    style: new TextStyle({
      fontFamily: 'Outfit, sans-serif',
      fontSize: arch.isBoss ? 10 : 8.5,
      fontWeight: '700',
      fill: arch.isBoss ? COLORS.gold : COLORS.marbleLit,
      stroke: { color: COLORS.ink, width: 2.6, join: 'round' }
    })
  });
  label.anchor.set(0.5, 1);
  label.y = barY - 3;

  container.addChild(shadow, telegraph, body, shieldRing, hpBg, hpFill, label);

  const entity: EnemyEntity = {
    spawnId: spawn.id,
    type: spawn.type,
    level: spawn.level,
    name: arch.name,
    x: spawn.x,
    y: spawn.y,
    homeX: spawn.x,
    homeY: spawn.y,
    vx: 0,
    vy: 0,
    hp: arch.maxHp,
    maxHp: arch.maxHp,
    alive: true,
    respawnTimer: 0,
    respawnSeconds: spawn.respawnSeconds,
    patrolRadius: spawn.patrolRadius,
    patrolAngle: Math.random() * Math.PI * 2,
    state: 'patrol',
    stateTimer: 0,
    aimAngle: 0,
    dashVx: 0,
    dashVy: 0,
    dashHitDone: false,
    patternStep: 0,
    waveCooldown: 3.4,
    skyCooldown: 5.2,
    hitFlash: 0,
    stunTimer: 0,
    shielded: spawn.type === 'sentinelle_poseidon',
    container,
    body,
    hpFill,
    telegraph,
    shieldRing,
    barY
  };
  if (kind && rigParts) {
    entity.rig = { kind, ...rigParts, dir: 'bas', attackStart: -1, deathStart: -1, side: mode === 'side-view', hurtStart: -1, rageStart: -1, raged: false, prevFlash: 0, prevState: 'patrol', hide: [hpBg, hpFill, label, telegraph] };
  }

  redrawEnemyHp(entity);
  return entity;
}

export function redrawEnemyHp(enemy: EnemyEntity): void {
  const arch = ENEMY_ARCHETYPES[enemy.type];
  const barY = enemy.barY;
  const barW = arch.isBoss ? 56 : 36;
  const ratio = Math.max(0, enemy.hp / enemy.maxHp);
  enemy.hpFill.clear();
  if (ratio > 0) {
    const color = enemy.shielded ? COLORS.seaLight : arch.isBoss ? COLORS.gold : 0xdc2626;
    enemy.hpFill.roundRect(-barW / 2 + 1, barY + 1, (barW - 2) * ratio, 3, 1.5).fill({ color });
  }
}

export function updateEnemyVisual(enemy: EnemyEntity, time: number, mode: ViewMode): void {
  enemy.container.visible = enemy.alive;
  if (!enemy.alive) return;

  enemy.container.position.set(enemy.x, enemy.y);
  const arch = ENEMY_ARCHETYPES[enemy.type];

  if (enemy.rig) {
    animateRig(enemy, enemy.rig, time);
  } else if (arch.flying) {
    enemy.body.y = Math.sin(time * 6 + enemy.homeX) * 5;
  } else {
    const moving = Math.hypot(enemy.vx, enemy.vy) > 5;
    enemy.body.y = moving ? Math.abs(Math.sin(time * 12)) * -3 : Math.sin(time * 2.5) * 1;
  }

  if (mode === 'side-view' && Math.abs(enemy.vx) > 2) {
    enemy.body.scale.x = enemy.vx >= 0 ? 1 : -1;
  }

  if (!enemy.rig) enemy.body.tint = enemy.hitFlash > 0 ? 0xffc7c7 : enemy.stunTimer > 0 ? 0x93c5fd : 0xffffff;
  enemy.shieldRing.visible = enemy.shielded;
  if (enemy.shielded) enemy.shieldRing.alpha = 0.6 + Math.sin(time * 4) * 0.25;

  if (enemy.state === 'windup') {
    enemy.telegraph.visible = true;
    enemy.telegraph.clear();
    const pulse = 0.5 + 0.5 * Math.sin(time * 22);
    const a = enemy.aimAngle;
    const cx = Math.cos(a);
    const sy = Math.sin(a);
    const px = -sy;
    const py = cx;
    const step = enemy.patternStep;

    // On affiche les grandes zones au sol uniquement pour les charges lourdes et les grosses AoE de boss/elites
    if ((arch.attackStyle === 'charge' || arch.attackStyle === 'minotaur') && step === 0) {
      const len = arch.attackStyle === 'minotaur' ? 235 : 205;
      const halfW = arch.attackStyle === 'minotaur' ? 26 : 21;
      enemy.telegraph.poly([
        px * halfW, py * halfW,
        cx * len + px * halfW, sy * len + py * halfW,
        cx * len - px * halfW, sy * len - py * halfW,
        -px * halfW, -py * halfW
      ]).fill({ color: 0xef4444, alpha: 0.14 + pulse * 0.12 }).stroke({ width: 1.8, color: 0xf87171, alpha: 0.85 });
    } else if (
      (arch.attackStyle === 'minotaur' && step === 1) ||
      (arch.attackStyle === 'boss_burst' && step === 1) ||
      (arch.attackStyle === 'hydra' && step === 1) ||
      (arch.attackStyle === 'charge' && step === 1) ||
      (arch.attackStyle === 'fire_slam' && step === 1)
    ) {
      const r = arch.attackStyle === 'minotaur' ? 136 : arch.attackStyle === 'hydra' ? 124 : arch.attackStyle === 'boss_burst' ? 126 : arch.attackStyle === 'charge' ? 115 : 102;
      const col = arch.attackStyle === 'hydra' ? 0x22c55e : arch.attackStyle === 'minotaur' ? 0xdc2626 : 0xf97316;
      enemy.telegraph.circle(0, 0, r)
        .fill({ color: col, alpha: 0.12 + pulse * 0.1 })
        .stroke({ width: 2, color: col, alpha: 0.85 });
    } else {
      // Attaques classiques / projectiles : simple halo discret autour du monstre sans encombrer le sol
      const glowCol = arch.attackStyle === 'venom_spit' || arch.attackStyle === 'hydra' ? 0x4ade80 : arch.attackStyle === 'ranged_fan' ? 0x38bdf8 : 0xfacc15;
      enemy.telegraph.circle(0, 0, arch.radius + 5 + pulse * 4)
        .stroke({ width: 2, color: glowCol, alpha: 0.45 + pulse * 0.45 });
    }
  } else {
    enemy.telegraph.visible = false;
  }
}

// animation des ennemis en sprites : direction selon le deplacement, attaque pendant le coup
function animateRig(enemy: EnemyEntity, rig: EnemyRig, time: number): void {
  const frames = getEnemyFrames()!;
  if (rig.deathStart >= 0) {
    // revenu a la vie (reapparition) : on remet la barre et le nom
    rig.deathStart = -1;
    rig.raged = false;
    rig.rageStart = -1;
    rig.hide.forEach((c) => (c.visible = true));
    enemy.container.alpha = 1;
  }
  const moving = Math.hypot(enemy.vx, enemy.vy) > 5;
  if (moving) rig.dir = dirOf(enemy.vx, enemy.vy);
  if (rig.side) rig.dir = 'droite';
  if (enemy.state === 'windup' && rig.prevState !== 'windup') {
    rig.attackStart = time;
    rig.dir = dirOf(Math.cos(enemy.aimAngle), Math.sin(enemy.aimAngle));
  }
  rig.prevState = enemy.state;
  // nouveau coup recu (hitFlash vient d'etre remis a 0,15) : animation "touche"
  if (enemy.hitFlash > rig.prevFlash) rig.hurtStart = time;
  rig.prevFlash = enemy.hitFlash;
  if (rig.kind === 'minotaure' && !rig.raged && enemy.hp > 0 && enemy.hp < enemy.maxHp * 0.5) {
    rig.raged = true;
    rig.rageStart = time;
  }
  const hurtF = rig.hurtStart >= 0 ? Math.floor((time - rig.hurtStart) * HURT_FPS) : 99;
  if (hurtF >= 5) rig.hurtStart = -1;

  let tex = rig.sprite.texture;
  let drop = 0;
  if (isMonstre(rig.kind)) {
    // monstres P16 : pas d'images "touche", le clignotement blanc suffit ; la harpie bat des ailes meme a l'arret
    const m = frames.autres[rig.kind];
    const f = Math.floor((time - rig.attackStart) * MO_ATK_FPS);
    if (rig.attackStart >= 0 && f < 4) tex = m.attaque[rig.dir][f];
    else {
      rig.attackStart = -1;
      tex = m.marche[rig.dir][moving || rig.kind === 'harpie' ? Math.floor(time * MO_WALK_FPS) % 4 : 0];
    }
  } else if (rig.kind === 'squelette') {
    const f = Math.floor((time - rig.attackStart) * SQ_ATK_FPS);
    if (rig.attackStart >= 0 && f < 4) tex = frames.squelette.attaque[rig.dir][f];
    else {
      rig.attackStart = -1;
      if (hurtF < 5) tex = frames.squelette.touche[rig.dir][hurtF];
      else tex = frames.squelette.marche[rig.dir][moving ? Math.floor(time * SQ_WALK_FPS) % 4 : 0];
    }
  } else {
    // le minotaure frappe le sol vers le bas, quelle que soit sa direction
    const f = Math.floor((time - rig.attackStart) * MI_HIT_FPS);
    const rf = rig.rageStart >= 0 ? Math.floor((time - rig.rageStart) * MI_RAGE_FPS) : 99;
    // le rugissement (une seule fois) passe avant la frappe : il finit deja par un coup de hache au sol
    if (rf < frames.minotaure.enrage[rig.dir].length) {
      tex = frames.minotaure.enrage[rig.dir][rf];
      drop = MI_RAGE_DROP;
    } else if (rig.attackStart >= 0 && f < frames.minotaure.frappe.length) tex = frames.minotaure.frappe[f];
    else {
      rig.attackStart = -1;
      rig.rageStart = -1;
      if (hurtF < 5) tex = frames.minotaure.touche[rig.dir][hurtF];
      else tex = moving ? frames.minotaure.marche[rig.dir][Math.floor(time * MI_WALK_FPS) % 4] : frames.minotaure.repos[Math.floor(time * MI_IDLE_FPS) % 4];
    }
  }
  rig.sprite.texture = tex;
  rig.sprite.y = rig.flash.y = RIG_FEET[rig.kind] + drop;
  rig.sprite.tint = enemy.stunTimer > 0 ? 0x93c5fd : rig.raged ? MI_RAGE_TINT : 0xffffff;
  rig.flash.texture = tex;
  rig.flash.visible = enemy.hitFlash > 0 && Math.floor(time * 20) % 2 === 0;
}

// mort jouee en sprite (puis derniere image, puis disparition) ; false = ennemi vectoriel, a cacher tout de suite
export function startEnemyDeath(enemy: EnemyEntity, time: number): boolean {
  const rig = enemy.rig;
  if (!rig) return false;
  rig.deathStart = time;
  rig.flash.visible = false;
  rig.hide.forEach((c) => (c.visible = false));
  enemy.container.visible = true;
  return true;
}

export function updateEnemyDeath(enemy: EnemyEntity, time: number): void {
  const rig = enemy.rig;
  if (!rig || rig.deathStart < 0) return;
  const frames = getEnemyFrames()!;
  const mo = isMonstre(rig.kind) ? frames.autres[rig.kind] : null;
  const list = mo ? (rig.side && mo.sideMort ? mo.sideMort : mo.mort) : rig.kind === 'squelette' ? frames.squelette.mort : frames.minotaure.mort;
  const fps = mo ? MO_DEATH_FPS : rig.kind === 'squelette' ? SQ_DEATH_FPS : MI_DEATH_FPS;
  const t = time - rig.deathStart;
  rig.sprite.texture = list[Math.min(list.length - 1, Math.floor(t * fps))];
  rig.sprite.y = RIG_FEET[rig.kind];
  rig.sprite.tint = 0xffffff;
  enemy.container.position.set(enemy.x, enemy.y);
  // derniere image gardee un moment, puis le corps s'efface
  const hold = list.length / fps + 1.2;
  enemy.container.alpha = t > hold ? Math.max(0, 1 - (t - hold) * 2) : 1;
  if (t > hold + 0.5) {
    enemy.container.visible = false;
    enemy.container.alpha = 1;
  }
}
