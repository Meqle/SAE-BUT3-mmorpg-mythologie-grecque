import { FormEvent, useState } from 'react';
import { LogIn, UserPlus, X } from 'lucide-react';
import { AccountSummary, authenticate } from '../../game/account';

interface AccountModalProps {
  onAuthenticated: (account: AccountSummary) => void | Promise<void>;
  onClose: () => void;
}

export function AccountModal({ onAuthenticated, onClose }: AccountModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifiant, setIdentifiant] = useState('');
  const [email, setEmail] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const account = await authenticate(mode, { identifiant, email, pseudo, motDePasse });
      await onAuthenticated(account);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Connexion impossible.');
    } finally {
      setBusy(false);
    }
  };

  const fieldStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '10px 11px',
    borderRadius: 4,
    border: '1px solid #53667c',
    background: '#101a28',
    color: '#f1f5f9',
    font: '13px Outfit, sans-serif'
  };

  return (
    <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} style={{ position: 'fixed', inset: 0, zIndex: 220, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(5, 10, 18, 0.78)' }}>
      <form onSubmit={submit} style={{ width: 'min(390px, 94vw)', display: 'flex', flexDirection: 'column', gap: 11, padding: 22, border: '2px solid #d4af37', borderRadius: 5, background: '#19283b', color: '#f1f5f9', boxShadow: '0 20px 60px rgba(0,0,0,0.6)', fontFamily: 'Outfit, sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ color: '#facc15', font: '700 17px Cinzel, serif' }}>{mode === 'login' ? 'Connexion au compte' : 'Créer un compte'}</div>
          <button type="button" aria-label="Fermer" onClick={onClose} style={{ display: 'flex', border: 0, background: 'transparent', color: '#cbd5e1', cursor: 'pointer' }}><X size={18} /></button>
        </div>
        {mode === 'register' ? (
          <>
            <label style={{ display: 'grid', gap: 5, fontSize: 12 }}>Adresse e-mail<input style={fieldStyle} type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <label style={{ display: 'grid', gap: 5, fontSize: 12 }}>Pseudo<input style={fieldStyle} autoComplete="username" minLength={3} maxLength={20} pattern="[A-Za-z0-9_-]{3,20}" required value={pseudo} onChange={(event) => setPseudo(event.target.value)} /></label>
          </>
        ) : (
          <label style={{ display: 'grid', gap: 5, fontSize: 12 }}>Pseudo ou e-mail<input style={fieldStyle} autoComplete="username" maxLength={254} required value={identifiant} onChange={(event) => setIdentifiant(event.target.value)} /></label>
        )}
        <label style={{ display: 'grid', gap: 5, fontSize: 12 }}>Mot de passe<input style={fieldStyle} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' ? 8 : 1} maxLength={128} required value={motDePasse} onChange={(event) => setMotDePasse(event.target.value)} /></label>
        {error && <div role="alert" style={{ color: '#fecaca', fontSize: 12 }}>{error}</div>}
        <button disabled={busy} type="submit" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 10, border: '1px solid #facc15', borderRadius: 4, background: busy ? '#6b5b2c' : '#d4af37', color: '#17120a', font: '700 12px Silkscreen, monospace', cursor: busy ? 'wait' : 'pointer' }}>
          {mode === 'login' ? <LogIn size={15} /> : <UserPlus size={15} />}
          {busy ? 'PATIENTEZ...' : mode === 'login' ? 'SE CONNECTER' : 'CRÉER LE COMPTE'}
        </button>
        <button type="button" onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }} style={{ padding: 6, border: 0, background: 'transparent', color: '#93c5fd', font: '12px Outfit, sans-serif', cursor: 'pointer' }}>
          {mode === 'login' ? 'Créer un compte' : 'J’ai déjà un compte'}
        </button>
      </form>
    </div>
  );
}