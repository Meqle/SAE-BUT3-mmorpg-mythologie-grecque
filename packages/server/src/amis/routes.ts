import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import { asynchrone, exigerConnexion } from '../auth/routes.js';
import { db } from '../db/client.js';
import { listerPersonnages } from '../personnages/sauvegarde.js';
import { etatsPresence } from '../redis/presence.js';

const schemaPseudo = z.object({ pseudo: z.string().trim().regex(/^[A-Za-z0-9_-]{3,20}$/) });
const schemaId = z.coerce.number().int().positive().max(2_147_483_647);

function lireCompteId(req: Request, res: Response): number | null {
  const parsed = schemaId.safeParse(req.params.id);
  if (!parsed.success) {
    res.status(404).json({ erreur: 'Compte introuvable.' });
    return null;
  }
  return parsed.data;
}

export const routeurAmis = Router();
routeurAmis.use(exigerConnexion);

routeurAmis.get('/', asynchrone(async (_req, res) => {
  const compteId = res.locals.compteId as number;
  const [amis, recus, envoyes] = await Promise.all([
    db.execute<{ id: number; pseudo: string }>(sql`
      SELECT c.id, c.pseudo
        FROM amitie_compte a
        JOIN compte c ON c.id = CASE WHEN a.compte_a_id = ${compteId} THEN a.compte_b_id ELSE a.compte_a_id END
       WHERE (a.compte_a_id = ${compteId} OR a.compte_b_id = ${compteId}) AND a.statut = 'accepted'
       ORDER BY lower(c.pseudo)`),
    db.execute<{ id: number; pseudo: string; dateDemande: Date }>(sql`
      SELECT c.id, c.pseudo, a.date_demande AS "dateDemande"
        FROM amitie_compte a JOIN compte c ON c.id = a.demandeur_id
      WHERE (a.compte_a_id = ${compteId} OR a.compte_b_id = ${compteId})
         AND a.statut = 'pending' AND a.demandeur_id <> ${compteId}
       ORDER BY a.date_demande`),
    db.execute<{ id: number; pseudo: string; dateDemande: Date }>(sql`
      SELECT c.id, c.pseudo, a.date_demande AS "dateDemande"
        FROM amitie_compte a JOIN compte c ON c.id = CASE WHEN a.compte_a_id = ${compteId} THEN a.compte_b_id ELSE a.compte_a_id END
       WHERE (a.compte_a_id = ${compteId} OR a.compte_b_id = ${compteId})
         AND a.statut = 'pending' AND a.demandeur_id = ${compteId}
       ORDER BY a.date_demande`)
  ]);
  const presence = await etatsPresence(amis.rows.map((ami) => ami.id));
  const amisAvecPersonnages = await Promise.all(amis.rows.map(async (ami) => ({
    ...ami,
    online: presence.get(ami.id) ?? false,
    personnages: await listerPersonnages(ami.id)
  })));
  res.json({ amis: amisAvecPersonnages, demandesRecues: recus.rows, demandesEnvoyees: envoyes.rows });
}));

routeurAmis.post('/requests', asynchrone(async (req, res) => {
  const parsed = schemaPseudo.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ erreur: 'Pseudo invalide.' });
    return;
  }
  const demandeurId = res.locals.compteId as number;
  const [cible] = (await db.execute<{ id: number; pseudo: string }>(sql`
    SELECT id, pseudo FROM compte WHERE lower(pseudo) = lower(${parsed.data.pseudo}) AND banni = false LIMIT 1`)).rows;
  if (!cible) {
    res.status(404).json({ erreur: 'Compte introuvable.' });
    return;
  }
  if (cible.id === demandeurId) {
    res.status(400).json({ erreur: 'Vous ne pouvez pas vous ajouter vous-même.' });
    return;
  }

  const compteA = Math.min(demandeurId, cible.id);
  const compteB = Math.max(demandeurId, cible.id);
  const existing = (await db.execute<{ statut: string; demandeurId: number }>(sql`
    SELECT statut, demandeur_id AS "demandeurId" FROM amitie_compte
     WHERE compte_a_id = ${compteA} AND compte_b_id = ${compteB}`)).rows[0];
  if (existing?.statut === 'accepted') {
    res.status(409).json({ erreur: 'Ce compte est déjà dans votre liste d’amis.' });
    return;
  }
  if (existing?.demandeurId === demandeurId) {
    res.status(409).json({ erreur: 'Votre demande est déjà en attente.' });
    return;
  }
  if (existing) {
    await db.execute(sql`UPDATE amitie_compte SET statut = 'accepted'
      WHERE compte_a_id = ${compteA} AND compte_b_id = ${compteB}`);
    res.json({ statut: 'accepted', pseudo: cible.pseudo });
    return;
  }

  const demandesRecentes = await db.execute<{ total: number }>(sql`
    SELECT count(*)::int AS total FROM amitie_compte
     WHERE demandeur_id = ${demandeurId} AND date_demande > now() - interval '24 hours'`);
  if ((demandesRecentes.rows[0]?.total ?? 0) >= 20) {
    res.status(429).json({ erreur: 'Limite de demandes d’amis atteinte. Réessayez demain.' });
    return;
  }

  const inserted = await db.execute(sql`INSERT INTO amitie_compte (compte_a_id, compte_b_id, demandeur_id)
    VALUES (${compteA}, ${compteB}, ${demandeurId})
    ON CONFLICT (compte_a_id, compte_b_id) DO NOTHING
    RETURNING compte_a_id`);
  if (inserted.rows.length === 0) {
    res.status(409).json({ erreur: 'Une demande pour ce compte vient déjà d’être envoyée.' });
    return;
  }
  res.status(201).json({ statut: 'pending', pseudo: cible.pseudo });
}));

routeurAmis.post('/requests/:id/accept', asynchrone(async (req, res) => {
  const cibleId = lireCompteId(req, res);
  if (cibleId === null) return;
  const compteId = res.locals.compteId as number;
  if (cibleId === compteId) {
    res.status(400).json({ erreur: 'Demande invalide.' });
    return;
  }
  const [compteA, compteB] = [Math.min(compteId, cibleId), Math.max(compteId, cibleId)];
  const updated = await db.execute(sql`UPDATE amitie_compte SET statut = 'accepted'
    WHERE compte_a_id = ${compteA} AND compte_b_id = ${compteB}
      AND statut = 'pending' AND demandeur_id = ${cibleId}
    RETURNING compte_a_id`);
  if (updated.rows.length === 0) {
    res.status(404).json({ erreur: 'Demande reçue introuvable.' });
    return;
  }
  res.status(204).end();
}));

routeurAmis.delete('/requests/:id', asynchrone(async (req, res) => {
  const cibleId = lireCompteId(req, res);
  if (cibleId === null) return;
  const compteId = res.locals.compteId as number;
  const [compteA, compteB] = [Math.min(compteId, cibleId), Math.max(compteId, cibleId)];
  const removed = await db.execute(sql`DELETE FROM amitie_compte
    WHERE compte_a_id = ${compteA} AND compte_b_id = ${compteB}
      AND statut = 'pending' AND demandeur_id <> ${compteId}
    RETURNING compte_a_id`);
  if (removed.rows.length === 0) {
    res.status(404).json({ erreur: 'Demande reçue introuvable.' });
    return;
  }
  res.status(204).end();
}));

routeurAmis.delete('/:id', asynchrone(async (req, res) => {
  const cibleId = lireCompteId(req, res);
  if (cibleId === null) return;
  const compteId = res.locals.compteId as number;
  const [compteA, compteB] = [Math.min(compteId, cibleId), Math.max(compteId, cibleId)];
  await db.execute(sql`DELETE FROM amitie_compte
    WHERE compte_a_id = ${compteA} AND compte_b_id = ${compteB} AND statut = 'accepted'`);
  res.status(204).end();
}));

routeurAmis.use((erreur: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[amis]', erreur instanceof Error ? erreur.message : erreur);
  res.status(500).json({ erreur: 'Erreur interne du serveur.' });
});