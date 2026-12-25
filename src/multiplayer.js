/**
 * Cliente WebSocket Multijugador en Tiempo Real de BRISA ALTA:
 * - Conecta automáticamente a ws(s)://<host>/ws
 * - Soporta crear salas privadas (código de 4 letras), unirse por código o sala GLOBAL
 * - Interpola suavemente a todos los amigos a 60 FPS (cero lag en tu movimiento local!)
 * - Sincroniza Emotes (👋 😂 🔥 🏆) y el Ranking Online compartido
 */

export class MultiplayerClient {
  constructor(callbacks = {}) {
    this.onStatusChange = callbacks.onStatusChange || (() => {});
    this.onRoomChange = callbacks.onRoomChange || (() => {});
    this.onLeaderboard = callbacks.onLeaderboard || (() => {});
    this.onFriendsPresence = callbacks.onFriendsPresence || (() => {});
    this.onRoomError = callbacks.onRoomError || (() => {});
    this.onMatchStart = callbacks.onMatchStart || (() => {});
    this.onReturnLobby = callbacks.onReturnLobby || (() => {});
    this.onRoomPause = callbacks.onRoomPause || (() => {});
    this.onPlayerEliminated = callbacks.onPlayerEliminated || (() => {});
    this.onLastSurvivor = callbacks.onLastSurvivor || (() => {});
    this.onMatchOver = callbacks.onMatchOver || (() => {});
    this.onPlayerBumped = callbacks.onPlayerBumped || (() => {});
    this.onEvent = callbacks.onEvent || (() => {});

    this.ws = null;
    this.connected = false;
    this.clientId = null;
    this.roomCode = null;
    this.roomMode = null;
    this.roomContact = false;
    this.roomStatus = 'lobby'; // 'lobby' | 'playing' | 'ended'
    this.hostId = null;
    this.localReady = false;
    this.maxPlayers = 8;
    this.onlineCount = 1;
    this.clockOffset = 0; // serverNow - (Date.now() / 1000)
    this.clockSynced = false;
    this.goAt = null;
    this.pauseAccum = 0;
    this.pendingAction = null;
    this.reconnectTimer = null;

    this.remotePlayers = new Map(); // id -> { id, name, skin, trail, x, y, targetX, targetY, ... }
    this.sendAccumulator = 0;
  }

  getWsUrl() {
    const host = (window.location.hostname || '').toLowerCase();
    const port = window.location.port || '';
    const isLocalBackend = (host === 'localhost' || host === '127.0.0.1') && port === '8090';
    const isRenderBackend = host.endsWith('.onrender.com');
    // Cuando el juego corre en CrazyGames, Poki, itch.io o App Android (Capacitor),
    // conecta directo al servidor oficial de producción en Render!
    if (!isLocalBackend && !isRenderBackend) {
      return 'wss://skyward-game.onrender.com/ws';
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    try {
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;

      ws.addEventListener('open', () => {
        this.connected = true;
        this.onStatusChange({ connected: true, roomCode: this.roomCode, onlineCount: this.onlineCount });
        if (this.pendingAction) {
          this.sendRaw(this.pendingAction);
          this.pendingAction = null;
        }
      });

      ws.addEventListener('message', (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        this.handleMessage(msg);
      });

      ws.addEventListener('close', () => {
        this.connected = false;
        this.ws = null;
        this.onStatusChange({ connected: false, roomCode: this.roomCode, onlineCount: 0 });
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => this.connect(), 2600);
      });

      ws.addEventListener('error', () => {
        // El evento close gestiona el reintento automáticamente
      });
    } catch {
      // Modo offline limpio si el entorno no soporta WebSocket
    }
  }

  sendRaw(obj) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
      return true;
    }
    return false;
  }

  createRoom(name, skin, trail, mode = 'free') {
    const msg = { type: 'create_room', name, skin, trail, mode };
    if (!this.sendRaw(msg)) {
      this.pendingAction = msg;
      this.connect();
    }
  }

  joinRoom(code, name, skin, trail, mode = 'free') {
    const clean = String(code || 'GLOBAL').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'GLOBAL';
    const msg = { type: 'join_room', code: clean, name, skin, trail, mode };
    if (!this.sendRaw(msg)) {
      this.pendingAction = msg;
      this.connect();
    }
  }

  isHost() {
    return Boolean(this.roomCode && this.hostId && this.clientId && this.hostId === this.clientId);
  }

  leaveRoom() {
    this.sendRaw({ type: 'leave_room' });
    this.roomCode = null;
    this.roomMode = null;
    this.roomStatus = 'lobby';
    this.hostId = null;
    this.localReady = false;
    this.remotePlayers.clear();
    this.emitRoomChange();
    this.onStatusChange({ connected: this.connected, roomCode: null, onlineCount: this.onlineCount });
  }

  setReady(ready) {
    if (!this.roomCode) return;
    this.localReady = this.isHost() ? true : Boolean(ready);
    this.sendRaw({ type: 'set_ready', ready: this.localReady });
  }

  setRoomMode(mode, resetLobby = false) {
    if (!this.roomCode || !this.isHost()) return;
    this.sendRaw({ type: 'set_room_mode', mode, resetLobby: Boolean(resetLobby) });
  }

  setRoomContact(contact) {
    if (!this.roomCode || !this.isHost()) return;
    this.roomContact = Boolean(contact);
    this.sendRaw({ type: 'set_room_contact', contact: this.roomContact });
  }

  sendPlayerBump(targetId, kind = 'side', dir = 1) {
    if (!this.roomCode || !this.roomContact || this.roomStatus !== 'playing') return;
    this.sendRaw({ type: 'player_bump', targetId, kind, dir });
  }

  startMatch() {
    if (!this.roomCode || !this.isHost()) return;
    this.sendRaw({ type: 'start_match' });
  }

  returnToLobby() {
    if (!this.roomCode || !this.isHost()) return;
    this.sendRaw({ type: 'return_to_lobby' });
  }

  sendPause(paused) {
    if (!this.roomCode || this.roomStatus !== 'playing') return;
    this.sendRaw({ type: 'set_pause', paused: Boolean(paused) });
  }

  sendEliminate(reason = '', meters = 0, time = 0, stars = 0) {
    if (!this.roomCode || this.roomStatus !== 'playing') return;
    this.sendRaw({
      type: 'eliminate',
      reason: String(reason || '').slice(0, 80),
      meters: Math.round(meters || 0),
      time: Math.max(0, Number(time || 0)),
      stars: Math.round(stars || 0)
    });
  }

  syncClock(serverNow) {
    if (typeof serverNow !== 'number' || !Number.isFinite(serverNow)) return;
    const sample = serverNow - Date.now() / 1000;
    if (!this.clockSynced) {
      this.clockOffset = sample;
      this.clockSynced = true;
    } else {
      // Suavizado ligero para absorber jitter de red sin dar saltos
      this.clockOffset = this.clockOffset * 0.7 + sample * 0.3;
    }
  }

  getServerNow() {
    return Date.now() / 1000 + this.clockOffset;
  }

  getMatchElapsed() {
    if (!this.goAt) return 0;
    return this.getServerNow() - this.goAt - (this.pauseAccum || 0);
  }

  emitRoomChange() {
    this.onRoomChange({
      roomCode: this.roomCode,
      roomMode: this.roomMode,
      roomContact: this.roomContact,
      roomStatus: this.roomStatus,
      hostId: this.hostId,
      isHost: this.isHost(),
      localReady: this.localReady,
      maxPlayers: this.maxPlayers,
      players: this.getRemoteList()
    });
  }

  sendEmote(emote) {
    if (!this.roomCode) return;
    this.sendRaw({ type: 'emote', emote });
  }

  submitScore(score) {
    this.sendRaw({ type: 'submit_score', ...score });
  }

  identify(name, skin) {
    this.sendRaw({ type: 'identify', name, skin });
  }

  checkFriends(names) {
    if (!Array.isArray(names) || names.length === 0) return;
    this.sendRaw({ type: 'check_friends', names });
  }

  handleMessage(msg) {
    const t = msg.type;
    if (typeof msg.serverNow === 'number') {
      this.syncClock(msg.serverNow);
    }
    if (t === 'welcome') {
      this.clientId = msg.id;
      this.onlineCount = msg.onlineCount || 1;
      if (Array.isArray(msg.leaderboard)) {
        this.onLeaderboard(msg.leaderboard);
      }
      this.onStatusChange({ connected: true, roomCode: this.roomCode, onlineCount: this.onlineCount });
    } else if (t === 'room_joined' || t === 'room_update' || t === 'match_start' || t === 'return_lobby') {
      if (msg.code) this.roomCode = msg.code;
      if (msg.mode) this.roomMode = msg.mode;
      if (typeof msg.contact === 'boolean') this.roomContact = msg.contact;
      if (msg.status) this.roomStatus = msg.status;
      if (msg.hostId) this.hostId = msg.hostId;
      if (msg.maxPlayers) this.maxPlayers = msg.maxPlayers;
      if (msg.goAt !== undefined) this.goAt = msg.goAt;
      if (typeof msg.pauseAccum === 'number') this.pauseAccum = msg.pauseAccum;

      if (Array.isArray(msg.players)) {
        const presentIds = new Set();
        const aliveSet = Array.isArray(msg.aliveIds) ? new Set(msg.aliveIds) : null;
        for (const p of msg.players) {
          if (p.id === this.clientId) {
            this.localReady = Boolean(p.ready);
            continue;
          }
          presentIds.add(p.id);
          this.upsertRemote(p);
          if (aliveSet) {
            const rp = this.remotePlayers.get(p.id);
            if (rp) rp.alive = aliveSet.has(p.id);
          }
        }
        // Limpiar jugadores que ya no están en el roster
        for (const id of Array.from(this.remotePlayers.keys())) {
          if (!presentIds.has(id)) this.remotePlayers.delete(id);
        }
      }
      if (Array.isArray(msg.leaderboard)) {
        this.onLeaderboard(msg.leaderboard);
      }

      this.emitRoomChange();
      this.onStatusChange({ connected: true, roomCode: this.roomCode, onlineCount: this.onlineCount });

      if (t === 'room_joined') {
        this.onEvent(`🌐 Conectado a la sala ${this.roomCode}`);
      } else if (t === 'match_start') {
        this.roomStatus = 'playing';
        // Asegurar que TODOS los remotos inicien marcados como vivos al empezar una nueva ronda!
        for (const rp of this.remotePlayers.values()) {
          rp.alive = true;
          rp.hp = 100;
          rp.meters = 0;
          rp.x = 255;
          rp.y = -44;
          rp.targetX = 255;
          rp.targetY = -44;
        }
        this.onMatchStart({
          code: this.roomCode,
          mode: this.roomMode || 'free',
          goAt: this.goAt,
          countdown: msg.countdown || 3.2
        });
      } else if (t === 'return_lobby') {
        this.roomStatus = 'lobby';
        this.goAt = null;
        this.pauseAccum = 0;
        this.onReturnLobby({
          code: this.roomCode,
          mode: this.roomMode || 'free',
          reason: msg.reason || 'return'
        });
      }
    } else if (t === 'room_pause') {
      if (typeof msg.pauseAccum === 'number') this.pauseAccum = msg.pauseAccum;
      this.onRoomPause({
        paused: Boolean(msg.paused),
        by: msg.by || 'Jugador',
        pauseAccum: this.pauseAccum
      });
    } else if (t === 'player_eliminated') {
      const aliveSet = Array.isArray(msg.aliveIds) ? new Set(msg.aliveIds) : null;
      if (msg.id && msg.id !== this.clientId) {
        const rp = this.remotePlayers.get(msg.id);
        if (rp) {
          rp.alive = false;
          rp.hp = 0;
        }
      }
      if (aliveSet) {
        for (const [id, rp] of this.remotePlayers.entries()) {
          rp.alive = aliveSet.has(id);
          if (!rp.alive) rp.hp = 0;
        }
      }
      this.onPlayerEliminated({
        id: msg.id,
        name: msg.name || 'Jugador',
        reason: msg.reason || '',
        aliveIds: msg.aliveIds || []
      });
    } else if (t === 'last_survivor') {
      this.onLastSurvivor({
        id: msg.id,
        name: msg.name || 'Jugador',
        isMe: msg.id === this.clientId
      });
    } else if (t === 'match_over') {
      this.roomStatus = 'ended';
      this.onMatchOver({
        mode: msg.mode || this.roomMode || 'free',
        winnerId: msg.winnerId || null,
        winnerName: msg.winnerName || null,
        winnerMeters: typeof msg.winnerMeters === 'number' ? msg.winnerMeters : null,
        winnerTime: typeof msg.winnerTime === 'number' ? msg.winnerTime : null,
        winnerSkin: msg.winnerSkin || 'classic',
        winnerHat: msg.winnerHat || 'none',
        winnerShirt: msg.winnerShirt || 'none',
        winnerBackpack: msg.winnerBackpack || 'none',
        winnerBoots: msg.winnerBoots || 'classic',
        winnerTrail: msg.winnerTrail || 'classic',
        winnerVictory: msg.winnerVictory || 'classic',
        standings: Array.isArray(msg.standings) ? msg.standings : [],
        myId: this.clientId || null,
        isWinner: Boolean(msg.winnerId && msg.winnerId === this.clientId),
        reason: msg.reason || ''
      });
    } else if (t === 'player_bumped') {
      this.onPlayerBumped({
        fromId: msg.fromId,
        fromName: msg.fromName || 'Amigo',
        kind: msg.kind === 'stomp' ? 'stomp' : 'side',
        dir: msg.dir >= 0 ? 1 : -1
      });
    } else if (t === 'room_error') {
      this.onRoomError(msg.error || 'No se pudo completar la acción en la sala.');
    } else if (t === 'room_left') {
      this.roomCode = null;
      this.roomMode = null;
      this.roomStatus = 'lobby';
      this.hostId = null;
      this.localReady = false;
      this.remotePlayers.clear();
      this.emitRoomChange();
    } else if (t === 'player_joined') {
      if (msg.hostId) this.hostId = msg.hostId;
      if (msg.mode) this.roomMode = msg.mode;
      if (msg.status) this.roomStatus = msg.status;
      if (msg.player && msg.player.id !== this.clientId) {
        this.upsertRemote(msg.player);
        this.emitRoomChange();
        this.onEvent(`👋 ${msg.player.name} entró a la sala`);
      }
    } else if (t === 'player_left') {
      const prev = this.remotePlayers.get(msg.id);
      if (prev) {
        this.remotePlayers.delete(msg.id);
        this.emitRoomChange();
        this.onEvent(`${prev.name} salió de la sala`);
      }
    } else if (t === 'player_state') {
      if (msg.id && msg.id !== this.clientId) {
        this.upsertRemote(msg);
      }
    } else if (t === 'player_emote') {
      const rp = this.remotePlayers.get(msg.id);
      if (rp) {
        rp.emote = msg.emote;
        rp.emoteTimer = 2.4;
      }
    } else if (t === 'leaderboard') {
      if (typeof msg.onlineCount === 'number') this.onlineCount = msg.onlineCount;
      if (Array.isArray(msg.leaderboard)) {
        this.onLeaderboard(msg.leaderboard);
      }
    } else if (t === 'friends_presence') {
      if (typeof msg.onlineCount === 'number') this.onlineCount = msg.onlineCount;
      this.onFriendsPresence(msg.presence || {});
    }
  }

  upsertRemote(data) {
    const st = data.state || {};
    const existing = this.remotePlayers.get(data.id);
    if (existing) {
      existing.name = data.name || existing.name;
      existing.skin = data.skin || existing.skin;
      existing.trail = data.trail || existing.trail;
      existing.hat = data.hat || existing.hat || 'none';
      existing.shirt = data.shirt || existing.shirt || 'none';
      existing.backpack = data.backpack || existing.backpack || 'none';
      existing.boots = data.boots || existing.boots || 'classic';
      existing.icon = data.icon || existing.icon || 'compass';
      if (typeof data.isHost === 'boolean') existing.isHost = data.isHost;
      if (typeof data.ready === 'boolean') existing.ready = data.ready;
      existing.targetX = st.x ?? existing.targetX;
      existing.targetY = st.y ?? existing.targetY;
      existing.vx = st.vx ?? 0;
      existing.vy = st.vy ?? 0;
      existing.facing = st.facing ?? existing.facing;
      existing.crouching = Boolean(st.crouching);
      existing.crouchBlend = st.crouchBlend ?? 0;
      existing.grounded = Boolean(st.grounded);
      existing.flyMode = Boolean(st.flyMode);
      existing.freeze = Boolean(st.freeze);
      existing.sticky = Boolean(st.sticky);
      existing.bubble = Boolean(st.bubble);
      existing.confuse = Boolean(st.confuse);
      existing.meters = st.meters ?? existing.meters;
      existing.maxMeters = st.maxMeters ?? existing.maxMeters;
      if (typeof data.alive === 'boolean') {
        existing.alive = data.alive;
      } else if (typeof st.alive === 'boolean') {
        existing.alive = st.alive;
      }
      existing.hp = existing.alive ? (st.hp ?? existing.hp) : 0;
    } else {
      const startX = st.x ?? 255;
      const startY = st.y ?? -44;
      this.remotePlayers.set(data.id, {
        id: data.id,
        name: data.name || 'Amigo',
        skin: data.skin || 'classic',
        trail: data.trail || 'classic',
        hat: data.hat || 'none',
        shirt: data.shirt || 'none',
        backpack: data.backpack || 'none',
        boots: data.boots || 'classic',
        icon: data.icon || 'compass',
        isHost: Boolean(data.isHost),
        ready: Boolean(data.ready),
        x: startX,
        y: startY,
        targetX: startX,
        targetY: startY,
        w: 34,
        h: 44,
        vx: st.vx ?? 0,
        vy: st.vy ?? 0,
        facing: st.facing ?? 1,
        crouching: Boolean(st.crouching),
        crouchBlend: st.crouchBlend ?? 0,
        grounded: Boolean(st.grounded),
        flyMode: Boolean(st.flyMode),
        freeze: Boolean(st.freeze),
        sticky: Boolean(st.sticky),
        bubble: Boolean(st.bubble),
        confuse: Boolean(st.confuse),
        meters: st.meters ?? 0,
        maxMeters: st.maxMeters ?? 0,
        alive: st.alive !== false,
        hp: st.hp ?? 100,
        runCycle: 0,
        emote: null,
        emoteTimer: 0
      });
    }
  }

  getRemoteList() {
    return Array.from(this.remotePlayers.values());
  }

  /**
   * Llamar cada frame (60 FPS): interpola suavemente a todos los jugadores remotos
   * y envía el estado del jugador local a ~20 Hz cuando estás en una sala.
   */
  tick(dt, localPayload) {
    // 1. Interpolación suave de jugadores remotos
    const lerp = Math.min(1, dt * 16);
    for (const rp of this.remotePlayers.values()) {
      rp.x += (rp.targetX - rp.x) * lerp;
      rp.y += (rp.targetY - rp.y) * lerp;
      if (rp.grounded && Math.abs(rp.vx) > 20) {
        rp.runCycle += dt * (Math.abs(rp.vx) / 26);
      } else if (rp.grounded) {
        rp.runCycle = 0;
      }
      if (rp.emoteTimer > 0) {
        rp.emoteTimer = Math.max(0, rp.emoteTimer - dt);
        if (rp.emoteTimer <= 0) rp.emote = null;
      }
    }

    // 2. Envío periódico de estado local (~20 Hz)
    if (this.roomCode && this.connected && localPayload) {
      this.sendAccumulator += dt;
      if (this.sendAccumulator >= 0.05) {
        this.sendAccumulator = 0;
        this.sendRaw({ type: 'state', ...localPayload });
      }
    }
  }
}
