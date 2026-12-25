import { NightHawkGame } from './game.js';
import { NightHawkRenderer } from './renderer.js';
import { RankingStore } from './ranking.js';
import {
  CosmeticsStore,
  SHOP_CATEGORIES,
  getSkinById,
  getProfileIconById,
  getVictoryById,
  getRarityInfo
} from './cosmetics.js';
import { getRandomPauseTip } from './tips.js';
import { MultiplayerClient } from './multiplayer.js';
import { FriendsStore } from './friends.js';
import { CloudAccount } from './cloud.js';
import { MonetizationManager, REWARD_PACKS, OPTIONAL_WEB_CHECKOUT_LINKS } from './monetization.js';

const canvas = document.getElementById('game-canvas');
const renderer = new NightHawkRenderer(canvas);
const ranking = new RankingStore();
const cosmetics = new CosmeticsStore();
const friendsStore = new FriendsStore();

const ALL_SHOP_CATEGORIES = [
  { id: 'packs', icon: '💎', labelEs: 'Packs & VIP', labelEn: 'Packs & VIP', items: [] },
  ...SHOP_CATEGORIES
];

// =============================================================================
// INTERNACIONALIZACIÓN (🇪🇸 ESPAÑOL / 🇺🇸 ENGLISH)
// =============================================================================
const LANG_KEY = 'skyward_lang_v1';
function resolveInitialLanguage() {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved === 'en' || saved === 'es') return saved;
  const host = (window.location.hostname || '').toLowerCase();
  const isOwnHost = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.onrender.com');
  // En CrazyGames / Poki / portales HTML5: Inglés predeterminado obligatorio para revisión QA!
  if (!isOwnHost) return 'en';
  const navLang = (navigator.language || '').toLowerCase();
  return navLang.startsWith('es') ? 'es' : 'en';
}
let currentLang = resolveInitialLanguage();

const I18N = {
  es: {
    hudAlt: 'Altitud',
    hudAltUpper: 'ALTITUD',
    hudFalls: 'Caídas',
    hudFallsUpper: 'CAÍDAS',
    hudStars: 'Estrellas',
    starsUpper: 'ESTRELLAS',
    hudTime: 'Tiempo',
    hudTimeUpper: 'TIEMPO',
    recordPrefix: 'Récord',
    recordUpper: 'RÉCORD',
    btnMenu: 'MENÚ',
    btnOnlineShort: 'ONLINE',
    cpLabel: 'CHECKPOINT',
    controlsLabel: 'CONTROLES',
    keysPrefix: 'Teclas:',
    btnMainMenu: 'MENÚ / MODOS',
    btnRestartZero: 'REINICIAR 0M',
    friendsRibbon: '👥 COMUNIDAD · SKYWARD 👥',
    friendsModalTitle: 'MIS AMIGOS',
    friendsListHeading: '👥 TUS AMIGOS',
    friendsSub: 'Agrega a tus amigos, mira si están jugando en vivo, únete a su sala o elimínalos cuando quieras.',
    btnGoRooms: 'IR A SALAS ONLINE',
    btnOpenFriends: 'MIS AMIGOS',
    btnShop: 'TIENDA',
    btnRanking: 'RANKING',
    btnAccount: 'CUENTA',
    btnSettings: 'AJUSTES',
    cloudBannerGuest: 'Inicia sesión para guardar tu progreso en la nube',
    accountRibbon: '☁️ PROGRESO EN LA NUBE · SKYWARD ☁️',
    accountTitle: 'MI CUENTA',
    accountSub: 'Guarda tu récord, estrellas, skins y amigos para jugar desde cualquier celular o PC.',
    tabLogin: 'INICIAR SESIÓN',
    tabSignup: 'CREAR CUENTA',
    authNameLabel: 'NOMBRE DE JUGADOR',
    authEmailLabel: 'CORREO ELECTRÓNICO',
    authPassLabel: 'CONTRASEÑA (MÍN. 6 CARACTERES)',
    btnLoginSubmit: 'ENTRAR A MI CUENTA',
    btnSignupSubmit: 'CREAR CUENTA Y GUARDAR',
    statBest: '🏆 RÉCORD',
    statStars: '⭐ ESTRELLAS',
    statSkins: '🎨 SKINS',
    statFriends: '👥 AMIGOS',
    btnSyncNow: 'SINCRONIZAR AHORA',
    btnLogout: 'CERRAR SESIÓN',
    btnMultiplayer: 'MULTIJUGADOR',
    btnStart: 'COMENZAR ASCENSO',
    btnResume: 'CONTINUAR',
    btnRestartShort: '0M',
    btnModes: 'MODOS',
    selectModeLabel: 'ELIGE TU MODO DE JUEGO:',
    modeFreeTitle: 'LIBRE',
    modeFreeTag: 'Clásico infinito',
    modeSurvTitle: 'SUPERVIVENCIA',
    modeSurvTag: 'Vida + Curas',
    modeHardTitle: 'EXTREMO',
    modeHardTag: '1 solo golpe',
    modeLavaTitle: 'SUELO ES LAVA',
    modeLavaTag: '¡Sube o quémate!',
    modeWaterTitle: 'INUNDACIÓN',
    modeWaterTag: 'Buceo + Oxígeno',
    modeBossTitle: 'JEFE ABISMO',
    modeBossTag: '¡Huye del monstruo!',
    modeDarkTitle: 'APAGÓN',
    modeDarkTag: 'Solo tu linterna',
    modeStormTitle: 'TORMENTA',
    modeStormTag: 'Niebla + Vendaval',
    modeElimTitle: 'ELIMINACIÓN',
    modeElimTag: '¡No quedes último!',
    modeFreeDesc: '🧗 Escalada clásica sin barra de vida · Checkpoints en cada bandera.',
    modeSurvDesc: '❤️ Barra de 100 HP · Monstruos dañan · Recoge corazones y revive en banderas.',
    modeHardDesc: '💀 1 solo golpe te regresa a tu última bandera checkpoint, sin curaciones.',
    modeLavaDesc: '🌋 La lava sube desde el suelo: si te toca brincas y pierdes vida. ¡Sube hasta el último sobreviviente!',
    modeWaterDesc: '🌊 El nivel se inunda: bajo el agua nadas y gastas Oxígeno. ¡Toma burbujas O₂ o sal a la superficie para no ahogarte!',
    modeBossDesc: '🐉 Un colosal Leviatán del Abismo asciende rugiendo y escupiendo llamas. ¡No dejes que te devore!',
    modeDarkDesc: '🔦 Todo el mapa está a oscuras salvo el haz de luz de tu casco y el brillo de estrellas y trampas.',
    modeStormDesc: '🌪️ Oleadas de tormenta reducen tu visión, ráfagas huracanadas te empujan y una niebla tóxica sube desde abajo.',
    modeElimDesc: '⏳ El jugador más abajo tiene 20s para alcanzar al siguiente o queda eliminado (hasta 8 en sala).',
    goMaxHeight: '📏 TU ALTURA',
    goYourTime: '⏱️ TU TIEMPO',
    btnPlayAgain: 'JUGAR DE NUEVO',
    specTag: '👻 ESPECTANDO',
    lobbyContactTitle: '🤝 Contacto entre jugadores',
    lobbyContactDesc: 'Rebote en la cabeza y empujón suave estilo Mario',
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
    rankingTitle: 'RANKING',
    rankTabGlobal: 'GLOBAL',
    rankTabFriends: 'AMIGOS',
    rankingSub: 'Solo cuentas registradas compiten en el Ranking Global.',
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
    roomCodeLabel: 'SALA:',
    btnCopyLink: 'COPIAR ENLACE',
    btnLeaveRoom: 'SALIR DE SALA',
    emotesLabel: 'EMOTES (1-4):',
    btnCreateRoom: 'CREAR SALA PRIVADA',
    btnPublicRoom: 'SALA PÚBLICA (GLOBAL)',
    btnJoin: 'UNIRSE',
    shopRibbon: '🛒 TIENDA COSMÉTICA · CERO PAY-TO-WIN 🛒',
    shopTitle: 'TIENDA DE ESTRELLAS',
    shopFilterAll: 'Todo',
    shopFilterOwned: 'En propiedad',
    shopFilterUnowned: 'Por comprar',
    profileIconLabel: '🖼️ ÍCONO:',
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
    hudAltUpper: 'HEIGHT',
    hudFalls: 'Falls',
    hudFallsUpper: 'FALLS',
    hudStars: 'Stars',
    starsUpper: 'STARS',
    hudTime: 'Time',
    hudTimeUpper: 'TIME',
    recordPrefix: 'Best',
    recordUpper: 'BEST',
    btnMenu: 'MENU',
    btnOnlineShort: 'ONLINE',
    cpLabel: 'CHECKPOINT',
    controlsLabel: 'CONTROLS',
    keysPrefix: 'Keys:',
    btnMainMenu: 'MENU / MODES',
    btnRestartZero: 'RESTART 0M',
    friendsRibbon: '👥 COMMUNITY · SKYWARD 👥',
    friendsModalTitle: 'MY FRIENDS',
    friendsListHeading: '👥 YOUR FRIENDS',
    friendsSub: 'Add friends, see who is playing live, join their room in 1 tap, or remove them anytime.',
    btnGoRooms: 'GO TO ROOMS',
    btnOpenFriends: 'MY FRIENDS',
    btnShop: 'SHOP',
    btnRanking: 'RANKING',
    btnAccount: 'ACCOUNT',
    btnSettings: 'SETTINGS',
    cloudBannerGuest: 'Sign in to save your progress in the cloud',
    accountRibbon: '☁️ CLOUD SAVE · SKYWARD ☁️',
    accountTitle: 'MY ACCOUNT',
    accountSub: 'Save your best height, stars, skins, and friends across any phone or PC.',
    tabLogin: 'SIGN IN',
    tabSignup: 'CREATE ACCOUNT',
    authNameLabel: 'PLAYER NAME',
    authEmailLabel: 'EMAIL ADDRESS',
    authPassLabel: 'PASSWORD (MIN. 6 CHARS)',
    btnLoginSubmit: 'SIGN IN TO ACCOUNT',
    btnSignupSubmit: 'CREATE ACCOUNT & SAVE',
    statBest: '🏆 BEST',
    statStars: '⭐ STARS',
    statSkins: '🎨 SKINS',
    statFriends: '👥 FRIENDS',
    btnSyncNow: 'SYNC NOW',
    btnLogout: 'SIGN OUT',
    btnMultiplayer: 'MULTIPLAYER',
    btnStart: 'START CLIMB',
    btnResume: 'RESUME',
    btnRestartShort: '0M',
    btnModes: 'MODES',
    selectModeLabel: 'CHOOSE GAME MODE:',
    modeFreeTitle: 'FREE CLIMB',
    modeFreeTag: 'Classic endless',
    modeSurvTitle: 'SURVIVAL',
    modeSurvTag: 'HP + Heals',
    modeHardTitle: 'HARDCORE',
    modeHardTag: '1-hit challenge',
    modeLavaTitle: 'FLOOR IS LAVA',
    modeLavaTag: 'Climb or burn!',
    modeWaterTitle: 'FLOOD DIVE',
    modeWaterTag: 'Swim + Oxygen',
    modeBossTitle: 'ABYSS BOSS',
    modeBossTag: 'Outrun the beast!',
    modeDarkTitle: 'BLACKOUT',
    modeDarkTag: 'Flashlight only',
    modeStormTitle: 'TOXIC STORM',
    modeStormTag: 'Fog + Gale gusts',
    modeElimTitle: 'ELIMINATION',
    modeElimTag: 'Don’t be last!',
    modeFreeDesc: '🧗 Classic endless climb with no HP bar · Checkpoints at every flag.',
    modeSurvDesc: '❤️ 100 HP bar · Monsters deal damage · Collect hearts and respawn at flags.',
    modeHardDesc: '💀 One hit sends you back to your last checkpoint flag, with zero heals.',
    modeLavaDesc: '🌋 Molten lava rises from below: touching it launches you up and hurts HP. Last climber standing wins!',
    modeWaterDesc: '🌊 Rising floodwaters! Swim underwater using your Oxygen bar — grab O₂ bubbles or surface to breathe!',
    modeBossDesc: '🐉 A giant Abyss Leviathan rises from below, roaring and spitting fireballs. Last survivor wins!',
    modeDarkDesc: '🔦 Pitch-black tower lit only by your helmet flashlight cone and glowing traps & stars.',
    modeStormDesc: '🌪️ Pulsing sandstorm waves limit visibility, gale gusts push you sideways, and toxic fog rises below!',
    modeElimDesc: '⏳ Lowest climber gets a 20s countdown to catch up or get eliminated (up to 8 players per room).',
    goMaxHeight: '📏 YOUR HEIGHT',
    goYourTime: '⏱️ YOUR TIME',
    btnPlayAgain: 'PLAY AGAIN',
    specTag: '👻 SPECTATING',
    lobbyContactTitle: '🤝 Player Contact',
    lobbyContactDesc: 'Head-bounce & elastic side boing (zero damage)',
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
    rankingTitle: 'RANKING',
    rankTabGlobal: 'GLOBAL',
    rankTabFriends: 'FRIENDS',
    rankingSub: 'Only registered accounts appear on the Global Leaderboard.',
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
    roomCodeLabel: 'ROOM:',
    btnCopyLink: 'COPY LINK',
    btnLeaveRoom: 'LEAVE ROOM',
    emotesLabel: 'EMOTES (1-4):',
    btnCreateRoom: 'CREATE PRIVATE ROOM',
    btnPublicRoom: 'PUBLIC ROOM (GLOBAL)',
    btnJoin: 'JOIN',
    shopRibbon: '🛒 COSMETIC SHOP · ZERO PAY-TO-WIN 🛒',
    shopTitle: 'STAR SHOP',
    shopFilterAll: 'All',
    shopFilterOwned: 'Owned',
    shopFilterUnowned: 'To buy',
    profileIconLabel: '🖼️ ICON:',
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

// Elementos del HUD (Barra Superior Delgada + HUD Flotante en Partida)
const elAlt = document.getElementById('hud-alt');
const elBest = document.getElementById('hud-best');
const elFalls = document.getElementById('hud-falls');
const elCores = document.getElementById('hud-cores');
const elTime = document.getElementById('hud-time');
const elSector = document.getElementById('hud-sector');

const btnLogoHome = document.getElementById('btn-logo-home');
const btnTopMenu = document.getElementById('btn-top-menu');
const btnFriendsTop = document.getElementById('btn-friends-top');
const btnShopTop = document.getElementById('btn-shop-top');
const btnRankingTop = document.getElementById('btn-ranking-top');
const btnTopRecord = document.getElementById('btn-top-record');
const btnTopStars = document.getElementById('btn-top-stars');

const ingameHud = document.getElementById('ingame-hud');
const igRoomPill = document.getElementById('ig-room-pill');
const igRoomText = document.getElementById('ig-room-text');
const btnIgRoomOpen = document.getElementById('btn-ig-room-open');
const btnIgLeaveRoom = document.getElementById('btn-ig-leave-room');
const igAvatarIcon = document.getElementById('ig-avatar-icon');
const igPlayerName = document.getElementById('ig-player-name');
const igModeIcon = document.getElementById('ig-mode-icon');
const igHpFill = document.getElementById('ig-hp-fill');
const igHpText = document.getElementById('ig-hp-text');
const igCheckpointPill = document.getElementById('ig-checkpoint-pill');
const igCpMeters = document.getElementById('ig-cp-meters');
const igGoalFill = document.getElementById('ig-goal-fill');
const igGoalText = document.getElementById('ig-goal-text');
const igBestText = document.getElementById('ig-best-text');
const igStarsVal = document.getElementById('ig-stars-val');
const btnIgFullscreen = document.getElementById('btn-ig-fullscreen');
const btnIgPause = document.getElementById('btn-ig-pause');
const touchEmoteBar = document.getElementById('touch-emote-bar');
const btnTouchEmoteToggle = document.getElementById('btn-touch-emote-toggle');
const touchEmoteDrawer = document.getElementById('touch-emote-drawer');
const btnShareInvite = document.getElementById('btn-share-invite');
const spectatorBar = document.getElementById('spectator-bar');
const btnSpecPrev = document.getElementById('btn-spec-prev');
const btnSpecNext = document.getElementById('btn-spec-next');
const specTargetName = document.getElementById('spec-target-name');
const specTargetMeta = document.getElementById('spec-target-meta');

const overlayTitle = document.getElementById('overlay-title');
const overlayVictoryStage = document.getElementById('overlay-victory-stage');
const victoryStageRibbon = document.getElementById('victory-stage-ribbon');
const victoryStageTitle = document.getElementById('victory-stage-title');
const victoryStageCanvas = document.getElementById('victory-stage-canvas');
const victoryFxBadge = document.getElementById('victory-fx-badge');
const victoryProgressFill = document.getElementById('victory-progress-fill');
const btnVictorySkip = document.getElementById('btn-victory-skip');
let victoryStageState = null; // { startMs, durationMs, opts, onDone, rafId }
const overlayGameover = document.getElementById('overlay-gameover');
const gameoverRibbon = document.getElementById('gameover-ribbon');
const gameoverTitle = document.getElementById('gameover-title');
const gameoverSub = document.getElementById('gameover-sub');
const gameoverStandings = document.getElementById('gameover-standings');
const gameoverStarsEarned = document.getElementById('gameover-stars-earned');
const gameoverSoloStats = document.getElementById('gameover-solo-stats');
const gameoverGuestWait = document.getElementById('gameover-guest-wait');
const goStatMeters = document.getElementById('go-stat-meters');
const goStatTime = document.getElementById('go-stat-time');
const goStatStars = document.getElementById('go-stat-stars');
const btnGameoverRetry = document.getElementById('btn-gameover-retry');
const btnGameoverDouble = document.getElementById('btn-gameover-double');
const btnGameoverMenu = document.getElementById('btn-gameover-menu');
const btnShopQuickAd = document.getElementById('btn-shop-quick-ad');
const btnShopVipTab = document.getElementById('btn-shop-vip-tab');
const overlayPause = document.getElementById('overlay-pause');
const overlayFriends = document.getElementById('overlay-friends');
const overlayRanking = document.getElementById('overlay-ranking');
const overlayOnline = document.getElementById('overlay-online');
const overlayShop = document.getElementById('overlay-shop');
const overlayAccount = document.getElementById('overlay-account');
const overlaySettings = document.getElementById('overlay-settings');

const inputPlayerName = document.getElementById('input-player-name');
const btnSaveName = document.getElementById('btn-save-name');
const rankingTbody = document.getElementById('ranking-tbody');
const tabRankingGlobal = document.getElementById('tab-ranking-global');
const tabRankingFriends = document.getElementById('tab-ranking-friends');
const rankingFooterNote = document.getElementById('ranking-footer-note');
let rankingTab = 'global'; // 'global' | 'friends'
let cloudLeaderboard = [];
let cloudLeaderboardLoaded = false;

// Elementos Online y Lobby de Sala (Líder, Listo, Miembros y Salida Sincronizada)
const onlineModalTitle = document.getElementById('online-modal-title');
const onlineStatusText = document.getElementById('online-status-text');
const onlineRoomActive = document.getElementById('online-room-active');
const onlineJoinBox = document.getElementById('online-join-box');
const onlineRoomCode = document.getElementById('online-room-code');
const onlineRoomCapacity = document.getElementById('online-room-capacity');
const onlineRoomPlayers = document.getElementById('online-room-players');
const onlineFeedback = document.getElementById('online-feedback');
const lobbyModeCaption = document.getElementById('lobby-mode-caption');
const lobbyModePills = document.getElementById('lobby-mode-pills');
const lobbyModeDots = document.getElementById('lobby-mode-dots');
const btnLobbyModePrev = document.getElementById('btn-lobby-mode-prev');
const btnLobbyModeNext = document.getElementById('btn-lobby-mode-next');
const btnLobbyContact = document.getElementById('btn-lobby-contact');
const lobbyContactState = document.getElementById('lobby-contact-state');
const lobbyMembersCaption = document.getElementById('lobby-members-caption');
const overlayConfirm = document.getElementById('overlay-confirm');
const confirmRibbon = document.getElementById('confirm-ribbon');
const confirmTitle = document.getElementById('confirm-title');
const confirmPreviewWrap = document.getElementById('confirm-preview-wrap');
const confirmPreviewCanvas = document.getElementById('confirm-preview-canvas');
const confirmMessage = document.getElementById('confirm-message');
const btnConfirmYes = document.getElementById('btn-confirm-yes');
const btnConfirmNo = document.getElementById('btn-confirm-no');
let pendingConfirmAction = null;
let confirmPreviewRaf = null;
const btnLobbyStart = document.getElementById('btn-lobby-start');
const btnLobbyReady = document.getElementById('btn-lobby-ready');
const btnLobbyReturn = document.getElementById('btn-lobby-return');
const lobbyWaitHint = document.getElementById('lobby-wait-hint');
const inputRoomCode = document.getElementById('input-room-code');
const btnOnline = document.getElementById('btn-online');
const btnOpenOnlineTitle = document.getElementById('btn-open-online-title');
const btnCreateRoom = document.getElementById('btn-create-room');
const btnJoinGlobal = document.getElementById('btn-join-global');
const btnJoinRoom = document.getElementById('btn-join-room');
const btnCopyInvite = document.getElementById('btn-copy-invite');
const btnLeaveRoom = document.getElementById('btn-leave-room');
const btnCloseOnline = document.getElementById('btn-close-online');
const btnOnlineToFriends = document.getElementById('btn-online-to-friends');
const btnFriendsToRooms = document.getElementById('btn-friends-to-rooms');
const btnCloseFriends = document.getElementById('btn-close-friends');
const btnOpenFriendsPause = document.getElementById('btn-open-friends-pause');
const friendsCountEl = document.getElementById('friends-count');
const friendsTotalMeta = document.getElementById('friends-total-meta');
const inputAddFriend = document.getElementById('input-add-friend');
const btnAddFriend = document.getElementById('btn-add-friend');
const friendsFeedback = document.getElementById('friends-feedback');
const friendsListEl = document.getElementById('friends-list');

let friendsPresence = {}; // nameLower -> { online, room, skin, meters }

// Elementos Tienda V3 (8 Categorías en Carrusel, Filtro de Propiedad y Paginación)
const btnOpenShopTitle = document.getElementById('btn-open-shop-title');
const btnCloseShop = document.getElementById('btn-close-shop');
const shopStarsBank = document.getElementById('shop-stars-bank');
const shopFeedback = document.getElementById('shop-feedback');
const shopCatTabs = document.getElementById('shop-cat-tabs');
const btnShopCatPrev = document.getElementById('btn-shop-cat-prev');
const btnShopCatNext = document.getElementById('btn-shop-cat-next');
const shopCatDots = document.getElementById('shop-cat-dots');
const shopFilterBar = document.getElementById('shop-filter-bar');
const shopItemsGrid = document.getElementById('shop-items-grid');
const shopPager = document.getElementById('shop-pager');
const btnShopPrev = document.getElementById('btn-shop-prev');
const btnShopNext = document.getElementById('btn-shop-next');
const shopPageInfo = document.getElementById('shop-page-info');
let shopCategory = 'skins';
let shopFilter = 'all'; // 'all' | 'owned' | 'unowned'
let shopPage = 1;
const SHOP_PAGE_SIZE = 8;

// Elementos Pausa (100 Consejos Aleatorios) y Selector de Ícono de Perfil
const pauseTipBadge = document.getElementById('pause-tip-badge');
const pauseTipText = document.getElementById('pause-tip-text');
const btnNextTip = document.getElementById('btn-next-tip');
const profileIconPicker = document.getElementById('profile-icon-picker');

// Elementos Cuenta en la Nube (Supabase)
const btnAccount = document.getElementById('btn-account');
const btnCloseAccount = document.getElementById('btn-close-account');
const accountLoggedOut = document.getElementById('account-logged-out');
const accountLoggedIn = document.getElementById('account-logged-in');
const tabAuthLogin = document.getElementById('tab-auth-login');
const tabAuthSignup = document.getElementById('tab-auth-signup');
const accountAuthForm = document.getElementById('account-auth-form');
const authNameWrap = document.getElementById('auth-name-wrap');
const inputAuthName = document.getElementById('input-auth-name');
const inputAuthEmail = document.getElementById('input-auth-email');
const inputAuthPassword = document.getElementById('input-auth-password');
const accountFeedback = document.getElementById('account-feedback');
const btnAuthSubmit = document.getElementById('btn-auth-submit');
const accountNameDisplay = document.getElementById('account-name-display');
const accountEmailDisplay = document.getElementById('account-email-display');
const accountSyncStatus = document.getElementById('account-sync-status');
const accountStatBest = document.getElementById('account-stat-best');
const accountStatStars = document.getElementById('account-stat-stars');
const accountStatSkins = document.getElementById('account-stat-skins');
const accountStatFriends = document.getElementById('account-stat-friends');
const accountInFeedback = document.getElementById('account-in-feedback');
const btnCloudSync = document.getElementById('btn-cloud-sync');
const btnAuthLogout = document.getElementById('btn-auth-logout');

let authMode = 'login'; // 'login' | 'signup'
let suppressCloudSync = false;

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

// Botones estándar y Selector de Modos
const btnPlay = document.getElementById('btn-play');
const btnPlayLabel = document.getElementById('btn-play-label');
const btnPlayCpChip = document.getElementById('btn-play-cp-chip');
const modeSelector = document.getElementById('mode-selector');
const modeDotsEl = document.getElementById('mode-dots');
const btnModePrev = document.getElementById('btn-mode-prev');
const btnModeNext = document.getElementById('btn-mode-next');
const modeDescEl = document.getElementById('mode-desc');
const MODE_ORDER = ['free', 'survival', 'hardcore', 'lava', 'water', 'boss', 'darkness', 'storm', 'elimination'];
const btnResume = document.getElementById('btn-resume');
const btnGotoCheckpoint = document.getElementById('btn-goto-checkpoint');
const btnCheckpointLabel = document.getElementById('btn-checkpoint-label');
const btnLeaveRoomPause = document.getElementById('btn-leave-room-pause');
const btnLeaveRoomPauseLabel = document.getElementById('btn-leave-room-pause-label');
const btnChangeModePause = document.getElementById('btn-change-mode-pause');
const pauseModeInfo = document.getElementById('pause-mode-info');
const btnRestartPause = document.getElementById('btn-restart-pause');
const btnOpenRankingTitle = document.getElementById('btn-open-ranking-title');
const btnCloseRanking = document.getElementById('btn-close-ranking');

let game = null;
let monetization = null;
let gameoverDoubleClaimed = false;
let shopCooldownTimer = null;
let activeModal = null; // null | 'ranking' | 'online' | 'friends' | 'shop' | 'account' | 'settings'
let stateBeforeModal = 'title';
let lastKnownHpForHaptics = null;
let lastMobilePlayingFlag = false;

function hapticTap(pattern = 10) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(pattern); } catch {}
  }
}

function syncMobilePlayingChrome() {
  const g = game;
  const isPlayingClean = Boolean(g && g.state === 'playing' && !activeModal);
  const isSpec = Boolean(g && g.eliminated);
  document.body.classList.toggle('is-playing', isPlayingClean);
  document.body.classList.toggle('is-spectating', isSpec);
  if (monetization) {
    monetization.setGameplayActive(isPlayingClean && !isSpec);
  }
  if (isPlayingClean !== lastMobilePlayingFlag) {
    lastMobilePlayingFlag = isPlayingClean;
    requestAnimationFrame(() => renderer.resize());
  }
}

inputPlayerName.value = ranking.getPlayerName();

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

function setFeedback() {}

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

function updateFriendsOnlineBadge() {
  if (!friendsCountEl) return;
  const list = friendsStore.getAll();
  let onlineCount = 0;
  for (const f of list) {
    const pres = friendsPresence[f.name.toLowerCase()];
    if (pres && pres.online) onlineCount += 1;
  }
  friendsCountEl.textContent = String(onlineCount);
  friendsCountEl.classList.toggle('hidden', onlineCount <= 0);
}

function refreshFriendsPresence() {
  const names = friendsStore.getAll().map((f) => f.name);
  updateFriendsOnlineBadge();
  if (names.length > 0 && multiplayer.connected) {
    multiplayer.checkFriends(names);
  }
}

function renderFriendsList() {
  const list = friendsStore.getAll();
  let onlineCount = 0;
  for (const f of list) {
    const pres = friendsPresence[f.name.toLowerCase()];
    if (pres && pres.online) onlineCount += 1;
  }
  updateFriendsOnlineBadge();

  if (friendsTotalMeta) {
    if (currentLang === 'en') {
      friendsTotalMeta.textContent = onlineCount > 0
        ? `Total: ${list.length} · ${onlineCount} online`
        : `Total: ${list.length}`;
    } else {
      friendsTotalMeta.textContent = onlineCount > 0
        ? `Total: ${list.length} · ${onlineCount} en línea`
        : `Total: ${list.length}`;
    }
  }
  if (!friendsListEl) return;

  if (list.length === 0) {
    friendsListEl.innerHTML = `<div class="friends-empty">${
      currentLang === 'en'
        ? 'No friends yet. Add one by name above or tap "+ Friend" inside any Online Room!'
        : 'Aún no tienes amigos agregados. Escribe su nombre arriba o pulsa "+ Amigo" en una Sala.'
    }</div>`;
    return;
  }

  // Mostrar primero los amigos que están en línea
  const sorted = [...list].sort((a, b) => {
    const ao = friendsPresence[a.name.toLowerCase()]?.online ? 1 : 0;
    const bo = friendsPresence[b.name.toLowerCase()]?.online ? 1 : 0;
    return bo - ao;
  });

  const cloudByName = new Map(cloudLeaderboard.map((c) => [c.name.toLowerCase(), c]));

  friendsListEl.innerHTML = sorted.map((f) => {
    const key = f.name.toLowerCase();
    const pres = friendsPresence[key];
    const cloudEntry = cloudByName.get(key);
    const best = Math.max(cloudEntry ? cloudEntry.meters : 0, ranking.getPlayerBest(f.name));
    const isOnline = Boolean(pres && pres.online);
    const inRoom = isOnline && pres.room;
    const stateLabel = inRoom
      ? (currentLang === 'en' ? `🟢 Room ${pres.room}` : `🟢 Sala ${pres.room}`)
      : (isOnline
        ? (currentLang === 'en' ? '🟢 Online' : '🟢 En línea')
        : (currentLang === 'en' ? '⚪ Offline' : '⚪ Desconectado'));
    const bestTag = best > 0 ? `<span class="friend-best-tag">· ${best}m</span>` : '';

    const joinBtn = inRoom
      ? `<button type="button" class="btn-pill pill-green btn-compact" data-join-friend-room="${escapeHtml(pres.room)}">▶ ${currentLang === 'en' ? 'JOIN' : 'UNIR'}</button>`
      : '';

    return `
      <div class="friend-card ${isOnline ? 'is-online' : ''}">
        <div class="friend-inline-row">
          <span class="friend-name-txt">${escapeHtml(f.name)}</span>
          <span class="friend-state-pill ${isOnline ? 'online' : ''}">${stateLabel}</span>
          ${bestTag}
        </div>
        <div class="friend-card-actions">
          ${joinBtn}
          <button type="button" class="btn-delete-friend" data-remove-friend="${escapeHtml(f.name)}" title="${currentLang === 'en' ? 'Remove friend' : 'Eliminar amigo'}" aria-label="${currentLang === 'en' ? 'Remove friend' : 'Eliminar amigo'}">🗑️</button>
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
  updateAccountUi();
  if (typeof updateModeSelectorUi === 'function' && typeof game !== 'undefined' && game) {
    updateModeSelectorUi();
  }
  if (activeModal === 'shop') renderShop();
  if (activeModal === 'ranking') renderRankingTable();
  if (activeModal === 'friends') renderFriendsList();
  game.emitHud();
}

// =============================================================================
// CUENTA EN LA NUBE (SUPABASE AUTH + GUARDADO AUTOMÁTICO)
// =============================================================================
function setAccountFeedback(text, isError = false) {
  if (!accountFeedback) return;
  accountFeedback.textContent = text;
  accountFeedback.classList.toggle('error', isError);
}

function setAccountInFeedback(text, isError = false) {
  if (!accountInFeedback) return;
  accountInFeedback.textContent = text;
  accountInFeedback.classList.toggle('error', isError);
}

function switchAuthMode(mode) {
  authMode = mode === 'signup' ? 'signup' : 'login';
  if (tabAuthLogin) tabAuthLogin.classList.toggle('active', authMode === 'login');
  if (tabAuthSignup) tabAuthSignup.classList.toggle('active', authMode === 'signup');
  if (authNameWrap) authNameWrap.classList.toggle('hidden', authMode !== 'signup');
  if (inputAuthPassword) {
    inputAuthPassword.autocomplete = authMode === 'signup' ? 'new-password' : 'current-password';
  }
  if (btnAuthSubmit) {
    btnAuthSubmit.innerHTML = authMode === 'signup'
      ? `✨ <span>${t('btnSignupSubmit')}</span>`
      : `🔑 <span>${t('btnLoginSubmit')}</span>`;
  }
  if (authMode === 'signup' && inputAuthName && !inputAuthName.value.trim()) {
    inputAuthName.value = ranking.getPlayerName();
  }
  setAccountFeedback('');
}

function buildCloudSnapshot() {
  const entry = ranking.getPlayerEntry();
  const cos = cosmetics.exportState();
  return {
    display_name: ranking.getPlayerName(),
    best_height: entry ? entry.meters : 0,
    best_time: entry ? (entry.time || 0) : 0,
    stars: cos.stars,
    owned_skins: cos.owned_skins,
    equipped_skin: cos.equipped_skin,
    owned_trails: cos.owned_trails,
    equipped_trail: cos.equipped_trail,
    friends: friendsStore.exportNames()
  };
}

function hydrateFromCloudProfile(profile) {
  if (!profile) return;
  suppressCloudSync = true;
  try {
    ranking.applyCloudProfile(profile);
    cosmetics.applyCloudState(profile);
    if (Array.isArray(profile.friends)) {
      friendsStore.replaceFromCloud(profile.friends);
    }
    const name = ranking.getPlayerName();
    inputPlayerName.value = name;
    if (multiplayer && multiplayer.connected) {
      multiplayer.identify(name, cosmetics.getEquippedSkin().id);
    }
    renderFriendsList();
    if (activeModal === 'shop') renderShop();
    if (activeModal === 'ranking') renderRankingTable();
    if (typeof game !== 'undefined' && game) game.emitHud();
  } finally {
    suppressCloudSync = false;
  }
  updateAccountUi();
}

function updateAccountUi() {
  const loggedIn = cloud.isLoggedIn();
  const user = cloud.getUser();

  if (btnAccount) {
    btnAccount.classList.toggle('connected', loggedIn);
    if (loggedIn) {
      const shortName = ranking.getPlayerName().slice(0, 12);
      btnAccount.innerHTML = `☁️ <span>${escapeHtml(shortName)} ✓</span>`;
    } else {
      btnAccount.innerHTML = `👤 <span data-i18n="btnAccount">${t('btnAccount')}</span>`;
    }
  }

  if (accountLoggedOut && accountLoggedIn) {
    accountLoggedOut.classList.toggle('hidden', loggedIn);
    accountLoggedIn.classList.toggle('hidden', !loggedIn);
  }

  if (loggedIn && user) {
    if (accountNameDisplay) accountNameDisplay.textContent = ranking.getPlayerName();
    if (accountEmailDisplay) accountEmailDisplay.textContent = user.email || '';
    const avatarBadge = document.querySelector('.cloud-avatar-badge');
    if (avatarBadge) avatarBadge.textContent = cosmetics.getEquippedIcon().icon || '☁️';
    if (accountStatBest) accountStatBest.textContent = `${ranking.getPlayerBest()}m`;
    if (accountStatStars) accountStatStars.textContent = String(cosmetics.getStars());
    if (accountStatSkins) accountStatSkins.textContent = String(cosmetics.getTotalOwnedCount());
    if (accountStatFriends) accountStatFriends.textContent = String(friendsStore.getAll().length);
  } else {
    switchAuthMode(authMode);
  }
  renderProfileIconPicker();
}

function renderProfileIconPicker() {
  if (!profileIconPicker) return;
  const ownedIcons = cosmetics.getOwnedProfileIcons();
  const eqId = cosmetics.getEquippedIcon().id;
  profileIconPicker.innerHTML = ownedIcons.map((ic) => `
    <button type="button" class="profile-icon-btn ${ic.id === eqId ? 'active' : ''}" data-pick-icon="${ic.id}" title="${escapeHtml(ic.name)}">${ic.icon}</button>
  `).join('');
}

function showRandomPauseTip() {
  if (!pauseTipText) return;
  const tip = getRandomPauseTip(currentLang);
  if (pauseTipBadge) {
    pauseTipBadge.textContent = currentLang === 'en'
      ? `TIP #${tip.num} / ${tip.total}`
      : `CONSEJO #${tip.num} / ${tip.total}`;
  }
  pauseTipText.textContent = tip.text;
}

const cloud = new CloudAccount({
  onAuthChange: () => {
    updateAccountUi();
  },
  onSyncStatus: (state, date) => {
    if (!accountSyncStatus) return;
    if (state === 'syncing') {
      accountSyncStatus.textContent = currentLang === 'en' ? '🔄 Syncing...' : '🔄 Guardando...';
    } else if (state === 'saved') {
      const hh = date ? String(date.getHours()).padStart(2, '0') : '';
      const mm = date ? String(date.getMinutes()).padStart(2, '0') : '';
      accountSyncStatus.textContent = currentLang === 'en'
        ? `☁️ Saved ${hh}:${mm}`
        : `☁️ Guardado ${hh}:${mm}`;
    } else if (state === 'error') {
      accountSyncStatus.textContent = currentLang === 'en' ? '⚠️ Sync retry later' : '⚠️ Reintento luego';
    }
  }
});

function triggerCloudSync() {
  if (suppressCloudSync || !cloud.isLoggedIn()) return;
  cloud.scheduleSync(buildCloudSnapshot, 1200);
}

cosmetics.onChange = triggerCloudSync;
friendsStore.onChange = triggerCloudSync;
ranking.onChange = triggerCloudSync;

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && cloud.isLoggedIn()) {
    cloud.saveProfile(buildCloudSnapshot());
  }
});

function updateOnlineButton() {
  if (!btnOnline) return;
  const inRoom = Boolean(multiplayer.roomCode);
  btnOnline.classList.toggle('in-room', inRoom);
  if (inRoom) {
    btnOnline.innerHTML = `🌐 <span>${t('roomPrefix')}: ${escapeHtml(multiplayer.roomCode)}</span>`;
  } else {
    btnOnline.innerHTML = `🌐 <span data-i18n="btnOnlineShort">${t('onlineLabel')}</span>`;
  }
  if (igRoomPill && igRoomText) {
    igRoomPill.classList.toggle('hidden', !inRoom);
    if (inRoom) {
      const count = 1 + (multiplayer.remotePlayers ? multiplayer.remotePlayers.size : 0);
      const maxP = multiplayer.maxPlayers || 8;
      igRoomText.textContent = `${t('roomPrefix')} ${multiplayer.roomCode} (${count}/${maxP})`;
    }
  }
  if (onlineRoomCapacity && inRoom) {
    const count = 1 + (multiplayer.remotePlayers ? multiplayer.remotePlayers.size : 0);
    onlineRoomCapacity.textContent = `${count} / ${multiplayer.maxPlayers || 8}`;
  }
}

let lastConnectedRoomCode = null;
let roomPausedBy = '';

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
  onRoomChange: ({ roomCode, roomMode, roomContact, roomStatus, isHost, localReady, maxPlayers, players }) => {
    const enteredNewRoom = Boolean(roomCode) && roomCode !== lastConnectedRoomCode;
    lastConnectedRoomCode = roomCode || null;

    if (roomCode) {
      onlineRoomActive.classList.remove('hidden');
      if (onlineJoinBox) onlineJoinBox.classList.add('hidden');
      if (onlineModalTitle) {
        onlineModalTitle.textContent = currentLang === 'en' ? 'ROOM LOBBY' : 'LOBBY DE SALA';
      }
      onlineRoomCode.textContent = roomCode;

      const totalMembers = 1 + players.length;
      if (onlineRoomCapacity) {
        onlineRoomCapacity.textContent = `${totalMembers} / ${maxPlayers || 8}`;
      }
      if (lobbyMembersCaption) {
        lobbyMembersCaption.textContent = currentLang === 'en'
          ? `👥 LOBBY MEMBERS (${totalMembers}/${maxPlayers || 8}):`
          : `👥 MIEMBROS EN LA LOBBY (${totalMembers}/${maxPlayers || 8}):`;
      }

      // Carrusel de modo dentro de la Lobby (solo el 👑 Líder puede cambiarlo — incluso en pausa/partida pide confirmación!)
      const activeMode = roomMode || (typeof game !== 'undefined' && game ? game.gameMode : 'free');
      if (lobbyModeCaption) {
        lobbyModeCaption.textContent = isHost
          ? (currentLang === 'en' ? '🎮 ROOM MODE (👑 YOU ARE THE LEADER — PICK MODE):' : '🎮 MODO DE LA SALA (👑 ERES EL LÍDER — ELIGE EL MODO):')
          : (currentLang === 'en' ? '🎮 ROOM MODE (👑 CHOSEN BY LEADER):' : '🎮 MODO DE LA SALA (👑 ELEGIDO POR EL LÍDER):');
      }
      if (btnLobbyModePrev) btnLobbyModePrev.disabled = !isHost;
      if (btnLobbyModeNext) btnLobbyModeNext.disabled = !isHost;
      if (lobbyModePills) {
        let activePill = null;
        lobbyModePills.querySelectorAll('[data-lobby-mode]').forEach((btn) => {
          const isAct = btn.dataset.lobbyMode === activeMode;
          btn.classList.toggle('active', isAct);
          btn.disabled = !isHost;
          if (isAct) activePill = btn;
        });
        if (activePill) {
          activePill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
      }
      if (lobbyModeDots) {
        lobbyModeDots.querySelectorAll('[data-lobby-dot]').forEach((dot) => {
          dot.classList.toggle('active', dot.dataset.lobbyDot === activeMode);
        });
      }
      if (btnLobbyContact) {
        const isOn = Boolean(roomContact);
        btnLobbyContact.disabled = !isHost || roomStatus === 'playing';
        btnLobbyContact.classList.toggle('is-on', isOn);
        btnLobbyContact.setAttribute('aria-checked', isOn ? 'true' : 'false');
        if (lobbyContactState) {
          lobbyContactState.textContent = isOn ? 'ON' : 'OFF';
          lobbyContactState.classList.toggle('is-on', isOn);
        }
      }

      // Sincronizar el modo local con el modo elegido por el líder de la sala
      if (roomMode && MODE_ORDER.includes(roomMode) && typeof game !== 'undefined' && game && game.gameMode !== roomMode) {
        game.setGameMode(roomMode);
      }

      // Lista de miembros con ícono de skin, 👑 LÍDER y ✅ LISTO / ⏳ Esperando
      const youTag = currentLang === 'en' ? 'YOU' : 'TÚ';
      const leaderLabel = currentLang === 'en' ? '👑 LEADER' : '👑 LÍDER';
      const readyLabel = roomStatus === 'playing'
        ? (currentLang === 'en' ? '🎮 Playing' : '🎮 Jugando')
        : (currentLang === 'en' ? '✅ READY' : '✅ LISTO');
      const waitLabel = currentLang === 'en' ? '⏳ Waiting' : '⏳ Esperando';

      const mySkinIcon = cosmetics.getEquippedIcon().icon || cosmetics.getEquippedSkin().icon || '🧭';
      const myReady = isHost ? true : Boolean(localReady);
      const allMembersHtml = [];

      allMembersHtml.push(`
        <div class="lobby-member-row is-me">
          <div class="lobby-member-left">
            <span class="lobby-member-icon">${mySkinIcon}</span>
            <span>${escapeHtml(ranking.getPlayerName())} (${youTag})</span>
            ${isHost ? `<span class="lobby-leader-badge">${leaderLabel}</span>` : ''}
          </div>
          <div class="lobby-member-right">
            <span class="lobby-status-pill ${myReady ? 'ready' : 'waiting'}">${myReady ? readyLabel : waitLabel}</span>
          </div>
        </div>
      `);

      let readyCount = myReady ? 1 : 0;
      for (const p of players) {
        const pReady = p.isHost ? true : Boolean(p.ready);
        if (pReady) readyCount += 1;
        const pSkinIcon = (p.icon && p.icon !== 'compass')
          ? (getProfileIconById(p.icon).icon || '🧭')
          : ((getSkinById(p.skin || 'classic') || {}).icon || '🧭');
        const already = friendsStore.has(p.name);
        const addBtn = already
          ? ''
          : `<button type="button" class="btn-chip-add" data-quick-add-friend="${escapeHtml(p.name)}">+ ${currentLang === 'en' ? 'Friend' : 'Amigo'}</button>`;
        allMembersHtml.push(`
          <div class="lobby-member-row">
            <div class="lobby-member-left">
              <span class="lobby-member-icon">${pSkinIcon}</span>
              <span>${escapeHtml(p.name)}</span>
              ${p.isHost ? `<span class="lobby-leader-badge">${leaderLabel}</span>` : ''}
            </div>
            <div class="lobby-member-right">
              ${addBtn}
              <span class="lobby-status-pill ${pReady ? 'ready' : 'waiting'}">${pReady ? readyLabel : waitLabel}</span>
            </div>
          </div>
        `);
      }
      onlineRoomPlayers.innerHTML = allMembersHtml.join('');

      // Controles de la Lobby: Líder inicia para todos; invitados pulsan LISTO!
      const allReady = readyCount === totalMembers;
      const isPlaying = roomStatus === 'playing';
      if (btnLobbyStart) {
        btnLobbyStart.classList.toggle('hidden', !isHost || isPlaying);
        btnLobbyStart.disabled = !allReady;
        btnLobbyStart.textContent = allReady
          ? (currentLang === 'en' ? `🚀 START MATCH FOR EVERYONE (${readyCount}/${totalMembers})` : `🚀 INICIAR PARTIDA PARA TODOS (${readyCount}/${totalMembers})`)
          : (currentLang === 'en' ? `⏳ WAITING FOR READY (${readyCount}/${totalMembers})` : `⏳ ESPERANDO LISTOS (${readyCount}/${totalMembers})`);
      }
      if (btnLobbyReady) {
        btnLobbyReady.classList.toggle('hidden', isHost || isPlaying);
        btnLobbyReady.classList.toggle('is-ready-active', Boolean(localReady));
        btnLobbyReady.textContent = localReady
          ? (currentLang === 'en' ? '✓ READY! (Tap to cancel)' : '✓ ¡LISTO! (Toca para cancelar)')
          : (currentLang === 'en' ? '✅ I AM READY!' : '✅ ¡ESTOY LISTO!');
      }
      if (btnLobbyReturn) {
        btnLobbyReturn.classList.toggle('hidden', !isHost || !isPlaying);
      }
      if (lobbyWaitHint) {
        if (isPlaying) {
          lobbyWaitHint.textContent = currentLang === 'en'
            ? '🔥 Match in progress! Tap "Back to game" to view.'
            : '🔥 ¡Partida en curso! Pulsa "Volver al juego" para verla.';
        } else if (isHost) {
          lobbyWaitHint.textContent = allReady
            ? (currentLang === 'en' ? 'Everyone is ready! Tap Start for a 3-2-1 synchronized launch.' : '¡Todos listos! Pulsa Iniciar para salir todos a la vez (3-2-1).')
            : (currentLang === 'en' ? 'Wait until every player in the lobby taps Ready.' : 'Espera a que todos los miembros de la sala pulsen "¡Estoy listo!".');
        } else {
          lobbyWaitHint.textContent = localReady
            ? (currentLang === 'en' ? 'Waiting for the 👑 Leader to start the match...' : 'Esperando a que el 👑 Líder inicie la partida para todos...')
            : (currentLang === 'en' ? 'Tap "I AM READY" so the 👑 Leader can launch the match!' : '¡Pulsa "✅ ¡ESTOY LISTO!" para que el 👑 Líder pueda iniciar!');
        }
      }

      // Evitar que alguien salga antes de tiempo al juego mientras la Lobby espera el inicio!
      if (btnCloseOnline) {
        btnCloseOnline.classList.toggle('hidden', !isPlaying);
      }

      // Al entrar a una sala ya iniciada en modo Battle Royale -> modo espectador limpio con reloj sincronizado!
      if (enteredNewRoom && typeof game !== 'undefined' && game) {
        if (isPlaying && ['lava', 'water', 'boss', 'storm', 'elimination'].includes(activeMode)) {
          closeModal();
          game.enterLateSpectator(activeMode, multiplayer.goAt);
        } else if (!isPlaying) {
          game.enterMultiplayerRoomReset();
          if (activeModal !== 'online') openModal('online');
        }
      }
    } else {
      onlineRoomActive.classList.add('hidden');
      if (onlineJoinBox) onlineJoinBox.classList.remove('hidden');
      if (onlineModalTitle) onlineModalTitle.textContent = t('onlineTitle');
      if (btnCloseOnline) btnCloseOnline.classList.remove('hidden');
      onlineRoomCode.textContent = '----';
      onlineRoomPlayers.innerHTML = '';
    }
    updateOnlineButton();
    if (monetization) {
      monetization.syncPortalInviteButton(multiplayer.roomCode || null);
    }
    if (typeof updateModeSelectorUi === 'function' && typeof game !== 'undefined' && game) {
      updateModeSelectorUi();
      if (game.state === 'gameover') renderGameOverOverlay();
    }
  },
  onMatchStart: ({ mode, goAt, countdown }) => {
    roomPausedBy = '';
    closeConfirmModal();
    setOnlineFeedback('');
    // Cerrar cualquier modal abierto y arrancar TODOS al mismo milisegundo con reloj del servidor (goAt)!
    if (activeModal) {
      activeModal = null;
      overlayFriends.classList.add('hidden');
      overlayRanking.classList.add('hidden');
      overlayOnline.classList.add('hidden');
      overlayShop.classList.add('hidden');
      overlayAccount.classList.add('hidden');
      overlaySettings.classList.add('hidden');
    }
    if (overlayTitle) overlayTitle.classList.add('hidden');
    if (overlayPause) overlayPause.classList.add('hidden');
    closeVictoryShowcase(false);
    if (overlayGameover) overlayGameover.classList.add('hidden');
    game.startSynchronizedMatch(mode, countdown || 3.2, goAt);
  },
  onReturnLobby: ({ reason, mode } = {}) => {
    roomPausedBy = '';
    closeConfirmModal();
    if (mode && MODE_ORDER.includes(mode)) {
      game.setGameMode(mode);
    }
    game.commitCurrentScore();
    game.state = 'title';
    handleStateChange('title');
    openModal('online');
    const modeLabel = getModeDisplayName(mode || game.gameMode);
    if (reason === 'mode_changed') {
      setOnlineFeedback(currentLang === 'en'
        ? `👑 Leader switched mode to ${modeLabel}! Everyone must tap READY again.`
        : `👑 ¡El líder cambió el modo a ${modeLabel}! Todos deben dar ✅ LISTO de nuevo.`);
    } else {
      setOnlineFeedback(currentLang === 'en'
        ? '👑 Leader returned everyone to the Lobby! Tap READY for the next round.'
        : '👑 ¡El líder regresó a todos a la Lobby! Pulsen ✅ LISTO para la siguiente ronda.');
    }
  },
  onRoomPause: ({ paused, by }) => {
    if (paused) {
      roomPausedBy = by || 'Jugador';
      if (activeModal) {
        activeModal = null;
        overlayFriends.classList.add('hidden');
        overlayRanking.classList.add('hidden');
        overlayOnline.classList.add('hidden');
        overlayShop.classList.add('hidden');
        overlayAccount.classList.add('hidden');
        overlaySettings.classList.add('hidden');
      }
      if (game.state === 'playing' || game.state === 'paused') {
        game.commitCurrentScore();
        game.state = 'paused';
        handleStateChange('paused');
      }
    } else {
      roomPausedBy = '';
      if (activeModal) {
        activeModal = null;
        overlayFriends.classList.add('hidden');
        overlayRanking.classList.add('hidden');
        overlayOnline.classList.add('hidden');
        overlayShop.classList.add('hidden');
        overlayAccount.classList.add('hidden');
        overlaySettings.classList.add('hidden');
      }
      if (game.state === 'paused' || game.state === 'playing') {
        game.state = 'playing';
        handleStateChange('playing');
        game.spawnPopup(
          game.player.x + game.player.w / 2,
          game.player.y - 28,
          currentLang === 'en' ? `▶ Resumed by ${by}!` : `▶ ¡Reanudado por ${by}!`,
          '#27AD3D'
        );
      }
    }
  },
  onPlayerEliminated: ({ id, name }) => {
    if (typeof game !== 'undefined' && game) {
      game.handleRemoteEliminated(id, name);
    }
  },
  onLastSurvivor: ({ name, isMe }) => {
    if (typeof game !== 'undefined' && game && game.state === 'playing') {
      const msg = isMe
        ? (currentLang === 'en' ? '🏆 LAST SURVIVOR! CLIMB AS HIGH AS YOU CAN!' : '🏆 ¡ERES EL ÚLTIMO VIVO! ¡SUBE LO MÁS ALTO!')
        : (currentLang === 'en' ? `🔥 ${name} is the last survivor!` : `🔥 ¡${name} es el último sobreviviente!`);
      game.spawnPopup(game.player.x + game.player.w / 2, game.camera.y - 24, msg, '#F5C23B');
    }
  },
  onMatchOver: (payload) => {
    if (typeof game !== 'undefined' && game) {
      game.handleServerMatchOver(payload);
    }
  },
  onPlayerBumped: (payload) => {
    if (typeof game !== 'undefined' && game) {
      game.applyIncomingPlayerBump(payload);
    }
  },
  onRoomError: (errMsg) => {
    setOnlineFeedback(errMsg, true);
  },
  onFriendsPresence: (presence) => {
    friendsPresence = presence || {};
    updateFriendsOnlineBadge();
    if (activeModal === 'friends') {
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
// TIENDA DE ESTRELLAS V2 (6 CATEGORÍAS, RAREZAS, FILTRO Y PAGINACIÓN)
// =============================================================================
function getShopItemSwatch(catId, item) {
  if (catId === 'skins') {
    return `background:linear-gradient(135deg, ${item.tunic} 55%, ${item.scarf} 55%);`;
  }
  if (catId === 'shirts' || catId === 'backpacks') {
    const c1 = item.c1 || '#E5DCC5';
    const c2 = item.c2 || '#C9B996';
    return `background:linear-gradient(135deg, ${c1} 58%, ${c2} 58%);`;
  }
  if (catId === 'trails' || catId === 'victories') {
    const cols = item.colors && item.colors.length > 0 ? item.colors : ['#EAE2CF', '#D2C4A3'];
    return `background:${cols.length > 1 ? `linear-gradient(135deg, ${cols.join(', ')})` : cols[0]};`;
  }
  if (catId === 'boots') {
    const c1 = item.color || '#E5DCC5';
    const c2 = item.trim || '#B8A682';
    return `background:linear-gradient(135deg, ${c1} 60%, ${c2} 60%);`;
  }
  if (catId === 'hats') {
    return `background:${item.swatch || '#E8F4FF'};`;
  }
  return `background:${item.bg || '#FFF8E0'};`;
}

function getShopThemeBadge(item) {
  const th = item.theme || item.holiday;
  if (th === 'xmas') return '<span class="shop-holiday-badge" title="Navidad">🎄</span>';
  if (th === 'halloween') return '<span class="shop-holiday-badge" title="Halloween">🎃</span>';
  if (th === 'games') return '<span class="shop-holiday-badge" title="Juegos">🎮</span>';
  if (th === 'movies') return '<span class="shop-holiday-badge" title="Películas">🎬</span>';
  return '';
}

function setShopCategory(catId, scrollTab = true) {
  if (!ALL_SHOP_CATEGORIES.some((c) => c.id === catId)) return;
  shopCategory = catId;
  shopPage = 1;
  setShopFeedback('');
  renderShop(scrollTab);
}

function updateQuickAdHeaderButtons() {
  const cd = monetization ? monetization.getQuickCooldownLeftSec() : 0;
  if (btnShopQuickAd) {
    btnShopQuickAd.disabled = cd > 0;
    btnShopQuickAd.textContent = cd > 0
      ? `⏳ ${cd}s`
      : (currentLang === 'en' ? '🎬 +75 ⭐ FREE' : '🎬 +75 ⭐ GRATIS');
  }
  if (btnShopVipTab) {
    const isVip = cosmetics.isVipFounder();
    btnShopVipTab.classList.toggle('is-vip-owned', isVip);
    btnShopVipTab.textContent = isVip
      ? (currentLang === 'en' ? '👑 VIP ACTIVE' : '👑 VIP ACTIVO')
      : (currentLang === 'en' ? '👑 VIP / +⭐' : '👑 VIP / +⭐');
  }
}

function renderShopPacksSection() {
  const isPortal = monetization ? monetization.isPortalHost() : false;
  const cd = monetization ? monetization.getQuickCooldownLeftSec() : 0;
  const isVip = cosmetics.isVipFounder();

  const cardsHtml = REWARD_PACKS.map((pack) => {
    const rar = getRarityInfo(pack.rarity);
    const title = currentLang === 'en' ? pack.titleEn : pack.titleEs;
    const desc = currentLang === 'en' ? pack.descEn : pack.descEs;
    const badge = currentLang === 'en' ? pack.badgeEn : pack.badgeEs;
    const watched = monetization ? monetization.getPackAdProgress(pack.id) : 0;
    const total = pack.adsRequired || 1;
    const pct = pack.isVip && isVip ? 100 : Math.min(100, (watched / total) * 100);

    let btnText = '';
    let disabled = false;
    if (pack.isVip && isVip) {
      btnText = currentLang === 'en' ? '✅ VIP FOUNDER UNLOCKED' : '✅ ¡PACK VIP DESBLOQUEADO!';
      disabled = true;
    } else if (pack.id === 'quick_75' && cd > 0) {
      btnText = currentLang === 'en' ? `⏳ Ready in ${cd}s` : `⏳ Disponible en ${cd}s`;
      disabled = true;
    } else if (total <= 1) {
      btnText = currentLang === 'en' ? `🎬 Watch Ad → +${pack.stars} ⭐` : `🎬 Ver Video → +${pack.stars} ⭐`;
    } else {
      const rem = Math.max(1, total - watched);
      btnText = currentLang === 'en'
        ? `🎬 Watch Ad (${watched}/${total}) · ${rem} left`
        : `🎬 Ver Video (${watched}/${total}) · Faltan ${rem}`;
    }

    const perksHtml = Array.isArray(pack.bonusItems) && pack.bonusItems.length > 0
      ? `<div class="pack-perks-list">${pack.bonusItems.map((b) => `<span class="pack-perk-chip">${escapeHtml(currentLang === 'en' ? b.labelEn : b.labelEs)}</span>`).join('')}</div>`
      : '';

    const progressHtml = total > 1
      ? `
        <div class="pack-progress-wrap">
          <div class="pack-progress-bar"><div class="pack-progress-fill" style="width:${pct.toFixed(1)}%"></div></div>
          <span class="pack-progress-label">${pack.isVip && isVip ? `${total}/${total} ✓` : `${watched}/${total} 🎬`}</span>
        </div>
      `
      : '';

    const webLink = !isPortal && OPTIONAL_WEB_CHECKOUT_LINKS[pack.id] ? OPTIONAL_WEB_CHECKOUT_LINKS[pack.id] : '';
    const webBuyBtn = (webLink && !(pack.isVip && isVip))
      ? `<button type="button" class="pack-buy-web-btn" data-pack-web="${pack.id}">💳 ${pack.webPriceUsd}</button>`
      : '';

    return `
      <div class="pack-card ${pack.isVip ? 'is-vip-card' : ''}">
        <div class="pack-card-top">
          <div class="pack-icon-box">${pack.icon}</div>
          <div class="pack-title-col">
            <span class="pack-badge" style="background:${rar.bg};color:${rar.color};border:1px solid ${rar.border};">${escapeHtml(badge)}</span>
            <div class="pack-title">${escapeHtml(title)}</div>
          </div>
        </div>
        <div class="pack-desc">${escapeHtml(desc)}</div>
        ${perksHtml}
        ${progressHtml}
        <div class="pack-actions-row">
          <button type="button" class="pack-claim-btn ${pack.isVip ? 'is-vip-btn' : ''} ${disabled ? 'is-owned' : ''}" data-pack-watch="${pack.id}" ${disabled ? 'disabled' : ''}>${btnText}</button>
          ${webBuyBtn}
        </div>
      </div>
    `;
  }).join('');

  shopItemsGrid.className = 'shop-packs-grid';
  shopItemsGrid.innerHTML = cardsHtml;
  if (shopPager) shopPager.classList.add('hidden');
}

function renderShop(scrollActiveCat = false) {
  if (!shopItemsGrid) return;
  shopStarsBank.textContent = `⭐ ${cosmetics.getStars()}`;
  updateQuickAdHeaderButtons();

  if (shopCatTabs) {
    shopCatTabs.innerHTML = ALL_SHOP_CATEGORIES.map((c) => {
      const label = currentLang === 'en' ? c.labelEn : c.labelEs;
      return `
        <button type="button" class="shop-cat-btn ${c.id === shopCategory ? 'active' : ''}" data-shop-cat="${c.id}">
          <span class="cat-ico">${c.icon}</span>
          <span>${label}</span>
        </button>
      `;
    }).join('');
    if (scrollActiveCat) {
      const activeBtn = shopCatTabs.querySelector('.shop-cat-btn.active');
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }
  if (shopCatDots) {
    shopCatDots.innerHTML = ALL_SHOP_CATEGORIES.map((c) => `
      <button type="button" class="shop-cat-dot ${c.id === shopCategory ? 'active' : ''}" data-shop-dot="${c.id}" aria-label="${c.labelEs}"></button>
    `).join('');
  }

  if (shopFilterBar) {
    shopFilterBar.classList.toggle('hidden', shopCategory === 'packs');
    shopFilterBar.querySelectorAll('[data-shop-filter]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.shopFilter === shopFilter);
    });
  }

  if (shopCategory === 'packs') {
    renderShopPacksSection();
    return;
  }

  shopItemsGrid.className = 'shop-grid shop-grid-v2';
  const catObj = SHOP_CATEGORIES.find((c) => c.id === shopCategory) || SHOP_CATEGORIES[0];
  const eqId = cosmetics.getEquippedId(shopCategory);
  const filtered = catObj.items.filter((item) => {
    const owned = cosmetics.isOwned(shopCategory, item.id);
    if (shopFilter === 'owned') return owned;
    if (shopFilter === 'unowned') return !owned;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / SHOP_PAGE_SIZE));
  if (shopPage > totalPages) shopPage = totalPages;
  if (shopPage < 1) shopPage = 1;
  const start = (shopPage - 1) * SHOP_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + SHOP_PAGE_SIZE);

  if (pageItems.length === 0) {
    shopItemsGrid.innerHTML = `<div class="shop-empty-msg">${
      shopFilter === 'unowned'
        ? (currentLang === 'en' ? '🎉 You own every item in this category!' : '🎉 ¡Ya tienes todos los artículos de esta categoría!')
        : (currentLang === 'en' ? 'No owned items in this category yet.' : 'Aún no tienes artículos en esta categoría.')
    }</div>`;
  } else {
    shopItemsGrid.innerHTML = pageItems.map((item) => {
      const owned = cosmetics.isOwned(shopCategory, item.id);
      const equipped = eqId === item.id;
      const rar = getRarityInfo(item.rarity);
      const rarLabel = currentLang === 'en' ? rar.labelEn : rar.labelEs;
      const priceLabel = equipped ? t('equipped') : (owned ? t('useLabel') : `⭐ ${item.cost}`);
      const swatchStyle = getShopItemSwatch(shopCategory, item);
      const themeBadge = getShopThemeBadge(item);
      return `
        <button type="button" class="shop-card shop-card-v2 rarity-${rar.id} ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}" data-shop-item="${item.id}">
          <span class="shop-rarity-pill" style="background:${rar.bg};color:${rar.color};border:1px solid ${rar.border};">${rarLabel}</span>
          ${themeBadge}
          <div class="shop-swatch" style="${swatchStyle}">${item.icon}</div>
          <div class="shop-card-name">${escapeHtml(item.name)}</div>
          <div class="shop-card-price">${priceLabel}</div>
        </button>
      `;
    }).join('');
  }

  if (shopPager && shopPageInfo) {
    shopPager.classList.toggle('hidden', totalPages <= 1);
    shopPageInfo.textContent = currentLang === 'en'
      ? `Page ${shopPage} / ${totalPages}`
      : `Pág. ${shopPage} / ${totalPages}`;
    if (btnShopPrev) btnShopPrev.disabled = shopPage <= 1;
    if (btnShopNext) btnShopNext.disabled = shopPage >= totalPages;
  }
}

if (shopCatTabs) {
  shopCatTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-shop-cat]');
    if (!btn) return;
    setShopCategory(btn.dataset.shopCat, true);
  });
}
if (btnShopCatPrev) {
  btnShopCatPrev.addEventListener('click', () => {
    const idx = ALL_SHOP_CATEGORIES.findIndex((c) => c.id === shopCategory);
    const prev = ALL_SHOP_CATEGORIES[(idx - 1 + ALL_SHOP_CATEGORIES.length) % ALL_SHOP_CATEGORIES.length];
    setShopCategory(prev.id, true);
  });
}
if (btnShopCatNext) {
  btnShopCatNext.addEventListener('click', () => {
    const idx = ALL_SHOP_CATEGORIES.findIndex((c) => c.id === shopCategory);
    const next = ALL_SHOP_CATEGORIES[(idx + 1) % ALL_SHOP_CATEGORIES.length];
    setShopCategory(next.id, true);
  });
}
if (shopCatDots) {
  shopCatDots.addEventListener('click', (e) => {
    const dot = e.target.closest('[data-shop-dot]');
    if (!dot) return;
    setShopCategory(dot.dataset.shopDot, true);
  });
}
if (shopFilterBar) {
  shopFilterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-shop-filter]');
    if (!btn) return;
    shopFilter = btn.dataset.shopFilter;
    shopPage = 1;
    renderShop();
  });
}
if (btnShopPrev) {
  btnShopPrev.addEventListener('click', () => {
    if (shopPage > 1) { shopPage -= 1; renderShop(); }
  });
}
if (btnShopNext) {
  btnShopNext.addEventListener('click', () => {
    shopPage += 1;
    renderShop();
  });
}
function handlePackAdClaim(packId) {
  if (!monetization) return;
  monetization.watchAdForPack(packId, currentLang, (res) => {
    if (res.completed) {
      if (game && game.sfx) game.sfx.milestone();
      const pName = currentLang === 'en' ? res.pack.titleEn : res.pack.titleEs;
      setShopFeedback(
        currentLang === 'en'
          ? `🎉 Unlocked ${pName}! (+${res.pack.stars} ⭐)`
          : `🎉 ¡Recibiste ${pName}! (+${res.pack.stars} ⭐)`
      );
      renderShop(false);
      renderProfileIconPicker();
      updateAccountUi();
      if (game) game.emitHud();
    } else {
      if (game && game.sfx) game.sfx.pickup();
      setShopFeedback(
        currentLang === 'en'
          ? `🎬 Progress saved: ${res.step}/${res.total} videos watched!`
          : `🎬 ¡Progreso guardado: ${res.step}/${res.total} videos vistos!`
      );
      renderShop(false);
    }
  });
}

if (btnShopQuickAd) {
  btnShopQuickAd.addEventListener('click', () => {
    btnShopQuickAd.blur();
    handlePackAdClaim('quick_75');
  });
}
if (btnShopVipTab) {
  btnShopVipTab.addEventListener('click', () => {
    btnShopVipTab.blur();
    setShopCategory('packs', true);
  });
}
if (shopItemsGrid) {
  shopItemsGrid.addEventListener('click', (e) => {
    const watchBtn = e.target.closest('[data-pack-watch]');
    if (watchBtn) {
      handlePackAdClaim(watchBtn.dataset.packWatch);
      return;
    }
    const webBtn = e.target.closest('[data-pack-web]');
    if (webBtn) {
      const url = OPTIONAL_WEB_CHECKOUT_LINKS[webBtn.dataset.packWeb];
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    const card = e.target.closest('[data-shop-item]');
    if (!card) return;
    const itemId = card.dataset.shopItem;
    const catObj = SHOP_CATEGORIES.find((c) => c.id === shopCategory);
    const item = catObj ? catObj.items.find((x) => x.id === itemId) : null;
    if (!item) return;

    const executeBuyOrEquip = () => {
      const res = cosmetics.buyOrEquip(shopCategory, itemId);
      setShopFeedback(res.msg, !res.ok);
      if (res.ok) {
        game.sfx.pickup();
        renderShop();
        renderProfileIconPicker();
        updateAccountUi();
        game.emitHud();
        if (shopCategory === 'victories') {
          openVictoryShowcase({
            title: currentLang === 'en' ? 'VICTORY PREVIEW' : '¡VISTA PREVIA!',
            ribbon: currentLang === 'en' ? '🎬 VICTORY ANIMATION 🎬' : '🎬 ANIMACIÓN DE VICTORIA 🎬',
            skin: cosmetics.getEquippedSkin().id,
            hat: cosmetics.getEquippedHat().id,
            shirt: cosmetics.getEquippedShirt().id,
            backpack: cosmetics.getEquippedBackpack().id,
            boots: cosmetics.getEquippedBoots().id,
            trail: cosmetics.getEquippedTrail().id,
            victory: itemId,
            skipLabel: currentLang === 'en' ? 'Back to Shop ✕' : 'Volver a Tienda ✕',
            durationMs: 3600,
            onDone: () => {
              if (activeModal === 'shop') overlayShop.classList.remove('hidden');
            }
          });
        }
      }
    };

    // Si ya es tuyo, se equipa al instante sin pedir confirmación
    if (cosmetics.isOwned(shopCategory, itemId)) {
      executeBuyOrEquip();
      return;
    }

    // Mostrar VISTA PREVIA EN VIVO de cualquier artículo (Skins, Estelas, Cascos, Botas, Íconos, Victorias)
    // y preguntar ahí mismo si confirma la compra (o avisar cuántas estrellas faltan)!
    const starsNow = cosmetics.getStars();
    const canAfford = starsNow >= item.cost;
    const rar = getRarityInfo(item.rarity);
    const rarLabel = currentLang === 'en' ? rar.labelEn : rar.labelEs;
    const balanceAfter = starsNow - item.cost;
    const missing = item.cost - starsNow;

    const previewOpts = {
      category: shopCategory,
      skin: shopCategory === 'skins' ? itemId : cosmetics.getEquippedSkin().id,
      hat: shopCategory === 'hats' ? itemId : cosmetics.getEquippedHat().id,
      shirt: shopCategory === 'shirts' ? itemId : cosmetics.getEquippedShirt().id,
      backpack: shopCategory === 'backpacks' ? itemId : cosmetics.getEquippedBackpack().id,
      boots: shopCategory === 'boots' ? itemId : cosmetics.getEquippedBoots().id,
      trail: shopCategory === 'trails' ? itemId : cosmetics.getEquippedTrail().id,
      victory: shopCategory === 'victories' ? itemId : cosmetics.getEquippedVictory().id,
      iconGlyph: item.icon || '🧭',
      iconBg: item.bg || '#FFF5D1',
      playerName: ranking.getPlayerName()
    };

    openConfirmModal({
      ribbon: canAfford
        ? (currentLang === 'en' ? '🛒 PREVIEW & CONFIRM 🛒' : '🛒 VISTA PREVIA Y COMPRA 🛒')
        : (currentLang === 'en' ? '👀 ITEM PREVIEW 👀' : '👀 VISTA PREVIA 👀'),
      title: `${item.icon} ${item.name.toUpperCase()}`,
      message: canAfford
        ? (currentLang === 'en'
          ? `Rarity: ${rarLabel} · Price: ⭐ ${item.cost} · Balance after: ⭐ ${balanceAfter}`
          : `Rareza: ${rarLabel} · Precio: ⭐ ${item.cost} · Te quedarán ⭐ ${balanceAfter}`)
        : (currentLang === 'en'
          ? `Rarity: ${rarLabel} · Price: ⭐ ${item.cost} · You need ${missing} more ⭐`
          : `Rareza: ${rarLabel} · Precio: ⭐ ${item.cost} · Te faltan ${missing} ⭐`),
      confirmText: canAfford
        ? (currentLang === 'en' ? `✓ Buy · ⭐ ${item.cost}` : `✓ Comprar · ⭐ ${item.cost}`)
        : (currentLang === 'en' ? `🔒 Need ${missing} ⭐` : `🔒 Faltan ${missing} ⭐`),
      cancelText: canAfford
        ? (currentLang === 'en' ? '✕ Cancel' : '✕ Cancelar')
        : (currentLang === 'en' ? '✕ Close' : '✕ Cerrar'),
      confirmDisabled: !canAfford,
      preview: previewOpts,
      onConfirm: canAfford ? executeBuyOrEquip : null
    });
  });
}
if (profileIconPicker) {
  profileIconPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-icon]');
    if (!btn) return;
    const res = cosmetics.buyOrEquip('icons', btn.dataset.pickIcon);
    if (res.ok) {
      game.sfx.pickup();
      renderProfileIconPicker();
      updateAccountUi();
      game.emitHud();
      const msg = currentLang === 'en' ? `Profile icon set to ${res.item.icon}!` : `¡Ícono de perfil cambiado a ${res.item.icon}!`;
      if (cloud.isLoggedIn()) setAccountInFeedback(msg);
      else setAccountFeedback(msg);
    }
  });
}
if (btnNextTip) {
  btnNextTip.addEventListener('click', () => {
    btnNextTip.blur();
    showRandomPauseTip();
  });
}

// =============================================================================
// RANKING CON PESTAÑAS: 🌍 GLOBAL (SOLO CUENTAS REGISTRADAS) + 👥 AMIGOS
// =============================================================================
function setRankingTab(tab) {
  rankingTab = tab === 'friends' ? 'friends' : 'global';
  if (tabRankingGlobal) {
    tabRankingGlobal.classList.toggle('active', rankingTab === 'global');
    tabRankingGlobal.setAttribute('aria-selected', rankingTab === 'global' ? 'true' : 'false');
  }
  if (tabRankingFriends) {
    tabRankingFriends.classList.toggle('active', rankingTab === 'friends');
    tabRankingFriends.setAttribute('aria-selected', rankingTab === 'friends' ? 'true' : 'false');
  }
  renderRankingTable();
}

function buildGlobalRegisteredList() {
  const list = cloudLeaderboard.map((e) => ({ ...e }));
  const user = cloud.getUser();
  const loggedIn = cloud.isLoggedIn();
  if (loggedIn && user) {
    const myName = ranking.getPlayerName();
    const myLocal = ranking.getPlayerEntry(myName);
    const mySkin = cosmetics.getEquippedSkin().id;
    const myStars = cosmetics.getStars();
    const idx = list.findIndex((e) => (e.id && e.id === user.id) || e.name.toLowerCase() === myName.toLowerCase());
    if (idx >= 0) {
      if (myLocal && myLocal.meters > list[idx].meters) {
        list[idx].meters = myLocal.meters;
        list[idx].time = myLocal.time || list[idx].time;
      }
      list[idx].name = myName;
      list[idx].skin = mySkin;
      list[idx].stars = Math.max(list[idx].stars || 0, myStars);
      list[idx].isMe = true;
    } else if (myLocal && myLocal.meters > 0) {
      list.push({
        id: user.id,
        name: myName,
        meters: myLocal.meters,
        stars: myStars,
        time: myLocal.time || 0,
        skin: mySkin,
        registered: true,
        isMe: true
      });
    }
  }
  list.sort((a, b) => {
    if (b.meters !== a.meters) return b.meters - a.meters;
    if ((b.stars || 0) !== (a.stars || 0)) return (b.stars || 0) - (a.stars || 0);
    return (a.time || 9999) - (b.time || 9999);
  });
  return list.slice(0, 30);
}

function buildFriendsRankingList() {
  const friends = friendsStore.getAll();
  const myName = ranking.getPlayerName();
  const myKey = myName.toLowerCase();
  const cloudByName = new Map();
  for (const c of cloudLeaderboard) {
    cloudByName.set(c.name.toLowerCase(), c);
  }
  const localByName = new Map();
  for (const e of ranking.getTop(100)) {
    localByName.set(e.name.toLowerCase(), e);
  }

  const rows = [];
  // Incluirte a ti mismo para comparar directo con tus amigos agregados
  const myCloud = cloudByName.get(myKey);
  const myLocal = ranking.getPlayerEntry(myName);
  const myMeters = Math.max(myCloud ? myCloud.meters : 0, myLocal ? myLocal.meters : 0);
  rows.push({
    name: myName,
    meters: myMeters,
    stars: cosmetics.getStars(),
    time: (myLocal && myLocal.meters >= myMeters ? myLocal.time : (myCloud ? myCloud.time : 0)) || 0,
    skin: cosmetics.getEquippedSkin().id,
    registered: cloud.isLoggedIn(),
    isMe: true
  });

  for (const f of friends) {
    const key = f.name.toLowerCase();
    if (key === myKey) continue;
    const c = cloudByName.get(key);
    const l = localByName.get(key);
    if (c) {
      rows.push({
        id: c.id,
        name: c.name,
        meters: c.meters,
        stars: c.stars || 0,
        time: c.time || 0,
        skin: c.skin || 'classic',
        registered: true,
        isMe: false
      });
    } else if (l) {
      rows.push({
        name: l.name,
        meters: l.meters || 0,
        stars: l.stars || 0,
        time: l.time || 0,
        skin: l.skin || 'classic',
        registered: false,
        isMe: false
      });
    } else {
      rows.push({
        name: f.name,
        meters: 0,
        stars: 0,
        time: 0,
        skin: 'classic',
        registered: false,
        isMe: false
      });
    }
  }

  rows.sort((a, b) => {
    if (b.meters !== a.meters) return b.meters - a.meters;
    if ((b.stars || 0) !== (a.stars || 0)) return (b.stars || 0) - (a.stars || 0);
    return (a.time || 9999) - (b.time || 9999);
  });
  return { rows, friendCount: friends.length };
}

function renderRankingTable() {
  const youTag = currentLang === 'en' ? 'YOU' : 'TÚ';
  const myUser = cloud.getUser();
  const myNameKey = ranking.getPlayerName().toLowerCase();

  if (rankingTab === 'global') {
    const top = buildGlobalRegisteredList();
    if (!cloudLeaderboardLoaded && top.length === 0) {
      rankingTbody.innerHTML = `<tr><td colspan="5" style="padding:20px;color:#8a7355;">${currentLang === 'en' ? 'Loading global rankings...' : 'Cargando ranking global...'}</td></tr>`;
    } else if (top.length === 0) {
      rankingTbody.innerHTML = `<tr><td colspan="5" style="padding:20px;color:#8a7355;">${currentLang === 'en' ? 'No registered players with a climb record yet. Sign in to be #1!' : '¡Aún no hay cuentas registradas con récord! Inicia sesión para ser #1.'}</td></tr>`;
    } else {
      rankingTbody.innerHTML = top.map((entry, idx) => {
        const rank = idx + 1;
        const medal = rank === 1 ? '🥇' : (rank === 2 ? '🥈' : (rank === 3 ? '🥉' : `#${rank}`));
        const isMe = Boolean(entry.isMe || (cloud.isLoggedIn() && myUser && entry.id === myUser.id) || (cloud.isLoggedIn() && entry.name.toLowerCase() === myNameKey));
        const skinIcon = (getSkinById(entry.skin || 'classic') || {}).icon || '🧭';
        const rowClass = isMe ? 'is-me' : (rank <= 3 ? `rank-row-${rank}` : '');
        const tag = isMe ? `<span class="rank-tag">${youTag}</span>` : '';
        return `
          <tr class="${rowClass}">
            <td>${medal}</td>
            <td>
              <div class="rank-player-cell">
                <span class="rank-skin-icon">${skinIcon}</span>
                <span>${escapeHtml(entry.name)}</span>
                ${tag}
              </div>
            </td>
            <td class="rank-meters">${entry.meters}m</td>
            <td>★ ${entry.stars || 0}</td>
            <td>${formatTime(entry.time || 0)}</td>
          </tr>
        `;
      }).join('');
    }

    if (rankingFooterNote) {
      if (cloud.isLoggedIn()) {
        rankingFooterNote.innerHTML = `<span>☁️ ${currentLang === 'en' ? 'Showing registered accounts only.' : 'Mostrando solo cuentas registradas con correo.'}</span>`;
      } else {
        rankingFooterNote.innerHTML = `
          <span>☁️ ${currentLang === 'en' ? 'Sign in with email to appear on Global Ranking.' : 'Inicia sesión con correo para entrar al Ranking Global.'}</span>
          <button id="btn-rank-open-account" class="btn-pill pill-blue ranking-footer-btn" type="button">👤 ${t('btnAccount')}</button>
        `;
      }
    }
    return;
  }

  // Pestaña 👥 AMIGOS
  const { rows, friendCount } = buildFriendsRankingList();
  if (friendCount === 0) {
    rankingTbody.innerHTML = `<tr><td colspan="5" style="padding:20px;color:#8a7355;">${currentLang === 'en' ? 'You haven’t added any friends yet. Add them in My Friends to compare heights!' : 'Aún no tienes amigos agregados. ¡Agrégalos en Mis Amigos para comparar récords!'}</td></tr>`;
  } else {
    rankingTbody.innerHTML = rows.map((entry, idx) => {
      const rank = idx + 1;
      const medal = rank === 1 ? '🥇' : (rank === 2 ? '🥈' : (rank === 3 ? '🥉' : `#${rank}`));
      const skinIcon = (getSkinById(entry.skin || 'classic') || {}).icon || '🧭';
      const rowClass = entry.isMe ? 'is-me' : (rank <= 3 ? `rank-row-${rank}` : '');
      const tag = entry.isMe ? `<span class="rank-tag">${youTag}</span>` : '';
      return `
        <tr class="${rowClass}">
          <td>${medal}</td>
          <td>
            <div class="rank-player-cell">
              <span class="rank-skin-icon">${skinIcon}</span>
              <span>${escapeHtml(entry.name)}</span>
              ${tag}
            </div>
          </td>
          <td class="rank-meters">${entry.meters > 0 ? `${entry.meters}m` : '—'}</td>
          <td>★ ${entry.stars || 0}</td>
          <td>${entry.meters > 0 ? formatTime(entry.time || 0) : '—'}</td>
        </tr>
      `;
    }).join('');
  }

  if (rankingFooterNote) {
    rankingFooterNote.innerHTML = `
      <span>👥 ${currentLang === 'en' ? `${friendCount} friend(s) added` : `${friendCount} amigo${friendCount === 1 ? '' : 's'} agregado${friendCount === 1 ? '' : 's'}`}</span>
      <button id="btn-rank-open-friends" class="btn-pill pill-teal ranking-footer-btn" type="button">👥 ${t('btnOpenFriends')}</button>
    `;
  }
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
  closeVictoryShowcase(false);
  if (overlayGameover) overlayGameover.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayFriends.classList.toggle('hidden', name !== 'friends');
  overlayRanking.classList.toggle('hidden', name !== 'ranking');
  overlayOnline.classList.toggle('hidden', name !== 'online');
  overlayShop.classList.toggle('hidden', name !== 'shop');
  overlayAccount.classList.toggle('hidden', name !== 'account');
  overlaySettings.classList.toggle('hidden', name !== 'settings');

  if (name === 'ranking') {
    game.commitCurrentScore();
    renderRankingTable();
    cloud.fetchCloudLeaderboard(50).then((list) => {
      cloudLeaderboard = Array.isArray(list) ? list : [];
      cloudLeaderboardLoaded = true;
      if (activeModal === 'ranking') renderRankingTable();
    });
  } else if (name === 'shop') {
    setShopFeedback('');
    renderShop();
  } else if (name === 'account') {
    game.commitCurrentScore();
    inputPlayerName.value = ranking.getPlayerName();
    setAccountFeedback('');
    setAccountInFeedback('');
    updateAccountUi();
  } else if (name === 'friends') {
    setFriendsFeedback('');
    multiplayer.connect();
    refreshFriendsPresence();
    renderFriendsList();
  } else if (name === 'online') {
    setOnlineFeedback('');
    multiplayer.connect();
  }
  syncMobilePlayingChrome();
}

function closeModal() {
  if (!activeModal) return;
  activeModal = null;
  overlayFriends.classList.add('hidden');
  overlayRanking.classList.add('hidden');
  overlayOnline.classList.add('hidden');
  overlayShop.classList.add('hidden');
  overlayAccount.classList.add('hidden');
  overlaySettings.classList.add('hidden');
  game.state = stateBeforeModal;
  handleStateChange(game.state);
  syncMobilePlayingChrome();
  game.emitHud();
}

function updateHud(data) {
  const bestFmt = Number(data.bestMeters || 0).toLocaleString();
  const starsVal = data.starsBank ?? data.cores;

  // Barra superior delgada
  if (elBest) elBest.textContent = `${bestFmt}m`;
  if (elCores) elCores.textContent = String(starsVal);
  if (elSector) {
    elSector.textContent = data.sectorName;
    elSector.style.borderColor = data.sectorAccent;
    elSector.style.color = data.sectorAccent;
    if (data.sectorBg) elSector.style.background = data.sectorBg;
  }

  // HUD Flotante en partida (Mockup 3)
  if (elAlt) elAlt.textContent = `${data.meters}m`;
  if (igBestText) igBestText.textContent = `${bestFmt}m`;
  if (elFalls) elFalls.textContent = String(data.falls);
  if (igStarsVal) igStarsVal.textContent = String(starsVal);
  if (elTime) elTime.textContent = formatTime(data.time);

  // Progreso hacia la siguiente meta (500m, 1500m en espacio profundo, o infinito al llegar a 16000m Agujero Negro!)
  const m = data.meters || 0;
  if (m >= 16000) {
    if (igGoalFill) igGoalFill.style.width = '100%';
    if (igGoalText) igGoalText.textContent = currentLang === 'en' ? '🕳️ ∞ ENDLESS' : '🕳️ ∞ INFINITO';
  } else {
    const span = m >= 7000 ? 1500 : 500;
    const baseM = m >= 7000 ? 7000 + Math.floor((m - 7000) / 1500) * 1500 : Math.floor(m / 500) * 500;
    const goalM = baseM + span;
    const pct = Math.max(0, Math.min(100, ((m - baseM) / span) * 100));
    if (igGoalFill) igGoalFill.style.width = `${pct.toFixed(1)}%`;
    if (igGoalText) igGoalText.textContent = `${currentLang === 'en' ? 'Goal' : 'Meta'}: ${goalM}m`;
  }

  // Tarjeta de jugador + avatar + barra de vida / modo
  if (igAvatarIcon) igAvatarIcon.textContent = cosmetics.getEquippedIcon().icon || cosmetics.getEquippedSkin().icon || '🧭';
  if (igPlayerName) igPlayerName.textContent = data.playerName;
  if (igModeIcon) {
    const icons = {
      free: '🧗',
      survival: '❤️',
      hardcore: '💀',
      lava: '🌋',
      water: '🌊',
      boss: '🐉',
      darkness: '🔦',
      storm: '🌪️',
      elimination: '⏳'
    };
    igModeIcon.textContent = icons[data.gameMode] || '🧗';
  }
  if (igHpFill && igHpText) {
    igHpFill.classList.remove('mode-free', 'hp-warn', 'hp-low', 'mode-hard', 'mode-lava', 'mode-water', 'mode-boss', 'mode-darkness', 'mode-storm', 'mode-elim');
    if (data.gameMode === 'water') {
      const oxy = Math.ceil(data.oxygen ?? 100);
      const hp = Math.ceil(data.hp ?? 100);
      if (data.waterSubmerged || oxy < 99) {
        igHpFill.style.width = `${Math.max(0, Math.min(100, oxy))}%`;
        if (oxy <= 25) igHpFill.classList.add('hp-low');
        else igHpFill.classList.add('mode-water');
        igHpText.textContent = `🫧 ${oxy}% O₂ · ❤️ ${hp}`;
      } else {
        const maxHp = Math.max(1, data.maxHp || 100);
        const frac = Math.max(0, Math.min(100, (hp / maxHp) * 100));
        igHpFill.style.width = `${frac}%`;
        if (frac <= 25) igHpFill.classList.add('hp-low');
        else igHpFill.classList.add('mode-water');
        igHpText.textContent = `${hp} / ${maxHp} HP · 🫧 100%`;
      }
    } else if (data.gameMode === 'survival' || data.gameMode === 'lava' || data.gameMode === 'boss' || data.gameMode === 'storm') {
      const hp = Math.ceil(data.hp ?? 100);
      const maxHp = Math.max(1, data.maxHp || 100);
      const frac = Math.max(0, Math.min(100, (hp / maxHp) * 100));
      igHpFill.style.width = `${frac}%`;
      if (frac <= 25) igHpFill.classList.add('hp-low');
      else if (frac <= 55) igHpFill.classList.add('hp-warn');
      else if (data.gameMode === 'lava') igHpFill.classList.add('mode-lava');
      else if (data.gameMode === 'boss') igHpFill.classList.add('mode-boss');
      else if (data.gameMode === 'storm') igHpFill.classList.add('mode-storm');
      igHpText.textContent = `${hp} / ${maxHp} HP`;
    } else if (data.gameMode === 'hardcore') {
      const alive = (data.hp ?? 1) > 0;
      igHpFill.style.width = alive ? '100%' : '0%';
      igHpFill.classList.add('mode-hard');
      igHpText.textContent = alive ? '💀 1 / 1 ❤️' : '💔 0 / 1';
    } else if (data.gameMode === 'darkness') {
      igHpFill.style.width = '100%';
      igHpFill.classList.add('mode-darkness');
      igHpText.textContent = currentLang === 'en' ? '🔦 FLASHLIGHT ON' : '🔦 LINTERNA ACTIVA';
    } else if (data.gameMode === 'elimination') {
      if (data.elimInDanger) {
        const frac = Math.max(0, Math.min(100, ((data.elimCountdown || 0) / 20) * 100));
        igHpFill.style.width = `${frac}%`;
        igHpFill.classList.add('hp-low');
        igHpText.textContent = `⏳ ${(data.elimCountdown || 0).toFixed(1)}s`;
      } else {
        igHpFill.style.width = '100%';
        igHpFill.classList.add('mode-elim');
        igHpText.textContent = data.eliminated
          ? (currentLang === 'en' ? '👻 SPECTATOR' : '👻 ESPECTADOR')
          : (currentLang === 'en' ? '✅ SAFE' : '✅ A SALVO');
      }
    } else {
      igHpFill.style.width = '100%';
      igHpFill.classList.add('mode-free');
      igHpText.textContent = currentLang === 'en' ? 'FREE CLIMB' : 'ESCALADA LIBRE';
    }
  }

  // Pill inferior izquierda: Checkpoint (modos con bandera) o Estado de Peligro Ascendente / Vivos!
  if (igCheckpointPill && igCpMeters) {
    const inOnlineRoom = Boolean(multiplayer && multiplayer.roomCode);
    if (data.gameMode === 'lava') {
      igCheckpointPill.classList.toggle('saved', false);
      igCheckpointPill.innerHTML = `🌋 LAVA: <strong>${data.lavaMeters || 0}m</strong>${inOnlineRoom ? ` · 👥 ${data.aliveCount}` : ''}`;
    } else if (data.gameMode === 'water') {
      igCheckpointPill.classList.toggle('saved', false);
      igCheckpointPill.innerHTML = `🌊 ${currentLang === 'en' ? 'WATER' : 'AGUA'}: <strong>${data.waterMeters || 0}m</strong>${inOnlineRoom ? ` · 👥 ${data.aliveCount}` : ''}`;
    } else if (data.gameMode === 'boss') {
      igCheckpointPill.classList.toggle('saved', false);
      igCheckpointPill.innerHTML = `🐉 ${currentLang === 'en' ? 'BOSS' : 'JEFE'}: <strong>${data.bossMeters || 0}m</strong>${inOnlineRoom ? ` · 👥 ${data.aliveCount}` : ''}`;
    } else if (data.gameMode === 'storm') {
      igCheckpointPill.classList.toggle('saved', false);
      igCheckpointPill.innerHTML = `🌪️ ${currentLang === 'en' ? 'TOXIC FOG' : 'NIEBLA'}: <strong>${data.stormMeters || 0}m</strong>${inOnlineRoom ? ` · 👥 ${data.aliveCount}` : ''}`;
    } else if (data.gameMode === 'elimination') {
      igCheckpointPill.classList.toggle('saved', !data.elimInDanger && !data.eliminated);
      igCheckpointPill.innerHTML = data.eliminated
        ? `👻 ${currentLang === 'en' ? 'ELIMINATED' : 'ELIMINADO'}`
        : `⏳ ${currentLang === 'en' ? 'TARGET' : 'META'}: <strong>${data.elimTargetMeters || 0}m</strong>${inOnlineRoom ? ` · 👥 ${data.aliveCount}` : ''}`;
    } else {
      const cpM = data.checkpointMeters || 0;
      igCheckpointPill.classList.toggle('saved', cpM > 0);
      igCheckpointPill.innerHTML = `🚩 ${t('cpLabel')}: <strong>${cpM}m</strong>`;
    }
  }

  // Micro-vibración háptica en celular al recibir daño + barra rápida de Emotes táctiles en Sala Online!
  if (typeof data.hp === 'number' && data.maxHp > 0) {
    if (lastKnownHpForHaptics !== null && data.hp < lastKnownHpForHaptics && data.state === 'playing') {
      hapticTap(26);
    }
    lastKnownHpForHaptics = data.hp;
  } else {
    lastKnownHpForHaptics = null;
  }
  if (touchEmoteBar) {
    const showTouchEmotes = Boolean(multiplayer && multiplayer.roomCode && data.state === 'playing' && !data.eliminated);
    touchEmoteBar.classList.toggle('hidden', !showTouchEmotes);
    if (!showTouchEmotes && touchEmoteDrawer) touchEmoteDrawer.classList.add('hidden');
  }
  syncMobilePlayingChrome();

  // Barra interactiva de Modo Espectador (cuando pierdes en Sala Battle Royale y siguen amigos vivos!)
  if (spectatorBar) {
    const showSpec = Boolean(data.eliminated && data.state === 'playing' && data.spectateTarget);
    spectatorBar.classList.toggle('hidden', !showSpec);
    if (showSpec) {
      const target = data.spectateTarget;
      if (specTargetName) specTargetName.textContent = target.name;
      if (specTargetMeta) {
        const hasTargetHp = ['lava', 'water', 'boss', 'storm'].includes(data.gameMode);
        const hpPart = hasTargetHp ? ` · ❤️ ${Math.max(0, Math.round(target.hp ?? 100))} HP` : '';
        const aliveLabel = currentLang === 'en'
          ? `${data.aliveCount} alive`
          : `Quedan ${data.aliveCount} vivos`;
        specTargetMeta.textContent = `📏 ${target.meters || 0}m${hpPart} · 👥 ${aliveLabel}`;
      }
    }
  }
}

function updateModeSelectorUi(scrollCard = false) {
  if (!modeSelector || !game) return;
  const mode = game.gameMode;
  let activeCard = null;
  modeSelector.querySelectorAll('.mode-card').forEach((card) => {
    const isAct = card.dataset.mode === mode;
    card.classList.toggle('active', isAct);
    if (isAct) activeCard = card;
  });
  if (modeDotsEl) {
    modeDotsEl.querySelectorAll('.mode-dot').forEach((dot) => {
      dot.classList.toggle('active', dot.dataset.dot === mode);
    });
  }
  if (scrollCard && activeCard) {
    activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }
  if (modeDescEl) {
    const descMap = {
      free: 'modeFreeDesc',
      survival: 'modeSurvDesc',
      hardcore: 'modeHardDesc',
      lava: 'modeLavaDesc',
      water: 'modeWaterDesc',
      boss: 'modeBossDesc',
      darkness: 'modeDarkDesc',
      storm: 'modeStormDesc',
      elimination: 'modeElimDesc'
    };
    modeDescEl.textContent = t(descMap[mode] || 'modeFreeDesc');
  }

  // Mostrar "Continuar" + píldora discreta "🚩 Xm" si hay checkpoint guardado en Solo (sin botón ↻ 0M aquí)
  const soloCp = !game.isInMultiplayerRoom() ? game.getSavedSoloCheckpoint(mode) : 0;
  if (btnPlayLabel) {
    if (soloCp > 0) {
      btnPlayLabel.textContent = currentLang === 'en' ? 'Continue' : 'Continuar';
    } else {
      btnPlayLabel.textContent = currentLang === 'en' ? 'Start Climb' : 'Comenzar';
    }
  }
  if (btnPlayCpChip) {
    btnPlayCpChip.classList.toggle('hidden', soloCp <= 0);
    if (soloCp > 0) btnPlayCpChip.textContent = `🚩 ${soloCp}m`;
  }

  // Botón Ir al Checkpoint y Botón Salir de Sala en Pausa
  const activeCp = game.hasCheckpoints() && game.checkpoint ? game.checkpoint.meters : 0;
  if (btnGotoCheckpoint && btnCheckpointLabel) {
    btnGotoCheckpoint.classList.toggle('hidden', activeCp <= 0);
    btnCheckpointLabel.textContent = currentLang === 'en'
      ? `GO TO CHECKPOINT (${activeCp}m)`
      : `IR AL CHECKPOINT (${activeCp}m)`;
  }
  const inRoom = Boolean(multiplayer.roomCode);
  if (btnLeaveRoomPause && btnLeaveRoomPauseLabel) {
    btnLeaveRoomPause.classList.toggle('hidden', !inRoom);
    if (inRoom) {
      btnLeaveRoomPauseLabel.textContent = currentLang === 'en'
        ? `LEAVE ROOM (${multiplayer.roomCode})`
        : `SALIR DE SALA (${multiplayer.roomCode})`;
    }
  }
  if (pauseModeInfo) {
    const modeName = getModeDisplayName(mode);
    const cpTag = activeCp > 0 ? ` · 🚩 Checkpoint ${activeCp}m` : '';
    if (roomPausedBy && multiplayer.roomCode) {
      pauseModeInfo.textContent = currentLang === 'en'
        ? `⏸ Paused by ${roomPausedBy} (${modeName}) — Anyone in the room can resume for all.`
        : `⏸ Pausado por ${roomPausedBy} (${modeName}) — Cualquiera en la sala puede reanudar para todos.`;
    } else {
      pauseModeInfo.textContent = `${modeName}${cpTag} — ${t('pauseDesc')}`;
    }
  }
}

function renderGameOverOverlay() {
  if (!overlayGameover || !game.matchResult) return;
  const r = game.matchResult;
  if (r.outcome === 'winner') {
    gameoverRibbon.textContent = currentLang === 'en' ? '🏆 VICTORY · LAST SURVIVOR 🏆' : '🏆 ¡VICTORIA · ÚLTIMO SOBREVIVIENTE! 🏆';
    gameoverTitle.textContent = currentLang === 'en' ? 'YOU WON!' : '¡GANASTE!';
    gameoverSub.textContent = r.reason || (currentLang === 'en' ? 'You outclimbed everyone in the room!' : '¡Sobreviviste más alto que todos en la sala!');
  } else if (r.outcome === 'spectator_end') {
    gameoverRibbon.textContent = currentLang === 'en' ? '🏁 MATCH FINISHED 🏁' : '🏁 PARTIDA FINALIZADA 🏁';
    gameoverTitle.textContent = r.winnerName ? `🏆 ${r.winnerName}` : (currentLang === 'en' ? 'MATCH OVER' : 'FIN DE PARTIDA');
    gameoverSub.textContent = r.reason || '';
  } else {
    const ribbonsEs = {
      lava: '🌋 EL SUELO ES LAVA 🌋',
      water: '🌊 INUNDACIÓN · MODO BUCEO 🌊',
      boss: '🐉 JEFE DEL ABISMO 🐉',
      storm: '🌪️ TORMENTA TÓXICA 🌪️',
      elimination: '⏳ MODO ELIMINACIÓN ⏳'
    };
    const ribbonsEn = {
      lava: '🌋 THE FLOOR IS LAVA 🌋',
      water: '🌊 FLOOD DIVE MODE 🌊',
      boss: '🐉 ABYSS BOSS CHASE 🐉',
      storm: '🌪️ TOXIC STORM MODE 🌪️',
      elimination: '⏳ ELIMINATION MODE ⏳'
    };
    gameoverRibbon.textContent = (currentLang === 'en' ? ribbonsEn : ribbonsEs)[r.mode] || (currentLang === 'en' ? '🏁 MATCH OVER 🏁' : '🏁 FIN DE PARTIDA 🏁');
    gameoverTitle.textContent = currentLang === 'en' ? 'ELIMINATED!' : '¡ELIMINADO!';
    gameoverSub.textContent = r.reason || (currentLang === 'en' ? 'Climb higher next round!' : '¡Vuelve a subir para romper tu marca!');
  }
  const standings = Array.isArray(r.standings) ? r.standings : [];
  const hasPodium = standings.length >= 2;

  if (gameoverStandings) {
    gameoverStandings.classList.toggle('hidden', !hasPodium);
    if (hasPodium) {
      const youTag = currentLang === 'en' ? 'YOU' : 'TÚ';
      const rows = [];
      standings.forEach((entry, idx) => {
        const rank = entry.rank || (idx + 1);
        const rankClass = rank === 1 ? 'rank-1' : (rank === 2 ? 'rank-2' : (rank === 3 ? 'rank-3' : ''));
        const isMe = Boolean(r.myId && entry.id === r.myId);
        const posLabel = rank === 1 ? '🥇 #1' : (rank === 2 ? '🥈 #2' : (rank === 3 ? '🥉 #3' : `#${rank}`));
        const skinIcon = (getSkinById(entry.skin || 'classic') || {}).icon || '🧭';
        rows.push(`
          <div class="go-rank-card ${rankClass} ${isMe ? 'is-me' : ''}">
            <div class="go-rank-left">
              <span class="go-rank-pos">${posLabel}</span>
              <span class="go-rank-icon">${skinIcon}</span>
              <span class="go-rank-name">${escapeHtml(entry.name || 'Jugador')}</span>
              ${isMe ? `<span class="go-rank-me-tag">${youTag}</span>` : ''}
            </div>
            <div class="go-rank-chips">
              <span class="go-win-chip">📏 <strong>${entry.meters || 0}m</strong></span>
              <span class="go-win-chip">⏱️ <strong>${formatTime(entry.time || 0)}</strong></span>
            </div>
          </div>
        `);
        if (rank === 1 && standings.length > 1) {
          rows.push('<div class="go-rank-divider" aria-hidden="true"></div>');
        }
      });
      gameoverStandings.innerHTML = rows.join('');
    } else {
      gameoverStandings.innerHTML = '';
    }
  }

  if (gameoverStarsEarned) {
    const showStars = hasPodium && (r.stars || 0) > 0;
    gameoverStarsEarned.classList.toggle('hidden', !showStars);
    if (showStars) {
      gameoverStarsEarned.textContent = currentLang === 'en'
        ? `⭐ +${r.stars} stars earned this round`
        : `⭐ +${r.stars} estrellas ganadas en esta ronda`;
    }
  }

  if (gameoverSoloStats) {
    gameoverSoloStats.classList.toggle('hidden', hasPodium);
  }
  if (goStatMeters) goStatMeters.textContent = `${r.meters || 0}m`;
  if (goStatTime) goStatTime.textContent = formatTime(r.time || 0);
  if (goStatStars) goStatStars.textContent = String(r.stars || 0);

  // Botón opcional de Anuncio Recompensado: duplicar estrellas de la ronda (mínimo +25 ⭐ extra!)
  if (btnGameoverDouble) {
    const bonusStars = Math.max(25, Number(r.stars) || 0);
    btnGameoverDouble.classList.remove('hidden');
    btnGameoverDouble.classList.toggle('claimed', gameoverDoubleClaimed);
    btnGameoverDouble.disabled = gameoverDoubleClaimed;
    if (gameoverDoubleClaimed) {
      btnGameoverDouble.textContent = currentLang === 'en'
        ? `✅ +${bonusStars} ⭐ BONUS CLAIMED!`
        : `✅ ¡+${bonusStars} ⭐ EXTRA RECLAMADAS!`;
    } else {
      btnGameoverDouble.textContent = (r.stars || 0) >= 25
        ? (currentLang === 'en' ? `🎬 WATCH VIDEO → +${bonusStars} ⭐ (2x STARS)` : `🎬 VER VIDEO → +${bonusStars} ⭐ EXTRA (x2)`)
        : (currentLang === 'en' ? `🎬 WATCH VIDEO → +${bonusStars} ⭐ BONUS` : `🎬 VER VIDEO → +${bonusStars} ⭐ EXTRA`);
    }
  }

  // En sala online: solo el 👑 Líder tiene botón para nueva ronda; invitados esperan sin botón "Ir a la Lobby"
  const inRoom = Boolean(multiplayer.roomCode);
  const isHost = multiplayer.isHost();
  if (btnGameoverRetry) {
    if (inRoom && !isHost) {
      btnGameoverRetry.classList.add('hidden');
    } else {
      btnGameoverRetry.classList.remove('hidden');
      if (inRoom && isHost) {
        btnGameoverRetry.innerHTML = `🔄 <span>${currentLang === 'en' ? 'NEW ROUND' : 'NUEVA RONDA'}</span>`;
      } else {
        btnGameoverRetry.innerHTML = `▶ <span>${t('btnPlayAgain')}</span>`;
      }
    }
  }
  if (gameoverGuestWait) {
    gameoverGuestWait.classList.toggle('hidden', !(inRoom && !isHost));
    gameoverGuestWait.textContent = currentLang === 'en'
      ? '⏳ Waiting for the 👑 Leader to start the next round...'
      : '⏳ Esperando a que el 👑 Líder inicie otra ronda...';
  }
}

function getModeDisplayName(mode) {
  const namesEs = {
    free: '🧗 Escalada Libre',
    survival: '❤️ Supervivencia',
    hardcore: '💀 Extremo',
    lava: '🌋 El Suelo es Lava',
    water: '🌊 Inundación / Buceo',
    boss: '🐉 Jefe del Abismo',
    darkness: '🔦 Modo Apagón',
    storm: '🌪️ Tormenta Tóxica',
    elimination: '⏳ Eliminación'
  };
  const namesEn = {
    free: '🧗 Free Climb',
    survival: '❤️ Survival',
    hardcore: '💀 Hardcore',
    lava: '🌋 Floor is Lava',
    water: '🌊 Flood Dive',
    boss: '🐉 Abyss Boss',
    darkness: '🔦 Blackout',
    storm: '🌪️ Toxic Storm',
    elimination: '⏳ Elimination'
  };
  return (currentLang === 'en' ? namesEn : namesEs)[mode] || '🧗 Escalada Libre';
}

function openConfirmModal({ ribbon, title, message, confirmText, cancelText, confirmDisabled = false, preview = null, onConfirm }) {
  if (!overlayConfirm) {
    if (typeof onConfirm === 'function') onConfirm();
    return;
  }
  if (confirmPreviewRaf) {
    cancelAnimationFrame(confirmPreviewRaf);
    confirmPreviewRaf = null;
  }
  pendingConfirmAction = confirmDisabled ? null : (onConfirm || null);
  if (confirmRibbon) confirmRibbon.textContent = ribbon || (currentLang === 'en' ? '👑 LEADER CONFIRMATION' : '👑 CONFIRMACIÓN DEL LÍDER');
  if (confirmTitle) confirmTitle.textContent = title || (currentLang === 'en' ? 'CONFIRM ACTION' : 'CONFIRMAR');
  if (confirmMessage) confirmMessage.textContent = message || '';
  if (btnConfirmYes) {
    btnConfirmYes.textContent = confirmText || (currentLang === 'en' ? '✓ Confirm' : '✓ Confirmar');
    btnConfirmYes.disabled = Boolean(confirmDisabled);
  }
  if (btnConfirmNo) btnConfirmNo.textContent = cancelText || (currentLang === 'en' ? '✕ Cancel' : '✕ Cancelar');

  if (confirmPreviewWrap && confirmPreviewCanvas) {
    confirmPreviewWrap.classList.toggle('hidden', !preview);
    if (preview) {
      const startMs = performance.now();
      const tickPreview = (now) => {
        if (!overlayConfirm || overlayConfirm.classList.contains('hidden')) {
          confirmPreviewRaf = null;
          return;
        }
        renderer.renderShopItemPreviewFrame(confirmPreviewCanvas, preview, (now - startMs) / 1000);
        confirmPreviewRaf = requestAnimationFrame(tickPreview);
      };
      confirmPreviewRaf = requestAnimationFrame(tickPreview);
    }
  }

  overlayConfirm.classList.remove('hidden');
}

function closeConfirmModal() {
  pendingConfirmAction = null;
  if (confirmPreviewRaf) {
    cancelAnimationFrame(confirmPreviewRaf);
    confirmPreviewRaf = null;
  }
  if (confirmPreviewWrap) confirmPreviewWrap.classList.add('hidden');
  if (overlayConfirm) overlayConfirm.classList.add('hidden');
}

function requestModeChange(newMode) {
  if (!MODE_ORDER.includes(newMode)) return;

  // Fuera de sala: cambiar modo local al instante!
  if (!multiplayer.roomCode) {
    game.setGameMode(newMode);
    updateModeSelectorUi(true);
    return;
  }

  // En sala online: SOLO el 👑 Líder puede cambiar el modo de la sala!
  if (!multiplayer.isHost()) {
    const msg = currentLang === 'en'
      ? '👑 Only the Room Leader can change the mode (or leave the room for solo).'
      : '👑 Solo el líder de la sala puede cambiar el modo (o sal de la sala para jugar solo).';
    setOnlineFeedback(msg, true);
    if (modeDescEl) modeDescEl.textContent = msg;
    return;
  }

  const isPlaying = multiplayer.roomStatus === 'playing';
  const label = getModeDisplayName(newMode);

  // Preguntar confirmación SOLO si ya estamos dentro de una partida iniciada!
  // En la Lobby el líder cambia el modo directo (el servidor reinicia el ✅ LISTO de los invitados).
  if (isPlaying) {
    openConfirmModal({
      title: currentLang === 'en' ? 'CHANGE ROOM MODE?' : '¿CAMBIAR MODO DE SALA?',
      message: currentLang === 'en'
        ? `Switch everyone in room ${multiplayer.roomCode} to ${label}? This ends the current match, returns all players to the Lobby, and asks everyone to tap READY again.`
        : `¿Cambiar la sala ${multiplayer.roomCode} a ${label}? Todos saldrán de la partida actual, volverán a la Lobby y deberán pulsar ✅ LISTO de nuevo.`,
      confirmText: currentLang === 'en' ? '✓ YES, SWITCH FOR ALL' : '✓ SÍ, CAMBIAR PARA TODOS',
      onConfirm: () => {
        multiplayer.setRoomMode(newMode, true);
      }
    });
  } else {
    multiplayer.setRoomMode(newMode, false);
    game.setGameMode(newMode);
    updateModeSelectorUi(true);
  }
}

function requestPauseToggle() {
  if (game.state !== 'playing' && game.state !== 'paused') return;
  const wantPause = game.state === 'playing';
  if (multiplayer.roomCode && multiplayer.roomStatus === 'playing') {
    roomPausedBy = wantPause ? ranking.getPlayerName() : '';
    multiplayer.sendPause(wantPause);
    // Aplicar también localmente de inmediato para respuesta cero lag
    if (wantPause) {
      game.commitCurrentScore();
      game.state = 'paused';
      handleStateChange('paused');
    } else {
      game.state = 'playing';
      handleStateChange('playing');
    }
  } else {
    roomPausedBy = '';
    game.togglePause();
  }
}

function goToMainMenu(force = false) {
  if (!force && multiplayer.roomCode && multiplayer.roomStatus === 'playing') {
    if (multiplayer.isHost()) {
      openConfirmModal({
        title: currentLang === 'en' ? 'RETURN ALL TO LOBBY?' : '¿REGRESAR A TODOS A LA LOBBY?',
        message: currentLang === 'en'
          ? 'As Room Leader, going back to change modes will end this match for everyone and require all players to tap READY again.'
          : 'Como 👑 Líder, volver para cambiar de modo sacará a todos de esta partida, los llevará a la Lobby y les pedirá ✅ LISTO de nuevo.',
        confirmText: currentLang === 'en' ? '✓ YES, RETURN ALL TO LOBBY' : '✓ SÍ, VOLVER TODOS A LA LOBBY',
        onConfirm: () => {
          multiplayer.returnToLobby();
        }
      });
    } else {
      openConfirmModal({
        title: currentLang === 'en' ? 'LEAVE ROOM?' : '¿SALIR DE LA SALA?',
        message: currentLang === 'en'
          ? 'Going to the main menu will leave this online room.'
          : 'Para ir al Menú Principal saldrás de esta sala multijugador.',
        confirmText: currentLang === 'en' ? '🚪 LEAVE ROOM' : '🚪 SALIR DE LA SALA',
        onConfirm: () => {
          multiplayer.leaveRoom();
          goToMainMenu(true);
        }
      });
    }
    return;
  }

  if (activeModal) closeModal();
  game.commitCurrentScore();
  game.state = 'title';
  handleStateChange('title');
  game.emitHud();
}

function closeVictoryShowcase(runCallback = false) {
  if (!victoryStageState) {
    if (overlayVictoryStage) overlayVictoryStage.classList.add('hidden');
    return;
  }
  const cb = victoryStageState.onDone;
  if (victoryStageState.rafId) cancelAnimationFrame(victoryStageState.rafId);
  victoryStageState = null;
  if (overlayVictoryStage) overlayVictoryStage.classList.add('hidden');
  if (runCallback && typeof cb === 'function') cb();
}

function openVictoryShowcase(opts = {}) {
  if (!overlayVictoryStage || !victoryStageCanvas) {
    if (typeof opts.onDone === 'function') opts.onDone();
    return;
  }
  closeVictoryShowcase(false);
  if (overlayGameover) overlayGameover.classList.add('hidden');
  if (overlayShop && activeModal === 'shop') overlayShop.classList.add('hidden');

  const vObj = getVictoryById(opts.victory || 'classic');
  const rar = getRarityInfo(vObj.rarity);
  const rarLabel = currentLang === 'en' ? rar.labelEn : rar.labelEs;
  if (victoryStageRibbon) victoryStageRibbon.textContent = opts.ribbon || (currentLang === 'en' ? '🏆 VICTORY! 🏆' : '🏆 ¡VICTORIA! 🏆');
  if (victoryStageTitle) victoryStageTitle.textContent = opts.title || (currentLang === 'en' ? 'CHAMPION!' : '¡CAMPEÓN!');
  if (victoryFxBadge) victoryFxBadge.textContent = `${vObj.icon} ${vObj.name} · ${rarLabel}`;
  if (btnVictorySkip) btnVictorySkip.textContent = opts.skipLabel || (currentLang === 'en' ? 'View Standings ▶' : 'Ver posiciones ▶');
  if (victoryProgressFill) victoryProgressFill.style.width = '0%';

  overlayVictoryStage.classList.remove('hidden');
  const durationMs = opts.durationMs || 3800;
  const startMs = performance.now();

  const state = {
    startMs,
    durationMs,
    opts,
    onDone: opts.onDone || null,
    rafId: null
  };
  victoryStageState = state;

  const stepFrame = (now) => {
    if (victoryStageState !== state) return;
    const elapsedMs = now - startMs;
    const pct = Math.min(100, (elapsedMs / durationMs) * 100);
    if (victoryProgressFill) victoryProgressFill.style.width = `${pct.toFixed(1)}%`;
    renderer.renderVictoryStageFrame(victoryStageCanvas, opts, elapsedMs / 1000, durationMs / 1000);
    if (elapsedMs >= durationMs) {
      closeVictoryShowcase(true);
      return;
    }
    state.rafId = requestAnimationFrame(stepFrame);
  };
  state.rafId = requestAnimationFrame(stepFrame);
}

if (btnVictorySkip) {
  btnVictorySkip.addEventListener('click', () => {
    btnVictorySkip.blur();
    closeVictoryShowcase(true);
  });
}

function handleStateChange(state) {
  syncMobilePlayingChrome();
  if (state !== 'gameover') {
    closeVictoryShowcase(false);
  }
  if (ingameHud) {
    ingameHud.classList.toggle('hidden', state === 'title');
  }
  if (btnTopMenu) {
    btnTopMenu.classList.toggle('hidden', state === 'title');
  }
  if (activeModal) return;
  overlayTitle.classList.toggle('hidden', state !== 'title');
  overlayPause.classList.toggle('hidden', state !== 'paused');
  if (overlayGameover) {
    if (state === 'gameover') {
      gameoverDoubleClaimed = false;
      const r = game.matchResult;
      const showVictoryFirst = Boolean(r && r.winnerName && (r.outcome === 'winner' || r.outcome === 'spectator_end'));
      if (showVictoryFirst && monetization) {
        monetization.happytime();
      }
      if (showVictoryFirst) {
        overlayGameover.classList.add('hidden');
        openVictoryShowcase({
          ribbon: r.outcome === 'winner'
            ? (currentLang === 'en' ? '🏆 VICTORY · YOU WON! 🏆' : '🏆 ¡VICTORIA · GANASTE! 🏆')
            : (currentLang === 'en' ? '🏆 MATCH CHAMPION 🏆' : '🏆 ¡CAMPEÓN DE LA SALA! 🏆'),
          title: r.outcome === 'winner'
            ? (currentLang === 'en' ? `👑 ${r.winnerName}` : `👑 ¡${r.winnerName}!`)
            : `👑 ${r.winnerName}`,
          skin: r.winnerSkin || 'classic',
          hat: r.winnerHat || 'none',
          shirt: r.winnerShirt || 'none',
          backpack: r.winnerBackpack || 'none',
          boots: r.winnerBoots || 'classic',
          trail: r.winnerTrail || 'classic',
          victory: r.winnerVictory || 'classic',
          skipLabel: currentLang === 'en' ? 'Standings ▶' : 'Ver posiciones ▶',
          durationMs: 3800,
          onDone: () => {
            if (game.state === 'gameover' && !activeModal) {
              renderGameOverOverlay();
              overlayGameover.classList.remove('hidden');
            }
          }
        });
      } else {
        renderGameOverOverlay();
        overlayGameover.classList.remove('hidden');
      }
    } else {
      overlayGameover.classList.add('hidden');
    }
  }
  if (state === 'title' || state === 'paused') {
    updateModeSelectorUi(state === 'title');
    if (state === 'paused') showRandomPauseTip();
  }
}

game = new NightHawkGame(ranking, updateHud, handleStateChange, cosmetics, multiplayer);
monetization = new MonetizationManager({
  getGame: () => game,
  cosmetics,
  onCloudDataHydrated: () => {
    cosmetics.data = cosmetics.load();
    if (typeof ranking.loadEntries === 'function') {
      ranking.entries = ranking.loadEntries();
    }
    inputPlayerName.value = ranking.getPlayerName();
    renderProfileIconPicker();
    updateAccountUi();
    updateModeSelectorUi(false);
    if (activeModal === 'shop') renderShop(false);
    if (game) game.emitHud();
  },
  onStateUpdate: () => {
    if (activeModal === 'shop') renderShop(false);
    if (game) game.emitHud();
  },
  onPortalMuteChange: () => {
    if (typeof updateSettingsButtons === 'function') {
      updateSettingsButtons();
    }
  },
  onPortalReady: ({ inviteRoom: portalRoom, isInstantMultiplayer }) => {
    // 1. Si entró con un enlace de invitación de CrazyGames (?sala=XXXX / inviteLink), unirse directo a la sala!
    if (portalRoom && !multiplayer.roomCode) {
      multiplayer.joinRoom(
        portalRoom,
        ranking.getPlayerName(),
        cosmetics.getEquippedSkin().id,
        cosmetics.getEquippedTrail().id,
        game ? game.gameMode : 'free'
      );
      openModal('online');
    } else if (isInstantMultiplayer && !multiplayer.roomCode && !(new URLSearchParams(window.location.search)).get('sala')) {
      // 2. Soporte oficial de Instant Multiplayer de CrazyGames: crear sala privada al instante!
      multiplayer.createRoom(
        ranking.getPlayerName(),
        cosmetics.getEquippedSkin().id,
        cosmetics.getEquippedTrail().id,
        game ? game.gameMode : 'free'
      );
      openModal('online');
    }
  }
});
setInterval(() => {
  if (activeModal === 'shop') {
    updateQuickAdHeaderButtons();
  }
}, 1000);
handleStateChange(game.state);
applyLanguage();
updateFriendsOnlineBadge();
setInterval(() => {
  if (multiplayer.connected && friendsStore.getAll().length > 0) {
    refreshFriendsPresence();
  }
}, 12000);

// Animación suave de la Pantalla de Carga SKYWARD al iniciar
(function runLoadingScreen() {
  if (monetization) monetization.loadingStart();
  if (!loadingScreen) {
    if (monetization) monetization.loadingStop();
    return;
  }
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
      if (monetization) monetization.loadingStop();
      setTimeout(() => {
        loadingScreen.classList.add('fade-out');
        setTimeout(() => loadingScreen.remove(), 500);
      }, 180);
    }
  }, stepMs);
})();

// Conectar al servidor online automáticamente y comprobar ?sala=XXXX en el enlace!
multiplayer.connect();

// Restaurar sesión en la nube (Supabase) y cargar ranking global
(async function initCloudSession() {
  if (cloud.isLoggedIn()) {
    const profile = await cloud.fetchProfile();
    if (profile) {
      hydrateFromCloudProfile(profile);
    } else if (cloud.isLoggedIn()) {
      await cloud.saveProfile(buildCloudSnapshot());
      updateAccountUi();
    }
  }
  const cloudBoard = await cloud.fetchCloudLeaderboard(50);
  cloudLeaderboard = Array.isArray(cloudBoard) ? cloudBoard : [];
  cloudLeaderboardLoaded = true;
  if (cloudLeaderboard.length > 0) {
    ranking.mergeOnlineLeaderboard(cloudLeaderboard);
    if (activeModal === 'ranking') renderRankingTable();
  }
})();
const urlParams = new URLSearchParams(window.location.search);
const inviteRoom = urlParams.get('sala') || (monetization && monetization.getPortalInviteRoom());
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

// Evitar que la rueda del ratón mueva la página padre en portales HTML5 (CrazyGames / Poki) durante la partida
window.addEventListener('wheel', (e) => {
  if (!activeModal && game && game.state === 'playing') {
    e.preventDefault();
  }
}, { passive: false });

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
    requestPauseToggle();
    return;
  }
  if ((e.code === 'Enter' || e.code === 'Space') && game.state === 'title') {
    e.preventDefault();
    applyStartPlayerName();
    game.start();
    return;
  }
  if (game.eliminated && game.state === 'playing') {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      game.cycleSpectateTarget(-1);
      return;
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      game.cycleSpectateTarget(1);
      return;
    }
  }

  const action = resolveAction(e);
  if (action) {
    e.preventDefault();
    game.setInput(action, true);
  }
});

window.addEventListener('keyup', (e) => {
  if (game.eliminated && game.state === 'playing') {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      game.cycleSpectateTarget(-1);
      return;
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      game.cycleSpectateTarget(1);
      return;
    }
  }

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
  multiplayer.identify(name, cosmetics.getEquippedSkin().id);
  game.emitHud();
}

// =============================================================================
// CONTROLES MULTI-TÁCTILES ERGONÓMICOS (PAD DESLIZABLE + SALTO + HÁPTICA + SWIPE)
// =============================================================================
const bindTouchBtn = (id, action, vibrateMs = 0) => {
  const el = document.getElementById(id);
  if (!el) return;
  const activePointers = new Set();
  const down = (e) => {
    e.preventDefault();
    activePointers.add(e.pointerId);
    try { el.setPointerCapture(e.pointerId); } catch {}
    game.setInput(action, true);
    el.classList.add('active');
    if (vibrateMs > 0) hapticTap(vibrateMs);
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
bindTouchBtn('touch-down', 'down', 6);
bindTouchBtn('touch-jump', 'jump', 10);

// Pad izquierdo grande con PUNTO MUERTO (deadzone) cómodo e histéresis:
// - Si apoyas el pulgar en la zona central, ancla ahí tu punto neutro para que micro-movimientos no te hagan correr!
// - Solo empieza a correr al empujar claramente más allá del punto muerto (27px), y frena al regresar (< 20px).
// - Si tocas directo en los extremos ◀ o ▶ (>= 48px del centro), responde al instante como flecha directa.
(function initSlidableThumbPad() {
  const dpad = document.getElementById('touch-dpad');
  const knob = document.getElementById('dpad-knob');
  if (!dpad) return;

  const ENGAGE_DEADZONE_X = 27;
  const RELEASE_DEADZONE_X = 20;
  const DEADZONE_Y = 34;

  let activePointerId = null;
  let anchorX = null;
  let anchorY = null;
  let currentDir = 0; // -1 | 0 | 1

  const applyPadPoint = (clientX, clientY, isInitialDown = false) => {
    const rect = dpad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    if (isInitialDown) {
      const rawFromCenter = clientX - cx;
      // Si apoya el pulgar cerca del centro (< 48px), tomamos su dedo como punto muerto neutro (0 movimiento accidental!).
      // Si toca directo sobre las flechas exteriores ◀ o ▶ (>= 48px), usamos el centro geométrico para respuesta inmediata.
      anchorX = Math.abs(rawFromCenter) < 48 ? clientX : cx;
      anchorY = Math.abs(clientY - cy) < 30 ? clientY : cy;
    }

    const dx = clientX - (anchorX ?? cx);
    const dy = clientY - (anchorY ?? cy);

    // Punto muerto con histéresis suave para que nunca tiemble ni salga corriendo con rozarlo
    let nextDir = currentDir;
    if (currentDir === 0) {
      if (dx <= -ENGAGE_DEADZONE_X) nextDir = -1;
      else if (dx >= ENGAGE_DEADZONE_X) nextDir = 1;
    } else if (currentDir === -1) {
      if (dx >= ENGAGE_DEADZONE_X) nextDir = 1;
      else if (dx > -RELEASE_DEADZONE_X) nextDir = 0;
    } else if (currentDir === 1) {
      if (dx <= -ENGAGE_DEADZONE_X) nextDir = -1;
      else if (dx < RELEASE_DEADZONE_X) nextDir = 0;
    }

    const wantLeft = nextDir === -1;
    const wantRight = nextDir === 1;
    const wantDown = dy >= DEADZONE_Y;

    if (nextDir !== currentDir) {
      currentDir = nextDir;
      if (nextDir !== 0) hapticTap(8);
    }

    game.setInput('left', wantLeft);
    game.setInput('right', wantRight);
    game.setInput('down', wantDown);

    dpad.classList.toggle('is-left', wantLeft);
    dpad.classList.toggle('is-right', wantRight);
    dpad.classList.toggle('is-down', wantDown);

    if (knob) {
      const visualDx = clientX - cx;
      const visualDy = clientY - cy;
      const kx = Math.max(-46, Math.min(46, visualDx * 0.62));
      const ky = Math.max(-12, Math.min(16, visualDy * 0.36));
      knob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    }
  };

  const resetPad = () => {
    activePointerId = null;
    anchorX = null;
    anchorY = null;
    currentDir = 0;
    game.setInput('left', false);
    game.setInput('right', false);
    game.setInput('down', false);
    dpad.classList.remove('is-left', 'is-right', 'is-down');
    if (knob) knob.style.transform = 'translate(0px, 0px)';
  };

  dpad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    activePointerId = e.pointerId;
    try { dpad.setPointerCapture(e.pointerId); } catch {}
    applyPadPoint(e.clientX, e.clientY, true);
  });
  dpad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointerId) return;
    e.preventDefault();
    applyPadPoint(e.clientX, e.clientY, false);
  });
  dpad.addEventListener('pointerup', (e) => {
    if (e.pointerId !== activePointerId) return;
    e.preventDefault();
    resetPad();
  });
  dpad.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== activePointerId) return;
    resetPad();
  });
  dpad.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  dpad.addEventListener('contextmenu', (e) => e.preventDefault());
})();

// Pantalla completa en 1 toque (móvil / tablet) + Emotes táctiles en Sala Online
function toggleMobileFullscreen() {
  const docEl = document.documentElement;
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  if (!fsEl) {
    const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
    if (req) {
      try { req.call(docEl).catch(() => {}); } catch {}
    }
  } else {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) {
      try { exit.call(document).catch(() => {}); } catch {}
    }
  }
}
if (btnIgFullscreen) {
  btnIgFullscreen.addEventListener('click', () => {
    btnIgFullscreen.blur();
    toggleMobileFullscreen();
  });
}
document.addEventListener('fullscreenchange', () => {
  if (btnIgFullscreen) {
    btnIgFullscreen.textContent = document.fullscreenElement ? '🗗' : '⛶';
  }
  renderer.resize();
});
window.addEventListener('orientationchange', () => {
  setTimeout(() => renderer.resize(), 120);
});

if (btnTouchEmoteToggle && touchEmoteDrawer) {
  btnTouchEmoteToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    touchEmoteDrawer.classList.toggle('hidden');
  });
  touchEmoteDrawer.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-touch-emote]');
    if (!chip) return;
    hapticTap(10);
    game.triggerEmote(chip.dataset.touchEmote || '👋');
    touchEmoteDrawer.classList.add('hidden');
  });
}

// Swipe horizontal táctil en carruseles (Modos de Juego, Lobby Online y Categorías de Tienda)
function bindCarouselSwipe(el, onPrev, onNext) {
  if (!el) return;
  let startX = 0;
  let startY = 0;
  let tracking = false;
  el.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    tracking = true;
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!tracking || !e.changedTouches || e.changedTouches.length === 0) return;
    tracking = false;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      hapticTap(7);
      if (dx < 0) onNext();
      else onPrev();
    }
  }, { passive: true });
}
bindCarouselSwipe(
  modeSelector,
  () => btnModePrev && btnModePrev.click(),
  () => btnModeNext && btnModeNext.click()
);
bindCarouselSwipe(
  lobbyModePills,
  () => btnLobbyModePrev && btnLobbyModePrev.click(),
  () => btnLobbyModeNext && btnLobbyModeNext.click()
);
bindCarouselSwipe(
  document.getElementById('shop-cat-tabs'),
  () => { const b = document.getElementById('btn-shop-cat-prev'); if (b) b.click(); },
  () => { const b = document.getElementById('btn-shop-cat-next'); if (b) b.click(); }
);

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
  if (multiplayer.roomCode && multiplayer.roomStatus === 'lobby') {
    openModal('online');
    return;
  }
  game.start(false);
});
if (modeSelector) {
  modeSelector.addEventListener('click', (e) => {
    const card = e.target.closest('[data-mode]');
    if (!card) return;
    requestModeChange(card.dataset.mode);
  });
}
if (btnModePrev) {
  btnModePrev.addEventListener('click', () => {
    const idx = MODE_ORDER.indexOf(game.gameMode);
    const prev = MODE_ORDER[(idx - 1 + MODE_ORDER.length) % MODE_ORDER.length];
    requestModeChange(prev);
  });
}
if (btnModeNext) {
  btnModeNext.addEventListener('click', () => {
    const idx = MODE_ORDER.indexOf(game.gameMode);
    const next = MODE_ORDER[(idx + 1) % MODE_ORDER.length];
    requestModeChange(next);
  });
}
if (modeDotsEl) {
  modeDotsEl.addEventListener('click', (e) => {
    const dot = e.target.closest('[data-dot]');
    if (!dot) return;
    requestModeChange(dot.dataset.dot);
  });
}
if (btnConfirmYes) {
  btnConfirmYes.addEventListener('click', () => {
    const fn = pendingConfirmAction;
    closeConfirmModal();
    if (typeof fn === 'function') fn();
  });
}
if (btnConfirmNo) {
  btnConfirmNo.addEventListener('click', () => {
    closeConfirmModal();
  });
}
if (btnGameoverDouble) {
  btnGameoverDouble.addEventListener('click', () => {
    btnGameoverDouble.blur();
    if (gameoverDoubleClaimed || !monetization || !game.matchResult) return;
    const r = game.matchResult;
    const bonusStars = Math.max(25, Number(r.stars) || 0);
    monetization.requestRewardedAd({
      label: currentLang === 'en' ? `+${bonusStars} ⭐ Bonus Stars` : `+${bonusStars} ⭐ Estrellas Extra`,
      onReward: () => {
        gameoverDoubleClaimed = true;
        cosmetics.addStars(bonusStars);
        r.stars = (Number(r.stars) || 0) + bonusStars;
        if (game && game.sfx) game.sfx.milestone();
        renderGameOverOverlay();
        updateAccountUi();
        game.emitHud();
      }
    });
  });
}
if (btnGameoverRetry) {
  btnGameoverRetry.addEventListener('click', () => {
    btnGameoverRetry.blur();
    if (multiplayer.roomCode) {
      if (multiplayer.isHost()) {
        multiplayer.returnToLobby();
      } else {
        openModal('online');
      }
    } else if (monetization) {
      monetization.maybeShowMidgameAd(() => game.start(true));
    } else {
      game.start(true);
    }
  });
}
if (btnGameoverMenu) {
  btnGameoverMenu.addEventListener('click', () => {
    btnGameoverMenu.blur();
    goToMainMenu();
  });
}
if (btnSpecPrev) {
  btnSpecPrev.addEventListener('click', () => {
    btnSpecPrev.blur();
    game.cycleSpectateTarget(-1);
  });
}
if (btnSpecNext) {
  btnSpecNext.addEventListener('click', () => {
    btnSpecNext.blur();
    game.cycleSpectateTarget(1);
  });
}
btnResume.addEventListener('click', () => { btnResume.blur(); requestPauseToggle(); });
if (btnGotoCheckpoint) {
  btnGotoCheckpoint.addEventListener('click', () => {
    btnGotoCheckpoint.blur();
    game.respawnAtCheckpoint(true);
    game.state = 'playing';
    handleStateChange('playing');
  });
}
if (btnChangeModePause) {
  btnChangeModePause.addEventListener('click', () => {
    btnChangeModePause.blur();
    if (multiplayer.roomCode && multiplayer.roomStatus === 'playing') {
      if (multiplayer.isHost()) {
        openConfirmModal({
          title: currentLang === 'en' ? 'CHANGE MODE FOR EVERYONE?' : '¿CAMBIAR MODO PARA TODOS?',
          message: currentLang === 'en'
            ? 'Returning to the Lobby to change modes will pull all players out of this match and require everyone to tap READY again.'
            : 'Al cambiar el modo de juego como líder, todos saldrán de esta partida, volverán a la Lobby y deberán pulsar ✅ LISTO de nuevo.',
          confirmText: currentLang === 'en' ? '✓ YES, RETURN ALL TO LOBBY' : '✓ SÍ, VOLVER TODOS A LA LOBBY',
          onConfirm: () => {
            multiplayer.returnToLobby();
          }
        });
      } else {
        openModal('online');
      }
      return;
    }
    goToMainMenu();
  });
}
if (btnLeaveRoomPause) {
  btnLeaveRoomPause.addEventListener('click', () => {
    btnLeaveRoomPause.blur();
    multiplayer.leaveRoom();
    updateModeSelectorUi();
    updateOnlineButton();
  });
}
if (btnLogoHome) {
  btnLogoHome.addEventListener('click', () => {
    btnLogoHome.blur();
    goToMainMenu();
  });
}
if (btnTopMenu) {
  btnTopMenu.addEventListener('click', () => {
    btnTopMenu.blur();
    goToMainMenu();
  });
}
if (btnIgPause) {
  btnIgPause.addEventListener('click', () => {
    btnIgPause.blur();
    requestPauseToggle();
  });
}
if (btnIgRoomOpen) {
  btnIgRoomOpen.addEventListener('click', () => {
    btnIgRoomOpen.blur();
    openModal('online');
  });
}
if (btnIgLeaveRoom) {
  btnIgLeaveRoom.addEventListener('click', () => {
    btnIgLeaveRoom.blur();
    multiplayer.leaveRoom();
    updateModeSelectorUi();
    updateOnlineButton();
    if (game.state === 'playing') {
      game.spawnPopup(game.player.x + game.player.w / 2, game.player.y - 24, currentLang === 'en' ? '🚪 Left room' : '🚪 Saliste de la sala', '#38B6FF');
    }
  });
}
if (btnRestartPause) {
  btnRestartPause.addEventListener('click', () => {
    btnRestartPause.blur();
    game.resetWorld(false, { useSoloCheckpoint: false, clearSoloCheckpoint: !game.isInMultiplayerRoom() });
  });
}

btnSettings.addEventListener('click', () => { btnSettings.blur(); activeModal === 'settings' ? closeModal() : openModal('settings'); });
if (btnOpenSettingsPause) btnOpenSettingsPause.addEventListener('click', () => openModal('settings'));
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
  game.resetWorld(false, { useSoloCheckpoint: false, clearSoloCheckpoint: !game.isInMultiplayerRoom() });
});

if (btnOpenRankingTitle) btnOpenRankingTitle.addEventListener('click', () => { applyStartPlayerName(); openModal('ranking'); });
if (btnRankingTop) {
  btnRankingTop.addEventListener('click', () => {
    btnRankingTop.blur();
    activeModal === 'ranking' ? closeModal() : openModal('ranking');
  });
}
if (btnTopRecord) {
  btnTopRecord.addEventListener('click', () => {
    btnTopRecord.blur();
    activeModal === 'ranking' ? closeModal() : openModal('ranking');
  });
}
btnCloseRanking.addEventListener('click', () => closeModal());

btnOnline.addEventListener('click', () => { btnOnline.blur(); activeModal === 'online' ? closeModal() : openModal('online'); });
if (btnOpenOnlineTitle) btnOpenOnlineTitle.addEventListener('click', () => { applyStartPlayerName(); openModal('online'); });
btnCloseOnline.addEventListener('click', () => closeModal());

// Modal Dedicado de Amigos (acceso directo desde la barra superior, Pausa y Salas!)
if (btnFriendsTop) btnFriendsTop.addEventListener('click', () => { btnFriendsTop.blur(); activeModal === 'friends' ? closeModal() : openModal('friends'); });
if (btnOpenFriendsPause) btnOpenFriendsPause.addEventListener('click', () => openModal('friends'));
if (btnOnlineToFriends) btnOnlineToFriends.addEventListener('click', () => openModal('friends'));
if (btnFriendsToRooms) btnFriendsToRooms.addEventListener('click', () => openModal('online'));
if (btnCloseFriends) btnCloseFriends.addEventListener('click', () => closeModal());

if (btnOpenShopTitle) btnOpenShopTitle.addEventListener('click', () => { applyStartPlayerName(); openModal('shop'); });
if (btnShopTop) {
  btnShopTop.addEventListener('click', () => {
    btnShopTop.blur();
    activeModal === 'shop' ? closeModal() : openModal('shop');
  });
}
if (btnTopStars) {
  btnTopStars.addEventListener('click', () => {
    btnTopStars.blur();
    activeModal === 'shop' ? closeModal() : openModal('shop');
  });
}
btnCloseShop.addEventListener('click', () => closeModal());

// Modal Cuenta en la Nube (Iniciar sesión / Registrarse / Sincronizar / Cerrar sesión + Cambiar Nombre)
btnAccount.addEventListener('click', () => { btnAccount.blur(); activeModal === 'account' ? closeModal() : openModal('account'); });
btnCloseAccount.addEventListener('click', () => closeModal());
if (btnSaveName) {
  btnSaveName.addEventListener('click', () => {
    applyStartPlayerName();
    updateAccountUi();
    const msg = currentLang === 'en' ? `Name updated to "${ranking.getPlayerName()}"!` : `¡Nombre cambiado a "${ranking.getPlayerName()}"!`;
    if (cloud.isLoggedIn()) setAccountInFeedback(msg);
    else setAccountFeedback(msg);
  });
}
tabAuthLogin.addEventListener('click', () => switchAuthMode('login'));
tabAuthSignup.addEventListener('click', () => switchAuthMode('signup'));

accountAuthForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = inputAuthEmail.value.trim();
  const password = inputAuthPassword.value;
  btnAuthSubmit.disabled = true;
  setAccountFeedback(currentLang === 'en' ? 'Connecting to cloud...' : 'Conectando con la nube...');

  try {
    if (authMode === 'signup') {
      const chosenName = ranking.setPlayerName(inputAuthName.value.trim() || ranking.getPlayerName());
      inputPlayerName.value = chosenName;
      const res = await cloud.signUp(email, password, chosenName, currentLang);
      if (!res.ok) {
        setAccountFeedback(res.error, true);
        return;
      }
      inputAuthPassword.value = '';
      setAccountFeedback('');
      const saved = await cloud.saveProfile(buildCloudSnapshot());
      updateAccountUi();
      if (saved.ok) {
        setAccountInFeedback(currentLang === 'en'
          ? 'Account created! Your current progress is now saved in the cloud.'
          : '¡Cuenta creada! Todo tu progreso actual ya está guardado en la nube.');
      } else {
        setAccountInFeedback(currentLang === 'en'
          ? 'Account created, but cloud table permissions are pending.'
          : 'Cuenta creada, pero falta habilitar permisos en la tabla de Supabase.', true);
      }
    } else {
      const res = await cloud.signIn(email, password, currentLang);
      if (!res.ok) {
        setAccountFeedback(res.error, true);
        return;
      }
      inputAuthPassword.value = '';
      setAccountFeedback('');
      const profile = await cloud.fetchProfile();
      if (profile) {
        hydrateFromCloudProfile(profile);
        setAccountInFeedback(currentLang === 'en'
          ? 'Welcome back! Your cloud progress has been restored.'
          : '¡Bienvenido de vuelta! Se cargó tu progreso desde la nube.');
      } else {
        const saved = await cloud.saveProfile(buildCloudSnapshot());
        updateAccountUi();
        if (saved.ok) {
          setAccountInFeedback(currentLang === 'en'
            ? 'Signed in! Your current progress is now backed up.'
            : '¡Sesión iniciada! Tu progreso actual se guardó en la nube.');
        } else {
          setAccountInFeedback(currentLang === 'en'
            ? 'Signed in, but could not sync to cloud yet.'
            : 'Sesión iniciada, pero aún no se pudo guardar en la nube.', true);
        }
      }
    }
  } finally {
    btnAuthSubmit.disabled = false;
  }
});

btnCloudSync.addEventListener('click', async () => {
  btnCloudSync.disabled = true;
  game.commitCurrentScore();
  setAccountInFeedback(currentLang === 'en' ? 'Syncing to cloud...' : 'Guardando en la nube...');
  const res = await cloud.saveProfile(buildCloudSnapshot());
  btnCloudSync.disabled = false;
  updateAccountUi();
  if (res.ok) {
    setAccountInFeedback(currentLang === 'en' ? 'Progress synced to cloud!' : '¡Progreso sincronizado en la nube!');
  } else {
    setAccountInFeedback(currentLang === 'en' ? 'Could not sync right now. Try again.' : 'No se pudo sincronizar ahora. Intenta de nuevo.', true);
  }
});

btnAuthLogout.addEventListener('click', async () => {
  btnAuthLogout.disabled = true;
  game.commitCurrentScore();
  await cloud.saveProfile(buildCloudSnapshot());
  await cloud.signOut();
  btnAuthLogout.disabled = false;
  updateAccountUi();
  setAccountFeedback(currentLang === 'en' ? 'Signed out cleanly.' : 'Sesión cerrada correctamente.');
});

// Lista de Amigos en Modal Dedicado (Agregar, Ver estado en vivo, Unirse a su sala y Eliminar!)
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
    openModal('online');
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

// Controles de la Lobby de Sala (Carrusel de Modo del Líder, Listo, Iniciar para todos, Volver a Lobby)
if (lobbyModePills) {
  lobbyModePills.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-lobby-mode]');
    if (!pill || !multiplayer.isHost()) return;
    requestModeChange(pill.dataset.lobbyMode);
  });
}
if (btnLobbyModePrev) {
  btnLobbyModePrev.addEventListener('click', () => {
    if (!multiplayer.isHost()) return;
    const cur = multiplayer.roomMode || game.gameMode;
    const idx = MODE_ORDER.indexOf(cur);
    const prev = MODE_ORDER[(idx - 1 + MODE_ORDER.length) % MODE_ORDER.length];
    requestModeChange(prev);
  });
}
if (btnLobbyModeNext) {
  btnLobbyModeNext.addEventListener('click', () => {
    if (!multiplayer.isHost()) return;
    const cur = multiplayer.roomMode || game.gameMode;
    const idx = MODE_ORDER.indexOf(cur);
    const next = MODE_ORDER[(idx + 1) % MODE_ORDER.length];
    requestModeChange(next);
  });
}
if (lobbyModeDots) {
  lobbyModeDots.addEventListener('click', (e) => {
    if (!multiplayer.isHost()) return;
    const dot = e.target.closest('[data-lobby-dot]');
    if (!dot) return;
    requestModeChange(dot.dataset.lobbyDot);
  });
}
if (btnLobbyContact) {
  btnLobbyContact.addEventListener('click', () => {
    btnLobbyContact.blur();
    if (!multiplayer.isHost() || multiplayer.roomStatus === 'playing') return;
    multiplayer.setRoomContact(!multiplayer.roomContact);
  });
}
if (btnLobbyReady) {
  btnLobbyReady.addEventListener('click', () => {
    btnLobbyReady.blur();
    multiplayer.setReady(!multiplayer.localReady);
  });
}
if (btnLobbyStart) {
  btnLobbyStart.addEventListener('click', () => {
    btnLobbyStart.blur();
    setOnlineFeedback('');
    multiplayer.startMatch();
  });
}
if (btnLobbyReturn) {
  btnLobbyReturn.addEventListener('click', () => {
    btnLobbyReturn.blur();
    multiplayer.returnToLobby();
  });
}

// Acciones de Salas Online (máximo 8 jugadores por sala, sincroniza el modo elegido!)
btnCreateRoom.addEventListener('click', () => {
  applyStartPlayerName();
  multiplayer.createRoom(ranking.getPlayerName(), cosmetics.getEquippedSkin().id, cosmetics.getEquippedTrail().id, game.gameMode);
});
btnJoinGlobal.addEventListener('click', () => {
  applyStartPlayerName();
  multiplayer.joinRoom('GLOBAL', ranking.getPlayerName(), cosmetics.getEquippedSkin().id, cosmetics.getEquippedTrail().id, game.gameMode);
});
btnJoinRoom.addEventListener('click', () => {
  applyStartPlayerName();
  const code = inputRoomCode.value.trim().toUpperCase();
  if (!code) {
    setOnlineFeedback(currentLang === 'en' ? 'Enter a room code (e.g. SKY1) or join GLOBAL.' : 'Escribe un código de sala (ej. SKY1) o entra a GLOBAL.', true);
    return;
  }
  multiplayer.joinRoom(code, ranking.getPlayerName(), cosmetics.getEquippedSkin().id, cosmetics.getEquippedTrail().id, game.gameMode);
  inputRoomCode.value = '';
});
btnLeaveRoom.addEventListener('click', () => {
  multiplayer.leaveRoom();
  setOnlineFeedback(currentLang === 'en' ? 'Left room. Back to solo climb.' : 'Saliste de la sala. Ahora estás en modo solitario.');
});
btnCopyInvite.addEventListener('click', async () => {
  if (!multiplayer.roomCode) return;
  const inviteUrl = monetization ? monetization.buildInviteUrl(multiplayer.roomCode) : `${window.location.origin}/?sala=${multiplayer.roomCode}`;
  try {
    await navigator.clipboard.writeText(inviteUrl);
    btnCopyInvite.classList.add('copied');
    btnCopyInvite.textContent = '✓';
    setTimeout(() => {
      btnCopyInvite.classList.remove('copied');
      btnCopyInvite.textContent = '📋';
    }, 1500);
    setOnlineFeedback(currentLang === 'en' ? `Link copied! Share it: ${inviteUrl}` : `¡Enlace copiado! Compártelo: ${inviteUrl}`);
  } catch {
    inputRoomCode.value = inviteUrl;
    setOnlineFeedback(inviteUrl);
  }
});

if (btnShareInvite) {
  btnShareInvite.addEventListener('click', async () => {
    if (!multiplayer.roomCode) return;
    const inviteUrl = monetization ? monetization.buildInviteUrl(multiplayer.roomCode) : `${window.location.origin}/?sala=${multiplayer.roomCode}`;
    const shareText = currentLang === 'en'
      ? `🚀 Join my SKYWARD room (${multiplayer.roomCode}) and climb with me!`
      : `🚀 ¡Únete a mi sala ${multiplayer.roomCode} en SKYWARD y compitamos en vivo!`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SKYWARD Online',
          text: shareText,
          url: inviteUrl
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${inviteUrl}`)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  });
}

document.querySelectorAll('.emote-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    game.triggerEmote(btn.dataset.emote || '👋');
    setOnlineFeedback(currentLang === 'en' ? `Sent ${btn.dataset.emote} to room!` : `¡Enviaste ${btn.dataset.emote} a la sala!`);
  });
});

// Pestañas y accesos del Ranking (🌍 Global solo cuentas registradas + 👥 Amigos)
if (tabRankingGlobal) tabRankingGlobal.addEventListener('click', () => setRankingTab('global'));
if (tabRankingFriends) tabRankingFriends.addEventListener('click', () => setRankingTab('friends'));
if (rankingFooterNote) {
  rankingFooterNote.addEventListener('click', (e) => {
    if (e.target.closest('#btn-rank-open-account')) openModal('account');
    else if (e.target.closest('#btn-rank-open-friends')) openModal('friends');
  });
}

window.__brisaGame = game;
window.addEventListener('resize', () => renderer.resize());

let lastTs = performance.now();
function loop(ts) {
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;
  if (!monetization || !monetization.adInProgress) {
    game.update(dt);
  }
  renderer.render(game);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
