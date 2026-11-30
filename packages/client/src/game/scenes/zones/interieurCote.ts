// interieur en vue de cote (taverne...) : mur du fond, sol, meubles sur 4 plans, rambarde de mezzanine
// profondeur : le mur defile moins vite que le heros (FW), chaque ligne du sol glisse entre la vitesse du mur
// (pres du mur) et celle du heros (sous ses pieds), les meubles suivent la ligne de sol ou ils sont poses.
// A l'etage tout est fixe (pas de decalage), sinon le plancher glisserait sous les pieds du heros.
import { Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import type { Scene } from '..';
import type { View } from '../../camera';
import { INTERIEUR_PLANS, interieurTexture } from '../../assets/mythos';

const FW_DEFAUT = 0.68;

export function createInterieurCoteScene(piece: string): Scene {
  const plan = INTERIEUR_PLANS[piece];
  const C = plan.cfg;
  const FW = (C as { FW?: number }).FW ?? FW_DEFAUT;   // vitesse du mur par rapport au heros (propre a chaque piece)
  const back = new Container();
  const front = new Container();
  const world = new Container();
  const frontWorld = new Container();
  back.addChild(world);
  front.addChild(frontWorld);

  const wall = new Sprite(interieurTexture(`${piece}/mur`));
  world.addChild(wall);

  // lueur du feu (disques empiles en mode additif) et braises qui montent
  const glow = new Graphics();
  if (C.FIRE) {
    for (let r = 110; r > 0; r -= 10) glow.circle(C.FIRE[0], C.FIRE[1], r).fill({ color: 0xff8c28, alpha: 0.025 });
    glow.blendMode = 'add';
    world.addChild(glow);
  }
  const embers = C.EMB
    ? Array.from({ length: 14 }, () => {
        const g = new Graphics().rect(0, 0, 1, 1).fill(0xffaa3c);
        g.blendMode = 'add';
        world.addChild(g);
        return { g, x: C.EMB![0] + Math.random() * (C.EMB![1] - C.EMB![0]), y: C.EMB![2] - Math.random() * 70, v: 12 + Math.random() * 14, p: Math.random() * 6 };
      })
    : [];

  // sol : une image d'un pixel de haut par ligne, chacune avec sa propre vitesse
  const solTex = interieurTexture(`${piece}/sol`);
  const rows: { s: Sprite; y: number }[] = [];
  for (let y = C.WALL; y < C.RH; y++) {
    const s = new Sprite(new Texture({ source: solTex.source, frame: new Rectangle(0, y, solTex.width, 1) }));
    s.y = y;
    world.addChild(s);
    rows.push({ s, y });
  }

  // meubles : l'etage d'abord, puis le rez-de-chaussee du fond vers l'avant
  const meubles = [...plan.meubles].sort((a, b) => (a.up === b.up ? a.b - b.b : a.up ? -1 : 1)).map((o) => {
    const c = new Container();
    c.addChild(new Graphics().ellipse(o.x + o.w / 2, o.b, o.w / 2 + 2, 2.5).fill({ color: 0x140a06, alpha: 0.35 }));
    const sp = new Sprite(interieurTexture(`${piece}/meubles/${o.k}`));
    sp.position.set(o.x, o.b - o.h);
    c.addChild(sp);
    world.addChild(c);
    return { c, o };
  });

  // rambarde de la mezzanine : devant les acteurs (couche front)
  const rail = C.MEZZ ? new Sprite(interieurTexture(`${piece}/rambarde`)) : null;
  if (rail) frontWorld.addChild(rail);

  let last = 0;
  return {
    back,
    front,
    update: (view: View, time: number) => {
      const dt = Math.min(0.05, Math.max(0, time - last));
      last = time;
      const up = C.MEZZ && view.y + view.height / 2 < ((C.HM ?? 0) + C.WALL) / 2 + 20;
      const fac = (y: number, isUp: boolean) =>
        up ? 1 : isUp ? FW : FW + (1 - FW) * Math.max(0, Math.min(1, (y - C.WALL) / (C.HG - C.WALL)));
      const off = (f: number) => Math.round(view.x * (1 - f));
      for (const layer of [world, frontWorld]) {
        layer.scale.set(view.zoom);
        layer.position.set(Math.round(-view.x * view.zoom), Math.round(-view.y * view.zoom));
      }
      const fw = up ? 1 : FW;
      wall.x = off(fw);
      glow.x = off(fw);
      glow.alpha = 0.75 + 0.15 * Math.sin(time * 9) + 0.1 * Math.sin(time * 23);
      for (const e of embers) {
        e.y -= e.v * dt;
        e.x += Math.sin(time * 2.5 + e.p) * 0.15;
        if (e.y < C.EMB![2] - 75) {
          e.y = C.EMB![2];
          e.x = C.EMB![0] + Math.random() * (C.EMB![1] - C.EMB![0]);
        }
        e.g.position.set(Math.round(e.x) + off(fw), Math.round(e.y));
        e.g.alpha = Math.max(0, (e.y - (C.EMB![2] - 75)) / 76);
      }
      for (const r of rows) r.s.x = off(fac(r.y, false));
      for (const m of meubles) m.c.x = off(fac(m.o.b, m.o.up));
      if (rail) rail.x = off(fw);
    }
  };
}
