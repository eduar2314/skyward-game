/**
 * Gestor Dual de Monetización y Portales HTML5 (CrazyGames SDK v3 + Web Propia) para SKYWARD:
 * - Compatible 100% con los requisitos de revisión de CrazyGames (SDK v3):
 *     * sdkGameLoadingStart / sdkGameLoadingStop
 *     * gameplayStart / gameplayStop balanceados sin duplicados
 *     * happytime en victorias y récords de mundo
 *     * requestAd('rewarded') y requestAd('midgame') con silencio automático de audio y pausa de juego
 *     * inviteLink({ sala }) y getInviteParam('sala') para Salas Multijugador desde el portal
 * - Modo Simulación limpio cuando pruebas en localhost o Render fuera de CrazyGames,
 *   con soporte opcional de links directos (Stripe) si vendes packs en tu propio dominio!
 */

const MONETIZATION_STORAGE_KEY = 'skyward_monetization_v1';

const SYNCED_SAVE_KEYS = [
  'brisa_alta_cosmetics_v1',
  'brisa_alta_ranking_v1',
  'brisa_alta_player_v1',
  'skyward_friends_v1',
  'skyward_monetization_v1',
  'skyward_game_mode_v1',
  'skyward_lang_v1',
  'skyward_checkpoint_free_v1',
  'skyward_checkpoint_survival_v1',
  'skyward_checkpoint_hardcore_v1',
  'skyward_checkpoint_darkness_v1'
];

// Si más adelante creas Payment Links en Stripe para tu propia web (skyward-game.onrender.com),
// solo pega aquí los enlaces; dentro de CrazyGames/Poki se ignoran automáticamente para cumplir sus reglas!
export const OPTIONAL_WEB_CHECKOUT_LINKS = {
  chest_350: '',
  vault_1000: '',
  vip_founder: ''
};

export const REWARD_PACKS = [
  {
    id: 'vip_founder',
    icon: '👑',
    rarity: 'mythic',
    stars: 1500,
    adsRequired: 5,
    cooldownSec: 0,
    repeatable: false,
    isVip: true,
    webPriceUsd: '$4.99',
    bonusItems: [
      { category: 'skins', id: 'emperor', autoEquip: true, labelEs: '💠 Skin Mítica: Emperador Estelar', labelEn: '💠 Mythic Skin: Star Emperor' },
      { category: 'hats', id: 'divine_halo', autoEquip: true, labelEs: '😇 Casco Mítico: Aureola Divina', labelEn: '😇 Mythic Hat: Divine Halo' },
      { category: 'victories', id: 'supernova_bang', autoEquip: true, labelEs: '🌌 Victoria Mítica: Big Bang Galáctico', labelEn: '🌌 Mythic Victory: Galactic Big Bang' }
    ],
    titleEs: 'Pack VIP Fundador',
    titleEn: 'Founder VIP Pack',
    descEs: '+1,500 ⭐ + Skin Mítica Emperador + Aureola Divina + Victoria Big Bang + CERO anuncios entre partidas.',
    descEn: '+1,500 ⭐ + Mythic Emperor Skin + Divine Halo + Big Bang Victory + ZERO midgame ads.',
    badgeEs: '👑 PACK MÍTICO VIP',
    badgeEn: '👑 MYTHIC VIP PACK'
  },
  {
    id: 'quick_75',
    icon: '🎬',
    rarity: 'rare',
    stars: 75,
    adsRequired: 1,
    cooldownSec: 45,
    repeatable: true,
    webPriceUsd: null,
    titleEs: 'Bono Rápido Estelar',
    titleEn: 'Quick Star Bonus',
    descEs: 'Mira 1 anuncio corto y recibe +75 ⭐ al instante.',
    descEn: 'Watch 1 short ad and receive +75 ⭐ instantly.',
    badgeEs: 'GRATIS · +75 ⭐',
    badgeEn: 'FREE · +75 ⭐'
  },
  {
    id: 'chest_350',
    icon: '🧰',
    rarity: 'epic',
    stars: 350,
    adsRequired: 2,
    cooldownSec: 0,
    repeatable: true,
    webPriceUsd: '$0.99',
    titleEs: 'Cofre del Explorador',
    titleEn: 'Explorer Star Chest',
    descEs: 'Cofre reforzado con +350 ⭐ Estrellas para tus próximas skins.',
    descEn: 'Reinforced chest packed with +350 ⭐ Stars for new cosmetics.',
    badgeEs: '+350 ⭐ ESTRELLAS',
    badgeEn: '+350 ⭐ STARS'
  },
  {
    id: 'chest_600',
    icon: '🌟',
    rarity: 'epic',
    stars: 600,
    adsRequired: 3,
    cooldownSec: 0,
    repeatable: true,
    webPriceUsd: '$1.49',
    titleEs: 'Cofre Supernova',
    titleEn: 'Supernova Star Chest',
    descEs: 'Reserva luminosa con +600 ⭐ Estrellas para cascos, botas y trajes.',
    descEn: 'Glowing reserve of +600 ⭐ Stars for hats, boots, and suits.',
    badgeEs: '+600 ⭐ ESTRELLAS',
    badgeEn: '+600 ⭐ STARS'
  },
  {
    id: 'vault_1000',
    icon: '💎',
    rarity: 'legendary',
    stars: 1000,
    adsRequired: 4,
    cooldownSec: 0,
    repeatable: true,
    webPriceUsd: '$2.49',
    bonusItems: [
      { category: 'victories', id: 'starfall', labelEs: '🌠 Victoria: Lluvia de Estrellas', labelEn: '🌠 Victory: Starfall' }
    ],
    titleEs: 'Bóveda Galáctica',
    titleEn: 'Galactic Star Vault',
    descEs: '+1,000 ⭐ Estrellas + Victoria Legendaria "🌠 Lluvia de Estrellas".',
    descEn: '+1,000 ⭐ Stars + Legendary Victory "🌠 Starfall".',
    badgeEs: '+1,000 ⭐ + VICTORIA',
    badgeEn: '+1,000 ⭐ + VICTORY'
  }
];

export class MonetizationManager {
  constructor({ getGame, cosmetics, onStateUpdate, onCloudDataHydrated, onPortalReady, onPortalMuteChange } = {}) {
    this.getGame = getGame || (() => null);
    this.cosmetics = cosmetics;
    this.onStateUpdate = onStateUpdate || (() => {});
    this.onCloudDataHydrated = onCloudDataHydrated || (() => {});
    this.onPortalReady = onPortalReady || (() => {});
    this.onPortalMuteChange = onPortalMuteChange || (() => {});
    this.dataHookInstalled = false;
    this.settingsHookInstalled = false;
    this.wantLoadStarted = false;
    this.wantLoadStopped = false;
    this.sentLoadStart = false;
    this.sentLoadStop = false;

    this.sdk = null;
    this.sdkReady = false;
    this.sdkEnvironment = 'disabled'; // 'crazygames' | 'local' | 'disabled'
    this.gameplayActive = false;
    this.adInProgress = false;
    this.savedMuteBeforeAd = false;
    this.lastMidgameAdAt = Date.now();
    this.quickCooldownUntil = 0;

    this.progress = this.loadProgress();
    this.initSdk();
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(MONETIZATION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return { adCounts: {} };
  }

  saveProgress() {
    try {
      localStorage.setItem(MONETIZATION_STORAGE_KEY, JSON.stringify(this.progress));
    } catch {}
  }

  getPackAdProgress(packId) {
    return Math.max(0, Number((this.progress.adCounts && this.progress.adCounts[packId]) || 0));
  }

  setPackAdProgress(packId, val) {
    if (!this.progress.adCounts) this.progress.adCounts = {};
    this.progress.adCounts[packId] = Math.max(0, val);
    this.saveProgress();
  }

  getQuickCooldownLeftSec() {
    return Math.max(0, Math.ceil((this.quickCooldownUntil - Date.now()) / 1000));
  }

  isPortalHost() {
    const host = (window.location.hostname || '').toLowerCase();
    return (
      host.includes('crazygames') ||
      host.includes('1001juegos') ||
      host.includes('poki') ||
      this.sdkEnvironment === 'crazygames' ||
      this.sdkEnvironment === 'local'
    );
  }

  async initSdk() {
    const tryInit = async () => {
      if (this.sdkReady) return true;
      if (!window.CrazyGames || !window.CrazyGames.SDK) return false;
      try {
        await window.CrazyGames.SDK.init();
        this.sdk = window.CrazyGames.SDK;
        this.sdkEnvironment = this.sdk.environment || 'crazygames';
        this.sdkReady = this.sdkEnvironment !== 'disabled';
        if (this.sdkReady) {
          this.flushPendingLoadEvents();
          this.setupSdkDataSync();
          this.setupPortalSettingsAndMultiplayer();
        }
        this.onStateUpdate();
        return true;
      } catch {
        this.sdkReady = false;
        this.sdkEnvironment = 'disabled';
        return true;
      }
    };

    const done = await tryInit();
    if (!done) {
      // Si el script async de CrazyGames tarda unos ms en cargar, reintentar suavemente
      let attempts = 0;
      const timer = setInterval(async () => {
        attempts += 1;
        if ((await tryInit()) || attempts >= 12) {
          clearInterval(timer);
        }
      }, 350);
    }
  }

  setupSdkDataSync() {
    if (!this.sdk || !this.sdk.data) return;
    const sdkData = this.sdk.data;
    let hydratedAny = false;

    for (const key of SYNCED_SAVE_KEYS) {
      try {
        const portalVal = sdkData.getItem(key);
        const localVal = localStorage.getItem(key);
        if (portalVal !== null && portalVal !== undefined && portalVal !== localVal) {
          localStorage.setItem(key, portalVal);
          hydratedAny = true;
        } else if (localVal !== null && (portalVal === null || portalVal === undefined)) {
          sdkData.setItem(key, localVal);
        }
      } catch {}
    }

    if (!this.dataHookInstalled) {
      this.dataHookInstalled = true;
      const origSet = localStorage.setItem.bind(localStorage);
      const origRemove = localStorage.removeItem.bind(localStorage);
      localStorage.setItem = (k, v) => {
        origSet(k, v);
        if (this.sdkReady && this.sdk && this.sdk.data && (SYNCED_SAVE_KEYS.includes(k) || String(k).startsWith('skyward_') || String(k).startsWith('brisa_'))) {
          try { this.sdk.data.setItem(k, String(v)); } catch {}
        }
      };
      localStorage.removeItem = (k) => {
        origRemove(k);
        if (this.sdkReady && this.sdk && this.sdk.data && (SYNCED_SAVE_KEYS.includes(k) || String(k).startsWith('skyward_') || String(k).startsWith('brisa_'))) {
          try { this.sdk.data.removeItem(k); } catch {}
        }
      };
    }

    if (hydratedAny) {
      this.progress = this.loadProgress();
      this.onCloudDataHydrated();
    }
  }

  setupPortalSettingsAndMultiplayer() {
    if (!this.sdk || !this.sdk.game) return;

    // 1. Soporte oficial de Silenciamiento de Audio de CrazyGames (settings.muteAudio + addSettingsChangeListener)
    try {
      const applyPortalMute = (settings) => {
        if (!settings || typeof settings.muteAudio !== 'boolean') return;
        const g = this.getGame();
        if (g && g.sfx) {
          if (this.adInProgress) {
            this.savedMuteBeforeAd = Boolean(settings.muteAudio);
          } else {
            g.sfx.muted = Boolean(settings.muteAudio);
          }
        }
        this.onPortalMuteChange(Boolean(settings.muteAudio));
      };

      if (this.sdk.game.settings) {
        applyPortalMute(this.sdk.game.settings);
      }
      if (!this.settingsHookInstalled && typeof this.sdk.game.addSettingsChangeListener === 'function') {
        this.settingsHookInstalled = true;
        this.sdk.game.addSettingsChangeListener((newSettings) => {
          applyPortalMute(newSettings);
        });
      }
    } catch {}

    // 2. Notificar invite param ('sala') e Instant Multiplayer (isInstantMultiplayer) una vez que SDK.init() está listo!
    const inviteRoom = this.getPortalInviteRoom();
    const isInstantMp = Boolean(this.sdk.game.isInstantMultiplayer);
    this.onPortalReady({ inviteRoom, isInstantMultiplayer: isInstantMp });
  }

  flushPendingLoadEvents() {
    if (!this.sdkReady || !this.sdk || !this.sdk.game) return;
    if (this.wantLoadStarted && !this.sentLoadStart && typeof this.sdk.game.sdkGameLoadingStart === 'function') {
      this.sentLoadStart = true;
      try { this.sdk.game.sdkGameLoadingStart(); } catch {}
    }
    if (this.wantLoadStopped && !this.sentLoadStop && typeof this.sdk.game.sdkGameLoadingStop === 'function') {
      this.sentLoadStop = true;
      try { this.sdk.game.sdkGameLoadingStop(); } catch {}
    }
  }

  loadingStart() {
    this.wantLoadStarted = true;
    this.flushPendingLoadEvents();
  }

  loadingStop() {
    this.wantLoadStopped = true;
    this.flushPendingLoadEvents();
  }

  setGameplayActive(active) {
    const want = Boolean(active) && !this.adInProgress;
    if (want === this.gameplayActive) return;
    this.gameplayActive = want;
    if (this.sdkReady && this.sdk && this.sdk.game) {
      try {
        if (want) this.sdk.game.gameplayStart();
        else this.sdk.game.gameplayStop();
      } catch {}
    }
  }

  happytime() {
    if (this.sdkReady && this.sdk && this.sdk.game && typeof this.sdk.game.happytime === 'function') {
      try { this.sdk.game.happytime(); } catch {}
    }
  }

  getPortalInviteRoom() {
    if (this.sdkReady && this.sdk && this.sdk.game && typeof this.sdk.game.getInviteParam === 'function') {
      try {
        const code = this.sdk.game.getInviteParam('sala');
        if (code) return String(code).trim().toUpperCase();
      } catch {}
    }
    return null;
  }

  buildInviteUrl(roomCode) {
    if (!roomCode) return window.location.origin;
    if (this.sdkReady && this.sdk && this.sdk.game && typeof this.sdk.game.inviteLink === 'function') {
      try {
        const link = this.sdk.game.inviteLink({ sala: roomCode });
        if (link) return link;
      } catch {}
    }
    return `${window.location.origin}/?sala=${roomCode}`;
  }

  syncPortalInviteButton(roomCode) {
    if (!this.sdkReady || !this.sdk || !this.sdk.game) return;
    try {
      if (roomCode && typeof this.sdk.game.inviteLink === 'function') {
        this.sdk.game.inviteLink({ sala: roomCode });
      }
    } catch {}
  }

  beginAdMuteAndPause() {
    this.adInProgress = true;
    this.setGameplayActive(false);
    const g = this.getGame();
    if (g && g.sfx) {
      this.savedMuteBeforeAd = Boolean(g.sfx.muted);
      g.sfx.muted = true;
    }
  }

  endAdMuteAndResume(shouldResumeGameplay = false) {
    this.adInProgress = false;
    const g = this.getGame();
    if (g && g.sfx) {
      g.sfx.muted = this.savedMuteBeforeAd;
    }
    if (shouldResumeGameplay) {
      this.setGameplayActive(true);
    }
  }

  /**
   * Reproduce un Anuncio Recompensado:
   * - En CrazyGames (o su QA Tool): llama a CrazyGames.SDK.ad.requestAd('rewarded') real.
   * - En Web local / Render (fuera del portal): muestra una simulación limpia de 2.4s para probar todo el flujo.
   */
  requestRewardedAd({ label = '', onReward, onError } = {}) {
    if (this.adInProgress) return;
    const g = this.getGame();
    const wasPlaying = Boolean(g && g.state === 'playing');

    if (this.sdkReady && this.sdk && this.sdk.ad && typeof this.sdk.ad.requestAd === 'function') {
      this.sdk.ad.requestAd('rewarded', {
        adStarted: () => {
          this.beginAdMuteAndPause();
        },
        adFinished: () => {
          this.lastMidgameAdAt = Date.now();
          this.endAdMuteAndResume(wasPlaying);
          if (typeof onReward === 'function') onReward();
          this.onStateUpdate();
        },
        adError: (err) => {
          this.endAdMuteAndResume(wasPlaying);
          if (typeof onError === 'function') onError(err);
          this.onStateUpdate();
        }
      });
      return;
    }

    // Modo Vista Previa / Simulación (cuando corres en localhost o Render sin el contenedor de CrazyGames)
    this.runSimulatedAdModal({
      title: '🎬 ANUNCIO RECOMPENSADO',
      subtitle: label || 'Preparando tu recompensa estelar...',
      durationMs: 2300,
      allowCancel: true,
      onComplete: () => {
        this.lastMidgameAdAt = Date.now();
        this.endAdMuteAndResume(wasPlaying);
        if (typeof onReward === 'function') onReward();
        this.onStateUpdate();
      },
      onCancel: () => {
        this.endAdMuteAndResume(wasPlaying);
        if (typeof onError === 'function') onError({ message: 'cancelled' });
        this.onStateUpdate();
      }
    });
  }

  /**
   * Anuncio Midgame corto entre partidas (SOLO en solitario, máx. 1 cada 2.5 min, y NUNCA si eres VIP!).
   */
  maybeShowMidgameAd(onContinue) {
    const done = () => {
      if (typeof onContinue === 'function') onContinue();
    };
    if (this.adInProgress) { done(); return; }
    if (this.cosmetics && this.cosmetics.isVipFounder && this.cosmetics.isVipFounder()) {
      done();
      return;
    }
    const elapsedMs = Date.now() - this.lastMidgameAdAt;
    if (elapsedMs < 150000) {
      done();
      return;
    }

    if (this.sdkReady && this.sdk && this.sdk.ad && typeof this.sdk.ad.requestAd === 'function') {
      this.sdk.ad.requestAd('midgame', {
        adStarted: () => {
          this.beginAdMuteAndPause();
        },
        adFinished: () => {
          this.lastMidgameAdAt = Date.now();
          this.endAdMuteAndResume(false);
          done();
        },
        adError: () => {
          this.lastMidgameAdAt = Date.now();
          this.endAdMuteAndResume(false);
          done();
        }
      });
      return;
    }

    done();
  }

  runSimulatedAdModal({ title, subtitle, durationMs = 2300, allowCancel = true, onComplete, onCancel }) {
    const overlay = document.getElementById('overlay-ad-sim');
    const elTitle = document.getElementById('ad-sim-title');
    const elSub = document.getElementById('ad-sim-sub');
    const elCount = document.getElementById('ad-sim-countdown');
    const elFill = document.getElementById('ad-sim-fill');
    const btnCancel = document.getElementById('btn-ad-sim-cancel');

    if (!overlay) {
      if (typeof onComplete === 'function') onComplete();
      return;
    }

    this.beginAdMuteAndPause();
    if (elTitle) elTitle.textContent = title;
    if (elSub) elSub.textContent = subtitle;
    if (elFill) elFill.style.width = '0%';
    if (btnCancel) btnCancel.classList.toggle('hidden', !allowCancel);
    overlay.classList.remove('hidden');

    let finished = false;
    const start = performance.now();

    const cleanup = () => {
      finished = true;
      overlay.classList.add('hidden');
      if (btnCancel) btnCancel.onclick = null;
    };

    if (btnCancel) {
      btnCancel.onclick = () => {
        if (finished) return;
        cleanup();
        if (typeof onCancel === 'function') onCancel();
      };
    }

    const tick = (now) => {
      if (finished) return;
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      const secLeft = Math.max(1, Math.ceil((durationMs - elapsed) / 1000));
      if (elFill) elFill.style.width = `${pct.toFixed(1)}%`;
      if (elCount) elCount.textContent = `${secLeft}s`;
      if (elapsed >= durationMs) {
        cleanup();
        if (typeof onComplete === 'function') onComplete();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /**
   * Procesa un paso de anuncio recompensado para cualquiera de los 4 paquetes (REWARD_PACKS).
   */
  watchAdForPack(packId, lang = 'es', onUnlocked = () => {}) {
    const pack = REWARD_PACKS.find((p) => p.id === packId);
    if (!pack || !this.cosmetics) return;

    if (pack.isVip && this.cosmetics.isVipFounder()) {
      return;
    }
    if (pack.id === 'quick_75' && this.getQuickCooldownLeftSec() > 0) {
      return;
    }

    const title = lang === 'en' ? pack.titleEn : pack.titleEs;
    this.requestRewardedAd({
      label: title,
      onReward: () => {
        if (pack.adsRequired <= 1) {
          if (pack.id === 'quick_75') {
            this.quickCooldownUntil = Date.now() + (pack.cooldownSec || 45) * 1000;
          }
          this.deliverPackReward(pack, lang, onUnlocked);
        } else {
          const nextCount = this.getPackAdProgress(pack.id) + 1;
          if (nextCount >= pack.adsRequired) {
            this.setPackAdProgress(pack.id, 0);
            this.deliverPackReward(pack, lang, onUnlocked);
          } else {
            this.setPackAdProgress(pack.id, nextCount);
            onUnlocked({
              completed: false,
              step: nextCount,
              total: pack.adsRequired,
              pack
            });
          }
        }
      }
    });
  }

  deliverPackReward(pack, lang, onUnlocked) {
    if (pack.stars > 0) {
      this.cosmetics.addStars(pack.stars);
    }
    if (Array.isArray(pack.bonusItems)) {
      for (const bi of pack.bonusItems) {
        this.cosmetics.grantItem(bi.category, bi.id, Boolean(bi.autoEquip));
      }
    }
    if (pack.isVip) {
      this.cosmetics.setVipFounder(true);
    }
    this.happytime();
    onUnlocked({
      completed: true,
      pack
    });
  }
}
