// Systeme divin : affinite avec chaque dieu, niveau de divinite du dieu actif,
// offrandes et changement de dieu au temple des dieux (zone temple_dieux).
// Le dieu ne se choisit plus a la creation : on gagne d'abord son affinite.
import { GODS_LORE } from '@greek-myth/shared';
import type { GodAffinity } from '@greek-myth/shared';

export const ALL_GODS = Object.keys(GODS_LORE) as GodAffinity[];

// points d'affinite pour atteindre les niveaux 1 a 5 (niveau 1 = le dieu accepte le heros)
export const DIVINE_LEVEL_THRESHOLDS = [30, 80, 150, 250, 400];
export const MAX_DIVINE_LEVEL = DIVINE_LEVEL_THRESHOLDS.length;
// niveau minimum pour chaque pouvoir
export const LEVEL_DIVINE_POWER = 3; // pouvoir divin (clic droit)
export const LEVEL_ACTIVE_1 = 4; // 1re competence active de l'arbre du dieu
export const LEVEL_ACTIVE_2 = 5; // 2e competence active de l'arbre du dieu

export const OFFERING_COST = 10; // drachmes par offrande
export const OFFERING_POINTS = 5; // affinite gagnee par offrande
export const OFFERING_DAILY_CAP = 50; // affinite max gagnee par les offrandes chaque jour
export const CHANGE_GOD_COST = 50; // drachmes pour changer de dieu (le premier choix est gratuit)
export const LEGACY_GOD_AFFINITY = DIVINE_LEVEL_THRESHOLDS[LEVEL_DIVINE_POWER - 1]; // anciens personnages : niveau 3

export interface DivineState {
  god: GodAffinity | null;
  godAffinity?: Partial<Record<GodAffinity, number>>;
  offeringDay?: { day: string; points: number };
  gold: number;
}

export const affinityOf = (s: DivineState, god: GodAffinity) => s.godAffinity?.[god] ?? 0;

export function divineLevelFromAffinity(points: number): number {
  let lvl = 0;
  for (const t of DIVINE_LEVEL_THRESHOLDS) if (points >= t) lvl++;
  return lvl;
}

// niveau de divinite du dieu actif (0 = pas de dieu)
export function divineLevel(s: DivineState): number {
  return s.god ? divineLevelFromAffinity(affinityOf(s, s.god)) : 0;
}

// progression vers le niveau suivant : [points dans le niveau, points necessaires] (null = niveau max)
export function nextLevelProgress(points: number): { from: number; to: number } | null {
  const lvl = divineLevelFromAffinity(points);
  if (lvl >= MAX_DIVINE_LEVEL) return null;
  return { from: lvl === 0 ? 0 : DIVINE_LEVEL_THRESHOLDS[lvl - 1], to: DIVINE_LEVEL_THRESHOLDS[lvl] };
}

const today = () => new Date().toISOString().slice(0, 10);

export function offeringPointsLeftToday(s: DivineState): number {
  const used = s.offeringDay?.day === today() ? s.offeringDay.points : 0;
  return Math.max(0, OFFERING_DAILY_CAP - used);
}

export type DivineResult = { ok: true; message: string } | { ok: false; message: string };

export function makeOffering(s: DivineState, god: GodAffinity): DivineResult {
  if (s.gold < OFFERING_COST) return { ok: false, message: `Il faut ${OFFERING_COST} drachmes pour une offrande.` };
  const left = offeringPointsLeftToday(s);
  if (left <= 0) return { ok: false, message: "Les dieux ont assez reçu aujourd'hui. Revenez demain." };
  const before = divineLevelFromAffinity(affinityOf(s, god));
  const gain = Math.min(OFFERING_POINTS, left);
  s.gold -= OFFERING_COST;
  s.godAffinity = { ...(s.godAffinity ?? {}), [god]: affinityOf(s, god) + gain };
  const used = s.offeringDay?.day === today() ? s.offeringDay.points : 0;
  s.offeringDay = { day: today(), points: used + gain };
  const after = divineLevelFromAffinity(affinityOf(s, god));
  const name = GODS_LORE[god].name;
  if (after > before && after === 1 && s.god !== god) return { ok: true, message: `${name} accepte désormais de vous bénir !` };
  if (after > before && s.god === god) return { ok: true, message: `Niveau de divinité ${after} atteint avec ${name} !` };
  return { ok: true, message: `Offrande acceptée par ${name} (+${gain} affinité).` };
}

export function canChooseGod(s: DivineState, god: GodAffinity): DivineResult {
  if (s.god === god) return { ok: false, message: 'Ce dieu est déjà votre protecteur.' };
  if (divineLevelFromAffinity(affinityOf(s, god)) < 1) {
    return { ok: false, message: `${GODS_LORE[god].name} ne vous connaît pas encore (${DIVINE_LEVEL_THRESHOLDS[0]} affinité requise).` };
  }
  if (s.god && s.gold < CHANGE_GOD_COST) return { ok: false, message: `Changer de dieu coûte ${CHANGE_GOD_COST} drachmes.` };
  return { ok: true, message: '' };
}

export function chooseGod(s: DivineState, god: GodAffinity): DivineResult {
  const check = canChooseGod(s, god);
  if (!check.ok) return check;
  if (s.god) s.gold -= CHANGE_GOD_COST;
  s.god = god;
  return { ok: true, message: `${GODS_LORE[god].name} est désormais votre dieu protecteur.` };
}

// anciennes sauvegardes (dieu choisi a la creation) : on garde le dieu, au niveau 3
export function migrateLegacyGod(s: DivineState): void {
  if (s.god === undefined) s.god = null;
  if (s.god && !s.godAffinity) s.godAffinity = { [s.god]: LEGACY_GOD_AFFINITY };
  if (!s.godAffinity) s.godAffinity = {};
}

// bonus passifs : la valeur affichee dans GODS_LORE est atteinte au niveau 5
export interface DivinePassives {
  speedPct: number;
  damageReduction: number;
  attackPct: number;
  parryChance: number;
  rangePct: number;
}

export function divinePassives(s: DivineState): DivinePassives {
  const p: DivinePassives = { speedPct: 0, damageReduction: 0, attackPct: 0, parryChance: 0, rangePct: 0 };
  const f = divineLevel(s) / MAX_DIVINE_LEVEL;
  if (!s.god || f === 0) return p;
  if (s.god === 'ZEUS') p.speedPct = 0.15 * f;
  if (s.god === 'POSEIDON') p.damageReduction = 0.2 * f;
  if (s.god === 'HADES') p.attackPct = 0.1 * f;
  if (s.god === 'ATHENA') p.parryChance = 0.15 * f;
  if (s.god === 'ARES') p.attackPct = 0.25 * f;
  if (s.god === 'APOLLO') p.rangePct = 0.15 * f;
  return p;
}

// texte du passif au niveau donne (pour l'interface)
export function passiveLabel(god: GodAffinity, level: number): string {
  const f = level / MAX_DIVINE_LEVEL;
  const pct = (v: number) => `+${Math.round(v * 100)}%`;
  switch (god) {
    case 'ZEUS': return `${pct(0.15 * f)} vitesse`;
    case 'POSEIDON': return `${pct(0.2 * f)} résistance`;
    case 'HADES': return `${pct(0.1 * f)} attaque`;
    case 'ATHENA': return `${pct(0.15 * f)} parade`;
    case 'ARES': return `${pct(0.25 * f)} attaque`;
    case 'APOLLO': return `${pct(0.15 * f)} portée`;
  }
}
