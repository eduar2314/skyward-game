/**
 * BRISA ALTA // Paleta de colores estilo diorama de juguete brillante.
 * Viaje vertical cambiando de temática cada 500 metros, alternando mundos soleados y NIVELES DE NOCHE
 * donde se enciende la lámpara frontal del explorador:
 *   0m    -> Núcleo de la Tierra (día/lava cálida)
 *   500m  -> Cavernas de Cristal (penumbra cristalina · lámpara suave)
 *   1000m -> Superficie: Pradera Verde (día soleado)
 *   1500m -> Bosque de Noche (¡NOCHE! luciérnagas, luna y lámpara frontal)
 *   2000m -> Ciudad Rascacielos (día soleado)
 *   2500m -> Ciudad Nocturna (¡NOCHE! rascacielos iluminados y lámpara frontal)
 *   3000m -> Reino de las Nubes (día soleado)
 *   3500m -> Estación Orbital (noche orbital con estrellas y lámpara)
 *   4000m+-> Espacio Profundo (cosmos nocturno infinito)
 */
export const PALETTE = {
  // Contornos cálidos tipo diorama
  outline: '#4A2F1D',
  outlineSoft: '#6E4B32',
  shadowSoft: 'rgba(54, 34, 18, 0.24)',

  // Cielos y nubes
  skyTop: '#4EB4F0',
  skyMid: '#8AD8FF',
  skyLow: '#DDF5FF',
  cloud: '#FFFFFF',
  cloudShade: '#DCEEF9',

  // Pradera y follaje brillante
  grassBright: '#78E864',
  grassMain: '#47C952',
  grassDeep: '#2A9A3E',
  earthLight: '#C98A55',
  earthMain: '#A66A3C',
  earthDeep: '#7D4B27',

  // Piedra, mármol, basalto y ciudad
  sandLight: '#FFF3C9',
  sandMain: '#F0D590',
  stoneLight: '#E5DCC5',
  stoneMain: '#C7BA9D',
  stoneDeep: '#9E9074',
  basaltLight: '#73585A',
  basaltMain: '#523C40',
  basaltDeep: '#3A282C',
  lavaBright: '#FFE46B',
  lavaMain: '#FF7B3B',
  lavaDeep: '#E63E3A',
  crystalLight: '#A8F9FF',
  crystalMain: '#45D9E8',
  crystalPurple: '#9B7CFF',
  brickLight: '#E8896B',
  brickMain: '#CC674B',
  steelYellow: '#F7C948',
  marbleLight: '#FFFDF7',
  marbleMain: '#EAE4D3',

  // Madera, techos y detalles de juguete
  woodLight: '#E8A55A',
  woodMain: '#C77D3A',
  woodDeep: '#8E4F20',
  roofRed: '#EA5B50',
  roofDark: '#C43B35',

  // Personaje explorador y acentos brillantes
  heroGreen: '#3EC94D',
  heroGreenDark: '#269436',
  heroHair: '#8C522B',
  heroSkin: '#FFE0BD',
  scarfRed: '#F25555',
  goldBright: '#FFE46B',
  goldMain: '#F2B830',
  goldDeep: '#C28218',
  gemGreen: '#2DE07A',
  gemBlue: '#38B6FF',
  gemCoral: '#FF4B6E',
  sparkCyan: '#6EEBFF',
  mushroomRed: '#F24957',
  mushroomCap: '#D42E3D',
  cream: '#FFFDF4',
  parchment: '#F7EED7',
  white: '#FFFFFF',

  // Aliases compatibles
  neon: '#FF4B6E',
  neonSoft: '#FF859D',
  rimBlue: '#38B6FF',
  amber: '#F2B830',
  emerald: '#2DE07A',
  steel: '#C7BA9D',
  steelBright: '#FFF8E0'
};

export const WORLD = {
  width: 960,
  wallThickness: 46,
  groundY: 0,
  pixelsPerMeter: 8
};

// Cambio de temática cada 500 metros (y zona especial de Trampolines + Bolas de Fuego de 250m a 500m!)
export const SECTORS = [
  {
    id: 1,
    name: 'NÚCLEO DE LA TIERRA',
    minM: 0,
    accent: '#E65335',
    badgeBg: '#FFE9E0',
    bgTop: '#963A3A',
    bgMid: '#D96645',
    bgBottom: '#FFB35C',
    biome: 'core',
    night: 0
  },
  {
    id: 2,
    name: 'LLUVIA DE FUEGO 🔥',
    minM: 250,
    accent: '#FF4B2B',
    badgeBg: '#FFE5DC',
    bgTop: '#7D232A',
    bgMid: '#C94732',
    bgBottom: '#FF9E44',
    biome: 'core',
    night: 0,
    isFireRain: true
  },
  {
    id: 3,
    name: 'CAVERNAS DE CRISTAL',
    minM: 500,
    accent: '#239CB0',
    badgeBg: '#E0F9FC',
    bgTop: '#243A6B',
    bgMid: '#3C7E99',
    bgBottom: '#78CFCB',
    biome: 'cavern',
    night: 0.44
  },
  {
    id: 4,
    name: 'SUPERFICIE · PRADERA',
    minM: 1000,
    accent: '#2FA846',
    badgeBg: '#E6FAEA',
    bgTop: '#52BCF5',
    bgMid: '#98E0FF',
    bgBottom: '#E3F7FF',
    biome: 'meadow',
    night: 0
  },
  {
    id: 5,
    name: 'BOSQUE DE NOCHE 🌙',
    minM: 1500,
    accent: '#3F7AD6',
    badgeBg: '#E5EEFF',
    bgTop: '#162447',
    bgMid: '#243B6B',
    bgBottom: '#355A7D',
    biome: 'nightForest',
    night: 0.68
  },
  {
    id: 6,
    name: 'CIUDAD RASCACIELOS',
    minM: 2000,
    accent: '#D97B1E',
    badgeBg: '#FFF3DF',
    bgTop: '#4A9EE6',
    bgMid: '#8FD0FA',
    bgBottom: '#FFE4BC',
    biome: 'city',
    night: 0
  },
  {
    id: 7,
    name: 'CIUDAD NOCTURNA 🌙',
    minM: 2500,
    accent: '#6E5AE6',
    badgeBg: '#ECE8FF',
    bgTop: '#151B3B',
    bgMid: '#263161',
    bgBottom: '#434B82',
    biome: 'nightCity',
    night: 0.66
  },
  {
    id: 8,
    name: 'REINO DE LAS NUBES',
    minM: 3000,
    accent: '#2C8CD9',
    badgeBg: '#E6F4FF',
    bgTop: '#469CE8',
    bgMid: '#99DAFF',
    bgBottom: '#FFF9E8',
    biome: 'sky',
    night: 0
  },
  // === FASE ORBITAL Y EXPLORACIÓN ESPACIAL: SECCIONES DE 500 METROS CADA UNA ===
  {
    id: 9,
    name: 'TRANSBORDADOR ESPACIAL 🚀',
    minM: 3500,
    accent: '#3FA4F5',
    badgeBg: '#E3F4FF',
    bgTop: '#152554',
    bgMid: '#284C96',
    bgBottom: '#5685D6',
    biome: 'shuttle',
    night: 0.32
  },
  {
    id: 10,
    name: 'ESTACIÓN ESPACIAL ISS 🛰️',
    minM: 4000,
    accent: '#4C64D9',
    badgeBg: '#EAEFFF',
    bgTop: '#142047',
    bgMid: '#264285',
    bgBottom: '#4E73C4',
    biome: 'iss',
    night: 0.34
  },
  {
    id: 11,
    name: 'LA LUNA 🌕',
    minM: 4500,
    accent: '#90A4C8',
    badgeBg: '#EEF2FA',
    bgTop: '#0B1024',
    bgMid: '#192242',
    bgBottom: '#303B61',
    biome: 'moon',
    night: 0.30
  },
  {
    id: 12,
    name: 'TELESCOPIO HUBBLE 🔭',
    minM: 5000,
    accent: '#2898E8',
    badgeBg: '#E3F4FF',
    bgTop: '#0E193D',
    bgMid: '#1C346E',
    bgBottom: '#35569E',
    biome: 'hubble',
    night: 0.32
  },
  {
    id: 13,
    name: 'TELESCOPIO JAMES WEBB ✨',
    minM: 5500,
    accent: '#E09B1F',
    badgeBg: '#FFF4DA',
    bgTop: '#111033',
    bgMid: '#251E59',
    bgBottom: '#45317A',
    biome: 'webb',
    night: 0.30
  },
  {
    id: 14,
    name: 'SONDA CHALLENGER 📡',
    minM: 6000,
    accent: '#24B4D6',
    badgeBg: '#E0FAFF',
    bgTop: '#0D1330',
    bgMid: '#1B2759',
    bgBottom: '#38326E',
    biome: 'challenger',
    night: 0.30
  },
  {
    id: 15,
    name: 'MAR DE CONSTELACIONES ✨',
    minM: 6500,
    accent: '#E8B838',
    badgeBg: '#FFF6D8',
    bgTop: '#091030',
    bgMid: '#16245C',
    bgBottom: '#2B2B72',
    biome: 'constellations',
    night: 0.28
  },
  // === ESPACIO PROFUNDO: CAMBIO DE MARAVILLA CÓSMICA CADA 1500 METROS ===
  {
    id: 16,
    name: 'SISTEMA DE 3 SOLES ☀️',
    minM: 7000,
    accent: '#FF8C32',
    badgeBg: '#FFEEE0',
    bgTop: '#120C29',
    bgMid: '#2B194C',
    bgBottom: '#592B52',
    biome: 'threeBody',
    night: 0.26
  },
  {
    id: 17,
    name: 'VÍA LÁCTEA 🌌',
    minM: 8500,
    accent: '#C94BD6',
    badgeBg: '#FCE8FF',
    bgTop: '#130D36',
    bgMid: '#311B63',
    bgBottom: '#5E2B7A',
    biome: 'milkyway',
    night: 0.30
  },
  {
    id: 18,
    name: 'GALAXIA ANDRÓMEDA 🌀',
    minM: 10000,
    accent: '#7A5CFF',
    badgeBg: '#EFE8FF',
    bgTop: '#0A1033',
    bgMid: '#1F2566',
    bgBottom: '#46358A',
    biome: 'andromeda',
    night: 0.30
  },
  {
    id: 19,
    name: 'PILARES DE LA CREACIÓN ✨',
    minM: 11500,
    accent: '#E09624',
    badgeBg: '#FFF4DC',
    bgTop: '#0E2438',
    bgMid: '#1E4C5E',
    bgBottom: '#4A3628',
    biome: 'pillars',
    night: 0.28
  },
  {
    id: 20,
    name: 'ESTRELLA SUPERGIGANTE ☀️',
    minM: 13000,
    accent: '#FF7B29',
    badgeBg: '#FFEBE0',
    bgTop: '#1C0E2E',
    bgMid: '#4A1F42',
    bgBottom: '#8C3B2B',
    biome: 'superstar',
    night: 0.26
  },
  {
    id: 21,
    name: 'NEBULOSA HÉLICE 👁️',
    minM: 14500,
    accent: '#28C9E8',
    badgeBg: '#E0FAFF',
    bgTop: '#0B122E',
    bgMid: '#1A2454',
    bgBottom: '#3D1D4D',
    biome: 'helix',
    night: 0.28
  },
  {
    id: 22,
    name: 'AGUJERO NEGRO 🕳️',
    minM: 16000,
    accent: '#F5A623',
    badgeBg: '#FFF3D6',
    bgTop: '#080814',
    bgMid: '#1A1330',
    bgBottom: '#3B2040',
    biome: 'blackhole',
    night: 0.30
  }
];

export function getSectorForMeters(meters) {
  for (let i = SECTORS.length - 1; i >= 0; i--) {
    if (meters >= SECTORS[i].minM) return SECTORS[i];
  }
  return SECTORS[0];
}
