/**
 * Sistema de Clasificación / Ranking para competir con amigos en BRISA ALTA.
 * - Guarda automáticamente el mejor puntaje de cada jugador en localStorage.
 * - Permite cambiar de nombre para turnarse en el mismo dispositivo.
 * - Genera e importa códigos cortos verificables (BRISA-NOMBRE-240M-...) para competir
 *   con amigos desde otros dispositivos vía WhatsApp/Discord.
 */

const STORAGE_KEY = 'brisa_alta_ranking_v1';
const PLAYER_KEY = 'brisa_alta_player_name_v1';

const AVATAR_COLORS = ['#3EC94D', '#38B6FF', '#F25555', '#F2B830', '#9E7BFF', '#FF8552', '#26B59C'];

function hashColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function sanitizeName(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ _-]/g, '')
    .slice(0, 14);
  return cleaned || 'Explorador';
}

function checksum(name, meters, stars, falls) {
  const str = `${name.toUpperCase()}|${meters}|${stars}|${falls}|BRISA9`;
  let acc = 7;
  for (let i = 0; i < str.length; i++) {
    acc = (acc * 33 + str.charCodeAt(i)) % 9973;
  }
  return acc.toString(36).toUpperCase().padStart(3, '0');
}

export class RankingStore {
  constructor() {
    this.entries = this.loadEntries();
    this.currentPlayer = sanitizeName(localStorage.getItem(PLAYER_KEY) || 'Jugador 1');
  }

  loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // Limpiar automáticamente cualquier bot heredado: ¡solo jugadores reales!
          const realOnly = parsed.filter((e) => !e.isBot);
          if (realOnly.length !== parsed.length) {
            this.saveEntries(realOnly);
          }
          return this.sortEntries(realOnly);
        }
      }
    } catch {
      // ignorar almacenamiento corrupto
    }
    return [];
  }

  saveEntries(list) {
    this.entries = this.sortEntries(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.entries));
    } catch {
      // ignorar si localStorage no está disponible
    }
  }

  sortEntries(list) {
    return [...list].sort((a, b) => {
      if (b.meters !== a.meters) return b.meters - a.meters;
      if (b.stars !== a.stars) return b.stars - a.stars;
      return (a.time || 9999) - (b.time || 9999);
    });
  }

  getPlayerName() {
    return this.currentPlayer;
  }

  setPlayerName(name) {
    this.currentPlayer = sanitizeName(name);
    try {
      localStorage.setItem(PLAYER_KEY, this.currentPlayer);
    } catch {
      // ignorar
    }
    if (typeof this.onChange === 'function') {
      this.onChange();
    }
    return this.currentPlayer;
  }

  getTop(limit = 15) {
    return this.entries.slice(0, limit);
  }

  getPlayerEntry(name = this.currentPlayer) {
    const key = name.toLowerCase();
    return this.entries.find((e) => e.name.toLowerCase() === key) || null;
  }

  getPlayerBest(name = this.currentPlayer) {
    const found = this.getPlayerEntry(name);
    return found ? found.meters : 0;
  }

  applyCloudProfile(profile) {
    if (!profile) return;
    const cleanName = sanitizeName(profile.display_name || this.currentPlayer);
    this.setPlayerName(cleanName);
    const cloudMeters = Math.max(0, Math.round(Number(profile.best_height) || 0));
    const cloudTime = Math.max(0, Number(profile.best_time) || 0);
    if (cloudMeters > 0) {
      this.submitScore({
        name: cleanName,
        meters: cloudMeters,
        stars: Math.max(0, Math.round(Number(profile.stars) || 0)),
        falls: 0,
        time: cloudTime,
        isImported: false
      });
    }
  }

  getGlobalBest() {
    return this.entries.length > 0 ? this.entries[0].meters : 0;
  }

  /**
   * Fusiona puntajes recibidos desde el Ranking Online del servidor WebSocket.
   */
  mergeOnlineLeaderboard(onlineList) {
    if (!Array.isArray(onlineList) || onlineList.length === 0) return;
    let changed = false;
    const list = [...this.entries];

    for (const remote of onlineList) {
      const cleanName = sanitizeName(remote.name);
      const m = Math.max(0, Math.round(remote.meters || 0));
      if (!cleanName || m < 5) continue;
      const key = cleanName.toLowerCase();
      const idx = list.findIndex((e) => e.name.toLowerCase() === key);
      if (idx >= 0) {
        if (m > list[idx].meters) {
          list[idx] = {
            ...list[idx],
            meters: m,
            stars: Math.max(list[idx].stars || 0, remote.stars || 0),
            falls: remote.falls ?? list[idx].falls,
            time: remote.time ?? list[idx].time,
            isBot: false,
            online: true
          };
          changed = true;
        }
      } else {
        list.push({
          name: cleanName,
          meters: m,
          stars: remote.stars || 0,
          falls: remote.falls || 0,
          time: remote.time || 0,
          color: hashColor(cleanName),
          isBot: false,
          online: true
        });
        changed = true;
      }
    }

    if (changed) {
      this.saveEntries(list);
    }
  }

  /**
   * Guarda/actualiza el mejor puntaje de un jugador.
   * Devuelve { improved: boolean, rank: number, entry: Object }
   */
  submitScore({ name = this.currentPlayer, meters = 0, stars = 0, falls = 0, time = 0, isImported = false }) {
    const cleanName = sanitizeName(name);
    const m = Math.max(0, Math.round(meters));
    const s = Math.max(0, Math.round(stars));
    const f = Math.max(0, Math.round(falls));
    const t = Math.max(0, Number(time) || 0);

    if (m <= 0) {
      return { improved: false, rank: -1, entry: null };
    }

    const idx = this.entries.findIndex((e) => e.name.toLowerCase() === cleanName.toLowerCase());
    let improved = false;
    let entry;

    if (idx >= 0) {
      const prev = this.entries[idx];
      if (m > prev.meters || (m === prev.meters && s > prev.stars)) {
        entry = {
          name: cleanName,
          meters: m,
          stars: s,
          falls: f,
          time: t,
          color: prev.color || hashColor(cleanName),
          isBot: false,
          isImported
        };
        this.entries[idx] = entry;
        improved = true;
      } else {
        entry = prev;
      }
    } else {
      entry = {
        name: cleanName,
        meters: m,
        stars: s,
        falls: f,
        time: t,
        color: hashColor(cleanName),
        isBot: false,
        isImported
      };
      this.entries.push(entry);
      improved = true;
    }

    this.saveEntries(this.entries);
    if (improved && !isImported && typeof this.onChange === 'function') {
      this.onChange();
    }
    const rank = this.entries.findIndex((e) => e.name.toLowerCase() === cleanName.toLowerCase()) + 1;
    return { improved, rank, entry };
  }

  clearBots() {
    const filtered = this.entries.filter((e) => !e.isBot);
    this.saveEntries(filtered);
  }

  /**
   * Genera un código corto para enviar a un amigo (por WhatsApp/Discord)
   */
  exportShareCode(entry) {
    if (!entry || entry.meters <= 0) return '';
    const safeName = entry.name.replace(/\s+/g, '_');
    const sec = Math.round((entry.time || 0) * 10);
    const sig = checksum(safeName, entry.meters, entry.stars, entry.falls);
    return `SKYWARD-${safeName}-${entry.meters}M-${entry.stars}E-${entry.falls}C-${sec}T-${sig}`;
  }

  /**
   * Importa el código compartido por un amigo al ranking local
   */
  importShareCode(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    const parts = code.split('-');
    if (parts.length !== 7 || (parts[0] !== 'SKYWARD' && parts[0] !== 'BRISA')) {
      return { ok: false, error: 'Formato inválido. Ejemplo: SKYWARD-ANA-215M-12E-1C-950T-XXX' };
    }

    const rawName = parts[1];
    const meters = parseInt(parts[2].replace('M', ''), 10);
    const stars = parseInt(parts[3].replace('E', ''), 10);
    const falls = parseInt(parts[4].replace('C', ''), 10);
    const tenths = parseInt(parts[5].replace('T', ''), 10);
    const sig = parts[6];

    if ([meters, stars, falls, tenths].some((n) => Number.isNaN(n) || n < 0)) {
      return { ok: false, error: 'El código tiene datos numéricos inválidos.' };
    }

    if (checksum(rawName, meters, stars, falls) !== sig) {
      return { ok: false, error: 'Código no verificado (revisa que esté completo).' };
    }

    const displayName = rawName.replace(/_/g, ' ');
    const res = this.submitScore({
      name: displayName,
      meters,
      stars,
      falls,
      time: tenths / 10,
      isImported: true
    });

    return { ok: true, name: displayName, meters, rank: res.rank };
  }
}
