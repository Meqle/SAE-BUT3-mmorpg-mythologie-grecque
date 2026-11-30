// Synchronise la base avec le contenu du jeu (objets, zones, quêtes, classes).
//
//   npm run db:synchroniser                  régénère referentiels.sql ET met à jour la base lancée
//   npm run db:synchroniser -- --fichier     régénère seulement referentiels.sql (sans base)
//                                            -> lancé AUTOMATIQUEMENT par npm run dev et npm run build
//   npm run db:verifier-referentiels         vérifie que referentiels.sql est à jour (utilisé par la CI)
//
// La mise à jour de la base se fait avec le PROPRIÉTAIRE (POSTGRES_USER) : le
// rôle du serveur, mythologia_app, n'a volontairement pas le droit de modifier
// les objets, zones et quêtes (voir src/db/roles.sql).
import '../src/env.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { genererSql, lireDonneesDuJeu } from './referentiels.ts';

const FICHIER = fileURLToPath(new URL('../src/db/referentiels.sql', import.meta.url));
const mode = process.argv[2] ?? '';

// Comparaison en ignorant les fins de ligne (Windows CRLF / Linux LF).
const normaliser = (s: string) => s.replace(/\r\n/g, '\n');

async function main(): Promise<void> {
  const sql = genererSql();

  if (mode === '--verifier') {
    let actuel = '';
    try {
      actuel = readFileSync(FICHIER, 'utf8');
    } catch {
      /* fichier absent : traité comme « pas à jour » */
    }
    if (normaliser(actuel) !== normaliser(sql)) {
      console.error('❌ La base ne connaît pas encore tous les objets, zones ou quêtes du jeu.');
      console.error('   Un fichier de packages/client/src/game/data a changé (items.ts, zones.ts, story.ts ou classes.ts).');
      console.error('   Lancez :  npm run db:synchroniser -- --fichier');
      console.error('   puis committez packages/server/src/db/referentiels.sql.');
      process.exitCode = 1;
      return;
    }
    console.log('✅ referentiels.sql est à jour avec le contenu du jeu.');
    return;
  }

  // On n'écrit le fichier que s'il a changé : sinon Git le verrait modifié à chaque lancement.
  let actuel = '';
  try {
    actuel = readFileSync(FICHIER, 'utf8');
  } catch {
    /* fichier absent : on le crée */
  }
  const { objets, zones, classes, quetes } = lireDonneesDuJeu();
  const bilan = `${objets.length} objets, ${zones.length} zones, ${quetes.length} quêtes, ${classes.length} classes`;
  if (normaliser(actuel) !== normaliser(sql)) {
    writeFileSync(FICHIER, sql);
    console.log(`🔄 referentiels.sql mis à jour avec le contenu du jeu (${bilan}).`);
    console.log('   Pensez à committer packages/server/src/db/referentiels.sql avec vos changements.');
  } else if (mode !== '--fichier') {
    console.log(`✅ referentiels.sql déjà à jour (${bilan}).`);
  }
  if (mode === '--fichier') return;

  const client = new pg.Client({
    host: 'localhost',
    port: Number(process.env.POSTGRES_PORT ?? 5432),
    user: process.env.POSTGRES_USER ?? 'mythologia',
    password: process.env.POSTGRES_PASSWORD ?? 'mythologia',
    database: process.env.POSTGRES_DB ?? 'mythologia'
  });
  try {
    await client.connect();
  } catch {
    console.log('ℹ️  Base injoignable : seul le fichier a été mis à jour.');
    console.log('   Pour mettre aussi la base à jour : docker compose up -d postgres, puis relancer la commande.');
    return;
  }

  try {
    await afficherDifferences(client);
    await client.query(sql);
    console.log('\n✅ Base mise à jour.');
  } finally {
    await client.end();
  }
}

// Affiche ce qui va changer dans la base, table par table.
async function afficherDifferences(client: pg.Client): Promise<void> {
  const jeu = lireDonneesDuJeu();
  const tables = [
    { nom: 'Objets', table: 'objet', cle: 'code', lignes: jeu.objets as unknown as Record<string, unknown>[] },
    { nom: 'Zones', table: 'zone', cle: 'code', lignes: jeu.zones as unknown as Record<string, unknown>[] },
    { nom: 'Classes', table: 'classe', cle: 'code', lignes: jeu.classes as unknown as Record<string, unknown>[] },
    {
      nom: 'Quêtes',
      table: 'quete',
      cle: 'id',
      lignes: jeu.quetes.map(({ prerequis: _p, ...q }) => q) as unknown as Record<string, unknown>[]
    }
  ];

  let changements = 0;
  for (const { nom, table, cle, lignes } of tables) {
    const colonnes = Object.keys(lignes[0]);
    const { rows } = await client.query(`SELECT ${colonnes.join(', ')} FROM ${table}`);
    const enBase = new Map(rows.map((r) => [r[cle] as string, r]));
    const messages: string[] = [];

    for (const ligne of lignes) {
      const actuelle = enBase.get(ligne[cle] as string);
      if (!actuelle) {
        messages.push(`  + ${ligne[cle]} (nouveau)`);
        continue;
      }
      for (const colonne of colonnes) {
        const avant = canonique(actuelle[colonne]);
        const apres = canonique(ligne[colonne]);
        if (avant !== apres) {
          const court = (v: string) => (v.length > 60 ? v.slice(0, 57) + '...' : v);
          messages.push(`  ~ ${ligne[cle]} : ${colonne} ${court(avant)} → ${court(apres)}`);
        }
      }
    }
    // Lignes présentes en base mais plus dans le jeu : on ne les supprime pas
    // (des joueurs peuvent encore les posséder), on les signale.
    const codesDuJeu = new Set(lignes.map((l) => l[cle] as string));
    const enTrop = [...enBase.keys()].filter((code) => !codesDuJeu.has(code));
    if (table !== 'zone') {
      for (const code of enTrop) messages.push(`  ? ${code} : en base mais plus dans le jeu (conservé)`);
    }

    changements += messages.filter((m) => !m.startsWith('  ?')).length;
    console.log(`\n${nom} : ${messages.length ? '' : 'aucun changement'}`);
    for (const m of messages) console.log(m);
  }
  if (changements === 0) console.log('\nLa base était déjà à jour.');
}

// JSON avec les clés triées : PostgreSQL range les clés d'un JSONB dans son
// propre ordre, il ne faut pas prendre ça pour une différence.
function canonique(valeur: unknown): string {
  if (Array.isArray(valeur)) return `[${valeur.map(canonique).join(',')}]`;
  if (valeur && typeof valeur === 'object') {
    return `{${Object.keys(valeur)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonique((valeur as Record<string, unknown>)[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(valeur);
}

main().catch((erreur: unknown) => {
  console.error('❌ Erreur :', erreur instanceof Error ? erreur.message : erreur);
  process.exitCode = 1;
});
