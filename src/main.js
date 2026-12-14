import { NightHawkGame } from './game.js';
import { NightHawkRenderer } from './renderer.js';
import { RankingStore } from './ranking.js';
import { CosmeticsStore, SKINS, TRAILS } from './cosmetics.js';
import { MultiplayerClient } from './multiplayer.js';
import { FriendsStore } from './friends.js';

const canvas = document.getElementById('game-canvas');
const renderer = new NightHawkRenderer(canvas);
const ranking = new RankingStore();
const cosmetics = new CosmeticsStore();
const friendsStore = new FriendsStore();

// =============================================================================
// INTERNACIONALIZACIÓN (🇪🇸 ESPAÑOL / 🇺🇸 ENGLISH)
// =============================================================================
const LANG_KEY = 'skyward_lang_v1';
let currentLang = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'es';

const I18N = {
  es: {
    hudAlt: 'Altitud',
    hudFalls: 'Caídas',
    hudStars: 'Estrellas',
    hudTime: 'Tiempo',
    recordPrefix: 'Récord',
    btnShop: 'TIENDA',
    btnRanking: 'RANKING',
    btnSettings: 'AJUSTES',
    btnMultiplayer: 'MULTIJUGADOR',
    btnStart: 'COMENZAR ASCENSO',
    btnResume: 'CONTINUAR',
    btnRestartShort: 'REINICIAR',
    btnBack: 'VOLVER AL JUEGO',
    titleRibbon: '✦ DEL NÚCLEO DE LA TIERRA AL ESPACIO ✦',
    titleDesc: 'Empieza en el <strong>Núcleo de la Tierra (0m)</strong> y sube por Cavernas, Pradera, Ciudad, Órbita, Constelaciones y el Espacio Profundo. ¡Domina trampas, cañones y compite en vivo con amigos!',
    yourName: 'TU NOMBRE:',
    ctrlRun: 'Correr',
    ctrlJump: 'Saltar',
    ctrlCrouch: 'Agacharse',
    ctrlEmotes: 'Emotes en sala',
    pauseRibbon: '✦ DESCANSO EN EL CAMINO ✦',
    pauseTitle: 'PAUSA',
    pauseDesc: 'Tu récord actual se guarda automáticamente. Pulsa ESC o P para seguir subiendo.',
    settingsRibbon: '⚙️ CONFIGURACIÓN DEL JUEGO ⚙️',
    settingsTitle: 'AJUSTES',
    setSound: '🔊 Sonido y Efectos',
    setSoundDesc: 'Activa o silencia los efectos del juego',
    setLang: '🌍 Idioma / Language',
    setLangDesc: 'Cambia los menús entre Español e Inglés',
    setNight: '🌙 Modo Noche',
    setNightDesc: 'Automático según altura o siempre de noche',
    setReset: '↻ Reiniciar Ascenso',
    setResetDesc: 'Volver al Núcleo (0m) y empezar nueva partida',
    devDrawer: '🛠️ Herramientas de prueba (Desarrollador)',
    devFlyDesc: 'Vuelo libre para explorar mundos (Tecla V · Shift = Turbo). No guarda récord.',
    rankingRibbon: '🏆 TABLA DE CLASIFICACIÓN 🏆',
    rankingTitle: 'RANKING DE AMIGOS',
    rankingSub: 'Todos escalan la misma torre. ¡Compite online o comparte tu código!',
    colPlayer: 'JUGADOR',
    colHeight: 'ALTURA',
    colFalls: 'CAÍDAS',
    colTime: 'TIEMPO',
    btnUseName: 'USAR',
    btnAdd: '+ AGREGAR',
    btnCopyCode: 'COPIAR MI CÓDIGO',
    btnClearBots: 'LIMPIAR BOTS',
    onlineRibbon: '🌐 MULTIJUGADOR EN TIEMPO REAL 🌐',
    onlineTitle: 'SALAS ONLINE',
    tabRooms: 'SALAS',
    tabFriends: 'AMIGOS',
    btnAddFriend: '+ AGREGAR',
    roomCodeLabel: 'CÓDIGO DE SALA:',
    btnCopyLink: 'COPIAR ENLACE',
    btnLeaveRoom: 'SALIR DE SALA',
    emotesLabel: 'EMOTES (1-4):',
    btnCreateRoom: 'CREAR SALA PRIVADA',
    btnPublicRoom: 'SALA PÚBLICA (GLOBAL)',
    btnJoin: 'UNIRSE',
    shopRibbon: '🛒 TIENDA COSMÉTICA · CERO PAY-TO-WIN 🛒',
    shopTitle: 'TIENDA DE ESTRELLAS',
    yourStars: 'TUS ESTRELLAS GUARDADAS:',
    skinsSection: 'SKINS DE EXPLORADOR (VISIBLES EN ONLINE)',
    trailsSection: 'ESTELAS DE SALTO Y CARRERA',
    touchJump: 'SALTAR',
    equipped: 'EQUIPADA',
    useLabel: 'USAR',
    roomPrefix: 'SALA',
    onlineLabel: 'ONLINE',
    soundOn: '🔊 ON',
    soundOff: '🔇 OFF',
    nightAuto: '🌙 AUTO',
    nightOn: '🌙 SIEMPRE',
    flyOff: '🚀 VOLAR: OFF',
    flyOn: '🚀 VOLAR: ON (V)',
    langBtn: '🇪🇸 ESPAÑOL'
  },
  en: {
    hudAlt: 'Height',
    hudFalls: 'Falls',
    hudStars: 'Stars',
    hudTime: 'Time',
    recordPrefix: 'Best',
    btnShop: 'SHOP',
    btnRanking: 'RANKING',
    btnSettings: 'SETTINGS',
    btnMultiplayer: 'MULTIPLAYER',
    btnStart: 'START CLIMB',
    btnResume: 'RESUME',
    btnRestartShort: 'RESTART',
    btnBack: 'BACK TO GAME',
    titleRibbon: '✦ FROM EARTH’S CORE TO DEEP SPACE ✦',
    titleDesc: 'Start at <strong>Earth’s Core (0m)</strong> and climb through Caverns, Meadow, City, Orbit, Constellations, and Deep Space. Master traps, cannons, and race live with friends!',
    yourName: 'YOUR NAME:',
    ctrlRun: 'Run',
    ctrlJump: 'Jump',
    ctrlCrouch: 'Crouch',
    ctrlEmotes: 'Room emotes',
    pauseRibbon: '✦ TAKE A BREATHER ✦',
    pauseTitle: 'PAUSED',
    pauseDesc: 'Your best height is saved automatically. Press ESC or P to keep climbing.',
    settingsRibbon: '⚙️ GAME SETTINGS ⚙️',
    settingsTitle: 'SETTINGS',
    setSound: '🔊 Sound & SFX',
    setSoundDesc: 'Toggle game sound effects on or off',
    setLang: '🌍 Language / Idioma',
    setLangDesc: 'Switch menus between English and Spanish',
    setNight: '🌙 Night Mode',
    setNightDesc: 'Automatic by altitude or always night',
    setReset: '↻ Restart Climb',
    setResetDesc: 'Return to Earth’s Core (0m) for a fresh run',
    devDrawer: '🛠️ Testing Tools (Developer)',
    devFlyDesc: 'Free flight to explore worlds (Key V · Shift = Turbo). Does not save records.',
    rankingRibbon: '🏆 LEADERBOARD 🏆',
    rankingTitle: 'FRIENDS RANKING',
    rankingSub: 'Everyone climbs the same tower. Race online or share your code!',
    colPlayer: 'PLAYER',
    colHeight: 'HEIGHT',
    colFalls: 'FALLS',
    colTime: 'TIME',
    btnUseName: 'USE',
    btnAdd: '+ ADD',
    btnCopyCode: 'COPY MY CODE',
    btnClearBots: 'CLEAR BOTS',
    onlineRibbon: '🌐 REAL-TIME MULTIPLAYER 🌐',
    onlineTitle: 'ONLINE ROOMS',
    tabRooms: 'ROOMS',
    tabFriends: 'FRIENDS',
    btnAddFriend: '+ ADD',
    roomCodeLabel: 'ROOM CODE:',
    btnCopyLink: 'COPY LINK',
    btnLeaveRoom: 'LEAVE ROOM',
    emotesLabel: 'EMOTES (1-4):',
    btnCreateRoom: 'CREATE PRIVATE ROOM',
    btnPublicRoom: 'PUBLIC ROOM (GLOBAL)',
    btnJoin: 'JOIN',
    shopRibbon: '🛒 COSMETIC SHOP · ZERO PAY-TO-WIN 🛒',
    shopTitle: 'STAR SHOP',
    yourStars: 'YOUR SAVED STARS:',
    skinsSection: 'EXPLORER SKINS (VISIBLE ONLINE)',
    trailsSection: 'JUMP & RUN TRAILS',
    touchJump: 'JUMP',
    equipped: 'EQUIPPED',
    useLabel: 'EQUIP',
    roomPrefix: 'ROOM',
    onlineLabel: 'ONLINE',
    soundOn: '🔊 ON',
    soundOff: '🔇 OFF',
    nightAuto: '🌙 AUTO',
    nightOn: '🌙 ALWAYS',
    flyOff: '🚀 FLY: OFF',
    flyOn: '🚀 FLY: ON (V)',
    langBtn: '🇺🇸 ENGLISH'
  }
};

function t(key) {
  return (I18N[currentLang] && I18N[currentLang][key]) || I18N.es[key] || key;
}

// Elementos del HUD
const elAlt = document.getElementById('hud-alt');
const elBest = document.getElementById('hud-best');
const elPlayerLabel = document.getElementById('hud-player-label');
const elFalls = document.getElementById('hud-falls');
const elCores = document.getElementById('hud-cores');
const elTime = document.getElementById('hud-time');
const elSector = document.getElementById('hud-sector');

const overlayTitle = document.getElementById('overlay-title');
const overlayPause = document.getElementById('overlay-pause');
const overlayRanking = document.getElementById('overlay-ranking');
const overlayOnline = document.getElementById('overlay-online');
const overlayShop = document.getElementById('overlay-shop');
const overlaySettings = document.getElementById('overlay-settings');

const inputPlayerName = document.getElementById('input-player-name');
const inputSwitchPlayer = document.getElementById('input-switch-player');
const inputFriendCode = document.getElementById('input-friend-code');
const rankingTbody = document.getElementById('ranking-tbody');
const rankingFeedback = document.getElementById('ranking-feedback');

// Elementos Online
const onlineStatusText = document.getElementById('online-status-text');
const onlineRoomActive = document.getElementById('online-room-active');
const onlineRoomCode = document.getElementById('online-room-code');
const onlineRoomPlayers = document.getElementById('online-room-players');
const onlineFeedback = document.getElementById('online-feedback');
const inputRoomCode = document.getElementById('input-room-code');
const btnOnline = document.getElementById('btn-online');
const btnOpenOnlineTitle = document.getElementById('btn-open-online-title');
const btnCreateRoom = document.getElementById('btn-create-room');
const btnJoinGlobal = document.getElementById('btn-join-global');
const btnJoinRoom = document.getElementById('btn-join-room');
const btnCopyInvite = document.getElementById('btn-copy-invite');
const btnLeaveRoom = document.getElementById('btn-leave-room');
const btnCloseOnline = document.getElementById('btn-close-online');
const tabRooms = document.getElementById('tab-rooms');
const tabFriends = document.getElementById('tab-friends');
const paneRooms = document.getElementById('pane-rooms');
const paneFriends = document.getElementById('pane-friends');
const friendsCountEl = document.getElementById('friends-count');
const inputAddFriend = document.getElementById('input-add-friend');
const btnAddFriend = document.getElementById('btn-add-friend');
const friendsFeedback = document.getElementById('friends-feedback');
const friendsListEl = document.getElementById('friends-list');

let friendsPresence = {}; // nameLower -> { online, room, skin, meters }
let onlineSubTab = 'rooms'; // 'rooms' | 'friends'

// Elementos Tienda
const btnShop = document.getElementById('btn-shop');
const btnOpenShopTitle = document.getElementById('btn-open-shop-title');
const btnCloseShop = document.getElementById('btn-close-shop');
const shopStarsBank = document.getElementById('shop-stars-bank');
const shopFeedback = document.getElementById('shop-feedback');
const shopSkinsGrid = document.getElementById('shop-skins-grid');
const shopTrailsGrid = document.getElementById('shop-trails-grid');

// Elementos Ajustes
const btnSettings = document.getElementById('btn-settings');
const btnOpenSettingsPause = document.getElementById('btn-open-settings-pause');
const btnCloseSettings = document.getElementById('btn-close-settings');
const btnMute = document.getElementById('btn-mute');
const btnLang = document.getElementById('btn-lang');
const btnNight = document.getElementById('btn-night');
const btnReset = document.getElementById('btn-reset');

// Elementos Pantalla de Carga
const loadingScreen = document.getElementById('loading-screen');
const loadingBarFill = document.getElementById('loading-bar-fill');
const loadingPercent = document.getElementById('loading-percent');
const loadingTip = document.getElementById('loading-tip');

// Botones estándar
const btnPlay = document.getElementById('btn-play');
const btnResume = document.getElementById('btn-resume');
const btnRestartPause = document.getElementById('btn-restart-pause');
const btnRanking = document.getElementById('btn-ranking');
const btnOpenRankingTitle = document.getElementById('btn-open-ranking-title');
const btnOpenRankingPause = document.getElementById('btn-open-ranking-pause');
const btnCloseRanking = document.getElementById('btn-close-ranking');
const btnSwitchPlayer = document.getElementById('btn-switch-player');
const btnImportCode = document.getElementById('btn-import-code');
const btnCopyCode = document.getElementById('btn-copy-code');

let activeModal = null; // null | 'ranking' | 'online' | 'shop' | 'settings'
let stateBeforeModal = 'title';

inputPlayerName.value = ranking.getPlayerName();
inputSwitchPlayer.value = ranking.getPlayerName();

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const d = Math.floor((sec % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${d}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function setFeedback(text, isError = false) {
  rankingFeedback.textContent = text;
  rankingFeedback.classList.toggle('error', isError);
}

function setOnlineFeedback(text, isError = false) {
  onlineFeedback.textContent = text;
  onlineFeedback.classList.toggle('error', isError);
}

function setShopFeedback(text, isError = false) {
  shopFeedback.textContent = text;
  shopFeedback.classList.toggle('error', isError);
}

function setFriendsFeedback(text, isError = false) {
  if (!friendsFeedback) return;
  friendsFeedback.textContent = text;
  friendsFeedback.classList.toggle('error', isError);
}

function switchOnlineTab(tab) {
  onlineSubTab = tab === 'friends' ? 'friends' : 'rooms';
  tabRooms.classList.toggle('active', onlineSubTab === 'rooms');
  tabFriends.classList.toggle('active', onlineSubTab === 'friends');
  paneRooms.classList.toggle('hidden', onlineSubTab !== 'rooms');
  paneFriends.classList.toggle('hidden', onlineSubTab !== 'friends');
  if (onlineSubTab === 'friends') {
    refreshFriendsPresence();
    renderFriendsList();
  }
}

function refreshFriendsPresence() {
  const names = friendsStore.getAll().map((f) => f.name);
  if (friendsCountEl) friendsCountEl.textContent = String(names.length);
  if (names.length > 0 && multiplayer.connected) {
    multiplayer.checkFriends(names);
  }
}

function renderFriendsList() {
  const list = friendsStore.getAll();
  if (friendsCountEl) friendsCountEl.textContent = String(list.length);
  if (!friendsListEl) return;

  if (list.length === 0) {
    friendsListEl.innerHTML = `<div class="friends-empty">${
      currentLang === 'en'
        ? 'No friends yet. Add a friend by name above or tap "+ Friend" inside any Online Room!'
        : 'Aún no tienes amigos agregados. Escribe su nombre arriba o pulsa "+ Amigo" dentro de una Sala Online.'
    }</div>`;
    return;
  }

  friendsListEl.innerHTML = list.map((f) => {
    const key = f.name.toLowerCase();
    const pres = friendsPresence[key];
    const best = ranking.getPlayerBest(f.name);
    const isOnline = Boolean(pres && pres.online);
    const inRoom = isOnline && pres.room;
    const statusText = inRoom
      ? (currentLang === 'en' ? `🟢 Online · Room ${pres.room} (${pres.meters || 0}m)` : `🟢 En línea · Sala ${pres.room} (${pres.meters || 0}m)`)
      : (isOnline
        ? (currentLang === 'en' ? '🟢 Online in menu' : '🟢 En línea en el menú')
        : (best > 0
          ? (currentLang === 'en' ? `⚪ Offline · Best ${best}m` : `⚪ Desconectado · Récord ${best}m`)
          : (currentLang === 'en' ? '⚪ Offline' : '⚪ Desconectado')));

    const joinBtn = inRoom
      ? `<button type="button" class="btn-pill pill-green btn-compact" data-join-friend-room="${escapeHtml(pres.room)}">▶ ${currentLang === 'en' ? 'JOIN' : 'UNIRME'}</button>`
      : '';

    return `
      <div class="friend-card ${isOnline ? 'is-online' : ''}">
        <div class="friend-meta">
          <div class="friend-name-line">
            <span>${isOnline ? '🟢' : '👤'}</span>
            <span>${escapeHtml(f.name)}</span>
          </div>
          <div class="friend-status ${isOnline ? 'online' : ''}">${statusText}</div>
        </div>
        <div class="friend-card-actions">
          ${joinBtn}
          <button type="button" class="btn-delete-friend" data-remove-friend="${escapeHtml(f.name)}" title="${currentLang === 'en' ? 'Remove friend' : 'Eliminar amigo'}">🗑️ ${currentLang === 'en' ? 'Remove' : 'Eliminar'}</button>
        </div>
      </div>
    `;
  }).join('');
}

function applyLanguage() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (key === 'titleDesc') {
      el.innerHTML = val;
    } else {
      el.textContent = val;
    }
  });
  btnLang.textContent = t('langBtn');
  btnMute.textContent = game.sfx.muted ? t('soundOff') : t('soundOn');
  btnNight.textContent = game.nightModeOverride ? t('nightOn') : t('nightAuto');
  updateOnlineButton();
  if (activeModal === 'shop') renderShop();
  if (activeModal === 'ranking') renderRankingTable();
  if (activeModal === 'online' && onlineSubTab === 'friends') renderFriendsList();
  game.emitHud();
}

function updateOnlineButton() {
  if (!btnOnline) return;
  if (multiplayer.roomCode) {
    btnOnline.textContent = `🌐 ${t('roomPrefix')}: ${multiplayer.roomCode}`;
    btnOnline.classList.remove('pill-blue');
    btnOnline.classList.add('pill-green');
  } else {
    btnOnline.textContent = `🌐 ${t('onlineLabel')}`;
    btnOnline.classList.remove('pill-green');
    btnOnline.classList.add('pill-blue');
  }
}

// =============================================================================
// MULTIJUGADOR ONLINE (WebSocket en Tiempo Real)
// =============================================================================
const multiplayer = new MultiplayerClient({
  onStatusChange: ({ connected, roomCode, onlineCount }) => {
    if (connected) {
      multiplayer.identify(ranking.getPlayerName(), cosmetics.getEquippedSkin().id);
      refreshFriendsPresence();
      onlineStatusText.textContent = roomCode
        ? (currentLang === 'en'
          ? `🟢 Connected to room ${roomCode} · Climb live with friends!`
          : `🟢 Conectado en la sala ${roomCode} · ¡Sube con tus amigos en tiempo real!`)
        : (currentLang === 'en'
          ? `🟢 Server online (${onlineCount} connected) · Create or join a room.`
          : `🟢 Servidor en línea (${onlineCount} conectado${onlineCount === 1 ? '' : 's'}) · Crea o únete a una sala.`);
    } else {
      onlineStatusText.textContent = currentLang === 'en'
        ? '🟡 Reconnecting to multiplayer server...'
        : '🟡 Reconectando al servidor multijugador...';
    }
    updateOnlineButton();
  },
  onRoomChange: ({ roomCode, players }) => {
    if (roomCode) {
      onlineRoomActive.classList.remove('hidden');
      onlineRoomCode.textContent = roomCode;
      const youTag = currentLang === 'en' ? 'YOU' : 'TÚ';
      const myChip = `<span class="room-player-chip">🧭 ${escapeHtml(ranking.getPlayerName())} (${youTag})</span>`;
      const otherChips = players.map((p) => {
        const already = friendsStore.has(p.name);
        const addBtn = already
          ? ''
          : `<button type="button" class="btn-chip-add" data-quick-add-friend="${escapeHtml(p.name)}">+ ${currentLang === 'en' ? 'Friend' : 'Amigo'}</button>`;
        return `<span class="room-player-chip">✨ ${escapeHtml(p.name)} · ${p.meters || 0}m ${addBtn}</span>`;
      }).join('');
      onlineRoomPlayers.innerHTML = myChip + otherChips;
    } else {
      onlineRoomActive.classList.add('hidden');
      onlineRoomCode.textContent = '----';
      onlineRoomPlayers.innerHTML = '';
    }
    updateOnlineButton();
  },
  onFriendsPresence: (presence) => {
    friendsPresence = presence || {};
    if (activeModal === 'online' && onlineSubTab === 'friends') {
      renderFriendsList();
    }
  },
  onLeaderboard: (list) => {
    ranking.mergeOnlineLeaderboard(list);
    if (activeModal === 'ranking') renderRankingTable();
  },
  onEvent: (msg) => {
    setOnlineFeedback(msg);
    if (game && game.state === 'playing') {
      game.spawnPopup(game.player.x + game.player.w / 2, game.player.y - 34, msg, '#38B6FF');
    }
  }
});

// =============================================================================
// TIENDA DE ESTRELLAS (8 SKINS + 5 ESTELAS)
// =============================================================================
function renderShop() {
  shopStarsBank.textContent = `⭐ ${cosmetics.getStars()}`;
  const eqSkin = cosmetics.getEquippedSkin().id;
  const eqTrail = cosmetics.getEquippedTrail().id;

  shopSkinsGrid.innerHTML = SKINS.map((s) => {
    const owned = cosmetics.isSkinOwned(s.id);
    const equipped = eqSkin === s.id;
    const priceLabel = equipped ? t('equipped') : (owned ? t('useLabel') : `⭐ ${s.cost}`);
    return `
      <button type="button" class="shop-card ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}" data-skin="${s.id}">
        <div class="shop-swatch" style="background:linear-gradient(135deg, ${s.tunic} 55%, ${s.scarf} 55%);">${s.icon}</div>
        <div class="shop-card-name">${escapeHtml(s.name)}</div>
        <div class="shop-card-price">${priceLabel}</div>
      </button>
    `;
  }).join('');

  shopTrailsGrid.innerHTML = TRAILS.map((tr) => {
    const owned = cosmetics.isTrailOwned(tr.id);
    const equipped = eqTrail === tr.id;
    const priceLabel = equipped ? t('equipped') : (owned ? t('useLabel') : `⭐ ${tr.cost}`);
    const grad = tr.colors.length > 1
      ? `linear-gradient(135deg, ${tr.colors.join(', ')})`
      : tr.colors[0];
    return `
      <button type="button" class="shop-card ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}" data-trail="${tr.id}">
        <div class="shop-swatch" style="background:${grad};">${tr.icon}</div>
        <div class="shop-card-name">${escapeHtml(tr.name)}</div>
        <div class="shop-card-price">${priceLabel}</div>
      </button>
    `;
  }).join('');
}

shopSkinsGrid.addEventListener('click', (e) => {
  const card = e.target.closest('[data-skin]');
  if (!card) return;
  const res = cosmetics.buyOrEquipSkin(card.dataset.skin);
  setShopFeedback(res.msg, !res.ok);
  if (res.ok) {
    game.sfx.pickup();
    renderShop();
    game.emitHud();
  }
});

shopTrailsGrid.addEventListener('click', (e) => {
  const card = e.target.closest('[data-trail]');
  if (!card) return;
  const res = cosmetics.buyOrEquipTrail(card.dataset.trail);
  setShopFeedback(res.msg, !res.ok);
  if (res.ok) {
    game.sfx.pickup();
    renderShop();
    game.emitHud();
  }
});

// =============================================================================
// RANKING DE AMIGOS (LOCAL + ONLINE)
// =============================================================================
function renderRankingTable() {
  const top = ranking.getTop(20);
  const me = ranking.getPlayerName().toLowerCase();

  if (top.length === 0) {
    rankingTbody.innerHTML = '<tr><td colspan="6" style="padding:18px;color:#8a7355;">¡Aún no hay récords! Empieza a escalar para ser #1.</td></tr>';
    return;
  }

  rankingTbody.innerHTML = top.map((entry, idx) => {
    const rank = idx + 1;
    const medal = rank === 1 ? '🥇' : (rank === 2 ? '🥈' : (rank === 3 ? '🥉' : `#${rank}`));
    const isMe = entry.name.toLowerCase() === me;
    const youTag = currentLang === 'en' ? 'YOU' : 'TÚ';
    const tag = isMe
      ? `<span class="rank-tag">${youTag}</span>`
      : (entry.online ? '<span class="rank-tag">ONLINE</span>' : (entry.isBot ? '<span class="rank-tag bot">META</span>' : ''));

    return `
      <tr class="${isMe ? 'is-me' : ''}">
        <td>${medal}</td>
        <td>
          <div class="rank-player-cell">
            <span class="rank-dot" style="background:${entry.color};"></span>
            <span>${escapeHtml(entry.name)}</span>
            ${tag}
          </div>
        </td>
        <td class="rank-meters">${entry.meters}m</td>
        <td>★ ${entry.stars || 0}</td>
        <td>${entry.falls || 0}</td>
        <td>${formatTime(entry.time || 0)}</td>
      </tr>
    `;
  }).join('');
}

// =============================================================================
// GESTOR ÚNICO DE MODALES (RANKING / ONLINE / TIENDA / AJUSTES)
// =============================================================================
function openModal(name) {
  if (activeModal === name) return;
  if (!activeModal) {
    stateBeforeModal = game.state;
    if (game.state === 'playing') game.state = 'paused';
  }
  activeModal = name;
  overlayTitle.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayRanking.classList.toggle('hidden', name !== 'ranking');
  overlayOnline.classList.toggle('hidden', name !== 'online');
  overlayShop.classList.toggle('hidden', name !== 'shop');
  overlaySettings.classList.toggle('hidden', name !== 'settings');

  if (name === 'ranking') {
    game.commitCurrentScore();
    inputSwitchPlayer.value = ranking.getPlayerName();
    setFeedback('');
    renderRankingTable();
  } else if (name === 'shop') {
    setShopFeedback('');
    renderShop();
  } else if (name === 'online') {
    setOnlineFeedback('');
    setFriendsFeedback('');
    multiplayer.connect();
    refreshFriendsPresence();
    renderFriendsList();
  }
}

function closeModal() {
  if (!activeModal) return;
  activeModal = null;
  overlayRanking.classList.add('hidden');
  overlayOnline.classList.add('hidden');
  overlayShop.classList.add('hidden');
  overlaySettings.classList.add('hidden');
  game.state = stateBeforeModal;
  handleStateChange(game.state);
  game.emitHud();
}

function updateHud(data) {
  elAlt.textContent = `${data.meters}m`;
  elPlayerLabel.textContent = `${t('recordPrefix')} (${data.playerName})`;
  elBest.textContent = `${data.bestMeters}m`;
  elFalls.textContent = String(data.falls);
  elCores.textContent = String(data.starsBank ?? data.cores);
  elTime.textContent = formatTime(data.time);
  elSector.textContent = data.sectorName;
  elSector.style.borderColor = data.sectorAccent;
  elSector.style.color = data.sectorAccent;
  if (data.sectorBg) elSector.style.background = data.sectorBg;
}

function handleStateChange(state) {
  if (activeModal) return;
  overlayTitle.classList.toggle('hidden', state !== 'title');
  overlayPause.classList.toggle('hidden', state !== 'paused');
}

const game = new NightHawkGame(ranking, updateHud, handleStateChange, cosmetics, multiplayer);
handleStateChange(game.state);
applyLanguage();

// Animación suave de la Pantalla de Carga SKYWARD al iniciar
(function runLoadingScreen() {
  if (!loadingScreen) return;
  const tips = currentLang === 'en'
    ? ['Building worlds & traps...', 'Connecting multiplayer rooms...', 'Polishing stars & skins...', 'Ready for liftoff!']
    : ['Preparando mundos y trampas...', 'Conectando salas online...', 'Puliendo estrellas y skins...', '¡Listo para el ascenso!'];
  let progress = 0;
  const stepMs = 45;
  const timer = setInterval(() => {
    progress = Math.min(100, progress + (progress < 70 ? 6 : 8));
    if (loadingBarFill) loadingBarFill.style.width = `${progress}%`;
    if (loadingPercent) loadingPercent.textContent = `${progress}%`;
    if (loadingTip) {
      const idx = Math.min(tips.length - 1, Math.floor((progress / 100) * tips.length));
      loadingTip.textContent = tips[idx];
    }
    if (progress >= 100) {
      clearInterval(timer);
      setTimeout(() => {
        loadingScreen.classList.add('fade-out');
        setTimeout(() => loadingScreen.remove(), 500);
      }, 180);
    }
  }, stepMs);
})();

// Conectar al servidor online automáticamente y comprobar ?sala=XXXX en el enlace!
multiplayer.connect();
const urlParams = new URLSearchParams(window.location.search);
const inviteRoom = urlParams.get('sala');
if (inviteRoom) {
  multiplayer.joinRoom(inviteRoom, ranking.getPlayerName(), cosmetics.getEquippedSkin().id, cosmetics.getEquippedTrail().id);
}

// Registrar PWA Service Worker para instalar como App en Android/iPhone
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// =============================================================================
// CONTROLES DE TECLADO + EMOTES (1-4)
// =============================================================================
const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'down',
  KeyS: 'down',
  KeyC: 'down',
  ControlLeft: 'down',
  ControlRight: 'down',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ShiftLeft: 'turbo',
  ShiftRight: 'turbo'
};

function resolveAction(e) {
  if (KEY_MAP[e.code]) return KEY_MAP[e.code];
  const k = (e.key || '').toLowerCase();
  if (k === 'a' || k === 'arrowleft') return 'left';
  if (k === 'd' || k === 'arrowright') return 'right';
  if (k === 's' || k === 'c' || k === 'arrowdown' || k === 'control') return 'down';
  if (k === 'w' || k === 'arrowup' || k === ' ') return 'jump';
  if (k === 'shift') return 'turbo';
  return null;
}

const EMOTE_KEYS = { Digit1: '👋', Digit2: '😂', Digit3: '🔥', Digit4: '🏆' };

window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') {
    if (e.code === 'Enter' && document.activeElement === inputPlayerName && game.state === 'title') {
      applyStartPlayerName();
      game.start();
    } else if (e.code === 'Enter' && document.activeElement === inputRoomCode) {
      btnJoinRoom.click();
    } else if (e.code === 'Enter' && document.activeElement === inputAddFriend) {
      btnAddFriend.click();
    }
    return;
  }

  if (activeModal) {
    if (e.code === 'Escape') closeModal();
    return;
  }

  if (EMOTE_KEYS[e.code] && game.state === 'playing') {
    game.triggerEmote(EMOTE_KEYS[e.code]);
    return;
  }

  if (e.code === 'KeyR' && game.state === 'playing') {
    game.resetWorld(false);
    return;
  }
  if ((e.code === 'Escape' || e.code === 'KeyP') && (game.state === 'playing' || game.state === 'paused')) {
    game.togglePause();
    return;
  }
  if ((e.code === 'Enter' || e.code === 'Space') && game.state === 'title') {
    e.preventDefault();
    applyStartPlayerName();
    game.start();
    return;
  }
  const action = resolveAction(e);
  if (action) {
    e.preventDefault();
    game.setInput(action, true);
  }
});

window.addEventListener('keyup', (e) => {
  const action = resolveAction(e);
  if (action) {
    game.setInput(action, false);
  }
});

window.addEventListener('blur', () => {
  game.setInput('left', false);
  game.setInput('right', false);
  game.setInput('down', false);
  game.setInput('jump', false);
  game.setInput('turbo', false);
});

function applyStartPlayerName() {
  const name = ranking.setPlayerName(inputPlayerName.value);
  inputPlayerName.value = name;
  inputSwitchPlayer.value = name;
  multiplayer.identify(name, cosmetics.getEquippedSkin().id);
  game.emitHud();
}

// =============================================================================
// CONTROLES MULTI-TÁCTILES (MÓVIL / PWA)
// =============================================================================
const bindTouchBtn = (id, action) => {
  const el = document.getElementById(id);
  if (!el) return;
  const activePointers = new Set();
  const down = (e) => {
    e.preventDefault();
    activePointers.add(e.pointerId);
    try { el.setPointerCapture(e.pointerId); } catch {}
    game.setInput(action, true);
    el.classList.add('active');
  };
  const up = (e) => {
    e.preventDefault();
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0) {
      game.setInput(action, false);
      el.classList.remove('active');
    }
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('selectstart', (e) => e.preventDefault());
};
bindTouchBtn('touch-left', 'left');
bindTouchBtn('touch-right', 'right');
bindTouchBtn('touch-down', 'down');
bindTouchBtn('touch-jump', 'jump');

// Evitar selección de texto / menú contextual al mantener pulsado en móvil (fuera de inputs)
document.addEventListener('contextmenu', (e) => {
  if (e.target && e.target.tagName !== 'INPUT') e.preventDefault();
});
document.addEventListener('selectstart', (e) => {
  if (e.target && e.target.tagName !== 'INPUT') e.preventDefault();
});

// =============================================================================
// BOTONES DE INTERFAZ, AJUSTES, ONLINE, TIENDA Y RANKING
// =============================================================================
btnPlay.addEventListener('click', () => {
  btnPlay.blur();
  applyStartPlayerName();
  game.start();
});
btnResume.addEventListener('click', () => { btnResume.blur(); game.togglePause(); });
btnRestartPause.addEventListener('click', () => { btnRestartPause.blur(); game.resetWorld(false); });

btnSettings.addEventListener('click', () => { btnSettings.blur(); activeModal === 'settings' ? closeModal() : openModal('settings'); });
btnOpenSettingsPause.addEventListener('click', () => openModal('settings'));
btnCloseSettings.addEventListener('click', () => closeModal());

btnMute.addEventListener('click', () => {
  btnMute.blur();
  const muted = game.sfx.toggleMute();
  btnMute.textContent = muted ? t('soundOff') : t('soundOn');
});

btnLang.addEventListener('click', () => {
  btnLang.blur();
  currentLang = currentLang === 'es' ? 'en' : 'es';
  try { localStorage.setItem(LANG_KEY, currentLang); } catch {}
  applyLanguage();
});

btnNight.addEventListener('click', () => {
  btnNight.blur();
  const forced = game.toggleNightMode();
  btnNight.textContent = forced ? t('nightOn') : t('nightAuto');
});

btnReset.addEventListener('click', () => {
  btnReset.blur();
  if (activeModal) closeModal();
  game.resetWorld(false);
});

btnRanking.addEventListener('click', () => { btnRanking.blur(); activeModal === 'ranking' ? closeModal() : openModal('ranking'); });
btnOpenRankingTitle.addEventListener('click', () => { applyStartPlayerName(); openModal('ranking'); });
btnOpenRankingPause.addEventListener('click', () => openModal('ranking'));
btnCloseRanking.addEventListener('click', () => closeModal());

btnOnline.addEventListener('click', () => { btnOnline.blur(); activeModal === 'online' ? closeModal() : openModal('online'); });
btnOpenOnlineTitle.addEventListener('click', () => { applyStartPlayerName(); openModal('online'); });
btnCloseOnline.addEventListener('click', () => closeModal());

btnShop.addEventListener('click', () => { btnShop.blur(); activeModal === 'shop' ? closeModal() : openModal('shop'); });
btnOpenShopTitle.addEventListener('click', () => { applyStartPlayerName(); openModal('shop'); });
btnCloseShop.addEventListener('click', () => closeModal());

// Pestañas y Lista de Amigos (Agregar, Ver estado en vivo, Unirse a su sala y Eliminar!)
tabRooms.addEventListener('click', () => switchOnlineTab('rooms'));
tabFriends.addEventListener('click', () => switchOnlineTab('friends'));

btnAddFriend.addEventListener('click', () => {
  const res = friendsStore.add(inputAddFriend.value, ranking.getPlayerName());
  if (!res.ok) {
    setFriendsFeedback(res.error, true);
    return;
  }
  inputAddFriend.value = '';
  setFriendsFeedback(currentLang === 'en' ? `Added "${res.friend.name}" to your friends!` : `¡Agregaste a "${res.friend.name}" a tus amigos!`);
  refreshFriendsPresence();
  renderFriendsList();
});

friendsListEl.addEventListener('click', (e) => {
  const removeBtn = e.target.closest('[data-remove-friend]');
  if (removeBtn) {
    const targetName = removeBtn.dataset.removeFriend;
    friendsStore.remove(targetName);
    setFriendsFeedback(currentLang === 'en' ? `Removed "${targetName}" from friends.` : `Eliminaste a "${targetName}" de tu lista de amigos.`);
    renderFriendsList();
    return;
  }
  const joinBtn = e.target.closest('[data-join-friend-room]');
  if (joinBtn) {
    const code = joinBtn.dataset.joinFriendRoom;
    applyStartPlayerName();
    multiplayer.joinRoom(code, ranking.getPlayerName(), cosmetics.getEquippedSkin().id, cosmetics.getEquippedTrail().id);
    switchOnlineTab('rooms');
  }
});

onlineRoomPlayers.addEventListener('click', (e) => {
  const addBtn = e.target.closest('[data-quick-add-friend]');
  if (!addBtn) return;
  const targetName = addBtn.dataset.quickAddFriend;
  const res = friendsStore.add(targetName, ranking.getPlayerName());
  if (res.ok) {
    addBtn.remove();
    setOnlineFeedback(currentLang === 'en' ? `Added ${targetName} as a friend!` : `¡Agregaste a ${targetName} a tus amigos!`);
    refreshFriendsPresence();
  }
});

// Acciones de Salas Online
btnCreateRoom.addEventListener('click', () => {
  applyStartPlayerName();
  multiplayer.createRoom(ranking.getPlayerName(), cosmetics.getEquippedSkin().id, cosmetics.getEquippedTrail().id);
});
btnJoinGlobal.addEventListener('click', () => {
  applyStartPlayerName();
  multiplayer.joinRoom('GLOBAL', ranking.getPlayerName(), cosmetics.getEquippedSkin().id, cosmetics.getEquippedTrail().id);
});
btnJoinRoom.addEventListener('click', () => {
  applyStartPlayerName();
  const code = inputRoomCode.value.trim().toUpperCase();
  if (!code) {
    setOnlineFeedback(currentLang === 'en' ? 'Enter a room code (e.g. SKY1) or join GLOBAL.' : 'Escribe un código de sala (ej. SKY1) o entra a GLOBAL.', true);
    return;
  }
  multiplayer.joinRoom(code, ranking.getPlayerName(), cosmetics.getEquippedSkin().id, cosmetics.getEquippedTrail().id);
  inputRoomCode.value = '';
});
btnLeaveRoom.addEventListener('click', () => {
  multiplayer.leaveRoom();
  setOnlineFeedback(currentLang === 'en' ? 'Left room. Back to solo climb.' : 'Saliste de la sala. Ahora estás en modo solitario.');
});
btnCopyInvite.addEventListener('click', async () => {
  if (!multiplayer.roomCode) return;
  const inviteUrl = `${window.location.origin}/?sala=${multiplayer.roomCode}`;
  try {
    await navigator.clipboard.writeText(inviteUrl);
    setOnlineFeedback(currentLang === 'en' ? `Link copied! Share it: ${inviteUrl}` : `¡Enlace copiado! Compártelo: ${inviteUrl}`);
  } catch {
    inputRoomCode.value = inviteUrl;
    setOnlineFeedback(inviteUrl);
  }
});

document.querySelectorAll('.emote-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    game.triggerEmote(btn.dataset.emote || '👋');
    setOnlineFeedback(currentLang === 'en' ? `Sent ${btn.dataset.emote} to room!` : `¡Enviaste ${btn.dataset.emote} a la sala!`);
  });
});

// Acciones del Ranking
btnSwitchPlayer.addEventListener('click', () => {
  const newName = ranking.setPlayerName(inputSwitchPlayer.value);
  inputPlayerName.value = newName;
  inputSwitchPlayer.value = newName;
  renderRankingTable();
  game.emitHud();
  setFeedback(currentLang === 'en' ? `Now playing as "${newName}".` : `¡Listo! Ahora juegas como "${newName}".`);
});

btnImportCode.addEventListener('click', () => {
  const res = ranking.importShareCode(inputFriendCode.value);
  if (!res.ok) {
    setFeedback(res.error, true);
    return;
  }
  // También guardarlo automáticamente en tu lista de Amigos!
  friendsStore.add(res.name, ranking.getPlayerName());
  if (friendsCountEl) friendsCountEl.textContent = String(friendsStore.getAll().length);
  inputFriendCode.value = '';
  renderRankingTable();
  setFeedback(`¡Agregado ${res.name} (${res.meters}m) #${res.rank} y guardado en Amigos!`);
});

btnCopyCode.addEventListener('click', async () => {
  game.commitCurrentScore();
  const me = ranking.getPlayerName().toLowerCase();
  const entry = ranking.getTop(50).find((e) => e.name.toLowerCase() === me);
  if (!entry || entry.meters <= 0) {
    setFeedback(currentLang === 'en' ? 'Climb a few meters first to create your code.' : 'Primero escala algunos metros para generar tu código.', true);
    return;
  }
  const code = ranking.exportShareCode(entry);
  try {
    await navigator.clipboard.writeText(code);
    setFeedback(currentLang === 'en' ? `Code copied! Share it: ${code}` : `¡Código copiado! Compártelo: ${code}`);
  } catch {
    inputFriendCode.value = code;
    setFeedback(code);
  }
});

window.__brisaGame = game;
window.addEventListener('resize', () => renderer.resize());

let lastTs = performance.now();
function loop(ts) {
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;
  game.update(dt);
  renderer.render(game);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
