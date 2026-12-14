import { PALETTE, WORLD, getSectorForMeters } from './palette.js';
import { createTowerLevel } from './level.js';
import { SoundFX } from './audio.js';
import { getTrailById, getVictoryById } from './cosmetics.js';

export class NightHawkGame {
  constructor(rankingStore, onHudUpdate, onStateChange, cosmeticsStore = null, multiplayerClient = null) {
    this.ranking = rankingStore;
    this.cosmetics = cosmeticsStore;
    this.multiplayer = multiplayerClient;
    this.onHudUpdate = onHudUpdate || (() => {});
    this.onStateChange = onStateChange || (() => {});
    this.sfx = new SoundFX();

    // Física estilo Mario Bros (ágil y precisa)
    this.physics = {
      gravity: 1650,
      maxFallSpeed: 1080,
      accelGround: 2600,
      accelAir: 1850,
      frictionGround: 2200,
      frictionAir: 350,
      maxSpeed: 335,
      jumpVelocity: -665,
      wallJumpVy: -625,
      wallJumpVx: 330,
      wallSlideMaxVy: 220,
      bounceVelocity: -985,
      stompVelocity: -700,
      coyoteMax: 0.11,
      jumpBufferMax: 0.12
    };

    this.keys = {
      left: false,
      right: false,
      down: false,
      up: false,
      turbo: false,
      jump: false,
      jumpJustPressed: false
    };

    this.state = 'title';
    this.nightModeOverride = false;
    this.nightFactor = 0;
    this.flyMode = false;
    this.usedFlyThisRun = false;

    // Modos de juego: 'free' | 'survival' | 'hardcore' | 'lava' | 'water' | 'boss' | 'darkness' | 'storm' | 'elimination'
    const validModes = ['free', 'survival', 'hardcore', 'lava', 'water', 'boss', 'darkness', 'storm', 'elimination'];
    const savedMode = localStorage.getItem('skyward_game_mode_v1');
    this.gameMode = validModes.includes(savedMode) ? savedMode : 'free';
    this.maxHp = 0;
    this.hp = 0;
    this.displayHp = 0;
    this.damageFlash = 0;
    this.hpBarTimer = 0;
    this.respawnTimer = 0;
    this.eliminated = false;
    this.eliminatedAtTime = null;
    this.spectateTargetId = null;
    this.lastViewMeters = 0;
    this.startCountdown = 0;
    this.startGoFlash = 0;
    this.syncGoAt = null;
    this.lastStartBeepSec = 10;
    this.playerBumpCooldowns = new Map();
    this.hadRoomOpponents = false;
    this.matchResult = null;
    this.mudTimer = 0;
    this.mudSplats = [];
    this.lava = { active: false, y: 64, graceTimer: 3.2, speed: 48 };
    this.water = { active: false, y: 64, graceTimer: 3.0, speed: 42, oxygen: 100, maxOxygen: 100, submerged: false, bubbles: [], bubbleSpawnTimer: 0.6, drownTick: 0 };
    this.boss = { active: false, y: 115, graceTimer: 3.2, speed: 44, roarWarn: 0, surgeActive: false, fireballs: [], lastCycleIdx: -1 };
    this.storm = { active: false, y: 76, graceTimer: 3.2, speed: 40, hazeIntensity: 0.25, gustDir: 0, gustWarn: 0, gustActive: false, lastGustIdx: -1, toxicTick: 0 };
    this.elim = {
      active: false,
      graceTimer: 5.0,
      countdown: 20.0,
      maxCountdown: 20.0,
      inDanger: false,
      targetMeters: 0,
      targetName: '',
      dangerPlayerName: '',
      paceY: 0,
      lastBeepSec: 21
    };
    this.victoryFx = null;
    this.checkpoint = { x: 255, y: -44, meters: 0 };

    this.resetWorld(true);
  }

  isInMultiplayerRoom() {
    return Boolean(this.multiplayer && this.multiplayer.roomCode);
  }

  isBattleRoyaleMode(mode = this.gameMode) {
    return mode === 'lava' || mode === 'water' || mode === 'boss' || mode === 'storm' || mode === 'elimination';
  }

  hasHealthBar() {
    return (
      this.gameMode === 'survival' ||
      this.gameMode === 'hardcore' ||
      this.gameMode === 'lava' ||
      this.gameMode === 'water' ||
      this.gameMode === 'boss' ||
      this.gameMode === 'storm'
    );
  }

  hasHealsActive() {
    return (
      this.gameMode === 'survival' ||
      this.gameMode === 'lava' ||
      this.gameMode === 'water' ||
      this.gameMode === 'boss' ||
      this.gameMode === 'storm'
    );
  }

  hasCheckpoints() {
    return (
      this.gameMode === 'free' ||
      this.gameMode === 'survival' ||
      this.gameMode === 'hardcore' ||
      this.gameMode === 'darkness'
    );
  }

  getSavedSoloCheckpoint(mode = this.gameMode) {
    if (this.isBattleRoyaleMode(mode)) return 0;
    try {
      const raw = localStorage.getItem(`skyward_checkpoint_${mode}_v1`);
      const m = parseInt(raw || '0', 10);
      return Number.isFinite(m) && m > 0 ? m : 0;
    } catch {
      return 0;
    }
  }

  saveSoloCheckpoint(meters, mode = this.gameMode) {
    if (this.isBattleRoyaleMode(mode)) return;
    try {
      if (meters > 0) {
        localStorage.setItem(`skyward_checkpoint_${mode}_v1`, String(meters));
      } else {
        localStorage.removeItem(`skyward_checkpoint_${mode}_v1`);
      }
    } catch {}
  }

  setGameMode(mode) {
    const validModes = ['free', 'survival', 'hardcore', 'lava', 'water', 'boss', 'darkness', 'storm', 'elimination'];
    const valid = validModes.includes(mode) ? mode : 'free';
    this.gameMode = valid;
    try { localStorage.setItem('skyward_game_mode_v1', valid); } catch {}
    this.initModeHealth();
    this.emitHud();
    return this.gameMode;
  }

  initModeHealth() {
    if (
      this.gameMode === 'survival' ||
      this.gameMode === 'lava' ||
      this.gameMode === 'water' ||
      this.gameMode === 'boss' ||
      this.gameMode === 'storm'
    ) {
      this.maxHp = 100;
      this.hp = 100;
      this.displayHp = 100;
    } else if (this.gameMode === 'hardcore') {
      this.maxHp = 1;
      this.hp = 1;
      this.displayHp = 1;
    } else {
      this.maxHp = 0;
      this.hp = 0;
      this.displayHp = 0;
    }
    this.damageFlash = 0;
    this.hpBarTimer = 0;
    this.respawnTimer = 0;
    this.eliminated = false;
    this.eliminatedAtTime = null;
    this.spectateTargetId = null;
    this.lastViewMeters = 0;
    this.startCountdown = 0;
    this.startGoFlash = 0;
    this.syncGoAt = null;
    this.lastStartBeepSec = 10;
    this.playerBumpCooldowns = new Map();
    this.matchResult = null;
    this.mudTimer = 0;
    this.mudSplats = [];
    this.lava = {
      active: this.gameMode === 'lava',
      y: 64,
      graceTimer: 3.2,
      speed: 48
    };
    this.water = {
      active: this.gameMode === 'water',
      y: 64,
      graceTimer: 3.0,
      speed: 42,
      oxygen: 100,
      maxOxygen: 100,
      submerged: false,
      bubbles: [],
      bubbleSpawnTimer: 0.6,
      drownTick: 0
    };
    this.boss = {
      active: this.gameMode === 'boss',
      y: 115,
      graceTimer: 3.2,
      speed: 44,
      roarWarn: 0,
      surgeActive: false,
      fireballs: [],
      lastCycleIdx: -1
    };
    this.storm = {
      active: this.gameMode === 'storm',
      y: 76,
      graceTimer: 3.2,
      speed: 40,
      hazeIntensity: 0.28,
      gustDir: 0,
      gustWarn: 0,
      gustActive: false,
      lastGustIdx: -1,
      toxicTick: 0
    };
    this.elim = {
      active: this.gameMode === 'elimination',
      graceTimer: 5.0,
      countdown: 20.0,
      maxCountdown: 20.0,
      inDanger: false,
      targetMeters: 0,
      targetName: '',
      dangerPlayerName: '',
      paceY: 0,
      lastBeepSec: 21
    };
    this.victoryFx = null;
  }

  /**
   * Al crear o entrar a una sala multijugador nueva, los checkpoints siempre se reinician a 0m
   * para que todos empiecen la carrera en igualdad de condiciones!
   */
  enterMultiplayerRoomReset() {
    const keepPlaying = this.state === 'playing';
    this.resetWorld(!keepPlaying, { useSoloCheckpoint: false, clearSoloCheckpoint: false });
    if (keepPlaying) {
      this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 24, '🌐 ¡SALA NUEVA · DESDE 0M!', '#38B6FF');
    }
  }

  /**
   * Arranque sincronizado lanzado por el 👑 Líder de la Lobby:
   * usa el reloj exacto del servidor (goAt) para que TODOS salgan al mismo milisegundo!
   */
  startSynchronizedMatch(mode, countdownSec = 3.2, goAt = null) {
    this.sfx.ensureContext();
    this.setGameMode(mode);
    this.resetWorld(false, { useSoloCheckpoint: false, clearSoloCheckpoint: false });
    this.syncGoAt = goAt || (this.multiplayer && this.multiplayer.goAt) || null;
    this.lastStartBeepSec = 10;
    if (this.syncGoAt && this.multiplayer) {
      const rem = -this.multiplayer.getMatchElapsed();
      this.startCountdown = Math.max(0, rem);
    } else {
      this.startCountdown = Math.max(0, Number(countdownSec) || 0);
    }
    this.startGoFlash = 0;
    if (this.startCountdown > 0) {
      this.lastStartBeepSec = Math.ceil(this.startCountdown);
      this.sfx.countdownTick(false);
    }
    this.emitHud();
  }

  /**
   * Si alguien entra tarde a una sala que ya está en partida de Lava o Eliminación,
   * entra directo a Modo Espectador viendo a los vivos con la misma altura de lava sincronizada!
   */
  enterLateSpectator(mode, goAt = null) {
    this.setGameMode(mode);
    this.resetWorld(false, { useSoloCheckpoint: false, clearSoloCheckpoint: false });
    this.syncGoAt = goAt || (this.multiplayer && this.multiplayer.goAt) || null;
    this.eliminated = true;
    this.eliminatedAtTime = 0;
    this.hp = 0;
    this.displayHp = 0;
    this.getSpectateTarget();
    this.emitHud();
  }

  toggleFlyMode() {
    this.flyMode = !this.flyMode;
    if (this.flyMode) {
      this.usedFlyThisRun = true;
      this.player.grounded = false;
      this.player.onPlatform = null;
      this.player.crouching = false;
      this.player.h = this.player.standH;
      this.player.stunTimer = 0;
      this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 18, '🪽 MODO VOLAR (TEST)', PALETTE.sparkCyan);
    } else {
      this.player.fallPeakY = this.player.y;
      this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 18, 'MODO NORMAL', PALETTE.goldDeep);
    }
    this.emitHud();
    return this.flyMode;
  }

  toggleNightMode() {
    this.nightModeOverride = !this.nightModeOverride;
    return this.nightModeOverride;
  }

  resetWorld(keepTitle = false, opts = {}) {
    if (this.maxMeters >= 5 && !this.usedFlyThisRun) {
      this.commitCurrentScore();
    }

    const useSoloCheckpoint = Boolean(opts.useSoloCheckpoint) && !this.isInMultiplayerRoom();
    if (opts.clearSoloCheckpoint) {
      this.saveSoloCheckpoint(0);
    }

    this.level = createTowerLevel();
    this.time = 0;
    this.runTime = 0;
    this.falls = 0;
    this.coresCollected = 0;
    this.currentMeters = 0;
    this.maxMeters = 0;
    this.currentSectorId = 1;
    this.nextMilestoneM = 500;
    this.passedFriends = new Set();
    this.lastPassPopupAt = -10;
    this.usedFlyThisRun = this.flyMode;
    this.hadRoomOpponents = this.isInMultiplayerRoom() && this.multiplayer.remotePlayers.size > 0;
    this.initModeHealth();
    this.checkpoint = { x: this.level.spawn.x, y: this.level.spawn.y, meters: 0 };

    this.milestoneBanner = null;
    this.confetti = [];
    this.projectiles = [];
    this.fallingRocks = [];
    // Bolas de fuego verticales al azar en el mundo de lava (0m-500m) — más frecuentes en 250m-500m (Solo Trampolines)!
    this.fireballs = [];
    this.fireballSpawnTimer = 2.4;

    this.player = {
      x: this.level.spawn.x,
      y: this.level.spawn.y,
      w: 34,
      h: 44,
      standH: 44,
      crouchH: 24,
      crouching: false,
      crouchBlend: 0, // 0 = de pie, 1 = completamente agachado (animación fluida!)
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      onPlatform: null,
      wallDir: 0,
      wallJumpsUsed: 0,
      inWind: false,
      springBoost: false,
      sideWindDir: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      stunTimer: 0,
      invulnTimer: 0,
      splatTimer: 0,
      freezeTimer: 0,
      stickyTimer: 0,
      bubbleTimer: 0,
      bubbleDir: 1,
      confuseTimer: 0,
      emote: null,
      emoteTimer: 0,
      fallPeakY: this.level.spawn.y,
      scaleX: 1,
      scaleY: 1,
      runCycle: 0,
      antennaAngle: 0,
      antennaVel: 0
    };

    this.camera = {
      y: -215,
      shake: 0,
      shakeX: 0,
      shakeY: 0
    };

    this.particles = [];
    this.popups = [];

    // Si estamos en Solo y el jugador tiene una bandera Checkpoint guardada, reaparecer ahí!
    if (useSoloCheckpoint) {
      const savedM = this.getSavedSoloCheckpoint();
      if (savedM > 0) {
        this.level.ensureGeneratedUpTo(-savedM * WORLD.pixelsPerMeter - 1200);
        const flagPlat = this.level.platforms.find((pl) => pl.milestoneM === savedM);
        if (flagPlat) {
          flagPlat.checkpointReached = true;
          this.checkpoint = {
            x: flagPlat.x + flagPlat.w / 2 - this.player.w / 2,
            y: flagPlat.y - this.player.h,
            meters: savedM
          };
          this.player.x = this.checkpoint.x;
          this.player.y = this.checkpoint.y;
          this.player.fallPeakY = this.player.y;
          this.camera.y = Math.min(-215, this.player.y - 95);
          this.currentMeters = savedM;
          this.maxMeters = savedM;
          while (this.nextMilestoneM <= savedM) {
            if (this.nextMilestoneM >= 16000) {
              this.nextMilestoneM = Infinity;
              break;
            }
            this.nextMilestoneM += this.nextMilestoneM >= 7000 ? 1500 : 500;
          }
          // Marcar banderas anteriores como ya pasadas
          for (const pl of this.level.platforms) {
            if (pl.milestoneM > 0 && pl.milestoneM <= savedM) {
              pl.checkpointReached = true;
            }
          }
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 24, `🚩 CHECKPOINT ${savedM}m`, '#35C44F');
        }
      }
    }

    if (!keepTitle) {
      this.state = 'playing';
      this.onStateChange(this.state);
    }
    this.emitHud();
  }

  commitCurrentScore() {
    if (this.maxMeters < 5 || this.usedFlyThisRun) return null;
    const payload = {
      name: this.ranking.getPlayerName(),
      meters: this.maxMeters,
      stars: this.coresCollected,
      falls: this.falls,
      time: this.eliminatedAtTime !== null ? this.eliminatedAtTime : this.runTime,
      skin: this.cosmetics ? this.cosmetics.getEquippedSkin().id : 'classic'
    };
    if (this.multiplayer) {
      this.multiplayer.submitScore(payload);
    }
    return this.ranking.submitScore(payload);
  }

  triggerEmote(emoji) {
    this.player.emote = emoji;
    this.player.emoteTimer = 2.4;
    if (this.multiplayer) {
      this.multiplayer.sendEmote(emoji);
    }
  }

  getTrailColor() {
    if (!this.cosmetics) return PALETTE.cream;
    const cols = this.cosmetics.getEquippedTrail().colors;
    return cols[Math.floor(Math.random() * cols.length)] || PALETTE.cream;
  }

  spawnTrailEffect(x, y, count = 2, isJump = false, trailId = null) {
    const tr = trailId
      ? getTrailById(trailId)
      : (this.cosmetics ? this.cosmetics.getEquippedTrail() : getTrailById('classic'));
    if (!tr || tr.id === 'none' || tr.shape === 'none' || !tr.colors || tr.colors.length === 0) return;
    const cols = tr.colors;
    const scale = tr.size || 1.1;
    for (let i = 0; i < count; i++) {
      const color = cols[Math.floor(Math.random() * cols.length)] || PALETTE.cream;
      const angle = isJump
        ? (-Math.PI * 0.92 + Math.random() * Math.PI * 0.84)
        : (Math.random() * Math.PI * 2);
      const spd = isJump
        ? (45 + Math.random() * 145)
        : (10 + Math.random() * 48);
      const life = (isJump ? 0.34 : 0.28) + Math.random() * (isJump ? 0.32 : 0.24);
      this.particles.push({
        x: x + (Math.random() - 0.5) * (isJump ? 18 : 12),
        y: y + (Math.random() - 0.5) * (isJump ? 10 : 8),
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd + (isJump ? 25 : -10),
        gravity: isJump ? 140 : 40,
        size: ((isJump ? 6.5 : 5.2) + Math.random() * 4.5) * scale,
        color,
        shape: tr.shape || 'orb',
        glow: tr.glow ?? 0.6,
        life,
        maxLife: life
      });
    }
  }

  triggerVictoryAnimation(victoryId = null) {
    const v = victoryId
      ? getVictoryById(victoryId)
      : (this.cosmetics ? this.cosmetics.getEquippedVictory() : getVictoryById('classic'));
    this.victoryFx = {
      id: v.id,
      colors: v.colors,
      timer: 4.0,
      duration: 4.0
    };
    this.spawnConfettiBurst(135, v.colors);
  }

  start(fromZero = false) {
    this.sfx.ensureContext();
    if (this.state === 'title' || this.state === 'gameover') {
      const useCp = !fromZero && this.hasCheckpoints() && !this.isInMultiplayerRoom() && this.getSavedSoloCheckpoint() > 0;
      this.resetWorld(false, {
        useSoloCheckpoint: useCp,
        clearSoloCheckpoint: fromZero && !this.isInMultiplayerRoom()
      });
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.onStateChange(this.state);
    }
  }

  respawnAtCheckpoint(manual = false) {
    const p = this.player;
    const cp = this.checkpoint || { x: this.level.spawn.x, y: this.level.spawn.y, meters: 0 };
    p.x = cp.x;
    p.y = cp.y;
    p.vx = 0;
    p.vy = 0;
    p.grounded = false;
    p.onPlatform = null;
    p.stunTimer = 0;
    p.splatTimer = 0;
    p.freezeTimer = 0;
    p.stickyTimer = 0;
    p.bubbleTimer = 0;
    p.confuseTimer = 0;
    p.invulnTimer = 2.0;
    p.fallPeakY = p.y;
    p.scaleX = 0.85;
    p.scaleY = 1.2;
    this.respawnTimer = 0;
    this.mudTimer = 0;
    this.mudSplats = [];
    this.projectiles = [];
    this.fireballs = [];

    if (this.hasHealthBar()) {
      this.hp = this.maxHp;
      this.displayHp = this.maxHp;
      this.hpBarTimer = 2.2;
    }

    // Restaurar curaciones cercanas/arriba del checkpoint para que nunca te quedes sin opciones
    for (const h of this.level.heals) {
      if (h.y <= cp.y + 120) h.collected = false;
    }

    this.camera.y = Math.min(-215, p.y - 95);
    this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 22, {
      color: '#4EE878',
      speedMin: 60,
      speedMax: 220,
      gravity: 110
    });
    this.sfx.checkpoint();
    const label = cp.meters > 0
      ? (manual ? `🚩 CHECKPOINT ${cp.meters}m` : `🚩 REAPARECISTE EN ${cp.meters}m`)
      : '🚩 DE VUELTA AL INICIO (0m)';
    this.spawnPopup(p.x + p.w / 2, p.y - 22, label, '#27AD3D');
    this.emitHud();
  }

  takeDamage(amount = 20, label = '') {
    if (!this.hasHealthBar() || this.respawnTimer > 0 || this.flyMode) return false;
    const dmg = this.gameMode === 'hardcore' ? 1 : Math.max(1, Math.round(amount));
    this.hp = Math.max(0, this.hp - dmg);
    this.damageFlash = 0.45;
    this.hpBarTimer = 2.6;

    if (this.hp <= 0) {
      this.falls += 1;
      this.sfx.ko();
      this.triggerShake(14);
      this.spawnParticles(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 28, {
        color: '#FF4B5C',
        speedMin: 90,
        speedMax: 290,
        gravity: 240
      });

      // En modos Battle Royale (Lava, Agua, Jefe del Abismo, Tormenta) no hay respawn: mueres o quedas espectando hasta el último vivo!
      if (this.gameMode === 'lava') {
        this.eliminateLocalPlayer('🌋 ¡TE CONSUMIÓ LA LAVA!');
        return true;
      }
      if (this.gameMode === 'water') {
        this.eliminateLocalPlayer('🌊 ¡TE QUEDASTE SIN OXÍGENO!');
        return true;
      }
      if (this.gameMode === 'boss') {
        this.eliminateLocalPlayer('🐉 ¡DEVORADO POR EL ABISMO!');
        return true;
      }
      if (this.gameMode === 'storm') {
        this.eliminateLocalPlayer('🌪️ ¡CONSUMIDO POR LA TORMENTA!');
        return true;
      }

      this.respawnTimer = 0.65;
      this.player.stunTimer = 0.65;
      this.player.invulnTimer = 1.6;
      const targetText = this.checkpoint.meters > 0
        ? `💔 ¡SIN VIDA! → 🚩 ${this.checkpoint.meters}m`
        : '💔 ¡SIN VIDA! → 0m';
      this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 28, targetText, '#FF3B5C');
      this.emitHud();
      return true;
    }
    this.emitHud();
    return false;
  }

  eliminateLocalPlayer(reasonText) {
    if (this.eliminated) return;
    this.eliminated = true;
    this.eliminatedAtTime = this.runTime;
    this.hp = 0;
    this.displayHp = 0;
    this.commitCurrentScore();
    this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 28, reasonText, '#FF3B5C');

    if (this.isInMultiplayerRoom()) {
      // Notificar al servidor de inmediato para que marque alive=false y evalúe ganador / último vivo!
      this.multiplayer.sendEliminate(reasonText, this.maxMeters, this.eliminatedAtTime, this.coresCollected);
      // Seleccionar inmediatamente a un amigo VIVO para pasar a Modo Observador!
      this.spectateTargetId = null;
      this.getSpectateTarget();
    } else {
      // En modo solitario termina directo con pantalla de resultados
      this.finishMatch({
        outcome: 'gameover',
        reason: reasonText,
        winnerName: null
      });
    }
    this.emitHud();
  }

  handleRemoteEliminated(id, name) {
    if (this.eliminated && this.spectateTargetId === id) {
      // Si el jugador que estábamos observando murió, saltar al instante al siguiente jugador VIVO!
      this.spectateTargetId = null;
      this.getSpectateTarget();
    }
    if (this.state === 'playing') {
      const cx = this.player.x + this.player.w / 2;
      const cy = this.camera.y - 40;
      this.spawnPopup(cx, cy, `💀 ${name} eliminado`, '#FF5C77');
    }
    this.emitHud();
  }

  handleServerMatchOver({
    mode,
    winnerId,
    winnerName,
    winnerMeters,
    winnerTime,
    winnerSkin = 'classic',
    winnerHat = 'none',
    winnerShirt = 'none',
    winnerBackpack = 'none',
    winnerBoots = 'classic',
    winnerTrail = 'classic',
    winnerVictory = 'classic',
    standings = [],
    myId = null,
    isWinner,
    reason
  }) {
    if (this.state === 'gameover') return;
    const outcome = isWinner ? 'winner' : (winnerName ? 'spectator_end' : 'gameover');
    const personalTime = this.eliminatedAtTime !== null ? this.eliminatedAtTime : this.runTime;
    const finalWinnerMeters = isWinner
      ? Math.max(typeof winnerMeters === 'number' ? winnerMeters : 0, this.maxMeters)
      : (typeof winnerMeters === 'number' ? winnerMeters : null);
    const finalWinnerTime = isWinner
      ? (typeof winnerTime === 'number' ? winnerTime : personalTime)
      : (typeof winnerTime === 'number' ? winnerTime : null);
    this.finishMatch({
      outcome,
      reason: reason || (winnerName ? `🏆 ¡GANADOR: ${winnerName}!` : '🏁 PARTIDA FINALIZADA'),
      winnerName: winnerName || null,
      winnerMeters: finalWinnerMeters,
      winnerTime: finalWinnerTime,
      winnerSkin: isWinner && this.cosmetics ? this.cosmetics.getEquippedSkin().id : winnerSkin,
      winnerHat: isWinner && this.cosmetics ? this.cosmetics.getEquippedHat().id : winnerHat,
      winnerShirt: isWinner && this.cosmetics ? this.cosmetics.getEquippedShirt().id : winnerShirt,
      winnerBackpack: isWinner && this.cosmetics ? this.cosmetics.getEquippedBackpack().id : winnerBackpack,
      winnerBoots: isWinner && this.cosmetics ? this.cosmetics.getEquippedBoots().id : winnerBoots,
      winnerTrail: isWinner && this.cosmetics ? this.cosmetics.getEquippedTrail().id : winnerTrail,
      winnerVictory: isWinner && this.cosmetics ? this.cosmetics.getEquippedVictory().id : winnerVictory,
      standings: Array.isArray(standings) ? standings : [],
      myId: myId || (this.multiplayer ? this.multiplayer.clientId : null)
    });
  }

  getAliveRemotePlayers() {
    if (!this.isInMultiplayerRoom()) return [];
    const list = [];
    for (const rp of this.multiplayer.remotePlayers.values()) {
      // Estricto: SOLO jugadores marcados como vivos (alive === true)!
      if (rp.alive === true) list.push(rp);
    }
    list.sort((a, b) => (b.meters || 0) - (a.meters || 0));
    return list;
  }

  getSpectateTarget() {
    const alive = this.getAliveRemotePlayers();
    if (alive.length === 0) {
      this.spectateTargetId = null;
      return null;
    }
    let target = alive.find((rp) => rp.id === this.spectateTargetId);
    if (!target) {
      target = alive[0];
      this.spectateTargetId = target.id;
    }
    return target;
  }

  /**
   * Altura actual que está viendo la cámara:
   * si estás en Modo Observador, devuelve la altura del amigo al que estás observando
   * (o de la cámara al finalizar la partida) para que el cielo, los cristales, el espacio
   * y la iluminación nocturna coincidan 100% con el mundo que estás mirando!
   */
  getViewMeters() {
    if (this.eliminated) {
      const target = this.getSpectateTarget();
      if (target && typeof target.meters === 'number') {
        return Math.max(0, Math.round(target.meters));
      }
      if (this.lastViewMeters > 0) return this.lastViewMeters;
      return Math.max(0, Math.round(-(this.camera.y + 60) / WORLD.pixelsPerMeter));
    }
    return this.currentMeters;
  }

  cycleSpectateTarget(delta = 1) {
    const alive = this.getAliveRemotePlayers();
    if (alive.length === 0) return null;
    const idx = Math.max(0, alive.findIndex((rp) => rp.id === this.spectateTargetId));
    const nextIdx = (idx + delta + alive.length) % alive.length;
    this.spectateTargetId = alive[nextIdx].id;
    this.emitHud();
    return alive[nextIdx];
  }

  finishMatch({
    outcome,
    reason,
    winnerName,
    winnerMeters = null,
    winnerTime = null,
    winnerSkin = 'classic',
    winnerHat = 'none',
    winnerShirt = 'none',
    winnerBackpack = 'none',
    winnerBoots = 'classic',
    winnerTrail = 'classic',
    winnerVictory = 'classic',
    standings = [],
    myId = null
  }) {
    this.commitCurrentScore();
    const myStanding = Array.isArray(standings) && myId
      ? standings.find((s) => s.id === myId)
      : null;
    const personalTime = myStanding && typeof myStanding.time === 'number'
      ? myStanding.time
      : (this.eliminatedAtTime !== null ? this.eliminatedAtTime : this.runTime);
    this.matchResult = {
      outcome, // 'gameover' | 'winner' | 'spectator_end'
      mode: this.gameMode,
      reason: reason || '',
      winnerName: winnerName || null,
      winnerMeters: typeof winnerMeters === 'number' ? winnerMeters : null,
      winnerTime: typeof winnerTime === 'number' ? winnerTime : null,
      winnerSkin,
      winnerHat,
      winnerShirt,
      winnerBackpack,
      winnerBoots,
      winnerTrail,
      winnerVictory,
      standings: Array.isArray(standings) ? standings : [],
      myId: myId || null,
      meters: myStanding ? Math.max(this.maxMeters, myStanding.meters || 0) : this.maxMeters,
      time: personalTime,
      stars: this.coresCollected
    };
    if (outcome === 'winner' || (outcome === 'spectator_end' && winnerName)) {
      this.sfx.victory();
      this.triggerVictoryAnimation(winnerVictory);
    }
    this.state = 'gameover';
    this.onStateChange('gameover');
    this.emitHud();
  }

  checkBattleRoyaleEnd() {
    // En sala multijugador el servidor es la fuente autoritativa (envía 'match_over'), evitando desincronizaciones!
    if (this.isInMultiplayerRoom()) return;
  }

  updateRisingLava(dt) {
    if (!this.lava.active) return;

    // En Sala Online: calcular la altura EXACTA de la lava desde el reloj del servidor para que TODOS vean el mismo píxel!
    if (this.syncGoAt && this.isInMultiplayerRoom()) {
      const elapsed = Math.max(0, this.multiplayer.getMatchElapsed());
      const grace = 3.0;
      if (elapsed < grace) {
        const prevSec = Math.ceil(this.lava.graceTimer);
        this.lava.graceTimer = Math.max(0, grace - elapsed);
        const curSec = Math.ceil(this.lava.graceTimer);
        if (curSec > 0 && curSec < prevSec) {
          this.sfx.countdownTick(curSec <= 1);
        }
        this.lava.y = 64;
        return;
      }

      if (this.lava.graceTimer > 0) {
        this.lava.graceTimer = 0;
        this.sfx.fireball();
        if (!this.eliminated) {
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 34, '🌋 ¡LA LAVA ESTÁ SUBIENDO!', '#FF6B2B');
        }
      }

      const t = elapsed - grace;
      const tCap = 54 / 0.55;
      const dist = t <= tCap
        ? (46 * t + 0.275 * t * t)
        : (46 * tCap + 0.275 * tCap * tCap + 100 * (t - tCap));
      this.lava.speed = 46 + Math.min(54, t * 0.55);
      this.lava.y = 64 - dist;
    } else {
      if (this.lava.graceTimer > 0) {
        const prevSec = Math.ceil(this.lava.graceTimer);
        this.lava.graceTimer = Math.max(0, this.lava.graceTimer - dt);
        const curSec = Math.ceil(this.lava.graceTimer);
        if (curSec > 0 && curSec < prevSec) {
          this.sfx.countdownTick(curSec <= 1);
        }
        if (this.lava.graceTimer <= 0) {
          this.sfx.fireball();
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 34, '🌋 ¡LA LAVA ESTÁ SUBIENDO!', '#FF6B2B');
        }
        return;
      }

      const baseSpeed = 46 + Math.min(54, this.runTime * 0.55);
      const gap = this.lava.y - (this.player.y + this.player.h);
      const catchUp = (!this.eliminated && gap > 340) ? 1.65 : 1.0;
      this.lava.speed = baseSpeed * catchUp;
      this.lava.y -= this.lava.speed * dt;
    }

    // Si la lava toca al jugador: ¡pega un brinco ardiente hacia arriba y le baja 25 HP!
    if (!this.eliminated && !this.flyMode) {
      const p = this.player;
      if (p.y + p.h >= this.lava.y + 4) {
        p.y = this.lava.y - p.h + 2;
        p.vy = -820;
        p.grounded = false;
        p.onPlatform = null;
        p.springBoost = true;
        p.fallPeakY = p.y;
        p.scaleX = 0.78;
        p.scaleY = 1.32;

        if (p.invulnTimer <= 0) {
          p.invulnTimer = 0.95;
          this.sfx.lavaBurn();
          this.triggerShake(10);
          this.spawnParticles(p.x + p.w / 2, this.lava.y, 24, {
            color: '#FF6B2B',
            speedMin: 80,
            speedMax: 280,
            angleMin: -Math.PI,
            angleMax: 0,
            gravity: 340
          });
          this.spawnParticles(p.x + p.w / 2, this.lava.y, 12, {
            color: '#FFE066',
            speedMin: 60,
            speedMax: 210,
            angleMin: -Math.PI,
            angleMax: 0,
            gravity: 260
          });
          const died = this.takeDamage(25, '🔥 ¡QUEMADURA!');
          if (!died) {
            this.spawnPopup(p.x + p.w / 2, p.y - 16, '🔥 ¡QUEMADURA! -25 ❤️', '#FF5722');
          }
        }
      }
    }
  }

  /**
   * 🌊 MODO INUNDACIÓN / BUCEO (water):
   * - El nivel se inunda desde abajo (sincronizado al milisegundo con el reloj del servidor en salas!).
   * - Bajo el agua no mueres al instante: nadas con flotabilidad suave, gastas barra de Oxígeno (🫧 100%)
   *   y puedes recoger Burbujas de Aire ascendentes o salir a la superficie para respirar!
   */
  updateWaterMode(dt) {
    if (!this.water || !this.water.active) return;

    if (this.syncGoAt && this.isInMultiplayerRoom()) {
      const elapsed = Math.max(0, this.multiplayer.getMatchElapsed());
      const grace = 3.0;
      if (elapsed < grace) {
        const prevSec = Math.ceil(this.water.graceTimer);
        this.water.graceTimer = Math.max(0, grace - elapsed);
        const curSec = Math.ceil(this.water.graceTimer);
        if (curSec > 0 && curSec < prevSec) this.sfx.countdownTick(curSec <= 1);
        this.water.y = 64;
        return;
      }
      if (this.water.graceTimer > 0) {
        this.water.graceTimer = 0;
        this.sfx.splash();
        if (!this.eliminated) {
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 34, '🌊 ¡LA INUNDACIÓN SUBE!', '#28B8FF');
        }
      }
      const t = elapsed - grace;
      const tCap = 50 / 0.48;
      const dist = t <= tCap
        ? (43 * t + 0.24 * t * t)
        : (43 * tCap + 0.24 * tCap * tCap + 93 * (t - tCap));
      this.water.speed = 43 + Math.min(50, t * 0.48);
      this.water.y = 64 - dist;
    } else {
      if (this.water.graceTimer > 0) {
        const prevSec = Math.ceil(this.water.graceTimer);
        this.water.graceTimer = Math.max(0, this.water.graceTimer - dt);
        const curSec = Math.ceil(this.water.graceTimer);
        if (curSec > 0 && curSec < prevSec) this.sfx.countdownTick(curSec <= 1);
        if (this.water.graceTimer <= 0) {
          this.sfx.splash();
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 34, '🌊 ¡LA INUNDACIÓN SUBE!', '#28B8FF');
        }
        return;
      }
      const baseSpeed = 43 + Math.min(50, this.runTime * 0.48);
      const gap = this.water.y - (this.player.y + this.player.h);
      const catchUp = (!this.eliminated && gap > 380) ? 1.55 : 1.0;
      this.water.speed = baseSpeed * catchUp;
      this.water.y -= this.water.speed * dt;
    }

    // Generar burbujas grandes de aire respirable bajo la superficie!
    this.water.bubbleSpawnTimer -= dt;
    if (this.water.bubbleSpawnTimer <= 0 && this.water.bubbles.length < 12) {
      this.water.bubbleSpawnTimer = 0.75 + Math.random() * 0.55;
      const minX = WORLD.wallThickness + 45;
      const maxX = WORLD.width - WORLD.wallThickness - 45;
      this.water.bubbles.push({
        x: minX + Math.random() * (maxX - minX),
        y: Math.max(this.water.y + 80, this.camera.y + 340),
        r: 13 + Math.random() * 4,
        vy: -(75 + Math.random() * 35),
        wobble: Math.random() * Math.PI * 2
      });
    }

    const p = this.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;

    for (let i = this.water.bubbles.length - 1; i >= 0; i--) {
      const bb = this.water.bubbles[i];
      bb.wobble += dt * 4.2;
      bb.y += bb.vy * dt;
      bb.x += Math.sin(bb.wobble) * 24 * dt;

      if (bb.y <= this.water.y + 6) {
        this.water.bubbles.splice(i, 1);
        continue;
      }

      if (!this.eliminated && !this.flyMode) {
        const dx = px - bb.x;
        const dy = py - bb.y;
        if (dx * dx + dy * dy <= (bb.r + 20) * (bb.r + 20)) {
          this.water.bubbles.splice(i, 1);
          this.water.oxygen = Math.min(this.water.maxOxygen, this.water.oxygen + 38);
          this.sfx.bubbleAir();
          this.spawnParticles(bb.x, bb.y, 10, {
            color: '#9EF8FF',
            speedMin: 35,
            speedMax: 130,
            gravity: -90
          });
          this.spawnPopup(px, p.y - 16, '🫧 +38% OXÍGENO', '#38D9FF');
        }
      }
    }

    if (!this.eliminated && !this.flyMode) {
      const headSubmerged = (p.y + p.h * 0.38) > this.water.y;
      if (headSubmerged !== this.water.submerged) {
        this.water.submerged = headSubmerged;
        this.sfx.splash();
        this.spawnParticles(px, this.water.y, 12, {
          color: '#7CEEFF',
          speedMin: 50,
          speedMax: 190,
          angleMin: -Math.PI,
          angleMax: 0,
          gravity: 320
        });
      }

      if (headSubmerged) {
        this.water.oxygen = Math.max(0, this.water.oxygen - 13.5 * dt);
        if (this.water.oxygen <= 0) {
          this.water.drownTick += dt;
          if (this.water.drownTick >= 0.78) {
            this.water.drownTick = 0;
            this.sfx.hit();
            this.triggerShake(7);
            const died = this.takeDamage(25, '🫧 ¡SIN OXÍGENO!');
            if (!died) {
              this.spawnPopup(px, p.y - 16, '🫧 ¡SIN OXÍGENO! -25 ❤️', '#28B8FF');
            }
          }
        }
      } else {
        this.water.drownTick = 0;
        if (this.water.oxygen < this.water.maxOxygen) {
          this.water.oxygen = Math.min(this.water.maxOxygen, this.water.oxygen + 48 * dt);
        }
      }
    }
  }

  /**
   * 🐉 MODO PERSECUCIÓN DEL JEFE DEL ABISMO (boss):
   * - Un colosal Leviatán del Abismo asciende desde las profundidades (sincronizado por reloj en sala!).
   * - Cada 8 segundos ruge, embiste con acelerón y escupe esferas volcánicas hacia arriba!
   */
  updateBossMode(dt) {
    if (!this.boss || !this.boss.active) return;

    let t = 0;
    if (this.syncGoAt && this.isInMultiplayerRoom()) {
      const elapsed = Math.max(0, this.multiplayer.getMatchElapsed());
      const grace = 3.2;
      if (elapsed < grace) {
        const prevSec = Math.ceil(this.boss.graceTimer);
        this.boss.graceTimer = Math.max(0, grace - elapsed);
        const curSec = Math.ceil(this.boss.graceTimer);
        if (curSec > 0 && curSec < prevSec) this.sfx.countdownTick(curSec <= 1);
        this.boss.y = 115;
        return;
      }
      if (this.boss.graceTimer > 0) {
        this.boss.graceTimer = 0;
        this.sfx.bossRoar();
        this.triggerShake(10);
        if (!this.eliminated) {
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 34, '🐉 ¡EL LEVIATÁN TE PERSIGUE!', '#FF4B6E');
        }
      }
      t = elapsed - grace;
      const tCap = 52 / 0.5;
      const baseDist = t <= tCap
        ? (44 * t + 0.25 * t * t)
        : (44 * tCap + 0.25 * tCap * tCap + 96 * (t - tCap));
      const cyc = t % 8.0;
      const surgeBonus = cyc > 6.2 ? Math.sin(((cyc - 6.2) / 1.8) * Math.PI) * 38 : 0;
      this.boss.speed = 44 + Math.min(52, t * 0.5);
      this.boss.y = 115 - baseDist - surgeBonus;
    } else {
      if (this.boss.graceTimer > 0) {
        const prevSec = Math.ceil(this.boss.graceTimer);
        this.boss.graceTimer = Math.max(0, this.boss.graceTimer - dt);
        const curSec = Math.ceil(this.boss.graceTimer);
        if (curSec > 0 && curSec < prevSec) this.sfx.countdownTick(curSec <= 1);
        if (this.boss.graceTimer <= 0) {
          this.sfx.bossRoar();
          this.triggerShake(10);
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 34, '🐉 ¡EL LEVIATÁN TE PERSIGUE!', '#FF4B6E');
        }
        return;
      }
      t = Math.max(0, this.runTime - 3.2);
      const cyc = t % 8.0;
      const surgeMult = cyc >= 6.2 ? 1.65 : 1.0;
      const baseSpeed = 44 + Math.min(52, t * 0.5);
      const gap = this.boss.y - (this.player.y + this.player.h);
      const catchUp = (!this.eliminated && gap > 360) ? 1.55 : 1.0;
      this.boss.speed = baseSpeed * surgeMult * catchUp;
      this.boss.y -= this.boss.speed * dt;
    }

    // Ciclo determinista de Rugido y Disparo de Esferas del Abismo cada 8.0s!
    const cycleIdx = Math.floor(t / 8.0);
    const cyc = t % 8.0;
    this.boss.roarWarn = (cyc >= 5.0 && cyc < 6.2) ? (6.2 - cyc) : 0;
    this.boss.surgeActive = cyc >= 6.2;

    if (cyc >= 6.2 && this.boss.lastCycleIdx !== cycleIdx) {
      this.boss.lastCycleIdx = cycleIdx;
      this.sfx.bossRoar();
      this.triggerShake(8);
      const center = WORLD.width / 2;
      const spreadX = [-155, 0, 155];
      const pickA = spreadX[cycleIdx % 3];
      const pickB = spreadX[(cycleIdx + 1) % 3];
      for (const ox of [pickA, pickB]) {
        this.boss.fireballs.push({
          x: center + ox,
          y: this.boss.y - 18,
          vx: ox * -0.28,
          vy: -390,
          r: 16,
          life: 2.8
        });
      }
    }

    const p = this.player;
    for (let i = this.boss.fireballs.length - 1; i >= 0; i--) {
      const bf = this.boss.fireballs[i];
      bf.life -= dt;
      bf.x += bf.vx * dt;
      bf.y += bf.vy * dt;
      if (bf.life <= 0) {
        this.boss.fireballs.splice(i, 1);
        continue;
      }
      if (!this.eliminated && !this.flyMode && p.invulnTimer <= 0) {
        const cx = Math.max(p.x + 3, Math.min(bf.x, p.x + p.w - 3));
        const cy = Math.max(p.y + 3, Math.min(bf.y, p.y + p.h - 3));
        const dx = bf.x - cx;
        const dy = bf.y - cy;
        if (dx * dx + dy * dy <= bf.r * bf.r) {
          this.boss.fireballs.splice(i, 1);
          const pushDir = (p.x + p.w / 2) < bf.x ? -1 : 1;
          this.applyKnockback(pushDir * 290, -340, '🔥 ¡LLAMA DEL JEFE!', 20);
        }
      }
    }

    // Colisión con las fauces del Leviatán del Abismo!
    if (!this.eliminated && !this.flyMode) {
      if (p.y + p.h >= this.boss.y + 6) {
        p.y = this.boss.y - p.h + 2;
        p.vy = -850;
        p.grounded = false;
        p.onPlatform = null;
        p.springBoost = true;
        p.fallPeakY = p.y;
        p.scaleX = 0.76;
        p.scaleY = 1.34;
        if (p.invulnTimer <= 0) {
          p.invulnTimer = 1.0;
          this.sfx.bossRoar();
          this.triggerShake(12);
          this.spawnParticles(p.x + p.w / 2, this.boss.y, 26, {
            color: '#FF3870',
            speedMin: 90,
            speedMax: 300,
            angleMin: -Math.PI,
            angleMax: 0,
            gravity: 300
          });
          const died = this.takeDamage(34, '🐉 ¡MORDIDA DEL ABISMO!');
          if (!died) {
            this.spawnPopup(p.x + p.w / 2, p.y - 18, '🐉 ¡MORDIDA! -34 ❤️', '#FF3870');
          }
        }
      }
    }
  }

  /**
   * 🌪️ MODO TORMENTA TÓXICA / ARENA (storm):
   * - Oleadas dinámicas de polvo/niebla reducen y abren el rango de visibilidad por pulsos.
   * - Ráfagas huracanadas laterales periódicas empujan a los escaladores (¡agáchate para resistir!).
   * - Un manto denso de Niebla Tóxica sube desde abajo drenando vida a los rezagados.
   */
  updateStormMode(dt) {
    if (!this.storm || !this.storm.active) return;

    let t = 0;
    if (this.syncGoAt && this.isInMultiplayerRoom()) {
      const elapsed = Math.max(0, this.multiplayer.getMatchElapsed());
      const grace = 3.2;
      if (elapsed < grace) {
        const prevSec = Math.ceil(this.storm.graceTimer);
        this.storm.graceTimer = Math.max(0, grace - elapsed);
        const curSec = Math.ceil(this.storm.graceTimer);
        if (curSec > 0 && curSec < prevSec) this.sfx.countdownTick(curSec <= 1);
        this.storm.y = 76;
        return;
      }
      if (this.storm.graceTimer > 0) {
        this.storm.graceTimer = 0;
        this.sfx.windBlast();
        if (!this.eliminated) {
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 34, '🌪️ ¡TORMENTA TÓXICA EN ASCENSO!', '#C8E638');
        }
      }
      t = elapsed - grace;
      const tCap = 46 / 0.45;
      const dist = t <= tCap
        ? (40 * t + 0.225 * t * t)
        : (40 * tCap + 0.225 * tCap * tCap + 86 * (t - tCap));
      this.storm.speed = 40 + Math.min(46, t * 0.45);
      this.storm.y = 76 - dist;
    } else {
      if (this.storm.graceTimer > 0) {
        const prevSec = Math.ceil(this.storm.graceTimer);
        this.storm.graceTimer = Math.max(0, this.storm.graceTimer - dt);
        const curSec = Math.ceil(this.storm.graceTimer);
        if (curSec > 0 && curSec < prevSec) this.sfx.countdownTick(curSec <= 1);
        if (this.storm.graceTimer <= 0) {
          this.sfx.windBlast();
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 34, '🌪️ ¡TORMENTA TÓXICA EN ASCENSO!', '#C8E638');
        }
        return;
      }
      t = Math.max(0, this.runTime - 3.2);
      const baseSpeed = 40 + Math.min(46, t * 0.45);
      const gap = this.storm.y - (this.player.y + this.player.h);
      const catchUp = (!this.eliminated && gap > 380) ? 1.55 : 1.0;
      this.storm.speed = baseSpeed * catchUp;
      this.storm.y -= this.storm.speed * dt;
    }

    // Oleada de visibilidad (se cierra hasta 0.84 y se despeja a 0.24 rítmicamente)
    this.storm.hazeIntensity = 0.54 + Math.sin(t * 0.65 - 0.8) * 0.30;

    // Ráfagas laterales deterministas cada 9.5s (sincronizadas para todos en sala!)
    const gustIdx = Math.floor(t / 9.5);
    const gCyc = t % 9.5;
    const dir = (gustIdx % 2 === 0) ? 1 : -1;
    this.storm.gustDir = dir;
    this.storm.gustWarn = (gCyc >= 5.2 && gCyc < 6.7) ? (6.7 - gCyc) : 0;
    this.storm.gustActive = gCyc >= 6.7;
    if (this.storm.gustActive && this.storm.lastGustIdx !== gustIdx) {
      this.storm.lastGustIdx = gustIdx;
      this.sfx.windBlast();
    }

    // Si caes dentro del manto inferior de Niebla Tóxica: rebote de tos y daño ácido!
    if (!this.eliminated && !this.flyMode) {
      const p = this.player;
      if (p.y + p.h >= this.storm.y + 6) {
        p.y = this.storm.y - p.h + 2;
        p.vy = -760;
        p.grounded = false;
        p.onPlatform = null;
        p.springBoost = true;
        p.fallPeakY = p.y;
        if (p.invulnTimer <= 0) {
          p.invulnTimer = 0.95;
          this.sfx.hit();
          this.triggerShake(9);
          this.spawnParticles(p.x + p.w / 2, this.storm.y, 20, {
            color: '#A8F032',
            speedMin: 70,
            speedMax: 240,
            angleMin: -Math.PI,
            angleMax: 0,
            gravity: 220
          });
          const died = this.takeDamage(22, '☣️ ¡NIEBLA TÓXICA!');
          if (!died) {
            this.spawnPopup(p.x + p.w / 2, p.y - 16, '☣️ ¡NIEBLA TÓXICA! -22 ❤️', '#A8F032');
          }
        }
      }
    }
  }

  updateEliminationMode(dt) {
    if (!this.elim.active) return;

    if (this.syncGoAt && this.isInMultiplayerRoom()) {
      const elapsed = Math.max(0, this.multiplayer.getMatchElapsed());
      if (elapsed < 5.0) {
        this.elim.graceTimer = Math.max(0, 5.0 - elapsed);
        this.elim.inDanger = false;
        return;
      }
      this.elim.graceTimer = 0;
    } else if (this.elim.graceTimer > 0) {
      this.elim.graceTimer = Math.max(0, this.elim.graceTimer - dt);
      this.elim.inDanger = false;
      return;
    }

    const aliveRemotes = this.getAliveRemotePlayers();

    if (this.isInMultiplayerRoom() && aliveRemotes.length > 0) {
      // MODO MULTIJUGADOR (2 a 8 jugadores): el que vaya más abajo recibe cuenta regresiva de 10s para alcanzar al siguiente!
      this.hadRoomOpponents = true;
      const aliveAll = [];
      if (!this.eliminated) {
        aliveAll.push({ id: 'me', name: this.ranking.getPlayerName(), meters: this.currentMeters, isMe: true });
      }
      for (const rp of aliveRemotes) {
        aliveAll.push({ id: rp.id, name: rp.name, meters: rp.meters || 0, isMe: false });
      }

      if (aliveAll.length <= 1) {
        this.checkBattleRoyaleEnd();
        return;
      }

      // Ordenar de menor a mayor altura (índice 0 = último lugar en peligro!)
      aliveAll.sort((a, b) => a.meters - b.meters);
      const lowest = aliveAll[0];
      const nextUp = aliveAll[1];
      this.elim.dangerPlayerName = lowest.name;

      // Estás en peligro si vas en último lugar (y hay alguien más arriba que tú)
      const meInDanger = !this.eliminated && lowest.isMe && (this.currentMeters < nextUp.meters || nextUp.meters > 0);
      if (meInDanger) {
        this.elim.inDanger = true;
        this.elim.targetMeters = Math.max(nextUp.meters, this.currentMeters + 1);
        this.elim.targetName = nextUp.name;
        this.elim.countdown = Math.max(0, this.elim.countdown - dt);
        const sec = Math.ceil(this.elim.countdown);
        if (sec > 0 && sec <= 5 && sec < this.elim.lastBeepSec) {
          this.elim.lastBeepSec = sec;
          this.sfx.countdownTick(sec <= 3);
        }
        if (this.elim.countdown <= 0) {
          this.sfx.ko();
          this.eliminateLocalPlayer('⏳ ¡ELIMINADO POR ÚLTIMO LUGAR!');
        }
      } else {
        if (this.elim.inDanger && !this.eliminated) {
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 24, '✅ ¡A SALVO!', '#27AD3D');
        }
        this.elim.inDanger = false;
        this.elim.countdown = this.elim.maxCountdown;
        this.elim.lastBeepSec = 21;
        this.elim.targetMeters = nextUp.meters;
        this.elim.targetName = nextUp.name;
      }
    } else if (!this.eliminated) {
      // MODO SOLITARIO (práctica / sin rivales en sala): línea de ritmo ascendente que activa la cuenta regresiva si te quedas abajo!
      const paceSpeed = 30 + Math.min(34, this.runTime * 0.35);
      this.elim.paceY -= paceSpeed * dt;
      const paceMeters = Math.max(1, Math.round(-this.elim.paceY / WORLD.pixelsPerMeter));
      this.elim.targetMeters = paceMeters;
      this.elim.targetName = 'RITMO';
      this.elim.dangerPlayerName = this.ranking.getPlayerName();

      if (this.currentMeters < paceMeters) {
        this.elim.inDanger = true;
        this.elim.countdown = Math.max(0, this.elim.countdown - dt);
        const sec = Math.ceil(this.elim.countdown);
        if (sec > 0 && sec <= 5 && sec < this.elim.lastBeepSec) {
          this.elim.lastBeepSec = sec;
          this.sfx.countdownTick(sec <= 3);
        }
        if (this.elim.countdown <= 0) {
          this.sfx.ko();
          this.eliminateLocalPlayer(`⏳ ¡ELIMINADO! (Meta: ${paceMeters}m)`);
        }
      } else {
        if (this.elim.inDanger) {
          this.spawnPopup(this.player.x + this.player.w / 2, this.player.y - 24, '✅ ¡A SALVO!', '#27AD3D');
        }
        this.elim.inDanger = false;
        this.elim.countdown = this.elim.maxCountdown;
        this.elim.lastBeepSec = 21;
      }
    }
  }

  togglePause() {
    if (this.state === 'playing') {
      this.commitCurrentScore();
      this.state = 'paused';
      this.onStateChange(this.state);
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.onStateChange(this.state);
    }
  }

  setInput(action, pressed) {
    if (action === 'jump') {
      if (pressed && !this.keys.jump) {
        this.keys.jumpJustPressed = true;
      }
      this.keys.jump = pressed;
    } else if (action === 'left' || action === 'right' || action === 'down' || action === 'up' || action === 'turbo') {
      this.keys[action] = pressed;
    }
  }

  spawnParticles(x, y, count, opts = {}) {
    const color = opts.color || PALETTE.steelBright;
    const speedMin = opts.speedMin ?? 40;
    const speedMax = opts.speedMax ?? 190;
    const lifeMin = opts.lifeMin ?? 0.22;
    const lifeMax = opts.lifeMax ?? 0.55;
    const sizeMin = opts.sizeMin ?? 2.5;
    const sizeMax = opts.sizeMax ?? 6;
    const gravity = opts.gravity ?? 420;
    const angleMin = opts.angleMin ?? 0;
    const angleMax = opts.angleMax ?? Math.PI * 2;

    for (let i = 0; i < count; i++) {
      const ang = angleMin + Math.random() * (angleMax - angleMin);
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        life: lifeMin + Math.random() * (lifeMax - lifeMin),
        maxLife: lifeMax,
        gravity
      });
    }
  }

  spawnConfettiBurst(count = 95, customColors = null) {
    const colors = Array.isArray(customColors) && customColors.length > 0 ? customColors : [
      PALETTE.goldBright,
      PALETTE.heroGreen,
      PALETTE.roofRed,
      PALETTE.sparkCyan,
      '#FF9E4F',
      '#FFFFFF'
    ];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
      const speed = 180 + Math.random() * 460;
      this.confetti.push({
        x: WORLD.width / 2 + (Math.random() - 0.5) * 300,
        y: 260 + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 140,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        w: 7 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 2.0 + Math.random() * 1.3,
        maxLife: 3.3
      });
    }
  }

  triggerMilestoneCelebration({ title, subtitle, badge, accent }) {
    this.milestoneBanner = {
      title,
      subtitle,
      badge,
      accent: accent || PALETTE.goldMain,
      timer: 3.5,
      duration: 3.5,
      huge: true
    };
    this.spawnConfettiBurst(100);
    this.triggerShake(8);
    this.sfx.milestone();
  }

  spawnPopup(x, y, text, color = PALETTE.neon) {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;

    // Evitar duplicados exactos en menos de 0.25s
    const dup = this.popups.find((pop) => pop.text === cleanText && (pop.maxLife - pop.life) < 0.25);
    if (dup) return;

    // Separación vertical automática para que NUNCA se encimen dos anuncios en el mismo lugar!
    let spawnY = y;
    for (let attempt = 0; attempt < 5; attempt++) {
      const collides = this.popups.some((pop) => Math.abs(pop.y - spawnY) < 26 && Math.abs(pop.x - x) < 260);
      if (!collides) break;
      spawnY -= 26;
    }

    if (this.popups.length >= 5) {
      this.popups.shift();
    }
    this.popups.push({
      x,
      y: spawnY,
      text: cleanText,
      color,
      life: 1.45,
      maxLife: 1.45
    });
  }

  triggerShake(intensity) {
    this.camera.shake = Math.max(this.camera.shake, intensity);
  }

  update(dt) {
    const step = Math.min(dt, 0.033);
    this.time += step;

    // Transición suave de oscuridad nocturna incluso en pausa/menú/espectador según el mundo visible (o Modo Apagón 🔦!)
    const curSec = getSectorForMeters(this.getViewMeters());
    const targetNightNow = this.gameMode === 'darkness'
      ? 0.95
      : (this.nightModeOverride ? Math.max(0.66, curSec.night || 0) : (curSec.night || 0));
    this.nightFactor += (targetNightNow - this.nightFactor) * Math.min(1, step * (this.gameMode === 'darkness' ? 6.0 : 3.5));

    if (this.mudTimer > 0 && this.state === 'playing') {
      this.mudTimer = Math.max(0, this.mudTimer - step);
      for (const sp of this.mudSplats) {
        sp.drip = (sp.drip || 0) + step * 22;
      }
      if (this.mudTimer <= 0) this.mudSplats = [];
    }

    if (this.player.emoteTimer > 0) {
      this.player.emoteTimer = Math.max(0, this.player.emoteTimer - step);
      if (this.player.emoteTimer <= 0) this.player.emote = null;
    }

    // Sincronizar multijugador en vivo incluso si estás esperando o pausado!
    if (this.multiplayer) {
      const p = this.player;
      this.multiplayer.tick(step, this.state === 'playing' ? {
        name: this.ranking.getPlayerName(),
        skin: this.cosmetics ? this.cosmetics.getEquippedSkin().id : 'classic',
        trail: this.cosmetics ? this.cosmetics.getEquippedTrail().id : 'classic',
        hat: this.cosmetics ? this.cosmetics.getEquippedHat().id : 'none',
        shirt: this.cosmetics ? this.cosmetics.getEquippedShirt().id : 'none',
        backpack: this.cosmetics ? this.cosmetics.getEquippedBackpack().id : 'none',
        boots: this.cosmetics ? this.cosmetics.getEquippedBoots().id : 'classic',
        icon: this.cosmetics ? this.cosmetics.getEquippedIcon().id : 'compass',
        victory: this.cosmetics ? this.cosmetics.getEquippedVictory().id : 'classic',
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        facing: p.facing,
        crouching: p.crouching,
        crouchBlend: p.crouchBlend,
        grounded: p.grounded,
        flyMode: this.flyMode,
        freeze: p.freezeTimer > 0,
        sticky: p.stickyTimer > 0,
        bubble: p.bubbleTimer > 0,
        confuse: p.confuseTimer > 0,
        meters: this.currentMeters,
        maxMeters: this.maxMeters,
        stars: this.coresCollected,
        alive: !this.eliminated,
        hp: this.hp
      } : null);
    }

    if (this.state !== 'playing') {
      this.updateParticles(step);
      this.updateConfetti(step);
      this.updatePopups(step);
      if (this.victoryFx) {
        this.victoryFx.timer -= step;
        if (this.victoryFx.timer <= 0) this.victoryFx = null;
      }
      this.keys.jumpJustPressed = false;
      return;
    }

    // Conteo inicial sincronizado 3... 2... 1... ¡YA! basado en el reloj del servidor (cero desincronización!)
    if (this.startGoFlash > 0) {
      this.startGoFlash = Math.max(0, this.startGoFlash - step);
    }
    if (this.syncGoAt && this.isInMultiplayerRoom()) {
      const elapsed = this.multiplayer.getMatchElapsed();
      if (elapsed < 0) {
        this.startCountdown = Math.max(0, -elapsed);
        const curSec = Math.ceil(this.startCountdown);
        if (curSec > 0 && curSec < this.lastStartBeepSec) {
          this.lastStartBeepSec = curSec;
          this.sfx.countdownTick(curSec <= 1);
        }
        this.updateParticles(step);
        this.updatePopups(step);
        this.keys.jumpJustPressed = false;
        this.emitHud();
        return;
      } else if (this.startCountdown > 0) {
        this.startCountdown = 0;
        this.startGoFlash = 0.95;
        this.sfx.sectorUp();
      }
      this.runTime = Math.max(0, elapsed);
    } else if (this.startCountdown > 0) {
      const prevSec = Math.ceil(this.startCountdown);
      this.startCountdown = Math.max(0, this.startCountdown - step);
      const curSec = Math.ceil(this.startCountdown);
      if (curSec > 0 && curSec < prevSec) {
        this.sfx.countdownTick(curSec <= 1);
      } else if (this.startCountdown <= 0) {
        this.startGoFlash = 0.95;
        this.sfx.sectorUp();
      }
      this.updateParticles(step);
      this.updatePopups(step);
      this.keys.jumpJustPressed = false;
      this.emitHud();
      return;
    } else {
      this.runTime += step;
    }

    // 1. Generar torre infinita por delante del jugador
    this.level.ensureGeneratedUpTo(this.player.y - 2600);

    // 2. Actualizar plataformas, enemigos, trampas y proyectiles
    this.updatePlatforms(step);
    this.updateDrones(step);
    this.updateHoppers(step);
    this.updateSpikies(step);
    this.updateBats(step);
    this.updateGhosts(step);
    this.updateJellies(step);
    this.updateBombers(step);
    this.updateTurrets(step);
    this.updateProjectiles(step);
    this.updateRockSpawners(step);
    this.updateFallingRocks(step);
    this.updateFireballs(step);
    this.updateSaws(step);
    this.updateThwomps(step);
    this.updatePendulums(step);
    this.updateBumpers(step);
    this.updateLasers();
    this.updateLightnings();

    // Suavizado de barra de vida y destello de daño
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - step * 2.2);
    if (this.hpBarTimer > 0) this.hpBarTimer = Math.max(0, this.hpBarTimer - step);
    if (this.hasHealthBar()) {
      this.displayHp += (this.hp - this.displayHp) * Math.min(1, step * 8.5);
    }

    // Secuencia corta de KO -> reaparecer en el último Checkpoint de Bandera!
    if (this.respawnTimer > 0) {
      this.respawnTimer -= step;
      this.updateParticles(step);
      this.updatePopups(step);
      if (!this.eliminated) {
      this.updateCamera(step);
    }
      if (this.respawnTimer <= 0) {
        this.respawnAtCheckpoint(false);
      }
      this.keys.jumpJustPressed = false;
      this.emitHud();
      return;
    }

    // 3. Actualizar jugador (o cámara espectador si fuiste eliminado en sala online)
    if (!this.eliminated) {
      this.updatePlayer(step);
      this.checkRemotePlayerContact(step);
      this.checkCores(step);
      this.checkHeals(step);
      if (this.hasCheckpoints()) {
        this.checkFlagCheckpoints();
      }
    } else {
      // Modo Espectador interactivo: seguir suavemente al amigo elegido (o al líder sobreviviente)!
      const target = this.getSpectateTarget();
      if (target) {
        this.camera.y += (Math.min(-215, target.y - 60) - this.camera.y) * Math.min(1, step * 6);
        this.level.ensureGeneratedUpTo(target.y - 2400);
        this.lastViewMeters = Math.max(0, Math.round(target.meters || (-(target.y + 44) / WORLD.pixelsPerMeter)));
      }
      this.checkBattleRoyaleEnd();
    }

    // 4B. Actualizar Lava Ascendente, Inundación, Jefe del Abismo, Tormenta y Eliminación!
    this.updateRisingLava(step);
    this.updateWaterMode(step);
    this.updateBossMode(step);
    this.updateStormMode(step);
    this.updateEliminationMode(step);
    this.checkBattleRoyaleEnd();

    // 5. Efectos visuales y cámara
    this.updateParticles(step);
    this.updateConfetti(step);
    this.updatePopups(step);
    if (this.victoryFx) {
      this.victoryFx.timer -= step;
      if (this.victoryFx.timer <= 0) this.victoryFx = null;
    }
    // Estelas visibles en vivo para amigos multijugador mientras corren o saltan!
    if (this.isInMultiplayerRoom()) {
      for (const rp of this.multiplayer.remotePlayers.values()) {
        if (rp.alive === false) continue;
        if ((Math.abs(rp.vx || 0) > 85 || Math.abs(rp.vy || 0) > 120) && Math.random() < 0.48) {
          this.spawnTrailEffect(rp.x + rp.w / 2, rp.y + rp.h - 6, 1, !rp.grounded, rp.trail || 'classic');
        }
      }
    }
    if (this.milestoneBanner) {
      this.milestoneBanner.timer -= step;
      if (this.milestoneBanner.timer <= 0) {
        this.milestoneBanner = null;
      }
    }
    if (!this.eliminated) {
      this.updateCamera(step);
    }

    // 6. Altitud (pies = 0m exactos), anuncio central SOLO cada 500 metros + ranking
    const feetY = this.player.y + this.player.h;
    const meters = Math.max(0, Math.round(-feetY / WORLD.pixelsPerMeter));
    this.currentMeters = meters;

    if (meters > this.maxMeters) {
      this.maxMeters = meters;

      if (meters >= 5 && meters > this.ranking.getPlayerBest()) {
        this.commitCurrentScore();
      }

      // Celebración central épica: cada 500m hasta 7000m, y cada 1500m en el Espacio Profundo hasta 16000m (Agujero Negro = zona final; después de 16000m ya no anuncia más zonas!)
      while (meters >= this.nextMilestoneM) {
        const reachedM = this.nextMilestoneM;
        if (reachedM >= 16000) {
          this.nextMilestoneM = Infinity;
        } else {
          const stepM = reachedM >= 7000 ? 1500 : 500;
          this.nextMilestoneM += stepM;
        }
        const sec = getSectorForMeters(reachedM);

        this.triggerMilestoneCelebration({
          badge: `★ ¡ROMPIENDO RÉCORDS · ${reachedM} METROS! ★`,
          title: sec.name,
          subtitle: reachedM >= 16000
            ? '¡Última zona cósmica alcanzada! Ascenso infinito'
            : (reachedM >= 7000
              ? `¡Nueva maravilla cósmica! Próxima maravilla: ${reachedM + 1500}m`
              : `¡Nuevo mundo desbloqueado! Próxima meta: ${reachedM + 500}m`),
          accent: sec.accent
        });
      }

      // Aviso limpio y agrupado cuando superas marcas de amigos (sin spam ni textos encimados!)
      const myName = this.ranking.getPlayerName().toLowerCase();
      const newlyPassed = [];
      for (const entry of this.ranking.getTop(20)) {
        const key = entry.name.toLowerCase();
        if (key === myName) continue;
        if (meters > entry.meters && !this.passedFriends.has(key)) {
          this.passedFriends.add(key);
          newlyPassed.push(entry);
        }
      }
      if (newlyPassed.length > 0 && (this.time - (this.lastPassPopupAt || -10)) >= 2.2) {
        this.lastPassPopupAt = this.time;
        newlyPassed.sort((a, b) => (b.meters || 0) - (a.meters || 0));
        const top = newlyPassed[0];
        this.sfx.sectorUp();
        const label = newlyPassed.length > 1
          ? `★ ¡Superaste a ${top.name} y +${newlyPassed.length - 1}!`
          : `★ ¡Superaste a ${top.name} (${top.meters}m)!`;
        this.spawnPopup(
          this.player.x + this.player.w / 2,
          this.player.y - 30,
          label,
          PALETTE.goldDeep
        );
      }
    }

    const viewM = this.getViewMeters();
    const sector = getSectorForMeters(viewM);
    if (sector.id !== this.currentSectorId) {
      this.currentSectorId = sector.id;
    }

    // Transición suave de oscuridad nocturna (o modo noche activado manualmente / Modo Apagón 🔦)
    const targetNight = this.gameMode === 'darkness'
      ? 0.95
      : (this.nightModeOverride ? Math.max(0.66, sector.night || 0) : (sector.night || 0));
    this.nightFactor += (targetNight - this.nightFactor) * Math.min(1, step * (this.gameMode === 'darkness' ? 6.0 : 2.8));

    this.keys.jumpJustPressed = false;
    this.emitHud();
  }

  updatePlatforms(dt) {
    // Reloj global para bloques rítmicos alternantes ('blink': cada 2.3s alternan Grupo 0 y Grupo 1)
    const blinkCycle = 4.6;
    const blinkT = this.time % blinkCycle;
    const activeBlinkGroup = blinkT < 2.3 ? 0 : 1;
    const blinkTimeLeft = blinkT < 2.3 ? (2.3 - blinkT) : (blinkCycle - blinkT);

    for (const p of this.level.platforms) {
      const prevX = p.x;
      const prevY = p.y;

      if (p.type === 'moving') {
        const offset = Math.sin(this.time * p.moveSpeed + p.movePhase) * p.moveRange;
        if (p.moveAxis === 'x') {
          p.x = p.baseX + offset;
        } else {
          p.y = p.baseY + offset;
        }
      }

      p.vx = (p.x - prevX) / dt;
      p.vy = (p.y - prevY) / dt;

      if (p.type === 'blink') {
        p.blinkSolid = (p.blinkGroup === activeBlinkGroup);
        p.blinkWarn = p.blinkSolid && blinkTimeLeft < 0.55;
      }

      if (p.hasSpikes) {
        const cyc = (this.time + p.spikePhase) % p.spikePeriod;
        if (cyc < 0.95) {
          p.spikeState = 'out';
        } else if (cyc > p.spikePeriod - 0.65) {
          p.spikeState = 'warn';
        } else {
          p.spikeState = 'hidden';
        }
      }

      if (p.type === 'crumble') {
        if (p.crumbleState === 'shaking') {
          p.crumbleTimer -= dt;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'gone';
            p.crumbleTimer = 3.1;
            this.sfx.crumble();
            this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 14, {
              color: PALETTE.stoneLight,
              speedMin: 50,
              speedMax: 180,
              gravity: 600
            });
          }
        } else if (p.crumbleState === 'gone') {
          p.crumbleTimer -= dt;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'solid';
          }
        }
      }

      if (p.type === 'bounce' && p.bounceAnim > 0) {
        p.bounceAnim = Math.max(0, p.bounceAnim - dt * 4.5);
      }

      if (p.type === 'seesaw') {
        const rider = (this.player.grounded && this.player.onPlatform === p) ? this.player : null;
        if (rider) {
          const offsetNorm = ((rider.x + rider.w / 2) - (p.x + p.w / 2)) / (p.w / 2);
          p.tilt += Math.max(-1, Math.min(1, offsetNorm)) * 1.45 * dt;
          p.tilt = Math.max(-0.42, Math.min(0.42, p.tilt));
        } else {
          p.tilt += (0 - p.tilt) * Math.min(1, dt * 4.5);
        }
      }

      // ⚡ Plataforma temporalmente electrificada por un Cañón Eléctrico Tesla!
      if (p.electrifiedTimer && p.electrifiedTimer > 0) {
        p.electrifiedTimer = Math.max(0, p.electrifiedTimer - dt);
        if (
          p.electrifiedTimer > 0 &&
          !this.eliminated &&
          !this.flyMode &&
          this.player.grounded &&
          this.player.onPlatform === p &&
          this.player.invulnTimer <= 0
        ) {
          const pushDir = (this.player.x + this.player.w / 2) < (p.x + p.w / 2) ? -1 : 1;
          this.sfx.zap();
          this.spawnParticles(this.player.x + this.player.w / 2, p.y, 16, {
            color: '#5CF2FF',
            speedMin: 65,
            speedMax: 220,
            gravity: 160
          });
          this.applyKnockback(pushDir * 235, -345, '⚡ ¡SUPERFICIE ELECTRIFICADA!', 15);
        }
      }
    }
  }

  updateDrones(dt) {
    for (const d of this.level.drones) {
      if (!d.alive) {
        d.respawnTimer -= dt;
        if (d.respawnTimer <= 0) {
          d.alive = true;
          this.spawnParticles(d.x + d.w / 2, d.y + d.h / 2, 10, {
            color: PALETTE.sparkCyan,
            speedMin: 40,
            speedMax: 140,
            gravity: 0
          });
        }
        continue;
      }

      const prevX = d.x;
      d.x = d.baseX + Math.sin(this.time * (d.speed / Math.max(40, d.patrolRange)) + d.phase) * d.patrolRange - d.w / 2;
      d.y = d.baseY + Math.sin(this.time * 4.2 + d.phase) * 5;
      d.dir = d.x >= prevX ? 1 : -1;
    }
  }

  updateHoppers(dt) {
    for (const h of this.level.hoppers) {
      if (!h.alive) {
        h.respawnTimer -= dt;
        if (h.respawnTimer <= 0) {
          h.alive = true;
          h.y = h.floorY - h.h;
          h.vy = 0;
          h.grounded = true;
          this.spawnParticles(h.x + h.w / 2, h.y + h.h / 2, 10, {
            color: PALETTE.goldBright,
            speedMin: 40,
            speedMax: 140,
            gravity: 0
          });
        }
        continue;
      }

      if (h.grounded) {
        if (h.crouchTimer > 0) {
          h.crouchTimer -= dt;
          if (h.crouchTimer <= 0) {
            h.vy = -440;
            h.grounded = false;
          }
        } else {
          h.x += h.vx * dt;
          if (h.x <= h.minX) {
            h.x = h.minX;
            h.vx = Math.abs(h.vx);
          } else if (h.x >= h.maxX) {
            h.x = h.maxX;
            h.vx = -Math.abs(h.vx);
          }
          h.jumpTimer -= dt;
          if (h.jumpTimer <= 0) {
            h.crouchTimer = 0.35;
            h.jumpTimer = 1.65;
          }
        }
      } else {
        h.vy += 1200 * dt;
        h.x += h.vx * 0.75 * dt;
        h.x = Math.max(h.minX, Math.min(h.maxX, h.x));
        h.y += h.vy * dt;
        if (h.y + h.h >= h.floorY) {
          h.y = h.floorY - h.h;
          h.vy = 0;
          h.grounded = true;
        }
      }
    }
  }

  updateTurrets(dt) {
    const camY = this.camera.y;
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;

    for (const t of this.level.turrets) {
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 5);
      if (Math.abs(t.y - camY) > 540) continue;

      t.timer += dt;
      if (t.timer >= t.period) {
        t.timer -= t.period;
        t.recoil = 1.0;
        const dir = t.side === -1 ? 1 : -1;
        const cx = t.x + t.w / 2;
        const cy = t.y + t.h / 2;

        let sx = t.side === -1 ? t.x + t.w + 4 : t.x - 4;
        let sy = cy;
        let vx = dir * 225;
        let vy = 0;
        let ay = 0;

        if (t.variant === 'fan') {
          // Cañón Abanico: 3 bolitas más lentas y pequeñas en abanico con huecos claros!
          const angles = [-0.26, 0, 0.26];
          const spd = 182;
          for (const a of angles) {
            this.projectiles.push({
              x: sx,
              y: sy,
              vx: dir * Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              ay: 0,
              variant: 'fan',
              r: 9,
              dir,
              spin: 0,
              trail: [],
              life: 4.5
            });
          }
          this.sfx.cannon();
          this.spawnParticles(sx, sy, 10, {
            color: '#FF9E4F',
            speedMin: 40,
            speedMax: 130,
            gravity: 35,
            lifeMin: 0.14,
            lifeMax: 0.28
          });
          continue;
        }

        if (t.variant === 'diagonal') {
          const spd = 238;
          const ang = t.angle || -0.45;
          sx = cx + dir * Math.cos(ang) * 22;
          sy = cy + Math.sin(ang) * 22;
          vx = dir * Math.cos(ang) * spd;
          vy = Math.sin(ang) * spd;
        } else if (t.variant === 'curve') {
          const speedX = 215;
          vx = dir * speedX;
          const distX = Math.max(110, Math.min(540, Math.abs(px - sx)));
          const flightT = distX / speedX;
          const dy = Math.max(-240, Math.min(240, py - sy));
          const curveSign = dy === 0 ? -1 : Math.sign(dy);
          const initialOffsetVy = -curveSign * 75;
          const rawAy = (2 * (dy - initialOffsetVy * flightT)) / (flightT * flightT);
          ay = Math.max(-340, Math.min(340, rawAy));
          vy = initialOffsetVy;
        } else if (t.variant === 'freeze') {
          vx = dir * 212;
        } else if (t.variant === 'sticky') {
          vx = dir * 208;
        } else if (t.variant === 'bubble') {
          vx = dir * 165;
        } else if (t.variant === 'confuse') {
          vx = dir * 205;
        } else if (t.variant === 'warp') {
          vx = dir * 198;
        } else if (t.variant === 'mud') {
          vx = dir * 196;
          vy = -34;
          ay = 62;
        } else if (t.variant === 'tesla') {
          vx = dir * 210;
        } else if (t.variant === 'windblast') {
          vx = dir * 275;
        }

        const pRadius = t.variant === 'windblast'
          ? 16
          : (t.variant === 'bubble' ? 15 : (t.variant === 'warp' ? 14 : (t.variant === 'freeze' || t.variant === 'sticky' || t.variant === 'mud' || t.variant === 'tesla' ? 13 : 12)));
        this.projectiles.push({
          x: sx,
          y: sy,
          vx,
          vy,
          ay,
          variant: t.variant || 'straight',
          r: pRadius,
          dir,
          spin: 0,
          bobPhase: Math.random() * Math.PI * 2,
          trail: [],
          life: 5.0
        });
        this.sfx.cannon();
        const muzzleColor = {
          curve: '#D6B8FF',
          diagonal: PALETTE.sparkCyan,
          freeze: '#98F5FF',
          sticky: '#FFD24D',
          bubble: '#FFB8F0',
          confuse: '#C48CFF',
          warp: '#7CF5FF',
          mud: '#8F582A',
          tesla: '#5CF2FF',
          windblast: '#E8FCFF'
        }[t.variant] || PALETTE.cream;
        this.spawnParticles(sx, sy, 8, {
          color: muzzleColor,
          speedMin: 35,
          speedMax: 120,
          gravity: 40,
          lifeMin: 0.15,
          lifeMax: 0.3
        });
      }
    }
  }

  updateProjectiles(dt) {
    const minX = WORLD.wallThickness;
    const maxX = WORLD.width - WORLD.wallThickness;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i];
      b.life -= dt;

      // Guardar rastro breve para ver claramente la curva o diagonal
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 7) b.trail.shift();

      if (b.ay) {
        b.vy += b.ay * dt;
        // Limitar velocidad vertical para que la curva siga siendo limpia y esquivable
        b.vy = Math.max(-340, Math.min(340, b.vy));
      }
      if (b.variant === 'bubble') {
        b.bobPhase = (b.bobPhase || 0) + dt * 5.2;
        b.vy = Math.sin(b.bobPhase) * 48;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.spin += dt * (b.variant === 'curve' || b.variant === 'warp' ? 14 : 6) * b.dir;

      // ⚡ Cañón Eléctrico Encadenado: al rozar cerca de plataformas (o del agua), electrifica temporalmente la superficie!
      if (b.variant === 'tesla') {
        for (const plat of this.level.platforms) {
          if (plat.type === 'crumble' && plat.crumbleState === 'gone') continue;
          if (plat.type === 'blink' && !plat.blinkSolid) continue;
          if (b.x >= plat.x - 18 && b.x <= plat.x + plat.w + 18 && Math.abs(b.y - plat.y) <= 34) {
            if (!plat.electrifiedTimer || plat.electrifiedTimer < 0.4) {
              this.spawnParticles(Math.max(plat.x, Math.min(plat.x + plat.w, b.x)), plat.y, 5, {
                color: '#5CF2FF',
                speedMin: 35,
                speedMax: 115,
                gravity: 80
              });
            }
            plat.electrifiedTimer = 3.0;
          }
        }
      }

      const outBounds =
        b.life <= 0 ||
        b.x - b.r < minX ||
        b.x + b.r > maxX ||
        b.y > 40 ||
        Math.abs(b.y - this.camera.y) > 950;

      if (outBounds) {
        this.spawnParticles(b.x, b.y, 6, {
          color: b.variant === 'curve' ? '#C7A6FF' : PALETTE.goldBright,
          speedMin: 40,
          speedMax: 130,
          gravity: 160,
          lifeMin: 0.12,
          lifeMax: 0.25
        });
        this.projectiles.splice(i, 1);
      }
    }
  }

  updateRockSpawners(dt) {
    const camY = this.camera.y;
    for (const rs of this.level.rockSpawners) {
      if (Math.abs(rs.y - camY) > 640) continue;
      rs.timer += dt;
      if (rs.timer >= rs.period) {
        rs.timer -= rs.period;
        this.fallingRocks.push({
          x: rs.x,
          y: rs.y,
          vy: 70,
          r: 15,
          rot: 0,
          vRot: (Math.random() < 0.5 ? 1 : -1) * 4.5,
          life: 3.2
        });
      }
    }
  }

  updateFallingRocks(dt) {
    for (let i = this.fallingRocks.length - 1; i >= 0; i--) {
      const rk = this.fallingRocks[i];
      rk.life -= dt;
      rk.vy = Math.min(540, rk.vy + 760 * dt);
      rk.y += rk.vy * dt;
      rk.rot += rk.vRot * dt;
      if (rk.life <= 0 || rk.y > 40) {
        this.fallingRocks.splice(i, 1);
      }
    }
  }

  /**
   * Bolas de Fuego verticales al azar (temática de lava 0m–500m):
   * - De 0m a 250m: cae una bola de fuego ocasional (~cada 4.6s) para dar ambiente volcánico.
   * - De 250m a 500m (LLUVIA DE FUEGO · SOLO TRAMPOLINES): ¡caen al azar cada ~1.8s mientras saltas de trampolín en trampolín!
   * - Cada bola muestra primero un aviso `🔥 !` arriba durante 0.95s antes de caer en vertical.
   */
  updateFireballs(dt) {
    const sector = getSectorForMeters(this.currentMeters);
    const inLavaWorld = sector.biome === 'core';
    const inFireRain = Boolean(sector.isFireRain);

    if (inLavaWorld && this.currentMeters >= 15) {
      this.fireballSpawnTimer -= dt;
      if (this.fireballSpawnTimer <= 0) {
        const minX = WORLD.wallThickness + 68;
        const maxX = WORLD.width - WORLD.wallThickness - 68;
        // Posición X al azar (con ligera probabilidad de caer cerca del carril actual para dar emoción)
        let fx = minX + Math.random() * (maxX - minX);
        if (Math.random() < 0.35) {
          fx = Math.max(minX, Math.min(maxX, this.player.x + this.player.w / 2 + (Math.random() - 0.5) * 260));
        }

        const r = inFireRain ? (26 + Math.random() * 8) : (28 + Math.random() * 6);
        this.fireballs.push({
          x: fx,
          y: this.camera.y - 430,
          vy: 0,
          r,
          state: 'warn', // 'warn' -> 'fall'
          warnTimer: 0.95,
          life: 4.5
        });

        this.fireballSpawnTimer = inFireRain
          ? (1.55 + Math.random() * 0.75)
          : (4.4 + Math.random() * 2.2);
      }
    }

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      if (fb.state === 'warn') {
        fb.warnTimer -= dt;
        // Mantener la alerta arriba siguiendo suavemente la cámara
        fb.y = this.camera.y - 430;
        if (fb.warnTimer <= 0) {
          fb.state = 'fall';
          fb.vy = 180;
          this.sfx.fireball();
        }
      } else {
        fb.life -= dt;
        fb.vy = Math.min(520, fb.vy + 520 * dt);
        fb.y += fb.vy * dt;

        if (Math.random() < 0.45) {
          this.spawnParticles(fb.x + (Math.random() - 0.5) * fb.r, fb.y - fb.r * 0.5, 1, {
            color: Math.random() < 0.5 ? PALETTE.goldBright : PALETTE.lavaMain,
            speedMin: 20,
            speedMax: 80,
            angleMin: -Math.PI * 0.8,
            angleMax: -Math.PI * 0.2,
            gravity: -60,
            lifeMin: 0.16,
            lifeMax: 0.32,
            sizeMin: 3,
            sizeMax: 6
          });
        }

        if (fb.life <= 0 || fb.y > 60 || fb.y > this.camera.y + 620) {
          this.fireballs.splice(i, 1);
        }
      }
    }
  }

  updateSaws(dt) {
    for (const s of this.level.saws) {
      s.x = s.cx + Math.sin(this.time * s.speed + s.phase) * s.range;
      s.angle += dt * 8.5;
    }
  }

  updateBumpers(dt) {
    for (const bp of this.level.bumpers) {
      if (bp.hitAnim > 0) bp.hitAnim = Math.max(0, bp.hitAnim - dt * 5);
    }
  }

  updateLasers() {
    for (const l of this.level.lasers) {
      const cycle = (this.time + l.phase) % l.period;
      if (cycle < l.activeDur) {
        l.state = 'on';
      } else if (cycle > l.period - l.warnDur) {
        l.state = 'warn';
      } else {
        l.state = 'off';
      }
    }
  }

  updateLightnings() {
    const camY = this.camera.y;
    for (const lt of this.level.lightnings) {
      const prev = lt.state;
      const cyc = (this.time + lt.phase) % lt.period;
      if (cyc < lt.strikeDur) {
        lt.state = 'strike';
      } else if (cyc > lt.period - lt.warnDur) {
        lt.state = 'warn';
      } else {
        lt.state = 'idle';
      }

      // Al iniciar el relámpago cerca de la cámara: sonido eléctrico + chispas en el punto de impacto!
      if (lt.state === 'strike' && prev !== 'strike' && Math.abs((lt.y + lt.h * 0.5) - camY) < 520) {
        lt.boltSeed = Math.floor(Math.random() * 10000);
        this.sfx.lightning();
        this.triggerShake(4);
        this.spawnParticles(lt.x, lt.y + lt.h, 12, {
          color: PALETTE.goldBright,
          speedMin: 60,
          speedMax: 210,
          angleMin: -Math.PI,
          angleMax: 0,
          lifeMin: 0.16,
          lifeMax: 0.34
        });
        this.spawnParticles(lt.x, lt.y + lt.h, 6, {
          color: PALETTE.sparkCyan,
          speedMin: 50,
          speedMax: 180,
          angleMin: -Math.PI,
          angleMax: 0,
          lifeMin: 0.15,
          lifeMax: 0.3
        });
      }
    }
  }

  updatePlayer(dt) {
    const p = this.player;
    const ph = this.physics;

    // === MODO VOLAR (SOLO TESTEO) ===
    // Vuelo libre sin gravedad ni daño, con Shift para Turbo!
    if (this.flyMode) {
      const flySpeed = this.keys.turbo ? 3600 : 620;
      const dx = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      const dy = (this.keys.down ? 1 : 0) - ((this.keys.up || this.keys.jump) ? 1 : 0);

      p.vx += (dx * flySpeed - p.vx) * Math.min(1, dt * 14);
      p.vy += (dy * flySpeed - p.vy) * Math.min(1, dt * 14);
      if (dx !== 0) p.facing = dx;

      if (p.grounded && Math.abs(p.vx) > 65 && Math.random() < 0.52) {
      this.spawnTrailEffect(p.x + p.w / 2 - p.facing * 8, p.y + p.h - 4, 1, false);
    } else if (!p.grounded && (Math.abs(p.vy) > 95 || Math.abs(p.vx) > 95) && Math.random() < 0.72) {
      this.spawnTrailEffect(p.x + p.w / 2, p.y + p.h - 8, 1, true);
    }

    p.x += p.vx * dt;
      p.y += p.vy * dt;

      const minX = WORLD.wallThickness;
      const maxX = WORLD.width - WORLD.wallThickness - p.w;
      p.x = Math.max(minX, Math.min(maxX, p.x));
      if (p.y + p.h > 0) {
        p.y = -p.h;
        p.vy = Math.min(0, p.vy);
      }

      p.grounded = false;
      p.onPlatform = null;
      p.crouching = false;
      p.crouchBlend = 0;
      p.freezeTimer = 0;
      p.stickyTimer = 0;
      p.bubbleTimer = 0;
      p.confuseTimer = 0;
      p.fallPeakY = p.y;
      p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 12);
      p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 12);

      if (Math.random() < 0.45) {
        this.spawnParticles(p.x + p.w / 2, p.y + p.h * 0.7, 1, {
          color: this.keys.turbo ? PALETTE.goldBright : PALETTE.sparkCyan,
          speedMin: 15,
          speedMax: 70,
          gravity: 40,
          lifeMin: 0.16,
          lifeMax: 0.34,
          sizeMin: 3,
          sizeMax: 5.5
        });
      }
      return;
    }

    if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.splatTimer > 0) p.splatTimer = Math.max(0, p.splatTimer - dt);
    if (p.freezeTimer > 0) p.freezeTimer = Math.max(0, p.freezeTimer - dt);
    if (p.stickyTimer > 0) p.stickyTimer = Math.max(0, p.stickyTimer - dt);
    if (p.confuseTimer > 0) p.confuseTimer = Math.max(0, p.confuseTimer - dt);

    // === ESTADO ATRAPADO EN BURBUJA 🫧 ===
    // Flota suavemente hacia arriba y de lado; pulsar Salto revienta la burbuja antes!
    if (p.bubbleTimer > 0) {
      p.bubbleTimer = Math.max(0, p.bubbleTimer - dt);
      p.grounded = false;
      p.onPlatform = null;
      p.vx = p.bubbleDir * 82 + ((this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0)) * 55;
      p.vy = -118 + Math.sin(this.time * 5.5) * 28;
      if (p.grounded && Math.abs(p.vx) > 65 && Math.random() < 0.52) {
      this.spawnTrailEffect(p.x + p.w / 2 - p.facing * 8, p.y + p.h - 4, 1, false);
    } else if (!p.grounded && (Math.abs(p.vy) > 95 || Math.abs(p.vx) > 95) && Math.random() < 0.72) {
      this.spawnTrailEffect(p.x + p.w / 2, p.y + p.h - 8, 1, true);
    }

    p.x += p.vx * dt;
      p.y += p.vy * dt;
      const minX = WORLD.wallThickness;
      const maxX = WORLD.width - WORLD.wallThickness - p.w;
      if (p.x <= minX) { p.x = minX; p.bubbleDir = 1; }
      if (p.x >= maxX) { p.x = maxX; p.bubbleDir = -1; }
      p.fallPeakY = p.y;

      if (this.keys.jumpJustPressed || p.bubbleTimer <= 0) {
        p.bubbleTimer = 0;
        p.vy = -340;
        this.sfx.bubblePop();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 14, {
          color: '#FFB8F0',
          speedMin: 60,
          speedMax: 180,
          gravity: 40
        });
      }
      this.checkSawCollisions();
      this.checkLaserCollisions();
      this.checkLightningCollisions();
      this.checkPendulumCollisions();
      return;
    }

    // Si está CONGELADO ❄️, pulsar salto ayuda a romper el hielo antes!
    if (p.freezeTimer > 0 && this.keys.jumpJustPressed) {
      p.freezeTimer = Math.max(0, p.freezeTimer - 0.34);
      p.scaleX = 1.16;
      p.scaleY = 0.88;
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 6, {
        color: '#A8F5FF',
        speedMin: 40,
        speedMax: 140
      });
      if (p.freezeTimer <= 0) {
        this.sfx.bubblePop();
        this.spawnPopup(p.x + p.w / 2, p.y - 12, '¡LIBRE!', '#6EEBFF');
      }
    }

    if (p.grounded && p.onPlatform) {
      const plat = p.onPlatform;
      if ((plat.type === 'crumble' && plat.crumbleState === 'gone') || (plat.type === 'blink' && !plat.blinkSolid)) {
        p.grounded = false;
        p.onPlatform = null;
      } else {
        p.x += plat.vx * dt;
        const surfY = this.getPlatformSurfaceY(plat, p.x + p.w / 2);
        p.y = surfY - p.h;
        if (plat.type === 'conveyor' && p.stunTimer <= 0) {
          p.x += plat.beltSpeed * dt;
        }
      }
    }

    if (p.grounded) {
      p.coyoteTimer = ph.coyoteMax;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (this.keys.jumpJustPressed) {
      p.jumpBufferTimer = ph.jumpBufferMax;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    // Estado de agacharse (S / ↓ / Ctrl / C): funciona en suelo y también se encoge en el aire!
    const wantCrouch = this.keys.down && p.stunTimer <= 0;
    if (wantCrouch !== p.crouching) {
      const feetY = p.y + p.h;
      p.crouching = wantCrouch;
      p.h = wantCrouch ? p.crouchH : p.standH;
      p.y = feetY - p.h;
      if (wantCrouch) {
        p.scaleX = 1.28;
        p.scaleY = 0.72;
        if (p.grounded) {
          this.sfx.crouch();
          this.spawnParticles(p.x + p.w / 2, p.y + p.h, 5, {
            color: PALETTE.cream,
            speedMin: 25,
            speedMax: 85,
            angleMin: -Math.PI,
            angleMax: 0,
            lifeMin: 0.14,
            lifeMax: 0.26,
            sizeMin: 2.5,
            sizeMax: 4.5
          });
        }
      } else {
        p.scaleX = 0.86;
        p.scaleY = 1.16;
      }
    }

    // Mezcla suave de animación de agachado (0 -> 1 en ~0.11s)
    const targetCrouchBlend = p.crouching ? 1 : 0;
    p.crouchBlend += (targetCrouchBlend - p.crouchBlend) * Math.min(1, dt * 18);

    const rawMoveDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    const moveDir = (p.stunTimer > 0 || p.splatTimer > 0.14 || p.freezeTimer > 0)
      ? 0
      : (p.confuseTimer > 0 ? -rawMoveDir : rawMoveDir);

    const onIce = p.grounded && p.onPlatform && p.onPlatform.type === 'ice';
    const onSeesaw = p.grounded && p.onPlatform && p.onPlatform.type === 'seesaw';
    const isSticky = p.stickyTimer > 0;

    if (moveDir !== 0) {
      let accel = p.grounded ? (p.crouching ? ph.accelGround * 0.45 : ph.accelGround) : ph.accelAir;
      let maxSpd = p.crouching ? ph.maxSpeed * 0.36 : ph.maxSpeed;
      if (onIce) {
        accel *= 0.48;
        maxSpd *= 1.08;
      }
      if (isSticky && p.grounded) {
        accel *= 0.34;
        maxSpd *= 0.28;
      }
      const reversing = Math.sign(p.vx) !== 0 && Math.sign(p.vx) !== moveDir;
      p.vx += moveDir * accel * (reversing ? (onIce ? 1.15 : 1.55) : 1.0) * dt;
      if (reversing && p.grounded && Math.abs(p.vx) > 150 && Math.random() < 0.45) {
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, 2, {
          color: onIce ? '#B8F6FF' : PALETTE.cream,
          speedMin: 20,
          speedMax: 75,
          angleMin: -Math.PI * 0.9,
          angleMax: -Math.PI * 0.1,
          lifeMin: 0.14,
          lifeMax: 0.25,
          sizeMin: 3,
          sizeMax: 5
        });
      }
      if (Math.abs(p.vx) > maxSpd && p.stunTimer <= 0 && p.sideWindDir === 0) {
        if ((p.crouching || onIce) && Math.abs(p.vx) > maxSpd + 15) {
          p.vx -= Math.sign(p.vx) * ph.frictionGround * (onIce ? 0.18 : 0.65) * dt;
        } else {
          p.vx = Math.sign(p.vx) * maxSpd;
        }
      }
      p.facing = moveDir;
    } else {
      let fric = p.grounded ? (p.crouching ? ph.frictionGround * 0.72 : ph.frictionGround) : ph.frictionAir;
      if (p.freezeTimer > 0 && p.grounded) fric = ph.frictionGround * 0.16;
      else if (onIce) fric = ph.frictionGround * (p.crouching ? 0.38 : 0.16);
      else if (isSticky && p.grounded) fric = ph.frictionGround * 2.4;
      else if (onSeesaw && Math.abs(p.onPlatform.tilt) > 0.05) {
        // En el balancín inclinado pierdes agarre para resbalar realmente hacia el borde bajo!
        fric *= Math.max(0.05, 1 - Math.abs(p.onPlatform.tilt) * 2.5);
      }

      if (Math.abs(p.vx) <= fric * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * fric * dt;
      }
    }

    // Deslizamiento real por gravedad sobre plataforma Balancín (seesaw ⚖️)
    if (onSeesaw && !isSticky) {
      p.vx += Math.sin(p.onPlatform.tilt) * 1150 * dt;
      const maxSlide = ph.maxSpeed * 1.15;
      if (Math.abs(p.vx) > maxSlide) p.vx = Math.sign(p.vx) * maxSlide;
    }

    // Ráfaga de VIENTO LATERAL (agacharse o estar pegado con miel reduce el empuje del viento!)
    p.sideWindDir = 0;
    for (const sw of this.level.sideWinds) {
      if (p.y + p.h > sw.y && p.y < sw.y + sw.h) {
        p.sideWindDir = sw.dir;
        const pushFactor = (isSticky && p.grounded) ? 0.08 : (p.grounded ? (p.crouching ? 0.22 : 0.52) : 1.0);
        p.vx += sw.dir * sw.force * pushFactor * dt;
        const cap = ph.maxSpeed + 160;
        if (Math.abs(p.vx) > cap) p.vx = Math.sign(p.vx) * cap;
        break;
      }
    }

    // 🌪️ Ráfaga global de Modo Tormenta Tóxica / Arena (¡agacharse reduce 75% el vendaval!)
    if (this.storm && this.storm.active && this.storm.gustActive) {
      p.sideWindDir = this.storm.gustDir;
      const stormPush = (isSticky && p.grounded) ? 0.1 : (p.grounded ? (p.crouching ? 0.22 : 0.58) : 0.95);
      p.vx += this.storm.gustDir * 440 * stormPush * dt;
      const cap = ph.maxSpeed + 150;
      if (Math.abs(p.vx) > cap) p.vx = Math.sign(p.vx) * cap;
    }

    const inWater = Boolean(this.water && this.water.active && (p.y + p.h * 0.55 > this.water.y));

    if (p.jumpBufferTimer > 0 && p.stunTimer <= 0 && p.freezeTimer <= 0) {
      if (inWater && p.coyoteTimer <= 0) {
        // 🌊 Brazada de nado bajo el agua: puedes nadar hacia arriba en cualquier momento para buscar aire!
        p.vy = -335;
        p.grounded = false;
        p.onPlatform = null;
        p.jumpBufferTimer = 0;
        p.wallJumpsUsed = 0;
        p.scaleX = 0.84;
        p.scaleY = 1.18;
        this.sfx.bubblePop();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h - 4, 6, {
          color: '#9EF8FF',
          speedMin: 25,
          speedMax: 90,
          gravity: -110,
          lifeMin: 0.18,
          lifeMax: 0.36
        });
      } else if (p.coyoteTimer > 0) {
        if (p.crouching) {
          const feetY = p.y + p.h;
          p.crouching = false;
          p.h = p.standH;
          p.y = feetY - p.h;
        }
        // Si está pegado con miel/slime 🍯, solo da un saltito pegajoso bajito (y acorta un poco el efecto!)
        if (isSticky) {
          p.vy = ph.jumpVelocity * 0.36;
          p.stickyTimer = Math.max(0, p.stickyTimer - 0.35);
          this.sfx.sticky();
          this.spawnParticles(p.x + p.w / 2, p.y + p.h, 6, {
            color: '#FFD24D',
            speedMin: 20,
            speedMax: 85,
            angleMin: -Math.PI * 0.9,
            angleMax: -Math.PI * 0.1
          });
        } else {
          p.vy = ph.jumpVelocity;
          this.sfx.jump();
          this.spawnTrailEffect(p.x + p.w / 2, p.y + p.h - 2, 12, true);
        }
        p.grounded = false;
        p.onPlatform = null;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.splatTimer = 0;
        p.scaleX = 0.78;
        p.scaleY = 1.28;
      } else if (p.wallDir !== 0 && p.wallJumpsUsed < 1) {
        // Máximo 1 salto de muro por vuelo (evita escalar infinitamente por la pared!)
        p.wallJumpsUsed += 1;
        p.vy = ph.wallJumpVy;
        p.vx = -p.wallDir * ph.wallJumpVx;
        p.facing = -p.wallDir;
        p.jumpBufferTimer = 0;
        p.scaleX = 0.76;
        p.scaleY = 1.26;
        this.sfx.wallJump();
        this.spawnParticles(p.wallDir === -1 ? p.x : p.x + p.w, p.y + p.h * 0.5, 9, {
          color: PALETTE.goldBright,
          speedMin: 60,
          speedMax: 180,
          lifeMin: 0.16,
          lifeMax: 0.32
        });
      }
    }

    if (!this.keys.jump && p.vy < -220 && p.stunTimer <= 0 && !p.inWind && !p.springBoost) {
      p.vy *= Math.pow(0.28, dt * 8);
    }
    if (p.vy >= 0) p.springBoost = false;

    // Corrientes ascendentes / géiseres
    p.inWind = false;
    for (const w of this.level.winds) {
      const inside =
        p.x + p.w > w.x + 4 &&
        p.x < w.x + w.w - 4 &&
        p.y + p.h > w.y &&
        p.y < w.y + w.h;

      if (inside) {
        p.inWind = true;
        p.wallJumpsUsed = 0;
        p.grounded = false;
        p.onPlatform = null;
        p.vy -= w.force * dt;
        if (p.vy < -470) p.vy = -470;
        p.fallPeakY = Math.max(p.fallPeakY, p.y - 40);
        if (Math.random() < 0.25) {
          this.spawnParticles(p.x + p.w / 2, p.y + p.h, 1, {
            color: PALETTE.white,
            speedMin: 20,
            speedMax: 60,
            angleMin: -Math.PI * 0.65,
            angleMax: -Math.PI * 0.35,
            gravity: -140,
            lifeMin: 0.2,
            lifeMax: 0.35
          });
        }
        break;
      }
    }

    // Vórtices / Imanes aéreos 🌀 (atraen suavemente al jugador cuando salta cerca!)
    this.applyVortexForces(dt);

    // Gravedad (mantener ↓ en el aire permite bajar ligeramente más rápido; bajo el agua flotas y nadas más lento!)
    const fastFallMult = (!p.grounded && this.keys.down && p.vy > 0 && !p.inWind) ? 1.45 : 1.0;
    if (inWater) {
      p.vx *= Math.pow(0.86, dt * 10);
      p.vy += ph.gravity * 0.36 * fastFallMult * dt;
      const waterMaxFall = this.keys.down ? 245 : 170;
      if (p.vy > waterMaxFall) p.vy = waterMaxFall;
    } else {
      p.vy += ph.gravity * fastFallMult * dt;
      if (p.vy > ph.maxFallSpeed) p.vy = ph.maxFallSpeed;
    }

    if (p.grounded || p.vy <= 0) {
      p.fallPeakY = p.y;
    }

    if (p.grounded && Math.abs(p.vx) > 65 && Math.random() < 0.52) {
      this.spawnTrailEffect(p.x + p.w / 2 - p.facing * 8, p.y + p.h - 4, 1, false);
    } else if (!p.grounded && (Math.abs(p.vy) > 95 || Math.abs(p.vx) > 95) && Math.random() < 0.72) {
      this.spawnTrailEffect(p.x + p.w / 2, p.y + p.h - 8, 1, true);
    }

    p.x += p.vx * dt;
    p.wallDir = 0;
    const minX = WORLD.wallThickness;
    const maxX = WORLD.width - WORLD.wallThickness - p.w;

    if (p.x <= minX) {
      p.x = minX;
      if (p.vx < 0) p.vx = 0;
      if (!p.grounded) p.wallDir = -1;
    } else if (p.x >= maxX) {
      p.x = maxX;
      if (p.vx > 0) p.vx = 0;
      if (!p.grounded) p.wallDir = 1;
    }

    if (p.wallDir !== 0 && p.vy > ph.wallSlideMaxVy && p.stunTimer <= 0) {
      const pushingWall = (p.wallDir === -1 && this.keys.left) || (p.wallDir === 1 && this.keys.right);
      if (pushingWall) {
        p.vy = ph.wallSlideMaxVy;
        p.fallPeakY = Math.max(p.fallPeakY, p.y - 60);
        if (Math.random() < 0.35) {
          this.spawnParticles(p.wallDir === -1 ? p.x : p.x + p.w, p.y + p.h * 0.4, 1, {
            color: PALETTE.goldBright,
            speedMin: 15,
            speedMax: 60,
            lifeMin: 0.12,
            lifeMax: 0.25,
            sizeMin: 2.5,
            sizeMax: 4
          });
        }
      }
    }

    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    const newBottom = p.y + p.h;
    const pcx = p.x + p.w / 2;

    let landedPlat = null;
    let landedSurfY = 0;
    if (p.vy >= 0) {
      for (const plat of this.level.platforms) {
        if (plat.type === 'crumble' && plat.crumbleState === 'gone') continue;
        if (plat.type === 'blink' && !plat.blinkSolid) continue;

        let overlapX;
        if (plat.type === 'seesaw') {
          const cx = plat.x + plat.w / 2;
          const halfSpan = (plat.w / 2) * Math.cos(plat.tilt || 0);
          overlapX = (p.x + p.w - 6) > (cx - halfSpan) && (p.x + 6) < (cx + halfSpan);
        } else {
          overlapX = (p.x + p.w - 4) > plat.x && (p.x + 4) < (plat.x + plat.w);
        }
        if (!overlapX) continue;

        const surfY = this.getPlatformSurfaceY(plat, pcx);
        const prevPlatTop = surfY - plat.vy * dt;
        const ridingThisSeesaw = p.grounded && p.onPlatform === plat && plat.type === 'seesaw';
        const crossedTop = ridingThisSeesaw
          ? (newBottom >= surfY - 14 && prevBottom <= surfY + 24)
          : (prevBottom <= prevPlatTop + 12 && newBottom >= surfY);

        if (crossedTop) {
          if (!landedPlat || surfY < landedSurfY) {
            landedPlat = plat;
            landedSurfY = surfY;
          }
        }
      }
    }

    if (landedPlat) {
      const wasAirborne = !p.grounded;
      const fallPixels = p.y - p.fallPeakY;

      p.y = landedSurfY - p.h;
      p.vy = 0;
      p.grounded = true;
      p.wallJumpsUsed = 0;
      p.onPlatform = landedPlat;

      if (landedPlat.type === 'bounce') {
        p.vy = ph.bounceVelocity;
        p.springBoost = true;
        p.grounded = false;
        p.wallJumpsUsed = 0;
        p.onPlatform = null;
        p.fallPeakY = p.y;
        p.scaleX = 0.68;
        p.scaleY = 1.42;
        landedPlat.bounceAnim = 1.0;
        this.sfx.bounce();
        this.triggerShake(6);
        this.spawnParticles(p.x + p.w / 2, landedPlat.y, 16, {
          color: PALETTE.goldBright,
          speedMin: 80,
          speedMax: 260,
          angleMin: -Math.PI,
          angleMax: 0,
          lifeMin: 0.2,
          lifeMax: 0.45
        });
      } else {
        if (landedPlat.type === 'crumble' && landedPlat.crumbleState === 'solid') {
          landedPlat.crumbleState = 'shaking';
          landedPlat.crumbleTimer = 0.6;
        }

        if (wasAirborne) {
          if (fallPixels >= 240) {
            const dropM = Math.round(fallPixels / WORLD.pixelsPerMeter);
            this.falls += 1;
            p.splatTimer = Math.min(0.45, 0.16 + dropM * 0.0025);
            p.scaleX = 1.38;
            p.scaleY = 0.62;
            this.sfx.land(true);
            this.triggerShake(Math.min(14, 5 + dropM * 0.08));
            this.spawnParticles(p.x + p.w / 2, p.y + p.h, 16, {
              color: PALETTE.cream,
              speedMin: 60,
              speedMax: 220,
              angleMin: -Math.PI,
              angleMax: 0,
              lifeMin: 0.22,
              lifeMax: 0.48
            });
            const msg = landedPlat.y === 0 && dropM >= 45
              ? `¡HASTA EL NÚCLEO! -${dropM}m`
              : `¡UPS! -${dropM}m`;
            this.spawnPopup(p.x + p.w / 2, p.y - 12, msg, PALETTE.roofRed);
            // Daño leve por caída muy grande (45m+) en modos con barra de 100 HP
            if (this.hasHealsActive() && fallPixels >= 360 && p.invulnTimer <= 0) {
              this.takeDamage(15, '💥 CAÍDA');
              if (this.hp > 0) {
                this.spawnPopup(p.x + p.w / 2, p.y - 34, '-15 ❤️', '#FF4B5C');
              }
            }
          } else {
            p.scaleX = 1.18;
            p.scaleY = 0.84;
            this.sfx.land(false);
            this.spawnParticles(p.x + p.w / 2, p.y + p.h, 4, {
              color: PALETTE.cream,
              speedMin: 20,
              speedMax: 80,
              angleMin: -Math.PI,
              angleMax: 0,
              lifeMin: 0.12,
              lifeMax: 0.22,
              sizeMin: 2.5,
              sizeMax: 4
            });
          }
        }
      }
    } else {
      p.grounded = false;
      p.onPlatform = null;
    }

    // Colisiones con todas las trampas, enemigos y bumpers
    this.checkBumperCollisions();
    this.checkSpikeCollisions();
    this.checkDroneCollisions();
    this.checkHopperCollisions();
    this.checkSpikyCollisions();
    this.checkBatCollisions();
    this.checkGhostCollisions();
    this.checkJellyCollisions();
    this.checkBomberCollisions();
    this.checkProjectileCollisions();
    this.checkFallingRockCollisions();
    this.checkFireballCollisions();
    this.checkOrbiterCollisions();
    this.checkSawCollisions();
    this.checkThwompCollisions();
    this.checkPendulumCollisions();
    this.checkLaserCollisions();
    this.checkLightningCollisions();

    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);

    if (p.grounded && Math.abs(p.vx) > 20) {
      p.runCycle += dt * (Math.abs(p.vx) / 26);
      // Estela cosmética sutil al correr si equipó una estela especial!
      if (this.cosmetics && this.cosmetics.getEquippedTrail().id !== 'classic' && Math.random() < 0.28) {
        this.spawnParticles(p.x + p.w / 2 - p.facing * 8, p.y + p.h - 4, 1, {
          color: this.getTrailColor(),
          speedMin: 12,
          speedMax: 45,
          gravity: 50,
          lifeMin: 0.18,
          lifeMax: 0.32,
          sizeMin: 3,
          sizeMax: 5
        });
      }
    } else if (p.grounded) {
      p.runCycle = 0;
    } else if (!p.grounded && this.cosmetics && this.cosmetics.getEquippedTrail().id !== 'classic' && Math.random() < 0.34) {
      this.spawnParticles(p.x + p.w / 2, p.y + p.h - 6, 1, {
        color: this.getTrailColor(),
        speedMin: 10,
        speedMax: 42,
        gravity: 30,
        lifeMin: 0.2,
        lifeMax: 0.38,
        sizeMin: 3,
        sizeMax: 5.5
      });
    }

    const targetAnt = -p.vx * 0.0014;
    p.antennaVel += (targetAnt - p.antennaAngle) * 120 * dt;
    p.antennaVel *= Math.pow(0.08, dt);
    p.antennaAngle += p.antennaVel * dt;
  }

  getPlatformSurfaceY(plat, centerX) {
    if (plat.type !== 'seesaw' || !plat.tilt) return plat.y;
    const cx = plat.x + plat.w / 2;
    const cy = plat.y + plat.h / 2;
    const dx = Math.max(-plat.w / 2, Math.min(plat.w / 2, centerX - cx));
    return cy + dx * Math.tan(plat.tilt) - (plat.h / 2) / Math.cos(plat.tilt);
  }

  checkBumperCollisions() {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    for (const bp of this.level.bumpers) {
      if (bp.hitAnim > 0.6) continue;
      const dx = pcx - bp.x;
      const dy = pcy - bp.y;
      const minDist = bp.r + 18;
      const d2 = dx * dx + dy * dy;
      if (d2 <= minDist * minDist) {
        const dist = Math.max(1, Math.sqrt(d2));
        const nx = dx / dist;
        const ny = dy / dist;

        // Rebote elástico 360° (si golpeas desde arriba te da un gran impulso vertical!)
        p.vx = nx * 420;
        p.vy = ny < 0.2 ? Math.min(-560, ny * 680) : ny * 420;
        p.springBoost = true;
        p.grounded = false;
        p.wallJumpsUsed = 0;
        p.onPlatform = null;
        p.fallPeakY = p.y;
        p.scaleX = 0.72;
        p.scaleY = 1.32;
        bp.hitAnim = 1.0;

        this.sfx.bumper();
        this.triggerShake(5);
        this.spawnParticles(bp.x, bp.y, 14, {
          color: PALETTE.goldBright,
          speedMin: 90,
          speedMax: 240,
          gravity: 160
        });
        this.spawnPopup(bp.x, bp.y - 24, '¡BOING!', PALETTE.goldDeep);
        return;
      }
    }
  }

  checkOrbiterCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    for (const o of this.level.orbiters) {
      for (let i = 0; i < o.count; i++) {
        const ang = this.time * o.speed + o.phase + (i * Math.PI * 2) / o.count;
        const ox = o.cx + Math.cos(ang) * o.radius;
        const oy = o.cy + Math.sin(ang) * o.radius;

        const closestX = Math.max(p.x + 4, Math.min(ox, p.x + p.w - 4));
        const closestY = Math.max(p.y + 4, Math.min(oy, p.y + p.h - 4));
        const dx = ox - closestX;
        const dy = oy - closestY;
        if (dx * dx + dy * dy <= (o.orbR - 1) * (o.orbR - 1)) {
          const pushDir = (p.x + p.w / 2) < ox ? -1 : 1;
          this.applyKnockback(pushDir * 310, -320, '¡ORBE!');
          return;
        }
      }
    }
  }

  checkFallingRockCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    for (let i = this.fallingRocks.length - 1; i >= 0; i--) {
      const rk = this.fallingRocks[i];
      const closestX = Math.max(p.x + 4, Math.min(rk.x, p.x + p.w - 4));
      const closestY = Math.max(p.y + 4, Math.min(rk.y, p.y + p.h - 4));
      const dx = rk.x - closestX;
      const dy = rk.y - closestY;
      if (dx * dx + dy * dy <= (rk.r - 2) * (rk.r - 2)) {
        this.fallingRocks.splice(i, 1);
        const pushDir = (p.x + p.w / 2) < rk.x ? -1 : 1;
        this.applyKnockback(pushDir * 290, -240, '¡ROCA!');
        return;
      }
    }
  }

  checkFireballCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      if (fb.state !== 'fall') continue;

      const closestX = Math.max(p.x + 4, Math.min(fb.x, p.x + p.w - 4));
      const closestY = Math.max(p.y + 4, Math.min(fb.y, p.y + p.h - 4));
      const dx = fb.x - closestX;
      const dy = fb.y - closestY;
      // Radio ligeramente generoso a favor del jugador (r - 5) para que esquivar se sienta justo!
      if (dx * dx + dy * dy <= (fb.r - 5) * (fb.r - 5)) {
        const pushDir = (p.x + p.w / 2) < fb.x ? -1 : 1;
        this.applyKnockback(pushDir * 330, -290, '🔥 ¡BOLA DE FUEGO!');
        this.spawnParticles(fb.x, fb.y, 20, {
          color: PALETTE.goldBright,
          speedMin: 80,
          speedMax: 260
        });
        return;
      }
    }
  }

  checkSpikeCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;
    if (p.grounded && p.onPlatform && p.onPlatform.hasSpikes && p.onPlatform.spikeState === 'out') {
      const plat = p.onPlatform;
      const spikeL = plat.x + 18;
      const spikeR = plat.x + plat.w - 18;
      if (p.x + p.w > spikeL && p.x < spikeR) {
        const pushDir = (p.x + p.w / 2) < (plat.x + plat.w / 2) ? -1 : 1;
        this.applyKnockback(pushDir * 240, -370, '¡PÚAS!');
      }
    }
  }

  checkDroneCollisions() {
    const p = this.player;
    for (const d of this.level.drones) {
      if (!d.alive) continue;

      const hit =
        p.x < d.x + d.w - 4 &&
        p.x + p.w > d.x + 4 &&
        p.y < d.y + d.h - 2 &&
        p.y + p.h > d.y + 2;

      if (!hit) continue;

      const playerPrevBottom = p.y + p.h - p.vy * 0.02;
      if (p.vy > 0 && playerPrevBottom <= d.y + d.h * 0.68) {
        d.alive = false;
        d.respawnTimer = 5.0;
        p.vy = this.physics.stompVelocity;
        p.grounded = false;
        p.onPlatform = null;
        p.fallPeakY = p.y;
        p.scaleX = 0.72;
        p.scaleY = 1.32;
        this.sfx.stomp();
        this.triggerShake(7);
        this.spawnParticles(d.x + d.w / 2, d.y + d.h / 2, 18, {
          color: PALETTE.goldBright,
          speedMin: 70,
          speedMax: 240,
          lifeMin: 0.2,
          lifeMax: 0.45
        });
        this.spawnPopup(d.x + d.w / 2, d.y - 10, '¡REBOTE!', PALETTE.heroGreenDark);
      } else if (p.invulnTimer <= 0) {
        const pushDir = (p.x + p.w / 2) < (d.x + d.w / 2) ? -1 : 1;
        this.applyKnockback(pushDir * 310, -340, '¡AUCH!');
      }
    }
  }

  checkHopperCollisions() {
    const p = this.player;
    for (const h of this.level.hoppers) {
      if (!h.alive) continue;

      const hit =
        p.x + 3 < h.x + h.w - 3 &&
        p.x + p.w - 3 > h.x + 3 &&
        p.y + 3 < h.y + h.h &&
        p.y + p.h > h.y + 2;

      if (!hit) continue;

      const playerPrevBottom = p.y + p.h - p.vy * 0.022;
      if (p.vy > 0 && playerPrevBottom <= h.y + h.h * 0.65) {
        h.alive = false;
        h.respawnTimer = 5.5;
        p.vy = this.physics.stompVelocity - 40;
        p.grounded = false;
        p.onPlatform = null;
        p.fallPeakY = p.y;
        p.scaleX = 0.7;
        p.scaleY = 1.35;
        this.sfx.stomp();
        this.triggerShake(7);
        this.spawnParticles(h.x + h.w / 2, h.y + h.h / 2, 18, {
          color: PALETTE.sparkCyan,
          speedMin: 70,
          speedMax: 230,
          lifeMin: 0.2,
          lifeMax: 0.45
        });
        this.spawnPopup(h.x + h.w / 2, h.y - 10, '¡SUPER REBOTE!', PALETTE.heroGreenDark);
      } else if (p.invulnTimer <= 0) {
        const pushDir = (p.x + p.w / 2) < (h.x + h.w / 2) ? -1 : 1;
        this.applyKnockback(pushDir * 300, -330, '¡SLIME!');
      }
    }
  }

  checkProjectileCollisions() {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i];
      const closestX = Math.max(p.x + 3, Math.min(b.x, p.x + p.w - 3));
      const closestY = Math.max(p.y + 3, Math.min(b.y, p.y + p.h - 2));
      const dx = b.x - closestX;
      const dy = b.y - closestY;
      if (dx * dx + dy * dy > b.r * b.r) continue;

      const playerPrevBottom = p.y + p.h - p.vy * 0.02;
      if (p.vy > 0 && playerPrevBottom <= b.y + 4) {
        this.projectiles.splice(i, 1);
        p.vy = this.physics.stompVelocity;
        p.grounded = false;
        p.onPlatform = null;
        p.fallPeakY = p.y;
        p.scaleX = 0.74;
        p.scaleY = 1.3;
        this.sfx.stomp();
        this.triggerShake(6);
        this.spawnParticles(b.x, b.y, 14, {
          color: PALETTE.goldBright,
          speedMin: 60,
          speedMax: 210
        });
        this.spawnPopup(b.x, b.y - 14, '¡BALA PISADA!', PALETTE.heroGreenDark);
      } else if (p.invulnTimer <= 0) {
        this.projectiles.splice(i, 1);
        if (b.variant === 'freeze') {
          p.freezeTimer = 1.85;
          p.invulnTimer = 0.55;
          p.vx *= 0.45;
          this.sfx.freeze();
          this.triggerShake(5);
          this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 16, {
            color: '#98F5FF',
            speedMin: 50,
            speedMax: 180
          });
          this.spawnPopup(p.x + p.w / 2, p.y - 16, '❄️ ¡CONGELADO!', '#38B6FF');
        } else if (b.variant === 'sticky') {
          p.stickyTimer = 2.1;
          p.invulnTimer = 0.55;
          p.vx *= 0.25;
          this.sfx.sticky();
          this.triggerShake(4);
          this.spawnParticles(p.x + p.w / 2, p.y + p.h, 16, {
            color: '#FFD24D',
            speedMin: 40,
            speedMax: 160
          });
          this.spawnPopup(p.x + p.w / 2, p.y - 16, '🍯 ¡PEGAJOSO!', '#D98218');
        } else if (b.variant === 'bubble') {
          p.bubbleTimer = 2.4;
          p.bubbleDir = b.dir;
          p.invulnTimer = 0.55;
          p.grounded = false;
          p.onPlatform = null;
          this.sfx.bubblePop();
          this.spawnPopup(p.x + p.w / 2, p.y - 18, '🫧 ¡BURBUJA! (SALTA)', '#D94BC8');
        } else if (b.variant === 'confuse') {
          p.confuseTimer = 2.6;
          p.invulnTimer = 0.55;
          this.sfx.confuse();
          this.triggerShake(5);
          this.spawnParticles(p.x + p.w / 2, p.y, 16, {
            color: '#C48CFF',
            speedMin: 50,
            speedMax: 170
          });
          this.spawnPopup(p.x + p.w / 2, p.y - 16, '🧲 ¡CONTROLES INVERTIDOS!', '#8E48E8');
        } else if (b.variant === 'warp') {
          // 🌀 Cañón Teletransportador: CERO daño, te teletransporta a una plataforma cercana en la misma pantalla!
          const origX = p.x + p.w / 2;
          const origY = p.y + p.h / 2;
          const candidates = this.level.platforms.filter((plat) => {
            if (plat.type === 'crumble' && plat.crumbleState === 'gone') return false;
            if (plat.type === 'blink' && !plat.blinkSolid) return false;
            if (plat.hasSpikes && plat.spikeState === 'out') return false;
            const dyPlat = plat.y - (p.y + p.h);
            if (dyPlat < -195 || dyPlat > 155) return false;
            const cxPlat = plat.x + plat.w / 2;
            return Math.hypot(cxPlat - origX, plat.y - origY) >= 85;
          });
          this.spawnParticles(origX, origY, 20, {
            color: '#6CF6FF',
            speedMin: 60,
            speedMax: 210
          });
          if (candidates.length > 0) {
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            p.x = Math.max(WORLD.wallThickness + 4, Math.min(WORLD.width - WORLD.wallThickness - p.w - 4, pick.x + pick.w / 2 - p.w / 2));
            p.y = pick.y - p.h - 4;
          } else {
            const shiftX = origX < WORLD.width / 2 ? 190 : -190;
            p.x = Math.max(WORLD.wallThickness + 8, Math.min(WORLD.width - WORLD.wallThickness - p.w - 8, p.x + shiftX));
            p.y -= 36;
          }
          p.vx = 0;
          p.vy = -85;
          p.grounded = false;
          p.onPlatform = null;
          p.invulnTimer = 0.7;
          p.fallPeakY = p.y;
          p.scaleX = 0.75;
          p.scaleY = 1.28;
          this.sfx.warp();
          this.triggerShake(6);
          this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 22, {
            color: '#B66CFF',
            speedMin: 60,
            speedMax: 220
          });
          this.spawnPopup(p.x + p.w / 2, p.y - 18, '🌀 ¡TELETRANSPORTE!', '#4EE2FF');
        } else if (b.variant === 'mud') {
          // 💩 Cañón de Lodo / Viscoso: mancha la pantalla 3 segundos limitando la visibilidad sin quitar vida!
          p.invulnTimer = 0.55;
          p.vx *= 0.65;
          this.mudTimer = 3.0;
          this.mudSplats = [
            { nx: 0.23, ny: 0.26, rx: 118, ry: 88, rot: -0.3, drip: 0 },
            { nx: 0.77, ny: 0.25, rx: 124, ry: 92, rot: 0.35, drip: 0 },
            { nx: 0.20, ny: 0.72, rx: 128, ry: 94, rot: 0.2, drip: 0 },
            { nx: 0.79, ny: 0.70, rx: 122, ry: 90, rot: -0.28, drip: 0 },
            { nx: 0.50, ny: 0.20, rx: 108, ry: 74, rot: 0.12, drip: 0 }
          ];
          this.sfx.mudSplat();
          this.triggerShake(5);
          this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 18, {
            color: '#8F582A',
            speedMin: 50,
            speedMax: 175
          });
          this.spawnPopup(p.x + p.w / 2, p.y - 16, '💩 ¡LODO EN PANTALLA! (3s)', '#8F582A');
        } else if (b.variant === 'tesla') {
          // ⚡ Cañón Eléctrico Encadenado: electrifica las plataformas cercanas y da descarga!
          for (const plat of this.level.platforms) {
            const cxPlat = Math.max(plat.x, Math.min(b.x, plat.x + plat.w));
            if (Math.hypot(cxPlat - b.x, plat.y - (p.y + p.h)) <= 165) {
              plat.electrifiedTimer = 3.4;
            }
          }
          this.sfx.zap();
          this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 20, {
            color: '#5CF2FF',
            speedMin: 70,
            speedMax: 240
          });
          this.applyKnockback(b.dir * 255, -275, '⚡ ¡DESCARGA TESLA!', 15);
        } else if (b.variant === 'windblast') {
          // 💨 Cañón Retropropulsor: CERO daño de vida, pero knockback horizontal enorme que te saca de la plataforma!
          p.vx = b.dir * 650;
          p.vy = -215;
          p.grounded = false;
          p.onPlatform = null;
          p.stunTimer = 0.24;
          p.invulnTimer = 0.5;
          p.scaleX = 1.34;
          p.scaleY = 0.74;
          this.sfx.windBlast();
          this.triggerShake(7);
          this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 20, {
            color: '#E6FBFF',
            speedMin: 90,
            speedMax: 290
          });
          this.spawnPopup(p.x + p.w / 2, p.y - 16, '💨 ¡RETROPROPULSOR!', '#38C8FF');
        } else {
          this.applyKnockback(b.dir * 320, -310, '¡CAÑONAZO!');
        }
      }
    }
  }

  checkSawCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    for (const s of this.level.saws) {
      const closestX = Math.max(p.x + 4, Math.min(s.x, p.x + p.w - 4));
      const closestY = Math.max(p.y + 4, Math.min(s.y, p.y + p.h - 4));
      const dx = s.x - closestX;
      const dy = s.y - closestY;
      if (dx * dx + dy * dy <= (s.r - 3) * (s.r - 3)) {
        const pushDir = (p.x + p.w / 2) < s.x ? -1 : 1;
        this.applyKnockback(pushDir * 330, -320, '¡SIERRA!');
        return;
      }
    }
  }

  checkLaserCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    for (const l of this.level.lasers) {
      if (l.state !== 'on') continue;

      const hit =
        p.x + 4 < l.x + l.w &&
        p.x + p.w - 4 > l.x &&
        p.y + 4 < l.y + l.h &&
        p.y + p.h - 4 > l.y;

      if (hit) {
        const centerLaser = l.x + l.w / 2;
        const pushDir = (p.x + p.w / 2) < centerLaser ? -1 : 1;
        this.applyKnockback(pushDir * 290, -280, '¡RAYO PRISMA!');
        return;
      }
    }
  }

  checkLightningCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    for (const lt of this.level.lightnings) {
      if (lt.state !== 'strike') continue;

      const hit =
        p.x + 5 < lt.x + lt.w / 2 &&
        p.x + p.w - 5 > lt.x - lt.w / 2 &&
        p.y + 4 < lt.y + lt.h &&
        p.y + p.h - 2 > lt.y + 18;

      if (hit) {
        const pushDir = (p.x + p.w / 2) < lt.x ? -1 : 1;
        this.applyKnockback(pushDir * 310, -330, '⚡ ¡ELECTROCUTADO!');
        this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 16, {
          color: PALETTE.goldBright,
          speedMin: 80,
          speedMax: 240
        });
        return;
      }
    }
  }

  // =========================================================================
  // ACTUALIZACIONES Y COLISIONES DE LAS 15 NUEVAS TRAMPAS Y ENEMIGOS
  // =========================================================================

  updateThwomps(dt) {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    const camY = this.camera.y;

    for (const th of this.level.thwomps) {
      if (Math.abs(th.homeY - camY) > 760) continue;
      th.shakeX = 0;

      if (th.state === 'idle') {
        const under = Math.abs(pcx - (th.x + th.w / 2)) < 76 && pcy > th.y && pcy < th.maxY + 115;
        if (under && !this.flyMode) {
          th.state = 'warn';
          th.timer = 0.36;
        }
      } else if (th.state === 'warn') {
        th.timer -= dt;
        th.shakeX = (Math.random() - 0.5) * 6;
        if (th.timer <= 0) {
          th.state = 'slam';
          th.vy = 180;
        }
      } else if (th.state === 'slam') {
        th.vy = Math.min(720, th.vy + 1850 * dt);
        th.y += th.vy * dt;
        if (th.y >= th.maxY) {
          th.y = th.maxY;
          th.vy = 0;
          th.state = 'rest';
          th.timer = 0.68;
          this.sfx.thwomp();
          this.triggerShake(5);
          this.spawnParticles(th.x + th.w / 2, th.y + th.h, 12, {
            color: PALETTE.stoneLight,
            speedMin: 40,
            speedMax: 160,
            angleMin: -Math.PI,
            angleMax: 0
          });
        }
      } else if (th.state === 'rest') {
        th.timer -= dt;
        if (th.timer <= 0) {
          th.state = 'rise';
        }
      } else if (th.state === 'rise') {
        th.y -= 110 * dt;
        if (th.y <= th.homeY) {
          th.y = th.homeY;
          th.state = 'idle';
        }
      }
    }
  }

  checkThwompCollisions() {
    const p = this.player;
    for (const th of this.level.thwomps) {
      const hit =
        p.x + 3 < th.x + th.w - 3 &&
        p.x + p.w - 3 > th.x + 3 &&
        p.y + 3 < th.y + th.h &&
        p.y + p.h > th.y;
      if (!hit) continue;

      const prevBottom = p.y + p.h - p.vy * 0.025;
      // ¡Si caes encima del Bloque Pisón, puedes pararte sobre su cabeza plana como ascensor!
      if (p.vy >= 0 && prevBottom <= th.y + 14) {
        p.y = th.y - p.h;
        p.vy = 0;
        p.grounded = true;
        p.fallPeakY = p.y;
      } else if (p.invulnTimer <= 0) {
        const pushDir = (p.x + p.w / 2) < (th.x + th.w / 2) ? -1 : 1;
        this.applyKnockback(pushDir * 320, -280, '🗿 ¡APLASTADO!');
        return;
      }
    }
  }

  updatePendulums(dt) {
    for (const pn of this.level.pendulums) {
      pn.angle = Math.sin(this.time * pn.speed + pn.phase) * pn.maxAngle;
      pn.bobX = pn.anchorX + Math.sin(pn.angle) * pn.length;
      pn.bobY = pn.anchorY + Math.cos(pn.angle) * pn.length;
    }
  }

  checkPendulumCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    for (const pn of this.level.pendulums) {
      const closestX = Math.max(p.x + 4, Math.min(pn.bobX, p.x + p.w - 4));
      const closestY = Math.max(p.y + 4, Math.min(pn.bobY, p.y + p.h - 4));
      const dx = pn.bobX - closestX;
      const dy = pn.bobY - closestY;
      if (dx * dx + dy * dy <= (pn.bobR - 2) * (pn.bobR - 2)) {
        const pushDir = (p.x + p.w / 2) < pn.bobX ? -1 : 1;
        this.applyKnockback(pushDir * 340, -310, '⛓️ ¡PÉNDULO!');
        return;
      }
    }
  }

  applyVortexForces(dt) {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    for (const v of this.level.vortexes) {
      const dx = v.x - pcx;
      const dy = v.y - pcy;
      const d2 = dx * dx + dy * dy;
      if (d2 > v.radius * v.radius || d2 < 36) continue;
      const d = Math.sqrt(d2);
      const strength = (1 - d / v.radius) * v.force * (p.grounded ? 0.35 : 1.0);
      p.vx += (dx / d) * strength * dt;
      p.vy += (dy / d) * strength * 0.72 * dt;
    }
  }

  updateSpikies(dt) {
    for (const sp of this.level.spikies) {
      sp.x += sp.vx * dt;
      if (sp.x <= sp.minX) {
        sp.x = sp.minX;
        sp.vx = Math.abs(sp.vx);
      } else if (sp.x >= sp.maxX) {
        sp.x = sp.maxX;
        sp.vx = -Math.abs(sp.vx);
      }
    }
  }

  checkSpikyCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    for (const sp of this.level.spikies) {
      const hit =
        p.x + 4 < sp.x + sp.w - 4 &&
        p.x + p.w - 4 > sp.x + 4 &&
        p.y + 4 < sp.y + sp.h &&
        p.y + p.h > sp.y + 3;
      if (hit) {
        // El Erizo tiene púas arriba: ¡NO se puede pisar!
        const pushDir = (p.x + p.w / 2) < (sp.x + sp.w / 2) ? -1 : 1;
        this.applyKnockback(pushDir * 295, -360, '🦔 ¡PÚAS DE ERIZO!');
        return;
      }
    }
  }

  updateBats(dt) {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    for (const b of this.level.bats) {
      if (!b.alive) {
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.alive = true;
          b.x = b.homeX;
          b.y = b.homeY;
          b.state = 'hang';
        }
        continue;
      }

      if (b.state === 'hang') {
        const dx = pcx - (b.x + b.w / 2);
        const dy = pcy - b.y;
        if (!this.flyMode && Math.abs(dx) < 220 && dy > 15 && dy < 180) {
          b.state = 'alert';
          b.timer = 0.32;
          b.swoopDir = dx >= 0 ? 1 : -1;
        }
      } else if (b.state === 'alert') {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.state = 'swoop';
          b.swoopT = 0;
        }
      } else if (b.state === 'swoop') {
        b.swoopT += dt * 1.45;
        b.x = b.homeX + b.swoopDir * b.swoopT * 165;
        b.y = b.homeY + Math.sin(Math.min(Math.PI, b.swoopT * Math.PI)) * 105;
        if (b.swoopT >= 1.0) {
          b.state = 'return';
        }
      } else if (b.state === 'return') {
        const dx = b.homeX - b.x;
        const dy = b.homeY - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 6) {
          b.x = b.homeX;
          b.y = b.homeY;
          b.state = 'hang';
        } else {
          b.x += (dx / dist) * 140 * dt;
          b.y += (dy / dist) * 140 * dt;
        }
      }
    }
  }

  checkBatCollisions() {
    const p = this.player;
    for (const b of this.level.bats) {
      if (!b.alive) continue;
      const hit =
        p.x + 4 < b.x + b.w - 4 &&
        p.x + p.w - 4 > b.x + 4 &&
        p.y + 4 < b.y + b.h - 2 &&
        p.y + p.h > b.y + 2;
      if (!hit) continue;

      const prevBottom = p.y + p.h - p.vy * 0.022;
      if (p.vy > 0 && prevBottom <= b.y + b.h * 0.65) {
        b.alive = false;
        b.respawnTimer = 5.5;
        p.vy = this.physics.stompVelocity;
        p.grounded = false;
        p.onPlatform = null;
        p.fallPeakY = p.y;
        this.sfx.stomp();
        this.triggerShake(6);
        this.spawnPopup(b.x + b.w / 2, b.y - 10, '🦇 ¡REBOTE!', PALETTE.heroGreenDark);
      } else if (p.invulnTimer <= 0) {
        const pushDir = (p.x + p.w / 2) < (b.x + b.w / 2) ? -1 : 1;
        this.applyKnockback(pushDir * 300, -320, '🦇 ¡PICADA!');
      }
    }
  }

  updateGhosts(dt) {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    for (const g of this.level.ghosts) {
      const dx = pcx - (g.x + g.w / 2);
      const dy = pcy - (g.y + g.h / 2);
      const dist = Math.hypot(dx, dy);

      if (dist > 390 || this.flyMode) {
        // Volver despacio a su casa cuando el jugador se aleja
        g.shy = false;
        g.x += (g.homeX - g.x) * Math.min(1, dt * 1.5);
        g.y += (g.homeY - g.y) * Math.min(1, dt * 1.5);
        continue;
      }

      // ¿El jugador lo está mirando de frente?
      const playerLookingAtGhost = (dx < 0 && p.facing > 0) || (dx > 0 && p.facing < 0);
      g.facing = dx >= 0 ? 1 : -1;
      g.shy = playerLookingAtGhost;

      if (!g.shy && dist > 8) {
        const spd = 92;
        g.x += (dx / dist) * spd * dt;
        g.y += (dy / dist) * spd * dt;
      }
    }
  }

  checkGhostCollisions() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    for (const g of this.level.ghosts) {
      if (g.shy) continue; // Tímido quieto: no te golpea mientras lo miras!
      const hit =
        p.x + 5 < g.x + g.w - 5 &&
        p.x + p.w - 5 > g.x + 5 &&
        p.y + 5 < g.y + g.h - 5 &&
        p.y + p.h - 5 > g.y + 5;
      if (hit) {
        const pushDir = (p.x + p.w / 2) < (g.x + g.w / 2) ? -1 : 1;
        this.applyKnockback(pushDir * 290, -310, '👻 ¡BUUU!');
        return;
      }
    }
  }

  updateJellies(dt) {
    for (const j of this.level.jellies) {
      if (!j.alive) {
        j.respawnTimer -= dt;
        if (j.respawnTimer <= 0) j.alive = true;
        continue;
      }
      j.y = j.baseY + Math.sin(this.time * j.speed + j.phase) * j.amp;
      const cyc = (this.time + j.phase) % 4.3;
      j.charged = cyc >= 2.85;
      j.warn = cyc >= 2.2 && cyc < 2.85;
    }
  }

  checkJellyCollisions() {
    const p = this.player;
    for (const j of this.level.jellies) {
      if (!j.alive) continue;
      const hit =
        p.x + 4 < j.x + j.w - 4 &&
        p.x + p.w - 4 > j.x + 4 &&
        p.y + 4 < j.y + j.h - 4 &&
        p.y + p.h > j.y + 4;
      if (!hit) continue;

      if (j.charged) {
        if (p.invulnTimer <= 0) {
          this.sfx.zap();
          const pushDir = (p.x + p.w / 2) < (j.x + j.w / 2) ? -1 : 1;
          this.applyKnockback(pushDir * 310, -330, '⚡ ¡MEDUSA ELÉCTRICA!');
          return;
        }
      } else {
        const prevBottom = p.y + p.h - p.vy * 0.022;
        if (p.vy > 0 && prevBottom <= j.y + j.h * 0.68) {
          j.alive = false;
          j.respawnTimer = 5.0;
          p.vy = this.physics.stompVelocity - 70;
          p.springBoost = true;
          p.grounded = false;
          p.onPlatform = null;
          p.fallPeakY = p.y;
          this.sfx.bounce();
          this.triggerShake(6);
          this.spawnPopup(j.x + j.w / 2, j.y - 12, '⚡ ¡IMPULSO!', '#38B6FF');
        } else if (p.invulnTimer <= 0) {
          const pushDir = (p.x + p.w / 2) < (j.x + j.w / 2) ? -1 : 1;
          this.applyKnockback(pushDir * 270, -290, '¡MEDUSA!');
        }
      }
    }
  }

  updateBombers(dt) {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    for (const bm of this.level.bombers) {
      if (bm.state === 'dead') {
        bm.respawnTimer -= dt;
        if (bm.respawnTimer <= 0) {
          bm.state = 'patrol';
          bm.x = bm.homeX;
          bm.y = bm.homeY;
          bm.fuseTimer = 0;
        }
        continue;
      }

      const dx = pcx - (bm.x + bm.w / 2);
      const dy = pcy - (bm.y + bm.h / 2);
      const dist = Math.hypot(dx, dy);

      if (bm.state === 'patrol') {
        bm.x += bm.vx * dt;
        if (bm.x <= bm.minX) { bm.x = bm.minX; bm.vx = Math.abs(bm.vx); }
        if (bm.x >= bm.maxX) { bm.x = bm.maxX; bm.vx = -Math.abs(bm.vx); }
        if (!this.flyMode && dist < 145 && Math.abs(dy) < 75) {
          bm.state = 'armed';
          bm.fuseTimer = 1.65;
        }
      } else if (bm.state === 'armed') {
        bm.fuseTimer -= dt;
        const chaseDir = dx >= 0 ? 1 : -1;
        bm.vx = chaseDir * 115;
        bm.x = Math.max(bm.minX, Math.min(bm.maxX, bm.x + bm.vx * dt));

        if (bm.fuseTimer <= 0) {
          // ¡EXPLOSIÓN CÓMICA!
          bm.state = 'dead';
          bm.respawnTimer = 5.5;
          this.sfx.explode();
          this.triggerShake(11);
          this.spawnParticles(bm.x + bm.w / 2, bm.y + bm.h / 2, 26, {
            color: PALETTE.goldBright,
            speedMin: 90,
            speedMax: 300,
            gravity: 220
          });
          this.spawnParticles(bm.x + bm.w / 2, bm.y + bm.h / 2, 14, {
            color: PALETTE.roofRed,
            speedMin: 60,
            speedMax: 210,
            gravity: 160
          });
          if (!this.flyMode && p.invulnTimer <= 0 && dist < 96) {
            const pushDir = dx >= 0 ? 1 : -1;
            this.applyKnockback(pushDir * 390, -440, '💣 ¡KABOOM!', 30);
          }
        }
      }
    }
  }

  checkBomberCollisions() {
    const p = this.player;
    for (const bm of this.level.bombers) {
      if (bm.state === 'dead') continue;
      const hit =
        p.x + 3 < bm.x + bm.w - 3 &&
        p.x + p.w - 3 > bm.x + 3 &&
        p.y + 3 < bm.y + bm.h &&
        p.y + p.h > bm.y + 2;
      if (!hit) continue;

      const prevBottom = p.y + p.h - p.vy * 0.022;
      if (p.vy > 0 && prevBottom <= bm.y + bm.h * 0.65) {
        // Pisar la bombita antes de explotar la desarma y te da rebote!
        bm.state = 'dead';
        bm.respawnTimer = 5.5;
        p.vy = this.physics.stompVelocity - 30;
        p.grounded = false;
        p.onPlatform = null;
        p.fallPeakY = p.y;
        this.sfx.stomp();
        this.triggerShake(6);
        this.spawnPopup(bm.x + bm.w / 2, bm.y - 12, '💣 ¡DESARMADA!', PALETTE.heroGreenDark);
      } else if (p.invulnTimer <= 0) {
        bm.fuseTimer = Math.min(bm.fuseTimer || 0.25, 0.15);
        bm.state = 'armed';
      }
    }
  }

  applyKnockback(vx, vy, label, damage = 20) {
    const p = this.player;
    p.vx = vx;
    p.vy = vy;
    p.grounded = false;
    p.onPlatform = null;
    p.stunTimer = 0.34;
    p.invulnTimer = 0.95;
    p.scaleX = 1.3;
    p.scaleY = 0.75;
    this.sfx.hit();
    this.triggerShake(10);
    this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 18, {
      color: PALETTE.roofRed,
      speedMin: 80,
      speedMax: 260,
      lifeMin: 0.2,
      lifeMax: 0.45
    });

    if (this.hasHealthBar()) {
      const died = this.takeDamage(damage, label);
      if (!died) {
        const dmgTag = this.gameMode === 'hardcore' ? '-1 ❤️' : `-${damage} ❤️`;
        this.spawnPopup(p.x + p.w / 2, p.y - 14, `${label} ${dmgTag}`, PALETTE.roofRed);
      }
    } else {
      this.spawnPopup(p.x + p.w / 2, p.y - 14, label, PALETTE.roofRed);
    }
  }

  checkHeals(dt) {
    if (!this.hasHealsActive()) return;
    const p = this.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;

    for (const h of this.level.heals) {
      h.bobPhase += dt * 3.8;
      if (h.collected) continue;
      if (this.hp >= this.maxHp) continue; // No desperdiciar curas si ya tienes vida llena!

      const dx = px - h.x;
      const dy = py - (h.y + Math.sin(h.bobPhase) * 5);
      if (dx * dx + dy * dy <= (h.r + 22) * (h.r + 22)) {
        h.collected = true;
        const gained = Math.min(this.maxHp - this.hp, h.amount);
        this.hp = Math.min(this.maxHp, this.hp + h.amount);
        this.hpBarTimer = 2.4;
        this.sfx.heal();
        this.spawnParticles(h.x, h.y, 18, {
          color: h.kind === 'elixir' ? '#4EE878' : '#FF6B9D',
          speedMin: 50,
          speedMax: 190,
          gravity: 90
        });
        this.spawnPopup(h.x, h.y - 14, `+${gained} ❤️`, '#22A846');
        this.emitHud();
      }
    }
  }

  checkFlagCheckpoints() {
    const p = this.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h;

    for (const plat of this.level.platforms) {
      if (!plat.milestoneM || plat.milestoneM <= 0) continue;
      if (plat.checkpointReached) continue;

      const flagX = plat.x + plat.w / 2;
      const nearFlag = Math.abs(px - flagX) < 74 && Math.abs(py - plat.y) < 92;
      const onBalcony = p.onPlatform === plat;

      if (nearFlag || onBalcony) {
        plat.checkpointReached = true;
        if (plat.milestoneM > this.checkpoint.meters) {
          this.checkpoint = {
            x: flagX - p.w / 2,
            y: plat.y - p.h,
            meters: plat.milestoneM
          };
          // En Solo guardamos la bandera checkpoint; en Salas Online solo dura durante esa sala!
          if (!this.isInMultiplayerRoom()) {
            this.saveSoloCheckpoint(plat.milestoneM);
          }

          let healedText = '';
          if (this.gameMode === 'survival' && this.hp < this.maxHp) {
            this.hp = this.maxHp;
            this.hpBarTimer = 2.4;
            healedText = ' · ❤️ VIDA LLENA';
          }

          this.sfx.checkpoint();
          this.spawnParticles(flagX, plat.y - 46, 26, {
            color: '#4EE878',
            speedMin: 70,
            speedMax: 240,
            gravity: 130
          });
          this.spawnParticles(flagX, plat.y - 46, 16, {
            color: PALETTE.goldBright,
            speedMin: 50,
            speedMax: 200,
            gravity: 120
          });
          this.spawnPopup(flagX, plat.y - 78, `🚩 CHECKPOINT ${plat.milestoneM}m${healedText}`, '#22A846');
          this.emitHud();
        }
      }
    }
  }

  /**
   * Contacto elástico entre jugadores (cuando el 👑 Líder activa 🤝 CONTACTO: ON en la Lobby):
   * - Rebote en la cabeza (Head-Bounce): caer sobre un amigo te impulsa hacia arriba y lo aplasta cómicamente sin daño.
   * - Empujón lateral suave ("Boing"): chocar de lado da un rebote divertido con 0.55s de cooldown anti-lag.
   * - Gracia inicial de 1.5s en la salida (0m) para que hasta 8 jugadores despeguen limpio.
   */
  checkRemotePlayerContact(dt) {
    if (this.playerBumpCooldowns.size > 0) {
      for (const [id, rem] of Array.from(this.playerBumpCooldowns.entries())) {
        if (rem - dt <= 0) this.playerBumpCooldowns.delete(id);
        else this.playerBumpCooldowns.set(id, rem - dt);
      }
    }

    if (!this.isInMultiplayerRoom() || !this.multiplayer.roomContact) return;
    if (this.eliminated || this.flyMode || this.startCountdown > 0 || this.runTime < 1.5) return;

    const p = this.player;
    const pCx = p.x + p.w / 2;

    for (const rp of this.multiplayer.remotePlayers.values()) {
      if (rp.alive !== true) continue;
      if (this.playerBumpCooldowns.has(rp.id)) continue;

      const hit =
        p.x + 3 < rp.x + rp.w - 3 &&
        p.x + p.w - 3 > rp.x + 3 &&
        p.y + 3 < rp.y + rp.h - 2 &&
        p.y + p.h > rp.y + 2;
      if (!hit) continue;

      this.playerBumpCooldowns.set(rp.id, 0.55);
      const prevBottom = p.y + p.h - p.vy * 0.025;

      // 1. Rebote en la cabeza (Head-Bounce estilo Mario!)
      if (p.vy > 40 && prevBottom <= rp.y + rp.h * 0.48) {
        p.y = rp.y - p.h;
        p.vy = -650;
        p.grounded = false;
        p.onPlatform = null;
        p.springBoost = true;
        p.fallPeakY = p.y;
        p.scaleX = 0.82;
        p.scaleY = 1.24;
        this.sfx.bumper();
        this.spawnParticles(pCx, rp.y, 12, {
          color: PALETTE.goldBright,
          speedMin: 60,
          speedMax: 180,
          gravity: 160
        });
        this.spawnPopup(pCx, p.y - 12, '👟 ¡BOING!', '#F5B82E');
        this.multiplayer.sendPlayerBump(rp.id, 'stomp', 0);
        return;
      }

      // 2. Empujón elástico lateral suave ("Boing!")
      const rpCx = rp.x + rp.w / 2;
      const pushDir = pCx < rpCx ? -1 : 1;
      p.vx = pushDir * 285;
      p.vy = Math.min(p.vy, -195);
      p.grounded = false;
      p.onPlatform = null;
      p.scaleX = 1.24;
      p.scaleY = 0.80;
      this.sfx.bumper();
      this.spawnParticles((pCx + rpCx) / 2, p.y + p.h * 0.5, 10, {
        color: '#6EEBFF',
        speedMin: 50,
        speedMax: 170,
        gravity: 150
      });
      this.spawnPopup(pCx, p.y - 12, '🤝 ¡BOING!', '#38B6FF');
      this.multiplayer.sendPlayerBump(rp.id, 'side', -pushDir);
      return;
    }
  }

  applyIncomingPlayerBump({ fromId, fromName, kind, dir }) {
    if (this.eliminated || this.state !== 'playing' || this.flyMode) return;
    if (this.playerBumpCooldowns.has(fromId)) return;
    this.playerBumpCooldowns.set(fromId, 0.55);

    const p = this.player;
    const pCx = p.x + p.w / 2;
    if (kind === 'stomp') {
      // Aplastoncito cómico sin quitar vida cuando un amigo rebota en tu cabeza!
      p.scaleX = 1.36;
      p.scaleY = 0.68;
      this.sfx.crouch();
      this.spawnParticles(pCx, p.y, 8, {
        color: PALETTE.cream,
        speedMin: 40,
        speedMax: 130,
        gravity: 140
      });
      this.spawnPopup(pCx, p.y - 14, `👟 ${fromName}!`, '#F5B82E');
    } else {
      const pushDir = dir >= 0 ? 1 : -1;
      p.vx = pushDir * 275;
      p.vy = Math.min(p.vy, -185);
      p.grounded = false;
      p.onPlatform = null;
      p.scaleX = 1.24;
      p.scaleY = 0.80;
      this.sfx.bumper();
      this.spawnParticles(pCx, p.y + p.h * 0.5, 10, {
        color: '#6EEBFF',
        speedMin: 50,
        speedMax: 170,
        gravity: 150
      });
      this.spawnPopup(pCx, p.y - 14, `🤝 ${fromName}!`, '#38B6FF');
    }
  }

  checkCores(dt) {
    const p = this.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;

    for (const c of this.level.cores) {
      c.bobPhase += dt * 3.4;
      if (c.collected) continue;

      const dx = px - c.x;
      const dy = py - (c.y + Math.sin(c.bobPhase) * 5);
      if (dx * dx + dy * dy <= (c.r + 22) * (c.r + 22)) {
        c.collected = true;
        this.coresCollected += 1;
        if (this.cosmetics && !this.usedFlyThisRun) {
          this.cosmetics.addStars(1);
        }
        this.sfx.pickup();
        this.spawnParticles(c.x, c.y, 14, {
          color: PALETTE.goldBright,
          speedMin: 50,
          speedMax: 190,
          gravity: 120
        });
        this.spawnPopup(c.x, c.y - 12, '+1 ESTRELLA', PALETTE.goldDeep);
      }
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  updateConfetti(dt) {
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.confetti.splice(i, 1);
        continue;
      }
      c.vy += 380 * dt;
      c.vx *= Math.pow(0.75, dt);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vRot * dt;
    }
  }

  updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y -= 36 * dt;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
      }
    }
  }

  updateCamera(dt) {
    const p = this.player;
    const lookAhead = p.vy > 220 ? 110 : -95;
    const targetY = Math.min(-215, p.y + lookAhead);
    this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * 7.5);

    if (this.camera.shake > 0) {
      this.camera.shakeX = (Math.random() - 0.5) * this.camera.shake * 2;
      this.camera.shakeY = (Math.random() - 0.5) * this.camera.shake * 2;
      this.camera.shake = Math.max(0, this.camera.shake - dt * 28);
    } else {
      this.camera.shakeX = 0;
      this.camera.shakeY = 0;
    }
  }

  emitHud() {
    const viewM = this.getViewMeters();
    const sector = getSectorForMeters(viewM);
    this.onHudUpdate({
      playerName: this.ranking.getPlayerName(),
      meters: viewM,
      maxMeters: this.maxMeters,
      bestMeters: Math.max(this.maxMeters, this.ranking.getPlayerBest()),
      globalBest: Math.max(this.maxMeters, this.ranking.getGlobalBest()),
      nextMilestoneM: this.nextMilestoneM,
      falls: this.falls,
      cores: this.coresCollected,
      starsBank: this.cosmetics ? this.cosmetics.getStars() : this.coresCollected,
      time: this.runTime,
      sectorName: sector.name,
      sectorAccent: sector.accent,
      sectorBg: sector.badgeBg,
      flyMode: this.flyMode,
      usedFlyThisRun: this.usedFlyThisRun,
      gameMode: this.gameMode,
      hp: this.hp,
      maxHp: this.maxHp,
      eliminated: this.eliminated,
      spectateTarget: this.eliminated ? this.getSpectateTarget() : null,
      lavaActive: this.lava.active,
      lavaMeters: Math.max(0, Math.round(-this.lava.y / WORLD.pixelsPerMeter)),
      lavaGrace: this.lava.graceTimer,
      waterActive: this.water.active,
      waterMeters: Math.max(0, Math.round(-this.water.y / WORLD.pixelsPerMeter)),
      waterGrace: this.water.graceTimer,
      waterSubmerged: this.water.submerged,
      oxygen: this.water.oxygen,
      maxOxygen: this.water.maxOxygen,
      bossActive: this.boss.active,
      bossMeters: Math.max(0, Math.round(-this.boss.y / WORLD.pixelsPerMeter)),
      bossGrace: this.boss.graceTimer,
      stormActive: this.storm.active,
      stormMeters: Math.max(0, Math.round(-this.storm.y / WORLD.pixelsPerMeter)),
      stormGrace: this.storm.graceTimer,
      elimActive: this.elim.active,
      elimInDanger: this.elim.inDanger,
      elimCountdown: this.elim.countdown,
      elimTargetMeters: this.elim.targetMeters,
      elimTargetName: this.elim.targetName,
      elimGrace: this.elim.graceTimer,
      aliveCount: this.isInMultiplayerRoom() ? (this.getAliveRemotePlayers().length + (this.eliminated ? 0 : 1)) : (this.eliminated ? 0 : 1),
      matchResult: this.matchResult,
      checkpointMeters: this.checkpoint ? this.checkpoint.meters : 0,
      savedSoloCheckpoint: this.getSavedSoloCheckpoint(),
      state: this.state
    });
  }
}
