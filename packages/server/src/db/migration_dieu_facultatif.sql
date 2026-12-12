-- Migration (2026-12) : refonte du système de dieux (branche feat/temple-dieux).
-- À lancer UNE fois sur une base déjà créée avec l'ancien schema.sql,
-- avec le compte propriétaire (mythologia_app n'a pas le droit d'ALTER) :
--   docker compose exec -T db psql -U <proprietaire> -d <base> < packages/server/src/db/migration_dieu_facultatif.sql
-- Une base neuve (docker compose down -v) n'en a pas besoin : schema.sql et seed.sql sont déjà à jour.

BEGIN;

-- 1. Le personnage naît sans dieu : divinite_code = dieu ACTIF, NULL = aucun.
ALTER TABLE personnage ALTER COLUMN divinite_code DROP NOT NULL;

-- 2. Nouvelle zone : la salle des dieux (le client y sauvegarde la position).
INSERT INTO zone (code, nom, royaume, niveau_min, zone_sure, mode_vue)
VALUES ('temple_dieux', 'Sanctuaire des Six', 'olympus', 1, TRUE, 'side-view')
ON CONFLICT (code) DO NOTHING;

COMMIT;
