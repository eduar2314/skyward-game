import { WORLD, getSectorForMeters } from './palette.js';

/**
 * Torre infinita de BRISA ALTA (8 px = 1m):
 * - Cambia de mundo completo cada 500 metros (4000 px):
 *   0m Núcleo -> 500m Cavernas de Cristal -> 1000m Pradera -> 1500m Ciudad ->
 *   2000m Nubes -> 2500m Estratosfera -> 3000m Órbita -> 3500m+ Espacio Profundo!
 * - Obstáculos y trampas ultra variados:
 *   * Trampolines de resorte mecánico ▲▲ (`bounce`)
 *   * Bloques rítmicos alternantes estilo Mario (`blink`, fase A/B)
 *   * Cintas transportadoras (`conveyor`), colapsables (`crumble`), móviles (`moving`)
 *   * Púas retráctiles (`hasSpikes`)
 *   * Corrientes de viento LATERALES con ventilador de muro (`sideWinds`) — ¡te empujan de lado!
 *   * Géiseres / corrientes ASCENDENTES (`winds`)
 *   * Bumpers elásticos de pinball 360° (`bumpers`)
 *   * Orbes giratorios en cadena estilo bola de fuego (`orbiters`)
 *   * Rocas / estalactitas / meteoritos que caen con aviso `!` (`fallingRocks`)
 *   * Slimes saltarines (`hoppers`), Bichos alados (`drones`), Cañones de muro (`turrets`),
 *     Sierras en riel (`saws`) y Rayos Prisma (`lasers`).
 */

function createSeededRng(seed = 202609) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createTowerLevel() {
  const L = WORLD.wallThickness;             // 46
  const R = WORLD.width - WORLD.wallThickness; // 914
  const rng = createSeededRng(884209);

  const platforms = [];
  const drones = [];
  const hoppers = [];
  const turrets = [];
  const saws = [];
  const lasers = [];
  const winds = [];
  const sideWinds = [];
  const bumpers = [];
  const orbiters = [];
  const rockSpawners = [];
  const lightnings = [];
  const thwomps = [];
  const pendulums = [];
  const vortexes = [];
  const spikies = [];
  const bats = [];
  const ghosts = [];
  const jellies = [];
  const bombers = [];
  const cores = [];
  const heals = [];
  const milestones = [];
  let nextId = 1;

  const addPlat = (x, y, w, h = 24, type = 'armor', opts = {}) => {
    const plat = {
      id: nextId++,
      x,
      y,
      w,
      h,
      type,
      baseX: x,
      baseY: y,
      vx: 0,
      vy: 0,
      moveAxis: opts.moveAxis || 'x',
      moveRange: opts.moveRange || 0,
      moveSpeed: opts.moveSpeed || 1.6,
      movePhase: opts.movePhase || 0,
      beltSpeed: opts.beltSpeed || 0,
      crumbleState: 'solid',
      crumbleTimer: 0,
      bounceAnim: 0,
      // Para bloques rítmicos alternantes ('blink')
      blinkGroup: opts.blinkGroup || 0, // 0 = Azul, 1 = Coral
      blinkSolid: true,
      blinkWarn: false,
      // Para plataforma balancín ('seesaw')
      tilt: 0,
      tiltVel: 0,
      label: opts.label || null,
      milestoneM: opts.milestoneM || 0,
      isWorldGate: opts.isWorldGate || false,
      checkpointReached: false,
      // Púas retráctiles
      hasSpikes: Boolean(opts.hasSpikes),
      spikePeriod: opts.spikePeriod || 3.4,
      spikePhase: opts.spikePhase || 0,
      spikeState: 'hidden'
    };
    platforms.push(plat);
    return plat;
  };

  const addDrone = (x, y, patrolRange = 110, speed = 110, phase = 0) => {
    drones.push({
      id: nextId++,
      x,
      y,
      baseX: x,
      baseY: y,
      w: 38,
      h: 28,
      patrolRange,
      speed,
      dir: 1,
      phase,
      alive: true,
      respawnTimer: 0
    });
  };

  const addHopper = (plat, phase = 0) => {
    hoppers.push({
      id: nextId++,
      platId: plat.id,
      x: plat.x + plat.w / 2 - 17,
      y: plat.y - 30,
      w: 34,
      h: 30,
      vx: 75 * (rng() < 0.5 ? 1 : -1),
      vy: 0,
      minX: plat.x + 8,
      maxX: plat.x + plat.w - 42,
      floorY: plat.y,
      jumpTimer: 1.0 + (phase % 1.2),
      crouchTimer: 0,
      grounded: true,
      alive: true,
      respawnTimer: 0
    });
  };

  const addTurret = (side, y, period = 3.2, phase = 0, variant = 'straight', angle = 0) => {
    turrets.push({
      id: nextId++,
      side,
      x: side === -1 ? L : R - 34,
      y,
      w: 34,
      h: 34,
      period,
      timer: phase % period,
      recoil: 0,
      variant, // 'straight' | 'diagonal' | 'curve'
      angle    // radianes (negativo = dispara hacia arriba en diagonal, positivo = hacia abajo)
    });
  };

  const addSaw = (cx, y, range = 110, speed = 1.9, phase = 0) => {
    saws.push({
      id: nextId++,
      cx,
      x: cx,
      y,
      r: 20,
      range,
      speed,
      phase,
      angle: 0
    });
  };

  const addLaser = (x, y, w, h, period = 3.1, activeDur = 1.0, phase = 0) => {
    lasers.push({
      id: nextId++,
      x,
      y,
      w,
      h,
      period,
      activeDur,
      warnDur: 0.65,
      phase,
      state: 'off'
    });
  };

  const addWind = (x, y, w, h, force = 2350) => {
    winds.push({ id: nextId++, x, y, w, h, force });
  };

  // Viento lateral que empuja desde un ventilador en el muro izq (-1 -> empuja +X) o der (1 -> empuja -X)
  const addSideWind = (side, y, h = 135, force = 680) => {
    sideWinds.push({
      id: nextId++,
      side, // -1 ventilador en muro izq, 1 ventilador en muro der
      dir: side === -1 ? 1 : -1,
      x: L,
      y,
      w: R - L,
      h,
      force
    });
  };

  // Bumper elástico de pinball 360°
  const addBumper = (x, y, r = 22) => {
    bumpers.push({
      id: nextId++,
      x,
      y,
      r,
      hitAnim: 0
    });
  };

  // Orbe giratorio en cadena (estilo bola de fuego clásica)
  const addOrbiter = (cx, cy, radius = 64, speed = 2.2, count = 1, phase = 0) => {
    orbiters.push({
      id: nextId++,
      cx,
      cy,
      radius,
      speed,
      count,
      phase,
      orbR: 13
    });
  };

  // Zona donde caen rocas / estalactitas / meteoritos con aviso '!'
  const addRockSpawner = (x, y, period = 4.0, phase = 0) => {
    rockSpawners.push({
      id: nextId++,
      x,
      y,
      period,
      timer: phase % period,
      warnDur: 0.9
    });
  };

  // Trampa de Rayo vertical (nube eléctrica que avisa con chispas y lanza un rayo!)
  const addLightning = (x, topY, strikeH = 215, period = 3.6, phase = 0) => {
    lightnings.push({
      id: nextId++,
      x,
      y: topY,
      w: 36,
      h: strikeH,
      period,
      warnDur: 0.85,
      strikeDur: 0.42,
      phase,
      state: 'idle', // 'idle' | 'warn' | 'strike'
      prevState: 'idle',
      boltSeed: Math.floor(rng() * 1000)
    });
  };

  // === NUEVAS TRAMPAS: BLOQUE PISÓN, PÉNDULO Y VÓRTICE AÉREO ===
  const addThwomp = (x, homeY, dropDist = 170) => {
    thwomps.push({
      id: nextId++,
      x,
      y: homeY,
      homeY,
      maxY: homeY + dropDist,
      w: 56,
      h: 56,
      vy: 0,
      state: 'idle', // 'idle' | 'warn' | 'slam' | 'rest' | 'rise'
      timer: 0,
      shakeX: 0
    });
  };

  const addPendulum = (anchorX, anchorY, length = 110, speed = 2.0, maxAngle = 0.85, phase = 0) => {
    pendulums.push({
      id: nextId++,
      anchorX,
      anchorY,
      length,
      speed,
      maxAngle,
      phase,
      angle: 0,
      bobX: anchorX,
      bobY: anchorY + length,
      bobR: 19
    });
  };

  const addVortex = (x, y, radius = 122, force = 620) => {
    vortexes.push({
      id: nextId++,
      x,
      y,
      radius,
      force,
      phase: rng() * Math.PI * 2
    });
  };

  // === NUEVOS ENEMIGOS: ERIZO, MURCIÉLAGO, FANTASMA TÍMIDO, MEDUSA ELÉCTRICA, BOMBITA ===
  const addSpiky = (plat) => {
    spikies.push({
      id: nextId++,
      x: plat.x + plat.w / 2 - 17,
      y: plat.y - 26,
      w: 34,
      h: 26,
      vx: (rng() < 0.5 ? -1 : 1) * 76,
      minX: plat.x + 6,
      maxX: plat.x + plat.w - 40
    });
  };

  const addBat = (homeX, homeY) => {
    bats.push({
      id: nextId++,
      x: homeX - 18,
      y: homeY,
      homeX: homeX - 18,
      homeY,
      w: 36,
      h: 26,
      vx: 0,
      vy: 0,
      state: 'hang', // 'hang' | 'alert' | 'swoop' | 'return'
      timer: 0,
      swoopDir: 1,
      swoopT: 0,
      alive: true,
      respawnTimer: 0
    });
  };

  const addGhost = (x, y) => {
    ghosts.push({
      id: nextId++,
      x,
      y,
      homeX: x,
      homeY: y,
      w: 36,
      h: 38,
      vx: 0,
      vy: 0,
      shy: false,
      facing: 1,
      bobPhase: rng() * Math.PI * 2
    });
  };

  const addJelly = (x, baseY, amp = 46, speed = 1.7, phase = 0) => {
    jellies.push({
      id: nextId++,
      x: x - 18,
      y: baseY,
      baseY,
      w: 36,
      h: 36,
      amp,
      speed,
      phase,
      charged: false,
      warn: false,
      alive: true,
      respawnTimer: 0
    });
  };

  const addBomber = (plat) => {
    bombers.push({
      id: nextId++,
      x: plat.x + plat.w / 2 - 15,
      y: plat.y - 30,
      homeX: plat.x + plat.w / 2 - 15,
      homeY: plat.y - 30,
      w: 30,
      h: 30,
      vx: (rng() < 0.5 ? -1 : 1) * 62,
      minX: plat.x + 6,
      maxX: plat.x + plat.w - 36,
      state: 'patrol', // 'patrol' | 'armed' | 'dead'
      fuseTimer: 0,
      respawnTimer: 0
    });
  };

  const addCore = (x, y) => {
    cores.push({
      id: nextId++,
      x,
      y,
      r: 13,
      collected: false,
      bobPhase: rng() * Math.PI * 2
    });
  };

  // Curaciones en el camino (activas en Modo Supervivencia: 'heart' +25 HP, 'elixir' +50 HP)
  const addHeal = (x, y, kind = 'heart') => {
    heals.push({
      id: nextId++,
      x,
      y,
      r: 15,
      kind, // 'heart' (+25) | 'elixir' (+50)
      amount: kind === 'elixir' ? 50 : 25,
      collected: false,
      bobPhase: rng() * Math.PI * 2
    });
  };

  // =========================================================================
  // TRAMO INICIAL MULTI-CAMINO EN EL NÚCLEO (0m a ~250m -> y: 0 a -2000)
  // ¡Dos rutas posibles desde el inicio!
  //   - Ruta Derecha (clásica): cajas y plataformas firmes
  //   - Ruta Izquierda (atajo rápido): trampolín/bumper y estrellas extra
  // =========================================================================
  addPlat(L, 0, R - L, 48, 'armor', { label: 'NÚCLEO DE LA TIERRA · 0M' });

  // Piso 1: Dos opciones de subida (izq o derecha!)
  addPlat(110, -86, 122, 26, 'crate');     // Camino Izquierdo
  addPlat(355, -84, 126, 26, 'crate');     // Camino Central-Derecho
  addPlat(695, -92, 130, 24, 'armor');     // Camino Extremo Derecho

  // Piso 2: Ramas izquierda (hielo resbaladizo!) y derecha (firme)
  addPlat(78, -178, 136, 24, 'ice');       // Rama Izq: ¡Primera plataforma de Hielo!
  const pSpiky1 = addPlat(500, -168, 175, 24, 'armor'); // Rama Der
  addSpiky(pSpiky1); // ¡Primer Erizo con púas (saltar limpio por encima)!
  addCore(145, -218);

  // Piso 3: Izquierda tiene trampolín atajo; derecha sube paso a paso
  addPlat(225, -268, 114, 26, 'bounce');   // ¡Atajo rápido Izquierdo!
  addPlat(695, -258, 170, 24, 'armor');    // Camino Derecho seguro
  addCore(780, -300);

  // Piso 4: Slime en el centro + pasarela derecha alternativa
  const pHop1 = addPlat(415, -352, 195, 24, 'armor');
  addHopper(pHop1, 0.2);
  addBumper(315, -425, 22);
  addCore(315, -490);

  addPlat(105, -448, 165, 24, 'armor');    // Salida del atajo izquierdo
  addPlat(695, -445, 160, 24, 'armor');    // Alternativa derecha (puedes rodear el slime!)
  addHeal(775, -486, 'heart');             // Primera curación visible (~55m) en Supervivencia!

  // Piso 5: Trampolín central-izq Y camino de plataformas por la derecha
  addPlat(255, -540, 118, 26, 'bounce');
  addPlat(515, -540, 140, 24, 'crate');
  addPlat(715, -638, 148, 24, 'armor');

  // Primer Cañón Congelador ❄️ (desde muro derecho, espaciado con aire!)
  addTurret(1, -670, 4.1, 1.2, 'freeze', 0);
  addPlat(440, -745, 195, 24, 'seesaw'); // ¡Primera plataforma Balancín!
  addPlat(105, -742, 155, 24, 'armor');

  // ¡Primera Ráfaga de Viento Lateral con Ventilador en el muro izquierdo! (sin púas encima para no saturar)
  addSideWind(-1, -990, 145, 580);
  addPlat(690, -840, 165, 24, 'armor');
  addPlat(220, -842, 145, 24, 'crate');
  addTurret(1, -868, 4.3, 1.5, 'windblast', 0); // ¡Primer Cañón Retropropulsor 💨!
  addPlat(475, -935, 155, 24, 'armor');
  // ¡Primera Trampa de Rayo sobre la plataforma central de ~117m!
  addLightning(552, -1125, 190, 3.9, 0.9);
  addPlat(120, -942, 140, 24, 'armor');
  addPlat(225, -1030, 165, 24, 'armor');
  addPlat(690, -1032, 150, 24, 'armor');
  addCore(310, -1075);
  addHeal(765, -1074, 'heart');            // Curación intermedia (~130m)

  // Plataforma móvil limpia + camino lateral colapsable (respiro sin orbe amontonado)
  addPlat(460, -1130, 148, 22, 'moving', { moveAxis: 'x', moveRange: 115, moveSpeed: 1.4 });
  addPlat(705, -1225, 160, 24, 'armor', { hasSpikes: true, spikePeriod: 3.8, spikePhase: 0.5 });
  addPlat(95, -1222, 145, 24, 'crumble');

  // Primer Cañón Pegajoso 🍯 (muro izquierdo, espaciado con aire)
  addTurret(-1, -1355, 4.2, 1.6, 'sticky', 0);

  // Bloques Rítmicos Alternantes (Izquierda) Y camino con Bombita Caminante (Derecha)
  addPlat(490, -1320, 130, 24, 'blink', { blinkGroup: 0 });
  const pBomb1 = addPlat(710, -1322, 165, 24, 'armor');
  addBomber(pBomb1);
  addPlat(285, -1415, 130, 24, 'blink', { blinkGroup: 1 });
  addPlat(630, -1420, 150, 24, 'armor');
  addPlat(105, -1510, 155, 24, 'armor');
  addPlat(725, -1518, 140, 26, 'bounce');
  addCore(180, -1552);
  addTurret(1, -1545, 4.5, 1.3, 'warp', 0);     // ¡Primer Cañón Teletransportador 🌀!
  addTurret(-1, -1622, 4.4, 2.1, 'mud', 0);     // ¡Primer Cañón de Lodo 💩!

  // Corriente ascendente (Izquierda) + Péndulo con bola en el centro-derecha
  addWind(295, -1755, 115, 245, 2380);
  addPlat(480, -1690, 175, 24, 'armor');
  addPendulum(620, -1870, 102, 1.9, 0.78, 0.3);

  // Bloque Pisón (Thwomp) a la izquierda + plataforma limpia derecha
  addThwomp(210, -1930, 135);
  addPlat(695, -1790, 155, 24, 'armor');
  addPlat(110, -1795, 145, 24, 'armor');
  addTurret(1, -1825, 4.3, 1.1, 'tesla', 0);    // ¡Primer Cañón Eléctrico Tesla ⚡!
  addPlat(465, -1890, 165, 24, 'conveyor', { beltSpeed: -105 });

  // Balcón de entrada a la ZONA ESPECIAL DE TRAMPOLINES Y BOLAS DE FUEGO (250m = -2000px!)
  // ¡También lleva Bandera Checkpoint intermedia de 250m + Elixir de curación!
  addPlat(285, -2000, 390, 28, 'armor', { milestoneM: 250, isWorldGate: false });
  addCore(370, -2042);
  addHeal(590, -2042, 'elixir');
  milestones.push({ meters: 250, y: -2000, x: 285, w: 390, isWorldGate: false });

  // =========================================================================
  // ZONA ESPECIAL: LLUVIA DE FUEGO · SOLO TRAMPOLINES (250m a 500m -> -2000 a -4000)
  // ¡CERO trampas fijas (ni sierras, ni púas, ni cañones, ni láseres)!
  // Solo trampolines ▲▲▲ en doble ruta para rebotar de piso en piso mientras
  // esquivas Bolas de Fuego que caen en vertical al azar desde arriba!
  // =========================================================================
  let fy = -2000;
  let flip = 0;
  while (fy - 192 > -3860) {
    const stepY = 192; // Altura perfecta para encadenar trampolín -> trampolín (~24m por rebote!)
    const leftX = flip % 2 === 0 ? 150 : 255;
    const rightX = flip % 2 === 0 ? 635 : 550;

    // En el primer piso sobre el balcón (250m) ponemos 2 trampolines accesibles con salto normal
    const padY = fy === -2000 ? -2088 : fy - stepY;
    addPlat(leftX, padY, 134, 26, 'bounce');
    addPlat(rightX, padY + (flip % 2 === 0 ? -16 : 16), 134, 26, 'bounce');

    // Estrellas flotando en medio del rebote para recompensar el riesgo!
    if (flip % 2 === 0) {
      addCore((leftX + rightX + 134) / 2, padY - 95);
    } else {
      addCore(leftX + 67, padY - 90);
      addCore(rightX + 67, padY - 90);
    }

    fy = padY;
    flip += 1;
  }

  // Gran Balcón de 500m: Entrada a CAVERNAS DE CRISTAL!
  addPlat(285, -4000, 390, 32, 'armor', { milestoneM: 500, isWorldGate: true });
  addCore(480, -4048);
  addCore(360, -4040);
  addCore(600, -4040);
  milestones.push({ meters: 500, y: -4000, x: 285, w: 390, isWorldGate: true });

  const gen = {
    lastY: -4000,
    lastCenterX: 480,
    lastW: 390,
    altCenterX: 760,
    altW: 160,
    nextWorldM: 1000, // Próximo gran balcón: 1000m SUPERFICIE · PRADERA!
    stepsSinceCore: 0,
    stepsSinceHeal: 0,
    stepsSinceBounce: 0,
    stepsSinceWind: 0,
    stepsSinceSideWind: 0,
    stepsSinceTurret: 0,
    stepsSinceRock: 0,
    stepsSinceHazard: 2, // Control de ritmo: evita saturar de trampas seguidas!
    blinkFlip: 0
  };

  // Verifica que ninguna plataforma (incluyendo móviles) se superponga o encime con otra existente
  const hasOverlap = (x, y, w, padY = 68, padX = 40) => {
    for (let i = platforms.length - 1; i >= Math.max(0, platforms.length - 18); i--) {
      const p = platforms[i];
      const pLeft = p.type === 'moving' && p.moveAxis === 'x' ? p.baseX - p.moveRange : p.x;
      const pRight = p.type === 'moving' && p.moveAxis === 'x' ? p.baseX + p.w + p.moveRange : p.x + p.w;
      const pTop = p.type === 'moving' && p.moveAxis === 'y' ? p.baseY - p.moveRange : p.y;
      const pBot = p.type === 'moving' && p.moveAxis === 'y' ? p.baseY + p.moveRange : p.y;
      if (y + padY > pTop && y - padY < pBot && x < pRight + padX && x + w + padX > pLeft) {
        return true;
      }
    }
    return false;
  };

  /**
   * Generador procedural infinito de plataformas y trampas variadas.
   * Cada 500m (o 1500m en Espacio Profundo) crea un gran balcón de transición limpio sin encimarse!
   */
  const ensureGeneratedUpTo = (targetY) => {
    while (gen.lastY > targetY) {
      const curM = Math.round(-gen.lastY / WORLD.pixelsPerMeter);
      const difficulty = Math.min(1, curM / 4000);

      // ¿Próximo cambio de mundo? Aseguramos al menos 88px libres sobre TODAS las plataformas recientes
      const worldY = -gen.nextWorldM * WORLD.pixelsPerMeter;
      if (gen.lastY - 116 <= worldY) {
        let highestRecentY = gen.lastY;
        for (let i = platforms.length - 1; i >= Math.max(0, platforms.length - 10); i--) {
          if (platforms[i].y < highestRecentY) highestRecentY = platforms[i].y;
        }
        const y = Math.min(worldY, highestRecentY - 88);
        const w = 390;
        const x = Math.max(L + 35, Math.min(R - w - 35, gen.lastCenterX - w / 2));

        const isGate = gen.nextWorldM <= 16000;
        addPlat(x, y, w, 32, 'armor', {
          milestoneM: gen.nextWorldM,
          isWorldGate: isGate
        });
        addCore(x + w / 2, y - 48);
        addCore(x + 76, y - 40);
        addCore(x + w - 76, y - 40);
        milestones.push({ meters: gen.nextWorldM, y, x, w, isWorldGate: isGate });

        gen.lastY = y;
        gen.lastCenterX = x + w / 2;
        gen.lastW = w;
        gen.altCenterX = (x + w / 2) < (L + R) / 2 ? R - 150 : L + 150;
        gen.altW = 140;
        gen.nextWorldM += gen.nextWorldM >= 7000 ? 1500 : 500;
        gen.stepsSinceCore = 0;
        continue;
      }

      // 1. Géiser / Corriente Ascendente
      const wantWind = gen.stepsSinceWind >= 12 && rng() < 0.22 && (gen.lastY - 310 > worldY + 75);
      if (wantWind) {
        const baseY = gen.lastY - 88;
        const baseW = 135;
        const baseX = pickReachableX(gen.lastCenterX, gen.lastW, baseW, 130, L, R, rng);
        addPlat(baseX, baseY, baseW, 24, 'armor');

        const windW = 116;
        const windH = 235;
        const windX = Math.max(L + 20, Math.min(R - windW - 20, baseX + baseW / 2 - windW / 2));
        addWind(windX, baseY - windH + 10, windW, windH, 2380);
        addCore(windX + windW / 2, baseY - windH * 0.55);

        const landY = baseY - 196;
        const landW = Math.round(165 - difficulty * 28);
        const landX = pickReachableX(windX + windW / 2, windW, landW, 140, L, R, rng);
        addPlat(landX, landY, landW, 24, 'armor');

        gen.lastY = landY;
        gen.lastCenterX = landX + landW / 2;
        gen.lastW = landW;
        gen.stepsSinceWind = 0;
        gen.stepsSinceBounce += 1;
        gen.stepsSinceSideWind += 1;
        continue;
      }

      // 2. Trampolín de Resorte Mecánico ▲▲ (o combo con Bumper aéreo!)
      const wantBounce = gen.stepsSinceBounce >= 7 && rng() < 0.24 && (gen.lastY - 305 > worldY + 70);
      if (wantBounce) {
        const padY = gen.lastY - (86 + Math.round(rng() * 14));
        const padW = 114;
        const padX = pickReachableX(gen.lastCenterX, gen.lastW, padW, 130, L, R, rng);
        addPlat(padX, padY, padW, 26, 'bounce');

        const jumpGain = 198 + Math.round(rng() * 22);
        const landY = padY - jumpGain;
        const landW = Math.round(165 - difficulty * 30);
        const landX = pickReachableX(padX + padW / 2, padW, landW, 160, L, R, rng);
        addPlat(landX, landY, landW, 24, 'armor');

        if (rng() < 0.72) {
          addCore((padX + padW / 2 + landX + landW / 2) / 2, padY - jumpGain * 0.55);
        }

        gen.lastY = landY;
        gen.lastCenterX = landX + landW / 2;
        gen.lastW = landW;
        gen.stepsSinceBounce = 0;
        gen.stepsSinceWind += 1;
        gen.stepsSinceSideWind += 1;
        continue;
      }

      // 3. Plataforma estándar o mecánica especial
      const dy = 92 + Math.round(rng() * 14);
      const y = gen.lastY - dy;

      const roll = rng();
      let type = 'armor';
      const opts = {};
      let w = Math.round(162 - difficulty * 38 + (rng() * 26 - 13));
      w = Math.max(100, Math.min(188, w));

      if (roll < 0.12 + difficulty * 0.06) {
        type = 'crumble';
        w = Math.max(106, Math.min(144, w));
      } else if (roll < 0.22 + difficulty * 0.06) {
        type = 'blink';
        w = Math.max(115, Math.min(145, w));
        opts.blinkGroup = gen.blinkFlip % 2;
        gen.blinkFlip += 1;
      } else if (roll < 0.34 + difficulty * 0.06) {
        type = 'moving';
        w = Math.max(114, Math.min(152, w));
        opts.moveAxis = rng() < 0.8 ? 'x' : 'y';
        opts.moveRange = opts.moveAxis === 'x' ? Math.round(70 + rng() * 55) : Math.round(26 + rng() * 14);
        opts.moveSpeed = 1.35 + difficulty * 0.75 + rng() * 0.35;
        opts.movePhase = rng() * Math.PI * 2;
      } else if (roll < 0.44 + difficulty * 0.05) {
        type = 'conveyor';
        w = Math.max(128, Math.min(180, w));
        const spd = 110 + difficulty * 60;
        opts.beltSpeed = rng() < 0.5 ? spd : -spd;
      } else if (roll < 0.54) {
        type = 'ice';
        w = Math.max(126, Math.min(176, w));
      } else if (roll < 0.63) {
        type = 'seesaw';
        w = Math.max(145, Math.min(185, w));
      } else if (roll < 0.70) {
        type = 'crate';
        w = Math.max(104, Math.min(134, w));
      }

      if (type === 'armor' && w >= 135 && gen.stepsSinceHazard >= 2 && rng() < 0.11 + difficulty * 0.06) {
        opts.hasSpikes = true;
        opts.spikePeriod = Math.max(2.6, 3.8 - difficulty * 0.7);
        opts.spikePhase = rng() * 3.0;
        gen.stepsSinceHazard = 0;
      }

      let x;
      if (type === 'moving' && opts.moveAxis === 'x') {
        const margin = opts.moveRange + 16;
        const minX = L + margin;
        const maxX = R - w - margin;
        const targetCx = Math.max(minX + w / 2, Math.min(maxX + w / 2, gen.lastCenterX + (rng() < 0.5 ? -1 : 1) * (85 + rng() * 80)));
        x = Math.max(minX, Math.min(maxX, targetCx - w / 2));
      } else {
        x = pickReachableX(gen.lastCenterX, gen.lastW, w, 155, L, R, rng);
      }

      const created = addPlat(x, y, w, type === 'crate' ? 26 : 24, type, opts);

      // 3B. ¡CAMINO ALTERNATIVO PARALELO (MULTI-RUTA)!
      // En ~70% de los pisos creamos una segunda plataforma en el lado opuesto de la torre
      // para que el jugador siempre pueda elegir entre 2 rutas (ej. firme vs atajo/riesgo con estrellas)!
      const midX = (L + R) / 2;
      const primaryOnLeft = (x + w / 2) < midX;
      if (type !== 'moving' && (y - worldY > 92) && rng() < 0.72) {
        const altW = Math.max(96, Math.min(156, Math.round(138 - difficulty * 28 + (rng() * 24 - 12))));
        const altY = Math.max(worldY + 86, y + Math.round((rng() - 0.5) * 24)); // nunca invade el balcón superior!
        let altX;
        if (primaryOnLeft) {
          // Colocar ruta alternativa en la mitad derecha
          const minRight = Math.max(midX + 35, x + w + 55);
          const maxRight = R - altW - 20;
          if (maxRight > minRight) {
            altX = Math.round(minRight + rng() * (maxRight - minRight));
          }
        } else {
          // Colocar ruta alternativa en la mitad izquierda
          const minLeft = L + 20;
          const maxLeft = Math.min(midX - altW - 35, x - altW - 55);
          if (maxLeft > minLeft) {
            altX = Math.round(minLeft + rng() * (maxLeft - minLeft));
          }
        }

        if (altX !== undefined && !hasOverlap(altX, altY, altW)) {
          const altRoll = rng();
          let altType = 'armor';
          const altOpts = {};
          if (altRoll < 0.15) {
            altType = 'bounce'; // ¡Atajo con trampolín en el camino alternativo!
          } else if (altRoll < 0.29) {
            altType = 'crumble';
          } else if (altRoll < 0.42) {
            altType = 'ice';
          } else if (altRoll < 0.54) {
            altType = 'seesaw';
          } else if (altRoll < 0.65) {
            altType = 'crate';
          } else if (altRoll < 0.76) {
            altType = 'blink';
            altOpts.blinkGroup = (gen.blinkFlip + 1) % 2;
          } else if (altRoll < 0.86) {
            altType = 'conveyor';
            altOpts.beltSpeed = (rng() < 0.5 ? 1 : -1) * (105 + difficulty * 55);
          }

          addPlat(altX, altY, altW, altType === 'crate' || altType === 'bounce' ? 26 : 24, altType, altOpts);
          gen.altCenterX = altX + altW / 2;
          gen.altW = altW;

          // Premiar explorar el camino alternativo con estrellas extra
          if (rng() < 0.34) {
            addCore(altX + altW / 2, altY - 42);
          }
        }
      }

      // 4. Ráfaga de viento lateral bien espaciada (no se amontona con otras trampas)
      gen.stepsSinceSideWind += 1;
      gen.stepsSinceHazard += 1;
      let placedHazardHere = Boolean(opts.hasSpikes);

      if (!placedHazardHere && gen.stepsSinceSideWind >= 14 && gen.stepsSinceHazard >= 2 && rng() < 0.24) {
        const side = rng() < 0.5 ? -1 : 1;
        addSideWind(side, y - 95, 145, 550 + difficulty * 220);
        gen.stepsSinceSideWind = 0;
        gen.stepsSinceHazard = 0;
        placedHazardHere = true;
      }

      // 5. Enemigos y trampas súper variados y equilibrados (siempre dejando pisos de respiro!)
      const minGapBetweenTraps = difficulty > 0.55 ? 2 : 3;
      const curSector = getSectorForMeters(curM);
      if (!placedHazardHere && gen.stepsSinceHazard >= minGapBetweenTraps) {
        const hazardRoll = rng();
        const midAirX = Math.max(L + 135, Math.min(R - 135, (gen.lastCenterX + x + w / 2) / 2));

        if ((type === 'armor' || type === 'ice') && w >= 135 && hazardRoll < 0.08) {
          addHopper(created, rng() * 2);
          placedHazardHere = true;
        } else if ((type === 'armor' || type === 'ice') && w >= 138 && hazardRoll < 0.16) {
          addSpiky(created); // Erizo con púas (saltarlo limpio!)
          placedHazardHere = true;
        } else if (type === 'armor' && w >= 145 && hazardRoll < 0.24) {
          addBomber(created); // Bombita caminante explosiva!
          placedHazardHere = true;
        } else if (hazardRoll < 0.32) {
          const patrol = Math.min(90, Math.max(48, w * 0.48));
          addDrone(x + w / 2, y - 42, patrol, 100 + difficulty * 50, rng() * Math.PI * 2);
          placedHazardHere = true;
        } else if (hazardRoll < 0.40) {
          addBat(x + w / 2, y + 24); // Murciélago picador colgado debajo!
          placedHazardHere = true;
        } else if (hazardRoll < 0.48) {
          // Fantasma tímido (¡aún más temático en niveles de noche y espacio!)
          const gx = curSector.night > 0 ? midAirX : Math.max(L + 110, Math.min(R - 110, x + w / 2));
          addGhost(gx, y - 84);
          placedHazardHere = true;
        } else if (hazardRoll < 0.56) {
          addJelly(midAirX, y - 72, 42 + Math.round(rng() * 18), 1.5 + rng() * 0.5, rng() * Math.PI * 2);
          placedHazardHere = true;
        } else if (hazardRoll < 0.63) {
          addSaw(midAirX, y - 48, 70 + Math.round(rng() * 50), 1.55 + difficulty * 0.8, rng() * Math.PI * 2);
          placedHazardHere = true;
        } else if (hazardRoll < 0.70) {
          addPendulum(midAirX, y - 165, 98 + Math.round(rng() * 24), 1.85 + difficulty * 0.6, 0.78 + rng() * 0.16, rng() * Math.PI * 2);
          placedHazardHere = true;
        } else if (hazardRoll < 0.77) {
          addThwomp(Math.max(L + 80, Math.min(R - 136, x + w / 2 - 28)), y - 185, 148);
          placedHazardHere = true;
        } else if (hazardRoll < 0.83) {
          addVortex(midAirX, y - 78, 120, 620);
          placedHazardHere = true;
        } else if (hazardRoll < 0.89) {
          const orbCount = curM > 1800 && rng() < 0.4 ? 2 : 1;
          addOrbiter(midAirX, y - 55, 56 + Math.round(rng() * 18), (1.75 + difficulty * 0.95) * (rng() < 0.5 ? 1 : -1), orbCount, rng() * Math.PI * 2);
          placedHazardHere = true;
        } else if (hazardRoll < 0.94) {
          addLightning(x + w / 2, y - 190, 190, Math.max(2.9, 4.0 - difficulty * 0.8), rng() * 3.2);
          placedHazardHere = true;
        } else if ((type === 'armor' || type === 'conveyor') && hazardRoll < 0.97) {
          const lw = Math.min(w - 10, 145);
          addLaser(x + (w - lw) / 2, y - 74, lw, 12, Math.max(2.6, 3.5 - difficulty * 0.6), 0.95, rng() * 3.0);
          placedHazardHere = true;
        } else {
          const bumpX = Math.max(L + 90, Math.min(R - 90, x + (rng() < 0.5 ? -58 : w + 58)));
          addBumper(bumpX, y - 56, 22);
          placedHazardHere = true;
        }
        if (placedHazardHere) gen.stepsSinceHazard = 0;
      }

      // Cañones laterales ultra variados (12 tipos: recto, diagonal, curvo, congelador, pegajoso, burbuja, abanico, confusión, portal warp, lodo, eléctrico tesla y retropropulsor!)
      gen.stepsSinceTurret += 1;
      if (!placedHazardHere && gen.stepsSinceTurret >= 10 && gen.stepsSinceHazard >= 2 && rng() < 0.32 + difficulty * 0.12) {
        const side = rng() < 0.5 ? -1 : 1;
        const vRoll = rng();
        let variant = 'straight';
        let angle = 0;
        if (vRoll < 0.09) {
          variant = 'freeze';
        } else if (vRoll < 0.18) {
          variant = 'sticky';
        } else if (vRoll < 0.27) {
          variant = 'bubble';
        } else if (vRoll < 0.35) {
          variant = 'fan';
        } else if (vRoll < 0.43) {
          variant = 'confuse';
        } else if (vRoll < 0.52) {
          variant = 'warp';
        } else if (vRoll < 0.61) {
          variant = 'mud';
        } else if (vRoll < 0.70) {
          variant = 'tesla';
        } else if (vRoll < 0.79) {
          variant = 'windblast';
        } else if (vRoll < 0.87) {
          variant = 'diagonal';
          angle = rng() < 0.55 ? -(0.42 + rng() * 0.18) : (0.36 + rng() * 0.16);
        } else if (vRoll < 0.94) {
          variant = 'curve';
        }
        addTurret(side, y - 44, Math.max(3.0, 4.1 - difficulty * 0.75), rng() * 3.0, variant, angle);
        gen.stepsSinceTurret = 0;
        gen.stepsSinceHazard = 0;
        placedHazardHere = true;
      }

      // Rocas / estalactitas / meteoritos espaciados
      gen.stepsSinceRock += 1;
      if (!placedHazardHere && gen.stepsSinceRock >= 15 && gen.stepsSinceHazard >= 2 && rng() < 0.24) {
        addRockSpawner(x + w / 2, y - 280, Math.max(3.2, 4.4 - difficulty * 0.8), rng() * 3.0);
        gen.stepsSinceRock = 0;
        gen.stepsSinceHazard = 0;
      }

      // Estrellas coleccionables
      gen.stepsSinceCore += 1;
      if (gen.stepsSinceCore >= 4 && rng() < 0.62) {
        addCore(x + w / 2, y - 44);
        gen.stepsSinceCore = 0;
      }

      // Curaciones en el camino (para Modo Supervivencia: corazones +25 HP y elixires +50 HP)
      gen.stepsSinceHeal += 1;
      if (gen.stepsSinceHeal >= 7 && (type === 'armor' || type === 'crate' || type === 'ice') && rng() < 0.45) {
        const healX = gen.stepsSinceCore === 0 ? x + w * 0.78 : x + w / 2;
        addHeal(healX, y - 42, rng() < 0.28 ? 'elixir' : 'heart');
        gen.stepsSinceHeal = 0;
      }

      gen.lastY = y;
      gen.lastCenterX = x + w / 2;
      gen.lastW = w;
      gen.stepsSinceBounce += 1;
      gen.stepsSinceWind += 1;
    }
  };

  // Pre-generar los primeros 1100 metros (Núcleo + Lluvia de Fuego + Cavernas + inicio Pradera!)
  ensureGeneratedUpTo(-1100 * WORLD.pixelsPerMeter);

  return {
    platforms,
    drones,
    hoppers,
    turrets,
    saws,
    lasers,
    winds,
    sideWinds,
    bumpers,
    orbiters,
    rockSpawners,
    lightnings,
    thwomps,
    pendulums,
    vortexes,
    spikies,
    bats,
    ghosts,
    jellies,
    bombers,
    cores,
    heals,
    milestones,
    ensureGeneratedUpTo,
    spawn: { x: 255, y: -44 }
  };
}

function pickReachableX(prevCx, prevW, nextW, maxEdgeGap, L, R, rng) {
  const minX = L + 18;
  const maxX = R - nextW - 18;

  const goRight = prevCx < (L + R) / 2 ? rng() < 0.72 : rng() < 0.28;
  const dir = goRight ? 1 : -1;

  const minShift = prevW * 0.35 + nextW * 0.35 + 24;
  const maxShift = prevW * 0.5 + nextW * 0.5 + maxEdgeGap;
  const shift = minShift + rng() * Math.max(20, maxShift - minShift);

  let nextCx = prevCx + dir * shift;
  if (nextCx - nextW / 2 < minX || nextCx + nextW / 2 > maxX) {
    nextCx = prevCx - dir * shift;
  }

  return Math.round(Math.max(minX, Math.min(maxX, nextCx - nextW / 2)));
}
