/**
 * Tienda Cosmética Expandida de SKYWARD (100% estética, cero pay-to-win!):
 * - 5 Rarezas: Común, Raro, Épico, Legendario y Mítico (precios escalados para dar prestigio!)
 * - 6 Categorías completas:
 *     1. SKINS (24 exploradores incl. Navidad y Míticos)
 *     2. TRAILS (14 estelas vibrantes de salto y carrera muy visibles)
 *     3. HATS (14 cascos, gorros navideños, coronas y accesorios)
 *     4. BOOTS (10 botas visibles en el personaje: nieve, santa, rayo, aladas, jet, cósmicas)
 *     5. PROFILE_ICONS (14 íconos de perfil desbloqueables para configurar en Mi Cuenta)
 *     6. VICTORIES (8 animaciones épicas de victoria al ganar partidas)
 * - 100% persistente en localStorage y sincronizable con Supabase sin alterar el esquema SQL!
 */

const STORAGE_KEY = 'brisa_alta_cosmetics_v1';

export const RARITIES = {
  common:    { id: 'common',    labelEs: 'COMÚN',      labelEn: 'COMMON',    color: '#7A8594', bg: '#F2F5F8', border: '#B9C4D0' },
  rare:      { id: 'rare',      labelEs: 'RARO',       labelEn: 'RARE',      color: '#1E73D8', bg: '#E8F4FF', border: '#5CA9F8' },
  epic:      { id: 'epic',      labelEs: 'ÉPICO',      labelEn: 'EPIC',      color: '#7E35D9', bg: '#F4EAFF', border: '#A76BF5' },
  legendary: { id: 'legendary', labelEs: 'LEGENDARIO', labelEn: 'LEGENDARY', color: '#B86E00', bg: '#FFF5D1', border: '#EAA61F' },
  mythic:    { id: 'mythic',    labelEs: 'MÍTICO',     labelEn: 'MYTHIC',    color: '#D61E7A', bg: '#FFE8F6', border: '#FF4CA8' }
};

export const SKINS = [
  // COMÚN (0 - 45 ⭐)
  {
    id: 'classic', name: 'Explorador Clásico', icon: '🧭', cost: 0, rarity: 'common',
    tunic: '#35C44F', tunicDark: '#23943B', scarf: '#EA5B50', hat: '#35C44F', hatDark: '#23943B',
    hair: '#6B4226', boots: '#6E4226', pack: '#8E4F20', goggles: '#6EEBFF', gogglesFrame: '#F2B830', accent: '#FFFDF4', style: 'classic'
  },
  {
    id: 'astronaut', name: 'Astronauta Orbital', icon: '🚀', cost: 30, rarity: 'common',
    tunic: '#F2F7FF', tunicDark: '#C4D4EB', scarf: '#38B6FF', hat: '#FFFFFF', hatDark: '#D2DFF2',
    hair: '#2B3A54', boots: '#4C5E7A', pack: '#B8C8DF', goggles: '#FFD84D', gogglesFrame: '#3A4A66', accent: '#FF5C5C', style: 'astronaut'
  },
  {
    id: 'volcano', name: 'Guerrero Volcánico', icon: '🔥', cost: 40, rarity: 'common',
    tunic: '#4A3636', tunicDark: '#2E2022', scarf: '#FF6B2B', hat: '#3D2A2C', hatDark: '#24181A',
    hair: '#FF9E42', boots: '#2B1D1E', pack: '#7A3828', goggles: '#FFE066', gogglesFrame: '#FF5A2B', accent: '#FF9A3C', style: 'volcano'
  },
  {
    id: 'frog', name: 'Ranita Saltarina', icon: '🐸', cost: 45, rarity: 'common',
    tunic: '#62D94A', tunicDark: '#3BA327', scarf: '#FFE45E', hat: '#62D94A', hatDark: '#3BA327',
    hair: '#2D821E', boots: '#FF9E3D', pack: '#4BB835', goggles: '#FFFCE0', gogglesFrame: '#2D821E', accent: '#E2FF9E', style: 'frog'
  },

  // RARO (65 - 115 ⭐)
  {
    id: 'cat', name: 'Gatito Espacial', icon: '🐱', cost: 65, rarity: 'rare',
    tunic: '#FF9EB8', tunicDark: '#E06C8E', scarf: '#FFE46B', hat: '#FFF2E6', hatDark: '#E6CBB3',
    hair: '#F59B6E', boots: '#D9728E', pack: '#FFCADB', goggles: '#6EEBFF', gogglesFrame: '#FF85A8', accent: '#FFFFFF', style: 'cat'
  },
  {
    id: 'crystal', name: 'Mago de Cristal', icon: '💎', cost: 75, rarity: 'rare',
    tunic: '#2BB8C8', tunicDark: '#1C8494', scarf: '#A56CFF', hat: '#6E4EE8', hatDark: '#4D32B8',
    hair: '#E6F9FF', boots: '#3B2C6E', pack: '#4CC9F0', goggles: '#B8FCFF', gogglesFrame: '#F7CE5B', accent: '#C8FCFF', style: 'crystal'
  },
  {
    id: 'pirate', name: 'Pirata de Nubes', icon: '🏴‍☠️', cost: 80, rarity: 'rare',
    tunic: '#2B4470', tunicDark: '#1B2D4F', scarf: '#E63946', hat: '#222838', hatDark: '#131722',
    hair: '#5C3A21', boots: '#4A2C18', pack: '#8C5324', goggles: '#FFE066', gogglesFrame: '#D49818', accent: '#FFF8E0', style: 'pirate'
  },
  {
    id: 'penguin', name: 'Pingüino Polar', icon: '🐧', cost: 90, rarity: 'rare',
    tunic: '#2C3A52', tunicDark: '#1A2438', scarf: '#5CE1FF', hat: '#2C3A52', hatDark: '#1A2438',
    hair: '#1A2438', boots: '#FF982E', pack: '#8CE8FF', goggles: '#FFFFFF', gogglesFrame: '#38B6FF', accent: '#FFFFFF', style: 'penguin'
  },
  {
    id: 'snowman', name: 'Muñeco de Nieve', icon: '⛄', cost: 95, rarity: 'rare', holiday: 'xmas',
    tunic: '#F4FAFF', tunicDark: '#CBE0F5', scarf: '#E63946', hat: '#262B38', hatDark: '#151822',
    hair: '#FFFFFF', boots: '#4A3628', pack: '#D93848', goggles: '#38B6FF', gogglesFrame: '#FF982E', accent: '#E63946', style: 'snowman'
  },
  {
    id: 'robot', name: 'Bot-09 Neón', icon: '🤖', cost: 110, rarity: 'rare',
    tunic: '#9AB0C9', tunicDark: '#6A8099', scarf: '#38E8FF', hat: '#B8CCE0', hatDark: '#7C93AD',
    hair: '#3A4A5E', boots: '#3E4B5E', pack: '#6A8099', goggles: '#5EEBFF', gogglesFrame: '#222D3D', accent: '#5EEBFF', style: 'robot'
  },

  // ÉPICO (150 - 245 ⭐)
  {
    id: 'golden', name: 'Piloto Dorado', icon: '👑', cost: 150, rarity: 'epic',
    tunic: '#F5C438', tunicDark: '#C98E14', scarf: '#E63946', hat: '#FFE066', hatDark: '#D49818',
    hair: '#7A4B1E', boots: '#A86A14', pack: '#D49818', goggles: '#6EEBFF', gogglesFrame: '#FFF6C8', accent: '#FFFBE0', style: 'golden'
  },
  {
    id: 'knight', name: 'Caballero Real', icon: '⚔️', cost: 165, rarity: 'epic',
    tunic: '#DCE6F2', tunicDark: '#9EB0C7', scarf: '#D93848', hat: '#CFDCEB', hatDark: '#8B9EB5',
    hair: '#4A586E', boots: '#6E7D94', pack: '#8B9EB5', goggles: '#FFD84D', gogglesFrame: '#5A6980', accent: '#FFD84D', style: 'knight'
  },
  {
    id: 'santa', name: 'Papá Noel', icon: '🎅', cost: 185, rarity: 'epic', holiday: 'xmas',
    tunic: '#D92638', tunicDark: '#9E1523', scarf: '#FFFFFF', hat: '#D92638', hatDark: '#9E1523',
    hair: '#FFFFFF', boots: '#231F20', pack: '#2E8B57', goggles: '#FFE46B', gogglesFrame: '#FFFFFF', accent: '#FFFDF7', style: 'santa'
  },
  {
    id: 'ninja', name: 'Ninja Estelar', icon: '🥷', cost: 195, rarity: 'epic',
    tunic: '#252445', tunicDark: '#15142C', scarf: '#FF3B8D', hat: '#252445', hatDark: '#15142C',
    hair: '#141326', boots: '#1B1A33', pack: '#3B3666', goggles: '#FF4BA0', gogglesFrame: '#FFE066', accent: '#FF4BA0', style: 'ninja'
  },
  {
    id: 'samurai', name: 'Samurái Solar', icon: '⛩️', cost: 210, rarity: 'epic',
    tunic: '#C9303E', tunicDark: '#8A1C28', scarf: '#FFE066', hat: '#2B2430', hatDark: '#19141E',
    hair: '#1E1A24', boots: '#2B2430', pack: '#A82633', goggles: '#FFE066', gogglesFrame: '#D49818', accent: '#FFD54F', style: 'samurai'
  },
  {
    id: 'thunder', name: 'Rey Trueno', icon: '⚡', cost: 235, rarity: 'epic',
    tunic: '#23366E', tunicDark: '#142047', scarf: '#FFE047', hat: '#1B2A59', hatDark: '#0F1836',
    hair: '#FFF3A8', boots: '#294085', pack: '#38B6FF', goggles: '#FFF066', gogglesFrame: '#5CE1FF', accent: '#FFE047', style: 'thunder'
  },

  // LEGENDARIO (310 - 460 ⭐)
  {
    id: 'dragon', name: 'Dragón de Lava', icon: '🐉', cost: 310, rarity: 'legendary',
    tunic: '#1F9E68', tunicDark: '#136B46', scarf: '#FF6B2B', hat: '#1F9E68', hatDark: '#136B46',
    hair: '#FF8533', boots: '#2B2426', pack: '#FF6B2B', goggles: '#FFE45E', gogglesFrame: '#D9481E', accent: '#FFE066', style: 'dragon'
  },
  {
    id: 'reindeer', name: 'Reno Dorado', icon: '🦌', cost: 340, rarity: 'legendary', holiday: 'xmas',
    tunic: '#A66332', tunicDark: '#75411D', scarf: '#E63946', hat: '#B8723E', hatDark: '#824B22',
    hair: '#5E3316', boots: '#3E220E', pack: '#D92638', goggles: '#FFE46B', gogglesFrame: '#F5B82E', accent: '#FFD84D', style: 'reindeer'
  },
  {
    id: 'pharaoh', name: 'Faraón Solar', icon: '🏺', cost: 380, rarity: 'legendary',
    tunic: '#1B669E', tunicDark: '#10446E', scarf: '#F7C948', hat: '#F7C948', hatDark: '#C48A12',
    hair: '#1A2438', boots: '#B57B14', pack: '#38B6FF', goggles: '#5EEBFF', gogglesFrame: '#FFE066', accent: '#FFE87A', style: 'pharaoh'
  },
  {
    id: 'cosmic', name: 'Viajero Cósmico', icon: '🌌', cost: 410, rarity: 'legendary',
    tunic: '#5B3CE0', tunicDark: '#362099', scarf: '#6EEBFF', hat: '#3D24A8', hatDark: '#23136B',
    hair: '#FF94E6', boots: '#24185E', pack: '#8E48E8', goggles: '#FFE87A', gogglesFrame: '#6EEBFF', accent: '#FFF8BE', style: 'cosmic'
  },
  {
    id: 'angel', name: 'Ángel Celeste', icon: '😇', cost: 450, rarity: 'legendary',
    tunic: '#FFFFFF', tunicDark: '#DCEBFF', scarf: '#68D2FF', hat: '#FFFDF5', hatDark: '#DCEBFF',
    hair: '#FFE078', boots: '#82D4FF', pack: '#E8F7FF', goggles: '#7CEEFF', gogglesFrame: '#FFD54F', accent: '#FFE87A', style: 'angel'
  },

  // MÍTICO (650 - 920 ⭐)
  {
    id: 'phoenix', name: 'Fénix Eterno', icon: '🦅', cost: 650, rarity: 'mythic',
    tunic: '#E63B2E', tunicDark: '#9E1A16', scarf: '#FFE45E', hat: '#FF6B2B', hatDark: '#C42F16',
    hair: '#FFF4A3', boots: '#8A1C16', pack: '#FF9E2C', goggles: '#FFFFFF', gogglesFrame: '#FFE047', accent: '#FFF4A3', style: 'phoenix'
  },
  {
    id: 'galactic', name: 'Guardián Galáctico', icon: '🌠', cost: 780, rarity: 'mythic',
    tunic: '#1D184A', tunicDark: '#0E0B2B', scarf: '#4DFFE0', hat: '#2C226B', hatDark: '#161040',
    hair: '#FF6CE0', boots: '#141038', pack: '#6B46FF', goggles: '#4DFFE0', gogglesFrame: '#FF6CE0', accent: '#6EEBFF', style: 'galactic'
  },
  {
    id: 'emperor', name: 'Emperador Estelar', icon: '💠', cost: 920, rarity: 'mythic',
    tunic: '#FFF6D6', tunicDark: '#E6C260', scarf: '#FF3B9A', hat: '#FFE066', hatDark: '#C7850C',
    hair: '#5CEBFF', boots: '#8C4CE8', pack: '#FF4CA8', goggles: '#6EEBFF', gogglesFrame: '#FFD54F', accent: '#FFFFFF', style: 'emperor'
  }
];

export const TRAILS = [
  { id: 'classic',     name: 'Polvo Clásico',      icon: '☁️', cost: 0,   rarity: 'common',    colors: ['#FFFDF4', '#F7EED7'], glow: 0.35, size: 1.0, shape: 'orb' },
  { id: 'lava',        name: 'Chispas de Lava',    icon: '🔥', cost: 40,  rarity: 'common',    colors: ['#FF6B2B', '#FFE066', '#FF3B3B'], glow: 0.75, size: 1.25, shape: 'orb' },
  { id: 'ice',         name: 'Copos de Hielo',     icon: '❄️', cost: 65,  rarity: 'rare',      colors: ['#E8FDFF', '#7CEEFF', '#38B6FF'], glow: 0.8,  size: 1.25, shape: 'diamond' },
  { id: 'xmas_snow',   name: 'Nieve Navideña',     icon: '☃️', cost: 90,  rarity: 'rare',      holiday: 'xmas', colors: ['#FFFFFF', '#B8F2FF', '#FF5C6C', '#62E36D'], glow: 0.85, size: 1.35, shape: 'star' },
  { id: 'pink',        name: 'Brillos Rosa',       icon: '💖', cost: 95,  rarity: 'rare',      colors: ['#FF6BAE', '#FFB8DC', '#FFFFFF'], glow: 0.85, size: 1.3,  shape: 'star' },
  { id: 'candy_cane',  name: 'Bastón Navideño',    icon: '🍬', cost: 165, rarity: 'epic',      holiday: 'xmas', colors: ['#FF2E4C', '#FFFFFF', '#2ECC71', '#FFE066'], glow: 0.9,  size: 1.4,  shape: 'diamond' },
  { id: 'rainbow',     name: 'Arcoíris Vivo',      icon: '🌈', cost: 185, rarity: 'epic',      colors: ['#FF4B5C', '#FFB830', '#4EE878', '#38D4FF', '#B56BFF'], glow: 0.95, size: 1.45, shape: 'orb' },
  { id: 'lightning',   name: 'Rayo Eléctrico',     icon: '⚡', cost: 220, rarity: 'epic',      colors: ['#FFF475', '#5CEBFF', '#FFFFFF', '#FFD026'], glow: 1.0,  size: 1.45, shape: 'diamond' },
  { id: 'stardust',    name: 'Polvo Estelar',      icon: '✨', cost: 310, rarity: 'legendary', colors: ['#FFF8BE', '#6EEBFF', '#FF8CE0', '#FFD75E'], glow: 1.0,  size: 1.55, shape: 'star' },
  { id: 'dragon_fire', name: 'Aliento de Dragón',  icon: '🐉', cost: 360, rarity: 'legendary', colors: ['#FF3B2E', '#FF9924', '#FFE85E', '#4BFF9E'], glow: 1.0,  size: 1.6,  shape: 'orb' },
  { id: 'gold',        name: 'Oro Real',           icon: '👑', cost: 420, rarity: 'legendary', colors: ['#FFF8B8', '#FFD23F', '#FF9E2C', '#FFFFFF'], glow: 1.0,  size: 1.6,  shape: 'star' },
  { id: 'nebula',      name: 'Nebulosa Mítica',    icon: '🌌', cost: 620, rarity: 'mythic',    colors: ['#9B5CFF', '#4DFFE0', '#FF52C8', '#FFF2A6'], glow: 1.15, size: 1.75, shape: 'star' },
  { id: 'light_crown', name: 'Aura Divina',        icon: '🌟', cost: 740, rarity: 'mythic',    colors: ['#FFFFFF', '#FFE875', '#7CEEFF', '#FFC4F2'], glow: 1.15, size: 1.8,  shape: 'star' },
  { id: 'supernova',   name: 'Supernova Suprema',  icon: '💥', cost: 880, rarity: 'mythic',    colors: ['#FF2E93', '#FFE047', '#38F2FF', '#A05CFF', '#FFFFFF'], glow: 1.2, size: 1.9, shape: 'star' }
];

export const HATS = [
  { id: 'none',             name: 'Sin Accesorio',   icon: '🚫', cost: 0,   rarity: 'common',    swatch: '#E5DCC5' },
  { id: 'cap',              name: 'Gorra Táctica',   icon: '🧢', cost: 35,  rarity: 'common',    swatch: '#2B8BE6' },
  { id: 'explorer_hat',     name: 'Sombrero Safari', icon: '🤠', cost: 45,  rarity: 'common',    swatch: '#B87B3E' },
  { id: 'santa_hat',        name: 'Gorro de Santa',  icon: '🎅', cost: 85,  rarity: 'rare',      holiday: 'xmas', swatch: '#D92638' },
  { id: 'reindeer_antlers', name: 'Cuernos de Reno', icon: '🦌', cost: 105, rarity: 'rare',      holiday: 'xmas', swatch: '#8C5226' },
  { id: 'winter_tophat',    name: 'Chistera Nieve',  icon: '🎩', cost: 155, rarity: 'epic',      holiday: 'xmas', swatch: '#23293A' },
  { id: 'space_helmet',     name: 'Casco Espacial',  icon: '⛑️', cost: 185, rarity: 'epic',      swatch: '#DCEBFF' },
  { id: 'viking_helm',      name: 'Casco Vikingo',   icon: '🪖', cost: 220, rarity: 'epic',      swatch: '#8B9EB5' },
  { id: 'wizard_hat',       name: 'Sombrero Arcano', icon: '🧙', cost: 310, rarity: 'legendary', swatch: '#6B3CE0' },
  { id: 'xmas_tree',        name: 'Árbol Navideño',  icon: '🎄', cost: 360, rarity: 'legendary', holiday: 'xmas', swatch: '#22A846' },
  { id: 'royal_crown',      name: 'Corona Real',     icon: '👑', cost: 430, rarity: 'legendary', swatch: '#F5C23B' },
  { id: 'divine_halo',      name: 'Aureola Divina',  icon: '😇', cost: 620, rarity: 'mythic',    swatch: '#FFE875' },
  { id: 'phoenix_horns',    name: 'Cuernos Fénix',   icon: '🔥', cost: 760, rarity: 'mythic',    swatch: '#FF5A2B' },
  { id: 'planet_ring',      name: 'Anillo Cósmico',  icon: '🪐', cost: 900, rarity: 'mythic',    swatch: '#6EEBFF' }
];

export const BOOTS = [
  { id: 'classic',       name: 'Botas Clásicas',    icon: '🥾', cost: 0,   rarity: 'common',    color: null,      trim: null,      fx: null },
  { id: 'hiking',        name: 'Botas Montaña',     icon: '⛰️', cost: 40,  rarity: 'common',    color: '#8C5426', trim: '#E6B85C', fx: null },
  { id: 'snow_boots',    name: 'Botas de Nieve',    icon: '❄️', cost: 85,  rarity: 'rare',      holiday: 'xmas', color: '#E8F7FF', trim: '#5CE1FF', fx: 'frost' },
  { id: 'santa_boots',   name: 'Botas de Santa',    icon: '🎅', cost: 100, rarity: 'rare',      holiday: 'xmas', color: '#C91E32', trim: '#FFFFFF', fx: 'gold_buckle' },
  { id: 'bolt_boots',    name: 'Botas Rayo',        icon: '⚡', cost: 175, rarity: 'epic',      color: '#2B4CE6', trim: '#FFE047', fx: 'spark' },
  { id: 'magma_boots',   name: 'Botas Magma',       icon: '🌋', cost: 220, rarity: 'epic',      color: '#3B1D1E', trim: '#FF6B2B', fx: 'flame' },
  { id: 'winged_boots',  name: 'Botas Aladas',      icon: '🪽', cost: 340, rarity: 'legendary', color: '#FFFDF5', trim: '#F5C23B', fx: 'wings' },
  { id: 'jet_boots',     name: 'Propulsores Jet',   icon: '🚀', cost: 440, rarity: 'legendary', color: '#394B66', trim: '#38E8FF', fx: 'jet' },
  { id: 'crystal_boots', name: 'Botas Cristal',     icon: '💎', cost: 640, rarity: 'mythic',    color: '#5CEBFF', trim: '#FFFFFF', fx: 'prism' },
  { id: 'cosmic_boots',  name: 'Botas Cósmicas',    icon: '🌌', cost: 820, rarity: 'mythic',    color: '#4B28C9', trim: '#FF5CE0', fx: 'cosmic' }
];

export const PROFILE_ICONS = [
  { id: 'compass',    name: 'Brújula Clásica',  icon: '🧭', cost: 0,   rarity: 'common',    bg: '#E8F8EB' },
  { id: 'star',       name: 'Estrella Dorada',  icon: '⭐', cost: 35,  rarity: 'common',    bg: '#FFF6D1' },
  { id: 'fire',       name: 'Llama Ardiente',   icon: '🔥', cost: 65,  rarity: 'rare',      bg: '#FFE8DD' },
  { id: 'snowflake',  name: 'Copo Invernal',    icon: '❄️', cost: 80,  rarity: 'rare',      holiday: 'xmas', bg: '#E3F8FF' },
  { id: 'santa_ico',  name: 'Santa Claus',      icon: '🎅', cost: 100, rarity: 'rare',      holiday: 'xmas', bg: '#FFE6E9' },
  { id: 'tree_ico',   name: 'Pino Navideño',    icon: '🎄', cost: 145, rarity: 'epic',      holiday: 'xmas', bg: '#E6FAEC' },
  { id: 'swords',     name: 'Espadas Reales',   icon: '⚔️', cost: 170, rarity: 'epic',      bg: '#EEF3FA' },
  { id: 'rocket',     name: 'Cohete Orbital',   icon: '🚀', cost: 210, rarity: 'epic',      bg: '#E8F2FF' },
  { id: 'dragon_ico', name: 'Dragón Supremo',   icon: '🐉', cost: 320, rarity: 'legendary', bg: '#E6FAF0' },
  { id: 'crown_ico',  name: 'Corona de Rey',    icon: '👑', cost: 400, rarity: 'legendary', bg: '#FFF3C4' },
  { id: 'trophy',     name: 'Trofeo Campeón',   icon: '🏆', cost: 460, rarity: 'legendary', bg: '#FFF1BD' },
  { id: 'bolt',       name: 'Relámpago Puro',   icon: '⚡', cost: 580, rarity: 'mythic',    bg: '#FFFBE0' },
  { id: 'diamond',    name: 'Diamante Eterno',  icon: '💎', cost: 680, rarity: 'mythic',    bg: '#E0FCFF' },
  { id: 'galaxy',     name: 'Galaxia Infinita', icon: '🌌', cost: 820, rarity: 'mythic',    bg: '#F0E6FF' }
];

export const VICTORIES = [
  { id: 'classic',        name: 'Confeti Clásico',    icon: '🎉', cost: 0,   rarity: 'common',    colors: ['#FFE066', '#4EE878', '#38B6FF', '#FF5C77'] },
  { id: 'xmas_snowstorm', name: 'Tormenta Navideña',  icon: '❄️', cost: 110, rarity: 'rare',      holiday: 'xmas', colors: ['#FFFFFF', '#99EEFF', '#FF3B4E', '#35C44F', '#FFD84D'] },
  { id: 'fireworks',      name: 'Fuegos Artificiales',icon: '🎆', cost: 195, rarity: 'epic',      colors: ['#FF4B6E', '#FFE047', '#4DFFE0', '#B56BFF', '#FF8C38'] },
  { id: 'thunderstorm',   name: 'Tormenta de Rayos',  icon: '⚡', cost: 245, rarity: 'epic',      colors: ['#FFF475', '#5CEBFF', '#FFFFFF', '#4D8CFF'] },
  { id: 'phoenix_rise',   name: 'Erupción Fénix',     icon: '🔥', cost: 380, rarity: 'legendary', colors: ['#FF3B2E', '#FF8C24', '#FFE85E', '#FFF8C8'] },
  { id: 'starfall',       name: 'Lluvia de Estrellas',icon: '🌠', cost: 460, rarity: 'legendary', colors: ['#FFF4A3', '#FFD23F', '#6EEBFF', '#FFFFFF'] },
  { id: 'aurora_wave',    name: 'Aurora Arcoíris',    icon: '🌈', cost: 680, rarity: 'mythic',    colors: ['#FF4B7D', '#FFE047', '#4EFF96', '#38E8FF', '#B86BFF'] },
  { id: 'supernova_bang', name: 'Big Bang Galáctico', icon: '🌌', cost: 920, rarity: 'mythic',    colors: ['#FF38A8', '#7B4DFF', '#38F2FF', '#FFE866', '#FFFFFF'] }
];

export const SHOP_CATEGORIES = [
  { id: 'skins',     icon: '🧑', labelEs: 'Skins',     labelEn: 'Skins',     items: SKINS },
  { id: 'trails',    icon: '✨', labelEs: 'Estelas',   labelEn: 'Trails',    items: TRAILS },
  { id: 'hats',      icon: '🎩', labelEs: 'Cascos',    labelEn: 'Hats',      items: HATS },
  { id: 'boots',     icon: '🥾', labelEs: 'Botas',     labelEn: 'Boots',     items: BOOTS },
  { id: 'icons',     icon: '🖼️', labelEs: 'Íconos',    labelEn: 'Icons',     items: PROFILE_ICONS },
  { id: 'victories', icon: '🎉', labelEs: 'Victorias', labelEn: 'Victories', items: VICTORIES }
];

export function getSkinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}
export function getTrailById(id) {
  return TRAILS.find((t) => t.id === id) || TRAILS[0];
}
export function getHatById(id) {
  return HATS.find((h) => h.id === id) || HATS[0];
}
export function getBootsById(id) {
  return BOOTS.find((b) => b.id === id) || BOOTS[0];
}
export function getProfileIconById(id) {
  return PROFILE_ICONS.find((i) => i.id === id) || PROFILE_ICONS[0];
}
export function getVictoryById(id) {
  return VICTORIES.find((v) => v.id === id) || VICTORIES[0];
}
export function getRarityInfo(rarityId) {
  return RARITIES[rarityId] || RARITIES.common;
}

export class CosmeticsStore {
  constructor() {
    this.data = this.load();
  }

  defaultData() {
    return {
      stars: 20,
      ownedSkins: ['classic'],
      ownedTrails: ['classic'],
      ownedHats: ['none'],
      ownedBoots: ['classic'],
      ownedIcons: ['compass'],
      ownedVictories: ['classic'],
      equippedSkin: 'classic',
      equippedTrail: 'classic',
      equippedHat: 'none',
      equippedBoots: 'classic',
      equippedIcon: 'compass',
      equippedVictory: 'classic'
    };
  }

  load() {
    const def = this.defaultData();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          stars: Math.max(0, Number(p.stars) || 0),
          ownedSkins: [...new Set(['classic', ...(Array.isArray(p.ownedSkins) ? p.ownedSkins : [])])],
          ownedTrails: [...new Set(['classic', ...(Array.isArray(p.ownedTrails) ? p.ownedTrails : [])])],
          ownedHats: [...new Set(['none', ...(Array.isArray(p.ownedHats) ? p.ownedHats : [])])],
          ownedBoots: [...new Set(['classic', ...(Array.isArray(p.ownedBoots) ? p.ownedBoots : [])])],
          ownedIcons: [...new Set(['compass', ...(Array.isArray(p.ownedIcons) ? p.ownedIcons : [])])],
          ownedVictories: [...new Set(['classic', ...(Array.isArray(p.ownedVictories) ? p.ownedVictories : [])])],
          equippedSkin: p.equippedSkin || 'classic',
          equippedTrail: p.equippedTrail || 'classic',
          equippedHat: p.equippedHat || 'none',
          equippedBoots: p.equippedBoots || 'classic',
          equippedIcon: p.equippedIcon || 'compass',
          equippedVictory: p.equippedVictory || 'classic'
        };
      }
    } catch {
      // Fallback
    }
    return def;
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

  /**
   * Empaqueta cosméticos extra dentro de owned_trails con prefijos limpios
   * para sincronizar 100% con la tabla Supabase existente sin requerir migraciones SQL!
   */
  exportState() {
    const packed = [
      ...this.data.ownedTrails,
      ...this.data.ownedHats.filter((id) => id !== 'none').map((id) => `hat:${id}`),
      ...this.data.ownedBoots.filter((id) => id !== 'classic').map((id) => `boots:${id}`),
      ...this.data.ownedIcons.filter((id) => id !== 'compass').map((id) => `icon:${id}`),
      ...this.data.ownedVictories.filter((id) => id !== 'classic').map((id) => `victory:${id}`),
      `eq_hat:${this.data.equippedHat}`,
      `eq_boots:${this.data.equippedBoots}`,
      `eq_icon:${this.data.equippedIcon}`,
      `eq_victory:${this.data.equippedVictory}`
    ];
    return {
      stars: this.data.stars,
      owned_skins: [...this.data.ownedSkins],
      equipped_skin: this.data.equippedSkin,
      owned_trails: [...new Set(packed)],
      equipped_trail: this.data.equippedTrail
    };
  }

  applyCloudState(profile) {
    if (!profile) return;
    const ownedSkins = Array.isArray(profile.owned_skins) && profile.owned_skins.length > 0
      ? [...new Set(['classic', ...profile.owned_skins])]
      : ['classic'];

    const rawList = Array.isArray(profile.owned_trails) ? profile.owned_trails : [];
    const ownedTrails = ['classic'];
    const ownedHats = ['none'];
    const ownedBoots = ['classic'];
    const ownedIcons = ['compass'];
    const ownedVictories = ['classic'];
    let eqHat = this.data.equippedHat || 'none';
    let eqBoots = this.data.equippedBoots || 'classic';
    let eqIcon = this.data.equippedIcon || 'compass';
    let eqVictory = this.data.equippedVictory || 'classic';

    for (const token of rawList) {
      if (typeof token !== 'string') continue;
      if (token.startsWith('hat:')) ownedHats.push(token.slice(4));
      else if (token.startsWith('boots:')) ownedBoots.push(token.slice(6));
      else if (token.startsWith('icon:')) ownedIcons.push(token.slice(5));
      else if (token.startsWith('victory:')) ownedVictories.push(token.slice(8));
      else if (token.startsWith('eq_hat:')) eqHat = token.slice(7);
      else if (token.startsWith('eq_boots:')) eqBoots = token.slice(9);
      else if (token.startsWith('eq_icon:')) eqIcon = token.slice(8);
      else if (token.startsWith('eq_victory:')) eqVictory = token.slice(11);
      else if (token !== 'none') ownedTrails.push(token);
    }

    const uniqTrails = [...new Set(ownedTrails)];
    const uniqHats = [...new Set(ownedHats)];
    const uniqBoots = [...new Set(ownedBoots)];
    const uniqIcons = [...new Set(ownedIcons)];
    const uniqVictories = [...new Set(ownedVictories)];

    const eqSkin = ownedSkins.includes(profile.equipped_skin) ? profile.equipped_skin : 'classic';
    const eqTrailRaw = profile.equipped_trail === 'none' ? 'classic' : profile.equipped_trail;
    const eqTrail = uniqTrails.includes(eqTrailRaw) ? eqTrailRaw : 'classic';

    this.data = {
      stars: Math.max(0, Math.round(Number(profile.stars) || 0)),
      ownedSkins,
      ownedTrails: uniqTrails,
      ownedHats: uniqHats,
      ownedBoots: uniqBoots,
      ownedIcons: uniqIcons,
      ownedVictories: uniqVictories,
      equippedSkin: eqSkin,
      equippedTrail: eqTrail,
      equippedHat: uniqHats.includes(eqHat) ? eqHat : 'none',
      equippedBoots: uniqBoots.includes(eqBoots) ? eqBoots : 'classic',
      equippedIcon: uniqIcons.includes(eqIcon) ? eqIcon : 'compass',
      equippedVictory: uniqVictories.includes(eqVictory) ? eqVictory : 'classic'
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {}
  }

  getStars() { return this.data.stars; }
  addStars(amount = 1) {
    if (amount <= 0) return;
    this.data.stars += amount;
    this.save();
  }

  getEquippedSkin() { return getSkinById(this.data.equippedSkin); }
  getEquippedTrail() { return getTrailById(this.data.equippedTrail); }
  getEquippedHat() { return getHatById(this.data.equippedHat); }
  getEquippedBoots() { return getBootsById(this.data.equippedBoots); }
  getEquippedIcon() { return getProfileIconById(this.data.equippedIcon); }
  getEquippedVictory() { return getVictoryById(this.data.equippedVictory); }

  getOwnedProfileIcons() {
    return PROFILE_ICONS.filter((ic) => this.data.ownedIcons.includes(ic.id));
  }

  getTotalOwnedCount() {
    return (
      this.data.ownedSkins.length +
      this.data.ownedTrails.length +
      this.data.ownedHats.filter((h) => h !== 'none').length +
      this.data.ownedBoots.length +
      this.data.ownedIcons.length +
      this.data.ownedVictories.length
    );
  }

  isOwned(category, id) {
    const map = {
      skins: this.data.ownedSkins,
      trails: this.data.ownedTrails,
      hats: this.data.ownedHats,
      boots: this.data.ownedBoots,
      icons: this.data.ownedIcons,
      victories: this.data.ownedVictories
    };
    return Boolean(map[category] && map[category].includes(id));
  }

  getEquippedId(category) {
    const map = {
      skins: this.data.equippedSkin,
      trails: this.data.equippedTrail,
      hats: this.data.equippedHat,
      boots: this.data.equippedBoots,
      icons: this.data.equippedIcon,
      victories: this.data.equippedVictory
    };
    return map[category];
  }

  buyOrEquip(category, id) {
    const cat = SHOP_CATEGORIES.find((c) => c.id === category);
    if (!cat) return { ok: false, msg: 'Categoría no encontrada.' };
    const item = cat.items.find((x) => x.id === id);
    if (!item) return { ok: false, msg: 'Artículo no encontrado.' };

    const ownedKeyMap = {
      skins: 'ownedSkins',
      trails: 'ownedTrails',
      hats: 'ownedHats',
      boots: 'ownedBoots',
      icons: 'ownedIcons',
      victories: 'ownedVictories'
    };
    const equipKeyMap = {
      skins: 'equippedSkin',
      trails: 'equippedTrail',
      hats: 'equippedHat',
      boots: 'equippedBoots',
      icons: 'equippedIcon',
      victories: 'equippedVictory'
    };
    const ownedKey = ownedKeyMap[category];
    const equipKey = equipKeyMap[category];

    if (this.data[ownedKey].includes(id)) {
      this.data[equipKey] = id;
      this.save();
      return { ok: true, action: 'equipped', item, msg: `${item.icon} ¡"${item.name}" equipado!` };
    }
    if (this.data.stars < item.cost) {
      return { ok: false, msg: `Te faltan ${item.cost - this.data.stars} ⭐ para "${item.name}".` };
    }
    this.data.stars -= item.cost;
    this.data[ownedKey].push(id);
    this.data[equipKey] = id;
    this.save();
    return { ok: true, action: 'bought', item, msg: `🎉 ¡Desbloqueaste y equipaste "${item.name}"!` };
  }

  // Compatibilidad con llamadas existentes
  isSkinOwned(id) { return this.isOwned('skins', id); }
  isTrailOwned(id) { return this.isOwned('trails', id); }
  buyOrEquipSkin(id) { return this.buyOrEquip('skins', id); }
  buyOrEquipTrail(id) { return this.buyOrEquip('trails', id); }
}
