/**
 * Cliente ligero de Cuentas y Guardado en la Nube para SKYWARD (Supabase Auth + PostgREST).
 * - Sin dependencias externas (100% fetch nativo compatible con PWA, PC y móvil).
 * - Soporta Registro (correo + contraseña), Inicio de Sesión, Renovación automática de token,
 *   Guardado/Carga del perfil completo (récord, estrellas, skins, estelas, amigos)
 *   y Ranking Global en la nube.
 */

const SUPABASE_URL = 'https://lscnbllqvomcauzdtyzi.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tz8dUHmwxDC_WomZW_oxsg_SypwQD9o';
const SESSION_KEY = 'skyward_cloud_session_v1';

function translateAuthError(rawMsg, lang = 'es') {
  const m = String(rawMsg || '').toLowerCase();
  if (lang === 'en') {
    if (m.includes('invalid login credentials')) return 'Incorrect email or password.';
    if (m.includes('user already registered') || m.includes('already been registered')) return 'This email is already registered. Try signing in!';
    if (m.includes('password should be at least')) return 'Password must be at least 6 characters.';
    if (m.includes('unable to validate email') || m.includes('invalid format')) return 'Please enter a valid email address.';
    if (m.includes('email not confirmed')) return 'Please confirm your email address before signing in.';
    if (m.includes('rate limit') || m.includes('too many requests')) return 'Too many attempts. Wait a few seconds and try again.';
    return rawMsg || 'Connection error. Please try again.';
  }
  if (m.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (m.includes('user already registered') || m.includes('already been registered')) return 'Ese correo ya está registrado. ¡Prueba iniciar sesión!';
  if (m.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.';
  if (m.includes('unable to validate email') || m.includes('invalid format')) return 'Escribe un correo electrónico válido.';
  if (m.includes('email not confirmed')) return 'Debes confirmar tu correo antes de iniciar sesión.';
  if (m.includes('rate limit') || m.includes('too many requests')) return 'Demasiados intentos. Espera unos segundos e intenta de nuevo.';
  return rawMsg || 'Error de conexión con la nube. Intenta de nuevo.';
}

export class CloudAccount {
  constructor(callbacks = {}) {
    this.onAuthChange = callbacks.onAuthChange || (() => {});
    this.onSyncStatus = callbacks.onSyncStatus || (() => {});
    this.session = this.loadSession();
    this.lastSyncedAt = null;
    this.syncTimer = null;
    this.syncing = false;
  }

  loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.access_token && parsed.user && parsed.user.id) {
        return parsed;
      }
    } catch {
      // ignore corrupted session
    }
    return null;
  }

  saveSession(data) {
    if (!data || !data.access_token || !data.user) {
      this.session = null;
      try { localStorage.removeItem(SESSION_KEY); } catch {}
      this.onAuthChange(null);
      return;
    }
    const expiresAt = data.expires_at
      ? Number(data.expires_at)
      : Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600);
    this.session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || (this.session && this.session.refresh_token) || '',
      expires_at: expiresAt,
      user: {
        id: data.user.id,
        email: data.user.email || ''
      }
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(this.session));
    } catch {}
    this.onAuthChange(this.session.user);
  }

  isLoggedIn() {
    return Boolean(this.session && this.session.access_token && this.session.user);
  }

  getUser() {
    return this.session ? this.session.user : null;
  }

  async ensureFreshToken() {
    if (!this.session) return false;
    const now = Math.floor(Date.now() / 1000);
    if (this.session.expires_at && this.session.expires_at - now > 90) {
      return true;
    }
    if (!this.session.refresh_token) {
      this.saveSession(null);
      return false;
    }
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refresh_token: this.session.refresh_token })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.access_token) {
        this.saveSession(null);
        return false;
      }
      this.saveSession(json);
      return true;
    } catch {
      // Offline temporario: mantener sesión actual en memoria
      return true;
    }
  }

  async signUp(email, password, displayName = 'Explorador', lang = 'es') {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: lang === 'en' ? 'Enter a valid email.' : 'Escribe un correo válido.' };
    }
    if (!password || password.length < 6) {
      return { ok: false, error: lang === 'en' ? 'Password must be at least 6 characters.' : 'La contraseña debe tener mínimo 6 caracteres.' };
    }
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          data: { display_name: displayName }
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json.msg || json.error_description || json.message || 'Sign up failed';
        return { ok: false, error: translateAuthError(msg, lang) };
      }
      if (!json.access_token) {
        // Si Confirm email estuviera activo en el proyecto
        return {
          ok: false,
          needsConfirmation: true,
          error: lang === 'en'
            ? 'Account created! Check your email to confirm, then sign in.'
            : '¡Cuenta creada! Revisa tu correo para confirmarla y luego inicia sesión.'
        };
      }
      this.saveSession(json);
      return { ok: true, user: this.session.user };
    } catch {
      return { ok: false, error: lang === 'en' ? 'Could not reach cloud server.' : 'No se pudo conectar al servidor en la nube.' };
    }
  }

  async signIn(email, password, lang = 'es') {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: lang === 'en' ? 'Enter a valid email.' : 'Escribe un correo válido.' };
    }
    if (!password) {
      return { ok: false, error: lang === 'en' ? 'Enter your password.' : 'Escribe tu contraseña.' };
    }
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: cleanEmail, password })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.access_token) {
        const msg = json.msg || json.error_description || json.message || 'Invalid login credentials';
        return { ok: false, error: translateAuthError(msg, lang) };
      }
      this.saveSession(json);
      return { ok: true, user: this.session.user };
    } catch {
      return { ok: false, error: lang === 'en' ? 'Could not reach cloud server.' : 'No se pudo conectar al servidor en la nube.' };
    }
  }

  async signOut() {
    if (this.syncTimer) {
      clearTimeout(this.syncTimer);
      this.syncTimer = null;
    }
    if (this.session && this.session.access_token) {
      try {
        await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${this.session.access_token}`
          }
        });
      } catch {
        // Ignorar error de red al cerrar sesión
      }
    }
    this.lastSyncedAt = null;
    this.saveSession(null);
  }

  async fetchProfile() {
    if (!await this.ensureFreshToken()) return null;
    const uid = this.session.user.id;
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(uid)}&select=*`, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${this.session.access_token}`
        }
      });
      if (!res.ok) return null;
      const rows = await res.json().catch(() => []);
      return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    } catch {
      return null;
    }
  }

  async saveProfile(snapshot) {
    if (!await this.ensureFreshToken()) return { ok: false };
    const uid = this.session.user.id;
    this.syncing = true;
    this.onSyncStatus('syncing');

    const payload = {
      id: uid,
      display_name: String(snapshot.display_name || 'Explorador').slice(0, 14),
      best_height: Math.max(0, Math.round(Number(snapshot.best_height) || 0)),
      best_time: Math.max(0, Number(snapshot.best_time) || 0),
      stars: Math.max(0, Math.round(Number(snapshot.stars) || 0)),
      owned_skins: Array.isArray(snapshot.owned_skins) ? snapshot.owned_skins : ['classic'],
      equipped_skin: String(snapshot.equipped_skin || 'classic'),
      owned_trails: Array.isArray(snapshot.owned_trails) ? snapshot.owned_trails : ['classic'],
      equipped_trail: String(snapshot.equipped_trail || 'classic'),
      friends: Array.isArray(snapshot.friends) ? snapshot.friends : [],
      updated_at: new Date().toISOString()
    };

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?on_conflict=id`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${this.session.access_token}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation'
        },
        body: JSON.stringify(payload)
      });
      this.syncing = false;
      if (!res.ok) {
        this.onSyncStatus('error');
        return { ok: false };
      }
      this.lastSyncedAt = new Date();
      this.onSyncStatus('saved', this.lastSyncedAt);
      return { ok: true, profile: payload };
    } catch {
      this.syncing = false;
      this.onSyncStatus('error');
      return { ok: false };
    }
  }

  async fetchCloudLeaderboard(limit = 25) {
    try {
      const headers = { apikey: SUPABASE_KEY };
      if (this.session && this.session.access_token) {
        headers.Authorization = `Bearer ${this.session.access_token}`;
      }
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/profiles?select=id,display_name,best_height,best_time,stars,equipped_skin&best_height=gt.0&order=best_height.desc&limit=${limit}`,
        { headers }
      );
      if (!res.ok) return [];
      const rows = await res.json().catch(() => []);
      if (!Array.isArray(rows)) return [];
      return rows.map((r) => ({
        id: r.id || null,
        name: r.display_name || 'Explorador',
        meters: Math.max(0, Math.round(Number(r.best_height) || 0)),
        stars: Math.max(0, Math.round(Number(r.stars) || 0)),
        falls: 0,
        time: Number(r.best_time) || 0,
        skin: r.equipped_skin || 'classic',
        registered: true
      }));
    } catch {
      return [];
    }
  }

  scheduleSync(getSnapshotFn, delayMs = 1200) {
    if (!this.isLoggedIn()) return;
    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => {
      this.syncTimer = null;
      if (this.isLoggedIn()) {
        this.saveProfile(getSnapshotFn());
      }
    }, delayMs);
  }
}
