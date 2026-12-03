import type { GodAffinity } from '@greek-myth/shared';
import type { HeroClassId } from './data/classes';
import type { GameProgressState } from './state/gameState';
import { getComputedStats } from './state/gameState';

export interface AccountSummary {
  id: number;
  pseudo: string;
  email: string;
  role: string;
  dateCreation: string;
}

export interface AccountCharacterSummary {
  id: number;
  heroName: string;
  heroClass: HeroClassId;
  god: GodAffinity;
  level: number;
  zoneId: string;
  savedAt: string;
}

export interface AccountCharacter extends GameProgressState {
  id: number;
  maxHp: number;
  position?: { x: number; y: number };
}

export interface FriendAccount {
  id: number;
  pseudo: string;
  dateDemande?: string;
  online?: boolean;
  personnages?: AccountCharacterSummary[];
}

export interface FriendList {
  amis: FriendAccount[];
  demandesRecues: FriendAccount[];
  demandesEnvoyees: FriendAccount[];
}

export async function accountRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(path, { ...init, headers, credentials: 'same-origin' });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { erreur?: string } | null;
    throw new Error(body?.erreur ?? 'La requête a échoué.');
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function authenticate(
  mode: 'login' | 'register',
  values: { identifiant: string; email?: string; pseudo?: string; motDePasse: string }
): Promise<AccountSummary> {
  const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
  const payload = mode === 'login'
    ? { identifiant: values.identifiant, motDePasse: values.motDePasse }
    : { email: values.email, pseudo: values.pseudo, motDePasse: values.motDePasse };
  const result = await accountRequest<{ compte: AccountSummary }>(endpoint, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return result.compte;
}

export async function restoreAccount(): Promise<AccountSummary> {
  const result = await accountRequest<{ compte: AccountSummary }>('/api/auth/me');
  return result.compte;
}

export async function logoutAccount(): Promise<void> {
  await accountRequest<void>('/api/auth/logout', { method: 'POST' });
}

export async function listCharacters(): Promise<AccountCharacterSummary[]> {
  const result = await accountRequest<{ personnages: AccountCharacterSummary[] }>('/api/characters');
  return result.personnages;
}

export async function loadCharacter(id: number): Promise<AccountCharacter> {
  const result = await accountRequest<{ personnage: AccountCharacter }>(`/api/characters/${id}`);
  return result.personnage;
}

export async function createCharacter(values: { heroName: string; heroClass: HeroClassId; god: GodAffinity }): Promise<AccountCharacter> {
  const result = await accountRequest<{ personnage: AccountCharacter }>('/api/characters', {
    method: 'POST',
    body: JSON.stringify(values)
  });
  return result.personnage;
}

export async function saveCharacter(id: number, state: GameProgressState): Promise<void> {
  await accountRequest(`/api/characters/${id}/save`, {
    method: 'PUT',
    body: JSON.stringify({ ...state, maxHp: getComputedStats(state).maxHp })
  });
}

export function requestFriend(pseudo: string): Promise<{ statut: 'pending' | 'accepted'; pseudo: string }> {
  return accountRequest('/api/friends/requests', {
    method: 'POST',
    body: JSON.stringify({ pseudo })
  });
}

export function getFriends(): Promise<FriendList> {
  return accountRequest('/api/friends');
}

export function acceptFriendRequest(id: number): Promise<void> {
  return accountRequest(`/api/friends/requests/${id}/accept`, { method: 'POST' });
}

export function declineFriendRequest(id: number): Promise<void> {
  return accountRequest(`/api/friends/requests/${id}`, { method: 'DELETE' });
}

export function removeFriend(id: number): Promise<void> {
  return accountRequest(`/api/friends/${id}`, { method: 'DELETE' });
}