// Panthéon (zone temple_dieux), vue de cote.
// Les 6 colonnes des dieux sont posees sur un arc de cercle (salle ronde) : celles du bord sont plus petites,
// plus sombres, plus haut sur le sol et defilent presque comme le mur ; celles du centre sont devant.
// Decalage de profondeur centre sur chaque objet : quand le heros est devant une colonne, elle est
// exactement a sa place (l'interaction "E" tombe juste).
// Devant la colonne la plus proche : l'hologramme du dieu. Sur le dieu actif : un rayon de lumiere.
import { Container, Graphics, Sprite } from 'pixi.js';
import { GODS_LORE } from '@greek-myth/shared';
import type { GodAffinity } from '@greek-myth/shared';
import type { Scene } from '..';
import type { View } from '../../camera';
import { TEMPLE_PLAN, templeTexture } from '../../assets/temple';

const FW = 0.72; // vitesse du mur (le plus loin)
const hex = (c: string) => parseInt(c.slice(1), 16);
// couleur du dieu eclaircie (teinte de l'hologramme)
const light = (c: string) => {
  const n = hex(c);
  const mix = (v: number) => Math.round(v + (255 - v) * 0.45);
  return (mix((n >> 16) & 255) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255);
};

interface ColumnView {
  god: GodAffinity;
  x: number;
  f: number; // vitesse de defilement (FW au fond -> 1 devant)
  c: Container;
  holo: Sprite;
  beam: Graphics; // bande holographique derriere le dieu
  ray: Graphics; // rayon du dieu actif
  holoY: number;
  focus: number; // 0..1 (fondu de l'hologramme)
  flash: number; // eclat apres une offrande / un choix
}

export function createTempleScene(): Scene {
  const P = TEMPLE_PLAN;
  const back = new Container();
  const front = new Container();
  const world = new Container();
  const frontWorld = new Container();
  back.addChild(world);
  front.addChild(frontWorld);

  const wall = new Sprite(templeTexture('fond'));
  world.addChild(wall);

  // rayon qui tombe de l'oculus (lumiere du mur, mode additif)
  const oculus = new Graphics();
  for (let i = 0; i < 6; i++) {
    const w = 18 + i * 9;
    oculus.poly([P.W / 2 - 14, 0, P.W / 2 + 14, 0, P.W / 2 + w, P.SOL, P.W / 2 - w, P.SOL]).fill({ color: 0xfff1c2, alpha: 0.025 });
  }
  oculus.blendMode = 'add';
  world.addChild(oculus);

  // decor du fond de la salle (porte de sortie, vase, brasero) : sur la ligne des heros
  for (const d of P.decor) {
    const s = new Sprite(templeTexture(d.k));
    s.anchor.set(0, 1);
    s.position.set(d.x, d.b);
    world.addChild(s);
  }
  const brasero = P.decor.find((d) => d.k === 'brasero');
  const fireGlow = new Graphics();
  if (brasero) {
    const t = templeTexture('brasero');
    for (let r = 34; r > 0; r -= 6) fireGlow.circle(brasero.x + t.width / 2, brasero.b - t.height + 6, r).fill({ color: 0xff9a3c, alpha: 0.05 });
    fireGlow.blendMode = 'add';
    world.addChild(fireGlow);
  }

  // colonnes : du fond vers l'avant
  const cols: ColumnView[] = [...P.colonnes]
    .sort((a, b) => a.prof - b.prof)
    .map((k) => {
      const lore = GODS_LORE[k.dieu];
      const col = hex(lore.color);
      const c = new Container();
      const ray = new Graphics();
      ray.poly([k.x - 6, -40, k.x + 6, -40, k.x + k.w * 0.9, k.base, k.x - k.w * 0.9, k.base]).fill({ color: light(lore.color), alpha: 0.22 });
      ray.blendMode = 'add';
      ray.alpha = 0;
      const pied = new Graphics().ellipse(k.x, k.base, k.w * 0.7, 2.5).fill({ color: 0x140a06, alpha: 0.3 });
      const sprite = new Sprite(templeTexture(`colonne_${k.dieu.toLowerCase()}`));
      sprite.anchor.set(0.5, 1);
      sprite.position.set(k.x, k.base);
      const beam = new Graphics();
      const holoTex = templeTexture(`holo_${k.dieu.toLowerCase()}`);
      const bw = holoTex.width * 0.8;
      const holoY = k.base - k.h * 0.3;
      for (let i = 0; i < 4; i++) beam.rect(k.x - bw / 2 + i * 3, holoY - holoTex.height - 10, bw - i * 6, holoTex.height + 14).fill({ color: col, alpha: 0.06 });
      for (let y = holoY - holoTex.height - 10; y < holoY + 4; y += 3) beam.rect(k.x - bw / 2, y, bw, 1).fill({ color: 0xffffff, alpha: 0.05 });
      beam.blendMode = 'add';
      beam.alpha = 0;
      const holo = new Sprite(holoTex);
      holo.anchor.set(0.5, 1);
      holo.position.set(k.x, holoY);
      holo.tint = light(lore.color);
      holo.alpha = 0;
      c.addChild(ray, pied, sprite, beam, holo);
      world.addChild(c);
      return { god: k.dieu, x: k.x, f: FW + (1 - FW) * k.prof, c, holo, beam, ray, holoY, focus: 0, flash: 0 };
    });

  // portail vers l'Agora, au centre de la salle : le meme que sur l'Agora (4 images en boucle)
  const gateFrames = [1, 2, 3, 4].map((i) => templeTexture(`portail_${i}`));
  const gateHalo = new Graphics();
  for (let r = 40; r > 0; r -= 7) gateHalo.ellipse(P.portail.x, P.portail.b - 40, r * 0.7, r).fill({ color: 0x9fd8ff, alpha: 0.05 });
  gateHalo.blendMode = 'add';
  const gate = new Sprite(gateFrames[0]);
  gate.anchor.set(0.5, 1);
  gate.position.set(P.portail.x, P.portail.b);
  world.addChild(gateHalo, gate);

  // autel d'offrande (allume quand le heros a un dieu)
  const autel = new Sprite(templeTexture('autel_eteint'));
  autel.anchor.set(0.5, 1);
  autel.position.set(P.autel.x, P.autel.b);
  world.addChild(autel);

  // frise de mosaique : bord avant du sol, devant les pieds du heros
  const frise = new Sprite(templeTexture('frise'));
  frise.position.set(0, P.SOL);
  frontWorld.addChild(frise);

  // poussiere doree dans la lumiere
  const motes = Array.from({ length: 16 }, (_, i) => {
    const g = new Graphics().rect(0, 0, 1, 1).fill(i % 3 === 0 ? 0xffffff : 0xffe08a);
    g.blendMode = 'add';
    frontWorld.addChild(g);
    return g;
  });

  let focusGod: string | null = null;
  let activeGod: GodAffinity | null = null;
  let last = 0;

  return {
    back,
    front,
    setFocus: (key) => { focusGod = key; },
    setActiveGod: (god) => {
      activeGod = god;
      autel.texture = templeTexture(god ? 'autel_allume' : 'autel_eteint');
    },
    pulse: (god) => {
      const c = cols.find((k) => k.god === god);
      if (c) c.flash = 1;
    },
    update: (view: View, time: number) => {
      const dt = Math.min(0.05, Math.max(0, time - last));
      last = time;
      for (const layer of [world, frontWorld]) {
        layer.scale.set(view.zoom);
        layer.position.set(Math.round(-view.x * view.zoom), Math.round(-view.y * view.zoom));
      }
      // decalage de profondeur : nul quand la camera est centree sur l'objet
      const cam = view.x + view.width / 2;
      const off = (x: number, f: number) => Math.round((cam - x) * (1 - f));
      wall.x = off(P.W / 2, FW);
      oculus.x = wall.x;
      oculus.alpha = 0.85 + Math.sin(time * 0.7) * 0.15;
      gate.texture = gateFrames[Math.floor(time * 6) % 4];
      gateHalo.alpha = 0.7 + Math.sin(time * 2) * 0.3;
      fireGlow.alpha = 0.75 + 0.15 * Math.sin(time * 9) + 0.1 * Math.sin(time * 23);
      for (const k of cols) {
        k.c.x = off(k.x, k.f);
        const target = focusGod === k.god ? 1 : 0;
        k.focus += (target - k.focus) * Math.min(1, dt * 5);
        k.flash = Math.max(0, k.flash - dt * 0.9);
        const flicker = 0.9 + 0.1 * Math.sin(time * 17 + k.x) * Math.sin(time * 5.3);
        const a = Math.max(k.focus, k.flash);
        k.holo.alpha = a * 0.72 * flicker;
        k.holo.y = k.holoY + Math.round(Math.sin(time * 1.6 + k.x) * 1.5);
        k.holo.x = k.x + (Math.random() < 0.012 * a ? (Math.random() < 0.5 ? -1 : 1) : 0); // petit saut d'image
        k.beam.alpha = a;
        k.ray.alpha = (activeGod === k.god ? 0.75 + 0.25 * Math.sin(time * 2) : 0) + k.flash;
      }
      motes.forEach((m, i) => {
        m.position.set(Math.round(P.W / 2 - 50 + ((i * 37 + time * 6) % 100)), Math.round(((i * 53 + time * (8 + (i % 4))) % P.SOL)));
        m.alpha = 0.3 + Math.sin(time * 2.2 + i) * 0.3;
      });
    }
  };
}
