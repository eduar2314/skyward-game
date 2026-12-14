/**
 * Tienda Cosmética con Estrellas de SKYWARD (100% estética, cero pay-to-win!):
 * - 16 Skins de Explorador con accesorios propios (visibles en vivo en Multijugador Online!)
 * - 7 Estelas de salto y carrera
 * - Banco de Estrellas persistente en localStorage (con 20 ⭐ de bienvenida!)
 */

const STORAGE_KEY = 'brisa_alta_cosmetics_v1';

export const SKINS = [
  {
    id: 'classic',
    name: 'Explorador Clásico',
    icon: '🧭',
    cost: 0,
    tunic: '#35C44F',
    tunicDark: '#23943B',
    scarf: '#EA5B50',
    hat: '#35C44F',
    hatDark: '#23943B',
    hair: '#6B4226',
    boots: '#6E4226',
    pack: '#8E4F20',
    goggles: '#6EEBFF',
    gogglesFrame: '#F2B830',
    accent: '#FFFDF4',
    style: 'classic'
  },
  {
    id: 'astronaut',
    name: 'Astronauta Orbital',
    icon: '🚀',
    cost: 15,
    tunic: '#F2F7FF',
    tunicDark: '#C4D4EB',
    scarf: '#38B6FF',
    hat: '#FFFFFF',
    hatDark: '#D2DFF2',
    hair: '#2B3A54',
    boots: '#4C5E7A',
    pack: '#B8C8DF',
    goggles: '#FFD84D',
    gogglesFrame: '#3A4A66',
    accent: '#FF5C5C',
    style: 'astronaut'
  },
  {
    id: 'volcano',
    name: 'Guerrero Volcánico',
    icon: '🔥',
    cost: 25,
    tunic: '#4A3636',
    tunicDark: '#2E2022',
    scarf: '#FF6B2B',
    hat: '#3D2A2C',
    hatDark: '#24181A',
    hair: '#FF9E42',
    boots: '#2B1D1E',
    pack: '#7A3828',
    goggles: '#FFE066',
    gogglesFrame: '#FF5A2B',
    accent: '#FF9A3C',
    style: 'volcano'
  },
  {
    id: 'cat',
    name: 'Gatito Espacial',
    icon: '🐱',
    cost: 30,
    tunic: '#FF9EB8',
    tunicDark: '#E06C8E',
    scarf: '#FFE46B',
    hat: '#FFF2E6',
    hatDark: '#E6CBB3',
    hair: '#F59B6E',
    boots: '#D9728E',
    pack: '#FFCADB',
    goggles: '#6EEBFF',
    gogglesFrame: '#FF85A8',
    accent: '#FFFFFF',
    style: 'cat'
  },
  {
    id: 'frog',
    name: 'Ranita Saltarina',
    icon: '🐸',
    cost: 30,
    tunic: '#62D94A',
    tunicDark: '#3BA327',
    scarf: '#FFE45E',
    hat: '#62D94A',
    hatDark: '#3BA327',
    hair: '#2D821E',
    boots: '#FF9E3D',
    pack: '#4BB835',
    goggles: '#FFFCE0',
    gogglesFrame: '#2D821E',
    accent: '#E2FF9E',
    style: 'frog'
  },
  {
    id: 'crystal',
    name: 'Mago de Cristal',
    icon: '💎',
    cost: 35,
    tunic: '#2BB8C8',
    tunicDark: '#1C8494',
    scarf: '#A56CFF',
    hat: '#6E4EE8',
    hatDark: '#4D32B8',
    hair: '#E6F9FF',
    boots: '#3B2C6E',
    pack: '#4CC9F0',
    goggles: '#B8FCFF',
    gogglesFrame: '#F7CE5B',
    accent: '#C8FCFF',
    style: 'crystal'
  },
  {
    id: 'pirate',
    name: 'Pirata de Nubes',
    icon: '🏴‍☠️',
    cost: 35,
    tunic: '#2B4470',
    tunicDark: '#1B2D4F',
    scarf: '#E63946',
    hat: '#222838',
    hatDark: '#131722',
    hair: '#5C3A21',
    boots: '#4A2C18',
    pack: '#8C5324',
    goggles: '#FFE066',
    gogglesFrame: '#D49818',
    accent: '#FFF8E0',
    style: 'pirate'
  },
  {
    id: 'penguin',
    name: 'Pingüino Polar',
    icon: '🐧',
    cost: 40,
    tunic: '#2C3A52',
    tunicDark: '#1A2438',
    scarf: '#5CE1FF',
    hat: '#2C3A52',
    hatDark: '#1A2438',
    hair: '#1A2438',
    boots: '#FF982E',
    pack: '#8CE8FF',
    goggles: '#FFFFFF',
    gogglesFrame: '#38B6FF',
    accent: '#FFFFFF',
    style: 'penguin'
  },
  {
    id: 'robot',
    name: 'Bot-09 Neón',
    icon: '🤖',
    cost: 45,
    tunic: '#9AB0C9',
    tunicDark: '#6A8099',
    scarf: '#38E8FF',
    hat: '#B8CCE0',
    hatDark: '#7C93AD',
    hair: '#3A4A5E',
    boots: '#3E4B5E',
    pack: '#6A8099',
    goggles: '#5EEBFF',
    gogglesFrame: '#222D3D',
    accent: '#5EEBFF',
    style: 'robot'
  },
  {
    id: 'golden',
    name: 'Piloto Dorado',
    icon: '👑',
    cost: 50,
    tunic: '#F5C438',
    tunicDark: '#C98E14',
    scarf: '#E63946',
    hat: '#FFE066',
    hatDark: '#D49818',
    hair: '#7A4B1E',
    boots: '#A86A14',
    pack: '#D49818',
    goggles: '#6EEBFF',
    gogglesFrame: '#FFF6C8',
    accent: '#FFFBE0',
    style: 'golden'
  },
  {
    id: 'knight',
    name: 'Caballero Real',
    icon: '⚔️',
    cost: 55,
    tunic: '#DCE6F2',
    tunicDark: '#9EB0C7',
    scarf: '#D93848',
    hat: '#CFDCEB',
    hatDark: '#8B9EB5',
    hair: '#4A586E',
    boots: '#6E7D94',
    pack: '#8B9EB5',
    goggles: '#FFD84D',
    gogglesFrame: '#5A6980',
    accent: '#FFD84D',
    style: 'knight'
  },
  {
    id: 'ninja',
    name: 'Ninja Estelar',
    icon: '🥷',
    cost: 60,
    tunic: '#252445',
    tunicDark: '#15142C',
    scarf: '#FF3B8D',
    hat: '#252445',
    hatDark: '#15142C',
    hair: '#141326',
    boots: '#1B1A33',
    pack: '#3B3666',
    goggles: '#FF4BA0',
    gogglesFrame: '#FFE066',
    accent: '#FF4BA0',
    style: 'ninja'
  },
  {
    id: 'samurai',
    name: 'Samurái Solar',
    icon: '⛩️',
    cost: 65,
    tunic: '#C9303E',
    tunicDark: '#8A1C28',
    scarf: '#FFE066',
    hat: '#2B2430',
    hatDark: '#19141E',
    hair: '#1E1A24',
    boots: '#2B2430',
    pack: '#A82633',
    goggles: '#FFE066',
    gogglesFrame: '#D49818',
    accent: '#FFD54F',
    style: 'samurai'
  },
  {
    id: 'dragon',
    name: 'Dragón de Lava',
    icon: '🐉',
    cost: 75,
    tunic: '#1F9E68',
    tunicDark: '#136B46',
    scarf: '#FF6B2B',
    hat: '#1F9E68',
    hatDark: '#136B46',
    hair: '#FF8533',
    boots: '#2B2426',
    pack: '#FF6B2B',
    goggles: '#FFE45E',
    gogglesFrame: '#D9481E',
    accent: '#FFE066',
    style: 'dragon'
  },
  {
    id: 'cosmic',
    name: 'Viajero Cósmico',
    icon: '🌌',
    cost: 80,
    tunic: '#5B3CE0',
    tunicDark: '#362099',
    scarf: '#6EEBFF',
    hat: '#3D24A8',
    hatDark: '#23136B',
    hair: '#FF94E6',
    boots: '#24185E',
    pack: '#8E48E8',
    goggles: '#FFE87A',
    gogglesFrame: '#6EEBFF',
    accent: '#FFF8BE',
    style: 'cosmic'
  },
  {
    id: 'angel',
    name: 'Ángel Celeste',
    icon: '😇',
    cost: 95,
    tunic: '#FFFFFF',
    tunicDark: '#DCEBFF',
    scarf: '#68D2FF',
    hat: '#FFFDF5',
    hatDark: '#DCEBFF',
    hair: '#FFE078',
    boots: '#82D4FF',
    pack: '#E8F7FF',
    goggles: '#7CEEFF',
    gogglesFrame: '#FFD54F',
    accent: '#FFE87A',
    style: 'angel'
  }
];

export const TRAILS = [
  { id: 'classic', name: 'Polvo Clásico', icon: '☁️', cost: 0, colors: ['#FFFDF4', '#F7EED7'] },
  { id: 'lava', name: 'Chispas de Lava', icon: '🔥', cost: 20, colors: ['#FF6B2B', '#FFE066', '#FF3B3B'] },
  { id: 'ice', name: 'Copos de Hielo', icon: '❄️', cost: 25, colors: ['#E8FDFF', '#7CEEFF', '#38B6FF'] },
  { id: 'pink', name: 'Brillos Rosa', icon: '💖', cost: 30, colors: ['#FF85B8', '#FFC4DF', '#FFFFFF'] },
  { id: 'rainbow', name: 'Arcoíris Pastel', icon: '🌈', cost: 40, colors: ['#FF7B7B', '#FFE066', '#6EE88C', '#6EEBFF', '#C48CFF'] },
  { id: 'stardust', name: 'Polvo Estelar', icon: '✨', cost: 50, colors: ['#FFF8BE', '#6EEBFF', '#FF8CE0', '#FFD75E'] },
  { id: 'gold', name: 'Oro Real', icon: '👑', cost: 60, colors: ['#FFF4A3', '#F7C238', '#FF9E2C'] }
];

export function getSkinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

export function getTrailById(id) {
  return TRAILS.find((t) => t.id === id) || TRAILS[0];
}

export class CosmeticsStore {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          stars: Math.max(0, Number(parsed.stars) || 0),
          ownedSkins: Array.isArray(parsed.ownedSkins) ? parsed.ownedSkins : ['classic'],
          ownedTrails: Array.isArray(parsed.ownedTrails) ? parsed.ownedTrails : ['classic'],
          equippedSkin: parsed.equippedSkin || 'classic',
          equippedTrail: parsed.equippedTrail || 'classic'
        };
      }
    } catch {
      // Fallback
    }
    return {
      stars: 20,
      ownedSkins: ['classic'],
      ownedTrails: ['classic'],
      equippedSkin: 'classic',
      equippedTrail: 'classic'
    };
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota issues
    }
    if (typeof this.onChange === 'function') {
      this.onChange();
    }
  }

  exportState() {
    return {
      stars: this.data.stars,
      owned_skins: [...this.data.ownedSkins],
      equipped_skin: this.data.equippedSkin,
      owned_trails: [...this.data.ownedTrails],
      equipped_trail: this.data.equippedTrail
    };
  }

  applyCloudState(profile) {
    if (!profile) return;
    const ownedSkins = Array.isArray(profile.owned_skins) && profile.owned_skins.length > 0
      ? [...new Set(['classic', ...profile.owned_skins])]
      : ['classic'];
    const rawTrails = Array.isArray(profile.owned_trails) && profile.owned_trails.length > 0
      ? profile.owned_trails.map((tr) => (tr === 'none' ? 'classic' : tr))
      : ['classic'];
    const ownedTrails = [...new Set(['classic', ...rawTrails])];
    const eqSkin = ownedSkins.includes(profile.equipped_skin) ? profile.equipped_skin : 'classic';
    const eqTrailRaw = profile.equipped_trail === 'none' ? 'classic' : profile.equipped_trail;
    const eqTrail = ownedTrails.includes(eqTrailRaw) ? eqTrailRaw : 'classic';

    this.data = {
      stars: Math.max(0, Math.round(Number(profile.stars) || 0)),
      ownedSkins,
      ownedTrails,
      equippedSkin: eqSkin,
      equippedTrail: eqTrail
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {}
  }

  getStars() {
    return this.data.stars;
  }

  addStars(amount = 1) {
    if (amount <= 0) return;
    this.data.stars += amount;
    this.save();
  }

  getEquippedSkin() {
    return getSkinById(this.data.equippedSkin);
  }

  getEquippedTrail() {
    return getTrailById(this.data.equippedTrail);
  }

  isSkinOwned(id) {
    return this.data.ownedSkins.includes(id);
  }

  isTrailOwned(id) {
    return this.data.ownedTrails.includes(id);
  }

  buyOrEquipSkin(id) {
    const skin = getSkinById(id);
    if (!skin) return { ok: false, msg: 'Skin no encontrada.' };
    if (this.isSkinOwned(id)) {
      this.data.equippedSkin = id;
      this.save();
      return { ok: true, action: 'equipped', msg: `${skin.icon} ¡Skin "${skin.name}" equipada!` };
    }
    if (this.data.stars < skin.cost) {
      return { ok: false, msg: `Te faltan ${skin.cost - this.data.stars} ⭐ para "${skin.name}".` };
    }
    this.data.stars -= skin.cost;
    this.data.ownedSkins.push(id);
    this.data.equippedSkin = id;
    this.save();
    return { ok: true, action: 'bought', msg: `🎉 ¡Desbloqueaste y equipaste "${skin.name}"!` };
  }

  buyOrEquipTrail(id) {
    const trail = getTrailById(id);
    if (!trail) return { ok: false, msg: 'Estela no encontrada.' };
    if (this.isTrailOwned(id)) {
      this.data.equippedTrail = id;
      this.save();
      return { ok: true, action: 'equipped', msg: `${trail.icon} ¡Estela "${trail.name}" equipada!` };
    }
    if (this.data.stars < trail.cost) {
      return { ok: false, msg: `Te faltan ${trail.cost - this.data.stars} ⭐ para "${trail.name}".` };
    }
    this.data.stars -= trail.cost;
    this.data.ownedTrails.push(id);
    this.data.equippedTrail = id;
    this.save();
    return { ok: true, action: 'bought', msg: `✨ ¡Desbloqueaste "${trail.name}"!` };
  }
}
