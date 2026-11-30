// Génère packages/server/src/db/referentiels.sql à partir des données du jeu.
//
// Le client décrit le contenu du jeu dans packages/client/src/game/data :
//   items.ts (objets), zones.ts (zones), story.ts (quêtes), classes.ts (classes).
// La base doit connaître exactement les mêmes identifiants, sinon la
// sauvegarde d'un joueur est refusée (« Objet inconnu : ... »).
//
// Plutôt que de recopier ces listes à la main dans seed.sql (et d'oublier un
// jour une mise à jour), on GÉNÈRE le SQL depuis le code du jeu : il n'y a
// qu'une seule source de vérité, le client.
//
// Le SQL produit est « idempotent » : on peut le relancer autant de fois qu'on
// veut (INSERT ... ON CONFLICT DO UPDATE). Il sert donc à la fois :
//   - à l'installation (Docker l'exécute au premier démarrage) ;
//   - à la mise à jour d'une base existante (npm run db:synchroniser).
import { HERO_CLASSES } from '../../client/src/game/data/classes.ts';
import { ITEMS } from '../../client/src/game/data/items.ts';
import { QUESTS } from '../../client/src/game/data/story.ts';
import { ZONES } from '../../client/src/game/data/zones.ts';

// ---------------------------------------------------------------------
// Données du jeu converties au format des tables
// ---------------------------------------------------------------------

export interface LigneObjet {
  code: string;
  nom: string;
  description: string;
  categorie: string;
  emplacement: string | null;
  rarete: string;
  empilable: boolean;
  prix: number;
  statistiques: Record<string, number>;
}
export interface LigneZone {
  code: string;
  nom: string;
  royaume: string;
  niveau_min: number;
  zone_sure: boolean;
  mode_vue: string;
}
export interface LigneClasse {
  code: string;
  nom: string;
  description: string;
  pv_base: number;
  attaque_base: number;
  arme_depart_code: string;
}
export interface LigneQuete {
  id: string;
  titre: string;
  type: string;
  niveau_conseille: number;
  recompense_xp: number;
  recompense_or: number;
  etapes: { id: string; type: string; targetId: string; required: number; label: string }[];
  prerequis: string | null;
}

export function lireDonneesDuJeu() {
  const objets: LigneObjet[] = Object.values(ITEMS).map((i) => {
    const statistiques: Record<string, number> = {};
    if (i.bonusAttack) statistiques.attaque = i.bonusAttack;
    if (i.bonusHp) statistiques.pv = i.bonusHp;
    if (i.bonusArmor) statistiques.armure = i.bonusArmor;
    if (i.healAmount) statistiques.soin_pct = Math.round(i.healAmount * 100);
    return {
      code: i.id,
      nom: i.name,
      description: i.description,
      categorie: i.category,
      emplacement: i.slot ?? null,
      rarete: i.rarity,
      empilable: i.stackable,
      prix: i.price,
      statistiques
    };
  });

  const zones: LigneZone[] = Object.values(ZONES).map((z) => ({
    code: z.id,
    nom: z.name,
    royaume: z.realm,
    // « Niv. 4 - 7 » -> 4 ; « Zone sûre » -> 1
    niveau_min: Number(/\d+/.exec(z.recommendedLevel)?.[0] ?? 1),
    zone_sure: z.safeZone,
    mode_vue: z.viewMode
  }));

  const classes: LigneClasse[] = Object.entries(HERO_CLASSES).map(([code, c]) => ({
    code,
    nom: c.name,
    description: c.description,
    pv_base: c.baseHp,
    attaque_base: c.baseAttack,
    arme_depart_code: c.starterWeaponId
  }));

  const quetes: LigneQuete[] = Object.values(QUESTS).map((q) => ({
    id: q.id,
    titre: q.title,
    type: q.kind === 'main' ? 'principale' : 'secondaire',
    niveau_conseille: q.level,
    recompense_xp: q.reward.xp,
    recompense_or: q.reward.gold,
    etapes: q.objectives.map((o) => ({ id: o.id, type: o.type, targetId: o.targetId, required: o.required, label: o.label })),
    prerequis: q.prerequisiteQuestId ?? null
  }));

  return { objets, zones, classes, quetes };
}

// ---------------------------------------------------------------------
// Génération du SQL
// ---------------------------------------------------------------------

const texte = (valeur: string) => `'${valeur.replace(/'/g, "''")}'`;
const valeurSql = (valeur: unknown): string => {
  if (valeur === null || valeur === undefined) return 'NULL';
  if (typeof valeur === 'boolean') return valeur ? 'TRUE' : 'FALSE';
  if (typeof valeur === 'number') return String(valeur);
  if (typeof valeur === 'string') return texte(valeur);
  return `${texte(JSON.stringify(valeur))}::jsonb`;
};

// INSERT ... ON CONFLICT (cle) DO UPDATE : ajoute les nouvelles lignes et
// met à jour celles qui existent déjà.
function upsert<T extends object>(table: string, cle: keyof T, lignes: T[]): string {
  const colonnes = Object.keys(lignes[0]) as (keyof T)[];
  const valeurs = lignes.map((l) => `    (${colonnes.map((c) => valeurSql(l[c])).join(', ')})`).join(',\n');
  const misesAJour = colonnes
    .filter((c) => c !== cle)
    .map((c) => `${String(c)} = EXCLUDED.${String(c)}`)
    .join(',\n    ');
  return `INSERT INTO ${table} (${colonnes.join(', ')}) VALUES
${valeurs}
ON CONFLICT (${String(cle)}) DO UPDATE SET
    ${misesAJour};`;
}

export function genererSql(): string {
  const { objets, zones, classes, quetes } = lireDonneesDuJeu();
  const quetesSansPrerequis = quetes.map(({ prerequis: _p, ...reste }) => reste);
  const prerequis = quetes.filter((q) => q.prerequis);

  return `-- =====================================================================
-- Mythologia — Référentiels du jeu
--
-- ⚠️ FICHIER GÉNÉRÉ AUTOMATIQUEMENT : ne pas le modifier à la main.
-- Source : packages/client/src/game/data (items.ts, zones.ts, story.ts, classes.ts)
-- Pour le mettre à jour après un changement dans le jeu :
--     npm run db:synchroniser
--
-- Idempotent : peut être relancé sans risque (ajoute ou met à jour, ne supprime rien).
-- =====================================================================

BEGIN;

-- Objets (${objets.length}) : items.ts
${upsert('objet', 'code', objets)}

-- Classes (${classes.length}) : classes.ts. Après les objets, à cause de l'arme de départ.
${upsert('classe', 'code', classes)}

-- Zones du jeu (${zones.length}) : zones.ts
${upsert('zone', 'code', zones)}

-- Quêtes (${quetes.length}) : story.ts
${upsert('quete', 'id', quetesSansPrerequis)}

-- Chaîne de quêtes : on remplace les prérequis des quêtes du jeu
-- (le trigger verifier_cycle_quete refuse toujours une boucle).
DELETE FROM quete_prerequis WHERE quete_id IN (${quetes.map((q) => texte(q.id)).join(', ')});
INSERT INTO quete_prerequis (quete_id, prerequis_id) VALUES
${prerequis.map((q) => `    (${texte(q.id)}, ${texte(q.prerequis!)})`).join(',\n')};

COMMIT;
`;
}
