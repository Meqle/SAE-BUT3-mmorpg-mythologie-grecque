// connexion WebSocket au serveur de jeu
import {
  EnemyWorldState,
  CombatVisualEvent,
  GodAffinity,
  JoinRequestPacket,
  PacketType,
  PlayerInputPacket,
  PlayerState,
  ViewMode,
  ZoneId
} from '@greek-myth/shared';

interface ConnectionOptions {
  roomId: string;
  username: string;
  god: GodAffinity;
  getViewMode: () => ViewMode;
  onStatus: (status: string) => void;
  onPartyInvite: (invite: { inviteId: string; inviterName: string }) => void;
}

export interface Connection {
  // derniers etats recus du serveur, indexes par id de joueur
  players: Map<string, PlayerState>;
  enemies: Map<string, EnemyWorldState>;
  getPlayerId: () => string | null;
  getInterpolatedPlayer: (id: string, renderTime: number) => PlayerState | undefined;
  getInterpolatedEnemy: (id: string, renderTime: number) => EnemyWorldState | undefined;
  sendInput: (state: Omit<PlayerInputPacket, 'type' | 'timestamp'>) => void;
  sendEnemyDefinitions: (zoneId: ZoneId, spawns: { id: string; maxHp: number; x: number; y: number }[]) => void;
  sendEnemyDamage: (zoneId: ZoneId, spawnId: string, damage: number) => void;
  sendEnemyPositions: (zoneId: ZoneId, positions: { id: string; x: number; y: number; state: EnemyWorldState['state']; stateTimer: number; aimAngle: number; dashVx: number; dashVy: number }[]) => void;
  isEnemyHost: () => boolean;
  sendPlayerDamage: (targetId: string, damage: number, angle: number) => void;
  inviteToParty: (targetId: string) => void;
  respondToPartyInvite: (inviteId: string, accept: boolean) => void;
  leaveParty: () => void;
  sendCombatVisuals: (zoneId: ZoneId, sourceType: 'player' | 'enemy', events: CombatVisualEvent[]) => void;
  drainCombatVisuals: () => { sourceType: 'player' | 'enemy'; event: CombatVisualEvent }[];
  close: () => void;
}

export function connect(options: ConnectionOptions): Connection {
  const players = new Map<string, PlayerState>();
  const playerHistory = new Map<string, { receivedAt: number; state: PlayerState }[]>();
  const enemies = new Map<string, EnemyWorldState>();
  const enemyHistory = new Map<string, { receivedAt: number; state: EnemyWorldState }[]>();
  const combatVisuals: { sourceType: 'player' | 'enemy'; event: CombatVisualEvent }[] = [];
  let playerId: string | null = null;
  let closedByUs = false;
  let enemyHostId: string | null = null;
  let pendingEnemyDefinitions: { zoneId: ZoneId; spawns: { id: string; maxHp: number; x: number; y: number }[] } | null = null;

  // meme hote que la page : Vite (dev) ou Nginx (Docker) relaie /ws vers le serveur
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const socket = new WebSocket(`${protocol}//${window.location.host}/ws`);

  const send = (packet: object) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(packet));
  };

  const setPlayers = (list: Record<string, PlayerState>) => {
    const receivedAt = performance.now();
    players.clear();
    for (const [id, state] of Object.entries(list)) {
      players.set(id, state);
      const history = playerHistory.get(id) ?? [];
      history.push({ receivedAt, state });
      if (history.length > 6) history.shift();
      playerHistory.set(id, history);
    }
    for (const id of playerHistory.keys()) {
      if (!players.has(id)) playerHistory.delete(id);
    }
  };

  const getInterpolatedPlayer = (id: string, renderTime: number): PlayerState | undefined => {
    const history = playerHistory.get(id);
    if (!history?.length) return players.get(id);
    const targetTime = renderTime - 100;
    let before = history[0];
    let after: (typeof history)[number] | undefined;
    for (const snapshot of history) {
      if (snapshot.receivedAt <= targetTime) before = snapshot;
      else {
        after = snapshot;
        break;
      }
    }
    if (!after) {
      const extrapolation = Math.min(Math.max((targetTime - before.receivedAt) / 1000, 0), 0.08);
      return {
        ...before.state,
        position: {
          ...before.state.position,
          x: before.state.position.x + before.state.position.vx * extrapolation,
          y: before.state.position.y + before.state.position.vy * extrapolation
        }
      };
    }
    const progress = Math.max(0, Math.min(1, (targetTime - before.receivedAt) / (after.receivedAt - before.receivedAt)));
    return {
      ...(progress < 0.5 ? before.state : after.state),
      position: {
        ...before.state.position,
        x: before.state.position.x + (after.state.position.x - before.state.position.x) * progress,
        y: before.state.position.y + (after.state.position.y - before.state.position.y) * progress,
        vx: before.state.position.vx + (after.state.position.vx - before.state.position.vx) * progress,
        vy: before.state.position.vy + (after.state.position.vy - before.state.position.vy) * progress,
        direction: progress < 0.5 ? before.state.position.direction : after.state.position.direction
      }
    };
  };

  const getInterpolatedEnemy = (id: string, renderTime: number): EnemyWorldState | undefined => {
    const history = enemyHistory.get(id);
    if (!history?.length) return enemies.get(id);
    const targetTime = renderTime - 100;
    let before = history[0];
    let after: (typeof history)[number] | undefined;
    for (const snapshot of history) {
      if (snapshot.receivedAt <= targetTime) before = snapshot;
      else {
        after = snapshot;
        break;
      }
    }
    if (!after) {
      const extrapolation = Math.min(Math.max((targetTime - before.receivedAt) / 1000, 0), 0.08);
      return { ...before.state, x: before.state.x + before.state.dashVx * extrapolation, y: before.state.y + before.state.dashVy * extrapolation };
    }
    const progress = Math.max(0, Math.min(1, (targetTime - before.receivedAt) / (after.receivedAt - before.receivedAt)));
    return {
      ...(progress < 0.5 ? before.state : after.state),
      x: before.state.x + (after.state.x - before.state.x) * progress,
      y: before.state.y + (after.state.y - before.state.y) * progress
    };
  };

  socket.addEventListener('open', () => {
    const packet: JoinRequestPacket = {
      type: PacketType.JOIN_REQUEST,
      timestamp: Date.now(),
      roomId: options.roomId,
      username: options.username,
      god: options.god
    };
    send(packet);
  });

  socket.addEventListener('message', (event) => {
    let msg;
    try {
      msg = JSON.parse(String(event.data));
    } catch {
      options.onStatus('Message réseau invalide');
      return;
    }
    if (msg.type === PacketType.ERROR) {
      options.onStatus(msg.message || 'Erreur de connexion');
    } else if (msg.type === PacketType.PARTY_INVITE_RECEIVED && typeof msg.inviteId === 'string' && typeof msg.inviterName === 'string') {
      options.onPartyInvite({ inviteId: msg.inviteId, inviterName: msg.inviterName });
    } else if (msg.type === PacketType.COMBAT_VISUALS && Array.isArray(msg.events)) {
      for (const entry of msg.events) {
        if (entry && typeof entry === 'object' && ((entry as { sourceType?: unknown }).sourceType === 'player' || (entry as { sourceType?: unknown }).sourceType === 'enemy')) {
          const value = entry as { sourceType: 'player' | 'enemy'; event: CombatVisualEvent };
          combatVisuals.push(value);
        }
      }
    } else if (msg.type === PacketType.JOIN_RESPONSE && msg.playerId && msg.players) {
      playerId = msg.playerId;
      setPlayers(msg.players);
      options.onStatus('Connecté');
      if (pendingEnemyDefinitions) send({ type: PacketType.ZONE_ENEMIES, timestamp: Date.now(), ...pendingEnemyDefinitions });
    } else if (msg.type === PacketType.WORLD_TICK && msg.players) {
      setPlayers(msg.players);
      const receivedAt = performance.now();
      enemies.clear();
      for (const [id, state] of Object.entries(msg.enemies ?? {})) {
        const mobState = state as EnemyWorldState;
        enemies.set(id, mobState);
        const history = enemyHistory.get(id) ?? [];
        history.push({ receivedAt, state: mobState });
        if (history.length > 6) history.shift();
        enemyHistory.set(id, history);
      }
      for (const id of enemyHistory.keys()) {
        if (!enemies.has(id)) enemyHistory.delete(id);
      }
      enemyHostId = typeof msg.enemyHostId === 'string' ? msg.enemyHostId : null;
    }
  });

  socket.addEventListener('close', () => {
    if (!closedByUs) options.onStatus('Déconnecté');
  });
  socket.addEventListener('error', () => options.onStatus('Serveur inaccessible'));

  return {
    players,
    enemies,
    getPlayerId: () => playerId,
    getInterpolatedPlayer,
    getInterpolatedEnemy,
    sendInput: (state) => {
      const packet: PlayerInputPacket = { type: PacketType.PLAYER_INPUT, timestamp: Date.now(), ...state };
      send(packet);
    },
    sendEnemyDefinitions: (zoneId, spawns) => {
      pendingEnemyDefinitions = { zoneId, spawns };
      if (playerId) send({ type: PacketType.ZONE_ENEMIES, timestamp: Date.now(), ...pendingEnemyDefinitions });
    },
    sendEnemyDamage: (zoneId, spawnId, damage) => {
      send({ type: PacketType.ENEMY_DAMAGE, timestamp: Date.now(), zoneId, spawnId, damage });
    },
    sendEnemyPositions: (zoneId, positions) => {
      if (playerId && enemyHostId === playerId) {
        send({ type: PacketType.ENEMY_POSITIONS, timestamp: Date.now(), zoneId, positions });
      }
    },
    isEnemyHost: () => Boolean(playerId && enemyHostId === playerId),
    sendPlayerDamage: (targetId, damage, angle) => {
      send({ type: PacketType.PLAYER_DAMAGE, timestamp: Date.now(), targetId, damage, angle });
    },
    inviteToParty: (targetId) => {
      send({ type: PacketType.PARTY_INVITE, timestamp: Date.now(), targetId });
    },
    respondToPartyInvite: (inviteId, accept) => {
      send({ type: PacketType.PARTY_RESPONSE, timestamp: Date.now(), inviteId, accept });
    },
    leaveParty: () => {
      send({ type: PacketType.PARTY_LEAVE, timestamp: Date.now() });
    },
    sendCombatVisuals: (zoneId, sourceType, events) => {
      if (events.length > 0) send({ type: PacketType.COMBAT_VISUALS, timestamp: Date.now(), zoneId, sourceType, events });
    },
    drainCombatVisuals: () => combatVisuals.splice(0, combatVisuals.length),
    close: () => {
      closedByUs = true;
      socket.close();
    }
  };
}
