import cors from 'cors';
import express from 'express';
import { createServer } from 'http';
import { randomUUID } from 'crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { routeurAuth } from './auth/routes.js';
import { routeurClassement } from './classement/routes.js';
import { routeurPersonnages } from './personnages/routes.js';
import { routeurAmis } from './amis/routes.js';
import type {
  EnemyWorldState,
  CombatVisualEvent,
  GodAffinity,
  JoinRequestPacket,
  PlayerInputPacket,
  PlayerState,
  WorldTickPacket
} from '@greek-myth/shared';
import { portalAt, SPAWN_POINT } from '@greek-myth/shared';

const app = express();
app.use(cors());
app.use(express.json({ limit: '16kb' }));

// API d'authentification (pôle Base de données)
app.use('/api/auth', routeurAuth);
app.use('/api/classement', routeurClassement);
app.use('/api/characters', routeurPersonnages);
app.use('/api/friends', routeurAmis);

const PORT = Number(process.env.PORT || 3001);
const TICK_RATE = 20;
const MAX_PLAYERS_PER_ROOM = 200;
const MAX_ROOMS = 100;
const MAX_MESSAGES_PER_SECOND = 60;
const httpServer = createServer(app);
const wss = new WebSocketServer({
  server: httpServer,
  path: '/ws',
  maxPayload: 16384,
  perMessageDeflate: false
});

interface PlayerSession {
  socket: WebSocket;
  state: PlayerState;
  keys: PlayerInputPacket['keys'];
  previousJump: boolean;
  lastPvpDamageAt: number;
  lastPvpAttackAt: number;
}

interface PendingPartyInvite {
  id: string;
  inviterId: string;
  inviteeId: string;
  roomId: string;
  partyId: string;
  expiresAt: number;
}

const rooms = new Map<string, Map<string, PlayerSession>>();
const roomEnemies = new Map<string, Map<string, EnemyWorldState>>();
const zoneEnemyHosts = new Map<string, string>();
const pendingPartyInvites = new Map<string, PendingPartyInvite>();
const messageWindows = new WeakMap<WebSocket, { startedAt: number; count: number }>();
let tickNumber = 0;

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

function send(socket: WebSocket, packet: object): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(packet));
  }
}

function sendError(socket: WebSocket, message: string): void {
  send(socket, { type: 'ERROR', timestamp: Date.now(), message });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isGodAffinity(value: unknown): value is GodAffinity {
  return value === 'ZEUS' || value === 'POSEIDON' || value === 'HADES'
    || value === 'ATHENA' || value === 'ARES' || value === 'APOLLO';
}

function isJoinRequestPacket(value: Record<string, unknown>): value is Record<string, unknown> & JoinRequestPacket {
  return value.type === 'JOIN_REQUEST'
    && typeof value.timestamp === 'number'
    && typeof value.roomId === 'string'
    && typeof value.username === 'string'
    && isGodAffinity(value.god);
}

function isBooleanKeys(value: unknown): value is PlayerInputPacket['keys'] {
  if (!isRecord(value)) return false;
  return ['up', 'down', 'left', 'right'].every((key) => typeof value[key] === 'boolean')
    && (value.jump === undefined || typeof value.jump === 'boolean');
}

function isRoomId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(value);
}

function joinRoom(socket: WebSocket, packet: JoinRequestPacket): void {
  if (sessions.has(socket)) {
    sendError(socket, 'Cette connexion a déjà rejoint une salle.');
    return;
  }

  const username = packet.username.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 20);
  if (!username || !isRoomId(packet.roomId) || !isGodAffinity(packet.god)) {
    sendError(socket, 'La demande de connexion contient des informations invalides.');
    return;
  }

  let room = rooms.get(packet.roomId);
  if (!room && rooms.size >= MAX_ROOMS) {
    sendError(socket, 'Le serveur héberge déjà le nombre maximal de salles.');
    return;
  }
  if (!room) {
    room = new Map();
    rooms.set(packet.roomId, room);
  }
  if (room.size >= MAX_PLAYERS_PER_ROOM) {
    sendError(socket, 'Cette salle est complète.');
    return;
  }

  const playerId = randomUUID();
  const session: PlayerSession = {
    socket,
    state: {
      id: playerId,
      username,
      god: packet.god,
      level: 1,
      hp: 100,
      maxHp: 100,
      position: {
        x: SPAWN_POINT.x,
        y: SPAWN_POINT.y,
        vx: 0,
        vy: 0,
        direction: 'down',
        isGrounded: true
      },
      viewMode: 'top-down',
      currentZoneId: 'agora',
      currentRoomId: packet.roomId,
      pvpEnabled: false,
      partyId: null
    },
    keys: { up: false, down: false, left: false, right: false },
    previousJump: false,
    lastPvpDamageAt: 0,
    lastPvpAttackAt: 0
  };

  room.set(playerId, session);
  sessions.set(socket, session);

  const players = Object.fromEntries(
    Array.from(room, ([id, player]) => [id, player.state])
  );
  send(socket, {
    type: 'JOIN_RESPONSE',
    timestamp: Date.now(),
    playerId,
    players
  });
}

const sessions = new Map<WebSocket, PlayerSession>();

function removePlayer(socket: WebSocket): void {
  const session = sessions.get(socket);
  if (!session) return;

  sessions.delete(socket);
  for (const [inviteId, invite] of pendingPartyInvites) {
    if (invite.inviterId === session.state.id || invite.inviteeId === session.state.id) {
      pendingPartyInvites.delete(inviteId);
    }
  }
  const room = rooms.get(session.state.currentRoomId);
  room?.delete(session.state.id);
  if (room?.size === 0) rooms.delete(session.state.currentRoomId);
}

const ZONE_VIEW_MODES: Record<PlayerState['currentZoneId'], PlayerState['viewMode']> = {
  agora: 'top-down',
  plaines: 'top-down',
  sanctuaire: 'top-down',
  rivage: 'side-view',
  labyrinthe: 'top-down',
  marecages: 'top-down',
  taverne_interieur: 'side-view',
  forge_interieur: 'side-view',
  apothicairerie_interieur: 'side-view'
};

const ZONE_BOUNDS: Record<PlayerState['currentZoneId'], { width: number; height: number }> = {
  agora: { width: 2400, height: 1760 },
  plaines: { width: 1840, height: 1120 },
  sanctuaire: { width: 1600, height: 1020 },
  rivage: { width: 1600, height: 540 },
  labyrinthe: { width: 2480, height: 1720 },
  marecages: { width: 1760, height: 1140 },
  taverne_interieur: { width: 401, height: 238 },
  forge_interieur: { width: 482, height: 176 },
  apothicairerie_interieur: { width: 536, height: 176 }
};

function isPlayerPosition(value: unknown): value is PlayerInputPacket['position'] {
  if (!isRecord(value)) return false;
  return ['x', 'y', 'vx', 'vy'].every((key) => typeof value[key] === 'number' && Number.isFinite(value[key]))
    && ['left', 'right', 'up', 'down'].includes(String(value.direction))
    && (value.isGrounded === undefined || typeof value.isGrounded === 'boolean');
}

function isPlayerInputPacket(value: Record<string, unknown>): value is Record<string, unknown> & PlayerInputPacket {
  return isBooleanKeys(value.keys)
    && typeof value.zoneId === 'string'
    && Object.hasOwn(ZONE_VIEW_MODES, value.zoneId)
    && isPlayerPosition(value.position)
    && typeof value.hp === 'number' && Number.isFinite(value.hp)
    && typeof value.maxHp === 'number' && Number.isFinite(value.maxHp) && value.maxHp > 0
    && typeof value.pvpEnabled === 'boolean';
}

function isCombatVisualEvent(value: unknown): value is CombatVisualEvent {
  if (!isRecord(value) || typeof value.kind !== 'string') return false;
  const numeric = (keys: string[]) => keys.every((key) => typeof value[key] === 'number' && Number.isFinite(value[key]));
  if (value.kind === 'slash') {
    return numeric(['x', 'y', 'angle', 'radius', 'color'])
      && typeof value.slashKind === 'string'
      && ['arc', 'ring', 'bolt'].includes(value.slashKind);
  }
  if (value.kind === 'projectile') {
    return numeric(['x', 'y', 'vx', 'vy', 'damage', 'radius', 'life', 'color'])
      && typeof value.fromPlayer === 'boolean'
      && typeof value.style === 'string'
      && ['arrow', 'orb', 'wave', 'feather', 'fireball', 'venom'].includes(value.style);
  }
  if (value.kind === 'hazard') return numeric(['x', 'y', 'radius', 'delay', 'damage', 'color']);
  return false;
}

function enemyRoomKey(roomId: string, zoneId: string): string {
  return `${roomId}:${zoneId}`;
}

function sendZoneTick(roomId: string, zoneId: PlayerState['currentZoneId'], room: Map<string, PlayerSession>): void {
  const key = enemyRoomKey(roomId, zoneId);
  const enemies = roomEnemies.get(key) ?? new Map<string, EnemyWorldState>();
  let enemyHostId = zoneEnemyHosts.get(key);
  if (!enemyHostId || room.get(enemyHostId)?.state.currentZoneId !== zoneId) {
    enemyHostId = Array.from(room).find(([, player]) => player.state.currentZoneId === zoneId)?.[0];
    if (enemyHostId) zoneEnemyHosts.set(key, enemyHostId);
    else zoneEnemyHosts.delete(key);
  }
  const now = Date.now();
  for (const [spawnId, enemy] of enemies) {
    if (!enemy.alive && enemy.respawnAt !== null && enemy.respawnAt <= now) {
      enemies.set(spawnId, { ...enemy, x: enemy.homeX, y: enemy.homeY, hp: enemy.maxHp, alive: true, respawnAt: null });
    }
  }
  roomEnemies.set(key, enemies);
  const players = Object.fromEntries(
    Array.from(room).filter(([, session]) => session.state.currentZoneId === zoneId)
      .map(([id, session]) => [id, session.state])
  );
  const packet: WorldTickPacket = {
    type: 'WORLD_TICK' as WorldTickPacket['type'],
    timestamp: now,
    tickNumber,
    enemyHostId: enemyHostId ?? null,
    players,
    enemies: Object.fromEntries(enemies)
  };
  const serialized = JSON.stringify(packet);
  for (const session of room.values()) {
    if (session.state.currentZoneId === zoneId && session.socket.readyState === WebSocket.OPEN) {
      session.socket.send(serialized);
    }
  }
}

wss.on('connection', (socket, request) => {
  if (wss.clients.size > 1000) {
    socket.close(1013, 'Server is full');
    return;
  }

  const origin = request.headers.origin;
  if (allowedOrigins?.length && (!origin || !allowedOrigins.includes(origin))) {
    socket.close(1008, 'Origin not allowed');
    return;
  }
  messageWindows.set(socket, { startedAt: Date.now(), count: 0 });

  socket.on('message', (data) => {
    const now = Date.now();
    const messageWindow = messageWindows.get(socket);
    if (messageWindow) {
      if (now - messageWindow.startedAt >= 1000) {
        messageWindow.startedAt = now;
        messageWindow.count = 0;
      }
      messageWindow.count += 1;
      if (messageWindow.count > MAX_MESSAGES_PER_SECOND) {
        socket.close(1008, 'Rate limit exceeded');
        return;
      }
    }
    const session = sessions.get(socket);

    let packet: unknown;
    try {
      packet = JSON.parse(data.toString());
    } catch {
      sendError(socket, 'Le message reçu ne contient pas de JSON valide.');
      return;
    }
    if (!isRecord(packet) || typeof packet.type !== 'string') {
      sendError(socket, 'Format de message invalide.');
      return;
    }

    if (packet.type === 'JOIN_REQUEST') {
      if (!isJoinRequestPacket(packet)) {
        sendError(socket, 'La demande de connexion est invalide.');
        return;
      }
      joinRoom(socket, packet);
      return;
    }

    if (!session) {
      sendError(socket, 'Rejoignez une salle avant d’envoyer des actions.');
      return;
    }

    if (packet.type === 'PLAYER_INPUT') {
      if (!isPlayerInputPacket(packet)) {
        sendError(socket, 'Les données de déplacement sont invalides.');
        return;
      }
      const bounds = ZONE_BOUNDS[packet.zoneId];
      if (packet.position.x < 0 || packet.position.x > bounds.width
        || packet.position.y < 0 || packet.position.y > bounds.height) {
        sendError(socket, 'La position reçue est hors de la zone.');
        return;
      }
      session.keys = packet.keys;
      session.state.currentZoneId = packet.zoneId;
      session.state.viewMode = ZONE_VIEW_MODES[packet.zoneId];
      session.state.position = packet.position;
      if (packet.hp <= session.state.hp || now - session.lastPvpDamageAt > 150) {
        session.state.hp = Math.max(0, Math.min(packet.hp, packet.maxHp));
      }
      session.state.maxHp = packet.maxHp;
      session.state.pvpEnabled = packet.pvpEnabled && packet.zoneId !== 'agora'
        && packet.zoneId !== 'taverne_interieur'
        && packet.zoneId !== 'forge_interieur'
        && packet.zoneId !== 'apothicairerie_interieur';
    } else if (packet.type === 'ZONE_ENEMIES') {
      if (typeof packet.zoneId !== 'string' || !Object.hasOwn(ZONE_VIEW_MODES, packet.zoneId)
        || !Array.isArray(packet.spawns) || packet.spawns.length > 100) {
        sendError(socket, 'La liste des créatures est invalide.');
        return;
      }
      const key = enemyRoomKey(session.state.currentRoomId, packet.zoneId as PlayerState['currentZoneId']);
      if (!roomEnemies.has(key) || (roomEnemies.get(key)?.size === 0 && packet.spawns.length > 0)) {
        const enemies = new Map<string, EnemyWorldState>();
        for (const spawn of packet.spawns) {
          if (!isRecord(spawn) || typeof spawn.id !== 'string' || spawn.id.length > 64
            || typeof spawn.maxHp !== 'number' || !Number.isFinite(spawn.maxHp) || spawn.maxHp <= 0
            || typeof spawn.x !== 'number' || !Number.isFinite(spawn.x)
            || typeof spawn.y !== 'number' || !Number.isFinite(spawn.y)) {
            sendError(socket, 'Une créature contient des données invalides.');
            return;
          }
          enemies.set(spawn.id, {
            x: spawn.x,
            y: spawn.y,
            homeX: spawn.x,
            homeY: spawn.y,
            hp: spawn.maxHp,
            maxHp: spawn.maxHp,
            alive: true,
            respawnAt: null,
            state: 'patrol',
            stateTimer: 0,
            aimAngle: 0,
            dashVx: 0,
            dashVy: 0
          });
        }
        roomEnemies.set(key, enemies);
        zoneEnemyHosts.set(key, session.state.id);
      }
    } else if (packet.type === 'ENEMY_DAMAGE') {
      if (packet.zoneId !== session.state.currentZoneId || typeof packet.spawnId !== 'string'
        || typeof packet.damage !== 'number' || !Number.isFinite(packet.damage)
        || packet.damage <= 0 || packet.damage > 1000) {
        sendError(socket, 'Le coup porté à la créature est invalide.');
        return;
      }
      const enemies = roomEnemies.get(enemyRoomKey(session.state.currentRoomId, session.state.currentZoneId));
      const enemy = enemies?.get(packet.spawnId);
      if (!enemy || !enemy.alive) return;
      const hp = Math.max(0, enemy.hp - packet.damage);
      enemies?.set(packet.spawnId, {
        ...enemy,
        hp,
        alive: hp > 0,
        respawnAt: hp > 0 ? null : Date.now() + 60_000
      });
    } else if (packet.type === 'ENEMY_POSITIONS') {
      if (typeof packet.zoneId !== 'string' || packet.zoneId !== session.state.currentZoneId
        || !Array.isArray(packet.positions) || packet.positions.length > 100) return;
      const key = enemyRoomKey(session.state.currentRoomId, session.state.currentZoneId);
      if (zoneEnemyHosts.get(key) !== session.state.id) return;
      const enemies = roomEnemies.get(key);
      const bounds = ZONE_BOUNDS[session.state.currentZoneId];
      for (const position of packet.positions) {
        if (!isRecord(position) || typeof position.id !== 'string'
          || typeof position.x !== 'number' || !Number.isFinite(position.x)
          || typeof position.y !== 'number' || !Number.isFinite(position.y)
          || position.x < 0 || position.x > bounds.width || position.y < 0 || position.y > bounds.height) continue;
        const enemy = enemies?.get(position.id);
        if (enemy?.alive) {
          const validStates = ['patrol', 'chase', 'windup', 'dashing', 'cooldown'];
          enemies?.set(position.id, {
            ...enemy,
            x: position.x,
            y: position.y,
            state: validStates.includes(String(position.state)) ? position.state as EnemyWorldState['state'] : enemy.state,
            stateTimer: typeof position.stateTimer === 'number' && Number.isFinite(position.stateTimer) ? position.stateTimer : enemy.stateTimer,
            aimAngle: typeof position.aimAngle === 'number' && Number.isFinite(position.aimAngle) ? position.aimAngle : enemy.aimAngle,
            dashVx: typeof position.dashVx === 'number' && Number.isFinite(position.dashVx) ? position.dashVx : enemy.dashVx,
            dashVy: typeof position.dashVy === 'number' && Number.isFinite(position.dashVy) ? position.dashVy : enemy.dashVy
          });
        }
      }
    } else if (packet.type === 'COMBAT_VISUALS') {
      if (packet.zoneId !== session.state.currentZoneId || (packet.sourceType !== 'player' && packet.sourceType !== 'enemy')
        || !Array.isArray(packet.events) || packet.events.length > 32) return;
      const key = enemyRoomKey(session.state.currentRoomId, session.state.currentZoneId);
      if (packet.sourceType === 'enemy' && zoneEnemyHosts.get(key) !== session.state.id) return;
      const bounds = ZONE_BOUNDS[session.state.currentZoneId];
      const events = packet.events.filter((event): event is CombatVisualEvent => {
        if (!isCombatVisualEvent(event)) return false;
        if (event.x < 0 || event.x > bounds.width || event.y < 0 || event.y > bounds.height) return false;
        return event.radius >= 0 && event.radius <= 700 && event.color >= 0 && event.color <= 0xffffff;
      }).map((event) => ({ sourceType: packet.sourceType, event }));
      const serialized = JSON.stringify({ type: 'COMBAT_VISUALS', timestamp: now, events });
      const room = rooms.get(session.state.currentRoomId);
      for (const recipient of room?.values() ?? []) {
        if (recipient !== session && recipient.state.currentZoneId === session.state.currentZoneId
          && recipient.socket.readyState === WebSocket.OPEN) recipient.socket.send(serialized);
      }
    } else if (packet.type === 'PLAYER_DAMAGE') {
      if (typeof packet.targetId !== 'string' || typeof packet.damage !== 'number'
        || !Number.isFinite(packet.damage) || packet.damage <= 0 || packet.damage > 500) {
        sendError(socket, 'Le coup porté au joueur est invalide.');
        return;
      }
      const room = rooms.get(session.state.currentRoomId);
      const target = room?.get(packet.targetId);
      const safeZone = session.state.currentZoneId === 'agora'
        || session.state.currentZoneId === 'taverne_interieur'
        || session.state.currentZoneId === 'forge_interieur'
        || session.state.currentZoneId === 'apothicairerie_interieur';
      if (!target || target === session || !session.state.pvpEnabled || !target.state.pvpEnabled
        || target.state.currentZoneId !== session.state.currentZoneId || safeZone) return;
      const dx = target.state.position.x - session.state.position.x;
      const dy = target.state.position.y - session.state.position.y;
      if (Math.hypot(dx, dy) > 200) return;
      if (now - session.lastPvpAttackAt < 250) return;
      if (typeof packet.angle !== 'number' || !Number.isFinite(packet.angle)) return;
      const targetAngle = Math.atan2(dy, dx);
      if (session.state.viewMode === 'side-view') {
        const facingRight = Math.cos(packet.angle) >= 0;
        if ((facingRight && dx < 0) || (!facingRight && dx > 0)) return;
      } else {
        const difference = Math.abs(Math.atan2(
          Math.sin(targetAngle - packet.angle),
          Math.cos(targetAngle - packet.angle)
        ));
        if (difference > 1.2) return;
      }
      session.lastPvpAttackAt = now;
      target.state.hp = Math.max(0, target.state.hp - packet.damage);
      target.lastPvpDamageAt = Date.now();
    } else if (packet.type === 'PARTY_INVITE') {
      if (typeof packet.targetId !== 'string') return;
      const room = rooms.get(session.state.currentRoomId);
      const invitee = room?.get(packet.targetId);
      if (!room || !invitee || invitee === session || invitee.state.currentZoneId !== session.state.currentZoneId) return;
      if (Math.hypot(
        invitee.state.position.x - session.state.position.x,
        invitee.state.position.y - session.state.position.y
      ) > 90) return;
      if (invitee.state.partyId) {
        sendError(socket, 'Ce joueur est déjà dans un groupe.');
        return;
      }
      const partyId = session.state.partyId ?? randomUUID();
      const members = Array.from(room.values()).filter((member) => member.state.partyId === partyId);
      if (members.length >= 8) {
        sendError(socket, 'Votre groupe est complet.');
        return;
      }
      session.state.partyId = partyId;
      const inviteId = randomUUID();
      pendingPartyInvites.set(inviteId, {
        id: inviteId,
        inviterId: session.state.id,
        inviteeId: invitee.state.id,
        roomId: session.state.currentRoomId,
        partyId,
        expiresAt: now + 30_000
      });
      send(invitee.socket, {
        type: 'PARTY_INVITE_RECEIVED',
        timestamp: now,
        inviteId,
        inviterName: session.state.username
      });
    } else if (packet.type === 'PARTY_RESPONSE') {
      if (typeof packet.inviteId !== 'string' || typeof packet.accept !== 'boolean') return;
      const invite = pendingPartyInvites.get(packet.inviteId);
      if (!invite || invite.inviteeId !== session.state.id || invite.expiresAt < now) {
        pendingPartyInvites.delete(packet.inviteId);
        return;
      }
      pendingPartyInvites.delete(packet.inviteId);
      if (!packet.accept) return;
      const room = rooms.get(invite.roomId);
      const inviter = room?.get(invite.inviterId);
      if (!inviter || !room || session.state.partyId !== null
        || inviter.state.currentZoneId !== session.state.currentZoneId
        || inviter.state.partyId !== invite.partyId) return;
      session.state.partyId = invite.partyId;
    } else if (packet.type === 'PARTY_LEAVE') {
      const partyId = session.state.partyId;
      if (!partyId) return;
      session.state.partyId = null;
      for (const [inviteId, invite] of pendingPartyInvites) {
        if (invite.inviterId === session.state.id || invite.partyId === partyId) pendingPartyInvites.delete(inviteId);
      }
    } else if (packet.type === 'SWITCH_VIEW_REQUEST') {
      if (packet.viewMode !== 'top-down' && packet.viewMode !== 'side-view') {
        sendError(socket, 'Le mode de caméra demandé est invalide.');
        return;
      }
      if (packet.viewMode !== session.state.viewMode) {
        const portal = portalAt(session.state.position, session.state.viewMode);
        if (!portal || portal.to !== packet.viewMode) {
          sendError(socket, 'Le changement de vue doit passer par un portail.');
          return;
        }
        session.state.viewMode = portal.to;
        Object.assign(session.state.position, {
          x: portal.spawnX,
          y: portal.spawnY,
          vx: 0,
          vy: 0,
          isGrounded: true
        });
      }
    } else {
      sendError(socket, 'Type de message non pris en charge.');
    }
  });

  socket.on('close', () => removePlayer(socket));
  socket.on('error', (error) => {
    console.error('Erreur WebSocket :', error.message);
    removePlayer(socket);
  });
});

setInterval(() => {
  tickNumber += 1;

  for (const [roomId, room] of rooms) {
    const zones = new Set(Array.from(room.values(), (session) => session.state.currentZoneId));
    for (const zoneId of zones) sendZoneTick(roomId, zoneId, room);
    if (room.size === 0) rooms.delete(roomId);
  }
}, 1000 / TICK_RATE);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Serveur démarré sur le port ${PORT}`);
});
