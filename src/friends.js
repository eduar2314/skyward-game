/**
 * Gestión persistente de la Lista de Amigos de SKYWARD (localStorage).
 * Permite agregar amigos por nombre (o con 1 clic desde una sala online),
 * ver si están conectados en vivo y eliminarlos en cualquier momento.
 */

const FRIENDS_KEY = 'skyward_friends_v1';

function sanitizeFriendName(raw) {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ _-]/g, '')
    .slice(0, 14);
}

export class FriendsStore {
  constructor() {
    this.friends = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(FRIENDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [];
  }

  save() {
    try {
      localStorage.setItem(FRIENDS_KEY, JSON.stringify(this.friends));
    } catch {
      // ignore storage quota errors
    }
  }

  getAll() {
    return this.friends;
  }

  has(name) {
    const key = sanitizeFriendName(name).toLowerCase();
    if (!key) return false;
    return this.friends.some((f) => f.name.toLowerCase() === key);
  }

  add(rawName, myName = '') {
    const clean = sanitizeFriendName(rawName);
    if (!clean) {
      return { ok: false, error: 'Escribe el nombre de tu amigo.' };
    }
    if (myName && clean.toLowerCase() === sanitizeFriendName(myName).toLowerCase()) {
      return { ok: false, error: 'No puedes agregarte a ti mismo.' };
    }
    if (this.has(clean)) {
      return { ok: false, error: `"${clean}" ya está en tu lista de amigos.` };
    }
    const entry = {
      name: clean,
      addedAt: Date.now()
    };
    this.friends.unshift(entry);
    this.save();
    return { ok: true, friend: entry };
  }

  remove(name) {
    const key = sanitizeFriendName(name).toLowerCase();
    const before = this.friends.length;
    this.friends = this.friends.filter((f) => f.name.toLowerCase() !== key);
    if (this.friends.length !== before) {
      this.save();
      return true;
    }
    return false;
  }
}
