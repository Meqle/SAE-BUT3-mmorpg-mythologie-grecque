import cors from 'cors';
import express from 'express';
import { createServer } from 'http';
import { randomUUID } from 'crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { routeurAuth } from './auth/routes.js';
import { routeurClassement } from './classement/routes.js';
import { routeurPersonnages } from './personnages/routes.js';
import type {
  GodAffinity,
  JoinRequestPacket,
  PlayerInputPacket,
  PlayerState,
  WorldTickPacket
} from '@greek-myth/shared';
import { portalAt, SPAWN_POINT, stepMovement } from '@greek-myth/shared';

const app = express();
app.use(cors());
app.use(express.json({ limit: '16kb' }));

// API d'authentification (pôle Base de données)
app.use('/api/auth', routeurAuth);
app.use('/api/classement', routeurClassement);
app.use('/api/characters', routeurPersonnages);

const PORT = Number(process.env.PORT || 3001);
const TICK_RATE = 20;
const MAX_PLAYERS_PER_ROOM = 200;
const MAX_ROOMS = 100;
const MAX_MESSAGES_PER_SECOND = 60;
const httpServer = createServer(app);
const wss = new WebSocketServer({
  server: httpServer,
  path: '/ws',
  maxPayload: 4096,
  perMessageDeflate: false
});

interface PlayerSession {
  socket: WebSocket;
  state: PlayerState;
  keys: PlayerInputPacket['keys'];
  previousJump: boolean;
}

const rooms = new Map<string, Map<string, PlayerSession>>();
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
    && (value.god === null || value.god === undefined || isGodAffinity(value.god));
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
  if (!username || !isRoomId(packet.roomId) || (packet.god != null && !isGodAffinity(packet.god))) {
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
      god: packet.god ?? null,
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
      currentRoomId: packet.roomId
    },
    keys: { up: false, down: false, left: false, right: false },
    previousJump: false,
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
  const room = rooms.get(session.state.currentRoomId);
  room?.delete(session.state.id);
  if (room?.size === 0) rooms.delete(session.state.currentRoomId);
}

function updatePlayer(session: PlayerSession, deltaSeconds: number): void {
  const { state, keys } = session;
  const position = state.position;
  const horizontal = Number(keys.right) - Number(keys.left);
  const vertical = Number(keys.down) - Number(keys.up);
  const jumpStarted = Boolean(keys.jump) && !session.previousJump;
  session.previousJump = Boolean(keys.jump);

  if (horizontal < 0) position.direction = 'left';
  else if (horizontal > 0) position.direction = 'right';
  else if (vertical < 0) position.direction = 'up';
  else if (vertical > 0) position.direction = 'down';

  stepMovement(position, {
    up: keys.up,
    down: keys.down,
    left: keys.left,
    right: keys.right,
    jumpStarted
  }, state.viewMode, deltaSeconds);

  const portal = portalAt(position, state.viewMode);
  if (portal) {
    state.viewMode = portal.to;
    Object.assign(position, {
      x: portal.spawnX,
      y: portal.spawnY,
      vx: 0,
      vy: 0,
      isGrounded: true
    });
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
      if (!isBooleanKeys(packet.keys)) {
        sendError(socket, 'Les commandes de déplacement sont invalides.');
        return;
      }
      session.keys = packet.keys;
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
  const deltaSeconds = 1 / TICK_RATE;
  tickNumber += 1;

  for (const [roomId, room] of rooms) {
    for (const session of room.values()) {
      updatePlayer(session, deltaSeconds);
    }

    const packet: WorldTickPacket = {
      type: 'WORLD_TICK' as WorldTickPacket['type'],
      timestamp: Date.now(),
      tickNumber,
      players: Object.fromEntries(
        Array.from(room, ([id, session]) => [id, session.state])
      )
    };
    const serialized = JSON.stringify(packet);
    for (const session of room.values()) {
      if (session.socket.readyState === WebSocket.OPEN) {
        session.socket.send(serialized);
      }
    }
    if (room.size === 0) rooms.delete(roomId);
  }
}, 1000 / TICK_RATE);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Serveur démarré sur le port ${PORT}`);
});
