BEGIN;

ALTER TABLE objet ADD COLUMN IF NOT EXISTS code TEXT;
ALTER TABLE objet ADD COLUMN IF NOT EXISTS emplacement TEXT;
ALTER TABLE objet ADD COLUMN IF NOT EXISTS statistiques JSONB NOT NULL DEFAULT '{}';
UPDATE objet SET code = CASE id
  WHEN 1 THEN 'epee_bronze'
  WHEN 2 THEN 'arc_olivier'
  WHEN 3 THEN 'baton_oracle'
  WHEN 4 THEN 'dagues_jumelles'
  WHEN 5 THEN 'bouclier_hoplite'
  WHEN 6 THEN 'potion_ambroisie'
  WHEN 7 THEN 'nectar_divin'
  WHEN 8 THEN 'eclat_foudre'
    ELSE 'legacy_objet_' || id::text
  END
WHERE code IS NULL;
ALTER TABLE objet ALTER COLUMN code SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS objet_code_compat_unique ON objet (code);

ALTER TABLE classe ADD COLUMN IF NOT EXISTS arme_depart_code TEXT;
UPDATE classe SET arme_depart_code = CASE code
    WHEN 'GUERRIER' THEN 'epee_bronze'
    WHEN 'ARCHER' THEN 'arc_olivier'
    WHEN 'MAGE' THEN 'baton_oracle'
    WHEN 'ASSASSIN' THEN 'dagues_jumelles'
  END
WHERE arme_depart_code IS NULL;
ALTER TABLE classe ALTER COLUMN arme_depart_code SET NOT NULL;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'classe_arme_depart_code_fkey') THEN
    ALTER TABLE classe ADD CONSTRAINT classe_arme_depart_code_fkey FOREIGN KEY (arme_depart_code) REFERENCES objet(code);
  END IF;
END $$;

ALTER TABLE zone ADD COLUMN IF NOT EXISTS code TEXT;
ALTER TABLE zone ADD COLUMN IF NOT EXISTS zone_sure BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE zone ADD COLUMN IF NOT EXISTS mode_vue TEXT NOT NULL DEFAULT 'top-down';
UPDATE zone SET
    code = CASE id
      WHEN 1 THEN 'agora'
      WHEN 2 THEN 'legacy_sommet_olympe'
      WHEN 3 THEN 'rivage'
      WHEN 4 THEN 'legacy_temple_athena'
      WHEN 5 THEN 'legacy_delphes'
      WHEN 6 THEN 'legacy_portes_enfers'
      WHEN 7 THEN 'legacy_champ_ares'
      ELSE 'legacy_zone_' || id::text
    END,
    nom = CASE id
      WHEN 1 THEN 'Cité de l''Agora'
      WHEN 2 THEN 'Zone legacy - Sommet de l''Olympe'
      WHEN 4 THEN 'Zone legacy - Temple d''Athéna'
      WHEN 5 THEN 'Zone legacy - Sanctuaire de Delphes'
      WHEN 6 THEN 'Zone legacy - Portes des Enfers'
      WHEN 7 THEN 'Zone legacy - Champ de bataille d''Arès'
      ELSE nom
    END
WHERE code IS NULL;
ALTER TABLE zone ALTER COLUMN code SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS zone_code_compat_unique ON zone (code);

ALTER TABLE personnage ADD COLUMN IF NOT EXISTS progression JSONB NOT NULL DEFAULT '{}';
ALTER TABLE personnage ADD COLUMN IF NOT EXISTS date_sauvegarde TIMESTAMPTZ NOT NULL DEFAULT now();
UPDATE personnage
   SET zone_id = (SELECT id FROM zone WHERE code = 'agora'),
       position_x = 480,
       position_y = 500,
       mode_vue = 'top-down'
 WHERE zone_id NOT IN (SELECT id FROM zone WHERE code IN ('agora', 'rivage'));
UPDATE personnage SET position_x = 170, position_y = 456, mode_vue = 'side-view'
 WHERE zone_id = (SELECT id FROM zone WHERE code = 'rivage');

ALTER TABLE boss ADD COLUMN IF NOT EXISTS phases JSONB NOT NULL DEFAULT '[]';
ALTER TABLE progression_quete ADD COLUMN IF NOT EXISTS compteurs JSONB NOT NULL DEFAULT '{}';
ALTER TABLE progression_quete DROP CONSTRAINT IF EXISTS progression_quete_statut_check;
ALTER TABLE progression_quete ADD CONSTRAINT progression_quete_statut_check
  CHECK (statut IN ('en_cours','a_rendre','terminee','abandonnee'));

CREATE TABLE IF NOT EXISTS quete (
    id TEXT PRIMARY KEY,
    titre TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL DEFAULT 'principale' CHECK (type IN ('principale','secondaire')),
    niveau_conseille SMALLINT NOT NULL DEFAULT 1,
    recompense_xp INTEGER NOT NULL DEFAULT 0,
    recompense_or INTEGER NOT NULL DEFAULT 0,
    etapes JSONB NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS quete_prerequis (
    quete_id TEXT NOT NULL REFERENCES quete(id) ON DELETE CASCADE,
    prerequis_id TEXT NOT NULL REFERENCES quete(id) ON DELETE CASCADE,
    PRIMARY KEY (quete_id, prerequis_id),
    CONSTRAINT quete_pas_son_propre_prerequis CHECK (quete_id <> prerequis_id)
);
CREATE INDEX IF NOT EXISTS quete_prerequis_prerequis_idx ON quete_prerequis (prerequis_id);

CREATE TABLE IF NOT EXISTS journal_evenement (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    compte_id INTEGER REFERENCES compte(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK (type IN (
      'inscription','connexion_reussie','connexion_refusee','deconnexion',
      'creation_personnage','suppression_personnage','sauvegarde_refusee',
      'echange','combat','victoire_boss','sanction')),
    horodatage TIMESTAMPTZ NOT NULL DEFAULT now(),
    adresse_ip INET,
    details JSONB NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS journal_type_date_idx ON journal_evenement (type, horodatage DESC);
CREATE INDEX IF NOT EXISTS journal_compte_date_idx ON journal_evenement (compte_id, horodatage DESC);

GRANT SELECT ON objet, classe, zone, boss, quete, quete_prerequis TO mythologia_app;
GRANT INSERT, UPDATE, DELETE ON personnage, progression_quete TO mythologia_app;
GRANT INSERT ON journal_evenement TO mythologia_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO mythologia_app;

COMMIT;