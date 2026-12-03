CREATE TABLE IF NOT EXISTS amitie_compte (
    compte_a_id  INTEGER     NOT NULL REFERENCES compte(id) ON DELETE CASCADE,
    compte_b_id  INTEGER     NOT NULL REFERENCES compte(id) ON DELETE CASCADE,
    demandeur_id INTEGER     NOT NULL REFERENCES compte(id) ON DELETE CASCADE,
    statut       TEXT        NOT NULL DEFAULT 'pending' CHECK (statut IN ('pending','accepted')),
    date_demande TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (compte_a_id, compte_b_id),
    CONSTRAINT amitie_compte_ordre CHECK (compte_a_id < compte_b_id),
    CONSTRAINT amitie_compte_demandeur CHECK (demandeur_id IN (compte_a_id, compte_b_id))
);
CREATE INDEX IF NOT EXISTS amitie_compte_demandeur_idx ON amitie_compte (demandeur_id, date_demande);
GRANT SELECT, INSERT, UPDATE, DELETE ON amitie_compte TO mythologia_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO mythologia_app;