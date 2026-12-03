import { FormEvent, useEffect, useState } from 'react';
import { Check, HelpCircle, Settings, Swords, Trash2, UserPlus, X } from 'lucide-react';
import { box, Panel } from '../Panel';
import type { AccountSummary, FriendList } from '../../../game/account';
import { acceptFriendRequest, declineFriendRequest, getFriends, removeFriend, requestFriend } from '../../../game/account';

interface FriendsTabProps {
  account: AccountSummary | null;
  onConnect: () => void;
}

export function FriendsTab({ account, onConnect }: FriendsTabProps) {
  const [friends, setFriends] = useState<FriendList>({ amis: [], demandesRecues: [], demandesEnvoyees: [] });
  const [pseudo, setPseudo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    try {
      setFriends(await getFriends());
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chargement des amis impossible.');
    }
  };

  useEffect(() => {
    if (!account) {
      setFriends({ amis: [], demandesRecues: [], demandesEnvoyees: [] });
      return;
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(timer);
  }, [account?.id]);

  const addFriend = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await requestFriend(pseudo);
      setPseudo('');
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Demande impossible.');
    } finally {
      setBusy(false);
    }
  };

  const act = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Action impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Système Social & Amis" icon={<Swords size={16} />}>
      {!account ? (
        <div style={{ ...box, padding: '18px 20px', textAlign: 'center' }}>
          <div style={{ color: '#cbd5e1', fontSize: 12, marginBottom: 12 }}>Connectez-vous pour gérer vos amis.</div>
          <button onClick={onConnect} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, border: '1px solid #d4af37', borderRadius: 4, padding: '8px 12px', background: '#d4af37', color: '#1a1406', cursor: 'pointer', fontWeight: 700 }}><UserPlus size={14} /> Connexion</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <form onSubmit={addFriend} style={{ ...box, display: 'flex', gap: 7, padding: 9 }}>
            <input aria-label="Pseudo de l’ami" placeholder="Pseudo du joueur" minLength={3} maxLength={20} pattern="[A-Za-z0-9_-]{3,20}" required value={pseudo} onChange={(event) => setPseudo(event.target.value)} style={{ minWidth: 0, flex: 1, border: '1px solid #475569', borderRadius: 3, padding: '7px 8px', background: '#101a28', color: '#f1f5f9' }} />
            <button disabled={busy} title="Envoyer une demande" aria-label="Envoyer une demande" style={{ display: 'grid', placeItems: 'center', width: 36, border: '1px solid #d4af37', borderRadius: 3, background: '#d4af37', color: '#1a1406', cursor: 'pointer' }}><UserPlus size={15} /></button>
          </form>
          {error && <div role="alert" style={{ color: '#fecaca', fontSize: 11 }}>{error}</div>}
          {friends.demandesRecues.length > 0 && <section style={box}>
            <div style={{ color: '#facc15', fontSize: 10, fontWeight: 700, marginBottom: 7 }}>DEMANDES REÇUES</div>
            {friends.demandesRecues.map((person) => <div key={person.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '5px 0', color: '#e2e8f0', fontSize: 11 }}>
              <span>{person.pseudo}</span><span style={{ display: 'flex', gap: 5 }}>
                <button disabled={busy} onClick={() => void act(() => acceptFriendRequest(person.id))} title="Accepter" aria-label={`Accepter ${person.pseudo}`} style={{ color: '#86efac', background: 'transparent', border: 0, cursor: 'pointer' }}><Check size={15} /></button>
                <button disabled={busy} onClick={() => void act(() => declineFriendRequest(person.id))} title="Refuser" aria-label={`Refuser ${person.pseudo}`} style={{ color: '#fca5a5', background: 'transparent', border: 0, cursor: 'pointer' }}><X size={15} /></button>
              </span>
            </div>)}
          </section>}
          {friends.amis.length > 0 && <section style={box}>
            <div style={{ color: '#facc15', fontSize: 10, fontWeight: 700, marginBottom: 7 }}>AMIS · {friends.amis.length}</div>
            {friends.amis.map((person) => <div key={person.id} style={{ padding: '7px 0', borderTop: '1px solid rgba(148,163,184,0.16)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, color: '#e2e8f0', fontSize: 11 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span aria-label={person.online ? 'En ligne' : 'Hors ligne'} title={person.online ? 'En ligne' : 'Hors ligne'} style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: person.online ? '#4ade80' : '#64748b' }} />
                  {person.pseudo}
                  <span style={{ color: person.online ? '#86efac' : '#94a3b8', fontSize: 9 }}>{person.online ? 'En ligne' : 'Hors ligne'}</span>
                </span>
                <button disabled={busy} onClick={() => void act(() => removeFriend(person.id))} title="Retirer cet ami" aria-label={`Retirer ${person.pseudo}`} style={{ color: '#94a3b8', background: 'transparent', border: 0, cursor: 'pointer' }}><Trash2 size={14} /></button>
              </div>
              <div style={{ margin: '6px 0 0 14px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                {person.personnages?.length ? person.personnages.map((character) => (
                  <div key={character.id} style={{ color: '#cbd5e1', fontSize: 10 }}>
                    {character.heroName} <span style={{ color: '#94a3b8' }}>· {character.heroClass} · Niv. {character.level}</span>
                  </div>
                )) : <div style={{ color: '#64748b', fontSize: 10 }}>Aucun personnage</div>}
              </div>
            </div>)}
          </section>}
          {friends.demandesEnvoyees.length > 0 && <section style={box}>
            <div style={{ color: '#94a3b8', fontSize: 10, fontWeight: 700, marginBottom: 7 }}>EN ATTENTE</div>
            {friends.demandesEnvoyees.map((person) => <div key={person.id} style={{ padding: '5px 0', color: '#cbd5e1', fontSize: 11 }}>{person.pseudo}</div>)}
          </section>}
          {friends.amis.length + friends.demandesRecues.length + friends.demandesEnvoyees.length === 0 && <div style={{ ...box, color: '#94a3b8', padding: 12, textAlign: 'center', fontSize: 11 }}>Aucun ami ou demande en attente.</div>}
        </div>
      )}
    </Panel>
  );
}

export function OptionsTab() {
  return (
    <Panel title="Configuration & Commandes" icon={<Settings size={16} />}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ ...box, padding: '12px 14px' }}>
          <div style={{ fontSize: 11, color: '#fff', fontWeight: 'bold' }}>Commandes en jeu :</div>
          <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4, lineHeight: 1.6 }}>
            • <b>Z, Q, S, D</b> ou <b>Flèches</b> : Déplacement<br />
            • <b>Clic gauche</b> ou <b>J</b> : Attaque de classe<br />
            • <b>K</b> : Pouvoir de l'Étincelle • <b>Shift</b> : Esquive<br />
            • <b>E</b> : Parler aux PNJ / Interagir • <b>R</b> : Potion<br />
            • <b>Espace</b> (en vue de profil) : Sauter sur les plateformes<br />
            • <b>I</b> : Inventaire • <b>C</b> : Chroniques du monde
          </div>
        </div>
        <div style={{ ...box, display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
          <span style={{ color: '#fff' }}>Rendu Moteur 2D</span>
          <span style={{ color: '#facc15' }}>PixiJS v8 WebGL</span>
        </div>
      </div>
    </Panel>
  );
}

const TEAM = [
  { pole: 'Développement', color: '#facc15', detail: 'PixiJS 2D, Scénario, Quêtes, Combats, UI' },
  { pole: 'Réseau', color: '#38bdf8', detail: "Serveur WebSocket, Synchronisation d'état" },
  { pole: 'Base de Données', color: '#a855f7', detail: 'PostgreSQL, Authentification, Inventaires' }
];

export function CreditsTab() {
  return (
    <Panel title="Équipe SAE BUT3" icon={<HelpCircle size={16} />}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {TEAM.map((t) => (
          <div key={t.pole} style={box}>
            <span style={{ color: t.color, fontSize: 11, fontWeight: 'bold' }}>{t.pole} :</span>
            <span style={{ color: '#cbd5e1', fontSize: 10, marginLeft: 6 }}>{t.detail}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
