-- =====================================================================
-- Mythologia — Données de départ propres à la base
-- Divinités, zones de fin de jeu et boss divins : ils n'existent pas (encore)
-- dans le client. À exécuter après schema.sql et referentiels.sql.
--
-- Les objets, classes, zones du jeu et quêtes ne sont PAS ici : ils sont
-- générés depuis le code du client dans referentiels.sql
-- (npm run db:synchroniser).
-- =====================================================================

BEGIN;

-- Divinités : bénédiction choisie à la création du personnage.
-- Les attaques spéciales sont provisoires, en attendant les règles de combat.
INSERT INTO divinite (code, nom, titre, royaume, bonus_passif, attaque_speciale) VALUES
    ('ZEUS',     'Zeus',     'Roi de l''Olympe',       'olympus',  '+15% Vitesse',          'Foudre de l''Olympe'),
    ('POSEIDON', 'Poséidon', 'Souverain des Océans',   'olympus',  '+20% Résistance',       'Raz-de-marée'),
    ('HADES',    'Hadès',    'Seigneur des Enfers',    'tartarus', '+10% Dégâts d''ombre',  'Étreinte des ombres'),
    ('ATHENA',   'Athéna',   'Déesse de la Sagesse',   'elysium',  '+15% Parade',           'Égide protectrice'),
    ('ARES',     'Arès',     'Dieu de la Guerre',      'tartarus', '+25% Force brute',      'Rage du champ de bataille'),
    ('APOLLO',   'Apollon',  'Dieu de la Lumière',     'elysium',  '+15% Portée',           'Flèche solaire');

-- Zones de fin de jeu, gardées par les boss divins : prévues, pas encore
-- dessinées dans le client (les 9 zones du jeu sont dans referentiels.sql).
INSERT INTO zone (code, nom, royaume, niveau_min, zone_sure, mode_vue) VALUES
    ('temple_athena',            'Temple d''Athéna',         'elysium',  12, FALSE, 'top-down'),
    ('delphes',                  'Sanctuaire de Delphes',    'elysium',  15, FALSE, 'top-down'),
    ('abysses_egee',             'Abysses d''Égée',          'olympus',  20, FALSE, 'side-view'),
    ('sommet_olympe',            'Sommet de l''Olympe',      'olympus',  25, FALSE, 'top-down'),
    ('portes_enfers',            'Portes des Enfers',        'tartarus', 30, FALSE, 'top-down'),
    ('champ_ares',               'Champ de bataille d''Arès', 'tartarus', 35, FALSE, 'top-down');

-- Boss divins de fin de jeu : chacun garde une zone.
-- (Les boss actuels du client — Minotaure, Hydre... — sont des monstres de
-- zone : leur victoire est enregistrée dans personnage.progression.)
INSERT INTO boss (code, divinite_code, zone_id, nom, titre, niveau)
SELECT b.code, b.divinite_code, z.id, b.nom, b.titre, b.niveau
FROM (VALUES
    ('BOSS_ATHENA',   'ATHENA',   'temple_athena', 'Athéna',   'La Stratège invaincue',  12),
    ('BOSS_APOLLO',   'APOLLO',   'delphes',       'Apollon',  'L''Archer du soleil',    18),
    ('BOSS_POSEIDON', 'POSEIDON', 'abysses_egee',  'Poséidon', 'Le Seigneur des flots',  22),
    ('BOSS_ZEUS',     'ZEUS',     'sommet_olympe', 'Zeus',     'Le Tonnerre courroucé',  28),
    ('BOSS_HADES',    'HADES',    'portes_enfers', 'Hadès',    'Le Gardien des âmes',    32),
    ('BOSS_ARES',     'ARES',     'champ_ares',    'Arès',     'La Furie sans fin',      38)
) AS b(code, divinite_code, zone_code, nom, titre, niveau)
JOIN zone z ON z.code = b.zone_code;

-- Phases de combat des boss (JSONB) : provisoires, en attendant les règles de combat.
UPDATE boss b SET phases = p.phases::jsonb
FROM (VALUES
    ('BOSS_ATHENA',   '[{"phase": 1, "seuil_pv_pct": 100, "attaques": ["Coup de lance"]},
                        {"phase": 2, "seuil_pv_pct": 50,  "attaques": ["Coup de lance", "Égide protectrice"]}]'),
    ('BOSS_APOLLO',   '[{"phase": 1, "seuil_pv_pct": 100, "attaques": ["Flèche solaire"]},
                        {"phase": 2, "seuil_pv_pct": 40,  "attaques": ["Pluie de flèches", "Aveuglement"]}]'),
    ('BOSS_POSEIDON', '[{"phase": 1, "seuil_pv_pct": 100, "attaques": ["Coup de trident"]},
                        {"phase": 2, "seuil_pv_pct": 60,  "attaques": ["Raz-de-marée"]},
                        {"phase": 3, "seuil_pv_pct": 25,  "attaques": ["Raz-de-marée", "Séisme"]}]'),
    ('BOSS_ZEUS',     '[{"phase": 1, "seuil_pv_pct": 100, "attaques": ["Éclair"]},
                        {"phase": 2, "seuil_pv_pct": 60,  "attaques": ["Foudre de l''Olympe"]},
                        {"phase": 3, "seuil_pv_pct": 20,  "attaques": ["Foudre de l''Olympe", "Tempête céleste"]}]'),
    ('BOSS_HADES',    '[{"phase": 1, "seuil_pv_pct": 100, "attaques": ["Étreinte des ombres"]},
                        {"phase": 2, "seuil_pv_pct": 50,  "attaques": ["Invocation des âmes"]}]'),
    ('BOSS_ARES',     '[{"phase": 1, "seuil_pv_pct": 100, "attaques": ["Charge brutale"]},
                        {"phase": 2, "seuil_pv_pct": 30,  "attaques": ["Rage du champ de bataille"]}]')
) AS p(code, phases)
WHERE b.code = p.code;

COMMIT;
