import { useState } from 'react';
import { GodAffinity, GODS_LORE, ServerInfo } from '@greek-myth/shared';
import type { HeroClassId } from '../../game/data/classes';
import { loadGameState } from '../../game/state/gameState';
import { PlayTab } from './tabs/PlayTab';
import { ServerTab } from './tabs/ServerTab';
import { HeroTab } from './tabs/HeroTab';
import { CreditsTab, FriendsTab, OptionsTab } from './tabs/InfoTabs';
import { useScreen } from '../../game/useScreen';
import type { AccountCharacterSummary, AccountSummary } from '../../game/account';
import { AccountModal } from './AccountModal';

interface TitleScreenProps {
  servers: ServerInfo[];
  selectedServer: ServerInfo;
  onSelectServer: (server: ServerInfo) => void;
  selectedClass: HeroClassId;
  onSelectClass: (cls: HeroClassId) => void;
  selectedGod: GodAffinity;
  onSelectGod: (god: GodAffinity) => void;
  heroName: string;
  onChangeHeroName: (name: string) => void;
  onEnterGame: (forceNew: boolean) => void;
  account: AccountSummary | null;
  accountError: string;
  accountCharacters: AccountCharacterSummary[];
  selectedCharacterId: number | null;
  onSelectCharacter: (id: number) => void;
  onAuthenticated: (account: AccountSummary) => void | Promise<void>;
  onLogout: () => void;
}

type MenuTab = 'play' | 'serveur' | 'perso' | 'amis' | 'option' | 'credits';

const MENU: { id: MenuTab; label: string; top: string }[] = [
  { id: 'play', label: 'PLAY', top: '11.80%' },
  { id: 'serveur', label: 'SERVEUR', top: '24.65%' },
  { id: 'perso', label: 'PERSO', top: '37.33%' },
  { id: 'amis', label: 'AMIS', top: '50.17%' },
  { id: 'option', label: 'OPTION', top: '63.02%' },
  { id: 'credits', label: 'CREDITS', top: '75.87%' }
];

export function TitleScreen(props: TitleScreenProps) {
  const [tab, setTab] = useState<MenuTab>('play');
  const [accountOpen, setAccountOpen] = useState(false);
  const { compact } = useScreen();
  const saved = props.account
    ? props.accountCharacters.find((character) => character.id === props.selectedCharacterId) ?? null
    : props.heroName.trim() ? loadGameState(props.heroName) : null;

  const content = (
    <>
      {tab === 'play' && (
        <PlayTab
          heroName={props.heroName}
          heroClass={props.selectedClass}
          god={GODS_LORE[props.selectedGod]}
          server={props.selectedServer}
          hasSave={Boolean(saved)}
          savedLevel={saved?.level}
          accountError={props.accountError}
          characters={props.accountCharacters}
          selectedCharacterId={props.selectedCharacterId}
          onSelectCharacter={props.onSelectCharacter}
          onEnterGame={props.onEnterGame}
        />
      )}
      {tab === 'serveur' && (
        <ServerTab servers={props.servers} selected={props.selectedServer} onSelect={props.onSelectServer} />
      )}
      {tab === 'perso' && (
        <HeroTab
          heroName={props.heroName}
          onChangeHeroName={props.onChangeHeroName}
          selectedClass={props.selectedClass}
          onSelectClass={props.onSelectClass}
          selectedGod={props.selectedGod}
          onSelectGod={props.onSelectGod}
        />
      )}
      {tab === 'amis' && <FriendsTab account={props.account} onConnect={() => setAccountOpen(true)} />}
      {tab === 'option' && <OptionsTab />}
      {tab === 'credits' && <CreditsTab />}
    </>
  );

  if (compact) {
    return (
      <div style={{
        width: '100vw',
        height: '100dvh',
        backgroundColor: '#18202d',
        backgroundImage: "url('/assets/lobby-bg.png')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        imageRendering: 'pixelated',
        display: 'flex',
        flexDirection: 'column',
        padding: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
      }}>
        <div style={{ display: 'flex', gap: 6, padding: 8, overflowX: 'auto', background: 'rgba(20, 14, 10, 0.85)', flexShrink: 0 }}>
          {MENU.map((btn) => {
            const active = tab === btn.id;
            return (
              <button
                key={btn.id}
                onClick={() => setTab(btn.id)}
                style={{
                  flexShrink: 0,
                  padding: '8px 12px',
                  fontFamily: 'Silkscreen, monospace',
                  fontSize: 11,
                  color: active ? '#1a1406' : '#e2e8f0',
                  backgroundColor: active ? '#d4af37' : '#263245',
                  border: `2px solid ${active ? '#fef08a' : '#4a5568'}`,
                  borderRadius: 4,
                  cursor: 'pointer'
                }}
              >
                {btn.label}
              </button>
            );
          })}
          <button onClick={props.account ? props.onLogout : () => setAccountOpen(true)} style={{ flexShrink: 0, padding: '8px 10px', fontFamily: 'Silkscreen, monospace', fontSize: 10, color: '#fef3c7', background: '#263245', border: '2px solid #d4af37', borderRadius: 4, cursor: 'pointer' }}>
            {props.account ? `SORTIR · ${props.account.pseudo}` : 'COMPTE'}
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
          <div style={{ width: '100%', maxWidth: 520 }}>{content}</div>
        </div>
        {accountOpen && !props.account && <AccountModal onAuthenticated={async (account) => { await props.onAuthenticated(account); setAccountOpen(false); }} onClose={() => setAccountOpen(false)} />}
      </div>
    );
  }

  return (
    <div style={{
      width: '100vw',
      height: '100dvh',
      backgroundColor: '#18202d',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      fontFamily: 'Silkscreen, monospace'
    }}>
      <div style={{
        position: 'relative',
        width: 'min(100vw, 177.78vh)',
        height: 'min(100vh, 56.25vw)',
        backgroundImage: "url('/assets/lobby-bg.png')",
        backgroundSize: '100% 100%',
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated'
      }}>
        {MENU.map((btn) => {
          const active = tab === btn.id;
          return (
            <button
              key={btn.id}
              onClick={() => setTab(btn.id)}
              title={btn.label}
              style={{
                position: 'absolute',
                left: '6.25%',
                top: btn.top,
                width: '21.75%',
                height: '10.95%',
                background: active ? 'rgba(250, 204, 21, 0.22)' : 'transparent',
                border: active ? '2px solid rgba(250, 204, 21, 0.8)' : 'none',
                borderRadius: 4,
                cursor: 'pointer',
                outline: 'none'
              }}
            />
          );
        })}

        <button onClick={props.account ? props.onLogout : () => setAccountOpen(true)} title={props.account ? `Déconnexion · ${props.account.pseudo}` : 'Compte'} style={{ position: 'absolute', top: '3%', right: '3%', zIndex: 5, padding: '8px 11px', border: '1px solid #d4af37', borderRadius: 4, background: 'rgba(16, 26, 40, 0.92)', color: '#fef3c7', font: '700 10px Silkscreen, monospace', cursor: 'pointer' }}>
          {props.account ? `SORTIR · ${props.account.pseudo}` : 'COMPTE'}
        </button>

        <div style={{
          position: 'absolute',
          left: '34%',
          top: '8%',
          width: '57%',
          height: '82%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{ width: '100%', maxHeight: '100%', overflowY: 'auto' }}>{content}</div>
        </div>
        {accountOpen && !props.account && <AccountModal onAuthenticated={async (account) => { await props.onAuthenticated(account); setAccountOpen(false); }} onClose={() => setAccountOpen(false)} />}
      </div>
    </div>
  );
}
