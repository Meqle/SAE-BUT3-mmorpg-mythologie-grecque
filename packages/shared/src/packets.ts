// paquets echanges sur le WebSocket
import type { GodAffinity, PlayerPosition, PlayerState, ViewMode, ZoneId } from './types.js';

export enum PacketType {
  JOIN_REQUEST = "JOIN_REQUEST",
  PLAYER_INPUT = "PLAYER_INPUT",
  ZONE_ENEMIES = "ZONE_ENEMIES",
  ENEMY_DAMAGE = "ENEMY_DAMAGE",
  ENEMY_POSITIONS = "ENEMY_POSITIONS",
  PLAYER_DAMAGE = "PLAYER_DAMAGE",
  PARTY_INVITE = "PARTY_INVITE",
  PARTY_RESPONSE = "PARTY_RESPONSE",
  PARTY_LEAVE = "PARTY_LEAVE",
  PARTY_INVITE_RECEIVED = "PARTY_INVITE_RECEIVED",
  COMBAT_VISUALS = "COMBAT_VISUALS",
  SWITCH_VIEW_REQUEST = "SWITCH_VIEW_REQUEST",
  CHAT_SEND = "CHAT_SEND",
  JOIN_RESPONSE = "JOIN_RESPONSE",
  WORLD_TICK = "WORLD_TICK",
  PLAYER_JOINED = "PLAYER_JOINED",
  PLAYER_LEFT = "PLAYER_LEFT",
  VIEW_SWITCHED = "VIEW_SWITCHED",
  CHAT_BROADCAST = "CHAT_BROADCAST",
  ERROR = "ERROR"
}

export interface BasePacket {
  type: PacketType;
  timestamp: number;
}

export interface JoinRequestPacket extends BasePacket {
  type: PacketType.JOIN_REQUEST;
  roomId: string;
  username: string;
  god: GodAffinity;
}

export interface JoinResponsePacket extends BasePacket {
  type: PacketType.JOIN_RESPONSE;
  playerId: string;
  players: Record<string, PlayerState>;
}

export interface PlayerInputPacket extends BasePacket {
  type: PacketType.PLAYER_INPUT;
  zoneId: ZoneId;
  position: PlayerPosition;
  hp: number;
  maxHp: number;
  pvpEnabled: boolean;
  keys: {
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
    jump?: boolean;
  };
}

export interface SwitchViewRequestPacket extends BasePacket {
  type: PacketType.SWITCH_VIEW_REQUEST;
  viewMode: ViewMode;
}

export interface WorldTickPacket extends BasePacket {
  type: PacketType.WORLD_TICK;
  tickNumber: number;
  enemyHostId: string | null;
  players: Record<string, PlayerState>;
  enemies: Record<string, EnemyWorldState>;
}

export interface EnemyWorldState {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnAt: number | null;
  state: 'patrol' | 'chase' | 'windup' | 'dashing' | 'cooldown';
  stateTimer: number;
  aimAngle: number;
  dashVx: number;
  dashVy: number;
}

export type CombatVisualEvent =
  | { kind: 'slash'; x: number; y: number; angle: number; radius: number; color: number; slashKind: 'arc' | 'ring' | 'bolt' }
  | { kind: 'projectile'; x: number; y: number; vx: number; vy: number; damage: number; radius: number; fromPlayer: boolean; life: number; color: number; style: 'arrow' | 'orb' | 'wave' | 'feather' | 'fireball' | 'venom'; piercing?: boolean }
  | { kind: 'hazard'; x: number; y: number; radius: number; delay: number; damage: number; color: number };

export interface ServerErrorPacket extends BasePacket {
  type: PacketType.ERROR;
  message: string;
}
