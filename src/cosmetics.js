/**
 * Tienda Cosmética V3 de SKYWARD (100% estética, cero pay-to-win!):
 * - 5 Rarezas: Común, Raro, Épico, Legendario y Mítico
 * - 8 Categorías completas (navegables por Carrusel):
 *     1. SKINS (36 trajes completos: Exploradores, Navidad, Halloween, Juegos y Películas!)
 *     2. HATS (21 cascos, sombreros y visores + "Ninguno / Default")
 *     3. SHIRTS (16 camisas, suéteres navideños, playeras Halloween, túnicas de juegos/películas + "Ninguna / Default")
 *     4. BACKPACKS (15 mochilas, alas, jetpacks, escudos y katanas + "Ninguna / Default")
 *     5. BOOTS (15 botas con siluetas y efectos propios + "Ningunas / Default")
 *     6. TRAILS (17 estelas luminosas + "Ninguna")
 *     7. PROFILE_ICONS (19 íconos de perfil + "Por Defecto")
 *     8. VICTORIES (10 animaciones de victoria + "Ninguna / Clásica")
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
    id: 'volcano', name: 'Gólem Volcánico', icon: '🔥', cost: 40, rarity: 'common',
    tunic: '#3C2A2C', tunicDark: '#241719', scarf: '#FF6B2B', hat: '#382528', hatDark: '#1F1416',
    hair: '#FF9E42', boots: '#2B1D1E', pack: '#542A22', goggles: '#FFE066', gogglesFrame: '#FF5A2B', accent: '#FF8C2B', style: 'volcano'
  },
  {
    id: 'frog', name: 'Ranita Saltarina', icon: '🐸', cost: 45, rarity: 'common',
    tunic: '#62D94A', tunicDark: '#3BA327', scarf: '#FFE45E', hat: '#62D94A', hatDark: '#3BA327',
    hair: '#2D821E', boots: '#FF9E3D', pack: '#4BB835', goggles: '#FFFCE0', gogglesFrame: '#2D821E', accent: '#E2FF9E', style: 'frog'
  },

  // RARO (65 - 125 ⭐)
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
    id: 'snowman', name: 'Muñeco de Nieve', icon: '⛄', cost: 95, rarity: 'rare', holiday: 'xmas', theme: 'xmas',
    tunic: '#F4FAFF', tunicDark: '#CBE0F5', scarf: '#E63946', hat: '#262B38', hatDark: '#151822',
    hair: '#FFFFFF', boots: '#4A3628', pack: '#D93848', goggles: '#38B6FF', gogglesFrame: '#FF982E', accent: '#E63946', style: 'snowman'
  },
  {
    id: 'gingerbread', name: 'Galleta Jengibre', icon: '🍪', cost: 100, rarity: 'rare', holiday: 'xmas', theme: 'xmas',
    tunic: '#B86B32', tunicDark: '#87481C', scarf: '#2ECC71', hat: '#C7783C', hatDark: '#8C4E20',
    hair: '#FFFFFF', boots: '#7D4118', pack: '#E63946', goggles: '#FFFFFF', gogglesFrame: '#E63946', accent: '#FFFFFF', style: 'gingerbread'
  },
  {
    id: 'robot', name: 'Bot-09 Neón', icon: '🤖', cost: 110, rarity: 'rare',
    tunic: '#9AB0C9', tunicDark: '#6A8099', scarf: '#38E8FF', hat: '#B8CCE0', hatDark: '#7C93AD',
    hair: '#3A4A5E', boots: '#3E4B5E', pack: '#6A8099', goggles: '#5EEBFF', gogglesFrame: '#222D3D', accent: '#5EEBFF', style: 'robot'
  },
  {
    id: 'xmas_elf', name: 'Elfo Navideño', icon: '🧝', cost: 115, rarity: 'rare', holiday: 'xmas', theme: 'xmas',
    tunic: '#24A84B', tunicDark: '#167532', scarf: '#E63946', hat: '#24A84B', hatDark: '#167532',
    hair: '#F7D272', boots: '#D92638', pack: '#D92638', goggles: '#FFE46B', gogglesFrame: '#FFD54F', accent: '#FFD54F', style: 'xmas_elf'
  },
  {
    id: 'retro_plumber', name: 'Fontanero Rojo', icon: '🍄', cost: 125, rarity: 'rare', theme: 'games',
    tunic: '#2B6CE6', tunicDark: '#1B49A8', scarf: '#E62E2E', hat: '#E62E2E', hatDark: '#AD1A1A',
    hair: '#5C3317', boots: '#6B3D1A', pack: '#F5C23B', goggles: '#FFFFFF', gogglesFrame: '#E62E2E', accent: '#FFE047', style: 'retro_plumber'
  },

  // ÉPICO (150 - 260 ⭐)
  {
    id: 'golden', name: 'Piloto Dorado', icon: '👑', cost: 150, rarity: 'epic',
    tunic: '#F5C438', tunicDark: '#C98E14', scarf: '#E63946', hat: '#FFE066', hatDark: '#D49818',
    hair: '#7A4B1E', boots: '#A86A14', pack: '#D49818', goggles: '#6EEBFF', gogglesFrame: '#FFF6C8', accent: '#FFFBE0', style: 'golden'
  },
  {
    id: 'knight', name: 'Caballero Real', icon: '⚔️', cost: 165, rarity: 'epic',
    tunic: '#DCE6F2', tunicDark: '#9EB0C7', scarf: '#2BA84A', hat: '#CFDCEB', hatDark: '#8B9EB5',
    hair: '#4A586E', boots: '#6E7D94', pack: '#8B9EB5', goggles: '#FFD84D', gogglesFrame: '#5A6980', accent: '#FFD84D', style: 'knight'
  },
  {
    id: 'santa', name: 'Papá Noel', icon: '🎅', cost: 185, rarity: 'epic', holiday: 'xmas', theme: 'xmas',
    tunic: '#D92638', tunicDark: '#9E1523', scarf: '#FFFFFF', hat: '#D92638', hatDark: '#9E1523',
    hair: '#FFFFFF', boots: '#231F20', pack: '#2E8B57', goggles: '#FFE46B', gogglesFrame: '#FFFFFF', accent: '#FFFDF7', style: 'santa'
  },
  {
    id: 'pumpkin_king', name: 'Calabaza Maldita', icon: '🎃', cost: 190, rarity: 'epic', theme: 'halloween',
    tunic: '#2D213B', tunicDark: '#1A1224', scarf: '#FF7B1C', hat: '#FF8524', hatDark: '#C9540E',
    hair: '#2E8B3C', boots: '#23192E', pack: '#FF7B1C', goggles: '#FFF066', gogglesFrame: '#1F1426', accent: '#FF982E', style: 'pumpkin_king'
  },
  {
    id: 'ninja', name: 'Ninja Estelar', icon: '🥷', cost: 195, rarity: 'epic',
    tunic: '#252445', tunicDark: '#15142C', scarf: '#FF3B8D', hat: '#252445', hatDark: '#15142C',
    hair: '#141326', boots: '#1B1A33', pack: '#3B3666', goggles: '#FF4BA0', gogglesFrame: '#FFE066', accent: '#FF4BA0', style: 'ninja'
  },
  {
    id: 'forest_hero', name: 'Héroe del Bosque', icon: '🗡️', cost: 205, rarity: 'epic', theme: 'games',
    tunic: '#2BA84A', tunicDark: '#1B7531', scarf: '#8C5226', hat: '#2BA84A', hatDark: '#1B7531',
    hair: '#F5CA42', boots: '#6B3E1C', pack: '#4A7BC7', goggles: '#FFE066', gogglesFrame: '#C99018', accent: '#FFE066', style: 'forest_hero'
  },
  {
    id: 'samurai', name: 'Samurái Solar', icon: '⛩️', cost: 210, rarity: 'epic',
    tunic: '#C9303E', tunicDark: '#8A1C28', scarf: '#FFE066', hat: '#2B2430', hatDark: '#19141E',
    hair: '#1E1A24', boots: '#2B2430', pack: '#A82633', goggles: '#FFE066', gogglesFrame: '#D49818', accent: '#FFD54F', style: 'samurai'
  },
  {
    id: 'magic_student', name: 'Hechicero Escolar', icon: '🪄', cost: 225, rarity: 'epic', theme: 'movies',
    tunic: '#232636', tunicDark: '#141621', scarf: '#B82230', hat: '#232636', hatDark: '#141621',
    hair: '#241B18', boots: '#1E1B24', pack: '#6E4528', goggles: '#FFE066', gogglesFrame: '#D49818', accent: '#F5C23B', style: 'magic_student'
  },
  {
    id: 'thunder', name: 'Rey Trueno', icon: '⚡', cost: 235, rarity: 'epic',
    tunic: '#23366E', tunicDark: '#142047', scarf: '#FFE047', hat: '#1B2A59', hatDark: '#0F1836',
    hair: '#FFF3A8', boots: '#294085', pack: '#38B6FF', goggles: '#FFF066', gogglesFrame: '#5CE1FF', accent: '#FFE047', style: 'thunder'
  },
  {
    id: 'vampire', name: 'Vampiro Nocturno', icon: '🧛', cost: 250, rarity: 'epic', theme: 'halloween',
    tunic: '#211B29', tunicDark: '#120E17', scarf: '#C91834', hat: '#1C1624', hatDark: '#0E0B14',
    hair: '#1A1624', boots: '#1C1624', pack: '#A8142C', goggles: '#FF4757', gogglesFrame: '#FFE066', accent: '#E62242', style: 'vampire'
  },

  // LEGENDARIO (310 - 490 ⭐)
  {
    id: 'dragon', name: 'Dragón de Lava', icon: '🐉', cost: 310, rarity: 'legendary',
    tunic: '#1F9E68', tunicDark: '#136B46', scarf: '#FF6B2B', hat: '#1F9E68', hatDark: '#136B46',
    hair: '#FF8533', boots: '#2B2426', pack: '#FF6B2B', goggles: '#FFE45E', gogglesFrame: '#D9481E', accent: '#FFE066', style: 'dragon'
  },
  {
    id: 'skeleton', name: 'Esqueleto Neón', icon: '💀', cost: 325, rarity: 'legendary', theme: 'halloween',
    tunic: '#1A1B26', tunicDark: '#0E0F17', scarf: '#4EFF96', hat: '#F4F7FC', hatDark: '#CFD8E6',
    hair: '#F4F7FC', boots: '#1A1B26', pack: '#38E88A', goggles: '#4EFF96', gogglesFrame: '#1A1B26', accent: '#F4F7FC', style: 'skeleton'
  },
  {
    id: 'reindeer', name: 'Reno Dorado', icon: '🦌', cost: 340, rarity: 'legendary', holiday: 'xmas', theme: 'xmas',
    tunic: '#A66332', tunicDark: '#75411D', scarf: '#E63946', hat: '#B8723E', hatDark: '#824B22',
    hair: '#5E3316', boots: '#3E220E', pack: '#D92638', goggles: '#FFE46B', gogglesFrame: '#F5B82E', accent: '#FFD84D', style: 'reindeer'
  },
  {
    id: 'web_hero', name: 'Héroe Arácnido', icon: '🕷️', cost: 360, rarity: 'legendary', theme: 'movies',
    tunic: '#E62234', tunicDark: '#A81220', scarf: '#1D4ED8', hat: '#E62234', hatDark: '#A81220',
    hair: '#E62234', boots: '#E62234', pack: '#1D4ED8', goggles: '#FFFFFF', gogglesFrame: '#161A26', accent: '#1D4ED8', style: 'web_hero'
  },
  {
    id: 'pharaoh', name: 'Faraón Solar', icon: '🏺', cost: 380, rarity: 'legendary',
    tunic: '#1B669E', tunicDark: '#10446E', scarf: '#F7C948', hat: '#F7C948', hatDark: '#C48A12',
    hair: '#1A2438', boots: '#B57B14', pack: '#38B6FF', goggles: '#5EEBFF', gogglesFrame: '#FFE066', accent: '#FFE87A', style: 'pharaoh'
  },
  {
    id: 'ghost_phantom', name: 'Fantasma Espectral', icon: '👻', cost: 395, rarity: 'legendary', theme: 'halloween',
    tunic: '#C4F7FF', tunicDark: '#7CE4F5', scarf: '#4DFFE0', hat: '#E6FDFF', hatDark: '#99EEFF',
    hair: '#E6FDFF', boots: '#6EEBFF', pack: '#4DFFE0', goggles: '#FFFFFF', gogglesFrame: '#2BB8C8', accent: '#FFFFFF', style: 'ghost_phantom'
  },
  {
    id: 'cosmic', name: 'Viajero Cósmico', icon: '🌌', cost: 410, rarity: 'legendary',
    tunic: '#5B3CE0', tunicDark: '#362099', scarf: '#6EEBFF', hat: '#3D24A8', hatDark: '#23136B',
    hair: '#FF94E6', boots: '#24185E', pack: '#8E48E8', goggles: '#FFE87A', gogglesFrame: '#6EEBFF', accent: '#FFF8BE', style: 'cosmic'
  },
  {
    id: 'saber_knight', name: 'Guerrero Galaxia', icon: '🌟', cost: 435, rarity: 'legendary', theme: 'movies',
    tunic: '#D9C29C', tunicDark: '#A88E65', scarf: '#5C3D24', hat: '#5C3D24', hatDark: '#3B2514',
    hair: '#4A2F1D', boots: '#4A2F1D', pack: '#38E8FF', goggles: '#4EFF96', gogglesFrame: '#C4D4EB', accent: '#5C3D24', style: 'saber_knight'
  },
  {
    id: 'angel', name: 'Ángel Celeste', icon: '😇', cost: 450, rarity: 'legendary',
    tunic: '#FFFFFF', tunicDark: '#DCEBFF', scarf: '#68D2FF', hat: '#FFFDF5', hatDark: '#DCEBFF',
    hair: '#FFE078', boots: '#82D4FF', pack: '#E8F7FF', goggles: '#7CEEFF', gogglesFrame: '#FFD54F', accent: '#FFE87A', style: 'angel'
  },
  {
    id: 'cyber_hunter', name: 'Cazador Cibernético', icon: '👾', cost: 480, rarity: 'legendary', theme: 'games',
    tunic: '#2E7D4A', tunicDark: '#1C5230', scarf: '#FFB830', hat: '#2E7D4A', hatDark: '#1C5230',
    hair: '#1C5230', boots: '#293640', pack: '#38E8FF', goggles: '#FFB830', gogglesFrame: '#1A242E', accent: '#FF8524', style: 'cyber_hunter'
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

export const HATS = [
  { id: 'none',             name: 'Ninguno (Default)', icon: '🚫', cost: 0,   rarity: 'common',    swatch: '#E5DCC5' },
  { id: 'cap',              name: 'Gorra Táctica',     icon: '🧢', cost: 35,  rarity: 'common',    swatch: '#2B8BE6' },
  { id: 'explorer_hat',     name: 'Sombrero Safari',   icon: '🤠', cost: 45,  rarity: 'common',    swatch: '#B87B3E' },
  { id: 'retro_cap',        name: 'Gorra Gamer Roja',  icon: '🍄', cost: 75,  rarity: 'rare',      theme: 'games', swatch: '#E62E2E' },
  { id: 'santa_hat',        name: 'Gorro de Santa',    icon: '🎅', cost: 85,  rarity: 'rare',      holiday: 'xmas', theme: 'xmas', swatch: '#D92638' },
  { id: 'elf_hat',          name: 'Gorro de Elfo',     icon: '🧝', cost: 95,  rarity: 'rare',      holiday: 'xmas', theme: 'xmas', swatch: '#24A84B' },
  { id: 'reindeer_antlers', name: 'Cuernos de Reno',   icon: '🦌', cost: 105, rarity: 'rare',      holiday: 'xmas', theme: 'xmas', swatch: '#8C5226' },
  { id: 'witch_hat',        name: 'Sombrero Bruja',    icon: '🧙‍♀️', cost: 120, rarity: 'rare',    theme: 'halloween', swatch: '#3B235E' },
  { id: 'winter_tophat',    name: 'Chistera Nieve',    icon: '🎩', cost: 155, rarity: 'epic',      holiday: 'xmas', theme: 'xmas', swatch: '#23293A' },
  { id: 'pumpkin_mask',     name: 'Casco Calabaza',    icon: '🎃', cost: 175, rarity: 'epic',      theme: 'halloween', swatch: '#FF7B1C' },
  { id: 'space_helmet',     name: 'Casco Espacial',    icon: '⛑️', cost: 185, rarity: 'epic',      swatch: '#DCEBFF' },
  { id: 'hero_hood',        name: 'Gorro del Bosque',  icon: '🗡️', cost: 205, rarity: 'epic',      theme: 'games', swatch: '#2BA84A' },
  { id: 'viking_helm',      name: 'Casco Vikingo',     icon: '🪖', cost: 220, rarity: 'epic',      swatch: '#8B9EB5' },
  { id: 'devil_horns',      name: 'Cuernos Diablo',    icon: '😈', cost: 245, rarity: 'epic',      theme: 'halloween', swatch: '#D61E3C' },
  { id: 'wizard_hat',       name: 'Sombrero Arcano',   icon: '🧙', cost: 310, rarity: 'legendary', theme: 'movies', swatch: '#6B3CE0' },
  { id: 'cyber_visor',      name: 'Visor Cibernético', icon: '🕶️', cost: 340, rarity: 'legendary', theme: 'games', swatch: '#38E8FF' },
  { id: 'xmas_tree',        name: 'Árbol Navideño',    icon: '🎄', cost: 360, rarity: 'legendary', holiday: 'xmas', theme: 'xmas', swatch: '#22A846' },
  { id: 'royal_crown',      name: 'Corona Real',       icon: '👑', cost: 430, rarity: 'legendary', swatch: '#F5C23B' },
  { id: 'divine_halo',      name: 'Aureola Divina',    icon: '😇', cost: 620, rarity: 'mythic',    swatch: '#FFE875' },
  { id: 'phoenix_horns',    name: 'Cuernos Fénix',     icon: '🔥', cost: 760, rarity: 'mythic',    swatch: '#FF5A2B' },
  { id: 'planet_ring',      name: 'Anillo Cósmico',    icon: '🪐', cost: 900, rarity: 'mythic',    swatch: '#6EEBFF' }
];

export const SHIRTS = [
  { id: 'none',              name: 'Ninguna (Default)',  icon: '🚫', cost: 0,   rarity: 'common',    c1: '#E5DCC5', c2: '#C9B996' },
  { id: 'hoodie_sky',        name: 'Sudadera Skyward',   icon: '👕', cost: 40,  rarity: 'common',    c1: '#38A8FF', c2: '#FFE066' },
  { id: 'explorer_vest',     name: 'Chaleco Safari',     icon: '🦺', cost: 50,  rarity: 'common',    c1: '#C78A4A', c2: '#467D38' },
  { id: 'xmas_sweater',      name: 'Suéter Navideño',    icon: '🧶', cost: 90,  rarity: 'rare',      holiday: 'xmas', theme: 'xmas', c1: '#D92638', c2: '#2ECC71' },
  { id: 'xmas_tree_tee',     name: 'Playera Pino Luces', icon: '🎄', cost: 105, rarity: 'rare',      holiday: 'xmas', theme: 'xmas', c1: '#1E824C', c2: '#FFD54F' },
  { id: 'halloween_pumpkin', name: 'Playera Calabaza',   icon: '🎃', cost: 110, rarity: 'rare',      theme: 'halloween', c1: '#261C33', c2: '#FF7B1C' },
  { id: 'gamer_overalls',    name: 'Overol Retro',       icon: '🍄', cost: 135, rarity: 'rare',      theme: 'games', c1: '#2B6CE6', c2: '#E62E2E' },
  { id: 'xmas_santa_coat',   name: 'Abrigo de Santa',    icon: '🎅', cost: 170, rarity: 'epic',      holiday: 'xmas', theme: 'xmas', c1: '#D92638', c2: '#FFFFFF' },
  { id: 'halloween_bones',   name: 'Playera Esqueleto',  icon: '💀', cost: 185, rarity: 'epic',      theme: 'halloween', c1: '#191B24', c2: '#4EFF96' },
  { id: 'halloween_vamp',    name: 'Chaleco Vampiro',    icon: '🧛', cost: 200, rarity: 'epic',      theme: 'halloween', c1: '#24182E', c2: '#D91E36' },
  { id: 'hero_tunic',        name: 'Túnica del Bosque',  icon: '🗡️', cost: 220, rarity: 'epic',      theme: 'games', c1: '#2BA84A', c2: '#FFD54F' },
  { id: 'magic_cloak',       name: 'Capa Hechicero',     icon: '🪄', cost: 245, rarity: 'epic',      theme: 'movies', c1: '#212436', c2: '#B82230' },
  { id: 'web_suit',          name: 'Traje Arácnido',     icon: '🕷️', cost: 340, rarity: 'legendary', theme: 'movies', c1: '#E62234', c2: '#1D4ED8' },
  { id: 'jedi_robe',         name: 'Túnica Galaxia',     icon: '🌟', cost: 390, rarity: 'legendary', theme: 'movies', c1: '#D9C29C', c2: '#5C3D24' },
  { id: 'cyber_armor',       name: 'Pechera Reactor',    icon: '⚡', cost: 520, rarity: 'mythic',    theme: 'games', c1: '#2E4057', c2: '#38E8FF' },
  { id: 'galaxy_hoodie',     name: 'Sudadera Galaxia',   icon: '🌌', cost: 740, rarity: 'mythic',    c1: '#1E154A', c2: '#FF5CE0' }
];

export const BACKPACKS = [
  { id: 'none',          name: 'Ninguna (Default)',  icon: '🚫', cost: 0,   rarity: 'common',    c1: '#E5DCC5', c2: '#C9B996' },
  { id: 'explorer_pack', name: 'Mochila Explorador', icon: '🎒', cost: 40,  rarity: 'common',    c1: '#8E4F20', c2: '#F5DF98' },
  { id: 'school_bag',    name: 'Mochila Urbana',     icon: '📕', cost: 55,  rarity: 'common',    c1: '#D93848', c2: '#FFE066' },
  { id: 'xmas_sack',     name: 'Saco de Regalos',    icon: '🎁', cost: 95,  rarity: 'rare',      holiday: 'xmas', theme: 'xmas', c1: '#C92638', c2: '#FFD54F' },
  { id: 'xmas_wreath',   name: 'Corona Navideña',    icon: '🎄', cost: 115, rarity: 'rare',      holiday: 'xmas', theme: 'xmas', c1: '#22A846', c2: '#E63946' },
  { id: 'pumpkin_pack',  name: 'Mochila Calabaza',   icon: '🎃', cost: 125, rarity: 'rare',      theme: 'halloween', c1: '#FF7B1C', c2: '#FFF066' },
  { id: 'bat_wings',     name: 'Alas Murciélago',    icon: '🦇', cost: 185, rarity: 'epic',      theme: 'halloween', c1: '#2D1B4E', c2: '#FF5CE0' },
  { id: 'hero_shield',   name: 'Escudo Legendario',  icon: '🛡️', cost: 215, rarity: 'epic',      theme: 'games', c1: '#2663D9', c2: '#FFD54F' },
  { id: 'ghost_cloak',   name: 'Capa Espectral',     icon: '👻', cost: 240, rarity: 'epic',      theme: 'halloween', c1: '#99F0FF', c2: '#4DFFE0' },
  { id: 'proton_pack',   name: 'Mochila Protones',   icon: '⚡', cost: 330, rarity: 'legendary', theme: 'movies', c1: '#3C4654', c2: '#FF7B29' },
  { id: 'katana_pack',   name: 'Katanas Gemelas',    icon: '⚔️', cost: 380, rarity: 'legendary', theme: 'movies', c1: '#23293A', c2: '#E63946' },
  { id: 'angel_wings',   name: 'Alas Celestiales',   icon: '🪽', cost: 440, rarity: 'legendary', c1: '#FFFFFF', c2: '#FFE45E' },
  { id: 'dragon_wings',  name: 'Alas de Dragón',     icon: '🐉', cost: 620, rarity: 'mythic',    c1: '#B81D24', c2: '#FF982E' },
  { id: 'jetpack_turbo', name: 'Jetpack Turbo',      icon: '🚀', cost: 740, rarity: 'mythic',    theme: 'games', c1: '#DCE6F2', c2: '#38E8FF' },
  { id: 'galaxy_portal', name: 'Portal Galáctico',   icon: '🌌', cost: 890, rarity: 'mythic',    c1: '#4B28C9', c2: '#4DFFE0' }
];

export const BOOTS = [
  { id: 'classic',        name: 'Ningunas (Default)',  icon: '🚫', cost: 0,   rarity: 'common',    color: null,      trim: null,      fx: null },
  { id: 'hiking',         name: 'Botas Montaña',       icon: '⛰️', cost: 45,  rarity: 'common',    color: '#8C5426', trim: '#E6B85C', fx: 'laces' },
  { id: 'snow_boots',     name: 'Botas de Nieve',      icon: '❄️', cost: 85,  rarity: 'rare',      holiday: 'xmas', theme: 'xmas', color: '#D6F3FF', trim: '#FFFFFF', fx: 'frost' },
  { id: 'santa_boots',    name: 'Botas de Santa',      icon: '🎅', cost: 100, rarity: 'rare',      holiday: 'xmas', theme: 'xmas', color: '#C91E32', trim: '#FFFFFF', fx: 'gold_buckle' },
  { id: 'elf_boots',      name: 'Botas de Elfo',       icon: '🧝', cost: 115, rarity: 'rare',      holiday: 'xmas', theme: 'xmas', color: '#24A84B', trim: '#E63946', fx: 'elf_curl' },
  { id: 'witch_boots',    name: 'Botas de Bruja',      icon: '🧙‍♀️', cost: 130, rarity: 'rare',    theme: 'halloween', color: '#381F5C', trim: '#4EFF96', fx: 'witch_curl' },
  { id: 'speed_sneakers', name: 'Tenis Turbo',         icon: '👟', cost: 165, rarity: 'epic',      theme: 'games', color: '#E62234', trim: '#FFFFFF', fx: 'sneaker' },
  { id: 'bolt_boots',     name: 'Botas Rayo',          icon: '⚡', cost: 185, rarity: 'epic',      color: '#2344D9', trim: '#FFE047', fx: 'spark' },
  { id: 'skeleton_boots', name: 'Botas Esqueleto',     icon: '💀', cost: 205, rarity: 'epic',      theme: 'halloween', color: '#1B1C26', trim: '#F4F7FC', fx: 'bones' },
  { id: 'magma_boots',    name: 'Botas Magma',         icon: '🌋', cost: 230, rarity: 'epic',      color: '#3B1D1E', trim: '#FF6B2B', fx: 'flame' },
  { id: 'winged_boots',   name: 'Botas Aladas',        icon: '🪽', cost: 340, rarity: 'legendary', color: '#FFFDF5', trim: '#F5C23B', fx: 'wings' },
  { id: 'mecha_greaves',  name: 'Grebas Cibernéticas', icon: '🤖', cost: 390, rarity: 'legendary', theme: 'movies', color: '#4B5E78', trim: '#38E8FF', fx: 'mecha' },
  { id: 'jet_boots',      name: 'Propulsores Jet',     icon: '🚀', cost: 440, rarity: 'legendary', color: '#394B66', trim: '#38E8FF', fx: 'jet' },
  { id: 'crystal_boots',  name: 'Botas Cristal',       icon: '💎', cost: 640, rarity: 'mythic',    color: '#5CEBFF', trim: '#FFFFFF', fx: 'prism' },
  { id: 'cosmic_boots',   name: 'Botas Cósmicas',      icon: '🌌', cost: 820, rarity: 'mythic',    color: '#4B28C9', trim: '#FF5CE0', fx: 'cosmic' }
];

export const TRAILS = [
  { id: 'none',        name: 'Ninguna (Sin Estela)', icon: '🚫', cost: 0,   rarity: 'common',    colors: [], glow: 0, size: 0, shape: 'none' },
  { id: 'classic',     name: 'Polvo Clásico',        icon: '☁️', cost: 0,   rarity: 'common',    colors: ['#FFFDF4', '#F7EED7'], glow: 0.35, size: 1.0, shape: 'orb' },
  { id: 'lava',        name: 'Chispas de Lava',      icon: '🔥', cost: 40,  rarity: 'common',    colors: ['#FF6B2B', '#FFE066', '#FF3B3B'], glow: 0.75, size: 1.25, shape: 'orb' },
  { id: 'ice',         name: 'Copos de Hielo',       icon: '❄️', cost: 65,  rarity: 'rare',      colors: ['#E8FDFF', '#7CEEFF', '#38B6FF'], glow: 0.8,  size: 1.25, shape: 'diamond' },
  { id: 'xmas_snow',   name: 'Nieve Navideña',       icon: '☃️', cost: 90,  rarity: 'rare',      holiday: 'xmas', theme: 'xmas', colors: ['#FFFFFF', '#B8F2FF', '#FF5C6C', '#62E36D'], glow: 0.85, size: 1.35, shape: 'star' },
  { id: 'pink',        name: 'Brillos Rosa',         icon: '💖', cost: 95,  rarity: 'rare',      colors: ['#FF6BAE', '#FFB8DC', '#FFFFFF'], glow: 0.85, size: 1.3,  shape: 'star' },
  { id: 'spooky_bats', name: 'Aura Halloween',       icon: '🎃', cost: 130, rarity: 'rare',      theme: 'halloween', colors: ['#FF7B1C', '#9B5CFF', '#4EFF96'], glow: 0.9, size: 1.4, shape: 'diamond' },
  { id: 'candy_cane',  name: 'Bastón Navideño',      icon: '🍬', cost: 165, rarity: 'epic',      holiday: 'xmas', theme: 'xmas', colors: ['#FF2E4C', '#FFFFFF', '#2ECC71', '#FFE066'], glow: 0.9,  size: 1.4,  shape: 'diamond' },
  { id: 'pixel_arcade',name: 'Chispas Arcade',       icon: '🎮', cost: 175, rarity: 'epic',      theme: 'games', colors: ['#38E8FF', '#FFE047', '#FF3B8D', '#4EFF96'], glow: 0.95, size: 1.45, shape: 'diamond' },
  { id: 'rainbow',     name: 'Arcoíris Vivo',        icon: '🌈', cost: 185, rarity: 'epic',      colors: ['#FF4B5C', '#FFB830', '#4EE878', '#38D4FF', '#B56BFF'], glow: 0.95, size: 1.45, shape: 'orb' },
  { id: 'lightning',   name: 'Rayo Eléctrico',       icon: '⚡', cost: 220, rarity: 'epic',      colors: ['#FFF475', '#5CEBFF', '#FFFFFF', '#FFD026'], glow: 1.0,  size: 1.45, shape: 'diamond' },
  { id: 'stardust',    name: 'Polvo Estelar',        icon: '✨', cost: 310, rarity: 'legendary', colors: ['#FFF8BE', '#6EEBFF', '#FF8CE0', '#FFD75E'], glow: 1.0,  size: 1.55, shape: 'star' },
  { id: 'dragon_fire', name: 'Aliento de Dragón',    icon: '🐉', cost: 360, rarity: 'legendary', colors: ['#FF3B2E', '#FF9924', '#FFE85E', '#4BFF9E'], glow: 1.0,  size: 1.6,  shape: 'orb' },
  { id: 'gold',        name: 'Oro Real',             icon: '👑', cost: 420, rarity: 'legendary', colors: ['#FFF8B8', '#FFD23F', '#FF9E2C', '#FFFFFF'], glow: 1.0,  size: 1.6,  shape: 'star' },
  { id: 'nebula',      name: 'Nebulosa Mítica',      icon: '🌌', cost: 620, rarity: 'mythic',    colors: ['#9B5CFF', '#4DFFE0', '#FF52C8', '#FFF2A6'], glow: 1.15, size: 1.75, shape: 'star' },
  { id: 'light_crown', name: 'Aura Divina',          icon: '🌟', cost: 740, rarity: 'mythic',    colors: ['#FFFFFF', '#FFE875', '#7CEEFF', '#FFC4F2'], glow: 1.15, size: 1.8,  shape: 'star' },
  { id: 'supernova',   name: 'Supernova Suprema',    icon: '💥', cost: 880, rarity: 'mythic',    colors: ['#FF2E93', '#FFE047', '#38F2FF', '#A05CFF', '#FFFFFF'], glow: 1.2, size: 1.9, shape: 'star' }
];

export const PROFILE_ICONS = [
  { id: 'none',        name: 'Ninguno (Default)', icon: '🚫', cost: 0,   rarity: 'common',    bg: '#EAE2CF' },
  { id: 'compass',     name: 'Brújula Clásica',   icon: '🧭', cost: 0,   rarity: 'common',    bg: '#E8F8EB' },
  { id: 'star',        name: 'Estrella Dorada',   icon: '⭐', cost: 35,  rarity: 'common',    bg: '#FFF6D1' },
  { id: 'fire',        name: 'Llama Ardiente',    icon: '🔥', cost: 65,  rarity: 'rare',      bg: '#FFE8DD' },
  { id: 'snowflake',   name: 'Copo Invernal',     icon: '❄️', cost: 80,  rarity: 'rare',      holiday: 'xmas', theme: 'xmas', bg: '#E3F8FF' },
  { id: 'pumpkin_ico', name: 'Calabaza Terror',   icon: '🎃', cost: 90,  rarity: 'rare',      theme: 'halloween', bg: '#FFEBD6' },
  { id: 'santa_ico',   name: 'Santa Claus',       icon: '🎅', cost: 100, rarity: 'rare',      holiday: 'xmas', theme: 'xmas', bg: '#FFE6E9' },
  { id: 'ghost_ico',   name: 'Fantasmita',        icon: '👻', cost: 115, rarity: 'rare',      theme: 'halloween', bg: '#E6FAFF' },
  { id: 'gamepad_ico', name: 'Gamer Pro',         icon: '🎮', cost: 130, rarity: 'epic',      theme: 'games', bg: '#EDE8FF' },
  { id: 'tree_ico',    name: 'Pino Navideño',     icon: '🎄', cost: 145, rarity: 'epic',      holiday: 'xmas', theme: 'xmas', bg: '#E6FAEC' },
  { id: 'swords',      name: 'Espadas Reales',    icon: '⚔️', cost: 170, rarity: 'epic',      theme: 'movies', bg: '#EEF3FA' },
  { id: 'rocket',      name: 'Cohete Orbital',    icon: '🚀', cost: 210, rarity: 'epic',      bg: '#E8F2FF' },
  { id: 'dragon_ico',  name: 'Dragón Supremo',    icon: '🐉', cost: 320, rarity: 'legendary', bg: '#E6FAF0' },
  { id: 'crown_ico',   name: 'Corona de Rey',     icon: '👑', cost: 400, rarity: 'legendary', bg: '#FFF3C4' },
  { id: 'trophy',      name: 'Trofeo Campeón',    icon: '🏆', cost: 460, rarity: 'legendary', bg: '#FFF1BD' },
  { id: 'bolt',        name: 'Relámpago Puro',    icon: '⚡', cost: 580, rarity: 'mythic',    bg: '#FFFBE0' },
  { id: 'diamond',     name: 'Diamante Eterno',   icon: '💎', cost: 680, rarity: 'mythic',    bg: '#E0FCFF' },
  { id: 'galaxy',      name: 'Galaxia Infinita',  icon: '🌌', cost: 820, rarity: 'mythic',    bg: '#F0E6FF' }
];

export const VICTORIES = [
  { id: 'classic',             name: 'Ninguna (Clásica)',     icon: '🚫', cost: 0,   rarity: 'common',    colors: ['#FFE066', '#4EE878', '#38B6FF', '#FF5C77'] },
  { id: 'xmas_snowstorm',      name: 'Tormenta Navideña',     icon: '❄️', cost: 110, rarity: 'rare',      holiday: 'xmas', theme: 'xmas', colors: ['#FFFFFF', '#99EEFF', '#FF3B4E', '#35C44F', '#FFD84D'] },
  { id: 'disco_party',         name: 'Fiesta Disco',          icon: '🪩', cost: 130, rarity: 'rare',      colors: ['#FF4BC8', '#38E8FF', '#FFE047', '#9B5CFF'] },
  { id: 'halloween_moon',      name: 'Noche de Calabazas',    icon: '🎃', cost: 145, rarity: 'rare',      theme: 'halloween', colors: ['#FF7B1C', '#9B5CFF', '#4EFF96', '#FFE047'] },
  { id: 'candy_rain',          name: 'Lluvia de Dulces',      icon: '🍬', cost: 155, rarity: 'rare',      holiday: 'xmas', theme: 'xmas', colors: ['#FF4B7D', '#FFFFFF', '#4EFF96', '#FFE066', '#68D2FF'] },
  { id: 'fireworks',           name: 'Fuegos Artificiales',   icon: '🎆', cost: 195, rarity: 'epic',      colors: ['#FF4B6E', '#FFE047', '#4DFFE0', '#B56BFF', '#FF8C38'] },
  { id: 'arcade_win',          name: 'Nivel Superado 8-Bit',  icon: '🎮', cost: 225, rarity: 'epic',      theme: 'games', colors: ['#38E8FF', '#FFE047', '#4EFF96', '#FF3B8D'] },
  { id: 'haunted_portal',      name: 'Portal Fantasma',       icon: '👻', cost: 230, rarity: 'epic',      theme: 'halloween', colors: ['#4EFF96', '#9B5CFF', '#99F0FF', '#FFFFFF'] },
  { id: 'thunderstorm',        name: 'Tormenta de Rayos',     icon: '⚡', cost: 245, rarity: 'epic',      colors: ['#FFF475', '#5CEBFF', '#FFFFFF', '#4D8CFF'] },
  { id: 'samurai_petals',      name: 'Tormenta Sakura',       icon: '🌸', cost: 270, rarity: 'epic',      theme: 'movies', colors: ['#FFB8D2', '#FF6B9A', '#FFE8F0', '#FFD54F'] },
  { id: 'phoenix_rise',        name: 'Erupción Fénix',        icon: '🔥', cost: 380, rarity: 'legendary', colors: ['#FF3B2E', '#FF8C24', '#FFE85E', '#FFF8C8'] },
  { id: 'laser_saber',         name: 'Hiperespacio Láser',    icon: '⚔️', cost: 410, rarity: 'legendary', theme: 'movies', colors: ['#38E8FF', '#FF3B8D', '#FFFFFF', '#FFE047'] },
  { id: 'starfall',            name: 'Lluvia de Estrellas',   icon: '🌠', cost: 460, rarity: 'legendary', colors: ['#FFF4A3', '#FFD23F', '#6EEBFF', '#FFFFFF'] },
  { id: 'golden_rain',         name: 'Lluvia de Tesoros',     icon: '💰', cost: 490, rarity: 'legendary', colors: ['#FFF4A3', '#FFD23F', '#FFA62B', '#6EEBFF'] },
  { id: 'aurora_wave',         name: 'Aurora Arcoíris',       icon: '🌈', cost: 680, rarity: 'mythic',    colors: ['#FF4B7D', '#FFE047', '#4EFF96', '#38E8FF', '#B86BFF'] },
  { id: 'dragon_roar',         name: 'Furia de Dragón',       icon: '🐉', cost: 720, rarity: 'mythic',    colors: ['#FF4B2B', '#FFAE38', '#4EFF96', '#FFE866'] },
  { id: 'supernova_bang',      name: 'Big Bang Galáctico',    icon: '🌌', cost: 920, rarity: 'mythic',    colors: ['#FF38A8', '#7B4DFF', '#38F2FF', '#FFE866', '#FFFFFF'] },
  { id: 'celestial_ascension', name: 'Ascensión Divina',      icon: '👼', cost: 960, rarity: 'mythic',    colors: ['#FFFFFF', '#FFF4A3', '#FFD54F', '#99EEFF'] }
];

export const SHOP_CATEGORIES = [
  { id: 'skins',     icon: '🧑', labelEs: 'Skins',     labelEn: 'Skins',     items: SKINS },
  { id: 'hats',      icon: '🎩', labelEs: 'Cascos',    labelEn: 'Hats',      items: HATS },
  { id: 'shirts',    icon: '👕', labelEs: 'Camisas',   labelEn: 'Shirts',    items: SHIRTS },
  { id: 'backpacks', icon: '🎒', labelEs: 'Mochilas',  labelEn: 'Backpacks', items: BACKPACKS },
  { id: 'boots',     icon: '🥾', labelEs: 'Botas',     labelEn: 'Boots',     items: BOOTS },
  { id: 'trails',    icon: '✨', labelEs: 'Estelas',   labelEn: 'Trails',    items: TRAILS },
  { id: 'icons',     icon: '🖼️', labelEs: 'Íconos',    labelEn: 'Icons',     items: PROFILE_ICONS },
  { id: 'victories', icon: '🎉', labelEs: 'Victorias', labelEn: 'Victories', items: VICTORIES }
];

export function getSkinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}
export function getTrailById(id) {
  return TRAILS.find((t) => t.id === id) || TRAILS[1];
}
export function getHatById(id) {
  return HATS.find((h) => h.id === id) || HATS[0];
}
export function getShirtById(id) {
  return SHIRTS.find((s) => s.id === id) || SHIRTS[0];
}
export function getBackpackById(id) {
  return BACKPACKS.find((b) => b.id === id) || BACKPACKS[0];
}
export function getBootsById(id) {
  if (id === 'none') return BOOTS[0];
  return BOOTS.find((b) => b.id === id) || BOOTS[0];
}
export function getProfileIconById(id) {
  return PROFILE_ICONS.find((i) => i.id === id) || PROFILE_ICONS[1];
}
export function getVictoryById(id) {
  if (id === 'none') return VICTORIES[0];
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
      ownedTrails: ['none', 'classic'],
      ownedHats: ['none'],
      ownedShirts: ['none'],
      ownedBackpacks: ['none'],
      ownedBoots: ['classic'],
      ownedIcons: ['none', 'compass'],
      ownedVictories: ['classic'],
      equippedSkin: 'classic',
      equippedTrail: 'classic',
      equippedHat: 'none',
      equippedShirt: 'none',
      equippedBackpack: 'none',
      equippedBoots: 'classic',
      equippedIcon: 'compass',
      equippedVictory: 'classic',
      vipFounder: false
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
          ownedTrails: [...new Set(['none', 'classic', ...(Array.isArray(p.ownedTrails) ? p.ownedTrails : [])])],
          ownedHats: [...new Set(['none', ...(Array.isArray(p.ownedHats) ? p.ownedHats : [])])],
          ownedShirts: [...new Set(['none', ...(Array.isArray(p.ownedShirts) ? p.ownedShirts : [])])],
          ownedBackpacks: [...new Set(['none', ...(Array.isArray(p.ownedBackpacks) ? p.ownedBackpacks : [])])],
          ownedBoots: [...new Set(['classic', ...(Array.isArray(p.ownedBoots) ? p.ownedBoots : [])])],
          ownedIcons: [...new Set(['none', 'compass', ...(Array.isArray(p.ownedIcons) ? p.ownedIcons : [])])],
          ownedVictories: [...new Set(['classic', ...(Array.isArray(p.ownedVictories) ? p.ownedVictories : [])])],
          equippedSkin: p.equippedSkin || 'classic',
          equippedTrail: p.equippedTrail || 'classic',
          equippedHat: p.equippedHat || 'none',
          equippedShirt: p.equippedShirt || 'none',
          equippedBackpack: p.equippedBackpack || 'none',
          equippedBoots: p.equippedBoots || 'classic',
          equippedIcon: p.equippedIcon || 'compass',
          equippedVictory: p.equippedVictory || 'classic',
          vipFounder: Boolean(p.vipFounder)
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
      ...this.data.ownedTrails.filter((id) => id !== 'none'),
      ...this.data.ownedHats.filter((id) => id !== 'none').map((id) => `hat:${id}`),
      ...this.data.ownedShirts.filter((id) => id !== 'none').map((id) => `shirt:${id}`),
      ...this.data.ownedBackpacks.filter((id) => id !== 'none').map((id) => `pack:${id}`),
      ...this.data.ownedBoots.filter((id) => id !== 'classic' && id !== 'none').map((id) => `boots:${id}`),
      ...this.data.ownedIcons.filter((id) => id !== 'compass' && id !== 'none').map((id) => `icon:${id}`),
      ...this.data.ownedVictories.filter((id) => id !== 'classic' && id !== 'none').map((id) => `victory:${id}`),
      `eq_hat:${this.data.equippedHat}`,
      `eq_shirt:${this.data.equippedShirt}`,
      `eq_pack:${this.data.equippedBackpack}`,
      `eq_boots:${this.data.equippedBoots}`,
      `eq_icon:${this.data.equippedIcon}`,
      `eq_victory:${this.data.equippedVictory}`,
      ...(this.data.vipFounder ? ['vip:founder'] : [])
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
    const ownedTrails = ['none', 'classic'];
    const ownedHats = ['none'];
    const ownedShirts = ['none'];
    const ownedBackpacks = ['none'];
    const ownedBoots = ['classic'];
    const ownedIcons = ['none', 'compass'];
    const ownedVictories = ['classic'];
    let eqHat = this.data.equippedHat || 'none';
    let eqShirt = this.data.equippedShirt || 'none';
    let eqPack = this.data.equippedBackpack || 'none';
    let eqBoots = this.data.equippedBoots || 'classic';
    let eqIcon = this.data.equippedIcon || 'compass';
    let eqVictory = this.data.equippedVictory || 'classic';
    let vipFounder = Boolean(this.data.vipFounder);

    for (const token of rawList) {
      if (typeof token !== 'string') continue;
      if (token === 'vip:founder') vipFounder = true;
      else if (token.startsWith('hat:')) ownedHats.push(token.slice(4));
      else if (token.startsWith('shirt:')) ownedShirts.push(token.slice(6));
      else if (token.startsWith('pack:')) ownedBackpacks.push(token.slice(5));
      else if (token.startsWith('boots:')) ownedBoots.push(token.slice(6));
      else if (token.startsWith('icon:')) ownedIcons.push(token.slice(5));
      else if (token.startsWith('victory:')) ownedVictories.push(token.slice(8));
      else if (token.startsWith('eq_hat:')) eqHat = token.slice(7);
      else if (token.startsWith('eq_shirt:')) eqShirt = token.slice(9);
      else if (token.startsWith('eq_pack:')) eqPack = token.slice(8);
      else if (token.startsWith('eq_boots:')) eqBoots = token.slice(9);
      else if (token.startsWith('eq_icon:')) eqIcon = token.slice(8);
      else if (token.startsWith('eq_victory:')) eqVictory = token.slice(11);
      else if (token !== 'none') ownedTrails.push(token);
    }

    const uniqTrails = [...new Set(ownedTrails)];
    const uniqHats = [...new Set(ownedHats)];
    const uniqShirts = [...new Set(ownedShirts)];
    const uniqBackpacks = [...new Set(ownedBackpacks)];
    const uniqBoots = [...new Set(ownedBoots)];
    const uniqIcons = [...new Set(ownedIcons)];
    const uniqVictories = [...new Set(ownedVictories)];

    const eqSkin = ownedSkins.includes(profile.equipped_skin) ? profile.equipped_skin : 'classic';
    const eqTrailRaw = profile.equipped_trail || 'classic';
    const eqTrail = uniqTrails.includes(eqTrailRaw) ? eqTrailRaw : 'classic';

    this.data = {
      stars: Math.max(0, Math.round(Number(profile.stars) || 0)),
      ownedSkins,
      ownedTrails: uniqTrails,
      ownedHats: uniqHats,
      ownedShirts: uniqShirts,
      ownedBackpacks: uniqBackpacks,
      ownedBoots: uniqBoots,
      ownedIcons: uniqIcons,
      ownedVictories: uniqVictories,
      equippedSkin: eqSkin,
      equippedTrail: eqTrail,
      equippedHat: uniqHats.includes(eqHat) ? eqHat : 'none',
      equippedShirt: uniqShirts.includes(eqShirt) ? eqShirt : 'none',
      equippedBackpack: uniqBackpacks.includes(eqPack) ? eqPack : 'none',
      equippedBoots: uniqBoots.includes(eqBoots) ? eqBoots : 'classic',
      equippedIcon: uniqIcons.includes(eqIcon) ? eqIcon : 'compass',
      equippedVictory: uniqVictories.includes(eqVictory) ? eqVictory : 'classic',
      vipFounder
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

  isVipFounder() {
    return Boolean(this.data.vipFounder);
  }

  setVipFounder(flag = true) {
    this.data.vipFounder = Boolean(flag);
    this.save();
  }

  grantItem(category, id, autoEquip = false) {
    const ownedKeyMap = {
      skins: 'ownedSkins',
      trails: 'ownedTrails',
      hats: 'ownedHats',
      shirts: 'ownedShirts',
      backpacks: 'ownedBackpacks',
      boots: 'ownedBoots',
      icons: 'ownedIcons',
      victories: 'ownedVictories'
    };
    const equipKeyMap = {
      skins: 'equippedSkin',
      trails: 'equippedTrail',
      hats: 'equippedHat',
      shirts: 'equippedShirt',
      backpacks: 'equippedBackpack',
      boots: 'equippedBoots',
      icons: 'equippedIcon',
      victories: 'equippedVictory'
    };
    const oKey = ownedKeyMap[category];
    if (!oKey) return;
    if (!this.data[oKey].includes(id)) {
      this.data[oKey].push(id);
    }
    if (autoEquip && equipKeyMap[category]) {
      this.data[equipKeyMap[category]] = id;
    }
    this.save();
  }

  getEquippedSkin() { return getSkinById(this.data.equippedSkin); }
  getEquippedTrail() { return getTrailById(this.data.equippedTrail); }
  getEquippedHat() { return getHatById(this.data.equippedHat); }
  getEquippedShirt() { return getShirtById(this.data.equippedShirt); }
  getEquippedBackpack() { return getBackpackById(this.data.equippedBackpack); }
  getEquippedBoots() { return getBootsById(this.data.equippedBoots); }
  getEquippedIcon() {
    if (this.data.equippedIcon === 'none') {
      const sk = this.getEquippedSkin();
      return { id: 'none', name: 'Por Defecto', icon: sk.icon || '🧭', bg: '#E8F8EB' };
    }
    return getProfileIconById(this.data.equippedIcon);
  }
  getEquippedVictory() { return getVictoryById(this.data.equippedVictory); }

  getOwnedProfileIcons() {
    return PROFILE_ICONS.filter((ic) => this.data.ownedIcons.includes(ic.id));
  }

  getTotalOwnedCount() {
    return (
      this.data.ownedSkins.length +
      this.data.ownedTrails.filter((x) => x !== 'none').length +
      this.data.ownedHats.filter((x) => x !== 'none').length +
      this.data.ownedShirts.filter((x) => x !== 'none').length +
      this.data.ownedBackpacks.filter((x) => x !== 'none').length +
      this.data.ownedBoots.length +
      this.data.ownedIcons.filter((x) => x !== 'none').length +
      this.data.ownedVictories.length
    );
  }

  isOwned(category, id) {
    const map = {
      skins: this.data.ownedSkins,
      trails: this.data.ownedTrails,
      hats: this.data.ownedHats,
      shirts: this.data.ownedShirts,
      backpacks: this.data.ownedBackpacks,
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
      shirts: this.data.equippedShirt,
      backpacks: this.data.equippedBackpack,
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
      shirts: 'ownedShirts',
      backpacks: 'ownedBackpacks',
      boots: 'ownedBoots',
      icons: 'ownedIcons',
      victories: 'ownedVictories'
    };
    const equipKeyMap = {
      skins: 'equippedSkin',
      trails: 'equippedTrail',
      hats: 'equippedHat',
      shirts: 'equippedShirt',
      backpacks: 'equippedBackpack',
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
