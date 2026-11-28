import { Container, Graphics, Sprite, Text, TextStyle } from 'pixi.js';
import { getNpcFrames } from '../assets/mythosPnj';
import { NPCS, NpcDef } from '../data/story';
import type { NpcQuestBadge } from '../state/gameState';
import { BRONZE, BRONZE_LIT, BRONZE_SHADE, LEATHER, LINE, LINEN, LINEN_SHADE, SKIN, WOOD, darker, dome, lighter, shaded } from '../hero/look';
import { COLORS } from '../scenes/palette';

export interface NpcSprite {
  npcId: string;
  x: number;
  y: number;
  container: Container;
  setBadge: (badge: NpcQuestBadge) => void;
  update: (time: number, nearPlayer: boolean, playerX?: number, playerY?: number) => void;
}

function makeNameLabel(name: string, role: string, lift = 0): Container {
  const wrap = new Container();
  const title = new Text({
    text: name,
    resolution: 3,
    style: new TextStyle({
      fontFamily: 'Cinzel, serif',
      fontSize: 10.5,
      fontWeight: '700',
      fill: COLORS.marbleLit,
      stroke: { color: COLORS.ink, width: 3, join: 'round' }
    })
  });
  title.anchor.set(0.5, 1);
  title.y = -21 - lift;

  const sub = new Text({
    text: role,
    resolution: 3,
    style: new TextStyle({
      fontFamily: 'Outfit, sans-serif',
      fontSize: 8,
      fontWeight: '600',
      fill: COLORS.gold,
      stroke: { color: COLORS.ink, width: 2.4, join: 'round' }
    })
  });
  sub.anchor.set(0.5, 1);
  sub.y = -11 - lift;

  wrap.addChild(title, sub);
  return wrap;
}

function drawNpcBody(look: NpcDef['look']): Container {
  const body = new Container();
  const g = new Graphics();

  if (look === 'prometheus') {
    g.circle(0, 0, 22).fill({ color: COLORS.gold, alpha: 0.16 });
    g.circle(0, 0, 14).fill({ color: 0xf97316, alpha: 0.25 });
    g.ellipse(0, 0, 9, 11).fill(shaded(0xffe7a3, 0xd97706)).stroke({ ...LINE, color: 0x9a3412 });
    g.circle(0, -1, 5.5).fill(dome(0xfffbeb, COLORS.gold, 0xd97706)).stroke({ ...LINE, color: 0x9a3412 });
    g.circle(-11, 5, 3).stroke({ width: 1.5, color: BRONZE_SHADE });
    g.circle(11, 5, 3).stroke({ width: 1.5, color: BRONZE_SHADE });
    body.addChild(g);
    return body;
  }

  const cloakColor =
    look === 'messenger' ? COLORS.tile :
    look === 'smith' ? LEATHER :
    look === 'healer' ? COLORS.olive :
    look === 'merchant' ? COLORS.bronze :
    look === 'citizen' ? 0x64748b :
    COLORS.seaDeep;

  g.ellipse(-1, 2, 10.5, 9).fill(shaded(lighter(cloakColor, 0.2), darker(cloakColor, 0.35))).stroke(LINE);
  g.ellipse(0, 0, 8.5, 6.2).fill(shaded(look === 'smith' ? BRONZE : LINEN, look === 'smith' ? BRONZE_SHADE : LINEN_SHADE)).stroke(LINE);

  if (look === 'messenger') {
    g.moveTo(8, 3).lineTo(13, -4).stroke({ width: 2.2, color: WOOD, cap: 'round' });
    g.circle(13.5, -5.5, 4.5).fill({ color: 0xf97316, alpha: 0.65 });
    g.circle(13.5, -5.5, 2.3).fill({ color: 0xfff3c4 });
  } else if (look === 'smith') {
    g.moveTo(7, 2).lineTo(13, -3).stroke({ width: 2, color: WOOD, cap: 'round' });
    g.rect(10.5, -6.5, 5.5, 3.6).fill(shaded(BRONZE_LIT, BRONZE_SHADE)).stroke({ ...LINE, width: 0.7 });
  } else if (look === 'healer') {
    g.ellipse(9.5, 2, 3.2, 4.2).fill(shaded(COLORS.gold, BRONZE_SHADE)).stroke({ ...LINE, width: 0.7 });
  } else if (look === 'merchant') {
    g.circle(9.5, 2, 3.8).fill(COLORS.gold).stroke({ ...LINE, width: 0.7 });
    g.circle(6, 5, 2.5).fill(COLORS.tile).stroke({ ...LINE, width: 0.6 });
  } else if (look === 'guard') {
    g.moveTo(9, -11).lineTo(9, 10).stroke({ width: 2, color: WOOD, cap: 'round' });
    g.poly([9, -15, 11.2, -10.5, 6.8, -10.5]).fill(BRONZE_LIT).stroke({ ...LINE, width: 0.7 });
    g.circle(-9, 1, 6).fill(shaded(BRONZE_LIT, BRONZE)).stroke(LINE);
  }

  if (look === 'guard') {
    g.circle(0, 0, 5.2).fill(dome(BRONZE_LIT, BRONZE, BRONZE_SHADE)).stroke(LINE);
    g.ellipse(0, -1, 1.8, 6.5).fill(COLORS.tile).stroke({ ...LINE, width: 0.6 });
  } else {
    g.circle(0, 0, 5.2).fill(dome(0xf3c79e, SKIN, 0xa8714c)).stroke(LINE);
    const hair = look === 'messenger' ? 0x4b5563 : look === 'citizen' ? 0xd1d5db : 0x261c17;
    g.arc(0, 0, 5.2, Math.PI * 0.9, Math.PI * 2.1).fill(hair);
    if (look === 'healer') g.circle(0, 0, 5.4).stroke({ width: 1.3, color: COLORS.olive });
    if (look === 'merchant') g.circle(0, 0, 5.4).stroke({ width: 1.3, color: COLORS.gold });
  }

  body.addChild(g);
  return body;
}

export function createNpcSprite(npcId: string, x: number, y: number, viewMode?: string): NpcSprite {
  const def = NPCS[npcId];
  const frames = getNpcFrames(npcId);
  const side = viewMode === 'side-view';
  const feetY = frames ? (side ? 16 : 12) : 0; // pieds sous le centre de la boite
  // le sprite (~46 px) est plus haut que le vectoriel ; en vue de cote (camera zoomee) etiquette reduite
  const sideLabel = frames !== null && side;
  const lift = frames && !side ? 29 : 0;
  const badgeBase = sideLabel ? -62 : -43 - lift;
  const container = new Container();
  container.position.set(x, y);

  const shadow = frames
    ? new Graphics().ellipse(0, feetY - 1, 12, 4).fill({ color: COLORS.shadow, alpha: 0.3 })
    : new Graphics().ellipse(3, 4, 12, 9).fill({ color: COLORS.shadow, alpha: 0.24 });
  const talkRing = new Graphics();
  if (frames) {
    // anneau de dialogue au sol, autour des pieds
    talkRing.ellipse(0, 0, 19, 7).stroke({ width: 1.6, color: COLORS.gold, alpha: 0.8 });
    talkRing.y = feetY - 1;
  } else {
    talkRing.circle(0, 0, 20).stroke({ width: 1.6, color: COLORS.gold, alpha: 0.7 });
  }
  talkRing.visible = false;

  let body: Container;
  let pix: Sprite | null = null;
  let halo: Graphics | null = null;
  if (frames) {
    body = new Container();
    pix = new Sprite(frames[0]);
    pix.anchor.set(0.5, 1);
    pix.y = feetY;
    if (def.look === 'prometheus') {
      // halo doux de l'echo (derriere le sprite)
      halo = new Graphics()
        .circle(0, 0, 26).fill({ color: COLORS.gold, alpha: 0.14 })
        .circle(0, 0, 17).fill({ color: 0xf97316, alpha: 0.16 });
      halo.y = feetY - 22;
      body.addChild(halo);
    }
    body.addChild(pix);
  } else {
    body = drawNpcBody(def.look);
  }
  let curDir = -1;
  const label = makeNameLabel(def.name, def.role, lift);
  if (sideLabel) {
    label.scale.set(0.6);
    label.y = -28;
  }

  const badgeWrap = new Container();
  badgeWrap.y = badgeBase;
  if (sideLabel) badgeWrap.scale.set(0.7);
  const badgeBg = new Graphics();
  const badgeText = new Text({
    text: '!',
    resolution: 3,
    style: new TextStyle({
      fontFamily: 'Cinzel, serif',
      fontSize: 15,
      fontWeight: '900',
      fill: COLORS.gold,
      stroke: { color: COLORS.ink, width: 3.5, join: 'round' }
    })
  });
  badgeText.anchor.set(0.5, 0.5);
  badgeWrap.addChild(badgeBg, badgeText);
  badgeWrap.visible = false;

  container.addChild(shadow, talkRing, body, label, badgeWrap);

  return {
    npcId,
    x,
    y,
    container,
    setBadge: (badge) => {
      if (!badge) {
        badgeWrap.visible = false;
        return;
      }
      badgeWrap.visible = true;
      badgeBg.clear();
      if (badge === 'turnin') {
        badgeText.text = '?';
        badgeText.style.fill = COLORS.gold;
        badgeBg.circle(0, 0, 10).fill({ color: COLORS.ink, alpha: 0.85 }).stroke({ width: 1.5, color: COLORS.gold });
      } else if (badge === 'main_available') {
        badgeText.text = '!';
        badgeText.style.fill = COLORS.gold;
        badgeBg.circle(0, 0, 10).fill({ color: COLORS.ink, alpha: 0.85 }).stroke({ width: 1.5, color: COLORS.gold });
      } else if (badge === 'side_available') {
        badgeText.text = '!';
        badgeText.style.fill = COLORS.sky;
        badgeBg.circle(0, 0, 10).fill({ color: COLORS.ink, alpha: 0.85 }).stroke({ width: 1.5, color: COLORS.sky });
      } else {
        badgeText.text = '?';
        badgeText.style.fill = COLORS.marbleShade;
        badgeBg.circle(0, 0, 9).fill({ color: COLORS.ink, alpha: 0.65 }).stroke({ width: 1, color: COLORS.marbleShade });
      }
    },
    update: (time, nearPlayer, playerX, playerY) => {
      if (pix && frames) {
        // ordre des cases : 0 S, 1 SO, 2 O, 3 NO, 4 N, 5 NE, 6 E, 7 SE
        let dir = 0;
        const dx = (playerX ?? x) - x;
        const dy = (playerY ?? y) - y;
        if (side) {
          dir = playerX === undefined ? (curDir >= 0 ? curDir : 6) : dx < 0 ? 2 : 6;
        } else if (playerX !== undefined && (nearPlayer || Math.hypot(dx, dy) < 110)) {
          const a = Math.atan2(dx, dy); // 0 = vers le bas, + = vers la droite
          const idx = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; // 0 S, 1 SE, 2 E, 3 NE, 4 N, 5 NO, 6 O, 7 SO
          dir = [0, 7, 6, 5, 4, 3, 2, 1][idx];
        }
        if (dir !== curDir) {
          curDir = dir;
          pix.texture = frames[dir];
        }
        // respiration : 1 px de rebond lent, sans flou
        body.y = Math.sin(time * 1.8 + x * 0.05) > 0.4 ? -1 : 0;
        if (def.look === 'prometheus') {
          pix.alpha = 0.84 + Math.sin(time * 4.5) * 0.12;
          if (halo) {
            halo.alpha = 0.7 + Math.sin(time * 2.2) * 0.3;
            halo.scale.set(1 + Math.sin(time * 2.2) * 0.06);
          }
        }
      } else {
        const breath = Math.sin(time * 2.6 + x * 0.05);
        body.scale.set(1 + breath * 0.025);
        if (def.look === 'prometheus') {
          body.alpha = 0.82 + Math.sin(time * 4.5) * 0.14;
          body.y = Math.sin(time * 3) * 3;
        }
      }
      badgeWrap.y = badgeBase + Math.sin(time * 4.2) * (sideLabel ? 2 : 3.5);
      talkRing.visible = nearPlayer;
      if (nearPlayer) talkRing.scale.set(1 + Math.sin(time * 5) * 0.08);
    }
  };
}
