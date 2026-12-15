import { useCallback, useEffect, useState } from 'react';
import { GodAffinity, MAX_NAME_LENGTH, ServerInfo } from '@greek-myth/shared';
import { DEFAULT_SERVERS } from './config/servers';
import type { HeroClassId } from './game/data/classes';
import { clearSavedGameState, createNewGameState, GameProgressState, loadGameState } from './game/state/gameState';
import { TitleScreen } from './components/Lobby/TitleScreen';
import { GameCanvas } from './components/Game/GameCanvas';
import {
  AccountCharacter,
  AccountCharacterSummary,
  AccountSummary,
  accountRequest,
  createCharacter,
  listCharacters,
  loadCharacter,
  logoutAccount,
  restoreAccount,
  saveCharacter
} from './game/account';

const cleanName = (name: string) => name.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, MAX_NAME_LENGTH);

export default function App() {
  const [activeState, setActiveState] = useState<GameProgressState | null>(null);
  const [server, setServer] = useState<ServerInfo>(DEFAULT_SERVERS[0]);
  const [heroClass, setHeroClass] = useState<HeroClassId>('GUERRIER');
  const [god, setGod] = useState<GodAffinity>('ZEUS');
  const [heroName, setHeroName] = useState('Achille');
  const [account, setAccount] = useState<AccountSummary | null>(null);
  const [accountError, setAccountError] = useState('');
  const [characters, setCharacters] = useState<AccountCharacterSummary[]>([]);
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(null);
  const [activeCharacterId, setActiveCharacterId] = useState<number | null>(null);

  const applyCharacterSummary = (character: AccountCharacterSummary) => {
    setSelectedCharacterId(character.id);
    setHeroName(character.heroName);
    setHeroClass(character.heroClass);
    setGod(character.god);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([restoreAccount(), listCharacters()])
      .then(([restored, savedCharacters]) => {
        if (cancelled) return;
        setAccount(restored);
        setCharacters(savedCharacters);
        if (savedCharacters[0]) applyCharacterSummary(savedCharacters[0]);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!account) return;
    let active = true;
    const heartbeat = () => {
      void accountRequest<void>('/api/auth/presence', { method: 'POST' }).catch((error) => {
        if (active) console.warn('Actualisation de présence impossible:', error);
      });
    };
    heartbeat();
    const timer = window.setInterval(heartbeat, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [account?.id]);

  const handleAuthenticated = async (authenticated: AccountSummary) => {
    setAccount(authenticated);
    const savedCharacters = await listCharacters();
    setCharacters(savedCharacters);
    if (savedCharacters[0]) applyCharacterSummary(savedCharacters[0]);
  };

  const handleLogout = async () => {
    try {
      await logoutAccount();
    } catch (error) {
      console.warn('Déconnexion du serveur incomplète:', error);
    } finally {
      setAccount(null);
      setCharacters([]);
      setSelectedCharacterId(null);
    }
  };

  const handleSelectCharacter = (id: number) => {
    const character = characters.find((candidate) => candidate.id === id);
    if (character) applyCharacterSummary(character);
  };

  const handleEnterGame = async (forceNew: boolean) => {
    const clean = heroName.trim();
    if (!clean) return;
    setAccountError('');
    if (account) {
      try {
        if (forceNew && selectedCharacterId) {
          await accountRequest<void>(`/api/characters/${selectedCharacterId}`, { method: 'DELETE' });
          setCharacters((previous) => previous.filter((character) => character.id !== selectedCharacterId));
          setSelectedCharacterId(null);
        }
        let character: AccountCharacter;
        if (!forceNew && selectedCharacterId) {
          character = await loadCharacter(selectedCharacterId);
        } else {
          character = await createCharacter({ heroName: clean, heroClass, god });
          const savedCharacters = await listCharacters();
          setCharacters(savedCharacters);
          setSelectedCharacterId(character.id);
        }
        setHeroName(character.heroName);
        setHeroClass(character.heroClass);
        setGod(character.god);
        setActiveCharacterId(character.id);
        setActiveState(character);
      } catch (error) {
        setAccountError(error instanceof Error ? error.message : 'Chargement du personnage impossible.');
      }
      return;
    }
    if (forceNew) {
      clearSavedGameState(clean);
      setActiveState(createNewGameState(clean, heroClass, god));
      return;
    }
    const loaded = loadGameState(clean);
    if (loaded) {
      setActiveState(loaded);
    } else {
      setActiveState(createNewGameState(clean, heroClass, god));
    }
  };

  const handleSaveState = useCallback((state: GameProgressState) => {
    if (activeCharacterId) {
      void saveCharacter(activeCharacterId, state).catch((error) => {
        console.error('Sauvegarde du personnage impossible:', error);
      });
    }
  }, [activeCharacterId]);

  if (activeState) {
    return (
      <GameCanvas
        server={server}
        initialState={activeState}
        onSaveState={handleSaveState}
        onLeave={() => {
          setActiveState(null);
          setActiveCharacterId(null);
        }}
      />
    );
  }

  return (
    <TitleScreen
      servers={DEFAULT_SERVERS}
      selectedServer={server}
      onSelectServer={setServer}
      selectedClass={heroClass}
      onSelectClass={setHeroClass}
      selectedGod={god}
      onSelectGod={setGod}
      heroName={heroName}
      onChangeHeroName={(name) => setHeroName(cleanName(name))}
      onEnterGame={handleEnterGame}
      account={account}
      accountError={accountError}
      accountCharacters={characters}
      selectedCharacterId={selectedCharacterId}
      onSelectCharacter={handleSelectCharacter}
      onAuthenticated={handleAuthenticated}
      onLogout={() => { void handleLogout(); }}
    />
  );
}
