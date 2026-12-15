import { PALETTE, WORLD, SECTORS, getSectorForMeters } from './palette.js';
import { getSkinById, getHatById, getBootsById, getTrailById, getVictoryById, getShirtById, getBackpackById } from './cosmetics.js';

export class NightHawkRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.viewW = WORLD.width;
    this.viewH = 680;
    this.camX = 0;
    this.isMobilePortrait = false;
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');
    this.patterns = this.createDioramaTextures();
    this.resize();
  }

  /**
   * Patrones de textura procedurales de alta definición (cacheados en offscreen canvas a 60fps)
   * para los 9 mundos: basalto volcánico, roca cristalina, tierra con raíces, ladrillo urbano,
   * madera con vetas/nudos, piedra cincelada, mármol veteado y paneles aeroespaciales.
   */
  createDioramaTextures() {
    const makePattern = (w, h, drawFn) => {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      drawFn(octx, w, h);
      return this.ctx.createPattern(off, 'repeat');
    };

    // 1. Basalto volcánico tallado con grietas de magma en 3 tonos (Núcleo / Lluvia de Fuego)
    const basalt = makePattern(96, 64, (c, w, h) => {
      c.fillStyle = '#4B363B';
      c.fillRect(0, 0, w, h);

      // Bloques volcánicos irregulares con bisel superior e inferior
      const blocks = [
        [2, 2, 44, 28, '#584046'], [48, 2, 46, 28, '#4E383D'],
        [2, 34, 28, 28, '#4A353A'], [32, 34, 42, 28, '#5A4248'], [76, 34, 18, 28, '#4D373C']
      ];
      for (const [bx, by, bw, bh, col] of blocks) {
        c.fillStyle = col;
        c.fillRect(bx, by, bw, bh);
        c.fillStyle = 'rgba(255, 198, 150, 0.14)';
        c.fillRect(bx + 1, by + 1, bw - 2, 4);
        c.fillStyle = 'rgba(26, 14, 18, 0.35)';
        c.fillRect(bx + 1, by + bh - 4, bw - 2, 3);
      }

      // Grietas incandescentes de magma (rojo -> naranja -> amarillo brillante)
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const drawCrack = (stroke, lw) => {
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(0, 31); c.lineTo(28, 30); c.lineTo(46, 32); c.lineTo(74, 31); c.lineTo(w, 31);
        c.moveTo(46, 0); c.lineTo(47, 32);
        c.moveTo(30, 31); c.lineTo(31, h);
        c.moveTo(74, 31); c.lineTo(75, h);
        c.stroke();
      };
      drawCrack('rgba(230, 62, 42, 0.72)', 3.6);
      drawCrack('rgba(255, 140, 56, 0.85)', 2.0);
      drawCrack('rgba(255, 232, 120, 0.75)', 0.9);

      // Poros volcánicos
      c.fillStyle = 'rgba(28, 16, 20, 0.42)';
      for (const [px, py, r] of [[14, 14, 2.2], [35, 19, 1.8], [62, 12, 2.5], [82, 21, 1.6], [16, 48, 2.1], [52, 45, 2.4]]) {
        c.beginPath();
        c.arc(px, py, r, 0, Math.PI * 2);
        c.fill();
      }
    });

    // 2. Roca de caverna con vetas minerales y gemas facetadas (Cavernas de Cristal)
    const crystalRock = makePattern(96, 64, (c, w, h) => {
      c.fillStyle = '#3E5782';
      c.fillRect(0, 0, w, h);

      // Lajas de roca azul-pizarra con biseles
      const slabs = [
        [2, 2, 54, 28, '#4A6899'], [58, 2, 36, 28, '#435F8F'],
        [2, 34, 34, 28, '#425D8C'], [38, 34, 56, 28, '#4E6CA0']
      ];
      for (const [sx, sy, sw, sh, col] of slabs) {
        c.fillStyle = col;
        c.fillRect(sx, sy, sw, sh);
        c.fillStyle = 'rgba(168, 249, 255, 0.16)';
        c.fillRect(sx + 1, sy + 1, sw - 2, 4);
        c.fillStyle = 'rgba(20, 32, 60, 0.32)';
        c.fillRect(sx + 1, sy + sh - 4, sw - 2, 3);
      }

      // Cristales facetados incrustados
      const gems = [
        [18, 14, 6, '#6EEBFF', '#D9FEFF'],
        [74, 16, 5.5, '#B89CFF', '#EFE5FF'],
        [20, 48, 5, '#59E8D5', '#D6FFF9'],
        [62, 46, 6.5, '#6EEBFF', '#FFFFFF'],
        [84, 50, 4.5, '#C7A6FF', '#F5ECFF']
      ];
      for (const [gx, gy, gr, col, hi] of gems) {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(gx, gy - gr); c.lineTo(gx + gr * 0.72, gy); c.lineTo(gx, gy + gr); c.lineTo(gx - gr * 0.72, gy);
        c.closePath();
        c.fill();
        c.fillStyle = hi;
        c.beginPath();
        c.moveTo(gx, gy - gr); c.lineTo(gx + gr * 0.25, gy); c.lineTo(gx, gy + gr * 0.65); c.lineTo(gx - gr * 0.32, gy);
        c.closePath();
        c.fill();
      }
    });

    // 3. Tierra rica en capas con guijarros, raíces y textura cálida (Pradera / Bosque Nocturno)
    const soil = makePattern(96, 64, (c, w, h) => {
      c.fillStyle = '#C4844F';
      c.fillRect(0, 0, w, h);

      // Estratos suaves ondulantes
      c.fillStyle = 'rgba(138, 82, 42, 0.25)';
      c.fillRect(0, 14, w, 9);
      c.fillRect(0, 38, w, 12);
      c.fillStyle = 'rgba(235, 178, 120, 0.22)';
      c.fillRect(0, 4, w, 6);
      c.fillRect(0, 26, w, 7);

      // Piedritas sombreadas con brillo
      const pebbles = [
        [14, 12, 6, 3.8, '#A16438', '#DDA06B'],
        [46, 10, 4.8, 3.2, '#8F562C', '#D1935E'],
        [78, 16, 6.2, 4.0, '#A8693B', '#E5AC77'],
        [26, 32, 5.5, 3.6, '#965B31', '#D89B66'],
        [62, 36, 6.5, 4.2, '#8C5229', '#CFA06E'],
        [12, 52, 5, 3.4, '#9E6135', '#DFA470'],
        [48, 54, 5.8, 3.5, '#8A5128', '#D19562'],
        [84, 48, 4.5, 3.0, '#A6673A', '#E3AA76']
      ];
      for (const [px, py, rx, ry, col, hi] of pebbles) {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(px, py, rx, ry, 0.18, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = hi;
        c.beginPath();
        c.ellipse(px - rx * 0.22, py - ry * 0.25, rx * 0.45, ry * 0.35, 0.18, 0, Math.PI * 2);
        c.fill();
      }

      // Raicitas sutiles en la parte superior
      c.strokeStyle = 'rgba(110, 62, 28, 0.35)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(22, 0); c.quadraticCurveTo(26, 10, 19, 18);
      c.moveTo(68, 0); c.quadraticCurveTo(64, 9, 71, 16);
      c.stroke();
    });

    // 4. Ladrillo urbano artesanal con variación tonal, mortero crema y sombras (Ciudad / Ciudad Nocturna)
    const brick = makePattern(64, 40, (c, w, h) => {
      c.fillStyle = '#E8D8BE'; // mortero crema
      c.fillRect(0, 0, w, h);

      const drawBrick = (x, y, bw, bh, col) => {
        c.fillStyle = col;
        c.fillRect(x, y, bw, bh);
        c.fillStyle = 'rgba(255, 232, 205, 0.28)';
        c.fillRect(x, y, bw, 3.5);
        c.fillStyle = 'rgba(92, 36, 22, 0.24)';
        c.fillRect(x, y + bh - 3, bw, 3);
      };

      drawBrick(2, 2, 28, 16, '#D16C4E');
      drawBrick(34, 2, 28, 16, '#C45E42');
      drawBrick(18, 22, 28, 16, '#DC795A');
      drawBrick(50, 22, 14, 16, '#C96347');
      drawBrick(0, 22, 14, 16, '#C96347');
    });

    // 5. Madera barnizada con vetas onduladas, nudos y juntas de tablón
    const wood = makePattern(96, 40, (c, w, h) => {
      c.fillStyle = '#C97F3B';
      c.fillRect(0, 0, w, h);
      // Variación entre dos tablones
      c.fillStyle = '#D48B44';
      c.fillRect(0, 0, w, 19);
      c.fillStyle = '#BD7432';
      c.fillRect(0, 21, w, 19);

      // Vetas fluidas
      c.strokeStyle = 'rgba(128, 66, 24, 0.42)';
      c.lineWidth = 1.4;
      for (let y = 4; y < h; y += 5) {
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(28, y + 2.5, 62, y - 2.5, w, y);
        c.stroke();
      }
      // Nudito de madera brillante
      c.strokeStyle = 'rgba(110, 56, 20, 0.5)';
      c.beginPath();
      c.ellipse(32, 11, 6, 2.5, 0, 0, Math.PI * 2);
      c.ellipse(72, 30, 5, 2.2, 0, 0, Math.PI * 2);
      c.stroke();

      // Junta entre tablones + brillo superior
      c.fillStyle = 'rgba(74, 42, 18, 0.45)';
      c.fillRect(0, 19, w, 2);
      c.fillStyle = 'rgba(255, 232, 188, 0.25)';
      c.fillRect(0, 1, w, 3);
      c.fillRect(0, 21, w, 2.5);
    });

    // 6. Piedra cincelada con biseles, moteado granítico y grietas suaves
    const stone = makePattern(80, 64, (c, w, h) => {
      c.fillStyle = '#B8AA8E';
      c.fillRect(0, 0, w, h);

      const blocks = [
        [2, 2, 36, 28, '#CFC2A6'], [42, 2, 36, 28, '#C4B699'],
        [2, 34, 22, 28, '#C2B497'], [28, 34, 50, 28, '#D2C5AA']
      ];
      for (const [bx, by, bw, bh, col] of blocks) {
        c.fillStyle = col;
        c.fillRect(bx, by, bw, bh);
        c.fillStyle = 'rgba(255, 253, 244, 0.34)';
        c.fillRect(bx, by, bw, 4);
        c.fillStyle = 'rgba(92, 76, 54, 0.24)';
        c.fillRect(bx, by + bh - 3.5, bw, 3.5);
      }

      // Granos minerales
      for (const [sx, sy, r, col] of [
        [12, 14, 2.2, 'rgba(255,253,244,0.45)'], [28, 20, 2, 'rgba(98,84,62,0.3)'],
        [54, 12, 2.5, 'rgba(255,253,244,0.4)'], [68, 22, 2, 'rgba(98,84,62,0.3)'],
        [14, 46, 2, 'rgba(255,253,244,0.4)'], [48, 48, 2.6, 'rgba(98,84,62,0.28)'],
        [66, 44, 2.2, 'rgba(255,253,244,0.42)']
      ]) {
        c.fillStyle = col;
        c.beginPath();
        c.arc(sx, sy, r, 0, Math.PI * 2);
        c.fill();
      }
    });

    // 7. Mármol nacarado esculpido con vetas doradas y brillo suave (Reino de las Nubes)
    const marble = makePattern(96, 64, (c, w, h) => {
      c.fillStyle = '#F2ECE0';
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255, 255, 255, 0.65)';
      c.fillRect(0, 0, w, 12);
      c.fillStyle = 'rgba(218, 204, 178, 0.28)';
      c.fillRect(0, 44, w, 20);

      // Vetas doradas elegantes
      c.strokeStyle = 'rgba(228, 176, 68, 0.34)';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(0, 14); c.bezierCurveTo(26, 26, 56, 6, w, 18);
      c.moveTo(0, 46); c.bezierCurveTo(32, 34, 68, 54, w, 42);
      c.stroke();
      c.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(0, 12); c.bezierCurveTo(26, 24, 56, 4, w, 16);
      c.stroke();
    });

    // 8. Panel aeroespacial remachado con conductos luminosos (Estación Orbital / Espacio)
    const spaceDeck = makePattern(80, 40, (c, w, h) => {
      c.fillStyle = '#C9DAEE';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#DDEAF9';
      c.fillRect(2, 2, 36, 16);
      c.fillRect(42, 2, 36, 16);
      c.fillStyle = '#B8CCE6';
      c.fillRect(2, 22, 76, 16);

      c.strokeStyle = 'rgba(62, 92, 158, 0.42)';
      c.lineWidth = 1.6;
      c.strokeRect(2, 2, 36, 16);
      c.strokeRect(42, 2, 36, 16);
      c.strokeRect(2, 22, 76, 16);

      // Conducto brillante turquesa + remaches
      c.fillStyle = '#6EEBFF';
      c.fillRect(10, 8, 20, 3.5);
      c.fillRect(50, 8, 20, 3.5);
      c.fillStyle = '#6E85B2';
      for (const [rx, ry] of [[6, 6], [34, 6], [46, 6], [74, 6], [8, 30], [72, 30]]) {
        c.beginPath();
        c.arc(rx, ry, 1.8, 0, Math.PI * 2);
        c.fill();
      }
    });

    return { basalt, crystalRock, soil, brick, wood, stone, marble, spaceDeck };
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const cw = Math.max(1, rect.width);
    const ch = Math.max(1, rect.height);
    const aspect = cw / ch;

    // En celular vertical (Portrait): zoom cómodo con proporción 1:1 real (CERO deformación horizontal!)
    // y seguimiento horizontal suave entre los muros; en PC / horizontal mantiene la torre completa de 960px!
    if (aspect < 0.88 && cw < 760) {
      this.isMobilePortrait = true;
      this.viewW = Math.round(Math.max(540, Math.min(720, 415 + aspect * 360)));
      this.viewH = Math.max(680, Math.min(1320, Math.round(this.viewW / Math.max(0.40, aspect))));
    } else {
      this.isMobilePortrait = false;
      this.viewW = WORLD.width;
      this.viewH = Math.max(540, Math.min(860, Math.round(WORLD.width / Math.max(0.88, Math.min(1.85, aspect)))));
      this.camX = 0;
    }

    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.lightCanvas.width = this.viewW;
    this.lightCanvas.height = this.viewH;
  }

  render(game) {
    const ctx = this.ctx;
    const W = this.viewW;
    const H = this.viewH;

    // En móvil vertical: centrar suavemente la cámara horizontal en el jugador (o amigo espectado) entre ambos muros!
    if (W < WORLD.width) {
      const focus = (game.eliminated && game.getSpectateTarget && game.getSpectateTarget()) || game.player;
      const focusX = (focus ? focus.x + (focus.w || 34) / 2 : WORLD.width / 2);
      const maxCamX = Math.max(0, WORLD.width - W);
      const targetCamX = Math.max(0, Math.min(maxCamX, focusX - W / 2));
      this.camX += (targetCamX - this.camX) * 0.16;
    } else {
      this.camX = 0;
    }

    // En móvil vertical dejamos un poco más de margen abajo para que los pulgares nunca tapen al héroe
    const vertAnchor = this.isMobilePortrait ? 0.50 : 0.56;
    const camTop = game.camera.y - H * vertAnchor + game.camera.shakeY;
    const camLeft = this.camX + game.camera.shakeX;

    // 1. Fondo temático según el mundo actual (Núcleo -> Cavernas -> Pradera -> Ciudad -> Nubes -> Espacio)
    this.drawWorldSky(ctx, game, W, H, camTop);

    ctx.save();
    ctx.translate(-camLeft, -camTop);

    // 2. Decoración de fondo en mundo (arcos, edificios, marcas de altitud cada 25m / 100m / 500m)
    this.drawBackdrop(ctx, game, camTop, H);

    // 3. Corrientes de aire (ascendentes y RÁFAGAS LATERALES que te empujan!)
    for (const wind of game.level.winds) {
      if (wind.y + wind.h < camTop - 40 || wind.y > camTop + H + 40) continue;
      this.drawWindColumn(ctx, wind, game.time);
    }
    for (const sw of game.level.sideWinds) {
      if (sw.y + sw.h < camTop - 40 || sw.y > camTop + H + 40) continue;
      this.drawSideWind(ctx, sw, game.time);
    }

    // 4. Banderines de amigos del Ranking
    this.drawFriendFlags(ctx, game, camTop, H);

    // 5. Base del Núcleo de la Tierra (0m): Taladro Subterráneo "TOPO-09"
    if (camTop + H > -240) {
      this.drawCoreDrillBase(ctx, 76, 0, game.time);
    }

    // 6. Plataformas detalladas (trampolines ▲▲, bloques rítmicos, púas, cintas, etc.)
    for (const plat of game.level.platforms) {
      if (plat.y + plat.h < camTop - 130 || plat.y > camTop + H + 80) continue;
      this.drawPlatform(ctx, plat, game.time);
    }

    // 7. Estrellas coleccionables, Curaciones (Modo Supervivencia) y Bumpers elásticos de pinball
    for (let i = 0; i < game.level.cores.length; i++) {
      const core = game.level.cores[i];
      if (core.collected) continue;
      if (core.y < camTop - 50 || core.y > camTop + H + 50) continue;
      this.drawStarCollectible(ctx, core, i);
    }
    if ((game.hasHealsActive ? game.hasHealsActive() : (game.gameMode === 'survival' || game.gameMode === 'lava')) && game.level.heals) {
      for (const heal of game.level.heals) {
        if (heal.collected) continue;
        if (heal.y < camTop - 55 || heal.y > camTop + H + 55) continue;
        this.drawHealPickup(ctx, heal, game.time);
      }
    }
    for (const bp of game.level.bumpers) {
      if (bp.y < camTop - 60 || bp.y > camTop + H + 60) continue;
      this.drawBumper(ctx, bp);
    }

    // 8. Trampas: Sierras, Orbes en cadena, Rayos Prisma, TRAMPAS DE RAYO, Pisones, Péndulos, Vórtices y Rocas
    for (const v of game.level.vortexes) {
      if (v.y < camTop - 150 || v.y > camTop + H + 150) continue;
      this.drawVortex(ctx, v, game.time);
    }
    for (const saw of game.level.saws) {
      if (saw.y < camTop - 60 || saw.y > camTop + H + 60) continue;
      this.drawSaw(ctx, saw);
    }
    for (const pn of game.level.pendulums) {
      if (pn.anchorY < camTop - 160 || pn.anchorY > camTop + H + 160) continue;
      this.drawPendulum(ctx, pn);
    }
    for (const th of game.level.thwomps) {
      if (th.y + th.h < camTop - 100 || th.y > camTop + H + 100) continue;
      this.drawThwomp(ctx, th, game.time);
    }
    for (const orb of game.level.orbiters) {
      if (orb.cy < camTop - 110 || orb.cy > camTop + H + 110) continue;
      this.drawOrbiter(ctx, orb, game.time);
    }
    for (const laser of game.level.lasers) {
      if (laser.y < camTop - 60 || laser.y > camTop + H + 60) continue;
      this.drawPrismLaser(ctx, laser, game.time);
    }
    for (const lt of game.level.lightnings) {
      if (lt.y + lt.h < camTop - 60 || lt.y > camTop + H + 60) continue;
      this.drawLightningTrap(ctx, lt, game.time);
    }
    for (const rs of game.level.rockSpawners) {
      if (rs.y < camTop - 80 || rs.y > camTop + H + 80) continue;
      this.drawRockWarning(ctx, rs, game.time);
    }
    for (const rk of game.fallingRocks) {
      if (rk.y < camTop - 50 || rk.y > camTop + H + 50) continue;
      this.drawFallingRock(ctx, rk);
    }
    for (const fb of game.fireballs) {
      if (fb.state === 'fall') {
        if (fb.y < camTop - 110 || fb.y > camTop + H + 110) continue;
        this.drawFireball(ctx, fb, game.time);
      }
    }

    // 9. Enemigos: Bichos, Slimes, Erizos, Murciélagos, Fantasmas, Medusas, Bombitas y Balas
    for (const drone of game.level.drones) {
      if (!drone.alive) continue;
      if (drone.y < camTop - 60 || drone.y > camTop + H + 60) continue;
      this.drawWingedBug(ctx, drone, game.time);
    }
    for (const hopper of game.level.hoppers) {
      if (!hopper.alive) continue;
      if (hopper.y < camTop - 60 || hopper.y > camTop + H + 60) continue;
      this.drawHopper(ctx, hopper, game.time);
    }
    for (const sp of game.level.spikies) {
      if (sp.y < camTop - 60 || sp.y > camTop + H + 60) continue;
      this.drawSpiky(ctx, sp, game.time);
    }
    for (const bat of game.level.bats) {
      if (!bat.alive) continue;
      if (bat.y < camTop - 80 || bat.y > camTop + H + 80) continue;
      this.drawBat(ctx, bat, game.time);
    }
    for (const gh of game.level.ghosts) {
      if (gh.y < camTop - 80 || gh.y > camTop + H + 80) continue;
      this.drawGhost(ctx, gh, game.time);
    }
    for (const j of game.level.jellies) {
      if (!j.alive) continue;
      if (j.y < camTop - 80 || j.y > camTop + H + 80) continue;
      this.drawJelly(ctx, j, game.time);
    }
    for (const bm of game.level.bombers) {
      if (bm.state === 'dead') continue;
      if (bm.y < camTop - 60 || bm.y > camTop + H + 60) continue;
      this.drawBomber(ctx, bm, game.time);
    }
    for (const proj of game.projectiles) {
      if (proj.y < camTop - 50 || proj.y > camTop + H + 50) continue;
      this.drawProjectile(ctx, proj);
    }

    // 10. Amigos en vivo del Multijugador Online + Explorador local (con Skin equipada y Emotes!)
    if (game.multiplayer && game.multiplayer.roomCode) {
      for (const rp of game.multiplayer.remotePlayers.values()) {
        if (rp.alive === false) continue;
        if (rp.y < camTop - 90 || rp.y > camTop + H + 90) continue;
        this.drawHero(ctx, {
          ...rp,
          scaleX: 1,
          scaleY: 1,
          antennaAngle: 0,
          stunTimer: 0,
          invulnTimer: 0,
          freezeTimer: rp.freeze ? 1 : 0,
          stickyTimer: rp.sticky ? 1 : 0,
          bubbleTimer: rp.bubble ? 1 : 0,
          confuseTimer: rp.confuse ? 1 : 0
        }, game.time, game.nightFactor || 0, rp.flyMode, rp.skin || 'classic', rp.name, rp.hat || 'none', rp.boots || 'classic', rp.shirt || 'none', rp.backpack || 'none');
      }
    }

    const localSkinId = game.cosmetics ? game.cosmetics.getEquippedSkin().id : 'classic';
    const localHatId = game.cosmetics ? game.cosmetics.getEquippedHat().id : 'none';
    const localBootsId = game.cosmetics ? game.cosmetics.getEquippedBoots().id : 'classic';
    const localShirtId = game.cosmetics ? game.cosmetics.getEquippedShirt().id : 'none';
    const localBackpackId = game.cosmetics ? game.cosmetics.getEquippedBackpack().id : 'none';
    if (!game.eliminated) {
      this.drawHero(ctx, game.player, game.time, game.nightFactor || 0, game.flyMode, localSkinId, null, localHatId, localBootsId, localShirtId, localBackpackId);
    }

    // Mini barra de vida flotante sobre el héroe al recibir daño o curarse
    if (!game.eliminated && (game.hasHealsActive ? game.hasHealsActive() : (game.gameMode === 'survival' || game.gameMode === 'lava')) && game.hpBarTimer > 0 && game.maxHp > 0) {
      this.drawHeroMiniHp(ctx, game.player, game.hp, game.maxHp, game.hpBarTimer);
    }

    // 10B. MODO EL SUELO ES LAVA: Mar de lava ardiente subiendo en tiempo real!
    if (game.lava && game.lava.active) {
      this.drawRisingLava(ctx, game.lava, camTop, H, game.time);
    }

    // 10B-2. MODO INUNDACIÓN / BUCEO: Agua cristalina subiendo + burbujas de oxígeno!
    if (game.water && game.water.active) {
      this.drawRisingWater(ctx, game.water, game, camTop, H, game.time);
    }

    // 10B-3. MODO PERSECUCIÓN DE JEFE: Leviatán del Abismo gigante + esferas de fuego!
    if (game.boss && game.boss.active) {
      this.drawAbyssBoss(ctx, game.boss, camTop, H, game.time);
    }

    // 10B-4. MODO TORMENTA TÓXICA: Manto de niebla ácida ascendente en la base!
    if (game.storm && game.storm.active) {
      this.drawStormToxicFloor(ctx, game.storm, camTop, H, game.time);
    }

    // 10C. MODO ELIMINACIÓN (solo): Línea brillante de ritmo ascendente!
    if (game.elim && game.elim.active && (!game.isInMultiplayerRoom() || game.getAliveRemotePlayers().length === 0) && game.elim.graceTimer <= 0) {
      this.drawEliminationPaceLine(ctx, game.elim, camTop, H, game.time);
    }

    // 11. Partículas en mundo
    this.drawParticles(ctx, game.particles);

    // 12. Muros laterales temáticos + Ventiladores laterales + Cañones de muro
    this.drawSideWalls(ctx, camTop, H, game.time);
    for (const sw of game.level.sideWinds) {
      if (sw.y + sw.h < camTop - 40 || sw.y > camTop + H + 40) continue;
      this.drawSideWindFan(ctx, sw, game.time);
    }
    for (const turret of game.level.turrets) {
      if (turret.y < camTop - 60 || turret.y > camTop + H + 60) continue;
      this.drawTurret(ctx, turret);
    }

    // 13. Textos flotantes cálidos
    this.drawPopups(ctx, game.popups);

    ctx.restore();

    // 13B. Capa de iluminación nocturna + cono de luz de la lámpara frontal del explorador (y Modo Apagón 🔦)!
    if (game.nightFactor > 0.02 || game.gameMode === 'darkness') {
      this.drawNightLighting(ctx, game, W, H, camLeft, camTop);
    }

    // 13B-2. Oleadas de visibilidad y arena/esporas en Modo Tormenta Tóxica 🌪️
    if (game.storm && game.storm.active) {
      this.drawStormScreenOverlay(ctx, game, W, H, camLeft, camTop);
    }

    // 13B-3. Manchas viscosas en pantalla del Cañón de Lodo 💩 (duran 3s y escurren!)
    if (game.mudTimer > 0 && game.mudSplats && game.mudSplats.length > 0) {
      this.drawMudSplats(ctx, game, W, H);
    }

    // 13C. Avisos en el borde superior para Bolas de Fuego + avisos laterales de proyectiles cuando hay zoom móvil!
    this.drawFireballWarnings(ctx, game, camLeft, game.time);
    if (W < WORLD.width) {
      this.drawOffscreenProjectileWarnings(ctx, game, W, H, camLeft, camTop);
    }

    // 14. Brillo diorama sutil + destello rojo al recibir daño en Supervivencia/Extremo
    this.drawDioramaVignette(ctx, W, H);
    if (game.damageFlash > 0.01) {
      this.drawDamageFlash(ctx, W, H, game.damageFlash);
    }

    // 15. HUD Multijugador en vivo + Banners de Lava / Cuenta Regresiva de Eliminación / Espectador
    if (game.multiplayer && game.multiplayer.roomCode) {
      this.drawMultiplayerHUD(ctx, game, W, H, camLeft, camTop);
    }
    this.drawSpecialModeAlerts(ctx, game, W, H);

    // 16. Animación de Victoria, Confeti y Anuncio Central cada 500m
    if (game.victoryFx) {
      this.drawVictoryFx(ctx, game.victoryFx, W, H, game.time);
    }
    this.drawConfetti(ctx, game.confetti);
    if (game.milestoneBanner) {
      this.drawMilestoneBanner(ctx, game.milestoneBanner, W, H, game.time);
    }
  }

  /**
   * Fondos multicapa con paralaje rico y detallado para los 9 mundos
   * (bóvedas volcánicas, grutas de cristal, colinas con molinos, bosque nocturno,
   * ciudad con grúas y edificios, arcoíris con globos, nebulosas y satélites!).
   */
  drawWorldSky(ctx, game, W, H, camTop) {
    const sector = getSectorForMeters(game.getViewMeters ? game.getViewMeters() : game.currentMeters);
    const biome = sector.biome;
    const t = game.time;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, sector.bgTop);
    grad.addColorStop(0.55, sector.bgMid);
    grad.addColorStop(1, sector.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    if (biome === 'core') {
      // === NÚCLEO DE LA TIERRA / LLUVIA DE FUEGO ===
      // Capa lejana: bóvedas volcánicas y estalactitas/estalagmitas
      const pFar = -(camTop * 0.12);
      const archSpacing = 320;
      const aStart = Math.floor(-pFar / archSpacing) - 1;
      for (let r = aStart; r <= aStart + 4; r++) {
        const ay = r * archSpacing + pFar;
        ctx.fillStyle = 'rgba(72, 22, 26, 0.34)';
        ctx.beginPath();
        ctx.moveTo(46, ay);
        ctx.quadraticCurveTo(W * 0.5, ay - 95, W - 46, ay);
        ctx.lineTo(W - 46, ay + 55);
        ctx.quadraticCurveTo(W * 0.5, ay - 25, 46, ay + 55);
        ctx.closePath();
        ctx.fill();

        // Estalactitas colgando de la bóveda
        for (const sx of [165, 315, 645, 795]) {
          ctx.beginPath();
          ctx.moveTo(sx - 16, ay + 12);
          ctx.lineTo(sx, ay + 64 + ((sx * 7) % 26));
          ctx.lineTo(sx + 16, ay + 12);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Capa media: grandes columnas de piedra volcánica + cascadas animadas de lava brillante!
      const pMid = -(camTop * 0.22);
      for (const lx of [158, 460, 762]) {
        // Pilar esculpido
        ctx.fillStyle = 'rgba(78, 28, 30, 0.44)';
        ctx.fillRect(lx - 26, 0, 52, H);
        ctx.fillStyle = 'rgba(130, 52, 42, 0.34)';
        ctx.fillRect(lx - 22, 0, 10, H);

        // Cascada de magma con ondas descendiendo
        const flow = (t * 85) % 48;
        ctx.fillStyle = 'rgba(255, 130, 48, 0.42)';
        ctx.fillRect(lx - 8, 0, 16, H);
        ctx.fillStyle = 'rgba(255, 228, 107, 0.52)';
        for (let wy = -48 + flow; wy < H + 48; wy += 48) {
          this.roundRect(ctx, lx - 4, wy, 8, 22, 4);
          ctx.fill();
        }
      }

      // Resplandor cálido desde abajo
      const glow = ctx.createLinearGradient(0, H * 0.55, 0, H);
      glow.addColorStop(0, 'rgba(255, 190, 92, 0)');
      glow.addColorStop(1, 'rgba(255, 224, 107, 0.38)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, H * 0.55, W, H * 0.45);

      // Capa cercana: chispas y brasas brillantes ascendiendo
      for (let i = 0; i < 30; i++) {
        const ex = ((i * 157 + Math.sin(t * 1.6 + i) * 28) % (W - 110)) + 55;
        const ey = (H - ((i * 89 + t * (32 + (i % 4) * 12) - pMid) % H) + H) % H;
        ctx.fillStyle = i % 3 === 0 ? '#FFF7C2' : (i % 2 === 0 ? PALETTE.lavaBright : PALETTE.lavaMain);
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(ex, ey, 1.8 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (biome === 'cavern') {
      // === CAVERNAS DE CRISTAL ===
      // Haces diagonales de luz turquesa filtrándose desde arriba
      ctx.save();
      for (const [rx, rw] of [[180, 95], [470, 120], [740, 85]]) {
        const shaft = ctx.createLinearGradient(rx, 0, rx - 80, H);
        shaft.addColorStop(0, 'rgba(168, 249, 255, 0.16)');
        shaft.addColorStop(1, 'rgba(168, 249, 255, 0)');
        ctx.fillStyle = shaft;
        ctx.beginPath();
        ctx.moveTo(rx, 0); ctx.lineTo(rx + rw, 0);
        ctx.lineTo(rx + rw - 110, H); ctx.lineTo(rx - 110, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Arcos de gruta y pilares de cristal en capas
      const pY = -(camTop * 0.22);
      const spacing = 220;
      const baseRow = Math.floor(-pY / spacing) - 1;
      for (let r = baseRow; r <= baseRow + 4; r++) {
        const cy = r * spacing + pY;
        // Arco subterráneo
        ctx.fillStyle = 'rgba(24, 42, 82, 0.34)';
        ctx.beginPath();
        ctx.moveTo(46, cy);
        ctx.quadraticCurveTo(W * 0.5, cy - 68, W - 46, cy);
        ctx.lineTo(W - 46, cy + 32);
        ctx.quadraticCurveTo(W * 0.5, cy - 22, 46, cy + 32);
        ctx.closePath();
        ctx.fill();

        const leftX = 115 + (Math.abs(r * 73) % 130);
        const midX = W * 0.5 + ((r % 2 === 0 ? 1 : -1) * 90);
        const rightX = W - 125 - (Math.abs(r * 97) % 130);
        this.drawBgCrystalCluster(ctx, leftX, cy, '#6EEBFF', 1.35);
        this.drawBgCrystalCluster(ctx, midX, cy + 52, '#C7A6FF', 1.0);
        this.drawBgCrystalCluster(ctx, rightX, cy + 95, '#59E8D5', 1.25);
      }

      // Chispas prismáticas flotantes
      for (let i = 0; i < 28; i++) {
        const cx = ((i * 163 + Math.sin(t * 1.4 + i) * 22) % (W - 110)) + 55;
        const cy = ((i * 107 - pY + t * 14) % H + H) % H;
        ctx.fillStyle = i % 2 === 0 ? '#A8F9FF' : '#E8D4FF';
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(cx, cy, 1.8 + (i % 2.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (biome === 'meadow') {
      // === SUPERFICIE · PRADERA VERDE ===
      // Rayos soleados + picos nevados lejanos + colinas con molino giratorio + nubes + pajaritos!
      const sunGrad = ctx.createRadialGradient(140, 82, 15, 140, 82, 430);
      sunGrad.addColorStop(0, 'rgba(255, 250, 210, 0.52)');
      sunGrad.addColorStop(0.45, 'rgba(255, 245, 195, 0.16)');
      sunGrad.addColorStop(1, 'rgba(255, 245, 195, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, W, H);

      // Picos montañosos pastel con nieve
      ctx.fillStyle = 'rgba(132, 196, 228, 0.55)';
      ctx.beginPath();
      ctx.moveTo(46, H);
      ctx.lineTo(220, H - 300); ctx.lineTo(390, H - 150);
      ctx.lineTo(590, H - 340); ctx.lineTo(790, H - 170);
      ctx.lineTo(W - 46, H - 250); ctx.lineTo(W - 46, H);
      ctx.closePath();
      ctx.fill();

      // Cumbres nevadas
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.moveTo(220, H - 300); ctx.lineTo(255, H - 245); ctx.lineTo(232, H - 255); ctx.lineTo(205, H - 240); ctx.lineTo(186, H - 248);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(590, H - 340); ctx.lineTo(632, H - 275); ctx.lineTo(604, H - 288); ctx.lineTo(576, H - 270); ctx.lineTo(552, H - 280);
      ctx.closePath();
      ctx.fill();

      // Colinas verdes en dos capas con arbolitos redondos y molino lejano!
      ctx.fillStyle = 'rgba(104, 204, 148, 0.72)';
      ctx.beginPath();
      ctx.moveTo(46, H);
      ctx.quadraticCurveTo(260, H - 235, 520, H - 125);
      ctx.quadraticCurveTo(750, H - 220, W - 46, H - 110);
      ctx.lineTo(W - 46, H);
      ctx.closePath();
      ctx.fill();

      // Molino de viento miniatura girando en la colina derecha
      ctx.save();
      ctx.translate(745, H - 178);
      ctx.fillStyle = 'rgba(255, 250, 236, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-11, 24); ctx.lineTo(-7, -14); ctx.lineTo(7, -14); ctx.lineTo(11, 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(234, 91, 80, 0.85)';
      ctx.beginPath();
      ctx.arc(0, -14, 9, Math.PI, 0);
      ctx.fill();
      ctx.translate(0, -8);
      ctx.rotate(t * 1.1);
      ctx.strokeStyle = 'rgba(142, 79, 32, 0.75)';
      ctx.lineWidth = 2.4;
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 246, 212, 0.85)';
        ctx.fillRect(1, -22, 6, 14);
      }
      ctx.restore();

      // Nubes esponjosas con paralaje + pajaritos volando
      const cloudParallax = -(camTop * 0.22);
      const cloudSpacing = 220;
      const baseRow = Math.floor(-cloudParallax / cloudSpacing) - 1;
      for (let r = baseRow; r <= baseRow + 5; r++) {
        const cy = r * cloudSpacing + cloudParallax;
        const seed = Math.abs(r * 137 + 29);
        const drift = (t * (10 + (seed % 9))) % (W + 220);
        const cx = ((seed * 91 + drift) % (W + 220)) - 110;
        this.drawToyCloud(ctx, cx, cy, 0.8 + (seed % 5) * 0.12);
      }
      // Pajaritos lejanos
      ctx.strokeStyle = 'rgba(74, 47, 29, 0.35)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const bx = ((t * 44 + i * 270) % (W + 80)) - 40;
        const by = 110 + i * 52 + Math.sin(t * 4 + i) * 8;
        const wing = Math.sin(t * 9 + i * 2) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 8, by + wing); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 4, by - 4, bx + 8, by + wing);
        ctx.stroke();
      }
    } else if (biome === 'nightForest') {
      // === BOSQUE DE NOCHE 🌙 ===
      this.drawNightMoonAndStars(ctx, W, H, t, true);

      // Dos capas de bosques de pinos nocturnos con profundidad y lucecitas de cabañas lejanas
      ctx.fillStyle = 'rgba(16, 36, 58, 0.65)';
      for (let tx = 40; tx < W - 20; tx += 74) {
        const th = 195 + ((tx * 41) % 95);
        ctx.beginPath();
        ctx.moveTo(tx, H); ctx.lineTo(tx + 38, H - th); ctx.lineTo(tx + 76, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(22, 54, 72, 0.78)';
      for (let tx = 70; tx < W - 40; tx += 92) {
        const th = 135 + ((tx * 29) % 70);
        ctx.beginPath();
        ctx.moveTo(tx, H); ctx.lineTo(tx + 46, H - th); ctx.lineTo(tx + 92, H);
        ctx.closePath();
        ctx.fill();
      }

      // Niebla lunar suave abajo
      const mist = ctx.createLinearGradient(0, H - 150, 0, H);
      mist.addColorStop(0, 'rgba(120, 210, 225, 0)');
      mist.addColorStop(1, 'rgba(120, 210, 225, 0.22)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, H - 150, W, 150);

      // Luciérnagas brillantes con halo suave
      for (let i = 0; i < 28; i++) {
        const fx = ((i * 173 + Math.sin(t * 1.1 + i * 2) * 38) % (W - 110)) + 55;
        const fy = ((i * 119 + Math.cos(t * 0.9 + i) * 32 - camTop * 0.2) % H + H) % H;
        const pulse = 0.4 + Math.abs(Math.sin(t * 3.2 + i)) * 0.6;
        ctx.fillStyle = `rgba(225, 255, 130, ${pulse * 0.35})`;
        ctx.beginPath(); ctx.arc(fx, fy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(240, 255, 165, ${pulse})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (biome === 'city' || biome === 'nightCity') {
      // === CIUDAD RASCACIELOS / CIUDAD NOCTURNA 🌙 ===
      const isNightCity = biome === 'nightCity';
      if (isNightCity) {
        this.drawNightMoonAndStars(ctx, W, H, t, false);
      } else {
        const cloudParallax = -(camTop * 0.14);
        this.drawToyCloud(ctx, ((t * 14 + 140) % (W + 180)) - 90, 95 + (cloudParallax % 120), 0.95);
        this.drawToyCloud(ctx, ((t * 10 + 580) % (W + 180)) - 90, 175 + (cloudParallax % 120), 0.8);
      }

      // Silueta lejana de rascacielos altos con antenas rojas parpadeantes
      const pFar = -(camTop * 0.08);
      const farTowers = [
        [95, 92, 520], [240, 110, 610], [430, 98, 560], [600, 116, 630], [770, 96, 540]
      ];
      for (const [fx, fw, fh] of farTowers) {
        const fy = H - fh + (pFar % 90) * 0.25;
        ctx.fillStyle = isNightCity ? 'rgba(18, 24, 54, 0.72)' : 'rgba(116, 166, 206, 0.36)';
        ctx.fillRect(fx, fy, fw, fh + 120);
        // Antena en la azotea + luz roja
        ctx.fillRect(fx + fw / 2 - 2, fy - 34, 4, 34);
        if (Math.sin(t * 4 + fx) > 0) {
          ctx.fillStyle = PALETTE.roofRed;
          ctx.beginPath(); ctx.arc(fx + fw / 2, fy - 36, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Grúa amarilla de construcción en el horizonte
      ctx.save();
      ctx.strokeStyle = isNightCity ? 'rgba(247, 201, 72, 0.45)' : 'rgba(218, 152, 30, 0.65)';
      ctx.lineWidth = 4;
      const craneX = 335;
      const craneY = H - 415;
      ctx.beginPath();
      ctx.moveTo(craneX, H); ctx.lineTo(craneX, craneY);
      ctx.moveTo(craneX - 45, craneY + 12); ctx.lineTo(craneX + 145, craneY + 12);
      ctx.stroke();
      ctx.lineWidth = 1.8;
      const hookSwing = Math.sin(t * 1.4) * 8;
      ctx.beginPath();
      ctx.moveTo(craneX + 115, craneY + 12); ctx.lineTo(craneX + 115 + hookSwing, craneY + 88);
      ctx.stroke();
      ctx.restore();

      // Edificios detallados de plano medio (azoteas con tanques de agua, ventanas con marco y luces)
      const pY = -(camTop * 0.18);
      const buildings = [
        { x: 64, w: 122, h: 460, col: isNightCity ? '#1E284F' : '#C98A74', hi: isNightCity ? '#2A3768' : '#DBA18C', win: '#FFE87A' },
        { x: 198, w: 138, h: 530, col: isNightCity ? '#263361' : '#89B6D6', hi: isNightCity ? '#33447D' : '#A4CBE6', win: '#8CEEFF' },
        { x: 356, w: 124, h: 410, col: isNightCity ? '#1B254A' : '#D9A77A', hi: isNightCity ? '#283463' : '#E8BD95', win: '#FFE87A' },
        { x: 504, w: 150, h: 555, col: isNightCity ? '#2A3666' : '#90B9CC', hi: isNightCity ? '#384882' : '#ACCEDD', win: '#FFF6C4' },
        { x: 676, w: 118, h: 450, col: isNightCity ? '#202B54' : '#CE8E7C', hi: isNightCity ? '#2D3C70' : '#E0A696', win: '#FFE87A' },
        { x: 806, w: 100, h: 500, col: isNightCity ? '#24305C' : '#85ADCC', hi: isNightCity ? '#32427A' : '#A0C4DF', win: '#8CEEFF' }
      ];
      const offsetY = (pY % 180);
      for (const b of buildings) {
        const topY = H - b.h + offsetY * 0.24;
        ctx.globalAlpha = isNightCity ? 0.9 : 0.62;
        ctx.fillStyle = b.col;
        this.roundRect(ctx, b.x, topY, b.w, b.h + 140, 6);
        ctx.fill();
        // Cornisa superior del edificio + tanque de agua en azoteas pares
        ctx.fillStyle = b.hi;
        ctx.fillRect(b.x - 3, topY, b.w + 6, 10);
        if (b.w > 125) {
          ctx.fillStyle = isNightCity ? '#3A4A7A' : '#A66A3C';
          ctx.fillRect(b.x + 18, topY - 18, 22, 18);
          ctx.beginPath(); ctx.moveTo(b.x + 15, topY - 18); ctx.lineTo(b.x + 29, topY - 28); ctx.lineTo(b.x + 43, topY - 18); ctx.fill();
        }
        // Ventanas con iluminación variada
        ctx.globalAlpha = isNightCity ? 0.9 : 0.72;
        for (let wy = topY + 22; wy < H; wy += 28) {
          for (let wx = b.x + 14; wx < b.x + b.w - 18; wx += 22) {
            const hash = (wx * 13 + wy * 7) % 7;
            if (isNightCity && hash < 2) {
              ctx.fillStyle = 'rgba(12, 16, 36, 0.75)';
            } else {
              ctx.fillStyle = hash === 5 ? '#FFFFFF' : b.win;
            }
            ctx.fillRect(wx, wy, 13, 17);
          }
        }
        ctx.globalAlpha = 1;
      }
    } else if (this.isSpaceBiome(biome)) {
      // === FASE ORBITAL (500M C/U: ISS, HUBBLE, WEBB, CHALLENGER) Y ESPACIO PROFUNDO (1500M C/U) ===
      this.drawDeepSpaceWorld(ctx, biome, W, H, t);
    } else {
      // === REINO DE LAS NUBES (Cielo soñado con arcoíris pastel y globos aerostáticos!) ===
      const sunGrad = ctx.createRadialGradient(140, 82, 15, 140, 82, 430);
      sunGrad.addColorStop(0, 'rgba(255, 250, 210, 0.52)');
      sunGrad.addColorStop(0.45, 'rgba(255, 245, 195, 0.16)');
      sunGrad.addColorStop(1, 'rgba(255, 245, 195, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, W, H);

      // Arcoíris pastel gigante en el fondo
      const rainbowColors = ['#FF7B7B', '#FFB86B', '#FFE97A', '#7CE88C', '#7AD8FF', '#B79BFF'];
      ctx.save();
      ctx.globalAlpha = 0.28;
      rainbowColors.forEach((col, idx) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.92, 390 - idx * 11, Math.PI, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();

      // Globos aerostáticos de juguete flotando en el cielo
      for (const [bx, by, col] of [[210, 220, '#FF6B7B'], [740, 165, '#FFB84D']]) {
        const fy = by + Math.sin(t * 1.1 + bx) * 14;
        ctx.save();
        ctx.translate(bx, fy);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.ellipse(-7, -7, 7, 13, 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.woodMain;
        ctx.fillRect(-6, 26, 12, 9);
        ctx.strokeStyle = 'rgba(110, 75, 50, 0.5)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(-4, 26); ctx.moveTo(6, 18); ctx.lineTo(4, 26); ctx.stroke();
        ctx.restore();
      }

      const cloudParallax = -(camTop * 0.22);
      const cloudSpacing = 220;
      const baseRow = Math.floor(-cloudParallax / cloudSpacing) - 1;
      for (let r = baseRow; r <= baseRow + 5; r++) {
        const cy = r * cloudSpacing + cloudParallax;
        const seed = Math.abs(r * 137 + 29);
        const drift = (t * (10 + (seed % 9))) % (W + 220);
        const cx = ((seed * 91 + drift) % (W + 220)) - 110;
        this.drawToyCloud(ctx, cx, cy, 0.8 + ((seed % 5) * 0.12));
      }
    }
  }

  isSpaceBiome(biome) {
    return (
      biome === 'shuttle' ||
      biome === 'iss' ||
      biome === 'moon' ||
      biome === 'hubble' ||
      biome === 'webb' ||
      biome === 'challenger' ||
      biome === 'constellations' ||
      biome === 'threeBody' ||
      biome === 'milkyway' ||
      biome === 'andromeda' ||
      biome === 'pillars' ||
      biome === 'superstar' ||
      biome === 'helix' ||
      biome === 'blackhole'
    );
  }

  /**
   * Dibuja cada sección orbital (500m c/u sin texto flotante) y maravilla del Espacio Profundo (1500m c/u):
   * - iss        (3500m): Horizonte de la Tierra + Luna + Estación Espacial Internacional gigante
   * - hubble     (4000m): Telescopio Espacial Hubble gigante sobre el arco terrestre
   * - webb       (4500m): Telescopio Espacial James Webb gigante en órbita profunda L2
   * - challenger (5000m): Sonda Espacial Challenger gigante explorando el sistema solar exterior
   * - milkyway   (5500m): Vía Láctea diagonal brillante + nubes nebulosas + Saturno
   * - andromeda  (7000m): Gigantesca Galaxia Andrómeda giratoria + galaxias satélite M32 y M110
   * - pillars    (8500m): Los icónicos Pilares de la Creación (Nebulosa del Águila)
   * - superstar (10000m): Estrella Supergigante con llamaradas solares en arco y exoplaneta
   * - helix     (11500m): Nebulosa Hélice ("Ojo Cósmico") de anillos turquesa, oro y rubí
   * - blackhole (13000m+): Agujero Negro con disco de acreción dorado curvado y chorros de plasma!
   */
  drawDeepSpaceWorld(ctx, biome, W, H, t) {
    // 1. Campo estelar denso multicolor compartido
    for (let i = 0; i < 86; i++) {
      const sx = ((i * 197 + 53) % (W - 110)) + 55;
      const sy = ((i * 131 + 37) % (H - 40)) + 20;
      const twinkle = 0.38 + Math.abs(Math.sin(t * 2.5 + i)) * 0.62;
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = i % 7 === 0 ? '#A8F9FF' : (i % 5 === 0 ? '#FFD0F0' : '#FFFCE0');
      if (i % 9 === 0) {
        ctx.fillRect(sx - 6, sy - 1, 12, 2);
        ctx.fillRect(sx - 1, sy - 6, 2, 12);
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 4 === 0 ? 2.5 : 1.3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    if (biome === 'shuttle') {
      // === 3500m: TRANSBORDADOR ESPACIAL 🚀 (500m dedicados despegando a órbita!) ===
      this.drawEarthHorizon(ctx, W, H);
      this.drawConstellation(ctx, 'ursaMajor', W * 0.08, H * 0.09, 210, 120, t, 0.42);

      // Transbordador Espacial GIGANTE ascendiendo en diagonal con estela de propulsores!
      const shX = W * 0.52 + Math.sin(t * 0.30) * 34;
      const shY = H * 0.39 + Math.cos(t * 0.55) * 14;
      this.drawSpaceShuttle(ctx, shX, shY, t, 1.85);
    } else if (biome === 'iss') {
      // === 4000m: ESTACIÓN ESPACIAL ISS 🛰️ (500m dedicados!) ===
      this.drawEarthHorizon(ctx, W, H);

      // Luna lejana en esquina superior izquierda
      ctx.save();
      ctx.translate(W * 0.16, H * 0.18);
      ctx.fillStyle = '#E8EDF5';
      ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C9D3E3';
      ctx.beginPath();
      ctx.arc(-8, -5, 5.5, 0, Math.PI * 2);
      ctx.arc(9, 6, 7, 0, Math.PI * 2);
      ctx.arc(3, -10, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Estación Espacial Internacional GIGANTE como protagonista del nivel!
      const issX = W * 0.50 + Math.sin(t * 0.22) * 38;
      const issY = H * 0.38 + Math.cos(t * 0.48) * 12;
      this.drawISS(ctx, issX, issY, t, 1.28);
    } else if (biome === 'moon') {
      // === 4500m: LA LUNA 🌕 (500m dedicados: Luna gigante con cráteres, mares, módulo lunar y Earthrise!) ===
      this.drawGiantMoon(ctx, W, H, t);
    } else if (biome === 'hubble') {
      // === 4000m: TELESCOPIO HUBBLE 🔭 (500m dedicados!) ===
      // Resplandor cósmico azul zafiro detrás del Hubble + arco sutil de la Tierra a lo lejos
      const hubBg = ctx.createRadialGradient(W * 0.5, H * 0.42, 30, W * 0.5, H * 0.42, 360);
      hubBg.addColorStop(0, 'rgba(84, 208, 255, 0.34)');
      hubBg.addColorStop(0.55, 'rgba(46, 108, 224, 0.18)');
      hubBg.addColorStop(1, 'rgba(12, 22, 60, 0)');
      ctx.fillStyle = hubBg;
      ctx.fillRect(0, 0, W, H);

      // Horizonte lejano azul muy sutil en el borde inferior
      const farAtmo = ctx.createLinearGradient(0, H - 75, 0, H);
      farAtmo.addColorStop(0, 'rgba(72, 186, 255, 0)');
      farAtmo.addColorStop(0.7, 'rgba(72, 186, 255, 0.24)');
      farAtmo.addColorStop(1, 'rgba(130, 232, 255, 0.48)');
      ctx.fillStyle = farAtmo;
      ctx.fillRect(0, H - 75, W, 75);

      // Telescopio Espacial Hubble GIGANTE protagonista en el centro!
      const hubbleX = W * 0.50 + Math.sin(t * 0.26) * 32;
      const hubbleY = H * 0.43 + Math.cos(t * 0.48) * 14;
      this.drawHubbleTelescope(ctx, hubbleX, hubbleY, t, 2.25);
    } else if (biome === 'webb') {
      // === 4500m: TELESCOPIO JAMES WEBB ✨ (500m dedicados en órbita profunda L2!) ===
      const webbBg = ctx.createRadialGradient(W * 0.5, H * 0.42, 25, W * 0.5, H * 0.42, 370);
      webbBg.addColorStop(0, 'rgba(255, 218, 102, 0.28)');
      webbBg.addColorStop(0.45, 'rgba(154, 110, 255, 0.24)');
      webbBg.addColorStop(1, 'rgba(18, 16, 52, 0)');
      ctx.fillStyle = webbBg;
      ctx.fillRect(0, 0, W, H);

      // Pequeña Tierra azul y Luna vistas desde el punto Lagrange L2 (arriba izquierda)
      ctx.fillStyle = '#52C4FF';
      ctx.beginPath(); ctx.arc(W * 0.17, H * 0.20, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.arc(W * 0.17 - 3, H * 0.20 - 3, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#DCE4F2';
      ctx.beginPath(); ctx.arc(W * 0.21, H * 0.17, 4, 0, Math.PI * 2); ctx.fill();

      // Telescopio Espacial James Webb GIGANTE protagonista en el centro!
      const webbX = W * 0.50 + Math.cos(t * 0.24) * 30;
      const webbY = H * 0.45 + Math.sin(t * 0.46) * 12;
      this.drawWebbTelescope(ctx, webbX, webbY, t, 2.25);
    } else if (biome === 'challenger') {
      // === 5000m: SONDA CHALLENGER 📡 (500m dedicados rumbo al espacio interestelar!) ===
      const probeBg = ctx.createRadialGradient(W * 0.48, H * 0.44, 24, W * 0.48, H * 0.44, 380);
      probeBg.addColorStop(0, 'rgba(92, 232, 255, 0.30)');
      probeBg.addColorStop(0.52, 'rgba(120, 96, 224, 0.20)');
      probeBg.addColorStop(1, 'rgba(12, 18, 48, 0)');
      ctx.fillStyle = probeBg;
      ctx.fillRect(0, 0, W, H);

      // Planeta gigante anillado a lo lejos en el sistema solar exterior
      this.drawRingedPlanet(ctx, W * 0.78, H * 0.23, 42, '#7AC8FF');

      // Sonda Challenger GIGANTE protagonista en el centro emitiendo ondas de radio!
      const probeX = W * 0.48 + Math.sin(t * 0.25) * 32;
      const probeY = H * 0.46 + Math.cos(t * 0.45) * 12;
      this.drawChallengerProbe(ctx, probeX, probeY, t, 2.05);
      this.drawConstellation(ctx, 'leo', W * 0.08, H * 0.10, 210, 130, t, 0.46);
    } else if (biome === 'constellations') {
      // === 5500m: MAR DE CONSTELACIONES ✨ (500m dedicados a las constelaciones del cielo!) ===
      // Halo índigo-dorado suave y arcos sutiles de carta celeste (astrolabio, sin texto)
      const celGlow = ctx.createRadialGradient(W * 0.5, H * 0.46, 30, W * 0.5, H * 0.46, 440);
      celGlow.addColorStop(0, 'rgba(120, 178, 255, 0.26)');
      celGlow.addColorStop(0.5, 'rgba(255, 214, 110, 0.14)');
      celGlow.addColorStop(1, 'rgba(10, 18, 52, 0)');
      ctx.fillStyle = celGlow;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 226, 138, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 8]);
      for (const rr of [135, 255, 380]) {
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.48, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(148, 216, 255, 0.10)';
      ctx.beginPath();
      ctx.moveTo(W * 0.5, 18); ctx.lineTo(W * 0.5, H - 18);
      ctx.moveTo(60, H * 0.48); ctx.lineTo(W - 60, H * 0.48);
      ctx.stroke();
      ctx.restore();

      // 6 Constelaciones reales brillando con intensidad dorada y celeste por todo el firmamento!
      this.drawConstellation(ctx, 'ursaMajor', W * 0.07, H * 0.08, 265, 155, t, 0.98, 'rgba(255, 232, 146, 0.72)');
      this.drawConstellation(ctx, 'cassiopeia', W * 0.40, H * 0.07, 195, 105, t, 0.96, 'rgba(156, 234, 255, 0.70)');
      this.drawConstellation(ctx, 'cygnus', W * 0.67, H * 0.09, 215, 185, t, 0.96, 'rgba(255, 232, 146, 0.70)');
      this.drawConstellation(ctx, 'orion', W * 0.18, H * 0.36, 235, 265, t, 1.0, 'rgba(148, 230, 255, 0.76)');
      this.drawConstellation(ctx, 'scorpius', W * 0.56, H * 0.44, 295, 240, t, 0.98, 'rgba(255, 206, 128, 0.72)');
      this.drawConstellation(ctx, 'crux', W * 0.08, H * 0.68, 105, 125, t, 0.92, 'rgba(168, 238, 255, 0.68)');
    } else if (biome === 'threeBody') {
      // === 7000m: SISTEMA DE 3 SOLES ☀️ (El Problema de los 3 Cuerpos — 1500m!) ===
      this.drawThreeBodySystem(ctx, W, H, t);
    } else if (biome === 'milkyway') {
      // === 5500m: VÍA LÁCTEA 🌌 ===
      const nebulaBlobs = [
        [W * 0.22, H * 0.26, 280, 'rgba(255, 76, 185, 0.55)'],
        [W * 0.48, H * 0.46, 320, 'rgba(148, 76, 255, 0.52)'],
        [W * 0.74, H * 0.62, 290, 'rgba(54, 224, 255, 0.48)']
      ];
      for (const [nx, ny, nr, col] of nebulaBlobs) {
        const ng = ctx.createRadialGradient(nx, ny, 16, nx, ny, nr);
        ng.addColorStop(0, col);
        ng.addColorStop(1, 'rgba(20, 12, 48, 0)');
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
      }

      // Banda diagonal principal de la Vía Láctea con polvo estelar dorado
      ctx.save();
      ctx.translate(W * 0.5, H * 0.48);
      ctx.rotate(-0.42);
      const milky = ctx.createLinearGradient(0, -130, 0, 130);
      milky.addColorStop(0, 'rgba(255, 160, 245, 0)');
      milky.addColorStop(0.3, 'rgba(186, 120, 255, 0.34)');
      milky.addColorStop(0.5, 'rgba(255, 246, 212, 0.42)');
      milky.addColorStop(0.7, 'rgba(92, 224, 255, 0.30)');
      milky.addColorStop(1, 'rgba(92, 224, 255, 0)');
      ctx.fillStyle = milky;
      ctx.fillRect(-640, -130, 1280, 260);
      ctx.restore();

      this.drawRingedPlanet(ctx, W * 0.76, H * 0.26, 48, '#FF9A76');
      this.drawConstellation(ctx, 'cygnus', W * 0.10, H * 0.14, 190, 165, t, 0.42);
      this.drawConstellation(ctx, 'scorpius', W * 0.58, H * 0.52, 230, 180, t, 0.42);
    } else if (biome === 'andromeda') {
      // === 5500m: GALAXIA ANDRÓMEDA 🌀 ===
      const bgGlow = ctx.createRadialGradient(W * 0.5, H * 0.36, 30, W * 0.5, H * 0.36, 360);
      bgGlow.addColorStop(0, 'rgba(130, 120, 255, 0.42)');
      bgGlow.addColorStop(0.6, 'rgba(72, 96, 220, 0.18)');
      bgGlow.addColorStop(1, 'rgba(15, 20, 60, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, W, H);

      // Galaxia Andrómeda GIGANTE girando en el centro-alto
      this.drawSpiralGalaxy(ctx, W * 0.48, H * 0.36, 1.85, t);

      // Galaxias enanas satélite M32 y M110 acompañando a Andrómeda!
      for (const [gx, gy, gr] of [[W * 0.24, H * 0.22, 42], [W * 0.74, H * 0.56, 52]]) {
        const dg = ctx.createRadialGradient(gx, gy, 3, gx, gy, gr);
        dg.addColorStop(0, 'rgba(255, 250, 220, 0.92)');
        dg.addColorStop(0.45, 'rgba(170, 190, 255, 0.45)');
        dg.addColorStop(1, 'rgba(100, 120, 255, 0)');
        ctx.fillStyle = dg;
        ctx.beginPath(); ctx.ellipse(gx, gy, gr, gr * 0.65, -0.3, 0, Math.PI * 2); ctx.fill();
      }
      this.drawConstellation(ctx, 'cassiopeia', W * 0.68, H * 0.10, 175, 95, t, 0.44);
      this.drawConstellation(ctx, 'ursaMajor', W * 0.08, H * 0.56, 215, 130, t, 0.40);
    } else if (biome === 'pillars') {
      // === 7000m: PILARES DE LA CREACIÓN (Nebulosa del Águila) ✨ ===
      // Halo turquesa-dorado detrás de las columnas cósmicas
      const eagleGlow = ctx.createRadialGradient(W * 0.5, H * 0.38, 30, W * 0.5, H * 0.38, 420);
      eagleGlow.addColorStop(0, 'rgba(96, 240, 224, 0.42)');
      eagleGlow.addColorStop(0.5, 'rgba(255, 198, 92, 0.26)');
      eagleGlow.addColorStop(1, 'rgba(14, 36, 56, 0)');
      ctx.fillStyle = eagleGlow;
      ctx.fillRect(0, 0, W, H);

      // 3 Pilares monumentales de gas y polvo cósmico subiendo desde abajo con bordes dorados iluminados!
      const pillars = [
        { x: W * 0.27, topY: H * 0.14, baseW: 155, topW: 54, lean: -18 },
        { x: W * 0.52, topY: H * 0.24, baseW: 130, topW: 46, lean: 10 },
        { x: W * 0.74, topY: H * 0.38, baseW: 115, topW: 42, lean: 24 }
      ];
      for (const pil of pillars) {
        ctx.save();
        // Resplandor ionizado celeste-oro alrededor de la silueta del pilar
        ctx.shadowColor = '#7CE8E0';
        ctx.shadowBlur = 24;

        const pGrad = ctx.createLinearGradient(pil.x, pil.topY, pil.x, H);
        pGrad.addColorStop(0, '#F5C469');
        pGrad.addColorStop(0.28, '#B86E3C');
        pGrad.addColorStop(0.68, '#6B3E2E');
        pGrad.addColorStop(1, '#3B2326');
        ctx.fillStyle = pGrad;

        ctx.beginPath();
        ctx.moveTo(pil.x - pil.baseW / 2, H + 10);
        ctx.bezierCurveTo(
          pil.x - pil.baseW * 0.42, H * 0.65,
          pil.x + pil.lean - pil.topW * 0.9, pil.topY + 95,
          pil.x + pil.lean - pil.topW * 0.45, pil.topY + 18
        );
        ctx.arc(pil.x + pil.lean, pil.topY + 18, pil.topW * 0.55, Math.PI, 0, false);
        ctx.bezierCurveTo(
          pil.x + pil.lean + pil.topW * 0.85, pil.topY + 105,
          pil.x + pil.baseW * 0.44, H * 0.68,
          pil.x + pil.baseW / 2, H + 10
        );
        ctx.closePath();
        ctx.fill();

        // Borde superior iluminado brillante
        ctx.strokeStyle = 'rgba(255, 246, 185, 0.75)';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Estrellitas bebé naciendo en la punta de cada pilar!
        const pulse = 0.7 + Math.abs(Math.sin(t * 3.5 + pil.x)) * 0.3;
        ctx.shadowColor = '#FFFCE0';
        ctx.shadowBlur = 14;
        ctx.fillStyle = `rgba(255, 252, 224, ${pulse})`;
        const tipX = pil.x + pil.lean;
        const tipY = pil.topY + 6;
        ctx.fillRect(tipX - 9, tipY - 1.5, 18, 3);
        ctx.fillRect(tipX - 1.5, tipY - 9, 3, 18);
        ctx.restore();
      }
    } else if (biome === 'superstar') {
      // === 8500m: ESTRELLA SUPERGIGANTE ☀️ ===
      const sx = W * 0.54;
      const sy = H * 0.36;
      const r = 115;

      // Corona solar expansiva
      const corona = ctx.createRadialGradient(sx, sy, r * 0.7, sx, sy, r * 3.1);
      corona.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
      corona.addColorStop(0.32, 'rgba(255, 152, 56, 0.58)');
      corona.addColorStop(0.65, 'rgba(235, 68, 72, 0.22)');
      corona.addColorStop(1, 'rgba(60, 15, 35, 0)');
      ctx.fillStyle = corona;
      ctx.beginPath(); ctx.arc(sx, sy, r * 3.1, 0, Math.PI * 2); ctx.fill();

      // Arcos de llamaradas solares (prominencias girando suavemente)
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(t * 0.14);
      for (let i = 0; i < 5; i++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.strokeStyle = 'rgba(255, 212, 92, 0.78)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(r * 0.94, 0, 32 + Math.sin(t * 3 + i) * 5, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.stroke();
      }

      // Disco incandescente de la Supergigante
      const starGrad = ctx.createRadialGradient(-20, -20, 10, 0, 0, r);
      starGrad.addColorStop(0, '#FFFFFF');
      starGrad.addColorStop(0.45, '#FFE87A');
      starGrad.addColorStop(0.85, '#FF8833');
      starGrad.addColorStop(1, '#E64235');
      ctx.fillStyle = starGrad;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

      // Destello óptico en cruz
      ctx.fillStyle = 'rgba(255, 250, 215, 0.55)';
      ctx.fillRect(-r * 2.1, -3, r * 4.2, 6);
      ctx.fillRect(-3, -r * 1.8, 6, r * 3.6);
      ctx.restore();

      // Exoplaneta pequeño orbitando frente a la estrella
      const exoX = sx + Math.cos(t * 0.55) * 210;
      const exoY = sy + Math.sin(t * 0.55) * 68;
      ctx.fillStyle = '#58C4F6';
      ctx.beginPath(); ctx.arc(exoX, exoY, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 245, 190, 0.65)';
      ctx.beginPath(); ctx.arc(exoX - 4, exoY - 4, 6, 0, Math.PI * 2); ctx.fill();
    } else if (biome === 'helix') {
      // === 10000m: NEBULOSA HÉLICE ("OJO CÓSMICO") 👁️ ===
      const hx = W * 0.5;
      const hy = H * 0.42;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(-0.18);
      ctx.scale(1.18, 0.88);

      // Anillo exterior rojo-coral ardiente
      const outerRing = ctx.createRadialGradient(0, 0, 110, 0, 0, 250);
      outerRing.addColorStop(0, 'rgba(255, 82, 110, 0)');
      outerRing.addColorStop(0.45, 'rgba(255, 92, 118, 0.65)');
      outerRing.addColorStop(0.75, 'rgba(255, 186, 76, 0.45)');
      outerRing.addColorStop(1, 'rgba(40, 16, 62, 0)');
      ctx.fillStyle = outerRing;
      ctx.beginPath(); ctx.arc(0, 0, 250, 0, Math.PI * 2); ctx.fill();

      // Anillo intermedio dorado-esmeralda + centro celeste brillante
      const innerRing = ctx.createRadialGradient(0, 0, 12, 0, 0, 145);
      innerRing.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      innerRing.addColorStop(0.22, 'rgba(96, 238, 255, 0.82)');
      innerRing.addColorStop(0.62, 'rgba(56, 168, 255, 0.48)');
      innerRing.addColorStop(0.88, 'rgba(255, 224, 110, 0.55)');
      innerRing.addColorStop(1, 'rgba(255, 120, 110, 0)');
      ctx.fillStyle = innerRing;
      ctx.beginPath(); ctx.arc(0, 0, 145, 0, Math.PI * 2); ctx.fill();

      // Filamentos radiales delicados girando lentamente
      ctx.rotate(t * 0.08);
      ctx.strokeStyle = 'rgba(255, 244, 195, 0.35)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 24; i++) {
        ctx.rotate((Math.PI * 2) / 24);
        ctx.beginPath(); ctx.moveTo(82, 0); ctx.lineTo(155 + (i % 3) * 14, 0); ctx.stroke();
      }
      ctx.restore();
    } else if (biome === 'blackhole') {
      // === 11500m+: AGUJERO NEGRO GARGANTÚA 🕳️ ===
      const bx = W * 0.5;
      const by = H * 0.38;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-0.16);

      // Chorros relativistas violeta-celeste desde los polos
      const jetGrad = ctx.createLinearGradient(0, -320, 0, 320);
      jetGrad.addColorStop(0, 'rgba(160, 120, 255, 0)');
      jetGrad.addColorStop(0.35, 'rgba(130, 195, 255, 0.42)');
      jetGrad.addColorStop(0.5, 'rgba(255, 240, 200, 0.65)');
      jetGrad.addColorStop(0.65, 'rgba(130, 195, 255, 0.42)');
      jetGrad.addColorStop(1, 'rgba(160, 120, 255, 0)');
      ctx.fillStyle = jetGrad;
      ctx.fillRect(-10, -320, 20, 640);

      // Halo de lente gravitacional (arcos dorados superior e inferior curvados sobre el horizonte)
      const lensHalo = ctx.createRadialGradient(0, 0, 62, 0, 0, 145);
      lensHalo.addColorStop(0, 'rgba(255, 248, 205, 0.95)');
      lensHalo.addColorStop(0.4, 'rgba(255, 168, 56, 0.68)');
      lensHalo.addColorStop(0.8, 'rgba(220, 72, 48, 0.25)');
      lensHalo.addColorStop(1, 'rgba(30, 10, 40, 0)');
      ctx.fillStyle = lensHalo;
      ctx.beginPath(); ctx.arc(0, 0, 145, 0, Math.PI * 2); ctx.fill();

      // Mitad trasera del disco de acreción dorado
      ctx.strokeStyle = '#FFAD42';
      ctx.lineWidth = 22;
      ctx.beginPath(); ctx.ellipse(0, 0, 215, 42, 0, Math.PI, Math.PI * 2); ctx.stroke();

      // Horizonte de sucesos (esfera negra pura con anillo de fotones blanco-dorado!)
      ctx.fillStyle = '#05050B';
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFF7C8';
      ctx.lineWidth = 4.5;
      ctx.stroke();

      // Mitad delantera del disco de acreción incandescente girando
      const diskGrad = ctx.createLinearGradient(-225, 0, 225, 0);
      diskGrad.addColorStop(0, '#FF683B');
      diskGrad.addColorStop(0.35, '#FFE87A');
      diskGrad.addColorStop(0.5, '#FFFFFF');
      diskGrad.addColorStop(0.65, '#FFE87A');
      diskGrad.addColorStop(1, '#FF683B');
      ctx.strokeStyle = diskGrad;
      ctx.lineWidth = 20;
      ctx.beginPath(); ctx.ellipse(0, 0, 215, 42, 0, 0, Math.PI); ctx.stroke();

      // Partículas orbitando el disco
      for (let i = 0; i < 14; i++) {
        const a = t * 1.4 + (i * Math.PI * 2) / 14;
        if (Math.sin(a) < 0) continue;
        const px = Math.cos(a) * (150 + (i % 3) * 28);
        const py = Math.sin(a) * (28 + (i % 3) * 6);
        ctx.fillStyle = '#FFFCE0';
        ctx.beginPath(); ctx.arc(px, py, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Estrella fugaz brillante periódica en todos los mundos espaciales
    const shootPhase = (t * 0.42) % 1;
    if (shootPhase < 0.22) {
      const sp = shootPhase / 0.22;
      const sx = 160 + sp * 520;
      const sy = 75 + sp * 190;
      const sGrad = ctx.createLinearGradient(sx, sy, sx - 88, sy - 32);
      sGrad.addColorStop(0, 'rgba(255, 252, 220, 1)');
      sGrad.addColorStop(0.4, 'rgba(110, 235, 255, 0.7)');
      sGrad.addColorStop(1, 'rgba(255, 252, 210, 0)');
      ctx.strokeStyle = sGrad;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 88, sy - 32); ctx.stroke();
    }
  }

  /**
   * Horizonte curvo luminoso de la Tierra visto desde órbita baja (Transbordador e ISS).
   */
  drawEarthHorizon(ctx, W, H) {
    const earthR = W * 1.15;
    const earthCX = W * 0.5;
    const earthCY = H + earthR - 92;

    const atmoGlow = ctx.createRadialGradient(earthCX, earthCY, earthR - 10, earthCX, earthCY, earthR + 68);
    atmoGlow.addColorStop(0, 'rgba(92, 224, 255, 0.72)');
    atmoGlow.addColorStop(0.38, 'rgba(62, 168, 255, 0.34)');
    atmoGlow.addColorStop(1, 'rgba(20, 60, 140, 0)');
    ctx.fillStyle = atmoGlow;
    ctx.beginPath();
    ctx.arc(earthCX, earthCY, earthR + 68, Math.PI * 1.12, Math.PI * 1.88);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(earthCX, earthCY, earthR, 0, Math.PI * 2);
    ctx.clip();
    const earthGrad = ctx.createLinearGradient(0, H - 100, 0, H + 20);
    earthGrad.addColorStop(0, '#38B6FF');
    earthGrad.addColorStop(0.45, '#1D6FD8');
    earthGrad.addColorStop(1, '#103B82');
    ctx.fillStyle = earthGrad;
    ctx.fillRect(0, H - 120, W, 140);
    ctx.fillStyle = 'rgba(104, 210, 128, 0.52)';
    ctx.beginPath();
    ctx.ellipse(W * 0.28, H - 24, 140, 34, -0.06, 0, Math.PI * 2);
    ctx.ellipse(W * 0.72, H - 18, 165, 38, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(W * 0.42, H - 48, 110, 14, -0.04, 0, Math.PI * 2);
    ctx.ellipse(W * 0.65, H - 54, 92, 12, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(168, 244, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(earthCX, earthCY, earthR, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  }

  /**
   * Transbordador Espacial (Space Shuttle) estilo diorama brillante:
   * fuselaje cerámico blanco, alas en doble delta con bordes negros térmicos,
   * cabina acristalada, aleta vertical y 3 propulsores principales con llamas azul-dorado!
   */
  drawSpaceShuttle(ctx, cx, cy, t, scale = 1.85) {
    ctx.save();
    ctx.translate(cx, cy);

    // Aura orbital luminosa detrás del transbordador
    const sGlow = ctx.createRadialGradient(0, 0, 18, 0, 0, 165);
    sGlow.addColorStop(0, 'rgba(118, 224, 255, 0.32)');
    sGlow.addColorStop(1, 'rgba(40, 100, 220, 0)');
    ctx.fillStyle = sGlow;
    ctx.beginPath(); ctx.arc(0, 0, 165, 0, Math.PI * 2); ctx.fill();

    ctx.scale(scale, scale);
    ctx.rotate(-0.46 + Math.sin(t * 0.45) * 0.03);

    // 1. Estela luminosa ionizada detrás de los 3 motores principales
    const flameFlicker = 0.88 + Math.sin(t * 28) * 0.14;
    const exhaust = ctx.createLinearGradient(-56, 0, -142 * flameFlicker, 0);
    exhaust.addColorStop(0, 'rgba(255, 252, 220, 0.95)');
    exhaust.addColorStop(0.25, 'rgba(110, 224, 255, 0.78)');
    exhaust.addColorStop(0.62, 'rgba(255, 178, 72, 0.42)');
    exhaust.addColorStop(1, 'rgba(255, 120, 50, 0)');
    ctx.fillStyle = exhaust;
    ctx.beginPath();
    ctx.moveTo(-54, -12);
    ctx.lineTo(-144 * flameFlicker, 0);
    ctx.lineTo(-54, 12);
    ctx.closePath();
    ctx.fill();

    // Llamas gemelas interiores brillantes
    for (const fy of [-6.5, 0, 6.5]) {
      const len = (fy === 0 ? 34 : 26) * flameFlicker;
      ctx.fillStyle = '#FFFCE8';
      ctx.beginPath();
      ctx.moveTo(-53, fy - 3.2);
      ctx.lineTo(-53 - len, fy);
      ctx.lineTo(-53, fy + 3.2);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Alas en doble delta (blancas con borde de ataque térmico negro!)
    ctx.fillStyle = '#E8F0FA';
    ctx.strokeStyle = '#1E2738';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, -10);
    ctx.lineTo(-14, -26);
    ctx.lineTo(-42, -52);
    ctx.lineTo(-54, -50);
    ctx.lineTo(-50, -14);
    ctx.lineTo(-50, 14);
    ctx.lineTo(-54, 50);
    ctx.lineTo(-42, 52);
    ctx.lineTo(-14, 26);
    ctx.lineTo(22, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bordes de ataque térmicos negros (carbono-carbono) y elevones traseros
    ctx.fillStyle = '#222836';
    ctx.beginPath();
    ctx.moveTo(20, -10); ctx.lineTo(-14, -26); ctx.lineTo(-42, -52); ctx.lineTo(-45, -47); ctx.lineTo(-16, -21); ctx.lineTo(14, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, 10); ctx.lineTo(-14, 26); ctx.lineTo(-42, 52); ctx.lineTo(-45, 47); ctx.lineTo(-16, 21); ctx.lineTo(14, 8);
    ctx.closePath();
    ctx.fill();
    // Elevones traseros oscuros
    ctx.fillRect(-53, -46, 5, 30);
    ctx.fillRect(-53, 16, 5, 30);

    // 3. Toberas de los 3 motores RS-25 y pods OMS traseros
    ctx.fillStyle = '#364259';
    ctx.strokeStyle = '#181E2B';
    ctx.lineWidth = 1.4;
    for (const ny of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(-48, ny - 3.5);
      ctx.lineTo(-56, ny - 4.8);
      ctx.lineTo(-56, ny + 4.8);
      ctx.lineTo(-48, ny + 3.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // 4. Fuselaje central aerodinámico blanco brillante
    const fuseGrad = ctx.createLinearGradient(0, -16, 0, 16);
    fuseGrad.addColorStop(0, '#FFFFFF');
    fuseGrad.addColorStop(0.55, '#E4EEF8');
    fuseGrad.addColorStop(1, '#A6B9D0');
    ctx.fillStyle = fuseGrad;
    ctx.strokeStyle = '#1E2738';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.quadraticCurveTo(54, -15, 22, -15);
    ctx.lineTo(-48, -14);
    ctx.lineTo(-48, 14);
    ctx.lineTo(22, 15);
    ctx.quadraticCurveTo(54, 15, 64, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cono de nariz térmico negro
    ctx.fillStyle = '#1E2533';
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.quadraticCurveTo(58, -9, 48, -11);
    ctx.lineTo(48, 11);
    ctx.quadraticCurveTo(58, 9, 64, 0);
    ctx.closePath();
    ctx.fill();

    // Ventanas oscuras de la cabina (cockpit)
    ctx.fillStyle = '#19243B';
    ctx.beginPath();
    ctx.moveTo(41, -7.5); ctx.lineTo(35, -10.5); ctx.lineTo(31, -8.5); ctx.lineTo(36, -5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(41, 7.5); ctx.lineTo(35, 10.5); ctx.lineTo(31, 8.5); ctx.lineTo(36, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6AE8FF';
    ctx.fillRect(36, -4.5, 4, 9);

    // Compuertas de la bahía de carga (líneas sutiles) y detalle de insignia
    ctx.strokeStyle = 'rgba(42, 58, 84, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-26, -10, 46, 20);
    ctx.beginPath();
    ctx.moveTo(-26, 0); ctx.lineTo(20, 0);
    ctx.stroke();

    // Estabilizador vertical (aleta de cola vista en perspectiva ligeramente inclinada)
    ctx.fillStyle = '#F7FAFF';
    ctx.strokeStyle = '#1E2738';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.lineTo(-50, -3);
    ctx.lineTo(-58, -16);
    ctx.lineTo(-42, -14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Franja coral-dorada decorativa en el fuselaje trasero
    ctx.fillStyle = '#FF5C5C';
    ctx.fillRect(-38, -2.5, 10, 5);

    ctx.restore();
  }

  /**
   * La Luna Gigante (4500m): enorme esfera lunar detallada con mares lunares,
   * cráteres con relieve, módulo lunar dorado en su borde y la Tierra azul saliendo ("Earthrise")!
   */
  drawGiantMoon(ctx, W, H, t) {
    // 1. "Earthrise": la Tierra azul brillante flotando arriba a la izquierda!
    ctx.save();
    const ex = W * 0.19;
    const ey = H * 0.21;
    const er = 40;
    const eHalo = ctx.createRadialGradient(ex, ey, er * 0.7, ex, ey, er * 2.1);
    eHalo.addColorStop(0, 'rgba(92, 214, 255, 0.55)');
    eHalo.addColorStop(1, 'rgba(40, 120, 240, 0)');
    ctx.fillStyle = eHalo;
    ctx.beginPath(); ctx.arc(ex, ey, er * 2.1, 0, Math.PI * 2); ctx.fill();

    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.clip();
    const eGrad = ctx.createRadialGradient(ex - 14, ey - 14, 6, ex, ey, er);
    eGrad.addColorStop(0, '#6AD4FF');
    eGrad.addColorStop(0.55, '#1D74DC');
    eGrad.addColorStop(1, '#0C2A63');
    ctx.fillStyle = eGrad;
    ctx.fillRect(ex - er, ey - er, er * 2, er * 2);
    // Continentes y nubes de la Tierra
    ctx.fillStyle = 'rgba(104, 214, 128, 0.65)';
    ctx.beginPath();
    ctx.ellipse(ex - 10, ey - 6, 15, 10, 0.4, 0, Math.PI * 2);
    ctx.ellipse(ex + 12, ey + 10, 14, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.ellipse(ex - 4, ey + 6, 18, 5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(ex + 8, ey - 12, 14, 4, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Constelación sutil arriba a la derecha
    this.drawConstellation(ctx, 'cassiopeia', W * 0.68, H * 0.08, 175, 90, t, 0.44);

    // 3. LA LUNA GIGANTE en el centro-bajo del cielo!
    const mx = W * 0.54;
    const my = H * 0.54 + Math.sin(t * 0.35) * 6;
    const mr = 175;

    // Halo lunar plateado
    const mHalo = ctx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 1.6);
    mHalo.addColorStop(0, 'rgba(232, 240, 255, 0.38)');
    mHalo.addColorStop(0.5, 'rgba(170, 194, 238, 0.14)');
    mHalo.addColorStop(1, 'rgba(30, 40, 80, 0)');
    ctx.fillStyle = mHalo;
    ctx.beginPath(); ctx.arc(mx, my, mr * 1.6, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.clip();

    // Esfera lunar perlada con iluminación 3D desde arriba-izquierda
    const moonGrad = ctx.createRadialGradient(mx - mr * 0.35, my - mr * 0.35, 18, mx, my, mr * 1.15);
    moonGrad.addColorStop(0, '#FFFDF7');
    moonGrad.addColorStop(0.42, '#E4EAF4');
    moonGrad.addColorStop(0.76, '#B8C4DA');
    moonGrad.addColorStop(1, '#717E9C');
    ctx.fillStyle = moonGrad;
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);

    // Mares lunares sombreados (Mare Tranquillitatis, Imbrium, Serenitatis)
    ctx.fillStyle = 'rgba(116, 130, 162, 0.36)';
    const maria = [
      [-48, -42, 58, 44, -0.3],
      [34, -26, 48, 36, 0.25],
      [62, 26, 42, 32, -0.2],
      [-28, 32, 40, 26, 0.4],
      [-86, 12, 36, 48, 0.1]
    ];
    for (const [ox, oy, rx, ry, rot] of maria) {
      ctx.beginPath();
      ctx.ellipse(mx + ox, my + oy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rayos claros irradiando desde el cráter Tycho (abajo-centro)
    const tx = mx - 18;
    const ty = my + 96;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 0.85 + i * 0.34;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + Math.cos(a) * 145, ty + Math.sin(a) * 145);
      ctx.stroke();
    }

    // Cráteres con borde iluminado y sombra interior
    const craters = [
      [-64, -56, 26], [42, -62, 22], [-18, 96, 24],
      [78, 12, 20], [-95, 28, 18], [16, 12, 16],
      [-42, 14, 12], [62, 74, 15], [-10, -96, 14],
      [108, -32, 13], [-118, -18, 12], [28, 62, 11]
    ];
    for (const [cx, cy, cr] of craters) {
      const px = mx + cx;
      const py = my + cy;
      // Sombra interior
      ctx.fillStyle = 'rgba(92, 104, 134, 0.45)';
      ctx.beginPath(); ctx.arc(px, py, cr, 0, Math.PI * 2); ctx.fill();
      // Fondo más claro desplazado
      ctx.fillStyle = 'rgba(222, 230, 244, 0.48)';
      ctx.beginPath(); ctx.arc(px + cr * 0.16, py + cr * 0.16, cr * 0.82, 0, Math.PI * 2); ctx.fill();
      // Borde iluminado
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(px, py, cr, Math.PI * 0.75, Math.PI * 1.65); ctx.stroke();
    }

    // Sombra suave del terminador lunar (lado inferior derecho)
    const shade = ctx.createRadialGradient(mx - mr * 0.42, my - mr * 0.42, mr * 0.65, mx, my, mr * 1.05);
    shade.addColorStop(0, 'rgba(18, 24, 48, 0)');
    shade.addColorStop(0.75, 'rgba(18, 24, 48, 0.10)');
    shade.addColorStop(1, 'rgba(12, 18, 42, 0.52)');
    ctx.fillStyle = shade;
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    ctx.restore();

    // Contorno brillante fino de la Luna
    ctx.strokeStyle = 'rgba(255, 253, 244, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.stroke();

    // 4. Pequeño Módulo Lunar dorado posado en la cresta superior de la Luna!
    ctx.save();
    const ang = -Math.PI * 0.36;
    const lx = mx + Math.cos(ang) * (mr + 4);
    const ly = my + Math.sin(ang) * (mr + 4);
    ctx.translate(lx, ly);
    ctx.rotate(ang + Math.PI / 2);
    // Patas de aterrizaje
    ctx.strokeStyle = '#DCE6F5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -6); ctx.lineTo(-14, 3);
    ctx.moveTo(8, -6); ctx.lineTo(14, 3);
    ctx.moveTo(0, -6); ctx.lineTo(0, 3);
    ctx.stroke();
    // Base dorada del módulo lunar
    ctx.fillStyle = '#F5BA42';
    ctx.strokeStyle = '#38240E';
    ctx.lineWidth = 1.4;
    this.roundRect(ctx, -10, -13, 20, 9, 2);
    ctx.fill(); ctx.stroke();
    // Cabina superior plateada con ventanita
    ctx.fillStyle = '#E8F0FA';
    this.roundRect(ctx, -7, -22, 14, 10, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#25354D';
    ctx.fillRect(-4, -19, 3, 3);
    ctx.fillRect(1, -19, 3, 3);
    ctx.restore();
  }

  /**
   * Sistema de 3 Soles (7000m — El Problema de los 3 Cuerpos!):
   * Tres soles de distintos tamaños y colores (Gigante Dorado, Supergigante Azul-Cian, Enano Rubí)
   * bailando en trayectorias gravitatorias entrelazadas con estelas orbitales brillantes
   * alrededor de un pequeño planeta rocoso (Trisolaris)!
   */
  drawThreeBodySystem(ctx, W, H, t) {
    const cx = W * 0.50;
    const cy = H * 0.44;

    // 1. Ondas sutiles del pozo gravitatorio en el centro del sistema
    ctx.save();
    for (let i = 1; i <= 4; i++) {
      const rr = i * 86 + ((t * 14) % 86);
      const a = Math.max(0, 0.14 - (rr / 440) * 0.14);
      ctx.strokeStyle = `rgba(255, 224, 150, ${a})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rr * 1.12, rr * 0.68, -0.14, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Ecuaciones paramétricas de baile de 3 cuerpos (órbitas caóticas en forma de ocho entrelazadas!)
    const posGold = (tt) => ({
      x: cx + Math.sin(tt * 0.62) * 235 + Math.cos(tt * 0.31) * 42,
      y: cy + Math.sin(tt * 1.24) * 125 - 12
    });
    const posBlue = (tt) => ({
      x: cx + Math.sin(tt * 0.62 + (Math.PI * 2) / 3) * 245 - Math.sin(tt * 0.41) * 36,
      y: cy + Math.cos(tt * 0.93 + 0.8) * 142 + 6
    });
    const posRuby = (tt) => ({
      x: cx + Math.cos(tt * 0.78 + 2.1) * 215 + Math.sin(tt * 0.35) * 48,
      y: cy + Math.sin(tt * 0.78 * 1.5 + 1.2) * 138 + 14
    });

    const suns = [
      {
        fn: posGold,
        r: 44,
        core: '#FFFDF0',
        mid: '#FFE066',
        edge: '#FF8A24',
        corona: ['rgba(255, 240, 145, 0.85)', 'rgba(255, 148, 42, 0.34)', 'rgba(180, 60, 20, 0)'],
        trailCol: '255, 212, 92'
      },
      {
        fn: posBlue,
        r: 36,
        core: '#FFFFFF',
        mid: '#A8F4FF',
        edge: '#2E9BFF',
        corona: ['rgba(165, 242, 255, 0.88)', 'rgba(64, 168, 255, 0.36)', 'rgba(30, 70, 190, 0)'],
        trailCol: '110, 224, 255'
      },
      {
        fn: posRuby,
        r: 28,
        core: '#FFF4E8',
        mid: '#FF857A',
        edge: '#E62E4D',
        corona: ['rgba(255, 138, 128, 0.85)', 'rgba(235, 58, 86, 0.36)', 'rgba(120, 16, 48, 0)'],
        trailCol: '255, 108, 118'
      }
    ];

    // 2. Dibujar las estelas orbitales luminosas de los 3 soles (trayectorias caóticas visibles!)
    for (const s of suns) {
      const steps = 32;
      for (let i = 0; i < steps; i++) {
        const t0 = t - (i / steps) * 2.8;
        const t1 = t - ((i + 1) / steps) * 2.8;
        const p0 = s.fn(t0);
        const p1 = s.fn(t1);
        const fade = 1 - i / steps;
        ctx.strokeStyle = `rgba(${s.trailCol}, ${fade * 0.52})`;
        ctx.lineWidth = Math.max(1.2, fade * 5.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    // 3. Planeta rocoso Trisolaris atrapado entre los 3 soles (con triple brillo en sus bordes!)
    const px = cx + Math.cos(t * 0.45) * 44;
    const py = cy + 88 + Math.sin(t * 0.65) * 18;
    const pr = 22;
    ctx.save();
    ctx.fillStyle = '#2B233E';
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    ctx.clip();
    // Reflejos de los 3 soles (oro, cian, rubí) sobre la superficie del planeta!
    const p1 = posGold(t);
    const p2 = posBlue(t);
    const p3 = posRuby(t);
    for (const [sp, col] of [
      [p1, 'rgba(255, 212, 92, 0.65)'],
      [p2, 'rgba(110, 224, 255, 0.58)'],
      [p3, 'rgba(255, 96, 108, 0.52)']
    ]) {
      const ang = Math.atan2(sp.y - py, sp.x - px);
      const gx = px + Math.cos(ang) * pr * 0.68;
      const gy = py + Math.sin(ang) * pr * 0.68;
      const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, pr * 1.1);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.stroke();

    // 4. Dibujar los 3 Soles radiantes con coronas, llamaradas y destellos en cruz!
    for (let idx = 0; idx < suns.length; idx++) {
      const s = suns[idx];
      const pos = s.fn(t);
      const pulse = 0.94 + Math.sin(t * 3.4 + idx * 2.1) * 0.06;

      // Corona luminosa expansiva
      const cg = ctx.createRadialGradient(pos.x, pos.y, s.r * 0.55, pos.x, pos.y, s.r * 2.8 * pulse);
      cg.addColorStop(0, s.corona[0]);
      cg.addColorStop(0.42, s.corona[1]);
      cg.addColorStop(1, s.corona[2]);
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, s.r * 2.8 * pulse, 0, Math.PI * 2); ctx.fill();

      // Llamaradas en arco rotando alrededor de cada sol
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(t * (0.28 + idx * 0.14) * (idx % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = s.mid;
      ctx.lineWidth = 2.6;
      for (let f = 0; f < 3; f++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.arc(s.r * 0.88, 0, s.r * 0.32, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.stroke();
      }
      ctx.restore();

      // Esfera solar incandescente
      const sg = ctx.createRadialGradient(
        pos.x - s.r * 0.25, pos.y - s.r * 0.25, s.r * 0.1,
        pos.x, pos.y, s.r
      );
      sg.addColorStop(0, s.core);
      sg.addColorStop(0.55, s.mid);
      sg.addColorStop(1, s.edge);
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, s.r, 0, Math.PI * 2); ctx.fill();

      // Destello óptico sutil en cruz
      const flare = s.r * 1.9 * pulse;
      ctx.fillStyle = 'rgba(255, 255, 245, 0.42)';
      ctx.fillRect(pos.x - flare, pos.y - 1.5, flare * 2, 3);
      ctx.fillRect(pos.x - 1.5, pos.y - flare * 0.65, 3, flare * 1.3);
    }
  }

  /**
   * Estación Espacial Internacional (ISS) estilo diorama brillante:
   * viga central larga, 8 alas de paneles solares dorados, módulos presurizados,
   * radiadores blancos, cúpula de observación y luces de acoplamiento!
   */
  drawISS(ctx, cx, cy, t, scale = 1.0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.rotate(-0.14 + Math.sin(t * 0.35) * 0.03);

    // Halo orbital suave detrás de la ISS
    const glow = ctx.createRadialGradient(0, 0, 15, 0, 0, 155);
    glow.addColorStop(0, 'rgba(130, 230, 255, 0.22)');
    glow.addColorStop(1, 'rgba(60, 140, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 155, 0, Math.PI * 2); ctx.fill();

    // 1. Radiadores térmicos traseros (blancos verticales cerca del centro)
    ctx.fillStyle = '#DCE8F5';
    ctx.strokeStyle = '#334866';
    ctx.lineWidth = 1.6;
    for (const rx of [-36, 26]) {
      ctx.fillRect(rx, -42, 10, 32);
      ctx.strokeRect(rx, -42, 10, 32);
      ctx.fillRect(rx, 10, 10, 28);
      ctx.strokeRect(rx, 10, 10, 28);
    }

    // 2. Viga estructural central (Integrated Truss)
    ctx.fillStyle = '#B8C7D9';
    ctx.strokeStyle = '#2B3B52';
    ctx.lineWidth = 2;
    ctx.fillRect(-138, -5, 276, 10);
    ctx.strokeRect(-138, -5, 276, 10);
    // Celosía metálica sobre la viga
    ctx.strokeStyle = 'rgba(43, 59, 82, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = -132; x < 132; x += 12) {
      ctx.moveTo(x, -5);
      ctx.lineTo(x + 6, 5);
      ctx.lineTo(x + 12, -5);
    }
    ctx.stroke();

    // 3. 8 Alas de paneles solares dorados-ámbar (4 pares: 2 izq, 2 der!)
    const wingXs = [-122, -88, 66, 100];
    for (const wx of wingXs) {
      for (const dir of [-1, 1]) {
        const wy = dir < 0 ? -74 : 10;
        const wh = 64;
        const ww = 22;

        // Mástil de soporte del panel
        ctx.fillStyle = '#92A5BC';
        ctx.fillRect(wx + ww / 2 - 2, dir < 0 ? -12 : 4, 4, 8);

        // Panel solar doble dorado cálido (característico de la ISS!)
        const pGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        pGrad.addColorStop(0, '#F5B841');
        pGrad.addColorStop(0.5, '#C97B2B');
        pGrad.addColorStop(1, '#8C4C1A');
        ctx.fillStyle = pGrad;
        ctx.strokeStyle = '#3B2514';
        ctx.lineWidth = 1.8;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeRect(wx, wy, ww, wh);

        // División central del par de paneles y celdas horizontales
        ctx.strokeStyle = 'rgba(255, 240, 190, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wx + ww / 2, wy);
        ctx.lineTo(wx + ww / 2, wy + wh);
        for (let gy = wy + 10; gy < wy + wh; gy += 10) {
          ctx.moveTo(wx, gy);
          ctx.lineTo(wx + ww, gy);
        }
        ctx.stroke();

        // Brillo solar oblicuo
        ctx.fillStyle = 'rgba(255, 250, 220, 0.25)';
        ctx.fillRect(wx + 2, wy + 2, 5, wh - 4);
      }
    }

    // 4. Módulos presurizados centrales (Harmony, Destiny, Zvezda, Columbus, Kibo)
    ctx.strokeStyle = '#2A394F';
    ctx.lineWidth = 2;

    // Eje vertical de módulos habitables (cilindros blancos brillantes)
    const modGrad = ctx.createLinearGradient(-16, 0, 16, 0);
    modGrad.addColorStop(0, '#F6FAFF');
    modGrad.addColorStop(0.55, '#DCE7F4');
    modGrad.addColorStop(1, '#A4B6CC');
    ctx.fillStyle = modGrad;

    // Módulo principal vertical (Destiny + Unity + Zvezda)
    this.roundRect(ctx, -11, -36, 22, 76, 8);
    ctx.fill(); ctx.stroke();

    // Laboratorios laterales (Columbus izq / Kibo der)
    this.roundRect(ctx, -46, -12, 92, 18, 7);
    ctx.fill(); ctx.stroke();

    // Nodo central con Cúpula de observación acristalada
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(0, -3, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#58D8FF';
    ctx.beginPath(); ctx.arc(0, -3, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(-2, -5, 2.2, 0, Math.PI * 2); ctx.fill();

    // Cápsula visitante acoplada en popa (con paneles celestes pequeños)
    ctx.fillStyle = '#53BFFF';
    ctx.fillRect(-25, 44, 15, 5);
    ctx.fillRect(10, 44, 15, 5);
    ctx.fillStyle = '#EEF5FC';
    this.roundRect(ctx, -7, 38, 14, 16, 5);
    ctx.fill(); ctx.stroke();

    // Luces de navegación parpadeantes en los extremos de la viga
    const blink = Math.sin(t * 5.2) > 0;
    ctx.fillStyle = blink ? '#4EFF8C' : '#1E6E3E';
    ctx.beginPath(); ctx.arc(-138, 0, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = !blink ? '#FF4F6D' : '#7A2033';
    ctx.beginPath(); ctx.arc(138, 0, 3.2, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  /**
   * Telescopio Espacial Hubble:
   * cilindro plateado brillante con halo celeste, anillo dorado, tapa de apertura abierta
   * y dos grandes paneles solares azul zafiro inclinados!
   */
  drawHubbleTelescope(ctx, cx, cy, t, scale = 2.0) {
    ctx.save();
    ctx.translate(cx, cy);

    // Aura celeste detrás del Hubble para que destaque siempre sobre el fondo espacial
    const hGlow = ctx.createRadialGradient(0, 0, 16, 0, 0, 155);
    hGlow.addColorStop(0, 'rgba(96, 212, 255, 0.36)');
    hGlow.addColorStop(1, 'rgba(40, 110, 220, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath(); ctx.arc(0, 0, 155, 0, Math.PI * 2); ctx.fill();

    ctx.scale(scale, scale);
    ctx.rotate(-0.42 + Math.sin(t * 0.45) * 0.05);

    // Paneles solares gemelos azul profundo (arriba y abajo del cuerpo)
    for (const dir of [-1, 1]) {
      const py = dir < 0 ? -56 : 16;
      const ph = 40;
      const pw = 18;
      // Soporte metálico
      ctx.fillStyle = '#B8C6D8';
      ctx.fillRect(-3, dir < 0 ? -20 : 12, 6, 10);

      const sGrad = ctx.createLinearGradient(-pw / 2, py, pw / 2, py + ph);
      sGrad.addColorStop(0, '#54C4FF');
      sGrad.addColorStop(0.5, '#2272DC');
      sGrad.addColorStop(1, '#123A7D');
      ctx.fillStyle = sGrad;
      ctx.strokeStyle = '#192944';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-pw / 2, py, pw, ph);
      ctx.strokeRect(-pw / 2, py, pw, ph);

      // Rejilla solar
      ctx.strokeStyle = 'rgba(200, 240, 255, 0.62)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, py); ctx.lineTo(0, py + ph);
      for (let gy = py + 8; gy < py + ph; gy += 8) {
        ctx.moveTo(-pw / 2, gy); ctx.lineTo(pw / 2, gy);
      }
      ctx.stroke();
    }

    // Antenas parabólicas traseras
    ctx.strokeStyle = '#E6F0FC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26, -10); ctx.lineTo(-34, -22);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-36, -24, 4.5, 0, Math.PI * 2); ctx.fill();

    // Cuerpo principal cilíndrico plateado (sección trasera ancha + tubo óptico delantero)
    const bodyGrad = ctx.createLinearGradient(0, -16, 0, 16);
    bodyGrad.addColorStop(0, '#FFFFFF');
    bodyGrad.addColorStop(0.45, '#DCE7F4');
    bodyGrad.addColorStop(1, '#849BB8');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#253348';
    ctx.lineWidth = 1.8;

    // Sección trasera de instrumentos
    this.roundRect(ctx, -36, -15, 28, 30, 5);
    ctx.fill(); ctx.stroke();

    // Banda térmica dorada en la unión
    ctx.fillStyle = '#FFCA4B';
    ctx.fillRect(-10, -14, 7, 28);
    ctx.strokeRect(-10, -14, 7, 28);

    // Tubo óptico principal
    this.roundRect(ctx, -4, -12, 42, 24, 3);
    ctx.fill(); ctx.stroke();

    // Boca óptica oscura + brillo cian del espejo interior
    ctx.fillStyle = '#12203A';
    ctx.beginPath(); ctx.ellipse(38, 0, 4.8, 11.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6AE8FF';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Tapa de apertura abierta en ángulo arriba de la boca
    ctx.fillStyle = '#E8F1FC';
    ctx.strokeStyle = '#253348';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(37, -11);
    ctx.lineTo(52, -23);
    ctx.lineTo(55, -19);
    ctx.lineTo(39, -8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  /**
   * Telescopio Espacial James Webb (JWST, escala heroica 1.5x):
   * escudo solar plateado/lila de 5 capas en forma de cometa,
   * panal exacto de 18 espejos hexagonales dorados sin solapamiento y trípode secundario!
   */
  drawWebbTelescope(ctx, cx, cy, t, scale = 2.0) {
    ctx.save();
    ctx.translate(cx, cy);

    // Resplandor dorado-violeta detrás del James Webb
    const wGlow = ctx.createRadialGradient(0, -10, 18, 0, -10, 165);
    wGlow.addColorStop(0, 'rgba(255, 224, 110, 0.36)');
    wGlow.addColorStop(0.55, 'rgba(176, 138, 255, 0.18)');
    wGlow.addColorStop(1, 'rgba(50, 30, 90, 0)');
    ctx.fillStyle = wGlow;
    ctx.beginPath(); ctx.arc(0, -10, 165, 0, Math.PI * 2); ctx.fill();

    ctx.scale(scale, scale);
    ctx.rotate(0.12 + Math.sin(t * 0.4 + 2) * 0.04);

    // 1. Escudo solar multicapa en forma de cometa/diamante (5 láminas apiladas!)
    const shieldColors = ['#8F7EB8', '#A99AD0', '#C4BADF', '#D9D6EB', '#F5F7FF'];
    for (let i = 0; i < 5; i++) {
      const dy = 28 - i * 3.8;
      const sx = 62 - i * 2.2;
      const sy = 16 - i * 0.8;
      ctx.fillStyle = shieldColors[i];
      ctx.strokeStyle = '#2E2A4A';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, dy - sy);
      ctx.lineTo(sx, dy + 2);
      ctx.lineTo(0, dy + sy);
      ctx.lineTo(-sx, dy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Mástil base negro que une el escudo con el espejo primario
    ctx.fillStyle = '#22283A';
    ctx.fillRect(-7, -2, 14, 16);

    // 2. Espejo primario dorado exacto de 18 hexágonos (coordenadas axiales q, r, radio 2 sin centro!)
    const drawHex = (hx, hy, hr) => {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 - Math.PI / 6;
        const px = hx + Math.cos(a) * hr;
        const py = hy + Math.sin(a) * hr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const hexR = 6.2;
    const hexCoords = [];
    for (let q = -2; q <= 2; q++) {
      for (let r = -2; r <= 2; r++) {
        if (Math.abs(q + r) > 2) continue;
        if (q === 0 && r === 0) continue; // Centro oscuro (baffle óptico)
        const ox = hexR * Math.sqrt(3) * (q + r / 2);
        const oy = hexR * 1.5 * r;
        hexCoords.push([ox, oy]);
      }
    }

    const mirrorCY = -22;
    for (let i = 0; i < hexCoords.length; i++) {
      const [ox, oy] = hexCoords[i];
      const shimmer = 0.85 + Math.sin(t * 2.8 + i * 0.65) * 0.15;
      const g = ctx.createLinearGradient(ox - hexR, mirrorCY + oy - hexR, ox + hexR, mirrorCY + oy + hexR);
      g.addColorStop(0, shimmer > 0.94 ? '#FFFAC8' : '#FFE770');
      g.addColorStop(0.55, '#F5B82E');
      g.addColorStop(1, '#BC7614');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#3E280B';
      ctx.lineWidth = 1.1;
      drawHex(ox, mirrorCY + oy, hexR - 0.35);
      ctx.fill();
      ctx.stroke();
    }

    // Centro oscuro del espejo (baffle óptico)
    ctx.fillStyle = '#181C2B';
    drawHex(0, mirrorCY, hexR * 0.82);
    ctx.fill();

    // 3. Trípode de soporte y espejo secundario flotando al frente
    ctx.strokeStyle = '#2B3246';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, mirrorCY - 22); ctx.lineTo(-10, mirrorCY - 2);
    ctx.moveTo(-18, mirrorCY + 14); ctx.lineTo(-10, mirrorCY - 2);
    ctx.moveTo(18, mirrorCY + 14); ctx.lineTo(-10, mirrorCY - 2);
    ctx.stroke();

    ctx.fillStyle = '#1F2538';
    ctx.strokeStyle = '#FFD75E';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-10, mirrorCY - 2, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  /**
   * Sonda Espacial Challenger (Espacio Profundo · 4000m Vía Láctea):
   * gran antena parabólica blanca emitiendo ondas de telemetría cian,
   * cuerpo octogonal dorado MLI, brazo magnetómetro largo, antenas látigo y generador RTG!
   */
  drawChallengerProbe(ctx, cx, cy, t, scale = 2.0) {
    ctx.save();
    ctx.translate(cx, cy);

    // Halo galáctico cian-dorado detrás de la sonda
    const pGlow = ctx.createRadialGradient(0, 0, 18, 0, 0, 165);
    pGlow.addColorStop(0, 'rgba(116, 238, 255, 0.34)');
    pGlow.addColorStop(0.6, 'rgba(255, 204, 102, 0.16)');
    pGlow.addColorStop(1, 'rgba(30, 18, 60, 0)');
    ctx.fillStyle = pGlow;
    ctx.beginPath(); ctx.arc(0, 0, 165, 0, Math.PI * 2); ctx.fill();

    ctx.scale(scale, scale);
    ctx.rotate(-0.24 + Math.sin(t * 0.38) * 0.04);

    // 1. Ondas de telemetría cian saliendo del plato parabólico hacia el cosmos!
    for (let i = 0; i < 3; i++) {
      const wave = ((t * 0.85 + i * 0.33) % 1);
      const r = 18 + wave * 42;
      ctx.strokeStyle = `rgba(110, 242, 255, ${(1 - wave) * 0.72})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -34, r, -Math.PI * 0.78, -Math.PI * 0.22);
      ctx.stroke();
    }

    // 2. Brazo magnetómetro de celosía largo (hacia la izquierda-abajo)
    ctx.strokeStyle = '#D2E0F2';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(-82, 34);
    ctx.stroke();
    // Celosía sutil y sensor dorado en la punta
    ctx.strokeStyle = 'rgba(210, 224, 242, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-22, 16); ctx.lineTo(-80, 38);
    ctx.stroke();
    ctx.fillStyle = '#FFD75E';
    ctx.beginPath(); ctx.arc(-84, 36, 4.2, 0, Math.PI * 2); ctx.fill();

    // 3. Antenas látigo gemelas (hacia arriba-derecha y abajo-izquierda)
    ctx.strokeStyle = '#B8D0EA';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(14, 14); ctx.lineTo(54, 48);
    ctx.moveTo(-10, 22); ctx.lineTo(-26, 58);
    ctx.stroke();

    // 4. Brazo generador RTG oscuro con aletas térmicas naranjas (derecha)
    ctx.save();
    ctx.translate(18, 12);
    ctx.rotate(0.24);
    ctx.fillStyle = '#2B3446';
    ctx.strokeStyle = '#141924';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, 0, -5, 44, 10, 3);
    ctx.fill(); ctx.stroke();
    // Aletas térmicas incandescentes tenues
    ctx.fillStyle = '#FF9C4A';
    for (let rx = 10; rx <= 36; rx += 8) {
      ctx.fillRect(rx, -7, 3, 14);
    }
    ctx.restore();

    // 5. Cuerpo octogonal principal cubierto de lámina térmica dorada (MLI Gold)
    const busGrad = ctx.createLinearGradient(-20, 0, 20, 28);
    busGrad.addColorStop(0, '#FFE878');
    busGrad.addColorStop(0.5, '#E8A528');
    busGrad.addColorStop(1, '#9E5E12');
    ctx.fillStyle = busGrad;
    ctx.strokeStyle = '#3A240B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(22, 10);
    ctx.lineTo(18, 24);
    ctx.lineTo(-18, 24);
    ctx.lineTo(-22, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Panel de cámaras ópticas y LED de estado
    ctx.fillStyle = '#1D273B';
    this.roundRect(ctx, -10, 6, 20, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#5EEBFF';
    ctx.beginPath(); ctx.arc(-4, 12, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = Math.sin(t * 6) > 0 ? '#52FF94' : '#1E6B3C';
    ctx.beginPath(); ctx.arc(6, 12, 2.4, 0, Math.PI * 2); ctx.fill();

    // 6. Gran Antena Parabólica Blanca de Alta Ganancia arriba del cuerpo!
    const dishGrad = ctx.createLinearGradient(-44, -22, 44, 4);
    dishGrad.addColorStop(0, '#FFFFFF');
    dishGrad.addColorStop(0.6, '#DCE8F5');
    dishGrad.addColorStop(1, '#98B0CC');
    ctx.fillStyle = dishGrad;
    ctx.strokeStyle = '#25354D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 44, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Borde interior del plato parabólico
    ctx.strokeStyle = 'rgba(84, 118, 158, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -7, 32, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Trípode del receptor central arriba del plato
    ctx.strokeStyle = '#334663';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-22, -6); ctx.lineTo(0, -32);
    ctx.moveTo(22, -6); ctx.lineTo(0, -32);
    ctx.moveTo(0, -16); ctx.lineTo(0, -32);
    ctx.stroke();

    ctx.fillStyle = '#FFD75E';
    ctx.strokeStyle = '#25354D';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, -33, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  drawRingedPlanet(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(0, 4, r * 1.7, r * 0.44, -0.25, Math.PI, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 236, 158, 0.36)';
    ctx.fillRect(-r - 6, -r * 0.45, r * 2 + 12, r * 0.24);
    ctx.fillRect(-r - 6, r * 0.14, r * 2 + 12, r * 0.26);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.32, r * 0.16, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(0, 4, r * 1.7, r * 0.44, -0.25, 0, Math.PI); ctx.stroke();
    ctx.restore();
  }

  drawToySatellite(ctx, W, H, t) {
    const satX = ((t * 24 + 220) % (W - 140)) + 70;
    const satY = H * 0.56 + Math.sin(t * 1.4) * 14;
    ctx.save();
    ctx.translate(satX, satY);
    ctx.rotate(Math.sin(t * 0.8) * 0.12);
    ctx.fillStyle = '#38B6FF';
    ctx.fillRect(-34, -7, 22, 14);
    ctx.fillRect(12, -7, 22, 14);
    ctx.fillStyle = '#E8F2FF';
    this.roundRect(ctx, -10, -10, 20, 20, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /**
   * Galaxia Espiral luminosa girando lentamente en el espacio profundo!
   */
  drawSpiralGalaxy(ctx, cx, cy, scale, time) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);
    ctx.scale(scale, scale * 0.54);

    // Halo exterior violeta-magenta de la galaxia
    const outer = ctx.createRadialGradient(0, 0, 10, 0, 0, 175);
    outer.addColorStop(0, 'rgba(255, 250, 215, 0.92)');
    outer.addColorStop(0.25, 'rgba(255, 150, 230, 0.58)');
    outer.addColorStop(0.55, 'rgba(130, 105, 255, 0.34)');
    outer.addColorStop(1, 'rgba(60, 30, 130, 0)');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(0, 0, 175, 0, Math.PI * 2);
    ctx.fill();

    // 3 Brazos espirales girando con polvo estelar multicolor!
    const spin = time * 0.16;
    const armColors = ['#FF8CE0', '#7CE8FF', '#FFE694'];
    for (let arm = 0; arm < 3; arm++) {
      const baseA = spin + (arm * Math.PI * 2) / 3;
      ctx.strokeStyle = armColors[arm];
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let step = 0; step <= 26; step++) {
        const frac = step / 26;
        const r = 12 + frac * 145;
        const a = baseA + frac * 2.9;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Estrellitas chispeantes incrustadas a lo largo del brazo espiral
      ctx.globalAlpha = 0.92;
      for (let s = 2; s <= 24; s += 2) {
        const frac = s / 26;
        const r = 14 + frac * 142;
        const a = baseA + frac * 2.9 + Math.sin(s * 3.1) * 0.12;
        ctx.fillStyle = s % 4 === 0 ? '#FFFFFF' : armColors[arm];
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 3.2 - frac * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Núcleo galáctico blanco-dorado brillante
    ctx.globalAlpha = 1;
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 38);
    core.addColorStop(0, '#FFFFFF');
    core.addColorStop(0.5, '#FFF2B2');
    core.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawNightMoonAndStars(ctx, W, H, time, crescent = true) {
    ctx.save();
    // Estrellas nocturnas
    ctx.fillStyle = '#FFFCE0';
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 191 + 61) % (W - 110)) + 55;
      const sy = ((i * 127 + 29) % (H * 0.7)) + 18;
      const tw = 0.35 + Math.abs(Math.sin(time * 2.2 + i)) * 0.65;
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Constelaciones sutiles en el cielo nocturno (Osa Mayor y Casiopea)
    this.drawConstellation(ctx, 'ursaMajor', W * 0.09, H * 0.10, 210, 120, time, 0.58, 'rgba(182, 232, 255, 0.52)');
    this.drawConstellation(ctx, 'cassiopeia', W * 0.43, H * 0.09, 155, 82, time, 0.55, 'rgba(255, 234, 165, 0.48)');

    // Luna cálida brillante
    const mx = W * 0.78;
    const my = H * 0.18;
    const halo = ctx.createRadialGradient(mx, my, 12, mx, my, 110);
    halo.addColorStop(0, 'rgba(255, 248, 196, 0.45)');
    halo.addColorStop(1, 'rgba(255, 248, 196, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF7C2';
    ctx.beginPath();
    ctx.arc(mx, my, 30, 0, Math.PI * 2);
    ctx.fill();

    if (crescent) {
      ctx.fillStyle = '#192952';
      ctx.beginPath();
      ctx.arc(mx + 12, my - 6, 25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Dibuja una constelación real luminosa (líneas celestes suaves + estrellas de distintos colores
   * y magnitudes con destello de 4 puntas, sin texto flotante).
   * Constelaciones: 'ursaMajor', 'orion', 'cassiopeia', 'scorpius', 'cygnus', 'leo', 'crux'.
   */
  drawConstellation(ctx, name, x, y, w, h, t, alpha = 0.85, lineColor = 'rgba(155, 226, 255, 0.58)') {
    const CONSTELLATIONS = {
      ursaMajor: {
        stars: [
          [0.04, 0.34, 3.6, '#FFFCE8'],
          [0.22, 0.24, 3.5, '#E8F6FF'],
          [0.38, 0.30, 3.9, '#FFFCE8'],
          [0.54, 0.44, 3.2, '#E8F6FF'],
          [0.58, 0.72, 3.5, '#E8F6FF'],
          [0.86, 0.68, 3.7, '#A8E6FF'],
          [0.92, 0.34, 4.3, '#FFE8A0']
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]
      },
      orion: {
        stars: [
          [0.24, 0.14, 4.7, '#FF9E64'], // Betelgeuse
          [0.72, 0.18, 3.8, '#B8E8FF'], // Bellatrix
          [0.48, 0.04, 2.8, '#FFFCE8'], // Meissa
          [0.38, 0.50, 3.9, '#C8F0FF'], // Cinturón 1
          [0.49, 0.48, 4.1, '#E0F7FF'], // Cinturón 2
          [0.60, 0.46, 3.9, '#C8F0FF'], // Cinturón 3
          [0.26, 0.88, 3.6, '#C8F0FF'], // Saiph
          [0.76, 0.84, 4.9, '#8CE0FF'], // Rigel
          [0.06, 0.32, 2.6, '#E8F6FF'],
          [0.88, 0.36, 2.6, '#E8F6FF'],
          [0.92, 0.52, 2.6, '#E8F6FF']
        ],
        edges: [
          [2, 0], [2, 1], [0, 1], [0, 3], [1, 5],
          [3, 4], [4, 5], [3, 6], [5, 7], [6, 7],
          [0, 8], [1, 9], [9, 10]
        ]
      },
      cassiopeia: {
        stars: [
          [0.06, 0.28, 3.6, '#FFFCE8'],
          [0.28, 0.72, 4.1, '#FFE496'],
          [0.50, 0.42, 4.3, '#A8ECFF'],
          [0.72, 0.76, 3.6, '#E8F6FF'],
          [0.94, 0.24, 3.5, '#C8EEFF']
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4]]
      },
      scorpius: {
        stars: [
          [0.16, 0.14, 3.4, '#C8EEFF'],
          [0.10, 0.28, 3.6, '#E8F6FF'],
          [0.18, 0.42, 3.1, '#E8F6FF'],
          [0.34, 0.30, 3.5, '#FFFCE8'],
          [0.46, 0.38, 4.9, '#FF7B54'], // Antares
          [0.58, 0.52, 3.4, '#FFE4A8'],
          [0.64, 0.72, 3.5, '#E8F6FF'],
          [0.78, 0.84, 3.6, '#E8F6FF'],
          [0.92, 0.72, 3.9, '#B8EEFF'],
          [0.86, 0.62, 3.1, '#E8F6FF']
        ],
        edges: [[0, 3], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]]
      },
      cygnus: {
        stars: [
          [0.50, 0.08, 4.6, '#E8FAFF'], // Deneb
          [0.50, 0.42, 3.8, '#FFF4C8'], // Sadr
          [0.50, 0.90, 3.8, '#FFD27A'], // Albireo
          [0.14, 0.46, 3.6, '#C8F0FF'],
          [0.86, 0.38, 3.6, '#C8F0FF'],
          [0.04, 0.62, 2.8, '#E8F6FF'],
          [0.96, 0.52, 2.8, '#E8F6FF']
        ],
        edges: [[0, 1], [1, 2], [5, 3], [3, 1], [1, 4], [4, 6]]
      },
      leo: {
        stars: [
          [0.24, 0.14, 3.0, '#FFFCE8'],
          [0.14, 0.24, 3.4, '#FFE8A0'],
          [0.16, 0.40, 3.7, '#FFD27A'],
          [0.28, 0.48, 3.4, '#E8F6FF'],
          [0.22, 0.72, 4.6, '#9CE6FF'], // Regulus
          [0.62, 0.44, 3.6, '#FFFCE8'],
          [0.60, 0.70, 3.3, '#E8F6FF'],
          [0.90, 0.58, 4.1, '#C8F2FF']  // Denebola
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [5, 7], [6, 7]]
      },
      crux: {
        stars: [
          [0.50, 0.12, 4.2, '#FFB27A'],
          [0.50, 0.88, 4.6, '#9EE8FF'],
          [0.18, 0.48, 4.0, '#B8EEFF'],
          [0.82, 0.42, 3.4, '#E8F6FF']
        ],
        edges: [[0, 1], [2, 3]]
      }
    };

    const data = CONSTELLATIONS[name];
    if (!data) return;

    const pts = data.stars.map(([nx, ny, r, col]) => ({
      px: x + nx * w,
      py: y + ny * h,
      r,
      col
    }));

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Líneas celestes luminosas conectando las estrellas de la constelación
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [a, b] of data.edges) {
      ctx.moveTo(pts[a].px, pts[a].py);
      ctx.lineTo(pts[b].px, pts[b].py);
    }
    ctx.stroke();

    // 2. Estrellas brillantes con halo suave y destello en cruz en las más luminosas
    for (let i = 0; i < pts.length; i++) {
      const st = pts[i];
      const pulse = 0.78 + Math.sin(t * 2.6 + i * 1.3 + x * 0.02) * 0.22;

      const halo = ctx.createRadialGradient(st.px, st.py, 0.5, st.px, st.py, st.r * 3.8);
      halo.addColorStop(0, st.col);
      halo.addColorStop(0.38, 'rgba(180, 232, 255, 0.32)');
      halo.addColorStop(1, 'rgba(180, 232, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(st.px, st.py, st.r * 3.8 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Destello de 4 puntas en las estrellas principales
      if (st.r >= 3.8) {
        const sp = st.r * 2.9 * pulse;
        ctx.strokeStyle = st.col;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(st.px - sp, st.py); ctx.lineTo(st.px + sp, st.py);
        ctx.moveTo(st.px, st.py - sp); ctx.lineTo(st.px, st.py + sp);
        ctx.stroke();
      }

      // Núcleo brillante de la estrella
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(st.px, st.py, st.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawBgCrystalCluster(ctx, x, y, color, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -56); ctx.lineTo(20, -4); ctx.lineTo(0, 34); ctx.lineTo(-20, -4);
    ctx.closePath();
    ctx.fill();
    // Faceta brillante interior
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -56); ctx.lineTo(7, -4); ctx.lineTo(0, 26); ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(24, -30); ctx.lineTo(39, 10); ctx.lineTo(18, 32); ctx.lineTo(8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-22, -24); ctx.lineTo(-9, 10); ctx.lineTo(-22, 30); ctx.lineTo(-35, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawToyCloud(ctx, x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = PALETTE.cloudShade;
    ctx.beginPath();
    ctx.ellipse(0, 11, 58, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.cloud;
    ctx.beginPath();
    ctx.arc(-28, 2, 20, 0, Math.PI * 2);
    ctx.arc(0, -8, 28, 0, Math.PI * 2);
    ctx.arc(28, 2, 20, 0, Math.PI * 2);
    ctx.ellipse(0, 6, 48, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBackdrop(ctx, game, camTop, H) {
    // Marcas de altitud cada 50m (y línea dorada grande cada 500m de cambio de mundo!)
    const stepPx = WORLD.pixelsPerMeter * 50;
    const minY = Math.floor(camTop / stepPx) * stepPx;
    const maxY = camTop + H + stepPx;

    ctx.textBaseline = 'middle';

    for (let y = minY; y <= maxY; y += stepPx) {
      if (y >= 0) continue;
      const meters = Math.round(-y / WORLD.pixelsPerMeter);
      const is500 = meters % 500 === 0;
      const is100 = meters % 100 === 0;

      ctx.strokeStyle = is500
        ? 'rgba(255, 228, 107, 0.82)'
        : (is100 ? 'rgba(255, 240, 180, 0.36)' : 'rgba(255, 255, 255, 0.14)');
      ctx.setLineDash(is500 ? [12, 5] : [7, 9]);
      ctx.lineWidth = is500 ? 3 : (is100 ? 1.8 : 1.2);
      ctx.beginPath();
      ctx.moveTo(WORLD.wallThickness + 14, y);
      ctx.lineTo(WORLD.width - WORLD.wallThickness - 14, y);
      ctx.stroke();
      ctx.setLineDash([]);

      const badgeX = WORLD.wallThickness + 10;
      const badgeW = is500 ? 96 : 56;
      const badgeY = is500 ? y - 28 : y - 12;
      ctx.fillStyle = is500 ? '#FFE87A' : 'rgba(255, 253, 244, 0.8)';
      this.roundRect(ctx, badgeX, badgeY, badgeW, 22, 10);
      ctx.fill();
      ctx.strokeStyle = is500 ? PALETTE.outline : 'rgba(184, 124, 62, 0.5)';
      ctx.lineWidth = is500 ? 2.2 : 1.5;
      ctx.stroke();

      ctx.font = is500 ? '900 11px "Trebuchet MS", sans-serif' : '800 10.5px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.outline;
      ctx.textAlign = 'center';
      const label = is500 ? `★ ${meters}m ★` : `${meters}m`;
      ctx.fillText(label, badgeX + badgeW / 2, badgeY + 11.5);
    }
  }

  /**
   * Máquina Excavadora / Taladro Subterráneo miniatura "TOPO-09" en el Núcleo de la Tierra (0m)!
   */
  drawCoreDrillBase(ctx, x, groundY, time) {
    ctx.save();
    ctx.translate(x, groundY);

    // Sombra cálida
    ctx.fillStyle = 'rgba(42, 16, 16, 0.35)';
    ctx.beginPath();
    ctx.ellipse(84, 0, 86, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Oruga de juguete con rueditas
    ctx.fillStyle = PALETTE.basaltDeep;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.4;
    this.roundRect(ctx, 10, -24, 128, 24, 11);
    ctx.fill();
    ctx.stroke();

    for (const wx of [26, 52, 78, 104, 124]) {
      ctx.fillStyle = PALETTE.goldMain;
      ctx.beginPath();
      ctx.arc(wx, -12, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Cabina redondeada amarilla/coral del taladro "TOPO-09"
    ctx.fillStyle = PALETTE.goldMain;
    this.roundRect(ctx, 18, -62, 104, 42, 16);
    ctx.fill();
    ctx.stroke();

    // Franja coral
    ctx.fillStyle = PALETTE.roofRed;
    ctx.fillRect(22, -40, 96, 10);

    // Escotilla/ventana brillante celeste
    ctx.fillStyle = PALETTE.sparkCyan;
    ctx.beginPath();
    ctx.arc(82, -46, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(78, -50, 4.5, 2.5, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Taladro cónico giratorio frontal!
    ctx.fillStyle = PALETTE.stoneLight;
    ctx.beginPath();
    ctx.moveTo(122, -60);
    ctx.lineTo(166, -41);
    ctx.lineTo(122, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Espirales animadas en el taladro
    const spin = (time * 24) % 12;
    ctx.strokeStyle = PALETTE.outlineSoft;
    ctx.lineWidth = 2;
    for (let dx = 128 + spin * 0.6; dx < 158; dx += 11) {
      const ratio = 1 - (dx - 122) / 46;
      ctx.beginPath();
      ctx.moveTo(dx, -41 - 16 * ratio);
      ctx.lineTo(dx - 5, -41 + 16 * ratio);
      ctx.stroke();
    }

    // Antena con foco encendido
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, -62); ctx.lineTo(36, -84);
    ctx.stroke();
    ctx.fillStyle = Math.sin(time * 6) > 0 ? PALETTE.goldBright : PALETTE.roofRed;
    ctx.beginPath();
    ctx.arc(36, -86, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Etiqueta "09"
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '900 11px "Trebuchet MS", sans-serif';
    ctx.fillText('TOPO-09', 28, -45);

    ctx.restore();
  }

  /**
   * Corriente de aire / géiser térmico ascendente
   */
  drawWindColumn(ctx, w, time) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, w.y + w.h, 0, w.y);
    grad.addColorStop(0, 'rgba(255, 252, 230, 0.36)');
    grad.addColorStop(0.65, 'rgba(130, 232, 255, 0.22)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    this.roundRect(ctx, w.x, w.y, w.w, w.h, 16);
    ctx.fill();

    // Cintas de aire subiendo animadas
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const colX = w.x + 18 + (i * (w.w - 36)) / 3;
      const offset = ((time * 165 + i * 58) % w.h);
      const sy = w.y + w.h - offset;
      const len = Math.min(34, sy - w.y);
      if (len > 4) {
        ctx.beginPath();
        ctx.moveTo(colX + Math.sin(time * 6 + i) * 4, sy);
        ctx.lineTo(colX - Math.sin(time * 6 + i) * 4, sy - len);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawFriendFlags(ctx, game, camTop, H) {
    const entries = game.ranking.getTop(15);
    const rightWallX = WORLD.width - WORLD.wallThickness;
    const drawnYs = [];

    entries.forEach((entry, idx) => {
      if (entry.meters < 15) return;
      const fy = -entry.meters * WORLD.pixelsPerMeter;
      if (fy < camTop - 50 || fy > camTop + H + 50) return;

      // Evitar que dos banderines con alturas muy parecidas se encimen y se tapen entre sí!
      if (drawnYs.some((prevY) => Math.abs(prevY - fy) < 30)) return;
      drawnYs.push(fy);

      const rank = idx + 1;
      const isLeader = rank === 1;
      const label = `${isLeader ? '👑' : '🚩'} #${rank} ${entry.name} · ${entry.meters}m`;

      ctx.save();
      ctx.strokeStyle = isLeader ? 'rgba(242, 184, 48, 0.45)' : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = isLeader ? 2 : 1.2;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.moveTo(WORLD.wallThickness + 95, fy);
      ctx.lineTo(rightWallX - 10, fy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      const tw = ctx.measureText(label).width;
      const bw = tw + 22;
      const bx = rightWallX - bw - 10;

      ctx.fillStyle = isLeader ? '#FFF4BD' : 'rgba(255, 253, 245, 0.94)';
      ctx.strokeStyle = isLeader ? PALETTE.goldDeep : entry.color;
      ctx.lineWidth = 2;
      this.roundRect(ctx, bx, fy - 13, bw, 24, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = entry.color;
      ctx.beginPath();
      ctx.arc(bx + bw - 8, fy - 1, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.outline;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + 8, fy - 0.5);
      ctx.restore();
    });
  }

  drawTinyFlower(ctx, x, y, petalColor) {
    ctx.fillStyle = petalColor;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.goldMain;
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlatform(ctx, p, time) {
    ctx.save();

    if (p.type === 'crumble' && p.crumbleState === 'gone') {
      ctx.strokeStyle = 'rgba(242, 184, 48, 0.55)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      this.roundRect(ctx, p.x + 2, p.y + 2, p.w - 4, p.h - 4, 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }

    if (p.type === 'moving') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      if (p.moveAxis === 'x') {
        ctx.moveTo(p.baseX - p.moveRange + p.w / 2, p.baseY + p.h / 2);
        ctx.lineTo(p.baseX + p.moveRange + p.w / 2, p.baseY + p.h / 2);
      } else {
        ctx.moveTo(p.baseX + p.w / 2, p.baseY - p.moveRange + p.h / 2);
        ctx.lineTo(p.baseX + p.w / 2, p.baseY + p.moveRange + p.h / 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    let drawX = p.x;
    let drawY = p.y;
    if (p.type === 'crumble' && p.crumbleState === 'shaking') {
      drawX += (Math.random() - 0.5) * 6;
      drawY += (Math.random() - 0.5) * 3;
    }

    if (p.type !== 'seesaw') {
      ctx.fillStyle = PALETTE.shadowSoft;
      this.roundRect(ctx, drawX + 3, drawY + 6, p.w, p.h, 9);
      ctx.fill();
    }

    if (p.type === 'crate') {
      ctx.save();
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 7);
      ctx.fillStyle = this.patterns.wood;
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = 'rgba(142, 79, 32, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(drawX + 12, drawY + p.h - 2);
      ctx.lineTo(drawX + p.w - 12, drawY + 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 224, 170, 0.35)';
      ctx.fillRect(drawX + 2, drawY + 2, p.w - 4, 5);
      ctx.restore();

      ctx.fillStyle = PALETTE.woodDeep;
      this.roundRect(ctx, drawX, drawY, 14, p.h, 5);
      ctx.fill();
      this.roundRect(ctx, drawX + p.w - 14, drawY, 14, p.h, 5);
      ctx.fill();

      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.4;
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 7);
      ctx.stroke();

      ctx.fillStyle = PALETTE.goldBright;
      for (const rx of [drawX + 7, drawX + p.w - 7]) {
        ctx.beginPath();
        ctx.arc(rx, drawY + 7, 2.2, 0, Math.PI * 2);
        ctx.arc(rx, drawY + p.h - 7, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.type === 'bounce') {
      // TRAMPOLÍN DE RESORTE MECÁNICO ▲▲ (¡Cero hongos! Clarísimo que es para saltar!)
      const lift = p.bounceAnim * 16;

      // Base pesada metálica/madera en la parte inferior
      ctx.fillStyle = PALETTE.woodDeep;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      this.roundRect(ctx, drawX + 6, drawY + p.h - 8, p.w - 12, 8, 4);
      ctx.fill();
      ctx.stroke();

      // Resorte en zigzag dorado/acero que se estira al saltar!
      const springTop = drawY + 11 - lift;
      const springBot = drawY + p.h - 7;
      const coils = 3;
      for (const sx of [drawX + 26, drawX + p.w - 26]) {
        ctx.strokeStyle = PALETTE.outline;
        ctx.lineWidth = 5.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, springBot);
        for (let c = 1; c <= coils; c++) {
          const yMid = springBot - ((springBot - springTop) * (c - 0.5)) / coils;
          const yTop = springBot - ((springBot - springTop) * c) / coils;
          ctx.lineTo(sx + (c % 2 === 0 ? -9 : 9), yMid);
          ctx.lineTo(sx, yTop);
        }
        ctx.stroke();

        ctx.strokeStyle = PALETTE.goldBright;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      // Almohadilla superior del trampolín (dorada y coral brillante con flechas ▲▲▲)
      ctx.fillStyle = PALETTE.goldMain;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.4;
      this.roundRect(ctx, drawX, drawY - lift, p.w, 13, 6);
      ctx.fill();

      // Franja superior brillante coral-amarillo
      ctx.fillStyle = PALETTE.roofRed;
      this.roundRect(ctx, drawX + 5, drawY + 2 - lift, p.w - 10, 6, 3);
      ctx.fill();

      this.roundRect(ctx, drawX, drawY - lift, p.w, 13, 6);
      ctx.stroke();

      // 3 Flechas luminosas hacia arriba ▲ ▲ ▲ flotando sobre el trampolín!
      const arrowBob = Math.sin(time * 7) * 2.5;
      ctx.fillStyle = PALETTE.goldBright;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.6;
      for (const frac of [0.26, 0.5, 0.74]) {
        const ax = drawX + p.w * frac;
        const ay = drawY - 6 - lift + arrowBob;
        ctx.beginPath();
        ctx.moveTo(ax, ay - 6);
        ctx.lineTo(ax + 6, ay + 2);
        ctx.lineTo(ax - 6, ay + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (p.type === 'blink') {
      // Bloques rítmicos alternantes (Grupo 0 Azul ↔ Grupo 1 Coral estilo Mario!)
      const isBlue = p.blinkGroup === 0;
      const baseCol = isBlue ? '#38B6FF' : '#FF7B54';
      const lightCol = isBlue ? '#AEE5FF' : '#FFD0B8';

      if (!p.blinkSolid) {
        // Fantasma traslúcido esperando su turno
        ctx.fillStyle = isBlue ? 'rgba(56, 182, 255, 0.14)' : 'rgba(255, 123, 84, 0.14)';
        ctx.strokeStyle = baseCol;
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2.2;
        this.roundRect(ctx, drawX + 1, drawY + 1, p.w - 2, p.h - 2, 8);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Sólido (parpadea con brillo blanco justo antes de cambiar!)
        const flash = p.blinkWarn && Math.floor(time * 18) % 2 === 0;
        ctx.fillStyle = flash ? PALETTE.white : baseCol;
        ctx.strokeStyle = PALETTE.outline;
        ctx.lineWidth = 2.4;
        this.roundRect(ctx, drawX, drawY, p.w, p.h, 8);
        ctx.fill();
        ctx.fillStyle = flash ? PALETTE.goldBright : lightCol;
        this.roundRect(ctx, drawX + 5, drawY + 3, p.w - 10, 5, 3);
        ctx.fill();
        this.roundRect(ctx, drawX, drawY, p.w, p.h, 8);
        ctx.stroke();

        // Símbolo rítmico central (Círculo para Azul, Rombo para Coral)
        const cx = drawX + p.w / 2;
        const cy = drawY + p.h / 2 + 1;
        ctx.fillStyle = PALETTE.white;
        if (isBlue) {
          ctx.beginPath();
          ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(cx, cy - 5); ctx.lineTo(cx + 5, cy); ctx.lineTo(cx, cy + 5); ctx.lineTo(cx - 5, cy);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (p.type === 'ice') {
      // PLATAFORMA DE HIELO RESBALADIZO 🧊
      const iGrad = ctx.createLinearGradient(drawX, drawY, drawX, drawY + p.h);
      iGrad.addColorStop(0, '#E8FDFF');
      iGrad.addColorStop(0.45, '#8CE8FF');
      iGrad.addColorStop(1, '#4AB6E8');
      ctx.fillStyle = iGrad;
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 8);
      ctx.fill();

      // Reflejos diagonales cristalinos
      ctx.save();
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 8);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let gx = drawX + 12; gx < drawX + p.w; gx += 34) {
        ctx.beginPath();
        ctx.moveTo(gx, drawY);
        ctx.lineTo(gx + 14, drawY);
        ctx.lineTo(gx + 2, drawY + p.h);
        ctx.lineTo(gx - 8, drawY + p.h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Pequeños carámbanos colgando debajo
      ctx.fillStyle = '#B8F6FF';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.6;
      for (let ix = drawX + 18; ix < drawX + p.w - 16; ix += 28) {
        const ih = 7 + ((Math.round(ix) * 5) % 6);
        ctx.beginPath();
        ctx.moveTo(ix - 4, drawY + p.h - 1);
        ctx.lineTo(ix, drawY + p.h + ih);
        ctx.lineTo(ix + 4, drawY + p.h - 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.4;
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 8);
      ctx.stroke();
    } else if (p.type === 'seesaw') {
      // PLATAFORMA BALANCÍN ⚖️ (se inclina suavemente donde te paras!)
      const cx = drawX + p.w / 2;
      const cy = drawY + p.h / 2;

      // Eje / Pivote metálico central
      ctx.fillStyle = PALETTE.goldMain;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 4);
      ctx.lineTo(cx - 12, cy + 22);
      ctx.lineTo(cx + 12, cy + 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tabla giratoria inclinada según p.tilt (con su propia sombra rotada!)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.tilt || 0);
      ctx.fillStyle = PALETTE.shadowSoft;
      this.roundRect(ctx, -p.w / 2 + 3, -p.h / 2 + 6, p.w, p.h, 8);
      ctx.fill();

      const sGrad = ctx.createLinearGradient(0, -p.h / 2, 0, p.h / 2);
      sGrad.addColorStop(0, '#F7CE68');
      sGrad.addColorStop(0.5, '#D98E32');
      sGrad.addColorStop(1, '#9E581A');
      ctx.fillStyle = sGrad;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.4;
      this.roundRect(ctx, -p.w / 2, -p.h / 2, p.w, p.h, 7);
      ctx.fill();
      ctx.stroke();

      // Flechitas de balancín y perno central
      ctx.fillStyle = PALETTE.cream;
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (p.type === 'conveyor') {
      ctx.fillStyle = this.patterns.stone;
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 10);
      ctx.fill();

      ctx.fillStyle = PALETTE.stoneDeep;
      this.roundRect(ctx, drawX + 16, drawY + 4, p.w - 32, p.h - 8, 5);
      ctx.fill();

      const dir = Math.sign(p.beltSpeed) || 1;
      const offset = ((time * p.beltSpeed * 0.6) % 24 + 24) % 24;
      ctx.strokeStyle = dir > 0 ? PALETTE.sparkCyan : PALETTE.goldBright;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.save();
      ctx.beginPath();
      ctx.rect(drawX + 18, drawY + 3, p.w - 36, p.h - 6);
      ctx.clip();
      for (let ax = drawX - 24 + offset; ax < drawX + p.w + 24; ax += 24) {
        ctx.beginPath();
        ctx.moveTo(ax - 4 * dir, drawY + 7);
        ctx.lineTo(ax + 4 * dir, drawY + p.h / 2);
        ctx.lineTo(ax - 4 * dir, drawY + p.h - 7);
        ctx.stroke();
      }
      ctx.restore();

      for (const gx of [drawX + 11, drawX + p.w - 11]) {
        ctx.save();
        ctx.translate(gx, drawY + p.h / 2);
        ctx.rotate(time * p.beltSpeed * 0.04);
        ctx.fillStyle = PALETTE.goldMain;
        ctx.strokeStyle = PALETTE.outline;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-5, 0); ctx.lineTo(5, 0);
        ctx.moveTo(0, -5); ctx.lineTo(0, 5);
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 10);
      ctx.stroke();
    } else if (p.type === 'crumble') {
      const flashing = p.crumbleState === 'shaking';
      ctx.fillStyle = flashing ? '#FFD4A6' : this.patterns.stone;
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 7);
      ctx.fill();

      ctx.strokeStyle = 'rgba(110, 75, 50, 0.28)';
      ctx.lineWidth = 1.2;
      for (let bx = drawX + 26; bx < drawX + p.w - 10; bx += 26) {
        ctx.beginPath();
        ctx.moveTo(bx, drawY + 2);
        ctx.lineTo(bx, drawY + p.h - 2);
        ctx.stroke();
      }

      ctx.strokeStyle = flashing ? PALETTE.roofRed : PALETTE.outlineSoft;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const mid = drawX + p.w / 2;
      ctx.moveTo(mid - 18, drawY + 2);
      ctx.lineTo(mid - 6, drawY + 11);
      ctx.lineTo(mid + 9, drawY + 7);
      ctx.lineTo(mid + 20, drawY + p.h - 2);
      ctx.moveTo(mid - 6, drawY + 11);
      ctx.lineTo(mid - 14, drawY + p.h - 2);
      ctx.stroke();

      ctx.strokeStyle = flashing ? PALETTE.roofRed : PALETTE.outline;
      ctx.lineWidth = 2.4;
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 7);
      ctx.stroke();
    } else if (p.type === 'moving') {
      ctx.fillStyle = this.patterns.marble;
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 10);
      ctx.fill();

      ctx.fillStyle = PALETTE.goldMain;
      ctx.fillRect(drawX + 12, drawY + 4, p.w - 24, 5);
      ctx.fillStyle = PALETTE.goldBright;
      ctx.fillRect(drawX + 14, drawY + 4, p.w - 28, 2);

      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      this.roundRect(ctx, drawX, drawY, p.w, p.h, 10);
      ctx.stroke();

      const glowR = 4.5 + Math.sin(time * 12) * 1.5;
      ctx.fillStyle = PALETTE.sparkCyan;
      ctx.beginPath();
      ctx.arc(drawX + 20, drawY + p.h + 5, glowR, 0, Math.PI * 2);
      ctx.arc(drawX + p.w - 20, drawY + p.h + 5, glowR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const meters = Math.max(0, Math.round(-p.y / WORLD.pixelsPerMeter));
      this.drawBiomePlatform(ctx, drawX, drawY, p.w, p.h, meters, p.y === 0, p.label);

      if (p.milestoneM > 0) {
        this.drawMilestonePosts(ctx, drawX, drawY, p.w, p.milestoneM, time, p.isWorldGate, p.checkpointReached);
      }
    }

    // Trampa de púas retráctiles sobre la plataforma (si tiene)
    if (p.hasSpikes) {
      this.drawPlatformSpikes(ctx, drawX, drawY, p.w, p.spikeState, time);
    }

    // ⚡ Superficie electrificada temporalmente por el Cañón Eléctrico Tesla!
    if (p.electrifiedTimer && p.electrifiedTimer > 0) {
      ctx.save();
      const pulse = 0.65 + Math.sin(time * 28) * 0.35;
      ctx.strokeStyle = `rgba(92, 242, 255, ${0.85 * pulse})`;
      ctx.lineWidth = 3;
      this.roundRect(ctx, drawX - 2, drawY - 2, p.w + 4, p.h + 4, 9);
      ctx.stroke();

      ctx.strokeStyle = '#FFF36B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const bolts = Math.max(3, Math.floor(p.w / 26));
      for (let i = 0; i <= bolts; i++) {
        const bx = drawX + 6 + ((p.w - 12) * i) / bolts;
        const jag = (i === 0 || i === bolts) ? 0 : (((i + Math.floor(time * 22)) % 2 === 0 ? -1 : 1) * 6);
        const by = drawY - 2 + jag;
        if (i === 0) ctx.moveTo(bx, by);
        else ctx.lineTo(bx, by);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Trampa de púas retráctiles con aviso claro (hidden -> warn -> out)
   */
  drawPlatformSpikes(ctx, x, y, w, state, time) {
    const startX = x + 22;
    const endX = x + w - 22;
    const step = 18;

    ctx.save();
    // Placa base metálica donde salen las púas
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, startX - 6, y - 3, (endX - startX) + 12, 6, 3);
    ctx.fill();
    ctx.stroke();

    if (state === 'hidden') {
      ctx.restore();
      return;
    }

    const spikeH = state === 'warn' ? (5 + Math.sin(time * 36) * 1.5) : 14;
    for (let sx = startX; sx <= endX - 6; sx += step) {
      ctx.fillStyle = state === 'warn' ? PALETTE.goldBright : PALETTE.roofRed;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx, y - 2);
      ctx.lineTo(sx + 6, y - 2 - spikeH);
      ctx.lineTo(sx + 12, y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (state === 'out') {
        ctx.fillStyle = '#FFE4EC';
        ctx.beginPath();
        ctx.moveTo(sx + 4, y - 4);
        ctx.lineTo(sx + 6, y - 13);
        ctx.lineTo(sx + 7, y - 4);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawMilestonePosts(ctx, x, y, w, meters, time, isWorldGate, checkpointReached = false) {
    ctx.save();
    const postH = isWorldGate ? 62 : 52;
    const px = x + w / 2;

    // Halo brillante verde-dorado cuando esta bandera ya fue activada como Checkpoint!
    if (checkpointReached) {
      const pulse = 0.85 + Math.sin(time * 5.2) * 0.15;
      const halo = ctx.createRadialGradient(px, y - postH + 4, 4, px, y - postH + 4, 38 * pulse);
      halo.addColorStop(0, 'rgba(92, 240, 128, 0.58)');
      halo.addColorStop(0.6, 'rgba(255, 224, 102, 0.25)');
      halo.addColorStop(1, 'rgba(92, 240, 128, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, y - postH + 4, 38 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = PALETTE.woodMain;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    this.roundRect(ctx, px - 3, y - postH, 6, postH, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = checkpointReached ? '#58E674' : PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(px, y - postH - 2, isWorldGate ? 6.5 : 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const wave = Math.sin(time * (checkpointReached ? 8 : 6)) * 4;
    ctx.fillStyle = checkpointReached ? '#35C44F' : (isWorldGate ? PALETTE.goldMain : PALETTE.roofRed);
    ctx.beginPath();
    ctx.moveTo(px + 2, y - postH + 2);
    ctx.lineTo(px + 34, y - postH + 11 + wave);
    ctx.lineTo(px + 2, y - postH + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Etiqueta compacta sobre la bandera indicando Checkpoint activado o disponible
    const tagText = checkpointReached ? `✓ ${meters}m` : `🚩 ${meters}m`;
    ctx.font = '900 10px "Trebuchet MS", sans-serif';
    const tw = Math.max(46, ctx.measureText(tagText).width + 12);
    const ty = y - postH - 25;
    ctx.fillStyle = checkpointReached ? '#E8FFED' : PALETTE.parchment;
    ctx.strokeStyle = checkpointReached ? '#1F8A30' : PALETTE.outline;
    ctx.lineWidth = 1.8;
    this.roundRect(ctx, px - tw / 2, ty, tw, 17, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = checkpointReached ? '#166534' : PALETTE.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, px, ty + 8.5);
    ctx.restore();
  }

  /**
   * Texturas de plataformas específicas para cada uno de los 8 mundos (cada 500m!)
   */
  drawBiomePlatform(ctx, x, y, w, h, meters, isGround, label) {
    const biome = getSectorForMeters(meters).biome;
    const r = isGround ? 4 : 9;

    ctx.save();
    this.roundRect(ctx, x, y, w, h, r);
    if (biome === 'core') {
      ctx.fillStyle = this.patterns.basalt;
    } else if (biome === 'cavern') {
      ctx.fillStyle = this.patterns.crystalRock;
    } else if (biome === 'meadow' || biome === 'nightForest') {
      ctx.fillStyle = this.patterns.soil;
    } else if (biome === 'city' || biome === 'nightCity') {
      ctx.fillStyle = this.patterns.brick;
    } else if (this.isSpaceBiome(biome)) {
      ctx.fillStyle = this.patterns.spaceDeck;
    } else {
      ctx.fillStyle = this.patterns.marble;
    }
    ctx.fill();

    ctx.clip();
    ctx.fillStyle = 'rgba(54, 34, 18, 0.22)';
    ctx.fillRect(x, y + h - 7, w, 7);
    ctx.restore();

    // Cubierta superior característica + detalles táctiles en relieve de cada mundo
    if (biome === 'core') {
      ctx.fillStyle = PALETTE.basaltLight;
      this.roundRect(ctx, x - 1, y - 1, w + 2, 9, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 224, 175, 0.3)';
      ctx.fillRect(x + 8, y + 1, w - 16, 2.5);
      ctx.fillStyle = PALETTE.lavaMain;
      ctx.fillRect(x + 10, y + 6.5, w - 20, 2.5);
      // Remaches volcánicos de bronce en extremos
      if (!isGround) {
        ctx.fillStyle = PALETTE.goldMain;
        ctx.beginPath();
        ctx.arc(x + 9, y + h / 2 + 2, 2.5, 0, Math.PI * 2);
        ctx.arc(x + w - 9, y + h / 2 + 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (biome === 'cavern') {
      ctx.fillStyle = PALETTE.crystalMain;
      this.roundRect(ctx, x - 1, y - 1, w + 2, 9, 5);
      ctx.fill();
      ctx.fillStyle = PALETTE.crystalLight;
      ctx.fillRect(x + 8, y + 1, w - 16, 3);
      // Pequeños picos de cristal brillando sobre los bordes
      if (!isGround && w >= 120) {
        ctx.fillStyle = '#B8FCFF';
        ctx.beginPath();
        ctx.moveTo(x + 14, y); ctx.lineTo(x + 18, y - 8); ctx.lineTo(x + 22, y);
        ctx.moveTo(x + w - 22, y); ctx.lineTo(x + w - 18, y - 7); ctx.lineTo(x + w - 14, y);
        ctx.fill();
      }
    } else if (biome === 'meadow' || biome === 'nightForest') {
      const isNightF = biome === 'nightForest';
      ctx.fillStyle = 'rgba(54, 34, 18, 0.25)';
      this.roundRect(ctx, x - 1, y + 6, w + 2, 7, 4);
      ctx.fill();
      ctx.fillStyle = isNightF ? '#2D9E6B' : PALETTE.grassMain;
      this.roundRect(ctx, x - 2, y - 2, w + 4, 11, 5);
      ctx.fill();
      for (let tx = x + 10; tx < x + w - 8; tx += 16) {
        const drop = 10 + ((Math.round(tx) * 7) % 5);
        ctx.beginPath();
        ctx.arc(tx, y + drop - 2, 5.5, 0, Math.PI, false);
        ctx.fill();
      }
      ctx.fillStyle = isNightF ? '#69E0A4' : PALETTE.grassBright;
      this.roundRect(ctx, x + 6, y, Math.max(12, w - 12), 4, 3);
      ctx.fill();
      if (w >= 130) {
        const flowerColors = isNightF
          ? ['#E2FF8A', PALETTE.sparkCyan, PALETTE.white]
          : [PALETTE.goldBright, '#FF8CB3', PALETTE.white];
        for (let fx = x + 28; fx < x + w - 26; fx += 74) {
          this.drawTinyFlower(ctx, fx, y - 4, flowerColors[Math.abs(Math.round(fx)) % flowerColors.length]);
        }
      }
    } else if (biome === 'city' || biome === 'nightCity') {
      // Viga amarilla de construcción con franjas de precaución en los extremos
      ctx.fillStyle = PALETTE.steelYellow;
      this.roundRect(ctx, x - 2, y - 1, w + 4, 10, 4);
      ctx.fill();
      ctx.fillStyle = '#FFF5B8';
      ctx.fillRect(x + 6, y + 1, w - 12, 3);
      ctx.fillStyle = 'rgba(74, 47, 29, 0.45)';
      for (let hx = x + 14; hx < x + w - 14; hx += 26) {
        ctx.beginPath();
        ctx.arc(hx, y + 6, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.isSpaceBiome(biome)) {
      ctx.fillStyle = '#F0F6FF';
      this.roundRect(ctx, x - 1, y - 1, w + 2, 9, 5);
      ctx.fill();
      ctx.fillStyle = (biome === 'webb' || biome === 'constellations' || biome === 'threeBody' || biome === 'pillars' || biome === 'superstar' || biome === 'blackhole')
        ? PALETTE.goldBright
        : (biome === 'milkyway' ? '#FF8CE0' : PALETTE.sparkCyan);
      ctx.fillRect(x + 12, y + 2, w - 24, 3);
    } else {
      ctx.fillStyle = PALETTE.marbleLight;
      this.roundRect(ctx, x - 1, y - 1, w + 2, 10, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.goldBright;
      ctx.fillRect(x + 10, y + 2, w - 20, 3.5);
    }

    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.4;
    this.roundRect(ctx, x, y, w, h, r);
    ctx.stroke();
  }

  /**
   * Nuevo enemigo: Slime / Golem Saltarín temático según el mundo!
   */
  drawHopper(ctx, h, time) {
    const meters = Math.max(0, Math.round(-h.y / WORLD.pixelsPerMeter));
    const biome = getSectorForMeters(meters).biome;

    const paletteByBiome = {
      core: { body: '#FF7B3B', light: '#FFE46B' },
      cavern: { body: '#45D9E8', light: '#C8FCFF' },
      meadow: { body: '#47C952', light: '#B0FF9E' },
      city: { body: '#F7C948', light: '#FFF6B8' },
      sky: { body: '#6EEBFF', light: '#FFFFFF' },
      sunset: { body: '#FF758F', light: '#FFD6DF' },
      orbit: { body: '#7C98FF', light: '#E2EAFF' },
      space: { body: '#A57BFF', light: '#EAE0FF' }
    };
    const pal = paletteByBiome[biome] || paletteByBiome.core;

    const cx = h.x + h.w / 2;
    const botY = h.y + h.h;
    const sx = h.crouchTimer > 0 ? 1.28 : (!h.grounded ? 0.84 : 1 + Math.sin(time * 8) * 0.05);
    const sy = h.crouchTimer > 0 ? 0.72 : (!h.grounded ? 1.22 : 1 - Math.sin(time * 8) * 0.05);

    ctx.save();
    ctx.translate(cx, botY);
    ctx.scale(sx, sy);

    // Cuerpo domo gelatinoso brillante
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-17, 0);
    ctx.quadraticCurveTo(-18, -28, 0, -29);
    ctx.quadraticCurveTo(18, -28, 17, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brillo de vinilo brillante
    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.ellipse(-6, -20, 6, 3.2, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Ojitos expresivos
    const look = Math.sign(h.vx) * 3;
    ctx.fillStyle = PALETTE.outline;
    ctx.beginPath();
    ctx.ellipse(look - 5, -13, 2.3, 3.8, 0, 0, Math.PI * 2);
    ctx.ellipse(look + 5, -13, 2.3, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(look - 5.6, -14.5, 1.1, 0, Math.PI * 2);
    ctx.arc(look + 4.4, -14.5, 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Cañón de muro chibi en 3 variantes distinguibles al instante:
   * - 'straight' (Dorado): disparo recto horizontal
   * - 'diagonal' (Azul celeste): cañón inclinado en diagonal con mira direccional
   * - 'curve'    (Amatista/Oro): cañón de efecto curvo con boquilla acampanada y espiral
   */
  drawTurret(ctx, t) {
    const dir = t.side === -1 ? 1 : -1;
    const variant = t.variant || 'straight';
    const charge = Math.max(0, (t.timer - (t.period - 0.55)) / 0.55);
    const ang = variant === 'diagonal' ? (t.angle || -0.45) : 0;

    const bodyColor = {
      curve: PALETTE.crystalPurple,
      diagonal: '#38B6FF',
      freeze: '#68E2FF',
      sticky: '#F5B82E',
      bubble: '#FF85D8',
      fan: '#FF7B3B',
      confuse: '#9C5CFF',
      warp: '#3CE8FF',
      mud: '#8B5428',
      tesla: '#29B6F6',
      windblast: '#B8DCE8'
    }[variant] || PALETTE.goldMain;

    const kickX = -dir * Math.cos(ang) * t.recoil * 6;
    const kickY = -Math.sin(ang) * t.recoil * 6;

    ctx.save();
    ctx.translate(t.x + t.w / 2 + kickX, t.y + t.h / 2 + kickY);

    // Tubo del cañón según variante (abanico triple, acampanado, congelador, etc.)
    ctx.save();
    ctx.rotate(dir > 0 ? ang : -ang);
    ctx.fillStyle = PALETTE.basaltDeep;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;

    if (variant === 'fan') {
      // Triple boquilla en abanico!
      for (const fa of [-0.26, 0, 0.26]) {
        ctx.save();
        ctx.rotate(dir > 0 ? fa : -fa);
        this.roundRect(ctx, dir > 0 ? 4 : -22, -4.5, 18, 9, 3);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    } else if (variant === 'curve' || variant === 'bubble') {
      ctx.beginPath();
      ctx.moveTo(dir * 4, -8);
      ctx.lineTo(dir * 24, -13);
      ctx.lineTo(dir * 24, 13);
      ctx.lineTo(dir * 4, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = variant === 'bubble' ? '#FFB8F0' : PALETTE.goldBright;
      this.roundRect(ctx, dir > 0 ? 20 : -26, -13, 6, 26, 3);
      ctx.fill();
      ctx.stroke();
    } else if (variant === 'windblast') {
      // Boquilla ancha de turbina de aire comprimido 💨
      ctx.fillStyle = '#5B768A';
      ctx.beginPath();
      ctx.moveTo(dir * 4, -8);
      ctx.lineTo(dir * 25, -14);
      ctx.lineTo(dir * 25, 14);
      ctx.lineTo(dir * 4, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E6FBFF';
      this.roundRect(ctx, dir > 0 ? 21 : -26, -14, 5, 28, 2.5);
      ctx.fill();
      ctx.stroke();
    } else if (variant === 'tesla') {
      // Cañón Bobina Tesla con anillos conductores ⚡
      this.roundRect(ctx, dir > 0 ? 4 : -25, -8, 21, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5CF2FF';
      for (const rx of [9, 15, 21]) {
        this.roundRect(ctx, dir > 0 ? rx : -rx - 3, -11, 3, 22, 1.5);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      this.roundRect(ctx, dir > 0 ? 4 : -24, -9, 20, 18, 4);
      ctx.fill();
      ctx.stroke();

      const bandCol = {
        diagonal: PALETTE.sparkCyan,
        freeze: '#C8FCFF',
        sticky: '#FFE066',
        confuse: '#D9A8FF',
        warp: '#B86BFF',
        mud: '#C4844A'
      }[variant];
      if (bandCol) {
        ctx.fillStyle = bandCol;
        ctx.fillRect(dir > 0 ? 15 : -19, -8, 4, 16);
      }
    }
    ctx.restore();

    // Base redondeada del cañón
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    this.roundRect(ctx, -14, -15, 28, 30, 9);
    ctx.fill();
    ctx.stroke();

    // Luz indicadora de carga / emblema de tipo
    ctx.fillStyle = charge > 0 ? PALETTE.roofRed : PALETTE.cream;
    ctx.beginPath();
    ctx.arc(0, 0, 6 + charge * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (charge === 0) {
      if (variant === 'freeze') {
        // Copo de nieve pequeño
        ctx.strokeStyle = '#2498D8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4, 0); ctx.lineTo(4, 0);
        ctx.moveTo(0, -4); ctx.lineTo(0, 4);
        ctx.stroke();
      } else if (variant === 'sticky') {
        ctx.fillStyle = '#E08E18';
        ctx.beginPath(); ctx.arc(0, 1, 3.2, 0, Math.PI * 2); ctx.fill();
      } else if (variant === 'confuse') {
        ctx.strokeStyle = '#7A32E0';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 1.5); ctx.stroke();
      } else if (variant === 'curve') {
        ctx.strokeStyle = PALETTE.crystalPurple;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 1.35); ctx.stroke();
      } else if (variant === 'warp') {
        ctx.strokeStyle = '#9C4DFF';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, 3.6, 0.3, Math.PI * 1.8); ctx.stroke();
      } else if (variant === 'mud') {
        ctx.fillStyle = '#6E3F19';
        ctx.beginPath(); ctx.arc(0, 0.5, 3.5, 0, Math.PI * 2); ctx.fill();
      } else if (variant === 'tesla') {
        ctx.strokeStyle = '#0095E8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(1.5, -4); ctx.lineTo(-2, 0); ctx.lineTo(1, 0); ctx.lineTo(-1.5, 4);
        ctx.stroke();
      } else if (variant === 'windblast') {
        ctx.strokeStyle = '#2498D8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-3.5, -2); ctx.lineTo(3.5, -2);
        ctx.moveTo(-4, 1.5); ctx.lineTo(3, 1.5);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Balas de cañón chibi (8 tipos: recta, diagonal, curva, hielo ❄️, miel pegajosa 🍯,
   * burbuja 🫧, abanico 💥 y magnética confusión 🧲). Todas se pueden pisar por arriba!
   */
  drawProjectile(ctx, b) {
    const variant = b.variant || 'straight';

    // Rastro detrás de la bala
    if (b.trail && b.trail.length > 1) {
      const trailCol = {
        curve: '#D1B3FF',
        diagonal: PALETTE.sparkCyan,
        freeze: '#A8F5FF',
        sticky: '#FFE066',
        bubble: '#FFC4F2',
        fan: '#FFB26B',
        confuse: '#D6A8FF',
        warp: '#7AF6FF',
        mud: '#9E6230',
        tesla: '#68F6FF',
        windblast: '#E4FAFF'
      }[variant] || '#FFF6C8';
      ctx.save();
      for (let i = 0; i < b.trail.length; i++) {
        const pt = b.trail[i];
        const frac = (i + 1) / b.trail.length;
        ctx.globalAlpha = frac * 0.45;
        ctx.fillStyle = trailCol;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, b.r * 0.65 * frac, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(b.x, b.y);

    if (variant === 'bubble') {
      // Burbuja jabonosa translúcida iridiscente 🫧
      const bg = ctx.createRadialGradient(-4, -4, 2, 0, 0, b.r);
      bg.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      bg.addColorStop(0.55, 'rgba(255, 168, 238, 0.45)');
      bg.addColorStop(1, 'rgba(110, 235, 255, 0.72)');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#FF94E6';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.ellipse(-5, -5, 4.5, 2.5, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    if (variant === 'freeze') {
      // Orbe cristalino de hielo ❄️
      ctx.fillStyle = '#7CEEFF';
      ctx.strokeStyle = '#1E5E8A';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
      ctx.moveTo(0, -7); ctx.lineTo(0, 7);
      ctx.moveTo(-5, -5); ctx.lineTo(5, 5);
      ctx.moveTo(5, -5); ctx.lineTo(-5, 5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (variant === 'sticky') {
      // Gota brillante de miel / slime pegajoso 🍯
      ctx.fillStyle = '#F5B82E';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF0A0';
      ctx.beginPath(); ctx.ellipse(-4, -4, 4.5, 2.6, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D97814';
      ctx.beginPath(); ctx.arc(3, 4, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    if (variant === 'confuse') {
      // Aro magnético violeta giratorio 🧲
      ctx.save();
      ctx.rotate(b.spin || 0);
      ctx.fillStyle = '#8E48E8';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFE46B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, b.r - 4, 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      return;
    }

    if (variant === 'warp') {
      // 🌀 Orbe Vórtice de Portal Teletransportador (espiral cian-violeta!)
      ctx.save();
      ctx.rotate(b.spin || 0);
      const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, b.r);
      wg.addColorStop(0, '#FFFFFF');
      wg.addColorStop(0.45, '#58F5FF');
      wg.addColorStop(1, '#8E3DFF');
      ctx.fillStyle = wg;
      ctx.strokeStyle = '#3B1878';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.62, 0, Math.PI * 1.25); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.34, Math.PI, Math.PI * 2.2); ctx.stroke();
      ctx.restore();
      ctx.restore();
      return;
    }

    if (variant === 'mud') {
      // 💩 Bola de Lodo Viscoso con gotitas y brillo húmedo!
      ctx.fillStyle = '#7A471E';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.arc(-b.r * 0.48, b.r * 0.28, b.r * 0.42, 0, Math.PI * 2);
      ctx.arc(b.r * 0.45, -b.r * 0.25, b.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#A86A38';
      ctx.beginPath(); ctx.ellipse(-3.5, -4, 4.5, 2.5, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    if (variant === 'tesla') {
      // ⚡ Esfera Eléctrica Tesla con rayos chispeantes alrededor!
      const tg = ctx.createRadialGradient(0, 0, 2, 0, 0, b.r);
      tg.addColorStop(0, '#FFFFFF');
      tg.addColorStop(0.55, '#68F6FF');
      tg.addColorStop(1, '#1488E8');
      ctx.fillStyle = tg;
      ctx.strokeStyle = '#0E3B6E';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.strokeStyle = '#FFF36B';
      ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const a = (b.spin || 0) + (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (b.r * 0.5), Math.sin(a) * (b.r * 0.5));
        ctx.lineTo(Math.cos(a + 0.25) * (b.r + 4), Math.sin(a + 0.25) * (b.r + 4));
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (variant === 'windblast') {
      // 💨 Ráfaga de Aire Comprimido Retropropulsor (ondas sónicas blancas/cian!)
      const d = b.dir || 1;
      ctx.scale(d, 1);
      ctx.strokeStyle = 'rgba(235, 252, 255, 0.95)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (let w = 0; w < 3; w++) {
        const ox = 5 - w * 6;
        const rad = b.r - w * 2.5;
        ctx.globalAlpha = 1 - w * 0.24;
        ctx.beginPath();
        ctx.arc(ox - 4, 0, Math.max(4, rad), -0.82, 0.82);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Cuerpo brillante para recta, diagonal, curva y abanico
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = variant === 'curve'
      ? '#6D4CD9'
      : (variant === 'diagonal' ? '#2B7FD9' : (variant === 'fan' ? '#E86A2C' : PALETTE.basaltDeep));

    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (variant === 'curve') {
      ctx.save();
      ctx.rotate(b.spin || 0);
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, b.r - 4, 0.2, 1.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, b.r - 4, Math.PI + 0.2, Math.PI + 1.8); ctx.stroke();
      ctx.restore();
    }

    // Franja superior dorada (indica que es pisable desde arriba!)
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.ellipse(0, -b.r * 0.52, b.r * 0.48, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ojo mirando en la dirección del vuelo
    const ang = Math.atan2(b.vy || 0, b.vx || b.dir);
    const ex = Math.cos(ang) * (b.r * 0.34);
    const ey = Math.sin(ang) * (b.r * 0.25);
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(2.6, b.r * 0.32), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = variant === 'curve' ? PALETTE.goldMain : PALETTE.roofRed;
    ctx.beginPath(); ctx.arc(ex + Math.cos(ang) * 1.2, ey + Math.sin(ang) * 1.2, Math.max(1.5, b.r * 0.16), 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  // =========================================================================
  // DIBUJO DE LAS NUEVAS TRAMPAS Y ENEMIGOS (ESTILO DIORAMA DE JUGUETE!)
  // =========================================================================

  /** Bloque Pisón (Thwomp de piedra gruñona 🗿) */
  drawThwomp(ctx, th, time) {
    const x = th.x + (th.shakeX || 0);
    const y = th.y;
    const w = th.w;
    const h = th.h;

    ctx.save();
    // Guía vertical punteada sutil
    ctx.strokeStyle = 'rgba(255, 236, 170, 0.22)';
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(th.x + w / 2, th.homeY + h / 2);
    ctx.lineTo(th.x + w / 2, th.maxY + h / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Púas pequeñas en los lados y debajo (¡arriba es plano para poder pararse encima!)
    ctx.fillStyle = '#8FA0B8';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    for (let sx = x + 10; sx <= x + w - 10; sx += 18) {
      ctx.beginPath();
      ctx.moveTo(sx - 6, y + h - 2);
      ctx.lineTo(sx, y + h + 9);
      ctx.lineTo(sx + 6, y + h - 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Bloque de piedra tallada
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#9AA6B8');
    g.addColorStop(0.5, '#6C788E');
    g.addColorStop(1, '#495266');
    ctx.fillStyle = g;
    this.roundRect(ctx, x, y, w, h, 8);
    ctx.fill(); ctx.stroke();

    // Tapa superior dorada plana (indica que puedes subirte encima!)
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillRect(x + 6, y + 2, w - 12, 5);

    // Cara gruñona expresiva
    const angry = th.state === 'warn' || th.state === 'slam';
    ctx.fillStyle = angry ? '#FF5252' : '#FFF8C8';
    ctx.beginPath();
    ctx.arc(x + w * 0.34, y + h * 0.46, 5.5, 0, Math.PI * 2);
    ctx.arc(x + w * 0.66, y + h * 0.46, 5.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.outline;
    ctx.beginPath();
    ctx.arc(x + w * 0.34, y + h * 0.48, 2.4, 0, Math.PI * 2);
    ctx.arc(x + w * 0.66, y + h * 0.48, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Cejas fruncidas + boca apretada
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 16); ctx.lineTo(x + w / 2 - 2, y + 22);
    ctx.moveTo(x + w - 10, y + 16); ctx.lineTo(x + w / 2 + 2, y + 22);
    ctx.stroke();
    ctx.fillStyle = '#2B2F3D';
    this.roundRect(ctx, x + 14, y + 36, w - 28, 10, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    for (let tx = x + 18; tx < x + w - 18; tx += 7) {
      ctx.fillRect(tx, y + 37, 4, 8);
    }
    ctx.restore();
  }

  /** Péndulo con Bola de Hierro Oscilante ⛓️ */
  drawPendulum(ctx, pn) {
    ctx.save();
    // Eslabones de cadena brillante
    const links = 7;
    for (let i = 1; i < links; i++) {
      const f = i / links;
      const lx = pn.anchorX + (pn.bobX - pn.anchorX) * f;
      const ly = pn.anchorY + (pn.bobY - pn.anchorY) * f;
      ctx.fillStyle = '#B8C4D4';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lx, ly, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Ancla superior dorada
    ctx.fillStyle = PALETTE.goldMain;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(pn.anchorX, pn.anchorY, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Bola de hierro con púas
    ctx.translate(pn.bobX, pn.bobY);
    ctx.fillStyle = '#363E4F';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.4;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + pn.angle;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.22) * (pn.bobR - 2), Math.sin(a - 0.22) * (pn.bobR - 2));
      ctx.lineTo(Math.cos(a) * (pn.bobR + 7), Math.sin(a) * (pn.bobR + 7));
      ctx.lineTo(Math.cos(a + 0.22) * (pn.bobR - 2), Math.sin(a + 0.22) * (pn.bobR - 2));
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    const bg = ctx.createRadialGradient(-5, -5, 3, 0, 0, pn.bobR);
    bg.addColorStop(0, '#78869E');
    bg.addColorStop(0.6, '#3D4659');
    bg.addColorStop(1, '#1E2330');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(0, 0, pn.bobR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  /** Vórtice / Imán Aéreo 🌀 */
  drawVortex(ctx, v, time) {
    ctx.save();
    ctx.translate(v.x, v.y);
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, v.radius);
    g.addColorStop(0, 'rgba(138, 92, 255, 0.36)');
    g.addColorStop(0.55, 'rgba(72, 212, 255, 0.14)');
    g.addColorStop(1, 'rgba(72, 212, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, v.radius, 0, Math.PI * 2); ctx.fill();

    // Espiral giratoria
    ctx.rotate(-time * 2.6 + v.phase);
    for (let arm = 0; arm < 3; arm++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.strokeStyle = 'rgba(165, 232, 255, 0.62)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let s = 0; s < 18; s++) {
        const a = s * 0.28;
        const rr = 8 + s * 4.5;
        if (s === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /** Erizo / Escarabajo con Púas 🦔 (¡NO pisable!) */
  drawSpiky(ctx, sp, time) {
    const cx = sp.x + sp.w / 2;
    const by = sp.y + sp.h;
    const f = sp.vx >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(cx, by);
    // Patitas animadas
    const step = Math.sin(time * 14) * 3;
    ctx.fillStyle = PALETTE.outline;
    ctx.beginPath();
    ctx.arc(-8 + step, -3, 3.5, 0, Math.PI * 2);
    ctx.arc(8 - step, -3, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Púas afiladas arriba del caparazón (aviso visual claro: ¡NO pisar!)
    ctx.fillStyle = '#FFF6D8';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    for (const ang of [-0.75, -0.28, 0.28, 0.75]) {
      ctx.save();
      ctx.translate(0, -10);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-4.5, -9); ctx.lineTo(0, -21); ctx.lineTo(4.5, -9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Caparazón rojo rubí brillante
    ctx.fillStyle = '#E63946';
    ctx.beginPath();
    ctx.arc(0, -6, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Ojito pícaro mirando en la dirección de marcha
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(f * 8, -11, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.outline;
    ctx.beginPath(); ctx.arc(f * 9.2, -11, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /** Murciélago Picador 🦇 */
  drawBat(ctx, b, time) {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const flap = b.state === 'hang' ? 0 : Math.sin(time * 24) * 10;

    ctx.save();
    ctx.translate(cx, cy);
    if (b.state === 'hang') ctx.scale(1, -1);

    // Alas moradas oscuras
    ctx.fillStyle = '#5B3A8C';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 6, 0);
      ctx.quadraticCurveTo(dir * 18, -14 + flap, dir * 24, -2 + flap);
      ctx.quadraticCurveTo(dir * 16, 8 + flap * 0.5, dir * 6, 5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Cuerpo redondito y orejitas
    ctx.fillStyle = '#7C52B8';
    ctx.beginPath(); ctx.arc(0, 1, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -7); ctx.lineTo(-9, -15); ctx.lineTo(-2, -9);
    ctx.moveTo(7, -7); ctx.lineTo(9, -15); ctx.lineTo(2, -9);
    ctx.fill(); ctx.stroke();

    // Ojos brillantes amarillos (cerrados si duerme!)
    if (b.state === 'hang') {
      ctx.strokeStyle = '#FFFCE0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-6, 1); ctx.lineTo(-2, 1);
      ctx.moveTo(2, 1); ctx.lineTo(6, 1);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFE45E';
      ctx.beginPath();
      ctx.arc(-4, 0, 2.8, 0, Math.PI * 2);
      ctx.arc(4, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Fantasma Tímido 👻 (se tapa la cara cuando lo miras!) */
  drawGhost(ctx, g, time) {
    const cx = g.x + g.w / 2;
    const cy = g.y + g.h / 2 + Math.sin(time * 3.5 + g.bobPhase) * 5;
    const f = g.facing || 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = g.shy ? 0.72 : 0.94;

    // Halo ectoplásmico suave
    const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 30);
    halo.addColorStop(0, 'rgba(218, 232, 255, 0.45)');
    halo.addColorStop(1, 'rgba(160, 190, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();

    // Silueta redondeada clásica de fantasmita
    ctx.fillStyle = '#F7FAFF';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -3, 16, Math.PI, 0);
    ctx.lineTo(16, 14);
    ctx.quadraticCurveTo(10, 10, 5, 15);
    ctx.quadraticCurveTo(0, 10, -5, 15);
    ctx.quadraticCurveTo(-10, 10, -16, 14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Chapitas rosadas
    ctx.fillStyle = 'rgba(255, 140, 175, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-9, 2, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(9, 2, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (g.shy) {
      // Manitas tapándose la carita avergonzado!
      ctx.fillStyle = '#EEF4FF';
      ctx.beginPath();
      ctx.ellipse(-5, -3, 6, 5, 0.3, 0, Math.PI * 2);
      ctx.ellipse(5, -3, 6, 5, -0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      // Ojitos traviesos persiguiéndote!
      ctx.fillStyle = PALETTE.outline;
      ctx.beginPath();
      ctx.arc(f * 3 - 4, -4, 2.7, 0, Math.PI * 2);
      ctx.arc(f * 3 + 4, -4, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(f * 3, 2, 4, 0, Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Medusa Eléctrica ⚡ (pisable cuando está calmada, descarga cuando brilla amarillo!) */
  drawJelly(ctx, j, time) {
    const cx = j.x + j.w / 2;
    const cy = j.y + j.h / 2;

    ctx.save();
    ctx.translate(cx, cy);

    // Tentáculos ondulantes
    ctx.strokeStyle = j.charged ? '#FFE854' : '#96E8FF';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const tx of [-8, 0, 8]) {
      const sway = Math.sin(time * 9 + tx) * 4;
      ctx.beginPath();
      ctx.moveTo(tx, 6);
      ctx.quadraticCurveTo(tx + sway, 14, tx - sway * 0.6, 20);
      ctx.stroke();
    }

    // Aura eléctrica cuando está cargada o avisando!
    if (j.charged || (j.warn && Math.floor(time * 18) % 2 === 0)) {
      ctx.strokeStyle = '#FFE854';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI * 2) / 10 + time * 8;
        const rr = 19 + (k % 2 === 0 ? 6 : 0);
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Campana brillante de la medusa
    ctx.fillStyle = j.charged ? '#FFD43B' : '#5EEBFF';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 3, 15, Math.PI, 0);
    ctx.quadraticCurveTo(15, 9, 0, 8);
    ctx.quadraticCurveTo(-15, 9, -15, 3);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Brillo superior y ojitos
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.ellipse(-5, -5, 4.5, 2.2, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.outline;
    ctx.beginPath();
    ctx.arc(-4.5, 1, 2, 0, Math.PI * 2);
    ctx.arc(4.5, 1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Bombita Caminante 💣 (corre parpadeando en rojo y explota!) */
  drawBomber(ctx, bm, time) {
    const cx = bm.x + bm.w / 2;
    const by = bm.y + bm.h;
    const f = bm.vx >= 0 ? 1 : -1;
    const flash = bm.state === 'armed' && Math.floor(time * 20) % 2 === 0;

    ctx.save();
    ctx.translate(cx, by);
    // Botitas caminando rápido
    const step = Math.sin(time * (bm.state === 'armed' ? 24 : 12)) * 3.5;
    ctx.fillStyle = PALETTE.goldMain;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(-6 + step, -3, 5, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(6 - step, -3, 5, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Cuerpo redondo de bomba
    ctx.fillStyle = flash ? '#FF4B4B' : '#262C3A';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -15, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Llave dorada de cuerda detrás
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath(); ctx.arc(-f * 14, -15, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Mecha encendida con chispa arriba
    ctx.strokeStyle = '#E8D2A8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(5, -34, 9, -32);
    ctx.stroke();
    if (bm.state === 'armed' || Math.sin(time * 18) > 0) {
      ctx.fillStyle = bm.state === 'armed' ? '#FF5252' : '#FFE45E';
      ctx.beginPath(); ctx.arc(9, -32, bm.state === 'armed' ? 5 : 3.2, 0, Math.PI * 2); ctx.fill();
    }

    // Ojitos blancos determinados
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(f * 3 - 4, -18, 3, 6);
    ctx.fillRect(f * 3 + 2, -18, 3, 6);
    ctx.restore();
  }

  /**
   * Sierra giratoria sobre riel visible
   */
  drawSaw(ctx, s) {
    ctx.save();
    // Riel guía metálico
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.cx - s.range, s.y);
    ctx.lineTo(s.cx + s.range, s.y);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.stoneLight;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Topes en extremos del riel
    for (const ex of [s.cx - s.range, s.cx + s.range]) {
      ctx.fillStyle = PALETTE.goldMain;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ex, s.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Disco dentado giratorio
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);

    const teeth = 10;
    ctx.fillStyle = '#E8EEF5';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const r = i % 2 === 0 ? s.r + 3 : s.r - 5;
      const a = (i * Math.PI) / teeth;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Centro coral-rojo con tornillo brillante
    ctx.fillStyle = PALETTE.roofRed;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Ráfaga horizontal de VIENTO LATERAL que empuja al jugador!
   */
  drawSideWind(ctx, sw, time) {
    ctx.save();
    const grad = sw.dir > 0
      ? ctx.createLinearGradient(sw.x, 0, sw.x + sw.w, 0)
      : ctx.createLinearGradient(sw.x + sw.w, 0, sw.x, 0);
    grad.addColorStop(0, 'rgba(180, 244, 255, 0.32)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.03)');
    ctx.fillStyle = grad;
    ctx.fillRect(sw.x, sw.y, sw.w, sw.h);

    // Líneas ondulantes de viento volando en la dirección del empuje
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const ly = sw.y + 18 + (i * (sw.h - 36)) / 5;
      const travel = ((time * 340 + i * 155) % sw.w);
      const sx = sw.dir > 0 ? sw.x + travel : sw.x + sw.w - travel;
      const len = 42;
      ctx.beginPath();
      ctx.moveTo(sx, ly);
      ctx.quadraticCurveTo(sx + sw.dir * (len * 0.5), ly - 6, sx + sw.dir * len, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Ventilador / Turbina montado en el muro que genera el viento lateral
   */
  drawSideWindFan(ctx, sw, time) {
    const fx = sw.side === -1 ? WORLD.wallThickness - 4 : WORLD.width - WORLD.wallThickness - 14;
    const fy = sw.y + 14;
    const fh = sw.h - 28;
    ctx.save();
    ctx.fillStyle = PALETTE.goldMain;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    this.roundRect(ctx, fx, fy, 18, fh, 6);
    ctx.fill();
    ctx.stroke();

    // Aspas girando visualmente dentro de la rejilla
    const bladeOffset = (time * 95) % 18;
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2.5;
    for (let by = fy + 8 + bladeOffset; by < fy + fh - 6; by += 18) {
      ctx.beginPath();
      ctx.moveTo(fx + 4, by);
      ctx.lineTo(fx + 14, by);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Bumper elástico de pinball 360° (¡rebota en todas direcciones con onda expansiva!)
   */
  drawBumper(ctx, bp) {
    const s = 1 + bp.hitAnim * 0.3;
    ctx.save();
    ctx.translate(bp.x, bp.y);

    if (bp.hitAnim > 0) {
      ctx.strokeStyle = `rgba(255, 228, 107, ${bp.hitAnim})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, bp.r + (1 - bp.hitAnim) * 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.scale(s, s);
    // Aro exterior coral-rojo
    ctx.fillStyle = PALETTE.roofRed;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, bp.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Disco interior dorado brillante
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(0, 0, bp.r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Estrella blanca central
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 9 : 4;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * Orbe giratorio en cadena (estilo bola de fuego / energía)
   */
  drawOrbiter(ctx, o, time) {
    ctx.save();
    // Órbita punteada guía
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.25)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(o.cx, o.cy, o.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Eje central de latón
    ctx.fillStyle = PALETTE.goldMain;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(o.cx, o.cy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < o.count; i++) {
      const ang = time * o.speed + o.phase + (i * Math.PI * 2) / o.count;
      const ox = o.cx + Math.cos(ang) * o.radius;
      const oy = o.cy + Math.sin(ang) * o.radius;

      // Eslabones de cadena
      for (let k = 1; k <= 3; k++) {
        const frac = k / 4;
        ctx.fillStyle = PALETTE.stoneLight;
        ctx.beginPath();
        ctx.arc(o.cx + (ox - o.cx) * frac, o.cy + (oy - o.cy) * frac, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Orbe brillante de magma/energía
      ctx.save();
      ctx.shadowColor = PALETTE.lavaMain;
      ctx.shadowBlur = 14;
      ctx.fillStyle = PALETTE.lavaMain;
      ctx.beginPath();
      ctx.arc(ox, oy, o.orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(ox - 3, oy - 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Aviso parpadeante '!' justo antes de que caiga una roca / estalactita / meteorito
   */
  drawRockWarning(ctx, rs, time) {
    const timeLeft = rs.period - rs.timer;
    if (timeLeft > rs.warnDur) return;

    const pulse = 0.85 + Math.sin(time * 28) * 0.18;
    ctx.save();
    ctx.translate(rs.x, rs.y + 18);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = PALETTE.roofRed;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.white;
    ctx.font = '900 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    ctx.restore();
  }

  /**
   * Roca volcánica / Estalactita / Meteorito cayendo
   */
  drawFallingRock(ctx, rk) {
    const meters = Math.max(0, Math.round(-rk.y / WORLD.pixelsPerMeter));
    const biome = getSectorForMeters(meters).biome;

    ctx.save();
    ctx.translate(rk.x, rk.y);
    ctx.rotate(rk.rot);
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;

    if (biome === 'cavern') {
      // Cristal afilado turquesa
      ctx.fillStyle = PALETTE.crystalMain;
      ctx.beginPath();
      ctx.moveTo(0, -17); ctx.lineTo(12, 0); ctx.lineTo(0, 17); ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Roca/meteorito brillante con grieta cálida
      ctx.fillStyle = biome === 'core' ? PALETTE.basaltMain : PALETTE.stoneMain;
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7;
        const r = i % 2 === 0 ? rk.r + 1 : rk.r - 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.lavaMain;
      ctx.beginPath();
      ctx.arc(-3, -2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Trampa de Rayo Eléctrico: Nube de tormenta Chibi con aviso ⚡ y relámpago zigzagueante!
   */
  drawLightningTrap(ctx, lt, time) {
    ctx.save();
    const cx = lt.x;
    const topY = lt.y;
    const botY = lt.y + lt.h;

    // 1. Aviso parpadeante antes del rayo (zona vertical + icono ⚡)
    if (lt.state === 'warn') {
      const pulse = 0.25 + Math.abs(Math.sin(time * 24)) * 0.45;
      ctx.fillStyle = `rgba(255, 228, 107, ${pulse * 0.42})`;
      ctx.fillRect(cx - lt.w / 2, topY + 14, lt.w, lt.h - 14);

      ctx.strokeStyle = `rgba(255, 228, 107, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, topY + 18);
      ctx.lineTo(cx, botY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Marca de impacto eléctrico en la base
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.ellipse(cx, botY - 2, 16, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. ¡RAYO ACTIVO! Relámpago zigzagueante dorado y blanco con aura celeste
    if (lt.state === 'strike') {
      ctx.save();
      const segs = 9;
      const stepY = (lt.h - 18) / segs;
      const pts = [{ x: cx, y: topY + 14 }];
      const jitterFrame = Math.floor(time * 36);
      for (let i = 1; i < segs; i++) {
        const s = Math.sin((i * 17.3 + lt.boltSeed + jitterFrame * 5.7));
        pts.push({ x: cx + s * 16, y: topY + 14 + i * stepY });
      }
      pts.push({ x: cx, y: botY });

      // Aura exterior brillante
      ctx.strokeStyle = 'rgba(110, 235, 255, 0.55)';
      ctx.lineWidth = 18;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // Rayo dorado principal
      ctx.shadowColor = PALETTE.goldBright;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 8.5;
      ctx.stroke();

      // Núcleo blanco incandescente
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Destello eléctrico en el punto de impacto
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(cx, botY - 2, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Nube de tormenta Chibi con silueta limpia unificada (cero aros superpuestos adentro!)
    const shakeX = lt.state === 'warn' ? (Math.random() - 0.5) * 5 : 0;
    const bobY = Math.sin(time * 3.5 + lt.id) * 3;
    ctx.translate(cx + shakeX, topY + bobY);

    const isCharging = lt.state === 'warn' || lt.state === 'strike';
    const cloudCol = lt.state === 'strike' ? '#FFE87A' : (isCharging ? '#5E6887' : '#4A5573');
    const cloudShade = lt.state === 'strike' ? '#F2B830' : (isCharging ? '#454E6B' : '#38415C');

    // Helper para dibujar los 4 volúmenes de la nube
    const drawCloudPuffs = () => {
      ctx.beginPath();
      ctx.arc(-19, 3, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(19, 3, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -5, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      this.roundRect(ctx, -23, -1, 46, 17, 9);
      ctx.fill();
    };

    // Paso A: Contorno exterior unificado (dibujamos los bultos expandidos en color contorno)
    const drawCloudOutline = () => {
      ctx.fillStyle = PALETTE.outline;
      const pad = 2.8;
      ctx.beginPath();
      ctx.arc(-19, 3, 12.5 + pad, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(19, 3, 12.5 + pad, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -5, 17 + pad, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      this.roundRect(ctx, -23 - pad, -1 - pad, 46 + pad * 2, 17 + pad * 2, 11);
      ctx.fill();
    };

    drawCloudOutline();

    // Paso B: Relleno limpio sin ninguna línea interna!
    ctx.fillStyle = cloudCol;
    drawCloudPuffs();

    // Sombra suave inferior en la panza de la nube
    ctx.fillStyle = cloudShade;
    this.roundRect(ctx, -22, 8, 44, 7, 4);
    ctx.fill();

    // Brillo especular plástico arriba
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-5, -14, 7.5, 3.2, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Ojitos expresivos + cejitas traviesas de tormenta
    ctx.fillStyle = isCharging ? PALETTE.goldBright : PALETTE.cream;
    ctx.beginPath();
    ctx.arc(-9, 3, 3.2, 0, Math.PI * 2);
    ctx.arc(9, 3, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -1.5); ctx.lineTo(-6, 0.5);
    ctx.moveTo(13, -1.5); ctx.lineTo(6, 0.5);
    ctx.stroke();

    // Emblema ⚡ limpio en la frente
    ctx.fillStyle = PALETTE.goldBright;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(1.5, -12);
    ctx.lineTo(-3.5, -3);
    ctx.lineTo(0.8, -3);
    ctx.lineTo(-1.8, 5);
    ctx.lineTo(4.2, -4.5);
    ctx.lineTo(0.2, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Bola de Fuego vertical (mundo de lava y nivel especial de Trampolines):
   * esfera de magma brillante con cola de llamas ondulantes en capas.
   */
  drawFireball(ctx, fb, time) {
    ctx.save();
    ctx.translate(fb.x, fb.y);
    const r = fb.r;
    const flick = Math.sin(time * 26 + fb.x) * 4;

    // Halo exterior ardiente
    const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
    glow.addColorStop(0, 'rgba(255, 190, 70, 0.55)');
    glow.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Cola exterior rojo-naranja subiendo hacia arriba
    ctx.fillStyle = PALETTE.lavaDeep;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, 0);
    ctx.quadraticCurveTo(-r * 0.7, -r * 1.6, flick * 0.5, -r * 2.65 + flick);
    ctx.quadraticCurveTo(r * 0.7, -r * 1.6, r * 0.95, 0);
    ctx.arc(0, 0, r * 0.95, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Llama intermedia naranja brillante
    ctx.fillStyle = PALETTE.lavaMain;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, 2);
    ctx.quadraticCurveTo(-r * 0.5, -r * 1.15, -flick * 0.4, -r * 1.9 - flick * 0.5);
    ctx.quadraticCurveTo(r * 0.5, -r * 1.15, r * 0.72, 2);
    ctx.arc(0, 2, r * 0.72, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();

    // Núcleo amarillo-blanco incandescente de juguete
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(0, 4, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFCE0';
    ctx.beginPath();
    ctx.arc(-r * 0.14, 1, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Indicador `🔥 !` pegado al borde superior de la pantalla justo antes de que caiga una Bola de Fuego
   */
  drawFireballWarnings(ctx, game, camLeft, time) {
    if (!game.fireballs || game.fireballs.length === 0) return;

    for (const fb of game.fireballs) {
      if (fb.state !== 'warn') continue;
      const sx = fb.x - camLeft;
      const sy = 34;
      const pulse = 0.9 + Math.abs(Math.sin(time * 24)) * 0.22;

      ctx.save();
      // Línea punteada vertical tenue marcando por dónde caerá la bola
      ctx.strokeStyle = 'rgba(255, 130, 50, 0.32)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(sx, sy + 20);
      ctx.lineTo(sx, this.viewH);
      ctx.stroke();
      ctx.setLineDash([]);

      // Emblema circular parpadeante de alerta arriba
      ctx.translate(sx, sy);
      ctx.scale(pulse, pulse);

      ctx.fillStyle = PALETTE.lavaDeep;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.outline;
      ctx.font = '900 16px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);

      // Flechita apuntando abajo
      ctx.fillStyle = PALETTE.lavaDeep;
      ctx.beginPath();
      ctx.moveTo(-7, 20);
      ctx.lineTo(7, 20);
      ctx.lineTo(0, 29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  drawPrismLaser(ctx, l, time) {
    ctx.save();
    const cy = l.y + l.h / 2;

    for (const px of [l.x - 10, l.x + l.w - 4]) {
      ctx.fillStyle = this.patterns.stone;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2;
      this.roundRect(ctx, px, l.y - 6, 14, l.h + 12, 5);
      ctx.fill();
      ctx.stroke();

      const crystalColor = l.state === 'on' ? PALETTE.gemCoral : (l.state === 'warn' ? PALETTE.goldBright : '#7E7463');
      ctx.fillStyle = crystalColor;
      ctx.beginPath();
      ctx.arc(px + 7, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (l.state === 'warn') {
      const alpha = 0.4 + Math.abs(Math.sin(time * 22)) * 0.55;
      ctx.strokeStyle = `rgba(242, 184, 48, ${alpha})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(l.x + 4, cy);
      ctx.lineTo(l.x + l.w - 4, cy);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (l.state === 'on') {
      ctx.shadowColor = PALETTE.gemCoral;
      ctx.shadowBlur = 16;
      ctx.fillStyle = PALETTE.gemCoral;
      this.roundRect(ctx, l.x + 2, l.y + 1, l.w - 4, l.h - 2, 5);
      ctx.fill();
      ctx.fillStyle = '#FFF0F5';
      ctx.fillRect(l.x + 4, cy - 2, l.w - 8, 4);
    }

    ctx.restore();
  }

  drawWingedBug(ctx, d, time) {
    ctx.save();
    const cx = d.x + d.w / 2;
    const cy = d.y + d.h / 2;
    ctx.translate(cx, cy);

    const flap = Math.sin(time * 24 + d.phase) * 0.45;
    ctx.fillStyle = PALETTE.white;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.8;

    ctx.save();
    ctx.translate(-15, -4);
    ctx.rotate(-0.3 + flap);
    ctx.beginPath();
    ctx.ellipse(-6, 0, 9.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(15, -4);
    ctx.rotate(0.3 - flap);
    ctx.beginPath();
    ctx.ellipse(6, 0, 9.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = PALETTE.roofRed;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 1, d.w / 2, d.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-5, -6, 8, 3.5, -0.25, 0, Math.PI * 2);
    ctx.fill();

    const look = d.dir * 5;
    ctx.fillStyle = PALETTE.outline;
    ctx.beginPath();
    ctx.ellipse(look - 4, 0, 2.3, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(look + 4, 0, 2.3, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(look - 4.6, -1.5, 1.1, 0, Math.PI * 2);
    ctx.arc(look + 3.4, -1.5, 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawStarCollectible(ctx, c, idx) {
    const cy = c.y + Math.sin(c.bobPhase) * 5;
    const colors = [
      { main: PALETTE.goldBright, light: '#FFF9D1' },
      { main: '#FF9E4F', light: '#FFE1C2' },
      { main: PALETTE.sparkCyan, light: '#E3FAFF' }
    ];
    const pal = colors[idx % colors.length];

    ctx.save();
    ctx.translate(c.x, cy);

    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    grad.addColorStop(0, 'rgba(255, 246, 180, 0.78)');
    grad.addColorStop(1, 'rgba(255, 246, 180, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.main;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const spikes = 5;
    const outerR = 13.5;
    const innerR = 6.5;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const ang = (i * Math.PI) / spikes - Math.PI / 2;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.arc(-2.5, -2.5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawHealPickup(ctx, h, time) {
    const cy = h.y + Math.sin(h.bobPhase) * 5;
    const pulse = 1 + Math.sin(time * 6 + h.bobPhase) * 0.08;

    ctx.save();
    ctx.translate(h.x, cy);
    ctx.scale(pulse, pulse);

    // Aura luminosa de curación
    const isElixir = h.kind === 'elixir';
    const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, 26);
    grad.addColorStop(0, isElixir ? 'rgba(92, 240, 140, 0.72)' : 'rgba(255, 110, 150, 0.72)');
    grad.addColorStop(1, 'rgba(255, 110, 150, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    if (isElixir) {
      // Botiquín / Elixir Dorado (+50 HP)
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      this.roundRect(ctx, -13, -11, 26, 22, 6);
      ctx.fill();
      ctx.stroke();

      // Asa superior
      ctx.fillStyle = '#FFE066';
      this.roundRect(ctx, -6, -15, 12, 5, 2);
      ctx.fill();
      ctx.stroke();

      // Cruz esmeralda brillante
      ctx.fillStyle = '#2CC452';
      ctx.fillRect(-3, -7, 6, 14);
      ctx.fillRect(-7, -3, 14, 6);
    } else {
      // Corazón brillante estilo Nintendo (+25 HP)
      ctx.fillStyle = '#FF4769';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-16, 2, -16, -12, -7, -12);
      ctx.bezierCurveTo(-2, -12, 0, -7, 0, -5);
      ctx.bezierCurveTo(0, -7, 2, -12, 7, -12);
      ctx.bezierCurveTo(16, -12, 16, 2, 0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brillo especular
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.ellipse(-5.5, -5.5, 3.2, 2.0, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawHeroMiniHp(ctx, p, hp, maxHp, timer) {
    const cx = p.x + p.w / 2;
    const by = p.y - 22;
    const bw = 42;
    const bh = 7;
    const frac = Math.max(0, Math.min(1, hp / maxHp));
    ctx.save();
    ctx.globalAlpha = Math.min(1, timer * 1.4);
    ctx.fillStyle = '#2B1D14';
    this.roundRect(ctx, cx - bw / 2 - 1.5, by - 1.5, bw + 3, bh + 3, 4);
    ctx.fill();
    ctx.fillStyle = frac > 0.55 ? '#3AD15B' : (frac > 0.25 ? '#F5B82E' : '#FF4757');
    if (frac > 0) {
      this.roundRect(ctx, cx - bw / 2, by, Math.max(4, bw * frac), bh, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  drawDamageFlash(ctx, W, H, flash) {
    ctx.save();
    const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
    grad.addColorStop(0, 'rgba(255, 45, 70, 0)');
    grad.addColorStop(1, `rgba(255, 45, 70, ${Math.min(0.45, flash * 0.85)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  drawModeHud(ctx, game, W, H) {
    if (game.state === 'title') return;
    const x = 58;
    let y = 14;

    ctx.save();

    if (game.gameMode === 'survival') {
      const boxW = 216;
      const boxH = 38;
      // Tarjeta crema estilo diorama con barra de vida brillante
      ctx.fillStyle = 'rgba(255, 250, 236, 0.94)';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.4;
      this.roundRect(ctx, x, y, boxW, boxH, 13);
      ctx.fill();
      ctx.stroke();

      // Corazón pulsante
      const low = game.hp <= 30;
      const beat = 1 + Math.sin(game.time * (low ? 12 : 4.5)) * (low ? 0.14 : 0.06);
      ctx.save();
      ctx.translate(x + 21, y + boxH / 2 + 1);
      ctx.scale(beat, beat);
      ctx.fillStyle = low ? '#FF2E4D' : '#FF4769';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.bezierCurveTo(-12, 1, -12, -9, -5.2, -9);
      ctx.bezierCurveTo(-1.5, -9, 0, -5, 0, -3.5);
      ctx.bezierCurveTo(0, -5, 1.5, -9, 5.2, -9);
      ctx.bezierCurveTo(12, -9, 12, 1, 0, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Pista de la barra de vida
      const barX = x + 38;
      const barY = y + 10;
      const barW = boxW - 50;
      const barH = 18;
      ctx.fillStyle = '#3E2B22';
      this.roundRect(ctx, barX, barY, barW, barH, 8);
      ctx.fill();

      // Barra blanca de daño rezagado (animación suave)
      const dispFrac = Math.max(0, Math.min(1, game.displayHp / Math.max(1, game.maxHp)));
      if (dispFrac > 0) {
        ctx.fillStyle = '#FFE3A3';
        this.roundRect(ctx, barX + 2, barY + 2, Math.max(6, (barW - 4) * dispFrac), barH - 4, 6);
        ctx.fill();
      }

      // Barra real de vida con color dinámico (verde -> ámbar -> rojo)
      const hpFrac = Math.max(0, Math.min(1, game.hp / Math.max(1, game.maxHp)));
      if (hpFrac > 0) {
        const fillGrad = ctx.createLinearGradient(0, barY, 0, barY + barH);
        if (hpFrac > 0.55) {
          fillGrad.addColorStop(0, '#67E86E');
          fillGrad.addColorStop(1, '#26AD40');
        } else if (hpFrac > 0.25) {
          fillGrad.addColorStop(0, '#FFD859');
          fillGrad.addColorStop(1, '#E69119');
        } else {
          fillGrad.addColorStop(0, '#FF6B7B');
          fillGrad.addColorStop(1, '#D9263E');
        }
        ctx.fillStyle = fillGrad;
        this.roundRect(ctx, barX + 2, barY + 2, Math.max(6, (barW - 4) * hpFrac), barH - 4, 6);
        ctx.fill();

        // Brillo superior
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        this.roundRect(ctx, barX + 4, barY + 3, Math.max(4, (barW - 8) * hpFrac), 4, 3);
        ctx.fill();
      }

      // Texto HP centrado en la barra
      ctx.font = '900 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(43, 29, 20, 0.85)';
      ctx.lineWidth = 3;
      const hpLabel = `${Math.ceil(game.hp)} / ${game.maxHp} HP`;
      ctx.strokeText(hpLabel, barX + barW / 2, barY + barH / 2 + 0.5);
      ctx.fillText(hpLabel, barX + barW / 2, barY + barH / 2 + 0.5);

      y += boxH + 7;
    } else if (game.gameMode === 'hardcore') {
      const boxW = 182;
      const boxH = 32;
      ctx.fillStyle = 'rgba(48, 22, 30, 0.92)';
      ctx.strokeStyle = '#FF5C77';
      ctx.lineWidth = 2.2;
      this.roundRect(ctx, x, y, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 11.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFE4E8';
      ctx.fillText(`💀 EXTREMO · ${game.hp > 0 ? '❤️ 1/1' : '💔 0/1'}`, x + boxW / 2, y + boxH / 2 + 0.5);
      y += boxH + 7;
    }

    // Insignia compacta del Checkpoint activo (en todos los modos si > 0m, o siempre en Supervivencia/Extremo)
    const cpM = game.checkpoint ? game.checkpoint.meters : 0;
    if (cpM > 0 || game.hasHealthBar()) {
      const isRoom = game.isInMultiplayerRoom();
      const cpText = cpM > 0
        ? `🚩 CHECKPOINT: ${cpM}m${isRoom ? ' (SALA)' : ''}`
        : `🚩 CHECKPOINT: 0m`;
      ctx.font = '900 10.5px "Trebuchet MS", sans-serif';
      const pillW = Math.max(132, ctx.measureText(cpText).width + 20);
      ctx.fillStyle = cpM > 0 ? 'rgba(232, 255, 237, 0.94)' : 'rgba(255, 250, 236, 0.88)';
      ctx.strokeStyle = cpM > 0 ? '#1F8A30' : PALETTE.outline;
      ctx.lineWidth = 2;
      this.roundRect(ctx, x, y, pillW, 24, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cpM > 0 ? '#166534' : PALETTE.outline;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cpText, x + pillW / 2, y + 12.5);
    }

    ctx.restore();
  }

  drawRisingLava(ctx, lava, camTop, H, time) {
    const surfaceY = lava.y;
    const botY = camTop + H + 120;
    if (surfaceY > botY) return;

    const L = WORLD.wallThickness;
    const R = WORLD.width - WORLD.wallThickness;

    ctx.save();
    // Resplandor de calor encima de la superficie de la lava
    const heatGrad = ctx.createLinearGradient(0, surfaceY - 88, 0, surfaceY + 12);
    heatGrad.addColorStop(0, 'rgba(255, 100, 30, 0)');
    heatGrad.addColorStop(0.65, 'rgba(255, 92, 24, 0.28)');
    heatGrad.addColorStop(1, 'rgba(255, 180, 50, 0.65)');
    ctx.fillStyle = heatGrad;
    ctx.fillRect(L, surfaceY - 88, R - L, 100);

    // Cuerpo de lava ondulante
    ctx.beginPath();
    ctx.moveTo(L, botY);
    ctx.lineTo(L, surfaceY);
    const segs = 28;
    for (let i = 0; i <= segs; i++) {
      const px = L + ((R - L) * i) / segs;
      const wave = Math.sin(time * 4.5 + i * 0.65) * 6 + Math.cos(time * 7.2 - i * 1.1) * 3;
      ctx.lineTo(px, surfaceY + wave);
    }
    ctx.lineTo(R, botY);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(0, surfaceY, 0, surfaceY + 260);
    bodyGrad.addColorStop(0, '#FFAE2B');
    bodyGrad.addColorStop(0.12, '#FF5C1E');
    bodyGrad.addColorStop(0.45, '#D9261C');
    bodyGrad.addColorStop(1, '#7A0E12');
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Cresta brillante amarilla incandescente
    ctx.strokeStyle = '#FFF08A';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const px = L + ((R - L) * i) / segs;
      const wave = Math.sin(time * 4.5 + i * 0.65) * 6 + Math.cos(time * 7.2 - i * 1.1) * 3;
      if (i === 0) ctx.moveTo(px, surfaceY + wave);
      else ctx.lineTo(px, surfaceY + wave);
    }
    ctx.stroke();

    // Burbujas brillantes hirviendo dentro de la lava
    for (let b = 0; b < 9; b++) {
      const bx = L + 40 + ((b * 97 + Math.sin(time + b) * 28) % (R - L - 80));
      const cycle = (time * 0.9 + b * 0.37) % 1;
      const by = surfaceY + 18 + (1 - cycle) * 85;
      const br = 4 + Math.sin(cycle * Math.PI) * 7;
      ctx.fillStyle = `rgba(255, 232, 118, ${0.75 * (1 - cycle * 0.6)})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawEliminationPaceLine(ctx, elim, camTop, H, time) {
    const py = elim.paceY;
    if (py < camTop - 40 || py > camTop + H + 40) return;
    const L = WORLD.wallThickness;
    const R = WORLD.width - WORLD.wallThickness;
    const pulse = 0.72 + Math.sin(time * 7) * 0.25;

    ctx.save();
    ctx.strokeStyle = `rgba(255, 59, 92, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(L, py);
    ctx.lineTo(R, py);
    ctx.stroke();
    ctx.setLineDash([]);

    const label = `⏳ ZONA DE ELIMINACIÓN · ${elim.targetMeters}m`;
    ctx.font = '900 10.5px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(label).width + 20;
    ctx.fillStyle = '#FF3B5C';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    this.roundRect(ctx, R - tw - 12, py - 24, tw, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, R - tw / 2 - 12, py - 14);
    ctx.restore();
  }

  drawSpecialModeAlerts(ctx, game, W, H) {
    if (game.state !== 'playing') return;

    // 0. Conteo gigante sincronizado de salida: 3... 2... 1... ¡YA!
    if (game.startCountdown > 0 || game.startGoFlash > 0) {
      const isGo = game.startCountdown <= 0;
      const sec = Math.ceil(game.startCountdown);
      const frac = isGo ? game.startGoFlash : (game.startCountdown % 1);
      const scale = isGo ? (1 + (1 - frac) * 0.25) : (0.9 + frac * 0.35);
      const text = isGo ? '¡YA! 🚀' : String(sec);

      ctx.save();
      ctx.translate(W / 2, H * 0.44);
      ctx.scale(scale, scale);

      // Disco brillante estilo Nintendo-Mario Kart
      ctx.fillStyle = isGo ? '#2DC94F' : '#F5C23B';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, isGo ? 76 : 64, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = `900 ${isGo ? 44 : 62}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#5C3416';
      ctx.lineWidth = 6;
      ctx.strokeText(text, 0, 2);
      ctx.fillText(text, 0, 2);
      ctx.restore();

      if (!isGo) {
        this.drawCenterAlertPill(ctx, W, 86, '🏁 ¡PREPARADOS EN LA LÍNEA DE SALIDA! 🏁', '#2B5EA8', '#FFFFFF');
      }
      return;
    }

    // 1. Aviso de cuenta regresiva inicial de la Lava / Agua / Jefe / Tormenta (3..2..1)
    if (game.lava && game.lava.active && game.lava.graceTimer > 0) {
      const sec = Math.ceil(game.lava.graceTimer);
      this.drawCenterAlertPill(ctx, W, 86, `🌋 ¡LA LAVA SUBE EN ${sec}... ¡SUBE YA!`, '#FF5722', '#FFF3D6');
      return;
    }
    if (game.water && game.water.active && game.water.graceTimer > 0) {
      const sec = Math.ceil(game.water.graceTimer);
      this.drawCenterAlertPill(ctx, W, 86, `🌊 ¡INUNDACIÓN EN ${sec}... ¡TOMA ALTURA!`, '#1488D8', '#E8FBFF');
      return;
    }
    if (game.boss && game.boss.active && game.boss.graceTimer > 0) {
      const sec = Math.ceil(game.boss.graceTimer);
      this.drawCenterAlertPill(ctx, W, 86, `🐉 ¡EL LEVIATÁN DEL ABISMO DESPIERTA EN ${sec}!`, '#8E1C4A', '#FFE8F2');
      return;
    }
    if (game.storm && game.storm.active && game.storm.graceTimer > 0) {
      const sec = Math.ceil(game.storm.graceTimer);
      this.drawCenterAlertPill(ctx, W, 86, `🌪️ ¡TORMENTA TÓXICA EN ${sec}... ¡CORRE ARRIBA!`, '#5B7A18', '#F4FFD8');
      return;
    }

    // 2. En Modo Espectador la barra interactiva inferior (#spectator-bar) muestra los controles ◀/▶
    if (game.eliminated) {
      return;
    }

    // 2B. Alertas dinámicas de Oxígeno, Rugido del Jefe y Ráfagas de Tormenta!
    if (game.water && game.water.active && game.water.submerged && game.water.oxygen <= 42) {
      const oxy = Math.ceil(game.water.oxygen);
      const urgent = oxy <= 18;
      this.drawCenterAlertPill(
        ctx,
        W,
        88,
        `🫧 ¡OXÍGENO BAJO (${oxy}%)! ¡NADA ARRIBA O TOMA BURBUJAS!`,
        urgent ? '#D91438' : '#0E78C8',
        '#FFFFFF'
      );
    } else if (game.boss && game.boss.active && (game.boss.roarWarn > 0 || game.boss.surgeActive)) {
      const msg = game.boss.surgeActive
        ? '🐉🔥 ¡EMBESTIDA Y LLAMAS DEL LEVIATÁN! ¡ESQUIVA!'
        : `🐉⚠️ ¡EL JEFE VA A RUGIR EN ${game.boss.roarWarn.toFixed(1)}s!`;
      this.drawCenterAlertPill(ctx, W, 88, msg, game.boss.surgeActive ? '#C9184A' : '#7A2458', '#FFF0F6');
    } else if (game.storm && game.storm.active && (game.storm.gustWarn > 0 || game.storm.gustActive)) {
      const arrow = game.storm.gustDir > 0 ? '▶▶ DERECHA ▶▶' : '◀◀ IZQUIERDA ◀◀';
      const msg = game.storm.gustActive
        ? `💨 ¡VENDAVAL ACTIVO HACIA ${arrow}! (AGÁCHATE)`
        : `🌪️ ¡VIENTO HURACANADO (${arrow}) EN ${game.storm.gustWarn.toFixed(1)}s!`;
      this.drawCenterAlertPill(ctx, W, 88, msg, game.storm.gustActive ? '#B86E14' : '#6A7A18', '#FFFBE6');
    }

    // 3. Cuenta regresiva dramática en Modo ELIMINACIÓN cuando vas en último lugar!
    if (game.elim && game.elim.active) {
      if (game.elim.graceTimer > 0) {
        const sec = Math.ceil(game.elim.graceTimer);
        this.drawCenterAlertPill(ctx, W, 86, `⏳ ELIMINACIÓN ACTIVA EN ${sec}s · ¡TOMA VENTAJA!`, '#2B5EA8', '#EAF4FF');
      } else if (game.elim.inDanger) {
        const cd = game.elim.countdown.toFixed(1);
        const urgent = game.elim.countdown <= 3.5;
        const pulse = urgent ? (1 + Math.sin(game.time * 18) * 0.05) : 1;
        const msg = game.elim.targetName === 'RITMO'
          ? `⏳ ¡ALCANZA ${game.elim.targetMeters}m EN ${cd}s O SERÁS ELIMINADO!`
          : `⏳ ¡ÚLTIMO LUGAR! ALCANZA A ${game.elim.targetName.toUpperCase()} (${game.elim.targetMeters}m) EN ${cd}s`;
        ctx.save();
        ctx.translate(W / 2, 92);
        ctx.scale(pulse, pulse);
        ctx.translate(-W / 2, -92);
        this.drawCenterAlertPill(ctx, W, 92, msg, urgent ? '#D91438' : '#E64522', '#FFFFFF');
        ctx.restore();
      }
    }
  }

  drawCenterAlertPill(ctx, W, y, text, bg, fg) {
    ctx.save();
    ctx.font = '900 12.5px "Trebuchet MS", sans-serif';
    const padX = 20;
    const pillW = Math.min(W - 120, ctx.measureText(text).width + padX * 2);
    const pillH = 32;
    const x = (W - pillW) / 2;

    ctx.fillStyle = bg;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.5;
    this.roundRect(ctx, x, y, pillW, pillH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, y + pillH / 2 + 0.5, pillW - 16);
    ctx.restore();
  }

  /**
   * 🌊 MODO INUNDACIÓN / BUCEO: Agua cristalina ascendente, olas espumosas, burbujas de aire O₂
   * y medidor flotante de oxígeno junto al explorador cuando bucea!
   */
  drawRisingWater(ctx, water, game, camTop, H, time) {
    const surfaceY = water.y;
    const botY = camTop + H + 120;
    const L = WORLD.wallThickness;
    const R = WORLD.width - WORLD.wallThickness;

    if (surfaceY <= botY) {
      ctx.save();
      const topY = Math.max(camTop - 40, surfaceY);

      // Cuerpo de agua oceánica traslúcida
      ctx.beginPath();
      ctx.moveTo(L, botY);
      ctx.lineTo(L, surfaceY);
      const segs = 28;
      for (let i = 0; i <= segs; i++) {
        const px = L + ((R - L) * i) / segs;
        const wave = Math.sin(time * 3.8 + i * 0.6) * 5.5 + Math.cos(time * 5.6 - i * 0.95) * 2.5;
        ctx.lineTo(px, surfaceY + wave);
      }
      ctx.lineTo(R, botY);
      ctx.closePath();

      const wGrad = ctx.createLinearGradient(0, topY, 0, topY + 380);
      wGrad.addColorStop(0, 'rgba(42, 198, 255, 0.46)');
      wGrad.addColorStop(0.35, 'rgba(18, 138, 224, 0.56)');
      wGrad.addColorStop(1, 'rgba(10, 68, 148, 0.72)');
      ctx.fillStyle = wGrad;
      ctx.fill();

      // Cresta espumosa blanca/cian en la superficie
      ctx.strokeStyle = 'rgba(225, 252, 255, 0.92)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const px = L + ((R - L) * i) / segs;
        const wave = Math.sin(time * 3.8 + i * 0.6) * 5.5 + Math.cos(time * 5.6 - i * 0.95) * 2.5;
        if (i === 0) ctx.moveTo(px, surfaceY + wave);
        else ctx.lineTo(px, surfaceY + wave);
      }
      ctx.stroke();

      // Burbujas grandes de aire respirable (O₂)
      if (water.bubbles) {
        for (const bb of water.bubbles) {
          if (bb.y < camTop - 40 || bb.y > botY) continue;
          const bg = ctx.createRadialGradient(bb.x - 4, bb.y - 4, 2, bb.x, bb.y, bb.r);
          bg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          bg.addColorStop(0.55, 'rgba(145, 244, 255, 0.55)');
          bg.addColorStop(1, 'rgba(40, 195, 255, 0.85)');
          ctx.fillStyle = bg;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#0A4B78';
          ctx.font = '900 9px "Trebuchet MS", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('O₂', bb.x, bb.y + 0.5);
        }
      }
      ctx.restore();
    }

    // Mini barra flotante de Oxígeno sobre el héroe cuando está sumergido o recuperando aire
    if (!game.eliminated && (water.submerged || water.oxygen < water.maxOxygen - 0.5)) {
      const p = game.player;
      const bw = 48;
      const bh = 8;
      const bx = p.x + p.w / 2 - bw / 2;
      const by = p.y - 22;
      const frac = Math.max(0, Math.min(1, water.oxygen / Math.max(1, water.maxOxygen)));
      ctx.save();
      ctx.fillStyle = 'rgba(12, 34, 62, 0.88)';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      this.roundRect(ctx, bx, by, bw, bh, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = frac <= 0.25 ? '#FF4B6E' : '#3CE8FF';
      if (frac > 0) {
        this.roundRect(ctx, bx + 1.5, by + 1.5, (bw - 3) * frac, bh - 3, 3);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * 🐉 MODO PERSECUCIÓN DE JEFE: Colosal Leviatán / Dragón del Abismo ascendiendo desde abajo
   * con tentáculos acorazados laterales, cuernos, ojos incandescentes, fauces dentadas y bolas de fuego!
   */
  drawAbyssBoss(ctx, boss, camTop, H, time) {
    const L = WORLD.wallThickness;
    const R = WORLD.width - WORLD.wallThickness;
    const midX = (L + R) / 2;
    const jawY = boss.y;
    const botY = camTop + H + 160;

    // Esferas volcánicas escupidas por el Jefe
    if (boss.fireballs && boss.fireballs.length > 0) {
      ctx.save();
      for (const bf of boss.fireballs) {
        if (bf.y < camTop - 60 || bf.y > botY) continue;
        const fg = ctx.createRadialGradient(bf.x, bf.y, 2, bf.x, bf.y, bf.r * 1.35);
        fg.addColorStop(0, '#FFF8B8');
        fg.addColorStop(0.5, '#FF4D79');
        fg.addColorStop(1, 'rgba(158, 18, 84, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(bf.x, bf.y, bf.r * 1.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FF2E63';
        ctx.strokeStyle = '#3B0822';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(bf.x, bf.y, bf.r * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (jawY > botY + 60) return;

    ctx.save();
    // Niebla oscura abismal debajo del Jefe
    const abyssGrad = ctx.createLinearGradient(0, jawY - 70, 0, jawY + 260);
    abyssGrad.addColorStop(0, 'rgba(92, 16, 56, 0)');
    abyssGrad.addColorStop(0.32, 'rgba(110, 18, 68, 0.72)');
    abyssGrad.addColorStop(0.65, '#2E0B2C');
    abyssGrad.addColorStop(1, '#140418');
    ctx.fillStyle = abyssGrad;
    ctx.fillRect(L, jawY - 70, R - L, Math.max(280, botY - jawY + 90));

    // Tentáculos / espirales acorazadas a izquierda y derecha
    for (const side of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const baseX = midX + side * (175 + k * 125);
        const sway = Math.sin(time * 3.6 + k * 1.7 + side) * 26;
        ctx.strokeStyle = '#4E164B';
        ctx.lineWidth = 26 - k * 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(baseX, jawY + 180);
        ctx.quadraticCurveTo(baseX + sway, jawY + 60, baseX - sway * 0.7, jawY - 12 + k * 14);
        ctx.stroke();

        ctx.strokeStyle = '#FF3E78';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    }

    // Cabeza colosal del Dragón / Leviatán del Abismo en el centro
    const roarOpen = (boss.surgeActive ? 22 : (boss.roarWarn > 0 ? 14 + Math.sin(time * 24) * 5 : 5 + Math.sin(time * 4) * 3));
    const headW = 250;

    // Cuernos curvos laterales
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#2A0B28';
      ctx.strokeStyle = '#FF4D79';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(midX + side * 88, jawY + 28);
      ctx.quadraticCurveTo(midX + side * 168, jawY - 10, midX + side * 148, jawY - 54);
      ctx.quadraticCurveTo(midX + side * 116, jawY - 12, midX + side * 62, jawY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Cráneo / mandíbula superior acorazada
    const headGrad = ctx.createLinearGradient(0, jawY - 26, 0, jawY + 110);
    headGrad.addColorStop(0, '#6B1D5C');
    headGrad.addColorStop(0.5, '#3D0F3B');
    headGrad.addColorStop(1, '#1F0622');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#18031A';
    ctx.lineWidth = 4;
    this.roundRect(ctx, midX - headW / 2, jawY - 14 - roarOpen * 0.4, headW, 118, 34);
    ctx.fill();
    ctx.stroke();

    // Fauces incandescentes abiertas en el centro
    const mouthW = 176;
    const mouthH = 26 + roarOpen;
    const mouthY = jawY + 26;
    const mGrad = ctx.createRadialGradient(midX, mouthY + mouthH / 2, 6, midX, mouthY + mouthH / 2, mouthW * 0.6);
    mGrad.addColorStop(0, '#FFF59E');
    mGrad.addColorStop(0.45, '#FF3870');
    mGrad.addColorStop(1, '#5E0B2E');
    ctx.fillStyle = mGrad;
    this.roundRect(ctx, midX - mouthW / 2, mouthY, mouthW, mouthH, 12);
    ctx.fill();

    // Colmillos afilados superiores e inferiores
    ctx.fillStyle = '#FFF6E5';
    ctx.strokeStyle = '#2B0820';
    ctx.lineWidth = 2;
    const teeth = 7;
    for (let i = 0; i < teeth; i++) {
      const tx = midX - mouthW / 2 + 16 + (i * (mouthW - 32)) / (teeth - 1);
      ctx.beginPath();
      ctx.moveTo(tx - 7, mouthY);
      ctx.lineTo(tx, mouthY + 14);
      ctx.lineTo(tx + 7, mouthY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tx - 6, mouthY + mouthH);
      ctx.lineTo(tx, mouthY + mouthH - 12);
      ctx.lineTo(tx + 6, mouthY + mouthH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Ojos brillantes furiosos del Leviatán
    for (const side of [-1, 1]) {
      const ex = midX + side * 62;
      const ey = jawY + 8 - roarOpen * 0.3;
      ctx.fillStyle = boss.surgeActive || boss.roarWarn > 0 ? '#FFF36B' : '#FF4D79';
      ctx.beginPath();
      ctx.moveTo(ex - side * 24, ey - 4);
      ctx.quadraticCurveTo(ex, ey - 16, ex + side * 20, ey + 4);
      ctx.quadraticCurveTo(ex, ey + 12, ex - side * 24, ey - 4);
      ctx.fill();

      ctx.fillStyle = '#1F0418';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * 🌪️ MODO TORMENTA TÓXICA: Manto inferior de niebla ácida ascendente + oleada de visibilidad en pantalla!
   */
  drawStormToxicFloor(ctx, storm, camTop, H, time) {
    const surfaceY = storm.y;
    const botY = camTop + H + 120;
    if (surfaceY > botY) return;
    const L = WORLD.wallThickness;
    const R = WORLD.width - WORLD.wallThickness;

    ctx.save();
    const fGrad = ctx.createLinearGradient(0, surfaceY - 65, 0, surfaceY + 210);
    fGrad.addColorStop(0, 'rgba(168, 240, 50, 0)');
    fGrad.addColorStop(0.28, 'rgba(154, 224, 42, 0.45)');
    fGrad.addColorStop(0.6, 'rgba(84, 152, 24, 0.82)');
    fGrad.addColorStop(1, 'rgba(34, 72, 16, 0.95)');
    ctx.fillStyle = fGrad;
    ctx.fillRect(L, surfaceY - 65, R - L, Math.max(260, botY - surfaceY + 80));

    // Nubes burbujeantes tóxicas en la cresta
    for (let i = 0; i <= 14; i++) {
      const px = L + ((R - L) * i) / 14;
      const py = surfaceY + Math.sin(time * 3.2 + i * 0.9) * 9;
      ctx.fillStyle = 'rgba(196, 255, 92, 0.36)';
      ctx.beginPath();
      ctx.arc(px, py, 28 + (i % 3) * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawStormScreenOverlay(ctx, game, W, H, camLeft, camTop) {
    const storm = game.storm;
    const hz = Math.max(0.18, Math.min(0.86, storm.hazeIntensity || 0.45));
    const p = (game.eliminated && game.getSpectateTarget && game.getSpectateTarget()) || game.player;
    const px = (p.x + p.w / 2) - camLeft;
    const py = (p.y + p.h / 2) - camTop;

    ctx.save();
    // Velo de tormenta de arena/esporas que cierra el rango de visión alrededor del jugador por oleadas
    const visInner = 95 + (1 - hz) * 120;
    const visOuter = 235 + (1 - hz) * 260;
    const sg = ctx.createRadialGradient(px, py, visInner, px, py, visOuter);
    sg.addColorStop(0, 'rgba(176, 148, 64, 0.04)');
    sg.addColorStop(0.55, `rgba(156, 132, 52, ${(hz * 0.55).toFixed(3)})`);
    sg.addColorStop(1, `rgba(112, 96, 36, ${(hz * 0.88).toFixed(3)})`);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);

    // Ráfagas de partículas de arena y esporas cruzando la pantalla
    const windDir = storm.gustActive ? storm.gustDir : (storm.gustDir || 1);
    const speedMult = storm.gustActive ? 780 : 280;
    ctx.strokeStyle = storm.gustActive ? 'rgba(255, 240, 175, 0.58)' : 'rgba(220, 238, 130, 0.32)';
    ctx.lineWidth = storm.gustActive ? 2.4 : 1.6;
    for (let i = 0; i < 26; i++) {
      const seed = i * 137.5;
      const sx = (((seed + game.time * speedMult * windDir) % (W + 120)) + (W + 120)) % (W + 120) - 60;
      const sy = ((seed * 3.1 + game.time * 55) % (H + 40)) - 20;
      const len = storm.gustActive ? 38 : 16;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + windDir * len, sy + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * 💩 Manchas viscosas de barro en la pantalla del jugador (duran 3 segundos y escurren!)
   */
  drawMudSplats(ctx, game, W, H) {
    const fade = Math.min(1, game.mudTimer / 0.75);
    ctx.save();
    ctx.globalAlpha = 0.88 * fade;

    for (let idx = 0; idx < game.mudSplats.length; idx++) {
      const sp = game.mudSplats[idx];
      const cx = sp.nx * W;
      const cy = sp.ny * H + (sp.drip || 0);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(sp.rot || 0);

      ctx.fillStyle = '#5C3314';
      ctx.strokeStyle = '#381D0A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, sp.rx, sp.ry, 0, 0, Math.PI * 2);
      ctx.ellipse(-sp.rx * 0.55, sp.ry * 0.25, sp.rx * 0.48, sp.ry * 0.44, -0.3, 0, Math.PI * 2);
      ctx.ellipse(sp.rx * 0.52, -sp.ry * 0.22, sp.rx * 0.44, sp.ry * 0.40, 0.4, 0, Math.PI * 2);
      ctx.ellipse(sp.rx * 0.15, sp.ry * 0.65, sp.rx * 0.36, sp.ry * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Gotas escurriendo hacia abajo
      ctx.fillStyle = '#5C3314';
      const dripLen = 18 + (sp.drip || 0) * 0.85;
      this.roundRect(ctx, -12, sp.ry * 0.55, 11, dripLen, 5.5);
      ctx.fill();
      this.roundRect(ctx, 22, sp.ry * 0.45, 9, dripLen * 0.75, 4.5);
      ctx.fill();

      // Brillo húmedo viscoso
      ctx.fillStyle = 'rgba(186, 124, 72, 0.48)';
      ctx.beginPath();
      ctx.ellipse(-sp.rx * 0.28, -sp.ry * 0.3, sp.rx * 0.36, sp.ry * 0.18, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Personaje Modular Completo en 5 Capas con Cel-Shading (V3):
   * - Cada Skin es un TRAJE COMPLETO con cabeza/casco, pecho y espalda propios!
   * - Equipar Casco, Camisa, Mochila o Botas en la Tienda modifica esa capa exacta sobre cualquier Skin
   *   (y elegir "Ninguno/Default" devuelve la pieza original de la Skin).
   */
  drawHero(ctx, p, time, nightFactor = 0, flyMode = false, skinId = 'classic', remoteName = null, hatId = 'none', bootsId = 'classic', shirtId = 'none', backpackId = 'none') {
    const skin = getSkinById(skinId);
    const bootsObj = getBootsById(bootsId);
    ctx.save();

    if (remoteName) {
      ctx.globalAlpha = 0.92;
    } else if (p.invulnTimer > 0 && Math.floor(time * 20) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    } else if (skin.style === 'ghost_phantom') {
      ctx.globalAlpha = 0.88 + Math.sin(time * 5) * 0.08;
    }

    const footX = p.x + p.w / 2;
    const footY = p.y + p.h;
    ctx.translate(footX, footY);
    ctx.scale(p.scaleX || 1, p.scaleY || 1);

    let tilt = 0;
    if (p.stunTimer > 0) {
      tilt = Math.sin(time * 28) * 0.25;
    } else if (!p.grounded) {
      tilt = Math.max(-0.18, Math.min(0.18, p.vx * 0.0005));
    } else {
      tilt = p.vx * 0.00032;
    }
    ctx.rotate(tilt);

    const f = p.facing || 1;
    const cb = Math.max(0, Math.min(1, p.crouchBlend || (p.crouching ? 1 : 0)));
    const isCrouch = cb > 0.35;
    const isRunning = p.grounded && Math.abs(p.vx || 0) > 15;
    const runPhase = p.runCycle || 0;

    const waddle = (p.grounded && cb > 0.5 && Math.abs(p.vx) > 10) ? Math.sin(runPhase * 1.4) * 2.2 : 0;
    const runBob = (isRunning && !isCrouch) ? Math.abs(Math.sin(runPhase)) * 1.4 : 0;
    const ghostHover = skin.style === 'ghost_phantom' ? Math.sin(time * 5) * 2.2 : 0;
    const bodyDrop = cb * 18.5 + Math.abs(waddle) * 0.45 - runBob * 0.5 + ghostHover;
    const headLean = f * cb * 3.2;

    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.15;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Sombra ovalada suave en el suelo
    if (p.grounded) {
      ctx.fillStyle = skin.style === 'ghost_phantom' ? 'rgba(77, 255, 224, 0.25)' : 'rgba(54, 34, 18, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 0.5, 13.5 + cb * 6, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (flyMode) {
      const flap = Math.sin(time * 24) * 0.48;
      ctx.save();
      ctx.translate(0, -21);
      ctx.fillStyle = '#E8FCFF';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * 12, 0);
        ctx.rotate(s * (0.25 - flap));
        ctx.beginPath();
        ctx.ellipse(s * 9, 0, 12, 6, s * 0.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // CAPA 1: ESPALDA / MOCHILA / ALAS / JETPACK / ESCUDO (Mochila de Tienda o nativa de la Skin)
    this.drawHeroBackLayer(ctx, p, skin, backpackId || 'none', time, f, cb, bodyDrop);

    // MANITA TRASERA
    const armSwing = isRunning ? Math.sin(runPhase) * 6.5 : Math.sin(time * 2.8) * 1.1;
    this.drawHeroHand(ctx, p, skin, shirtId || 'none', f, cb, bodyDrop, waddle, armSwing, true);

    // CAPA 2: BOTAS CON SILUETAS ÚNICAS Y FX ANIMADOS
    this.drawHeroBootsLayer(ctx, p, skin, bootsObj, time, f, cb, runPhase);

    // CAPA 3: TORSO / TRAJE COMPLETO DE SKIN O CAMISA DE TIENDA
    this.drawHeroTorsoLayer(ctx, p, skin, shirtId || 'none', time, f, cb, bodyDrop);

    // MANITA DELANTERA
    this.drawHeroHand(ctx, p, skin, shirtId || 'none', f, cb, bodyDrop, waddle, armSwing, false);

    // CAPA 4 y 5: CABEZA / ROSTRO / CASCO COMPLETO DE SKIN + ACCESORIO DE TIENDA
    this.drawHeroHeadLayer(ctx, p, skin, time, nightFactor, f, cb, isCrouch, bodyDrop, headLean, waddle, hatId || 'none');

    // === EFECTOS VISUALES DE ESTADO SOBRE EL EXPLORADOR ===
    if (p.stickyTimer > 0) {
      ctx.fillStyle = 'rgba(245, 184, 46, 0.88)';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -2, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    if (p.freezeTimer > 0) {
      ctx.fillStyle = 'rgba(130, 236, 255, 0.45)';
      ctx.strokeStyle = '#E8FDFF';
      ctx.lineWidth = 2.6;
      this.roundRect(ctx, -22, -55, 44, 57, 8);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -48); ctx.lineTo(-4, -38);
      ctx.moveTo(6, -18); ctx.lineTo(14, -10);
      ctx.stroke();
    }
    if (p.bubbleTimer > 0) {
      const bGrad = ctx.createRadialGradient(-10, -35, 4, 0, -25, 35);
      bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      bGrad.addColorStop(0.65, 'rgba(255, 168, 240, 0.28)');
      bGrad.addColorStop(1, 'rgba(110, 235, 255, 0.55)');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#FFB8F0';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -25, 35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(-12, -39, 8, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    }
    if (p.confuseTimer > 0) {
      for (let k = 0; k < 3; k++) {
        const a = time * 6 + (k * Math.PI * 2) / 3;
        const sx = Math.cos(a) * 16;
        const sy = -61 + Math.sin(a) * 5;
        ctx.fillStyle = k % 2 === 0 ? '#D9A8FF' : '#FFE46B';
        ctx.beginPath(); ctx.arc(sx, sy, 3.6, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (remoteName) {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
      const nw = ctx.measureText(remoteName).width + 14;
      ctx.fillStyle = 'rgba(255, 253, 244, 0.94)';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.6;
      this.roundRect(ctx, -nw / 2, -78, nw, 18, 9);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.outline;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(remoteName, 0, -68.5);
      ctx.restore();
    }

    if (p.emote && p.emoteTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.emoteTimer * 1.8);
      const ey = (remoteName ? -100 : -82) + Math.sin(time * 8) * 3;
      ctx.fillStyle = '#FFFDF4';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, ey, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = '16px "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.emote, 0, ey + 1);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * CAPA 1: Mochilas de Tienda (14 diseños) o Espalda nativa según Skin completa!
   */
  drawHeroBackLayer(ctx, p, skin, backpackId, time, f, cb, bodyDrop) {
    const st = skin.style || 'classic';
    ctx.save();
    ctx.translate(-f * (11.5 + cb * 1.8), -18.5 + bodyDrop * 0.72);
    ctx.rotate(f * cb * 0.32);
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;

    const px = f > 0 ? -9 : -2.5;
    const ph = 15.5 - cb * 3.5;

    // Resolver qué diseño de espalda dibujar (Mochila de Tienda tiene prioridad si != 'none')
    let mode = backpackId && backpackId !== 'none' ? backpackId : null;
    if (!mode) {
      if (st === 'astronaut' || st === 'robot' || st === 'cyber_hunter') mode = 'skin_jetpack';
      else if (st === 'galactic') mode = 'galaxy_portal';
      else if (st === 'angel' || st === 'phoenix' || st === 'emperor') mode = 'skin_wings';
      else if (st === 'volcano' || st === 'dragon') mode = 'skin_magma';
      else if (st === 'santa' || st === 'reindeer' || st === 'snowman' || st === 'xmas_elf' || st === 'gingerbread') mode = 'xmas_sack';
      else if (st === 'vampire') mode = 'bat_wings';
      else if (st === 'pumpkin_king') mode = 'pumpkin_pack';
      else if (st === 'ghost_phantom') mode = 'ghost_cloak';
      else if (st === 'forest_hero') mode = 'hero_shield';
      else if (st === 'cosmic' || st === 'knight' || st === 'samurai' || st === 'pharaoh' || st === 'pirate' || st === 'ninja' || st === 'magic_student' || st === 'saber_knight') mode = 'skin_cape';
      else mode = 'explorer_pack';
    }

    if (mode === 'jetpack_turbo' || mode === 'skin_jetpack') {
      const isTurbo = mode === 'jetpack_turbo';
      const bodyCol = isTurbo ? '#DCE6F2' : skin.pack;
      const accentCol = isTurbo ? '#FF5A2B' : skin.goggles;
      // Tanque doble con aleta lateral
      ctx.fillStyle = bodyCol;
      this.roundRect(ctx, px, -9.5, 11.5, ph + 1, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      this.roundRect(ctx, px + 1.5, -8, 3.2, ph - 3, 1.5); ctx.fill();
      ctx.fillStyle = accentCol;
      ctx.fillRect(px + 1.2, -3.5, 9, 3.2);
      // Boquilla inferior
      ctx.fillStyle = '#334155';
      this.roundRect(ctx, px + 1.5, -8.5 + ph, 8.5, 4, 1.5);
      ctx.fill(); ctx.stroke();
      // Llama propulsora (siempre encendida en Turbo, o en el aire para skins)
      if (!p.grounded || isTurbo) {
        const flame = (!p.grounded ? 9.5 : 4.5) + Math.sin(time * 38) * 3;
        ctx.fillStyle = (st === 'galactic' || st === 'cosmic') && !isTurbo ? '#FF6CE0' : '#38E8FF';
        ctx.beginPath();
        ctx.moveTo(px + 2.5, -5 + ph); ctx.lineTo(px + 5.7, -4 + ph + flame); ctx.lineTo(px + 9, -5 + ph);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFFDF0';
        ctx.beginPath();
        ctx.moveTo(px + 4, -5 + ph); ctx.lineTo(px + 5.7, -4.5 + ph + flame * 0.55); ctx.lineTo(px + 7.4, -5 + ph);
        ctx.closePath(); ctx.fill();
      }
    } else if (mode === 'angel_wings' || mode === 'dragon_wings' || mode === 'bat_wings' || mode === 'skin_wings') {
      const flap = Math.sin(time * (p.grounded ? 6.5 : 18)) * 0.28;
      ctx.save();
      ctx.rotate(-f * (0.24 + flap));
      if (mode === 'bat_wings' || mode === 'dragon_wings') {
        const isDrag = mode === 'dragon_wings';
        ctx.fillStyle = isDrag ? '#C92632' : '#2D1B4E';
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.lineTo(-f * 15, -16);
        ctx.lineTo(-f * 20, -4);
        ctx.quadraticCurveTo(-f * 15, 0, -f * 16, 7);
        ctx.quadraticCurveTo(-f * 9, 3, -f * 8, 9);
        ctx.quadraticCurveTo(-f * 4, 5, 0, 5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Nervadura interna brillante
        ctx.strokeStyle = isDrag ? '#FFAE38' : '#C06CFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-f * 2, -2); ctx.lineTo(-f * 14, -12);
        ctx.moveTo(-f * 2, 0); ctx.lineTo(-f * 15, -2);
        ctx.stroke();
      } else {
        const isPhoenix = mode === 'skin_wings' && st === 'phoenix';
        const isEmp = mode === 'skin_wings' && st === 'emperor';
        ctx.fillStyle = isPhoenix ? '#FF6B2B' : (isEmp ? '#FFF2B2' : '#FFFFFF');
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(-f * 16, -17, -f * 21, -4);
        ctx.quadraticCurveTo(-f * 15, 2, -f * 17, 7);
        ctx.quadraticCurveTo(-f * 9, 10, 0, 5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = isPhoenix ? '#FFE45E' : (isEmp ? '#FF52B8' : '#FFE875');
        ctx.beginPath();
        ctx.ellipse(-f * 10, -4, 6.2, 2.6, f * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (mode === 'skin_magma') {
      ctx.fillStyle = '#361E22';
      this.roundRect(ctx, px, -7.5, 11.5, ph, 4);
      ctx.fill(); ctx.stroke();
      const pulse = 0.72 + Math.sin(time * 9) * 0.28;
      ctx.fillStyle = `rgba(255, 115, 36, ${pulse})`;
      ctx.beginPath(); ctx.arc(px + 5.7, -0.5, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFE866';
      ctx.beginPath(); ctx.arc(px + 5.7, -0.5, 1.8, 0, Math.PI * 2); ctx.fill();
      const fRise = Math.sin(time * 14) * 2;
      ctx.fillStyle = '#FF7B29';
      ctx.beginPath();
      ctx.moveTo(px + 2, -7.5); ctx.quadraticCurveTo(px + 5.7, -16 + fRise, px + 9.5, -7.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (mode === 'xmas_sack') {
      ctx.fillStyle = '#C92638';
      this.roundRect(ctx, px, -8, 12, ph, 5.5);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD54F';
      ctx.fillRect(px + 1, -3.5, 10, 3);
      // Bastón de caramelo asomando del saco!
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(px + 6, -8); ctx.lineTo(px + 6, -15);
      ctx.arc(px + 8.5, -15, 2.5, Math.PI, 0, false);
      ctx.stroke();
      ctx.strokeStyle = '#E62234';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([2, 2]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (mode === 'xmas_wreath') {
      ctx.fillStyle = '#22A846';
      ctx.beginPath(); ctx.arc(px + 5.5, -1, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#146E2E';
      ctx.beginPath(); ctx.arc(px + 5.5, -1, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Moño rojo y esferas
      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.arc(px + 5.5, -8.5, 3, 0, Math.PI * 2);
      ctx.arc(px + 1, 2, 1.8, 0, Math.PI * 2);
      ctx.arc(px + 10, 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE047';
      ctx.beginPath(); ctx.arc(px + 5.5, 5.5, 1.8, 0, Math.PI * 2); ctx.fill();
    } else if (mode === 'pumpkin_pack') {
      ctx.fillStyle = '#FF7B1C';
      ctx.beginPath(); ctx.ellipse(px + 5.5, -0.5, 7.5, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Tallo verde
      ctx.fillStyle = '#2ECC5B';
      this.roundRect(ctx, px + 4, -9.5, 3, 3.5, 1); ctx.fill(); ctx.stroke();
      // Carita luminosa de calabaza!
      ctx.fillStyle = '#FFF066';
      ctx.beginPath();
      ctx.arc(px + 3.2, -1.5, 1.5, 0, Math.PI * 2);
      ctx.arc(px + 7.8, -1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px + 3, 1.5, 5, 1.6);
    } else if (mode === 'hero_shield') {
      // Escudo Legendario azul y dorado colgado en la espalda 🛡️
      ctx.fillStyle = '#2663D9';
      ctx.beginPath();
      ctx.moveTo(px, -9); ctx.lineTo(px + 11, -9); ctx.lineTo(px + 11, 1);
      ctx.quadraticCurveTo(px + 5.5, 8.5, px, 1);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFD54F';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, -7, 7, 7);
      // Triángulo dorado central
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath();
      ctx.moveTo(px + 5.5, -5.5); ctx.lineTo(px + 8.5, -0.5); ctx.lineTo(px + 2.5, -0.5);
      ctx.closePath(); ctx.fill();
    } else if (mode === 'katana_pack') {
      // Espadas Gemelas cruzadas con empuñadura roja ⚔️
      ctx.strokeStyle = '#DCE6F2';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(px - 2, -16); ctx.lineTo(px + 11, 7);
      ctx.moveTo(px + 12, -15); ctx.lineTo(px - 1, 7);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px - 2, -16); ctx.lineTo(px + 11, 7);
      ctx.moveTo(px + 12, -15); ctx.lineTo(px - 1, 7);
      ctx.stroke();
      // Empuñaduras rojas + guardas doradas
      ctx.fillStyle = '#E63946';
      ctx.beginPath(); ctx.arc(px - 2, -16, 2.5, 0, Math.PI * 2); ctx.arc(px + 12, -15, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFD54F';
      ctx.fillRect(px - 2.5, -12, 5, 2.2);
      ctx.fillRect(px + 8, -11.5, 5, 2.2);
    } else if (mode === 'proton_pack') {
      // Mochila Cazafantasmas con bobina circular y luces neón ⚡
      ctx.fillStyle = '#3C4654';
      this.roundRect(ctx, px - 1, -9, 12.5, ph + 1, 3.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF5A2B';
      ctx.beginPath(); ctx.arc(px + 5.2, 1.5, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const blink = Math.floor(time * 8) % 2 === 0;
      ctx.fillStyle = blink ? '#38E8FF' : '#FFE047';
      ctx.beginPath(); ctx.arc(px + 5.2, 1.5, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFE047';
      ctx.fillRect(px + 1.5, -6.5, 7.5, 2.2);
    } else if (mode === 'galaxy_portal') {
      // Aro Galáctico giratorio detrás de la espalda 🌌
      ctx.save();
      ctx.translate(-f * 4, -2);
      ctx.rotate(time * 2.4);
      ctx.strokeStyle = '#4DFFE0';
      ctx.shadowColor = '#4DFFE0';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#1E104D';
      ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FF5CE0';
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (mode === 'ghost_cloak' || mode === 'skin_cape') {
      const sway = (p.antennaAngle || 0) * 0.6 + Math.sin(time * 7) * 0.1;
      ctx.save();
      ctx.translate(f * 3, -5);
      ctx.rotate(sway - f * (0.14 + cb * 0.35));
      ctx.fillStyle = mode === 'ghost_cloak' ? 'rgba(153, 240, 255, 0.85)' : skin.scarf;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-f * 10, 6, -f * 11, 17 - cb * 4);
      ctx.lineTo(-f * 2, 18 - cb * 4);
      ctx.quadraticCurveTo(-f * 2, 8, f * 2, 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = mode === 'ghost_cloak' ? '#FFFFFF' : (skin.gogglesFrame || '#FFD54F');
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-f * 10.5, 15.5 - cb * 4); ctx.lineTo(-f * 2.5, 16.5 - cb * 4);
      ctx.stroke();
      ctx.restore();
    } else if (mode === 'school_bag') {
      ctx.fillStyle = '#D93848';
      this.roundRect(ctx, px, -8.5, 11, ph, 4.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#B52230';
      this.roundRect(ctx, px + 1.2, -1, 8.6, 6.5, 2.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath(); ctx.arc(px + 5.5, -4.5, 2.2, 0, Math.PI * 2); ctx.fill();
    } else {
      // Mochila Explorador clásica con saco enrollado arriba + hebilla dorada!
      ctx.fillStyle = '#F5DF98';
      this.roundRect(ctx, px - 0.5, -13.2, 12.2, 6, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#9C7338';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(f > 0 ? px + 2 : px + 9.2, -10.2, 1.7, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2;
      ctx.fillStyle = backpackId === 'explorer_pack' ? '#8E4F20' : skin.pack;
      this.roundRect(ctx, px, -7.5, 11.2, ph, 4); ctx.fill();
      ctx.fillStyle = 'rgba(30, 14, 5, 0.22)';
      this.roundRect(ctx, px + 1, -7.5 + ph * 0.56, 9.2, ph * 0.38, 2.5); ctx.fill();
      this.roundRect(ctx, px, -7.5, 11.2, ph, 4); ctx.stroke();
      ctx.fillStyle = '#FFD54F';
      ctx.lineWidth = 1.3;
      this.roundRect(ctx, px + 3.6, -3.5, 4, 3.4, 1); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * CAPA 2: Botas Completamente Rediseñadas (15 siluetas, punteras, suelas y FX distintos!)
   */
  drawHeroBootsLayer(ctx, p, skin, bootsObj, time, f, cb, runPhase) {
    const stride = p.grounded ? Math.sin(runPhase) * (5.8 - cb * 3.0) : (p.vy < 0 ? -4.2 : 4.2);
    const bootH = 10.8 - cb * 3.2;
    const bootSpread = cb * 3.2;
    const fx = (bootsObj && bootsObj.fx) ? bootsObj.fx : null;
    const bootColor = (bootsObj && bootsObj.color) ? bootsObj.color : skin.boots;
    const bx1 = -10.8 - bootSpread - stride * 0.62;
    const bx2 = 0.6 + bootSpread * 0.6 + stride * 0.62;
    const bw = 10.8 + cb * 1.4;

    const drawStyledBoot = (bx, footDir, tiltAngle) => {
      ctx.save();
      ctx.translate(bx + bw / 2, -bootH / 2);
      ctx.rotate(tiltAngle);
      const lx = -bw / 2;
      const ly = -bootH / 2;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.05;

      if (fx === 'elf_curl' || fx === 'witch_curl') {
        // Silueta con PUNTERA RIZADA hacia arriba (Elfo con cascabel / Bruja puntiaguda!)
        const isElf = fx === 'elf_curl';
        ctx.fillStyle = bootColor;
        ctx.beginPath();
        ctx.moveTo(lx + 1, ly);
        ctx.lineTo(lx + bw - 1, ly);
        ctx.lineTo(lx + bw - 1, ly + bootH - 3);
        ctx.quadraticCurveTo(lx + bw + footDir * 5.5, ly + bootH - 1.5, lx + bw * 0.5 + footDir * 9, ly + bootH - 6.5);
        ctx.quadraticCurveTo(lx + bw * 0.5 + footDir * 5.5, ly + bootH + 0.8, lx + 1, ly + bootH);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Puño festoneado rojo (Elfo) o hebilla verde neón (Bruja)
        if (isElf) {
          ctx.fillStyle = '#E63946';
          ctx.fillRect(lx + 0.5, ly, bw - 1, 3.5);
          ctx.fillStyle = '#FFD54F';
          ctx.beginPath();
          ctx.arc(lx + bw * 0.5 + footDir * 9, ly + bootH - 6.5, 2.3, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        } else {
          ctx.fillStyle = '#4EFF96';
          this.roundRect(ctx, lx + 2.5, ly + 2.5, 5, 3.6, 1); ctx.fill(); ctx.stroke();
        }
      } else if (fx === 'sneaker') {
        // TENIS TURBO ROJOS DEPORTIVOS con suela blanca gruesa, raya lateral y hebilla dorada!
        ctx.fillStyle = '#E62234';
        this.roundRect(ctx, lx - 0.5, ly + 1.5, bw + 1.4, bootH - 1.5, 4.5);
        ctx.fill();
        // Suela blanca deportiva gruesa
        ctx.fillStyle = '#FFFFFF';
        this.roundRect(ctx, lx - 0.5, ly + bootH - 3.6, bw + 1.4, 3.6, 1.8);
        ctx.fill();
        // Raya blanca central + hebilla dorada lateral
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(lx + 3.2, ly + 1.8, 3.6, bootH - 5.4);
        ctx.fillStyle = '#FFE047';
        ctx.fillRect(lx + (footDir > 0 ? bw - 3.2 : 1), ly + 3.2, 2.8, 2.8);
        this.roundRect(ctx, lx - 0.5, ly + 1.5, bw + 1.4, bootH - 1.5, 4.5);
        ctx.stroke();
      } else if (fx === 'prism') {
        // BOTAS DE CRISTAL DIAMANTE con forma poligonal facetada!
        ctx.fillStyle = '#5CEBFF';
        ctx.beginPath();
        ctx.moveTo(lx + 1, ly); ctx.lineTo(lx + bw - 1, ly);
        ctx.lineTo(lx + bw + 1.5, ly + bootH - 2.5);
        ctx.lineTo(lx + bw - 1, ly + bootH);
        ctx.lineTo(lx + 1, ly + bootH);
        ctx.lineTo(lx - 1, ly + bootH - 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.moveTo(lx + 2, ly + 1); ctx.lineTo(lx + bw * 0.6, ly + 1);
        ctx.lineTo(lx + bw * 0.4, ly + bootH - 2); ctx.lineTo(lx + 1, ly + bootH - 2);
        ctx.closePath(); ctx.fill();
        ctx.stroke();
      } else if (fx === 'mecha') {
        // GREBAS CIBERNÉTICAS ACORAZADAS con rodillera angular y luz neón!
        ctx.fillStyle = '#4B5E78';
        this.roundRect(ctx, lx - 0.6, ly - 1.5, bw + 1.2, bootH + 1.5, 2.5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8FA6C4';
        ctx.fillRect(lx + 1, ly - 0.5, bw - 2, 3.5);
        ctx.fillStyle = '#38E8FF';
        ctx.fillRect(lx + 2.2, ly + 4.2, bw - 4.4, 2.2);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(lx, ly + bootH - 2.8, bw, 2.8);
      } else {
        // Base cel-shaded robusta con suela marcada
        ctx.fillStyle = bootColor;
        this.roundRect(ctx, lx, ly, bw, bootH, 4.2);
        ctx.fill();
        ctx.fillStyle = 'rgba(26, 16, 12, 0.44)';
        this.roundRect(ctx, lx + 0.6, ly + bootH - 3.3, bw - 1.2, 2.9, 1.4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.ellipse(footDir * 1.8, ly + bootH * 0.48, 2.5, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
        this.roundRect(ctx, lx, ly, bw, bootH, 4.2);
        ctx.stroke();

        // Detalles propios según tipo de bota
        if (fx === 'laces') {
          ctx.fillStyle = '#E6B85C';
          ctx.fillRect(lx + 1, ly + 0.8, bw - 2, 2.6);
          ctx.strokeStyle = '#FFE89E';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(lx + 3, ly + 4.4); ctx.lineTo(lx + bw - 3, ly + 4.4);
          ctx.moveTo(lx + 3, ly + 6.8); ctx.lineTo(lx + bw - 3, ly + 6.8);
          ctx.stroke();
        } else if (fx === 'frost' || fx === 'gold_buckle') {
          // Puño mullido de peluche blanco esponjoso (bolitas de nieve/Santa!)
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = PALETTE.outline;
          ctx.lineWidth = 1.3;
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.arc(lx + 2.2 + k * 3.2, ly + 1.5, 2.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
          if (fx === 'gold_buckle') {
            ctx.fillStyle = '#FFD54F';
            this.roundRect(ctx, lx + 2.6, ly + 4.8, 5.2, 3.4, 0.9);
            ctx.fill(); ctx.stroke();
          }
        } else if (fx === 'bones') {
          ctx.fillStyle = '#F4F7FC';
          ctx.fillRect(lx + 2, ly + 2.2, bw - 4, 2);
          ctx.fillRect(lx + 2, ly + 5.2, bw - 4, 2);
        } else if (fx === 'flame') {
          // Grietas de lava brillante sobre la bota volcánica!
          ctx.strokeStyle = '#FF7B29';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(lx + 2, ly + 3); ctx.lineTo(lx + 5.5, ly + 6); ctx.lineTo(lx + 9, ly + 4);
          ctx.stroke();
        } else if (bootsObj && bootsObj.trim) {
          ctx.fillStyle = bootsObj.trim;
          this.roundRect(ctx, lx + 0.6, ly + 0.6, bw - 1.2, 3.2, 1.4);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const bootTilt = p.grounded ? Math.sin(runPhase) * 0.12 : (p.vy < 0 ? f * 0.14 : -f * 0.12);
    drawStyledBoot(bx1, f, -bootTilt);
    drawStyledBoot(bx2, f, bootTilt);

    // Efectos externos animados de las botas (alitas, propulsores, rayos, aros cósmicos!)
    if (fx) {
      ctx.save();
      if (fx === 'wings') {
        const wFlap = Math.sin(time * 18) * 3.4;
        ctx.fillStyle = '#FFFDF0';
        ctx.strokeStyle = '#C98A12';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx1 + 1, -bootH + 4);
        ctx.lineTo(bx1 - 10.5, -bootH - 4 + wFlap);
        ctx.lineTo(bx1 - 7.5, -bootH + 3 + wFlap * 0.5);
        ctx.lineTo(bx1 - 9.5, -bootH + 7 + wFlap * 0.4);
        ctx.lineTo(bx1 + 1, -bootH + 8);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx2 + bw - 1, -bootH + 4);
        ctx.lineTo(bx2 + bw + 10.5, -bootH - 4 + wFlap);
        ctx.lineTo(bx2 + bw + 7.5, -bootH + 3 + wFlap * 0.5);
        ctx.lineTo(bx2 + bw + 9.5, -bootH + 7 + wFlap * 0.4);
        ctx.lineTo(bx2 + bw - 1, -bootH + 8);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (fx === 'spark') {
        // Aletas doradas en forma de rayo a los lados + destello eléctrico!
        ctx.fillStyle = '#FFE047';
        ctx.strokeStyle = PALETTE.outline;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bx1 + 1, -bootH + 3); ctx.lineTo(bx1 - 8, -bootH - 2); ctx.lineTo(bx1 - 3, -bootH + 5); ctx.lineTo(bx1 - 7, -bootH + 8); ctx.lineTo(bx1 + 1, -bootH + 7);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx2 + bw - 1, -bootH + 3); ctx.lineTo(bx2 + bw + 8, -bootH - 2); ctx.lineTo(bx2 + bw + 3, -bootH + 5); ctx.lineTo(bx2 + bw + 7, -bootH + 8); ctx.lineTo(bx2 + bw - 1, -bootH + 7);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (fx === 'jet') {
        const flameH = (!p.grounded ? 10 : 4.2) + Math.sin(time * 36) * 2.8;
        ctx.fillStyle = '#38E8FF';
        ctx.beginPath();
        ctx.moveTo(bx1 + 2, 0); ctx.lineTo(bx1 + bw / 2, flameH); ctx.lineTo(bx1 + bw - 2, 0);
        ctx.moveTo(bx2 + 2, 0); ctx.lineTo(bx2 + bw / 2, flameH); ctx.lineTo(bx2 + bw - 2, 0);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(bx1 + 3.8, 0); ctx.lineTo(bx1 + bw / 2, flameH * 0.55); ctx.lineTo(bx1 + bw - 3.8, 0);
        ctx.moveTo(bx2 + 3.8, 0); ctx.lineTo(bx2 + bw / 2, flameH * 0.55); ctx.lineTo(bx2 + bw - 3.8, 0);
        ctx.fill();
      } else if (fx === 'cosmic') {
        ctx.strokeStyle = '#FF5CE0';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(bx1 + bw / 2, -3, 8.5, 2.5, Math.sin(time * 4) * 0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(bx2 + bw / 2, -3, 8.5, 2.5, -Math.sin(time * 4) * 0.25, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx === 'flame' || fx === 'bones' || fx === 'prism') {
        const gCol = fx === 'flame' ? '#FF7B29' : (fx === 'bones' ? '#4EFF96' : '#FFFFFF');
        ctx.fillStyle = gCol;
        ctx.globalAlpha = 0.65 + Math.sin(time * 14) * 0.3;
        ctx.beginPath();
        ctx.arc(bx1 + bw / 2, -2.5, 3.6, 0, Math.PI * 2);
        ctx.arc(bx2 + bw / 2, -2.5, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * CAPA 3: Torso / Traje completo de Skin O Camisa personalizada de la Tienda!
   */
  drawHeroTorsoLayer(ctx, p, skin, shirtId, time, f, cb, bodyDrop) {
    const torsoW = 24 + cb * 7.5;
    const torsoH = 18.8 - cb * 8.5;
    const torsoY = -26.8 + cb * 11.5;
    const st = skin.style || 'classic';
    const hasCustomShirt = shirtId && shirtId !== 'none';
    const shirtObj = hasCustomShirt ? getShirtById(shirtId) : null;

    ctx.save();
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.15;

    // Color base del torso (Camisa de Tienda si está equipada, o Skin)
    const baseFill = hasCustomShirt ? shirtObj.c1 : skin.tunic;
    ctx.fillStyle = baseFill;
    this.roundRect(ctx, -torsoW / 2, torsoY, torsoW, torsoH, 6.5);
    ctx.fill();

    // Sombra inferior cel-shaded
    ctx.fillStyle = hasCustomShirt ? 'rgba(0, 0, 0, 0.20)' : (skin.tunicDark || 'rgba(0, 0, 0, 0.18)');
    this.roundRect(ctx, -torsoW / 2 + 1, torsoY + torsoH * 0.56, torsoW - 2, torsoH * 0.42, 4.5);
    ctx.fill();

    // === DETALLES DE CAMISA DE TIENDA O TRAJE COMPLETO DE SKIN ===
    if (cb < 0.62) {
      const mode = hasCustomShirt ? shirtId : st;
      const midY = torsoY + torsoH * 0.5;

      if (mode === 'xmas_sweater') {
        // Suéter Navideño rojo con greca verde en zigzag y copos blancos 🎄
        ctx.fillStyle = '#2ECC71';
        ctx.fillRect(-torsoW / 2 + 1.5, torsoY + 4, torsoW - 3, 5.5);
        ctx.fillStyle = '#FFFFFF';
        for (const ox of [-7, -2.5, 2.5, 7]) {
          ctx.beginPath(); ctx.arc(ox, torsoY + 6.8, 1.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#FFD54F';
        ctx.beginPath(); ctx.arc(0, torsoY + 13, 2.4, 0, Math.PI * 2); ctx.fill();
      } else if (mode === 'xmas_tree_tee') {
        // Playera Pino Navideño con luces de colores parpadeantes!
        ctx.fillStyle = '#2ECC5B';
        ctx.beginPath();
        ctx.moveTo(0, torsoY + 2.5); ctx.lineTo(6.5, torsoY + 14.5); ctx.lineTo(-6.5, torsoY + 14.5);
        ctx.closePath(); ctx.fill();
        const lit = Math.floor(time * 5) % 2 === 0;
        ctx.fillStyle = lit ? '#FF4757' : '#FFE047';
        ctx.beginPath(); ctx.arc(-2.5, torsoY + 11, 1.5, 0, Math.PI * 2); ctx.arc(2, torsoY + 8, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = lit ? '#38E8FF' : '#FF5CE0';
        ctx.beginPath(); ctx.arc(2.5, torsoY + 12, 1.5, 0, Math.PI * 2); ctx.fill();
      } else if (mode === 'xmas_santa_coat' || mode === 'santa') {
        // Abrigo de Santa con piel blanca central y gran cinturón negro con hebilla dorada 🎅
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-2.6, torsoY + 1, 5.2, torsoH - 2);
        ctx.fillRect(-torsoW / 2 + 1, torsoY + torsoH - 3.6, torsoW - 2, 2.8);
        ctx.fillStyle = '#1E1B1C';
        ctx.fillRect(-torsoW / 2 + 1, torsoY + torsoH - 7.5, torsoW - 2, 4.2);
        ctx.fillStyle = '#FFD54F';
        this.roundRect(ctx, -3.5, torsoY + torsoH - 8.2, 7, 5.6, 1.2); ctx.fill(); ctx.stroke();
      } else if (mode === 'halloween_pumpkin' || mode === 'pumpkin_king') {
        // Calabaza brillante en el pecho 🎃
        ctx.fillStyle = '#FF7B1C';
        ctx.beginPath(); ctx.ellipse(0, midY, 6.2, 5.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFF066';
        ctx.beginPath();
        ctx.arc(-2.2, midY - 1, 1.3, 0, Math.PI * 2);
        ctx.arc(2.2, midY - 1, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-2.8, midY + 1.5, 5.6, 1.5);
      } else if (mode === 'halloween_bones' || mode === 'skeleton') {
        // Costillas de esqueleto brillantes neón 💀
        ctx.fillStyle = mode === 'skeleton' ? '#F4F7FC' : '#4EFF96';
        ctx.fillRect(-1.1, torsoY + 3, 2.2, torsoH - 6);
        for (const ry of [4.2, 8.2, 12.2]) {
          this.roundRect(ctx, -6.8, torsoY + ry, 13.6, 2.1, 1); ctx.fill();
        }
      } else if (mode === 'halloween_vamp' || mode === 'vampire') {
        // Chaleco vampiro carmesí con cuello blanco y broche rubí 🧛
        ctx.fillStyle = '#B8142C';
        this.roundRect(ctx, -6.5, torsoY + 2, 13, torsoH - 4, 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.moveTo(-4, torsoY + 1.5); ctx.lineTo(4, torsoY + 1.5); ctx.lineTo(0, torsoY + 8.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FF385C';
        ctx.beginPath(); ctx.arc(0, torsoY + 6.5, 2.1, 0, Math.PI * 2); ctx.fill();
      } else if (mode === 'gamer_overalls' || mode === 'retro_plumber') {
        // Camisa roja + Overol azul denim con 2 botones amarillos brillantes! 🍄
        ctx.fillStyle = '#E62E2E';
        ctx.fillRect(-torsoW / 2 + 1, torsoY + 1, torsoW - 2, 7.5);
        ctx.fillStyle = '#2B6CE6';
        ctx.fillRect(-7.5, torsoY + 2, 3.2, torsoH - 3);
        ctx.fillRect(4.3, torsoY + 2, 3.2, torsoH - 3);
        ctx.fillRect(-torsoW / 2 + 1, torsoY + 7.5, torsoW - 2, torsoH - 8.5);
        ctx.fillStyle = '#FFE047';
        ctx.beginPath();
        ctx.arc(-5.8, torsoY + 8.5, 2.1, 0, Math.PI * 2);
        ctx.arc(5.8, torsoY + 8.5, 2.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode === 'hero_tunic' || mode === 'forest_hero') {
        // Túnica del Bosque con correa diagonal de cuero + emblema triangular dorado 🗡️
        ctx.strokeStyle = '#6E3C19';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(-8, torsoY + 2); ctx.lineTo(8, torsoY + torsoH - 3); ctx.stroke();
        ctx.fillStyle = '#FFD54F';
        ctx.beginPath();
        ctx.moveTo(0, torsoY + 4.5); ctx.lineTo(4.2, torsoY + 11.2); ctx.lineTo(-4.2, torsoY + 11.2);
        ctx.closePath(); ctx.fill();
      } else if (mode === 'web_suit' || mode === 'web_hero') {
        // Traje Arácnido rojo/azul con emblema de araña en el pecho 🕷️
        ctx.fillStyle = '#1D4ED8';
        ctx.fillRect(-torsoW / 2 + 1, torsoY + 8, 5, torsoH - 9);
        ctx.fillRect(torsoW / 2 - 6, torsoY + 8, 5, torsoH - 9);
        ctx.fillStyle = '#161A26';
        ctx.beginPath(); ctx.arc(0, torsoY + 8.5, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#161A26';
        ctx.lineWidth = 1.2;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, torsoY + 8.5); ctx.lineTo(s * 5.2, torsoY + 5.5);
          ctx.moveTo(0, torsoY + 8.5); ctx.lineTo(s * 5.5, torsoY + 8.5);
          ctx.moveTo(0, torsoY + 8.5); ctx.lineTo(s * 5.2, torsoY + 11.5);
          ctx.stroke();
        }
      } else if (mode === 'jedi_robe' || mode === 'saber_knight') {
        // Túnica galáctica cruzada con cinturón de cuero y empuñadura de sable láser!
        ctx.strokeStyle = '#8C6E48';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, torsoY + 1.5); ctx.lineTo(3, torsoY + torsoH - 5);
        ctx.moveTo(6, torsoY + 1.5); ctx.lineTo(-3, torsoY + torsoH - 5);
        ctx.stroke();
        ctx.fillStyle = '#5C3D24';
        ctx.fillRect(-torsoW / 2 + 1, torsoY + torsoH - 6.2, torsoW - 2, 4);
        ctx.fillStyle = '#4EFF96';
        ctx.fillRect(f * 6, torsoY + torsoH - 6.8, 3, 5.2);
      } else if (mode === 'magic_cloak' || mode === 'magic_student') {
        // Capa de Hechicero escolar con corbata a rayas carmesí y oro 🪄
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.moveTo(-4.5, torsoY + 1.5); ctx.lineTo(4.5, torsoY + 1.5); ctx.lineTo(0, torsoY + 9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#B82230';
        ctx.fillRect(-1.8, torsoY + 3, 3.6, 11);
        ctx.fillStyle = '#FFE047';
        ctx.fillRect(-1.8, torsoY + 5.5, 3.6, 1.8);
        ctx.fillRect(-1.8, torsoY + 9.5, 3.6, 1.8);
      } else if (mode === 'cyber_armor' || mode === 'cyber_hunter') {
        // Armadura Cibernética con núcleo reactor brillante ⚡
        ctx.fillStyle = mode === 'cyber_hunter' ? '#1C5230' : '#1E293B';
        ctx.fillRect(-torsoW / 2 + 2, torsoY + 3, torsoW - 4, 6);
        const coreCol = mode === 'cyber_hunter' ? '#FFB830' : '#38E8FF';
        ctx.fillStyle = coreCol;
        ctx.beginPath(); ctx.arc(0, torsoY + 8, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(0, torsoY + 8, 1.6, 0, Math.PI * 2); ctx.fill();
      } else if (mode === 'galaxy_hoodie' || mode === 'cosmic') {
        // VIAJERO CÓSMICO / SUDADERA GALAXIA: Nebulosa violeta-rosa + estrellas + cinturón lunar dorado! 🌌
        ctx.fillStyle = '#FF5CE0';
        ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.ellipse(0, midY - 1, 8.5, 4.2, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#FFF8BE';
        for (const [sx, sy] of [[-5, 4.5], [4.5, 5.5], [0, 8.5], [-6, 11], [6, 10.5]]) {
          const r = 0.9 + Math.sin(time * 6 + sx) * 0.45;
          ctx.beginPath(); ctx.arc(sx, torsoY + sy, Math.max(0.5, r), 0, Math.PI * 2); ctx.fill();
        }
        if (mode === 'cosmic') {
          const beltY = torsoY + torsoH - 5.2;
          ctx.fillStyle = '#24185E';
          ctx.fillRect(-torsoW / 2 + 1.2, beltY, torsoW - 2.4, 3.4);
          ctx.fillStyle = '#FFE87A';
          ctx.beginPath(); ctx.arc(0, beltY + 1.7, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (mode === 'galactic') {
        // GUARDIÁN GALÁCTICO (MÍTICO): Armadura estelar con placas neón cian y núcleo supernova romboidal! 🌠
        ctx.fillStyle = '#2C226B';
        ctx.fillRect(-torsoW / 2 + 2, torsoY + 2, torsoW - 4, 6.5);
        ctx.strokeStyle = '#4DFFE0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-torsoW / 2 + 2.5, torsoY + 3.5); ctx.lineTo(-4, torsoY + 8.5);
        ctx.moveTo(torsoW / 2 - 2.5, torsoY + 3.5); ctx.lineTo(4, torsoY + 8.5);
        ctx.stroke();
        // Núcleo Supernova diamante pulsante
        const pulse = 1 + Math.sin(time * 8) * 0.16;
        ctx.fillStyle = '#FF6CE0';
        ctx.beginPath();
        ctx.moveTo(0, torsoY + 8.5 - 4.8 * pulse); ctx.lineTo(4.2 * pulse, torsoY + 8.5);
        ctx.lineTo(0, torsoY + 8.5 + 4.8 * pulse); ctx.lineTo(-4.2 * pulse, torsoY + 8.5);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#4DFFE0';
        ctx.beginPath(); ctx.arc(0, torsoY + 8.5, 2.0, 0, Math.PI * 2); ctx.fill();
      } else if (mode === 'volcano') {
        // GÓLEM VOLCÁNICO: Grietas ardientes y núcleo de magma en el pecho! 🔥
        ctx.strokeStyle = '#FF7B29';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-7, torsoY + 3); ctx.lineTo(-2, torsoY + 8); ctx.lineTo(-6, torsoY + 14);
        ctx.moveTo(7, torsoY + 4); ctx.lineTo(2, torsoY + 9); ctx.lineTo(6, torsoY + 15);
        ctx.stroke();
        ctx.fillStyle = '#FF6B2B';
        ctx.beginPath(); ctx.arc(0, torsoY + 9, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFF066';
        ctx.beginPath(); ctx.arc(0, torsoY + 9, 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (mode === 'astronaut') {
        // ASTRONAUTA ORBITAL: Panel de control espacial en el pecho + detalles azul/rojo 🚀
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#4C5E7A';
        ctx.lineWidth = 1.4;
        this.roundRect(ctx, -6, torsoY + 3.5, 12, 8.5, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38B6FF'; ctx.fillRect(-4.2, torsoY + 5.2, 4.5, 2.5);
        ctx.fillStyle = '#FF5C5C'; ctx.fillRect(1.5, torsoY + 5.2, 2.6, 2.5);
        ctx.fillStyle = '#FFE047'; ctx.fillRect(-4.2, torsoY + 9, 8.4, 1.8);
      } else if (mode === 'knight') {
        // CABALLERO REAL: Tabardo verde + escudo heráldico dorado en el pecho ⚔️
        ctx.fillStyle = '#2BA84A';
        ctx.fillRect(-7, torsoY + 2, 14, torsoH - 4);
        ctx.fillStyle = '#FFD54F';
        ctx.beginPath();
        ctx.moveTo(-4, torsoY + 4); ctx.lineTo(4, torsoY + 4); ctx.lineTo(4, torsoY + 9);
        ctx.lineTo(0, torsoY + 13); ctx.lineTo(-4, torsoY + 9); ctx.closePath();
        ctx.fill();
      } else if (mode === 'samurai') {
        // SAMURÁI SOLAR: Placas laminares de armadura con lazos dorados ⛩️
        ctx.strokeStyle = '#FFD54F';
        ctx.lineWidth = 1.6;
        for (const ry of [5, 9.5, 14]) {
          ctx.beginPath(); ctx.moveTo(-torsoW / 2 + 2.5, torsoY + ry); ctx.lineTo(torsoW / 2 - 2.5, torsoY + ry); ctx.stroke();
        }
      } else if (mode === 'robot') {
        // BOT-09 NEÓN: Pantalla LED ecualizador cian en el pecho 🤖
        ctx.fillStyle = '#1E293B';
        this.roundRect(ctx, -6.5, torsoY + 4, 13, 8.5, 2); ctx.fill();
        ctx.fillStyle = '#5EEBFF';
        for (let k = 0; k < 3; k++) {
          const bh = 3 + Math.abs(Math.sin(time * 9 + k * 1.4)) * 3.5;
          ctx.fillRect(-4.5 + k * 3.5, torsoY + 11.2 - bh, 2.2, bh);
        }
      } else if (mode === 'gingerbread') {
        // GALLETA JENGIBRE: Glaseado ondulado blanco + botones de gomita! 🍪
        ctx.fillStyle = '#E63946';
        ctx.beginPath(); ctx.arc(0, torsoY + 5.5, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2ECC71';
        ctx.beginPath(); ctx.arc(0, torsoY + 11.2, 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (mode === 'snowman') {
        // MUÑECO DE NIEVE: Botones de carbón ⛄
        ctx.fillStyle = '#23293A';
        ctx.beginPath();
        ctx.arc(0, torsoY + 5.5, 1.9, 0, Math.PI * 2);
        ctx.arc(0, torsoY + 11.5, 1.9, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode === 'penguin' || mode === 'frog') {
        // Vientre ovalado tierno (blanco pingüino / verde claro ranita)
        ctx.fillStyle = mode === 'penguin' ? '#FFFFFF' : '#E2FF9E';
        ctx.beginPath(); ctx.ellipse(0, midY + 1, 7.2, 6.2, 0, 0, Math.PI * 2); ctx.fill();
      } else if (mode === 'pharaoh') {
        // Collar real egipcio dorado y turquesa 🏺
        ctx.fillStyle = '#F7C948';
        ctx.beginPath(); ctx.arc(0, torsoY + 1, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill();
        ctx.strokeStyle = '#38E8FF'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, torsoY + 1, 6.5, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
      } else if (mode === 'thunder') {
        // Rayo dorado brillante en el pecho ⚡
        ctx.fillStyle = '#FFE047';
        ctx.beginPath();
        ctx.moveTo(1.5, torsoY + 3); ctx.lineTo(-3.5, torsoY + 9.5); ctx.lineTo(0.5, torsoY + 9.5);
        ctx.lineTo(-1.5, torsoY + 15.5); ctx.lineTo(4, torsoY + 8); ctx.lineTo(0, torsoY + 8);
        ctx.closePath(); ctx.fill();
      } else if (mode === 'hoodie_sky') {
        // Sudadera Skyward con bolsillo canguro y estrella dorada
        ctx.fillStyle = '#1E82D6';
        this.roundRect(ctx, -7, torsoY + 9.5, 14, 6.5, 3); ctx.fill();
        ctx.fillStyle = '#FFE066';
        ctx.beginPath(); ctx.arc(0, torsoY + 5.5, 2.5, 0, Math.PI * 2); ctx.fill();
      } else if (mode === 'explorer_vest') {
        ctx.fillStyle = '#467D38';
        ctx.fillRect(-3.8, torsoY + 1.5, 7.6, torsoH - 4);
        ctx.fillStyle = '#A66A32';
        ctx.fillRect(-9.5, torsoY + 8.5, 4.5, 4.5);
        ctx.fillRect(5, torsoY + 8.5, 4.5, 4.5);
      } else {
        // Chaleco estándar detallado con tirantes + cinturón + hebilla dorada
        ctx.fillStyle = skin.accent;
        ctx.fillRect(-3.2, torsoY + 1.5, 6.4, Math.max(2, torsoH - 4.5));
        ctx.fillStyle = skin.pack;
        ctx.fillRect(-7.2, torsoY + 1.2, 2.4, Math.max(2, torsoH - 5.5));
        ctx.fillRect(4.8, torsoY + 1.2, 2.4, Math.max(2, torsoH - 5.5));
        ctx.fillStyle = skin.gogglesFrame;
        ctx.beginPath(); ctx.arc(0, torsoY + 5.8, 2.0, 0, Math.PI * 2); ctx.fill();
        const beltY = torsoY + torsoH - 5.8;
        ctx.fillStyle = '#4A3020';
        ctx.fillRect(-torsoW / 2 + 1.2, beltY, torsoW - 2.4, 3.8);
        ctx.fillStyle = '#FFD54F';
        ctx.strokeStyle = PALETTE.outline;
        ctx.lineWidth = 1.2;
        this.roundRect(ctx, -3.2, beltY - 0.5, 6.4, 4.8, 1.2); ctx.fill(); ctx.stroke();
      }
    }

    // Contorno principal limpio del torso
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.15;
    this.roundRect(ctx, -torsoW / 2, torsoY, torsoW, torsoH, 6.5);
    ctx.stroke();

    // Bufanda ondeante (se omite en trajes espaciales/armadura completa donde un collar encaja mejor)
    if (st !== 'astronaut' && st !== 'web_hero' && st !== 'cyber_hunter') {
      const scarfY = -26.8 + bodyDrop * 0.78;
      ctx.fillStyle = hasCustomShirt ? shirtObj.c2 : skin.scarf;
      this.roundRect(ctx, -12.5 - cb * 2, scarfY, 25 + cb * 4, 5.6, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.fillRect(-11.5 - cb * 2, scarfY + 3.2, 23 + cb * 4, 2.0);
      this.roundRect(ctx, -12.5 - cb * 2, scarfY, 25 + cb * 4, 5.6, 3);
      ctx.stroke();

      ctx.save();
      ctx.translate(f > 0 ? -10.5 - cb * 2 : 10.5 + cb * 2, scarfY + 3.0);
      ctx.rotate((p.antennaAngle || 0) * 0.85 - f * (0.24 + cb * 0.42));
      ctx.fillStyle = hasCustomShirt ? shirtObj.c2 : skin.scarf;
      this.roundRect(ctx, f > 0 ? -10.5 : 0, -2.2, 10.5, 5.0, 2.5);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    } else {
      // Anillo metálico de cuello de traje espacial / armadura
      ctx.fillStyle = st === 'web_hero' ? '#1D4ED8' : '#7C93AD';
      this.roundRect(ctx, -12, -26.5 + bodyDrop * 0.78, 24, 4.4, 2.2);
      ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Manitas flotantes/guantes animados (adaptadas a la Skin y Camisa!)
   */
  drawHeroHand(ctx, p, skin, shirtId, f, cb, bodyDrop, waddle, armSwing, isBack) {
    const st = skin.style || 'classic';
    const hasCustomShirt = shirtId && shirtId !== 'none';
    const shirtObj = hasCustomShirt ? getShirtById(shirtId) : null;

    let handColor = PALETTE.heroSkin;
    if (st === 'astronaut' || st === 'santa' || st === 'snowman' || st === 'retro_plumber' || st === 'skeleton') handColor = '#FFFFFF';
    else if (st === 'knight' || st === 'robot') handColor = '#CFDCEB';
    else if (st === 'volcano') handColor = '#4A2C2E';
    else if (st === 'web_hero') handColor = '#E62234';
    else if (st === 'gingerbread') handColor = '#C7783C';
    else if (st === 'ghost_phantom') handColor = '#C4F7FF';
    else if (st === 'cyber_hunter') handColor = '#2E7D4A';
    else if (st === 'ninja' || st === 'pumpkin_king') handColor = '#252445';
    else if (st === 'galactic') handColor = '#4DFFE0';

    const sideSign = isBack ? -f : f;
    const swingDir = isBack ? -armSwing : armSwing;

    let hx = sideSign * (12.4 + cb * 2.2) + swingDir * 0.55;
    let hy = -15.5 + bodyDrop * 0.72 + Math.abs(swingDir) * 0.18;

    if (cb > 0.25) {
      hx = sideSign * (12.5 + cb * 1.5);
      hy = -6.5 + waddle * 0.45;
    } else if (!p.grounded && (p.vy || 0) < -60) {
      hx = sideSign * 14.4;
      hy = -22.5 + (isBack ? 1.5 : -1.5);
    }

    ctx.save();
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.9;

    ctx.fillStyle = hasCustomShirt ? shirtObj.c1 : (skin.tunicDark || skin.tunic);
    ctx.beginPath();
    ctx.arc(hx - sideSign * 2.4, hy - 1.5, 3.6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = handColor;
    ctx.beginPath();
    ctx.arc(hx, hy, 3.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.arc(hx - 1, hy - 1.1, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, 3.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * CAPA 4 y 5: Cabeza / Casco Completo por Skin (Gólem, Astronauta Galaxia, Caballero Visor,
   * Calabaza, Vampiro, Esqueleto, Fontanero, Arácnido, Papá Noel, Bot-09, Ninja, etc.)
   * + Accesorio de Tienda limpio sin solapamientos!
   */
  drawHeroHeadLayer(ctx, p, skin, time, nightFactor, f, cb, isCrouch, bodyDrop, headLean, waddle, hatId) {
    const st = skin.style || 'classic';
    const hasShopHat = Boolean(hatId && hatId !== 'none');

    ctx.save();
    ctx.translate(headLean, bodyDrop);
    ctx.rotate(f * cb * 0.1 + waddle * 0.02);

    const headY = -36.5;
    const headRx = 15.4 + cb * 1.4;
    const headRy = 13.6 - cb * 2.1;
    const eyeCenter = f * 4.5;
    const eyeY = headY + 2.0 + cb * 1.1;

    // 1. Orejita trasera (o puntiaguda para Elfo / Héroe del Bosque!)
    if (!['astronaut', 'galactic', 'robot', 'knight', 'pumpkin_king', 'web_hero', 'cyber_hunter', 'snowman', 'skeleton'].includes(st)) {
      ctx.fillStyle = st === 'penguin' ? '#2C3A52'
        : (st === 'gingerbread' ? '#C7783C'
          : (st === 'vampire' ? '#EAE6F2'
            : (st === 'ghost_phantom' ? '#C4F7FF' : PALETTE.heroSkin)));
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2;
      if (st === 'xmas_elf' || st === 'forest_hero') {
        ctx.beginPath();
        ctx.moveTo(-f * (headRx - 2), headY - 1);
        ctx.lineTo(-f * (headRx + 6.5), headY - 3.5);
        ctx.lineTo(-f * (headRx - 1), headY + 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(-f * (headRx - 1), headY + 1.5, 3.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    }

    // 2. Forma y color base de la cabeza según Skin completa!
    const fullHelmetSpace = (st === 'astronaut' || st === 'galactic');
    const faceBase = st === 'volcano' ? '#382426'
      : (st === 'pumpkin_king' ? '#FF7B1C'
        : (st === 'skeleton' ? '#F4F7FC'
          : (st === 'ghost_phantom' ? '#D6FBFF'
            : (st === 'vampire' ? '#EFEBF7'
              : (st === 'gingerbread' ? '#C7783C'
                : (st === 'web_hero' ? '#E62234'
                  : (st === 'cyber_hunter' ? '#2E7D4A'
                    : ((st === 'penguin' || st === 'snowman') ? '#FFFFFF'
                      : (st === 'robot' ? '#C9D9EB'
                        : (st === 'galactic' ? '#231954'
                          : (st === 'astronaut' ? '#EFF6FF' : PALETTE.heroSkin)))))))))));

    ctx.fillStyle = faceBase;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, headY, headRx, headRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sombra cel-shaded dentro del contorno facial
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, headY, headRx - 0.8, headRy - 0.8, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = st === 'volcano' ? 'rgba(20, 8, 8, 0.35)'
      : (fullHelmetSpace || st === 'robot' ? 'rgba(60, 90, 125, 0.18)' : 'rgba(182, 108, 72, 0.16)');
    ctx.beginPath();
    ctx.ellipse(-f * 3, headY + 3.5, headRx, headRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // === PATRONES FACIALES ESPECIALES DE CADA SKIN COMPLETA ===
    if (fullHelmetSpace) {
      // ASTRONAUTA ORBITAL (visor azul-oro) vs GUARDIÁN GALÁCTICO (yelmo índigo oscuro con nebulosa magenta y marco turquesa!)
      const isGal = st === 'galactic';
      const vGrad = ctx.createRadialGradient(eyeCenter - 2, headY - 2, 2, eyeCenter, headY + 1, 13);
      vGrad.addColorStop(0, isGal ? '#7A1FA8' : '#263D6E');
      vGrad.addColorStop(0.55, isGal ? '#220E4F' : '#12183B');
      vGrad.addColorStop(1, '#070A1F');
      ctx.fillStyle = vGrad;
      ctx.strokeStyle = isGal ? '#4DFFE0' : '#FFD54F';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(eyeCenter * 0.75, headY + 1, isGal ? 12.6 : 11.8, isGal ? 8.4 : 9.6, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      if (isGal) {
        // Banda de nebulosa rosada cruzando el visor del Guardián Galáctico
        ctx.strokeStyle = 'rgba(255, 108, 224, 0.52)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(eyeCenter * 0.75 - 9, headY + 4);
        ctx.quadraticCurveTo(eyeCenter * 0.75, headY - 1, eyeCenter * 0.75 + 9, headY - 3);
        ctx.stroke();
      }
      // Estrellitas dentro del visor espacial!
      ctx.fillStyle = '#FFFFFF';
      for (const [sx, sy] of [[-4, -3], [5, -4], [2, 5], [-5, 4]]) {
        ctx.beginPath(); ctx.arc(eyeCenter * 0.75 + sx, headY + 1 + sy, 0.9, 0, Math.PI * 2); ctx.fill();
      }
      // Reflejo de cristal en el visor
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath(); ctx.ellipse(eyeCenter * 0.75 - 4.5, headY - 4.2, 3.8, 1.4, -0.45, 0, Math.PI * 2); ctx.fill();
    } else if (st === 'volcano') {
      // GÓLEM VOLCÁNICO: Grietas incandescentes de lava en toda la cabeza!
      ctx.strokeStyle = '#FF7B29';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, headY - 6); ctx.lineTo(-4, headY - 1); ctx.lineTo(-9, headY + 6);
      ctx.moveTo(10, headY - 5); ctx.lineTo(4, headY); ctx.lineTo(9, headY + 7);
      ctx.moveTo(-2, headY - 11); ctx.lineTo(1, headY - 4);
      ctx.stroke();
    } else if (st === 'pumpkin_king') {
      // CALABAZA MALDITA: Surcos verticales de calabaza!
      ctx.strokeStyle = '#B8440A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-6, headY, 5, headRy, 0, 0, Math.PI * 2);
      ctx.ellipse(6, headY, 5, headRy, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (st === 'web_hero') {
      // HÉROE ARÁCNIDO: Líneas sutiles de telaraña en la máscara!
      ctx.strokeStyle = 'rgba(22, 26, 38, 0.42)';
      ctx.lineWidth = 1.1;
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(eyeCenter, headY + 2);
        ctx.lineTo(eyeCenter + Math.cos(ang) * 18, headY + 2 + Math.sin(ang) * 16);
        ctx.stroke();
      }
    } else if (st === 'ninja') {
      // NINJA ESTELAR: Máscara de tela oscura dejando visible la franja de los ojos!
      ctx.fillStyle = '#252445';
      ctx.fillRect(-headRx, headY - headRy, headRx * 2, headRy * 2);
      ctx.fillStyle = PALETTE.heroSkin;
      this.roundRect(ctx, eyeCenter - 9.5, eyeY - 4.2, 19, 8.2, 3.5);
      ctx.fill();
    } else if (st === 'cyber_hunter') {
      // CAZADOR CIBERNÉTICO: Visor dorado blindado angular!
      ctx.fillStyle = '#FFB830';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(eyeCenter - 9, eyeY - 3.5);
      ctx.lineTo(eyeCenter + 9, eyeY - 3.5);
      ctx.lineTo(eyeCenter + 7.5, eyeY + 4);
      ctx.lineTo(eyeCenter, eyeY + 2);
      ctx.lineTo(eyeCenter - 7.5, eyeY + 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(eyeCenter - 6, eyeY - 2, 5, 1.8);
    } else if (st === 'robot') {
      // BOT-09: Pantalla visor oscuro para ojos LED neón!
      ctx.fillStyle = '#182233';
      this.roundRect(ctx, eyeCenter - 10, eyeY - 4.8, 20, 10.5, 4);
      ctx.fill();
    }
    ctx.restore();

    // Contorno principal de la cabeza
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, headY, headRx, headRy, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Flequillo (solo para skins con rostro humano/expresivo descubierto)
    const hideHair = fullHelmetSpace || ['volcano', 'pumpkin_king', 'skeleton', 'ghost_phantom', 'web_hero', 'cyber_hunter', 'robot', 'snowman', 'penguin', 'ninja', 'knight', 'gingerbread'].includes(st);
    if (!hideHair) {
      ctx.fillStyle = skin.hair;
      ctx.beginPath();
      ctx.arc(0, headY - 4.2 + cb * 1.4, headRx - 0.5, Math.PI * 1.04, Math.PI * 1.96);
      ctx.lineTo(10.5, headY - 0.8 + cb * 1.4);
      ctx.lineTo(5.5, headY - 3.6 + cb * 1.4);
      ctx.lineTo(1.2, headY + 0.2 + cb * 1.4);
      ctx.lineTo(-4.2, headY - 3.6 + cb * 1.4);
      ctx.lineTo(-9.8, headY - 0.4 + cb * 1.4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // 3. Casco base de la Skin (se adapta a Caballero, Calabaza, Esqueleto, Fantasma, Arácnido, etc.)
    const hatBaseY = -43.8 + cb * 2.0;
    const hatRx = 16.0 + cb;
    const hatRy = 8.4 - cb * 0.8;
    const noBaseDome = ['pumpkin_king', 'skeleton', 'ghost_phantom', 'web_hero', 'gingerbread', 'vampire'].includes(st) || fullHelmetSpace;

    if (!noBaseDome) {
      ctx.fillStyle = skin.hat;
      ctx.beginPath();
      ctx.ellipse(0, hatBaseY, hatRx, hatRy, 0, Math.PI, 0, false);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = skin.hatDark || 'rgba(0, 0, 0, 0.18)';
      ctx.fillRect(-hatRx + 1.5, hatBaseY - 2.4, (hatRx - 1.5) * 2, 2.4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.40)';
      ctx.beginPath();
      ctx.ellipse(-f * 4.5, hatBaseY - 4.5, 5.6, 2.0, -f * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, hatBaseY, hatRx, hatRy, 0, Math.PI, 0, false);
      ctx.closePath(); ctx.stroke();

      // Visera delantera 3D del casco
      if (st !== 'knight') {
        ctx.fillStyle = skin.hatDark || skin.hat;
        ctx.beginPath();
        ctx.ellipse(f * 3.8, hatBaseY + 0.4, hatRx * 0.88, 2.6, f * 0.04, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    }

    // Detalle especial de YELMO DE CABALLERO con rejilla metálica inferior!
    if (st === 'knight' && !hasShopHat) {
      ctx.fillStyle = '#B8C8DB';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.8;
      this.roundRect(ctx, eyeCenter - 10, eyeY + 3.2, 20, 6.2, 3);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#4A586E';
      ctx.lineWidth = 1.4;
      for (const sx of [-5, 0, 5]) {
        ctx.beginPath(); ctx.moveTo(eyeCenter + sx, eyeY + 4.4); ctx.lineTo(eyeCenter + sx, eyeY + 8.2); ctx.stroke();
      }
    }

    // 4. Accesorio superior: Casco de Tienda si está equipado, o cresta/sombrero propio de la Skin!
    ctx.save();
    ctx.translate(f * cb * 2, hatBaseY - hatRy + (noBaseDome ? 3.2 : 1.2));
    ctx.rotate((p.antennaAngle || 0) * 0.85 + f * cb * 0.4);
    if (hasShopHat) {
      this.drawHatAccessory(ctx, hatId, time, f);
    } else {
      this.drawSkinCrest(ctx, skin, time, f);
    }
    ctx.restore();

    // 5. Gafas + Lámpara Frontal (en modo noche siempre se muestra la lámpara para coherencia con el haz de luz!)
    const gogX = f * 3;
    const gogY = -46.2 + cb * 3.2;
    const showGoggles = !noBaseDome && !['knight', 'santa', 'magic_student', 'cyber_hunter', 'xmas_elf', 'forest_hero', 'retro_plumber'].includes(st);
    if (showGoggles) {
      ctx.fillStyle = skin.gogglesFrame;
      this.roundRect(ctx, gogX - 9.2, gogY, 18.4, 6.4, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin.goggles;
      ctx.beginPath();
      ctx.arc(gogX - 4.2, gogY + 3.2, 2.5, 0, Math.PI * 2);
      ctx.arc(gogX + 4.2, gogY + 3.2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(gogX - 4.9, gogY + 2.4, 0.95, 0, Math.PI * 2);
      ctx.arc(gogX + 3.5, gogY + 2.4, 0.95, 0, Math.PI * 2);
      ctx.fill();
    }

    const lampX = f * 11.2;
    const lampY = gogY + 2.8;
    const lampOn = nightFactor > 0.08;
    if (showGoggles || lampOn) {
      ctx.save();
      if (lampOn) {
        ctx.shadowColor = '#FFF394';
        ctx.shadowBlur = 15;
      }
      ctx.fillStyle = PALETTE.goldDeep;
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.65;
      this.roundRect(ctx, lampX - 3.6, lampY - 3.6, 7.2, 7.2, 2.6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = lampOn ? '#FFFCE0' : '#DCEEFF';
      ctx.beginPath(); ctx.arc(lampX + f * 2.4, lampY, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 6. === OJOS Y EXPRESIONES ÚNICAS POR SKIN ===
    if (p.stunTimer > 0) {
      ctx.strokeStyle = fullHelmetSpace || st === 'volcano' ? '#FFE866' : PALETTE.outline;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(eyeCenter - 5.2, eyeY - 2.2); ctx.lineTo(eyeCenter - 1.8, eyeY + 1.2);
      ctx.moveTo(eyeCenter - 1.8, eyeY - 2.2); ctx.lineTo(eyeCenter - 5.2, eyeY + 1.2);
      ctx.moveTo(eyeCenter + 1.8, eyeY - 2.2); ctx.lineTo(eyeCenter + 5.2, eyeY + 1.2);
      ctx.moveTo(eyeCenter + 5.2, eyeY - 2.2); ctx.lineTo(eyeCenter + 1.8, eyeY + 1.2);
      ctx.stroke();
    } else if (st === 'volcano' || st === 'pumpkin_king') {
      // Ojos feroces incandescentes triangulares (Gólem / Calabaza!)
      ctx.fillStyle = '#FFF066';
      ctx.strokeStyle = st === 'volcano' ? '#FF5A2B' : '#241206';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(eyeCenter - 7, eyeY - 2.5); ctx.lineTo(eyeCenter - 1.5, eyeY); ctx.lineTo(eyeCenter - 5.5, eyeY + 2.5); ctx.closePath();
      ctx.moveTo(eyeCenter + 7, eyeY - 2.5); ctx.lineTo(eyeCenter + 1.5, eyeY); ctx.lineTo(eyeCenter + 5.5, eyeY + 2.5); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (st === 'web_hero') {
      // Grandes lentes blancos angulares con borde negro (Héroe Arácnido 🕷️)
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#161A26';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(eyeCenter - 8.2, eyeY - 3.2); ctx.quadraticCurveTo(eyeCenter - 4, eyeY + 4.8, eyeCenter - 1.2, eyeY + 1.5); ctx.closePath();
      ctx.moveTo(eyeCenter + 8.2, eyeY - 3.2); ctx.quadraticCurveTo(eyeCenter + 4, eyeY + 4.8, eyeCenter + 1.2, eyeY + 1.5); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (st === 'skeleton') {
      // Cuencas oscuras con pupilas verde neón 💀
      ctx.fillStyle = '#181A24';
      ctx.beginPath();
      ctx.arc(eyeCenter - 4.2, eyeY, 3.2, 0, Math.PI * 2);
      ctx.arc(eyeCenter + 4.2, eyeY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4EFF96';
      ctx.beginPath();
      ctx.arc(eyeCenter - 4.2, eyeY, 1.3, 0, Math.PI * 2);
      ctx.arc(eyeCenter + 4.2, eyeY, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (st === 'cyber_hunter') {
      // Ojos ocultos tras el visor blindado dorado
    } else if (fullHelmetSpace) {
      // Ojitos luminosos cian/blancos flotando dentro del visor galáctico (como el Astronauta Cósmico del boceto!)
      ctx.fillStyle = '#8CF5FF';
      ctx.shadowColor = '#6EEBFF';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.ellipse(eyeCenter * 0.75 - 3.8, eyeY, 2.0, 3.0, 0, 0, Math.PI * 2);
      ctx.ellipse(eyeCenter * 0.75 + 3.8, eyeY, 2.0, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (isCrouch) {
      ctx.fillStyle = st === 'robot' ? '#5EEBFF' : PALETTE.outline;
      ctx.beginPath();
      ctx.ellipse(eyeCenter - 3.8, eyeY, 2.2, 2.3, 0, 0, Math.PI * 2);
      ctx.ellipse(eyeCenter + 3.8, eyeY, 2.2, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(eyeCenter - 6.2, eyeY - 3.4); ctx.lineTo(eyeCenter - 1.4, eyeY - 2.3);
      ctx.moveTo(eyeCenter + 6.2, eyeY - 3.4); ctx.lineTo(eyeCenter + 1.4, eyeY - 2.3);
      ctx.stroke();
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(eyeCenter - 4.3, eyeY - 0.8, 0.85, 0, Math.PI * 2);
      ctx.arc(eyeCenter + 3.3, eyeY - 0.8, 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = st === 'robot' ? '#5EEBFF' : (st === 'vampire' ? '#D91E36' : PALETTE.outline);
      ctx.beginPath();
      ctx.ellipse(eyeCenter - 3.9, eyeY, 2.2, 3.8, 0, 0, Math.PI * 2);
      ctx.ellipse(eyeCenter + 3.9, eyeY, 2.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(eyeCenter - 4.5, eyeY - 1.4, 1.05, 0, Math.PI * 2);
      ctx.arc(eyeCenter + 3.3, eyeY - 1.4, 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(eyeCenter - 3.2, eyeY + 1.5, 0.55, 0, Math.PI * 2);
      ctx.arc(eyeCenter + 4.6, eyeY + 1.5, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Accesorios faciales únicos de Skins (Parche Pirata, Gafas Hechicero, Bigote Fontanero, Barba Santa, Colmillos Vampiro, Bigotes Gato, Nariz Reno/Nieve!)
    if (st === 'pirate') {
      ctx.fillStyle = '#181C26';
      ctx.beginPath(); ctx.arc(eyeCenter - 3.9, eyeY, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#181C26'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-12, eyeY - 4); ctx.lineTo(12, eyeY + 2); ctx.stroke();
    } else if (st === 'magic_student') {
      // Lentes redondos icónicos de hechicero 🪄
      ctx.strokeStyle = '#241B18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(eyeCenter - 4, eyeY, 4.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeCenter + 4, eyeY, 4.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eyeCenter - 0.1, eyeY); ctx.lineTo(eyeCenter + 0.1, eyeY); ctx.stroke();
    } else if (st === 'santa') {
      // Barba blanca mullida y bigote de Papá Noel! 🎅
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(eyeCenter * 0.6, headY + 9.2, 10.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (st === 'retro_plumber') {
      // Bigote esponjoso clásico de Fontanero Rojo! 🍄
      ctx.fillStyle = '#4A2610';
      ctx.beginPath();
      ctx.ellipse(eyeCenter - 2.6, eyeY + 4.4, 3.6, 1.9, -0.15, 0, Math.PI * 2);
      ctx.ellipse(eyeCenter + 2.6, eyeY + 4.4, 3.6, 1.9, 0.15, 0, Math.PI * 2);
      ctx.fill();
    } else if (st === 'cat') {
      // Bigotes y naricita rosa de gatito 🐱
      ctx.fillStyle = '#FF6B9A';
      ctx.beginPath(); ctx.arc(eyeCenter, eyeY + 2.6, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PALETTE.outline; ctx.lineWidth = 1.2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(eyeCenter + s * 6, eyeY + 2); ctx.lineTo(eyeCenter + s * 11, eyeY + 1);
        ctx.moveTo(eyeCenter + s * 6, eyeY + 4); ctx.lineTo(eyeCenter + s * 11, eyeY + 5);
        ctx.stroke();
      }
    } else if (st === 'reindeer') {
      // Naricita roja brillante de Rodolfo el Reno! 🦌
      ctx.fillStyle = '#FF2E43';
      ctx.shadowColor = '#FF2E43';
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(eyeCenter, eyeY + 3.2, 2.9, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    } else if (st === 'penguin' || st === 'snowman') {
      ctx.fillStyle = st === 'penguin' ? '#FF982E' : '#FF7B29';
      ctx.strokeStyle = PALETTE.outline; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(f * 5, headY + 3.5); ctx.lineTo(f * 12, headY + 5.2); ctx.lineTo(f * 5, headY + 7.0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Mejillas rosadas (solo en skins donde lucen naturales)
    if (!fullHelmetSpace && !['volcano', 'pumpkin_king', 'skeleton', 'web_hero', 'cyber_hunter', 'robot', 'knight'].includes(st)) {
      ctx.fillStyle = 'rgba(255, 118, 142, 0.52)';
      ctx.beginPath();
      ctx.ellipse(eyeCenter - 7.8, eyeY + 3.1, 2.7, 1.6, 0, 0, Math.PI * 2);
      ctx.ellipse(eyeCenter + 7.8, eyeY + 3.1, 2.7, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Boquita expresiva (o sonrisa tallada de Calabaza / Colmillos de Vampiro / Dientes de Esqueleto!)
    const mouthY = eyeY + 4.8;
    if (st === 'pumpkin_king') {
      ctx.fillStyle = '#FFF066';
      ctx.beginPath();
      ctx.moveTo(eyeCenter - 6, mouthY - 0.5); ctx.lineTo(eyeCenter - 3, mouthY + 2);
      ctx.lineTo(eyeCenter, mouthY - 0.5); ctx.lineTo(eyeCenter + 3, mouthY + 2);
      ctx.lineTo(eyeCenter + 6, mouthY - 0.5); ctx.lineTo(eyeCenter + 4, mouthY + 3.2);
      ctx.lineTo(eyeCenter - 4, mouthY + 3.2); ctx.closePath(); ctx.fill();
    } else if (st === 'skeleton') {
      ctx.strokeStyle = '#181A24'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(eyeCenter - 5, mouthY + 1); ctx.lineTo(eyeCenter + 5, mouthY + 1);
      for (const tx of [-3, 0, 3]) { ctx.moveTo(eyeCenter + tx, mouthY - 1); ctx.lineTo(eyeCenter + tx, mouthY + 3); }
      ctx.stroke();
    } else if (st === 'vampire') {
      ctx.strokeStyle = PALETTE.outline; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(eyeCenter, mouthY - 0.5, 2.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(eyeCenter - 2.4, mouthY + 1); ctx.lineTo(eyeCenter - 1.6, mouthY + 3.8); ctx.lineTo(eyeCenter - 0.8, mouthY + 1.4);
      ctx.moveTo(eyeCenter + 2.4, mouthY + 1); ctx.lineTo(eyeCenter + 1.6, mouthY + 3.8); ctx.lineTo(eyeCenter + 0.8, mouthY + 1.4);
      ctx.fill();
    } else if (!fullHelmetSpace && !['penguin', 'snowman', 'santa', 'retro_plumber', 'web_hero', 'cyber_hunter', 'robot', 'knight', 'volcano'].includes(st)) {
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.6;
      if (p.stunTimer > 0) {
        ctx.beginPath(); ctx.arc(eyeCenter, mouthY + 0.5, 2.0, 0, Math.PI * 2); ctx.stroke();
      } else if (!p.grounded && (p.vy || 0) < -130 && !isCrouch) {
        ctx.fillStyle = '#D95B6B';
        ctx.beginPath(); ctx.arc(eyeCenter, mouthY - 0.5, 2.5, 0, Math.PI, false); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (isCrouch) {
        ctx.beginPath(); ctx.moveTo(eyeCenter - 2.0, mouthY + 0.5); ctx.lineTo(eyeCenter + 2.0, mouthY + 0.2); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(eyeCenter, mouthY - 0.6, 2.6, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Adorno superior nativo de cada Skin (36 Skins con coronas, cuernos, penachos, tallos, antenas!)
   */
  drawSkinCrest(ctx, skin, time, f) {
    const st = skin.style || 'classic';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    if (st === 'golden' || st === 'emperor') {
      ctx.fillStyle = '#FFE45E';
      ctx.beginPath();
      ctx.moveTo(-8, 2); ctx.lineTo(-9, -8); ctx.lineTo(-3, -3);
      ctx.lineTo(0, -10); ctx.lineTo(3, -3); ctx.lineTo(9, -8); ctx.lineTo(8, 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (st === 'crystal' || st === 'magic_student') {
      ctx.fillStyle = st === 'crystal' ? '#6E4EE8' : '#232636';
      ctx.beginPath(); ctx.moveTo(-10, 3); ctx.lineTo(f * 2, -15); ctx.lineTo(10, 3); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = st === 'crystal' ? '#6EEBFF' : '#F5C23B';
      ctx.fillRect(-9, 0.5, 18, 2.5);
    } else if (st === 'volcano' || st === 'phoenix') {
      // Cuernos de magma / cresta de fuego
      ctx.fillStyle = '#FF7B29';
      ctx.beginPath();
      ctx.moveTo(-11, 4); ctx.quadraticCurveTo(-17, -6, -10, -13); ctx.lineTo(-5, 2);
      ctx.moveTo(11, 4); ctx.quadraticCurveTo(17, -6, 10, -13); ctx.lineTo(5, 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (st === 'pumpkin_king') {
      // Tallo retorcido de calabaza + hojita 🎃
      ctx.fillStyle = '#2E8B3C';
      ctx.beginPath();
      ctx.moveTo(-3, 2); ctx.quadraticCurveTo(-2, -10, 5 * f, -11); ctx.lineTo(6 * f, -7); ctx.quadraticCurveTo(1, -6, 3, 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (st === 'xmas_elf' || st === 'forest_hero') {
      // Gorro puntiagudo largo con caída lateral (con cascabel si es Elfo!)
      ctx.fillStyle = st === 'xmas_elf' ? '#24A84B' : '#2BA84A';
      ctx.beginPath();
      ctx.moveTo(-11, 4); ctx.quadraticCurveTo(-4, -13, -16 * f, -8); ctx.lineTo(10, 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      if (st === 'xmas_elf') {
        ctx.fillStyle = '#FFD54F';
        ctx.beginPath(); ctx.arc(-16 * f, -7.5, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else if (st === 'retro_plumber') {
      // Insignia blanca con M en la gorra roja! 🍄
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(f * 3, 3, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E62E2E';
      ctx.font = '900 6.5px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('S', f * 3, 3.4);
    } else if (st === 'vampire') {
      // Peinado de pico de viuda elegante 🧛
      ctx.fillStyle = '#1A1624';
      ctx.beginPath();
      ctx.arc(0, 5, 13.5, Math.PI, 0);
      ctx.lineTo(0, 9);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (st === 'cat') {
      ctx.fillStyle = '#FFF2E6';
      ctx.beginPath();
      ctx.moveTo(-12, 4); ctx.lineTo(-9, -8.5); ctx.lineTo(-3, 2);
      ctx.moveTo(12, 4); ctx.lineTo(9, -8.5); ctx.lineTo(3, 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF9EB8';
      ctx.beginPath();
      ctx.moveTo(-10, 2); ctx.lineTo(-8.5, -4.5); ctx.lineTo(-5, 1.5);
      ctx.moveTo(10, 2); ctx.lineTo(8.5, -4.5); ctx.lineTo(5, 1.5);
      ctx.fill();
    } else if (st === 'frog') {
      for (const ox of [-7.5, 7.5]) {
        ctx.fillStyle = '#62D94A';
        ctx.beginPath(); ctx.arc(ox, -1, 5.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(ox, -1.5, 3.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.outline;
        ctx.beginPath(); ctx.arc(ox + f * 0.8, -1.5, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (st === 'pirate') {
      ctx.fillStyle = '#222838';
      ctx.beginPath(); ctx.moveTo(-16, 4); ctx.quadraticCurveTo(0, -12, 16, 4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath(); ctx.arc(0, -1, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (st === 'robot') {
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -8); ctx.stroke();
      ctx.fillStyle = '#5EEBFF';
      ctx.beginPath(); ctx.arc(0, -10, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (st === 'astronaut') {
      // Antenitas espaciales duales del Astronauta Orbital 🚀
      ctx.strokeStyle = PALETTE.outline; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-10, 4); ctx.lineTo(-12, -5);
      ctx.moveTo(10, 4); ctx.lineTo(12, -5);
      ctx.stroke();
      ctx.fillStyle = '#38E8FF';
      ctx.beginPath();
      ctx.arc(-12, -6, 2.6, 0, Math.PI * 2);
      ctx.arc(12, -6, 2.6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (st === 'cosmic') {
      // VIAJERO CÓSMICO (Legendario): Anillo orbital dorado inclinado + planeta magenta girando! 🌌
      ctx.save();
      ctx.rotate(-0.22 + Math.sin(time * 3.5) * 0.1);
      ctx.strokeStyle = '#FFE87A';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(0, -6, 15.5, 4.2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#FF94E6';
      ctx.strokeStyle = PALETTE.outline; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(Math.cos(time * 3.8) * 14.5, -6 + Math.sin(time * 3.8) * 4, 3.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (st === 'galactic') {
      // GUARDIÁN GALÁCTICO (Mítico): Aletas energéticas laterales + Estrella Supernova flotante! 🌠
      ctx.fillStyle = '#4DFFE0';
      ctx.strokeStyle = PALETTE.outline; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-11, 5); ctx.lineTo(-19, -8); ctx.lineTo(-8, -2); ctx.closePath();
      ctx.moveTo(11, 5); ctx.lineTo(19, -8); ctx.lineTo(8, -2); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Estrella de 4 puntas flotante sobre el yelmo
      const starY = -10 + Math.sin(time * 6) * 2;
      ctx.fillStyle = '#FF6CE0';
      ctx.beginPath();
      ctx.moveTo(0, starY - 6); ctx.lineTo(2.2, starY - 1.5); ctx.lineTo(6.5, starY);
      ctx.lineTo(2.2, starY + 1.5); ctx.lineTo(0, starY + 6); ctx.lineTo(-2.2, starY + 1.5);
      ctx.lineTo(-6.5, starY); ctx.lineTo(-2.2, starY - 1.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (st === 'knight') {
      // Penacho blanco/rojo grande de caballero ⚔️
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.ellipse(-f * 3, -6, 10, 5.2, -f * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (st === 'samurai') {
      ctx.strokeStyle = '#FFD54F'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, -5, 8.5, 0.25, Math.PI - 0.25); ctx.stroke();
    } else if (st === 'dragon') {
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.moveTo(-10, 3); ctx.lineTo(-14.5, -9.5); ctx.lineTo(-4, 1);
      ctx.moveTo(10, 3); ctx.lineTo(14.5, -9.5); ctx.lineTo(4, 1);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (st === 'angel') {
      const floatY = Math.sin(time * 5) * 1.5;
      ctx.strokeStyle = '#FFE45E'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(0, -9 + floatY, 11.5, 3.6, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (st === 'santa') {
      ctx.fillStyle = '#D92638';
      ctx.beginPath(); ctx.moveTo(-13, 3); ctx.quadraticCurveTo(0, -15, 13 * f, -5); ctx.lineTo(9 * f, 3); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      this.roundRect(ctx, -14, 1, 28, 5, 2.5); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(13 * f, -4.5, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (st === 'snowman') {
      // Chistera clásica del muñeco de nieve ⛄
      ctx.fillStyle = '#23293A';
      this.roundRect(ctx, -12, 1, 24, 4, 2); ctx.fill(); ctx.stroke();
      this.roundRect(ctx, -8, -10, 16, 12, 2.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E63946'; ctx.fillRect(-7.5, -2, 15, 2.8);
    } else if (st === 'reindeer') {
      ctx.strokeStyle = '#6E3C19'; ctx.lineWidth = 3;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 6, 2); ctx.lineTo(s * 12, -9); ctx.moveTo(s * 9, -4); ctx.lineTo(s * 14, -5); ctx.stroke();
      }
    } else if (st === 'thunder') {
      ctx.fillStyle = '#FFE047';
      ctx.beginPath();
      ctx.moveTo(1, -12); ctx.lineTo(-4, -3); ctx.lineTo(0, -3); ctx.lineTo(-2, 3); ctx.lineTo(5, -5); ctx.lineTo(1, -5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (st === 'pharaoh') {
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(0, -10); ctx.lineTo(4, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38B6FF';
      ctx.beginPath(); ctx.arc(0, -3, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (st === 'gingerbread') {
      // Glaseado blanco ondulado arriba de la cabecita de galleta 🍪
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 6, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (['skeleton', 'ghost_phantom', 'web_hero', 'cyber_hunter', 'saber_knight'].includes(st)) {
      // Silueta limpia sin adorno extra en la coronilla
    } else {
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath(); ctx.arc(0, -1.8, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  /**
   * HUD de Multijugador Online en vivo:
   * - Marcador compacto de la sala en la esquina superior izquierda
   * - Indicadores de borde ▲/▼ cuando tus amigos están arriba o abajo de tu cámara!
   */
  drawMultiplayerHUD(ctx, game, W, H, camLeft, camTop) {
    const mp = game.multiplayer;
    if (!mp || !mp.roomCode) return;

    const myName = game.ranking.getPlayerName();
    const racers = [
      { name: myName, meters: game.currentMeters, isMe: true, skin: game.cosmetics ? game.cosmetics.getEquippedSkin().id : 'classic' }
    ];

    for (const rp of mp.remotePlayers.values()) {
      racers.push({ name: rp.name, meters: rp.meters || 0, isMe: false, skin: rp.skin || 'classic' });

      // Indicador en borde superior/inferior si el amigo está fuera de pantalla (despejado del HUD superior)
      const sx = Math.max(82, Math.min(W - 82, rp.x + rp.w / 2 - camLeft));
      if (rp.y < camTop - 30) {
        this.drawEdgeFriendIndicator(ctx, sx, 92, `▲ ${rp.name} · ${rp.meters || 0}m`, getSkinById(rp.skin).tunic);
      } else if (rp.y > camTop + H + 30) {
        this.drawEdgeFriendIndicator(ctx, sx, H - 22, `▼ ${rp.name} · ${rp.meters || 0}m`, getSkinById(rp.skin).tunic);
      }
    }

    // Mostrar mini-tabla de carrera solo cuando hay 2+ jugadores en sala (ubicada debajo de la tarjeta del jugador)
    if (racers.length < 2) return;

    racers.sort((a, b) => b.meters - a.meters);
    const shown = racers.slice(0, 5);
    const boxW = 178;
    const boxH = 26 + shown.length * 18;
    const boxY = 152;
    const boxX = W < WORLD.width ? 14 : (WORLD.wallThickness + 12);

    ctx.save();
    ctx.fillStyle = 'rgba(255, 253, 244, 0.92)';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    this.roundRect(ctx, boxX, boxY, boxW, boxH, 11);
    ctx.fill(); ctx.stroke();

    ctx.font = '900 10px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#2482C8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🏁 CARRERA EN VIVO (${racers.length})`, boxX + 8, boxY + 13);

    shown.forEach((r, idx) => {
      const ry = boxY + 30 + idx * 18;
      ctx.fillStyle = r.isMe ? '#23943B' : PALETTE.outline;
      ctx.font = r.isMe ? '900 10.5px "Trebuchet MS", sans-serif' : '700 10px "Trebuchet MS", sans-serif';
      const crown = idx === 0 ? '👑' : `${idx + 1}.`;
      ctx.textAlign = 'left';
      ctx.fillText(`${crown} ${r.name.slice(0, 10)}`, boxX + 8, ry);
      ctx.textAlign = 'right';
      ctx.fillText(`${r.meters}m`, boxX + boxW - 10, ry);
    });
    ctx.restore();
  }

  /**
   * En móvil vertical (cuando la cámara hace zoom < 960px), avisa en el borde izquierdo o derecho
   * si viene una bala de cañón acercándose desde fuera del encuadre!
   */
  drawOffscreenProjectileWarnings(ctx, game, W, H, camLeft, camTop) {
    if (!game.projectiles || game.projectiles.length === 0) return;
    const pulse = 0.88 + Math.abs(Math.sin(game.time * 18)) * 0.2;

    for (const b of game.projectiles) {
      const sy = b.y - camTop;
      if (sy < 45 || sy > H - 90) continue;

      const comingFromLeft = b.x < camLeft - 6 && b.x > camLeft - 210 && b.vx > 0;
      const comingFromRight = b.x > camLeft + W + 6 && b.x < camLeft + W + 210 && b.vx < 0;
      if (!comingFromLeft && !comingFromRight) continue;

      const ex = comingFromLeft ? 20 : (W - 20);
      ctx.save();
      ctx.translate(ex, sy);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(255, 78, 80, 0.92)';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 2.2;
      this.roundRect(ctx, -15, -13, 30, 26, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF8D6';
      ctx.font = '900 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(comingFromLeft ? '◀!' : '!▶', 0, 1);
      ctx.restore();
    }
  }

  drawEdgeFriendIndicator(ctx, x, y, text, dotColor) {
    ctx.save();
    ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(text).width + 26;
    ctx.fillStyle = 'rgba(255, 253, 244, 0.94)';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.8;
    this.roundRect(ctx, x - w / 2, y - 11, w, 22, 11);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = dotColor || PALETTE.heroGreen;
    ctx.beginPath(); ctx.arc(x - w / 2 + 10, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 5, y + 0.5);
    ctx.restore();
  }

  drawSideWalls(ctx, camTop, H, time) {
    const W = WORLD.width;
    const wt = WORLD.wallThickness;
    const segH = 72;
    const startY = Math.floor((camTop - segH) / segH) * segH;
    const endY = camTop + H + segH;

    for (const isRight of [false, true]) {
      const wx = isRight ? W - wt : 0;

      for (let sy = startY; sy <= endY; sy += segH) {
        const meters = Math.max(0, Math.round(-sy / WORLD.pixelsPerMeter));
        const biome = getSectorForMeters(meters).biome;

        if (biome === 'core') {
          ctx.fillStyle = this.patterns.basalt;
        } else if (biome === 'cavern') {
          ctx.fillStyle = this.patterns.crystalRock;
        } else if (biome === 'city' || biome === 'nightCity') {
          ctx.fillStyle = this.patterns.brick;
        } else if (this.isSpaceBiome(biome)) {
          ctx.fillStyle = this.patterns.spaceDeck;
        } else if (biome === 'meadow' || biome === 'nightForest') {
          ctx.fillStyle = this.patterns.stone;
        } else {
          ctx.fillStyle = this.patterns.marble;
        }
        ctx.fillRect(wx, sy, wt, segH);

        const edgeX = isRight ? wx : wx + wt - 7;
        ctx.fillStyle = 'rgba(255, 253, 244, 0.36)';
        ctx.fillRect(edgeX, sy, 7, segH);

        ctx.strokeStyle = PALETTE.outline;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(wx + 2, sy, wt - 4, segH);

        const idx = Math.abs(Math.round(sy / segH));
        // Decoración lateral según el mundo (lava, cristales, hiedra, ventanas o luces espaciales!)
        if (idx % 3 === 0) {
          const lx = isRight ? wx + 5 : wx + wt - 5;
          if (biome === 'core') {
            ctx.fillStyle = PALETTE.lavaBright;
            ctx.beginPath();
            ctx.arc(lx, sy + 36, 4.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (biome === 'cavern') {
            ctx.fillStyle = PALETTE.crystalLight;
            ctx.beginPath();
            ctx.moveTo(lx, sy + 24);
            ctx.lineTo(lx + (isRight ? -9 : 9), sy + 34);
            ctx.lineTo(lx, sy + 44);
            ctx.closePath();
            ctx.fill();
          } else if (biome === 'meadow') {
            ctx.fillStyle = PALETTE.grassMain;
            ctx.strokeStyle = PALETTE.outline;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(lx, sy + 24, 6.5, 4, isRight ? -0.4 : 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (biome === 'city') {
            ctx.fillStyle = '#FFF6C4';
            ctx.strokeStyle = PALETTE.outline;
            ctx.lineWidth = 1.6;
            ctx.fillRect(wx + 12, sy + 22, wt - 24, 24);
            ctx.strokeRect(wx + 12, sy + 22, wt - 24, 24);
          } else {
            const glow = 0.65 + Math.sin(time * 4 + idx) * 0.25;
            ctx.fillStyle = `rgba(110, 235, 255, ${glow})`;
            ctx.beginPath();
            ctx.arc(lx, sy + 36, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  drawHatAccessory(ctx, hatId, time, f = 1) {
    ctx.save();
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (hatId === 'santa_hat') {
      // Gorro navideño rojo con volumen, cel-shading y pompón blanco esponjoso 🎅
      ctx.fillStyle = '#D92638';
      ctx.beginPath();
      ctx.moveTo(-14.5, 4);
      ctx.quadraticCurveTo(-2, -17, 14.5 * f, -6);
      ctx.lineTo(11 * f, 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      this.roundRect(ctx, -15.5, 0.5, 31, 6.5, 3.2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(14.5 * f, -5, 4.8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (hatId === 'reindeer_antlers') {
      // Cuernos de reno navideños con cascabel dorado/rojo 🦌
      ctx.strokeStyle = '#6E3C19';
      ctx.lineWidth = 3.5;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 6.5, 3);
        ctx.lineTo(s * 13, -11.5);
        ctx.moveTo(s * 9.5, -5);
        ctx.lineTo(s * 16.5, -6.5);
        ctx.moveTo(s * 11, -8.5);
        ctx.lineTo(s * 7.5, -14);
        ctx.stroke();
      }
      ctx.fillStyle = '#FF384C';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 1.5, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (hatId === 'xmas_tree') {
      // Mini árbol de Navidad detallado con estrella dorada y esferas 🎄
      ctx.fillStyle = '#22A846';
      ctx.beginPath();
      ctx.moveTo(-12.5, 4); ctx.lineTo(0, -6.5); ctx.lineTo(12.5, 4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2ECC5B';
      ctx.beginPath();
      ctx.moveTo(-9, -3); ctx.lineTo(0, -14.5); ctx.lineTo(9, -3); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE047';
      ctx.beginPath(); ctx.arc(0, -15.5, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF4757';
      ctx.beginPath(); ctx.arc(-4.5, 0.5, 2, 0, Math.PI * 2); ctx.arc(4.5, -5, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38E8FF';
      ctx.beginPath(); ctx.arc(2.5, 1, 1.7, 0, Math.PI * 2); ctx.fill();
    } else if (hatId === 'winter_tophat') {
      // Chistera invernal elegante con brillo y cinta carmesí 🎩
      ctx.fillStyle = '#23293A';
      this.roundRect(ctx, -15.5, 0.5, 31, 4.8, 2.2);
      ctx.fill(); ctx.stroke();
      this.roundRect(ctx, -10, -13.5, 20, 15.5, 3.2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(-7.5, -11.5, 3.5, 10);
      ctx.fillStyle = '#D92638';
      ctx.fillRect(-9.2, -3, 18.4, 3.8);
    } else if (hatId === 'royal_crown') {
      // Corona Real Dorada con joyas rubí y zafiro 👑
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath();
      ctx.moveTo(-12.5, 4);
      ctx.lineTo(-13.5, -8.5);
      ctx.lineTo(-5.5, -2);
      ctx.lineTo(0, -12);
      ctx.lineTo(5.5, -2);
      ctx.lineTo(13.5, -8.5);
      ctx.lineTo(12.5, 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF385C';
      ctx.beginPath(); ctx.arc(0, -1, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38B6FF';
      ctx.beginPath(); ctx.arc(-6.8, 0.5, 1.9, 0, Math.PI * 2); ctx.arc(6.8, 0.5, 1.9, 0, Math.PI * 2); ctx.fill();
    } else if (hatId === 'divine_halo') {
      const floatY = Math.sin(time * 6) * 2;
      ctx.strokeStyle = '#FFE866';
      ctx.shadowColor = '#FFE866';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.ellipse(0, -11 + floatY, 14, 4.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (hatId === 'planet_ring') {
      const wobble = Math.sin(time * 4) * 0.14;
      ctx.rotate(-0.22 + wobble);
      ctx.strokeStyle = '#6EEBFF';
      ctx.shadowColor = '#6EEBFF';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, -8, 18, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FF5CE0';
      ctx.beginPath();
      ctx.arc(Math.cos(time * 4) * 17, -8 + Math.sin(time * 4) * 4.8, 3.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (hatId === 'phoenix_horns') {
      ctx.fillStyle = '#FF6B2B';
      ctx.shadowColor = '#FF6B2B';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(-10, 3); ctx.quadraticCurveTo(-19, -8, -11, -15); ctx.lineTo(-4.5, 2);
      ctx.moveTo(10, 3); ctx.quadraticCurveTo(19, -8, 11, -15); ctx.lineTo(4.5, 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE866';
      ctx.beginPath();
      ctx.arc(-10, -8, 2.2, 0, Math.PI * 2); ctx.arc(10, -8, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (hatId === 'wizard_hat') {
      ctx.fillStyle = '#6B3CE0';
      this.roundRect(ctx, -17, 1, 34, 4.8, 2.5);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-11, 2); ctx.lineTo(2.5 * f, -16.5); ctx.lineTo(11, 2); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.fillRect(-10, -1.5, 20, 2.8);
      ctx.beginPath(); ctx.arc(0, -6.5, 2.6, 0, Math.PI * 2); ctx.fill();
    } else if (hatId === 'viking_helm') {
      ctx.fillStyle = '#8B9EB5';
      ctx.beginPath(); ctx.arc(0, 4, 13.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD54F';
      ctx.fillRect(-13, 1.5, 26, 3);
      ctx.fillStyle = '#FFF7E0';
      ctx.beginPath();
      ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-20.5, -5.5, -15, -13); ctx.lineTo(-9.5, -3);
      ctx.moveTo(12, 0); ctx.quadraticCurveTo(20.5, -5.5, 15, -13); ctx.lineTo(9.5, -3);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (hatId === 'space_helmet') {
      ctx.fillStyle = 'rgba(165, 236, 255, 0.30)';
      ctx.strokeStyle = '#6EEBFF';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 14, 19.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.beginPath();
      ctx.ellipse(-6, 4, 5.5, 2.5, -0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (hatId === 'cap') {
      ctx.fillStyle = '#2B8BE6';
      ctx.beginPath(); ctx.arc(0, 4.5, 13.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath(); ctx.arc(f * 3, -1.5, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1B6DC2';
      this.roundRect(ctx, f > 0 ? 0 : -19, 1.5, 19, 4.6, 2.2);
      ctx.fill(); ctx.stroke();
    } else if (hatId === 'explorer_hat') {
      ctx.fillStyle = '#B87B3E';
      this.roundRect(ctx, -18, 1, 36, 4.8, 2.5);
      ctx.fill(); ctx.stroke();
      this.roundRect(ctx, -10, -8.5, 20, 10.5, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#EA5B50';
      ctx.fillRect(-9.5, -1.8, 19, 2.8);
    } else if (hatId === 'witch_hat') {
      // Sombrero de Bruja Halloween con cinta verde neón y hebilla dorada 🧙‍♀️
      ctx.fillStyle = '#3B235E';
      this.roundRect(ctx, -19, 1, 38, 5, 2.6);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-11, 2); ctx.quadraticCurveTo(-2, -14, 7 * f, -18); ctx.lineTo(11, 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4EFF96';
      ctx.fillRect(-10.5, -2, 21, 3);
      ctx.fillStyle = '#FFE047';
      this.roundRect(ctx, -2.5, -2.6, 5, 4.2, 1); ctx.fill(); ctx.stroke();
    } else if (hatId === 'pumpkin_mask') {
      // Mini Calabaza Halloween brillante sobre la cabeza 🎃
      ctx.fillStyle = '#FF7B1C';
      ctx.beginPath(); ctx.ellipse(0, -3.5, 13.5, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2ECC5B';
      this.roundRect(ctx, -2, -16, 4, 4.5, 1.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF066';
      ctx.beginPath();
      ctx.moveTo(-6, -5); ctx.lineTo(-2, -3); ctx.lineTo(-5, -1); ctx.closePath();
      ctx.moveTo(6, -5); ctx.lineTo(2, -3); ctx.lineTo(5, -1); ctx.closePath();
      ctx.fill();
      ctx.fillRect(-4.5, 1, 9, 2);
    } else if (hatId === 'devil_horns') {
      // Cuernos rojos brillantes de Diablo 😈
      ctx.fillStyle = '#D61E3C';
      ctx.beginPath();
      ctx.moveTo(-11, 3); ctx.quadraticCurveTo(-18, -7, -10, -14); ctx.quadraticCurveTo(-10, -5, -4.5, 2);
      ctx.moveTo(11, 3); ctx.quadraticCurveTo(18, -7, 10, -14); ctx.quadraticCurveTo(10, -5, 4.5, 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (hatId === 'elf_hat') {
      // Gorro largo de Elfo Navideño verde/rojo con cascabel dorado 🧝
      ctx.fillStyle = '#24A84B';
      ctx.beginPath();
      ctx.moveTo(-14, 3); ctx.quadraticCurveTo(-2, -16, -16 * f, -10); ctx.lineTo(13, 3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E63946';
      this.roundRect(ctx, -15, 0, 30, 5.5, 2.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath(); ctx.arc(-16 * f, -9.5, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (hatId === 'retro_cap') {
      // Gorra Gamer Roja clásica con emblema blanco circular 🍄
      ctx.fillStyle = '#E62E2E';
      ctx.beginPath(); ctx.arc(0, 4.5, 14, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      this.roundRect(ctx, f > 0 ? 0 : -19, 1.5, 19, 4.6, 2.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(f * 3, -2, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E62E2E';
      ctx.font = '900 6px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('S', f * 3, -1.6);
    } else if (hatId === 'hero_hood') {
      // Gorro legendario del Héroe del Bosque con ribete dorado 🗡️
      ctx.fillStyle = '#2BA84A';
      ctx.beginPath();
      ctx.moveTo(-14, 3.5); ctx.quadraticCurveTo(-4, -14, -18 * f, -6); ctx.lineTo(13, 3.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE066';
      this.roundRect(ctx, -14.5, 1, 29, 3.8, 2); ctx.fill(); ctx.stroke();
    } else if (hatId === 'cyber_visor') {
      // Visor Cibernético Neón futurista 🕶️
      ctx.fillStyle = '#1E293B';
      this.roundRect(ctx, -15, -2, 30, 8, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38E8FF';
      ctx.shadowColor = '#38E8FF'; ctx.shadowBlur = 10;
      this.roundRect(ctx, -12, 0, 24, 4, 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  drawParticles(ctx, particles) {
    ctx.save();
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      const r = Math.max(1.5, pt.size * 0.58 * (0.45 + alpha * 0.55));
      ctx.globalAlpha = alpha;
      if (pt.glow && pt.glow > 0.45) {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = alpha * 0.28 * Math.min(1.2, pt.glow);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r * 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha;
      }
      ctx.fillStyle = pt.color;
      if (pt.shape === 'star') {
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? r * 1.45 : r * 0.55;
          const a = (k * Math.PI) / 4;
          const px = pt.x + Math.cos(a) * rad;
          const py = pt.y + Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else if (pt.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - r * 1.35);
        ctx.lineTo(pt.x + r * 0.95, pt.y);
        ctx.lineTo(pt.x, pt.y + r * 1.35);
        ctx.lineTo(pt.x - r * 0.95, pt.y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Motor Cinemático de Animaciones de Victoria (18 animaciones únicas con efectos multicapa!):
   * Se renderiza tanto en el Escenario de Victoria (#overlay-victory-stage) como en la Vista Previa
   * de la Tienda y en pantalla completa al ganar partidas!
   */
  drawVictoryFx(ctx, fx, W, H, time) {
    const progress = 1 - Math.max(0, fx.timer / Math.max(0.01, fx.duration));
    const fade = Math.min(1, fx.timer / 0.65);
    const id = fx.id || 'classic';
    const cols = fx.colors && fx.colors.length > 0 ? fx.colors : ['#FFE066', '#4EE878', '#38B6FF', '#FF5C77'];
    ctx.save();
    ctx.globalAlpha = fade;

    if (id === 'aurora_wave') {
      // Arcoíris prismático + 5 cortinas fluidas de Aurora Boreal! 🌈
      const cx = W * 0.5;
      const cy = H * 0.88;
      for (let r = 0; r < 5; r++) {
        ctx.strokeStyle = cols[r % cols.length];
        ctx.lineWidth = 7;
        ctx.globalAlpha = fade * 0.28;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(W, H) * (0.48 + r * 0.055), Math.PI, 0);
        ctx.stroke();
      }
      for (let i = 0; i < 5; i++) {
        const yBase = H * (0.14 + i * 0.12);
        ctx.strokeStyle = cols[i % cols.length];
        ctx.lineWidth = 16;
        ctx.globalAlpha = fade * 0.34;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 20) {
          const y = yBase + Math.sin(x * 0.02 + time * 4.2 + i * 1.3) * 18 + Math.cos(x * 0.01 - time * 2.4) * 8;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (id === 'supernova_bang') {
      // Brazos de galaxia espiral girando + ondas expansivas de plasma + planetas orbitando! 🌌
      const cx = W * 0.5;
      const cy = H * 0.46;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.85);
      for (let arm = 0; arm < 4; arm++) {
        ctx.rotate(Math.PI / 2);
        ctx.strokeStyle = arm % 2 === 0 ? '#FF38A8' : '#38F2FF';
        ctx.lineWidth = 5;
        ctx.globalAlpha = fade * 0.38;
        ctx.beginPath();
        for (let t = 0; t < 24; t++) {
          const a = t * 0.22;
          const r = t * 4.6;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r * 0.65;
          if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
      // Ondas de choque pulsantes continuas
      for (let w = 0; w < 2; w++) {
        const p = (time * 0.75 + w * 0.5) % 1;
        const rad = 18 + p * Math.max(W, H) * 0.58;
        ctx.strokeStyle = w === 0 ? '#6EEBFF' : '#FF4CA8';
        ctx.lineWidth = 7 * (1 - p * 0.75);
        ctx.globalAlpha = fade * (1 - p) * 0.75;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      }
      // 3 mini-planetas orbitando alrededor
      for (let pl = 0; pl < 3; pl++) {
        const a = time * (1.7 + pl * 0.5) + pl * 2.1;
        const rx = cx + Math.cos(a) * (72 + pl * 26);
        const ry = cy + Math.sin(a) * (24 + pl * 9);
        ctx.globalAlpha = fade * 0.92;
        ctx.fillStyle = cols[pl % cols.length];
        ctx.beginPath(); ctx.arc(rx, ry, 5.5 - pl * 0.8, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'fireworks') {
      // 6 fuegos artificiales crisantemo escalonados con doble anillo y destello en el cielo! 🎆
      for (let b = 0; b < 6; b++) {
        const bx = W * (0.14 + (b * 0.145));
        const by = H * (0.18 + ((b * 37) % 3) * 0.14);
        const phase = (time * 0.95 + b * 0.19) % 1;
        const col = cols[b % cols.length];
        if (phase < 0.22) {
          // Cohete subiendo antes de explotar!
          const rp = phase / 0.22;
          const ry = H - (H - by) * rp;
          ctx.strokeStyle = '#FFF7B8';
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = fade * 0.85;
          ctx.beginPath(); ctx.moveTo(bx, ry); ctx.lineTo(bx, ry + 18); ctx.stroke();
        } else {
          const ep = (phase - 0.22) / 0.78;
          const rad = ep * 68;
          const alpha = fade * (1 - ep);
          // Destello central
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * 0.26;
          ctx.beginPath(); ctx.arc(bx, by, rad * 0.75, 0, Math.PI * 2); ctx.fill();
          // Rayos crisantemo + puntas brillantes
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.6;
          ctx.globalAlpha = alpha;
          for (let k = 0; k < 14; k++) {
            const a = (k * Math.PI * 2) / 14;
            const rIn = rad * 0.36;
            const rOut = rad * (k % 2 === 0 ? 1 : 0.72);
            const ex = bx + Math.cos(a) * rOut;
            const ey = by + Math.sin(a) * rOut + ep * ep * 14;
            ctx.beginPath();
            ctx.moveTo(bx + Math.cos(a) * rIn, by + Math.sin(a) * rIn + ep * ep * 8);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath(); ctx.arc(ex, ey, 1.8, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    } else if (id === 'thunderstorm') {
      // Relámpago destellante + rayos ramificados de alto voltaje + anillo eléctrico! ⚡
      const flash = Math.pow(Math.abs(Math.sin(time * 9.5)), 6);
      if (flash > 0.3) {
        ctx.fillStyle = `rgba(190, 235, 255, ${flash * 0.25 * fade})`;
        ctx.fillRect(0, 0, W, H);
      }
      for (let b = 0; b < 4; b++) {
        const active = Math.sin(time * 12 + b * 2.1) > -0.2;
        if (!active) continue;
        let lx = W * (0.14 + b * 0.24);
        let ly = 0;
        const pts = [[lx, ly]];
        for (let s = 0; s < 6; s++) {
          lx += Math.sin(time * 24 + s * 3.1 + b * 1.7) * 20;
          ly += H * 0.14;
          pts.push([lx, ly]);
        }
        ctx.strokeStyle = '#5CEBFF';
        ctx.lineWidth = 6;
        ctx.globalAlpha = fade * 0.45;
        ctx.beginPath();
        pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
        ctx.strokeStyle = '#FFF9A6';
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = fade * 0.95;
        ctx.stroke();
      }
    } else if (id === 'xmas_snowstorm') {
      // Aurora navideña roja/verde + copos de nieve cristalinos en varias profundidades! ❄️🎄
      for (let r = 0; r < 2; r++) {
        ctx.strokeStyle = r === 0 ? '#35C44F' : '#FF3B4E';
        ctx.lineWidth = 18;
        ctx.globalAlpha = fade * 0.2;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const y = H * (0.18 + r * 0.16) + Math.sin(x * 0.02 + time * 3 + r * 2) * 16;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 40; i++) {
        const depth = 0.5 + (i % 3) * 0.45;
        const sx = ((i * 67 + time * 36 * depth + Math.sin(time * 2.5 + i) * 14) % (W + 30)) - 15;
        const sy = ((i * 53 + time * 72 * depth) % (H + 30)) - 15;
        ctx.globalAlpha = fade * (0.45 + depth * 0.35);
        ctx.fillStyle = '#FFFFFF';
        if (i % 5 === 0) {
          // Copo cristalino de 6 puntas
          ctx.strokeStyle = '#E0FAFF';
          ctx.lineWidth = 1.5;
          const sz = 4.5 * depth;
          ctx.beginPath();
          for (let a = 0; a < 3; a++) {
            const ang = (a * Math.PI) / 3 + time * 0.8;
            ctx.moveTo(sx - Math.cos(ang) * sz, sy - Math.sin(ang) * sz);
            ctx.lineTo(sx + Math.cos(ang) * sz, sy + Math.sin(ang) * sz);
          }
          ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(sx, sy, 2.2 * depth, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (id === 'disco_party') {
      // ¡BOLA DISCO GIRATORIA + 4 REFLECTORES DE COLORES + ECUALIZADOR NEÓN! 🪩
      const cx = W * 0.5;
      // 4 haces de luz cruzándose desde las esquinas superiores
      for (let i = 0; i < 4; i++) {
        const originX = i < 2 ? W * 0.12 : W * 0.88;
        const sweep = Math.sin(time * (2.6 + i * 0.4) + i * 1.5) * 0.55;
        ctx.save();
        ctx.translate(originX, 0);
        ctx.rotate(sweep + (i < 2 ? -0.35 : 0.35));
        ctx.fillStyle = cols[i % cols.length];
        ctx.globalAlpha = fade * 0.22;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(-28, H * 1.25); ctx.lineTo(28, H * 1.25); ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Barras ecualizadoras de pista disco al fondo
      const bars = 12;
      const bw = W / bars;
      for (let b = 0; b < bars; b++) {
        const bh = 18 + Math.abs(Math.sin(time * 6.5 + b * 0.8)) * 42;
        ctx.fillStyle = cols[b % cols.length];
        ctx.globalAlpha = fade * 0.28;
        ctx.fillRect(b * bw + 3, H - bh, bw - 6, bh);
      }
      // Bola Disco brillante colgando del techo!
      ctx.globalAlpha = fade;
      ctx.strokeStyle = '#DCE6F2'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, 22); ctx.stroke();
      const ballGrad = ctx.createRadialGradient(cx - 5, 26, 2, cx, 32, 18);
      ballGrad.addColorStop(0, '#FFFFFF');
      ballGrad.addColorStop(0.6, '#B8CEE6');
      ballGrad.addColorStop(1, '#4A5E7A');
      ctx.fillStyle = ballGrad;
      ctx.beginPath(); ctx.arc(cx, 32, 16, 0, Math.PI * 2); ctx.fill();
      // Cuadritos espejados rotando en la bola disco
      for (let r = -1; r <= 1; r++) {
        for (let c = -2; c <= 2; c++) {
          const sx = cx + ((c * 6 + time * 18) % 24) - 12;
          const sy = 32 + r * 5.5;
          if ((sx - cx) * (sx - cx) + (sy - 32) * (sy - 32) < 190) {
            ctx.fillStyle = (Math.floor(time * 8 + c + r) % 2 === 0) ? '#FFFFFF' : cols[Math.abs(c + r) % cols.length];
            ctx.fillRect(sx - 2, sy - 2, 4, 3.6);
          }
        }
      }
    } else if (id === 'halloween_moon') {
      // LUNA LLENA DE COSECHA GIGANTE + MURCIÉLAGOS VOLANDO + NIEBLA MÍSTICA! 🎃
      const mx = W * 0.5;
      const my = H * 0.38;
      const halo = ctx.createRadialGradient(mx, my, 24, mx, my, 92);
      halo.addColorStop(0, 'rgba(255, 174, 66, 0.58)');
      halo.addColorStop(0.55, 'rgba(255, 110, 28, 0.24)');
      halo.addColorStop(1, 'rgba(255, 110, 28, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(mx, my, 92, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFBE4F';
      ctx.globalAlpha = fade * 0.92;
      ctx.beginPath(); ctx.arc(mx, my, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(204, 118, 28, 0.35)';
      ctx.beginPath(); ctx.arc(mx - 14, my - 10, 10, 0, Math.PI * 2); ctx.arc(mx + 16, my + 8, 7, 0, Math.PI * 2); ctx.fill();
      // 5 murciélagos aleteando frente a la luna!
      ctx.fillStyle = '#1B0D2B';
      for (let b = 0; b < 5; b++) {
        const bx = ((b * 78 + time * (48 + b * 9)) % (W + 40)) - 20;
        const by = H * (0.14 + (b % 3) * 0.14) + Math.sin(time * 5 + b) * 9;
        const wing = Math.sin(time * 18 + b * 1.4) * 5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx - 6, by - 7 + wing, bx - 12, by + wing * 0.4);
        ctx.quadraticCurveTo(bx - 5, by + 3, bx, by + 2);
        ctx.quadraticCurveTo(bx + 5, by + 3, bx + 12, by + wing * 0.4);
        ctx.quadraticCurveTo(bx + 6, by - 7 + wing, bx, by);
        ctx.fill();
      }
      // Niebla morada/verde espectral en la base
      const mist = ctx.createLinearGradient(0, H * 0.65, 0, H);
      mist.addColorStop(0, 'rgba(78, 255, 150, 0)');
      mist.addColorStop(1, 'rgba(78, 255, 150, 0.25)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, H * 0.65, W, H * 0.35);
    } else if (id === 'candy_rain') {
      // LLUVIA DE CARAMELOS Y BASTONES NAVIDEÑOS GIRANDO! 🍬
      for (let i = 0; i < 18; i++) {
        const cx = ((i * 59 + Math.sin(time * 2.5 + i) * 18) % (W + 20)) - 10;
        const cy = ((i * 41 + time * (68 + (i % 4) * 15)) % (H + 30)) - 15;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(time * 2.5 + i);
        ctx.globalAlpha = fade * 0.9;
        if (i % 2 === 0) {
          // Caramelo espiral menta/fresa
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = i % 4 === 0 ? '#FF3B6B' : '#2ECC71';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, Math.PI * 1.4); ctx.stroke();
        } else {
          // Bastón navideño
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -4); ctx.arc(3, -4, 3, Math.PI, 0, false); ctx.stroke();
          ctx.strokeStyle = '#FF2E4C'; ctx.lineWidth = 1.8; ctx.setLineDash([2.5, 2.5]); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }
    } else if (id === 'arcade_win') {
      // REJILLA RETRO SYNTHWAVE 8-BIT + MONEDAS PIXEL + POPUPS "LEVEL UP!" 🎮
      const horizonY = H * 0.62;
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.34)';
      ctx.lineWidth = 1.5;
      // Líneas horizontales desplazándose
      for (let r = 0; r < 6; r++) {
        const p = ((r / 6) + time * 0.55) % 1;
        const y = horizonY + p * p * (H - horizonY);
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      // Líneas de perspectiva radiales
      for (let c = -5; c <= 5; c++) {
        ctx.beginPath(); ctx.moveTo(W * 0.5 + c * 14, horizonY); ctx.lineTo(W * 0.5 + c * 68, H); ctx.stroke();
      }
      // Estrellas pixeladas y textos retro flotantes
      ctx.font = '900 10px monospace';
      ctx.textAlign = 'center';
      const labels = ['+1000', '1UP!', 'WIN!', 'GG!'];
      for (let i = 0; i < 4; i++) {
        const p = (time * 0.65 + i * 0.25) % 1;
        const lx = W * (0.16 + i * 0.22);
        const ly = H * 0.58 - p * 68;
        ctx.globalAlpha = fade * (1 - p);
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillText(labels[i], lx, ly);
      }
      // Cubitos pixel flotantes
      for (let i = 0; i < 20; i++) {
        const px = ((i * 53 + time * 55) % (W + 16)) - 8;
        const py = ((i * 37 + Math.sin(time * 4 + i) * 20) % horizonY);
        ctx.fillStyle = cols[i % cols.length];
        ctx.globalAlpha = fade * 0.78;
        ctx.fillRect(px, py, 6, 6);
      }
    } else if (id === 'haunted_portal') {
      // VÓRTICE ESPECTRAL VERDE/MORADO GIRATORIO + 4 FANTASMITAS ORBITANDO! 👻
      const cx = W * 0.5;
      const cy = H * 0.48;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-time * 2.2);
      for (let ring = 0; ring < 3; ring++) {
        ctx.strokeStyle = ring % 2 === 0 ? '#4EFF96' : '#A855F7';
        ctx.lineWidth = 5 - ring;
        ctx.globalAlpha = fade * 0.5;
        ctx.setLineDash([16, 10]);
        ctx.beginPath(); ctx.arc(0, 0, 32 + ring * 22, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
      // 4 fantasmitas translúcidos tiernos girando
      for (let g = 0; g < 4; g++) {
        const a = time * 1.9 + (g * Math.PI) / 2;
        const gx = cx + Math.cos(a) * 82;
        const gy = cy + Math.sin(a) * 32;
        ctx.globalAlpha = fade * 0.78;
        ctx.fillStyle = '#E0FCFF';
        ctx.beginPath();
        ctx.arc(gx, gy - 4, 8, Math.PI, 0);
        ctx.lineTo(gx + 8, gy + 6);
        ctx.lineTo(gx + 3, gy + 3);
        ctx.lineTo(gx, gy + 6);
        ctx.lineTo(gx - 3, gy + 3);
        ctx.lineTo(gx - 8, gy + 6);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1E1B3A';
        ctx.beginPath(); ctx.arc(gx - 2.6, gy - 3, 1.5, 0, Math.PI * 2); ctx.arc(gx + 2.6, gy - 3, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'samurai_petals') {
      // SOL CARMESÍ JAPONÉS + TORMENTA DE PÉTALOS SAKURA + DESTELLO DE KATANA! 🌸
      const cx = W * 0.5;
      const cy = H * 0.45;
      ctx.fillStyle = '#E63946';
      ctx.globalAlpha = fade * 0.82;
      ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.fill();
      // Destello diagonal de corte de katana cada 1.4s
      const slashPhase = (time * 0.72) % 1;
      if (slashPhase < 0.22) {
        const sp = slashPhase / 0.22;
        ctx.strokeStyle = '#FFFDF5';
        ctx.shadowColor = '#FFB8D2'; ctx.shadowBlur = 14;
        ctx.lineWidth = 4 * (1 - sp * 0.6);
        ctx.globalAlpha = fade * (1 - sp);
        ctx.beginPath();
        ctx.moveTo(W * 0.14, H * 0.74);
        ctx.lineTo(W * 0.14 + W * 0.72 * Math.min(1, sp * 1.6), H * 0.74 - H * 0.56 * Math.min(1, sp * 1.6));
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      // Pétalos de cerezo danzando con el viento
      for (let p = 0; p < 28; p++) {
        const px = ((p * 47 + time * (68 + (p % 4) * 14)) % (W + 30)) - 15;
        const py = ((p * 31 + time * (32 + (p % 3) * 10) + Math.sin(time * 4 + p) * 12) % (H + 20)) - 10;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(time * 3 + p);
        ctx.fillStyle = p % 3 === 0 ? '#FFE8F0' : '#FF94BA';
        ctx.globalAlpha = fade * 0.88;
        ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 2.7, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else if (id === 'phoenix_rise') {
      // ¡ENORMES ALAS DE FÉNIX EN LLAMAS DESPLEGÁNDOSE DETRÁS DEL CAMPEÓN + COLUMNAS DE FUEGO! 🔥
      const cx = W * 0.5;
      const cy = H * 0.52;
      const flap = Math.sin(time * 6.5) * 0.14;
      // Resplandor volcánico inferior
      const grad = ctx.createLinearGradient(0, H, 0, H * 0.25);
      grad.addColorStop(0, 'rgba(255, 68, 24, 0.58)');
      grad.addColorStop(0.55, 'rgba(255, 178, 36, 0.24)');
      grad.addColorStop(1, 'rgba(255, 196, 46, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, H * 0.25, W, H * 0.75);
      // Alas gigantes de fuego simétricas
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(s * (-0.15 + flap));
        for (let layer = 0; layer < 2; layer++) {
          ctx.fillStyle = layer === 0 ? 'rgba(255, 72, 24, 0.72)' : 'rgba(255, 224, 82, 0.80)';
          const sc = layer === 0 ? 1 : 0.72;
          ctx.beginPath();
          ctx.moveTo(0, 8);
          ctx.quadraticCurveTo(s * 68 * sc, -66 * sc, s * 124 * sc, -24 * sc);
          ctx.quadraticCurveTo(s * 96 * sc, 2 * sc, s * 102 * sc, 22 * sc);
          ctx.quadraticCurveTo(s * 62 * sc, 26 * sc, s * 64 * sc, 42 * sc);
          ctx.quadraticCurveTo(s * 28 * sc, 36 * sc, 0, 22);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      // Brasas ardientes subiendo
      for (let e = 0; e < 24; e++) {
        const ex = ((e * 53 + Math.sin(time * 4 + e) * 18) % W);
        const ey = H - ((e * 39 + time * (92 + (e % 4) * 20)) % (H + 20));
        ctx.fillStyle = e % 2 === 0 ? '#FFE85E' : '#FF6B2B';
        ctx.globalAlpha = fade * 0.85;
        ctx.beginPath(); ctx.arc(ex, ey, 2.5 + (e % 3), 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'laser_saber') {
      // ¡TÚNEL DE HIPERESPACIO A VELOCIDAD LUZ + 2 SABLES LÁSER CRUZADOS BRILLANDO! ⚔️
      const cx = W * 0.5;
      const cy = H * 0.48;
      // Estrellas estiradas en salto hiperespacial
      ctx.strokeStyle = '#DFF7FF';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI * 2) / 32 + 0.13;
        const p = (time * 1.4 + (i * 0.17)) % 1;
        const r1 = 16 + p * 120;
        const r2 = r1 + 14 + p * 34;
        ctx.globalAlpha = fade * p * 0.85;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.72);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2 * 0.72);
        ctx.stroke();
      }
      // Sables de plasma cruzados detrás del campeón!
      const glowPulse = 10 + Math.sin(time * 16) * 4;
      for (const [x1, y1, x2, y2, col] of [
        [cx - 86, cy + 52, cx + 82, cy - 58, '#38E8FF'],
        [cx + 86, cy + 52, cx - 82, cy - 58, '#FF3B8D']
      ]) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.shadowColor = col; ctx.shadowBlur = glowPulse;
        ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.globalAlpha = fade * 0.85;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.restore();
      }
    } else if (id === 'starfall') {
      // LLUVIA DE 12 ESTRELLAS FUGACES + ESTRELLAS DE DESEO DESTELLANTES! 🌠
      for (let i = 0; i < 12; i++) {
        const p = (time * 0.95 + i * 0.13) % 1;
        const sx = W * (0.04 + (i % 6) * 0.18) + p * 115;
        const sy = -16 + p * (H * 0.95);
        const alpha = fade * Math.sin(p * Math.PI);
        ctx.strokeStyle = i % 2 === 0 ? '#FFF4A3' : '#7CEEFF';
        ctx.lineWidth = 3;
        ctx.globalAlpha = alpha;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 34, sy - 38); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'golden_rain') {
      // ¡FUENTE DE MONEDAS DE ORO GIRATORIAS Y DIAMANTES BRILLANTES! 💰
      for (let i = 0; i < 22; i++) {
        const cx = ((i * 49 + Math.sin(time * 2.2 + i) * 14) % (W + 16)) - 8;
        const cy = ((i * 37 + time * (82 + (i % 4) * 18)) % (H + 24)) - 12;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalAlpha = fade * 0.94;
        if (i % 4 === 0) {
          // Diamante celeste brillante
          ctx.fillStyle = '#6EEBFF';
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(5.5, 0); ctx.lineTo(0, 6.5); ctx.lineTo(-5.5, 0); ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else {
          // Moneda dorada girando en 3D (efecto cos en escala X!)
          const spin = Math.max(0.22, Math.abs(Math.cos(time * 5.5 + i)));
          ctx.scale(spin, 1);
          ctx.fillStyle = '#FFD23F';
          ctx.strokeStyle = '#9E5E08'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFF7B8';
          ctx.beginPath(); ctx.arc(-1.5, -1.5, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    } else if (id === 'dragon_roar') {
      // ¡FURIA DE DRAGÓN MÍTICA: OJOS DE DRAGÓN EN EL CIELO + DOBLE ESPIRAL DE FUEGO Y ESMERALDA! 🐉
      const cx = W * 0.5;
      const cy = H * 0.30;
      // Ojos brillantes de dragón apareciendo en el cielo oscuro
      const eyeGlow = 0.65 + Math.sin(time * 6) * 0.3;
      ctx.save();
      ctx.globalAlpha = fade * eyeGlow;
      ctx.fillStyle = '#FFE047';
      ctx.shadowColor = '#FF5A2B'; ctx.shadowBlur = 16;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 22, cy + 5);
        ctx.quadraticCurveTo(cx + s * 46, cy - 12, cx + s * 64, cy - 6);
        ctx.quadraticCurveTo(cx + s * 46, cy + 12, cx + s * 22, cy + 5);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#3B0808';
        ctx.beginPath(); ctx.ellipse(cx + s * 42, cy, 2.5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFE047';
      }
      ctx.restore();
      // Doble hélice de fuego esmeralda y magma subiendo alrededor del campeón!
      for (let k = 0; k < 2; k++) {
        ctx.strokeStyle = k === 0 ? '#FF6B2B' : '#4EFF96';
        ctx.lineWidth = 5;
        ctx.globalAlpha = fade * 0.68;
        ctx.beginPath();
        for (let y = H; y >= H * 0.16; y -= 8) {
          const x = cx + Math.sin(y * 0.045 - time * 7.5 + k * Math.PI) * (54 + (H - y) * 0.12);
          if (y === H) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (id === 'celestial_ascension') {
      // ¡ASCENSIÓN DIVINA MÍTICA: PILAR DE LUZ CELESTIAL + RUNAS SAGRADAS GIRATORIAS + PLUMAS DE ORO! 👼
      const cx = W * 0.5;
      // Pilar luminoso bajando del cielo
      const beamGrad = ctx.createLinearGradient(0, 0, 0, H);
      beamGrad.addColorStop(0, 'rgba(255, 250, 200, 0.72)');
      beamGrad.addColorStop(0.65, 'rgba(255, 232, 130, 0.34)');
      beamGrad.addColorStop(1, 'rgba(255, 232, 130, 0.08)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 56, 0); ctx.lineTo(cx + 56, 0);
      ctx.lineTo(cx + 96, H); ctx.lineTo(cx - 96, H);
      ctx.closePath(); ctx.fill();
      // Círculo sagrado dorado giratorio detrás del campeón
      ctx.save();
      ctx.translate(cx, H * 0.47);
      ctx.rotate(time * 0.9);
      ctx.strokeStyle = '#FFE875';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = fade * 0.75;
      ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(Math.cos(a) * 56, Math.sin(a) * 56, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // Plumas doradas/blancas descendiendo suavemente
      for (let f = 0; f < 16; f++) {
        const fxX = ((f * 57 + Math.sin(time * 2.2 + f) * 26) % (W + 20)) - 10;
        const fxY = ((f * 37 + time * 42) % (H + 20)) - 10;
        ctx.save();
        ctx.translate(fxX, fxY);
        ctx.rotate(Math.sin(time * 3 + f) * 0.55);
        ctx.fillStyle = f % 2 === 0 ? '#FFFFFF' : '#FFF09E';
        ctx.globalAlpha = fade * 0.88;
        ctx.beginPath(); ctx.ellipse(0, 0, 7, 2.6, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /**
   * Escenario Cinemático de Victoria (visible para TODOS en la sala antes del podio y en Tienda!):
   * - Fondo, aura del pedestal, efectos y COREOGRAFÍA DEL PERSONAJE personalizados por cada Victoria!
   */
  renderVictoryStageFrame(stageCanvas, opts, elapsedSec, durationSec = 3.8) {
    if (!stageCanvas) return;
    const ctx = stageCanvas.getContext('2d');
    const W = stageCanvas.width;
    const H = stageCanvas.height;
    const victory = getVictoryById(opts.victory || 'classic');
    const trail = getTrailById(opts.trail || 'classic');
    const vid = victory.id;

    // 1. Fondo temático único para cada una de las 18 Victorias
    const bgPresets = {
      xmas_snowstorm:      ['#102C4F', '#1F5180', '#70B5E0'],
      disco_party:         ['#14082E', '#3A1166', '#8A1C7C'],
      halloween_moon:      ['#150A26', '#2F144F', '#6B2446'],
      candy_rain:          ['#3B1A4F', '#8C3578', '#E88CB8'],
      fireworks:           ['#0B102E', '#1B2559', '#382666'],
      arcade_win:          ['#080E33', '#152B6E', '#265CA8'],
      haunted_portal:      ['#0B1624', '#1A2B47', '#26544F'],
      thunderstorm:        ['#0F1733', '#1E2D59', '#3D4D7A'],
      samurai_petals:      ['#2E0E1D', '#6E1E36', '#C9575B'],
      phoenix_rise:        ['#2E090C', '#781B12', '#E06B1C'],
      laser_saber:         ['#06091A', '#111A3D', '#24295E'],
      starfall:            ['#0D1436', '#1F2F6B', '#464C99'],
      golden_rain:         ['#2B1806', '#6E420D', '#C98A1A'],
      aurora_wave:         ['#081C30', '#12425E', '#23667A'],
      dragon_roar:         ['#140A12', '#3B1418', '#194A32'],
      supernova_bang:      ['#060416', '#1E0C4A', '#521A75'],
      celestial_ascension: ['#2E64B5', '#68B0F2', '#FFF4C2'],
      classic:             ['#1E5AA8', '#3F96E8', '#99DCFF']
    };
    const [cTop, cMid, cBot] = bgPresets[vid] || bgPresets.classic;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, cTop);
    bg.addColorStop(0.55, cMid);
    bg.addColorStop(1, cBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. Rayos radiales giratorios suaves detrás del escenario
    ctx.save();
    ctx.translate(W / 2, H * 0.54);
    ctx.rotate(elapsedSec * 0.45);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 240, 160, 0.12)' : 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(-24, -W); ctx.lineTo(24, -W); ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Animación de Victoria cinemática principal de fondo!
    this.drawVictoryFx(ctx, {
      id: vid,
      colors: victory.colors,
      timer: Math.max(0.2, durationSec - (elapsedSec % durationSec)),
      duration: durationSec
    }, W, H, elapsedSec);

    // 4. Confeti suave de apoyo (en las victorias que no tienen su propia lluvia densa)
    const selfDense = ['xmas_snowstorm', 'candy_rain', 'samurai_petals', 'golden_rain', 'celestial_ascension'].includes(vid);
    if (!selfDense) {
      const vCols = victory.colors || ['#FFE066', '#4EE878', '#38B6FF', '#FF5C77'];
      ctx.save();
      for (let i = 0; i < 24; i++) {
        const seed = i * 1.73;
        const px = ((i * 43 + Math.sin(elapsedSec * 2 + seed) * 22 + elapsedSec * (16 + (i % 5) * 5)) % (W + 20)) - 10;
        const py = ((i * 29 + elapsedSec * (50 + (i % 4) * 16)) % (H + 20)) - 10;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(elapsedSec * (3 + (i % 3)) + seed);
        ctx.fillStyle = vCols[i % vCols.length];
        ctx.globalAlpha = 0.85;
        ctx.fillRect(-3.5, -2, 7, 4);
        ctx.restore();
      }
      ctx.restore();
    }

    // 5. Pedestal Dorado #1 del Campeón + Aura luminosa temática (escalado limpio al alto del canvas!)
    const stageFit = Math.min(1, H / 215);
    const pedH = Math.round(42 * stageFit);
    const pedY = H - pedH;
    const auraCol = (victory.colors && victory.colors[0]) || '#FFE066';
    ctx.save();
    const pedAura = ctx.createRadialGradient(W / 2, pedY - 6, 8, W / 2, pedY - 6, 86 * stageFit);
    pedAura.addColorStop(0, auraCol);
    pedAura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = 0.35 + Math.sin(elapsedSec * 5) * 0.12;
    ctx.fillStyle = pedAura;
    ctx.beginPath(); ctx.ellipse(W / 2, pedY - 4, 86 * stageFit, 18 * stageFit, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    const pedW = Math.round(146 * stageFit);
    const pedGrad = ctx.createLinearGradient(0, pedY, 0, H);
    pedGrad.addColorStop(0, '#FFF09E');
    pedGrad.addColorStop(0.45, '#F5B82E');
    pedGrad.addColorStop(1, '#B8720C');
    ctx.fillStyle = pedGrad;
    ctx.strokeStyle = '#5E3606';
    ctx.lineWidth = 2.6;
    this.roundRect(ctx, W / 2 - pedW / 2, pedY, pedW, pedH + 8, 12);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#FFF9D6';
    this.roundRect(ctx, W / 2 - pedW / 2 - 5, pedY - 5, pedW + 10, 10, 5);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#5E3606';
    ctx.font = `900 ${Math.round(18 * stageFit)}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👑 #1', W / 2, pedY + pedH * 0.54);
    ctx.restore();

    // 6. Coreografía personalizada del Personaje según la Victoria equipada!
    const isLevitate = ['phoenix_rise', 'supernova_bang', 'celestial_ascension', 'dragon_roar', 'haunted_portal', 'laser_saber'].includes(vid);
    const isDisco = vid === 'disco_party';
    const isElectric = vid === 'thunderstorm';
    const isFastHop = vid === 'candy_rain' || vid === 'arcade_win';

    let hopHeight = 0;
    let squash = 1;
    let heroTilt = 0;
    let heroVy = -180;
    let facing = Math.floor(elapsedSec * 0.9) % 2 === 0 ? 1 : -1;

    if (isLevitate) {
      // ¡Levitación heroica con brazos en alto y aura orbital bajo los pies!
      hopHeight = (16 + Math.sin(elapsedSec * 3.4) * 7) * stageFit;
      squash = 1.04 + Math.sin(elapsedSec * 3.4) * 0.03;
      heroTilt = Math.sin(elapsedSec * 2.2) * 0.08;
      heroVy = -240;
      facing = Math.floor(elapsedSec * 0.6) % 2 === 0 ? 1 : -1;
      // Aro mágico luminoso girando bajo las botas al levitar!
      ctx.save();
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.ellipse(W / 2, pedY - 5, (34 + Math.sin(elapsedSec * 6) * 4) * stageFit, 6.5 * stageFit, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (isDisco) {
      // Baile disco rítmico balanceándose de lado a lado!
      const beat = elapsedSec * 4.4;
      hopHeight = Math.abs(Math.sin(beat)) * 14 * stageFit;
      heroTilt = Math.sin(beat * 0.5) * 0.16;
      squash = 0.94 + Math.abs(Math.sin(beat)) * 0.12;
      facing = Math.sin(beat * 0.5) >= 0 ? 1 : -1;
      heroVy = hopHeight > 5 ? -200 : 0;
    } else if (isElectric) {
      // Supercarga eléctrica vibrante sobre el pedestal!
      hopHeight = (12 + Math.sin(elapsedSec * 5) * 5) * stageFit;
      heroTilt = Math.sin(elapsedSec * 32) * 0.05;
      heroVy = -220;
      ctx.save();
      ctx.strokeStyle = '#FFF475';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2, pedY - 40 * stageFit - hopHeight, (40 + Math.sin(elapsedSec * 22) * 4) * stageFit, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      const hopSpeed = isFastHop ? 3.1 : 2.15;
      const hopCycle = (elapsedSec * hopSpeed) % 1;
      hopHeight = Math.sin(hopCycle * Math.PI) * (isFastHop ? 24 : 26) * stageFit;
      squash = hopCycle < 0.14 ? 0.88 : (hopCycle > 0.86 ? 0.90 : 1.0 + Math.sin(hopCycle * Math.PI) * 0.1);
      heroVy = hopCycle < 0.5 ? -220 : 180;
    }

    // Chispas de la Estela equipada orbitando al campeón
    const tCols = trail && trail.colors && trail.colors.length > 0 ? trail.colors : (victory.colors || ['#FFFDF4', '#FFE066']);
    if (!trail || trail.shape !== 'none') {
      ctx.save();
      for (let k = 0; k < 10; k++) {
        const a = elapsedSec * 3.5 + (k * Math.PI * 2) / 10;
        const rx = W / 2 + Math.cos(a) * (42 + Math.sin(elapsedSec * 5 + k) * 7) * stageFit;
        const ry = (pedY - 38 * stageFit - hopHeight * 0.65) + Math.sin(a) * 16 * stageFit;
        ctx.fillStyle = tCols[k % tCols.length];
        ctx.globalAlpha = 0.72;
        ctx.beginPath(); ctx.arc(rx, ry, 3.6 * stageFit, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 7. Personaje del Ganador en GRANDE (escalado limpio para 0 recortes tanto en Tienda como en Podio!)
    const stretchX = 1 / Math.sqrt(squash);
    const heroScale = 2.15 * stageFit;
    ctx.save();
    ctx.translate(W / 2, pedY - 4 - hopHeight);
    ctx.rotate(heroTilt);
    ctx.scale(heroScale, heroScale);
    this.drawHero(ctx, {
      x: -17,
      y: -44,
      w: 34,
      h: 44,
      vx: facing * 60,
      vy: heroVy,
      facing,
      grounded: hopHeight < 2,
      crouching: false,
      crouchBlend: 0,
      runCycle: elapsedSec * 12,
      scaleX: stretchX,
      scaleY: squash,
      stunTimer: 0,
      invulnTimer: 0,
      freezeTimer: 0,
      stickyTimer: 0,
      bubbleTimer: 0,
      confuseTimer: 0,
      antennaAngle: Math.sin(elapsedSec * 9) * 0.35,
      emote: null,
      emoteTimer: 0
    }, elapsedSec, 0, false, opts.skin || 'classic', null, opts.hat || 'none', opts.boots || 'classic', opts.shirt || 'none', opts.backpack || 'none');
    ctx.restore();
  }

  /**
   * Vista previa animada en vivo dentro del modal de confirmación de compra de la Tienda:
   * soporta las 8 categorías (skins, hats, shirts, backpacks, boots, trails, icons, victories)!
   */
  renderShopItemPreviewFrame(previewCanvas, opts, elapsedSec) {
    if (!previewCanvas) return;
    const cat = opts.category || 'skins';
    if (cat === 'victories') {
      this.renderVictoryStageFrame(previewCanvas, {
        skin: opts.skin || 'classic',
        hat: opts.hat || 'none',
        boots: opts.boots || 'classic',
        shirt: opts.shirt || 'none',
        backpack: opts.backpack || 'none',
        trail: opts.trail || 'classic',
        victory: opts.victory || 'classic'
      }, elapsedSec, 3.8);
      return;
    }

    const ctx = previewCanvas.getContext('2d');
    const W = previewCanvas.width;
    const H = previewCanvas.height;

    // Fondo diorama soleado / nocturno suave según categoría
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (cat === 'trails') {
      bg.addColorStop(0, '#131C3E');
      bg.addColorStop(0.6, '#23356E');
      bg.addColorStop(1, '#3B4D8A');
    } else if (cat === 'icons') {
      bg.addColorStop(0, '#FFF7D6');
      bg.addColorStop(0.55, '#E8F6FF');
      bg.addColorStop(1, '#D4EEFF');
    } else {
      bg.addColorStop(0, '#53B7F2');
      bg.addColorStop(0.65, '#9CE0FF');
      bg.addColorStop(1, '#E2F7FF');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Vista previa especializada para Íconos de Perfil 🖼️
    if (cat === 'icons') {
      const pulse = 1 + Math.sin(elapsedSec * 4.2) * 0.06;
      // Destellos radiales dorados
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(elapsedSec * 0.5);
      for (let i = 0; i < 10; i++) {
        ctx.rotate(Math.PI / 5);
        ctx.fillStyle = 'rgba(245, 194, 59, 0.16)';
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(-16, -W); ctx.lineTo(16, -W); ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Tarjeta mini de perfil estilo HUD en vivo
      const cardW = 224;
      const cardH = 74;
      const cx = (W - cardW) / 2;
      const cy = (H - cardH) / 2;
      ctx.save();
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = '#C99B44';
      ctx.lineWidth = 3;
      this.roundRect(ctx, cx, cy, cardW, cardH, 18);
      ctx.fill(); ctx.stroke();

      // Medallón del ícono
      ctx.save();
      ctx.translate(cx + 38, cy + cardH / 2);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = opts.iconBg || '#FFF5D1';
      ctx.strokeStyle = '#C98610';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.iconGlyph || '🧭', 0, 2);
      ctx.restore();

      // Nombre + barrita de ejemplo
      ctx.fillStyle = '#4A2F1D';
      ctx.font = '900 15px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.playerName || 'Explorador', cx + 74, cy + 25);

      ctx.fillStyle = '#462D24';
      this.roundRect(ctx, cx + 74, cy + 40, 128, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#38C953';
      this.roundRect(ctx, cx + 76, cy + 42, 124, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 9px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SKYWARD PROFILE', cx + 138, cy + 48.5);
      ctx.restore();
      return;
    }

    // Nubes suaves / estrellas de fondo
    if (cat === 'trails') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let i = 0; i < 18; i++) {
        const sx = (i * 47 + 19) % W;
        const sy = (i * 29 + 11) % (H - 42);
        ctx.beginPath(); ctx.arc(sx, sy, 1.3 + (i % 2) * 0.8, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      for (const [cx, cy, r] of [[60, 40, 20], [265, 34, 24], [170, 28, 16]]) {
        const ox = ((cx + elapsedSec * 8) % (W + 60)) - 30;
        ctx.beginPath();
        ctx.arc(ox, cy, r, 0, Math.PI * 2);
        ctx.arc(ox + r * 0.8, cy + 4, r * 0.72, 0, Math.PI * 2);
        ctx.arc(ox - r * 0.75, cy + 5, r * 0.68, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Plataforma diorama verde/piedra en la base
    const groundY = cat === 'hats' ? H - 24 : H - 28;
    ctx.save();
    ctx.fillStyle = '#A66A3C';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.6;
    this.roundRect(ctx, 26, groundY, W - 52, 24, 10);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#57D658';
    this.roundRect(ctx, 26, groundY, W - 52, 9, 6);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // Movimiento demostrativo según categoría
    let heroX = W / 2;
    let hopY = 0;
    let facing = 1;
    let grounded = true;

    if (cat === 'trails') {
      // Corre y brinca en bucle dejando la estela luminosa súper visible detrás!
      const cycle = (elapsedSec * 0.65) % 1;
      heroX = 76 + cycle * (W - 148);
      const jumpPhase = (elapsedSec * 1.9) % 1;
      hopY = Math.sin(jumpPhase * Math.PI) * 44;
      grounded = hopY < 3;

      const tr = getTrailById(opts.trail || 'classic');
      const cols = tr.colors || [];
      const sc = tr.size || 1.2;
      if (tr.shape !== 'none' && cols.length > 0) {
        ctx.save();
        for (let i = 1; i <= 18; i++) {
          const backT = Math.max(0, elapsedSec - i * 0.035);
          const bc = (backT * 0.65) % 1;
          if (bc > cycle) continue;
          const bx = 76 + bc * (W - 148);
          const bj = Math.sin(((backT * 1.9) % 1) * Math.PI) * 44;
          const by = groundY - 12 - bj + Math.sin(i * 1.9) * 5;
          const alpha = (1 - i / 19) * 0.92;
          const rad = (5.2 - i * 0.2) * sc;
          ctx.globalAlpha = alpha * 0.3;
          ctx.fillStyle = cols[i % cols.length];
          ctx.beginPath(); ctx.arc(bx, by, rad * 2.0, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = alpha;
          if (tr.shape === 'star') {
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const rr = k % 2 === 0 ? rad * 1.4 : rad * 0.55;
              const a = (k * Math.PI) / 4;
              const sx = bx + Math.cos(a) * rr;
              const sy = by + Math.sin(a) * rr;
              if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
            }
            ctx.closePath(); ctx.fill();
          } else if (tr.shape === 'diamond') {
            ctx.beginPath();
            ctx.moveTo(bx, by - rad * 1.3); ctx.lineTo(bx + rad, by);
            ctx.lineTo(bx, by + rad * 1.3); ctx.lineTo(bx - rad, by);
            ctx.closePath(); ctx.fill();
          } else {
            ctx.beginPath(); ctx.arc(bx, by, rad, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }
    } else if (cat === 'boots' || cat === 'backpacks') {
      // Saltitos ágiles mostrando las botas, alas o mochilas/jetpacks en acción!
      const hopPhase = (elapsedSec * 1.75) % 1;
      hopY = hopPhase < 0.6 ? Math.sin((hopPhase / 0.6) * Math.PI) * 24 : 0;
      grounded = hopY < 2;
      facing = cat === 'backpacks' ? 1 : (Math.floor(elapsedSec * 0.7) % 2 === 0 ? 1 : -1);
    } else {
      // Skins, Cascos y Camisas: pasito alegre + pequeño salto suave girando a ambos lados
      const hopPhase = (elapsedSec * 1.35) % 1;
      hopY = hopPhase < 0.45 ? Math.sin((hopPhase / 0.45) * Math.PI) * (cat === 'hats' ? 10 : 14) : 0;
      grounded = hopY < 2;
      facing = Math.floor(elapsedSec * 0.65) % 2 === 0 ? 1 : -1;
    }

    const heroScale = cat === 'trails' ? 1.55 : (cat === 'hats' ? 1.88 : 1.98);
    // Al previsualizar una SKIN completa, ocultar accesorios sueltos para mostrar el traje real al 100%!
    const pSkin = opts.skin || 'classic';
    const pHat = cat === 'skins' ? 'none' : (opts.hat || 'none');
    const pBoots = cat === 'skins' ? 'classic' : (opts.boots || 'classic');
    const pShirt = cat === 'skins' ? 'none' : (opts.shirt || 'none');
    const pBackpack = cat === 'skins' ? 'none' : (opts.backpack || 'none');

    ctx.save();
    ctx.translate(heroX, groundY - hopY);
    ctx.scale(heroScale, heroScale);
    this.drawHero(ctx, {
      x: -17,
      y: -44,
      w: 34,
      h: 44,
      vx: facing * 120,
      vy: grounded ? 0 : -180,
      facing,
      grounded,
      crouching: false,
      crouchBlend: 0,
      runCycle: elapsedSec * 11,
      scaleX: 1,
      scaleY: 1,
      stunTimer: 0,
      invulnTimer: 0,
      freezeTimer: 0,
      stickyTimer: 0,
      bubbleTimer: 0,
      confuseTimer: 0,
      antennaAngle: Math.sin(elapsedSec * 8) * 0.25,
      emote: null,
      emoteTimer: 0
    }, elapsedSec, 0, false, pSkin, null, pHat, pBoots, pShirt, pBackpack);
    ctx.restore();
  }

  drawConfetti(ctx, confetti) {
    if (!confetti || confetti.length === 0) return;
    ctx.save();
    for (const c of confetti) {
      const alpha = Math.max(0, Math.min(1, c.life / 0.7));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    ctx.restore();
  }

  drawMilestoneBanner(ctx, banner, W, H, time) {
    const elapsed = banner.duration - banner.timer;
    const cx = W / 2;
    const cy = H * 0.34;

    let scale = 1;
    let alpha = 1;
    if (elapsed < 0.32) {
      const t = elapsed / 0.32;
      scale = 0.35 + Math.sin(t * Math.PI * 0.68) * 0.78;
      alpha = Math.min(1, t * 2);
    } else if (banner.timer < 0.45) {
      const t = banner.timer / 0.45;
      scale = 0.92 + t * 0.08;
      alpha = t;
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(cx, cy - Math.sin(elapsed * 2.2) * 4);
    ctx.scale(scale, scale);

    ctx.save();
    ctx.rotate(time * 0.9);
    const rays = 12;
    for (let i = 0; i < rays; i++) {
      ctx.rotate((Math.PI * 2) / rays);
      ctx.fillStyle = banner.huge ? 'rgba(255, 224, 96, 0.42)' : 'rgba(255, 236, 130, 0.32)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-18, -165);
      ctx.lineTo(18, -165);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Medir texto dinámicamente para que el recuadro crezca y NUNCA se salga el título ni la insignia!
    const titleFont = banner.huge
      ? '900 32px "Trebuchet MS", system-ui, sans-serif'
      : '900 38px "Trebuchet MS", system-ui, sans-serif';
    const subFont = '800 13.5px "Trebuchet MS", sans-serif';
    const badgeFont = '900 12px "Trebuchet MS", sans-serif';

    ctx.font = titleFont;
    const titleW = ctx.measureText(banner.title || '').width;
    ctx.font = subFont;
    const subW = ctx.measureText(banner.subtitle || '').width;
    ctx.font = badgeFont;
    const badgeTextW = ctx.measureText(banner.badge || '').width;

    const minHalfW = banner.huge ? 225 : 190;
    const maxHalfW = Math.min(340, W * 0.5 - 95);
    const halfW = Math.max(minHalfW, Math.min(maxHalfW, Math.ceil(Math.max(titleW, subW) / 2) + 36));
    const innerMaxW = (halfW - 22) * 2;
    const badgeW = Math.max(banner.huge ? 290 : 236, Math.min(halfW * 1.82, Math.ceil(badgeTextW) + 38));

    ctx.fillStyle = PALETTE.roofRed;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-halfW + 10, -18);
    ctx.lineTo(-halfW - 44, -22);
    ctx.lineTo(-halfW - 26, 0);
    ctx.lineTo(-halfW - 44, 22);
    ctx.lineTo(-halfW + 10, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(halfW - 10, -18);
    ctx.lineTo(halfW + 44, -22);
    ctx.lineTo(halfW + 26, 0);
    ctx.lineTo(halfW + 44, 22);
    ctx.lineTo(halfW - 10, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(74, 47, 29, 0.28)';
    this.roundRect(ctx, -halfW + 2, -52, halfW * 2 - 4, 114, 24);
    ctx.fill();

    const cardGrad = ctx.createLinearGradient(0, -58, 0, 56);
    cardGrad.addColorStop(0, '#FFFDF7');
    cardGrad.addColorStop(1, '#F7E7B8');
    ctx.fillStyle = cardGrad;
    ctx.strokeStyle = PALETTE.goldDeep;
    ctx.lineWidth = 4.5;
    this.roundRect(ctx, -halfW, -58, halfW * 2, 114, 24);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(194, 130, 24, 0.45)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    this.roundRect(ctx, -halfW + 10, -48, halfW * 2 - 20, 94, 18);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = PALETTE.goldBright;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    this.roundRect(ctx, -badgeW / 2, -74, badgeW, 28, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.outline;
    ctx.font = badgeFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(banner.badge, 0, -60, badgeW - 22);

    ctx.font = titleFont;
    ctx.lineWidth = 6;
    ctx.strokeStyle = PALETTE.cream;
    ctx.strokeText(banner.title, 0, -6, innerMaxW);
    ctx.fillStyle = banner.accent || PALETTE.heroGreenDark;
    ctx.fillText(banner.title, 0, -6, innerMaxW);

    ctx.font = subFont;
    ctx.fillStyle = PALETTE.outlineSoft;
    ctx.fillText(banner.subtitle, 0, 28, innerMaxW);

    ctx.restore();
  }

  drawPopups(ctx, popups) {
    if (!popups || popups.length === 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 13px "Trebuchet MS", system-ui, sans-serif';
    const minLeft = WORLD.wallThickness + 12;
    const maxRight = WORLD.width - WORLD.wallThickness - 12;
    const maxW = Math.max(120, maxRight - minLeft - 16);

    for (const pop of popups) {
      const alpha = Math.max(0, Math.min(1, pop.life / (pop.maxLife * 0.55)));
      ctx.globalAlpha = alpha;
      const measured = Math.min(maxW, ctx.measureText(pop.text).width);
      const pillW = measured + 18;
      const pillH = 22;
      const drawX = Math.max(minLeft + pillW / 2, Math.min(maxRight - pillW / 2, pop.x));
      const drawY = pop.y;

      // Etiqueta suave legible con borde nítido (nunca se pierde ni se corta en los muros!)
      ctx.fillStyle = 'rgba(255, 252, 242, 0.92)';
      ctx.strokeStyle = 'rgba(74, 47, 29, 0.55)';
      ctx.lineWidth = 1.6;
      this.roundRect(ctx, drawX - pillW / 2, drawY - pillH / 2, pillW, pillH, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, drawX, drawY + 0.5, maxW);
    }
    ctx.restore();
  }

  /**
   * Iluminación nocturna suave + haz de luz de la lámpara de la frente del explorador!
   * Oscurece el entorno de forma atmosférica (nunca negro absoluto, se sigue distinguiendo todo),
   * mientras la lámpara frontal ilumina claramente el camino frente a ti.
   */
  drawNightLighting(ctx, game, W, H, camLeft, camTop) {
    const lctx = this.lightCtx;
    const isDarknessMode = game.gameMode === 'darkness';
    const nf = isDarknessMode
      ? Math.max(0.94, Math.min(0.96, game.nightFactor || 0.95))
      : Math.max(0, Math.min(0.72, game.nightFactor));
    const p = (game.eliminated && game.getSpectateTarget && game.getSpectateTarget()) || game.player;
    const cb = p.crouchBlend || 0;

    // Coordenadas de la lámpara frontal en pantalla
    const px = (p.x + p.w / 2) - camLeft;
    const footY = (p.y + p.h) - camTop;
    const lampX = px + p.facing * 12;
    const lampY = footY - (42 - cb * 16);

    // 1. Velo nocturno (en Modo Apagón 🔦 es oscuridad profunda real!)
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, W, H);
    lctx.fillStyle = isDarknessMode ? `rgba(5, 8, 22, ${nf})` : `rgba(11, 18, 46, ${nf})`;
    lctx.fillRect(0, 0, W, H);

    // 2. Recortar luces suaves con destination-out
    lctx.globalCompositeOperation = 'destination-out';

    const punchGlow = (gx, gy, rInner, rOuter, strength = 1) => {
      const g = lctx.createRadialGradient(gx, gy, rInner, gx, gy, rOuter);
      g.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      g.addColorStop(0.55, `rgba(0, 0, 0, ${strength * 0.55})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(gx, gy, rOuter, 0, Math.PI * 2);
      lctx.fill();
    };

    // Halo cercano alrededor del explorador (más compacto en Modo Apagón para depender del cono!)
    punchGlow(px, footY - 18, isDarknessMode ? 18 : 28, isDarknessMode ? 88 : 138, 0.97);

    // Cono direccional de la lámpara de la frente!
    const aimTilt = p.vy < -180 ? -0.22 : (p.vy > 220 ? 0.22 : (p.crouching ? 0.08 : -0.06));
    const baseAngle = p.facing > 0 ? aimTilt : Math.PI - aimTilt;
    const beamLen = isDarknessMode ? 410 : 375;
    const spread = isDarknessMode ? 0.44 : 0.46;

    lctx.save();
    lctx.beginPath();
    lctx.moveTo(lampX, lampY);
    lctx.arc(lampX, lampY, beamLen, baseAngle - spread, baseAngle + spread);
    lctx.closePath();

    const coneGrad = lctx.createRadialGradient(lampX, lampY, 10, lampX, lampY, beamLen);
    coneGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    coneGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.94)');
    coneGrad.addColorStop(0.82, 'rgba(0, 0, 0, 0.5)');
    coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    lctx.fillStyle = coneGrad;
    lctx.fill();
    lctx.restore();

    // Pequeños halos de luz en elementos luminosos (estrellas, rayos, láseres, orbes, balas y banderas)
    for (const c of game.level.cores) {
      if (c.collected) continue;
      const sx = c.x - camLeft;
      const sy = c.y - camTop;
      if (sy < -60 || sy > H + 60) continue;
      punchGlow(sx, sy, 8, isDarknessMode ? 64 : 56, 0.82);
    }
    if ((game.hasHealsActive ? game.hasHealsActive() : (game.gameMode === 'survival' || game.gameMode === 'lava')) && game.level.heals) {
      for (const h of game.level.heals) {
        if (h.collected) continue;
        const sx = h.x - camLeft;
        const sy = h.y - camTop;
        if (sy < -60 || sy > H + 60) continue;
        punchGlow(sx, sy, 8, 66, 0.8);
      }
    }
    if (isDarknessMode) {
      // En Modo Apagón, las balas, sierras y banderas emiten destellos guía!
      for (const b of game.projectiles) {
        const sx = b.x - camLeft;
        const sy = b.y - camTop;
        if (sy < -60 || sy > H + 60) continue;
        punchGlow(sx, sy, 6, 52, 0.85);
      }
      for (const s of game.level.saws) {
        const sx = s.x - camLeft;
        const sy = s.y - camTop;
        if (sy < -60 || sy > H + 60) continue;
        punchGlow(sx, sy, 5, 44, 0.55);
      }
      for (const m of game.level.milestones || []) {
        const sy = m.y - camTop;
        if (sy < -80 || sy > H + 80) continue;
        punchGlow((m.x + m.w / 2) - camLeft, sy - 24, 14, 96, 0.88);
      }
    }

    for (const lt of game.level.lightnings) {
      const sx = lt.x - camLeft;
      const sy = (lt.y + lt.h * 0.5) - camTop;
      if (sy < -180 || sy > H + 180) continue;
      if (lt.state === 'strike') {
        punchGlow(sx, sy, 30, 235, 1.0);
      } else if (lt.state === 'warn') {
        punchGlow(sx, lt.y - camTop, 10, 88, 0.75);
      }
    }

    for (const l of game.level.lasers) {
      if (l.state === 'off') continue;
      const sx = (l.x + l.w / 2) - camLeft;
      const sy = l.y - camTop;
      if (sy < -80 || sy > H + 80) continue;
      punchGlow(sx, sy, 12, l.state === 'on' ? 110 : 65, l.state === 'on' ? 0.9 : 0.5);
    }

    for (const o of game.level.orbiters) {
      const sy = o.cy - camTop;
      if (sy < -100 || sy > H + 100) continue;
      for (let i = 0; i < o.count; i++) {
        const ang = game.time * o.speed + o.phase + (i * Math.PI * 2) / o.count;
        const ox = (o.cx + Math.cos(ang) * o.radius) - camLeft;
        const oy = (o.cy + Math.sin(ang) * o.radius) - camTop;
        punchGlow(ox, oy, 8, 62, 0.78);
      }
    }

    for (const fb of game.fireballs) {
      if (fb.state !== 'fall') continue;
      const sx = fb.x - camLeft;
      const sy = fb.y - camTop;
      if (sy < -120 || sy > H + 120) continue;
      punchGlow(sx, sy, 18, fb.r * 3.4, 0.95);
    }

    // 3. Estampar el velo nocturno sobre el juego
    ctx.save();
    ctx.drawImage(this.lightCanvas, 0, 0);

    // 4. Haz cálido visible de la linterna cortando el aire nocturno!
    const beamTint = ctx.createRadialGradient(lampX, lampY, 6, lampX, lampY, beamLen * 0.9);
    beamTint.addColorStop(0, `rgba(255, 248, 185, ${0.34 * nf})`);
    beamTint.addColorStop(0.45, `rgba(255, 238, 150, ${0.14 * nf})`);
    beamTint.addColorStop(1, 'rgba(255, 238, 150, 0)');
    ctx.fillStyle = beamTint;
    ctx.beginPath();
    ctx.moveTo(lampX, lampY);
    ctx.arc(lampX, lampY, beamLen * 0.9, baseAngle - spread * 0.88, baseAngle + spread * 0.88);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawDioramaVignette(ctx, W, H) {
    const topGlow = ctx.createLinearGradient(0, 0, 0, 32);
    topGlow.addColorStop(0, 'rgba(255, 253, 240, 0.22)');
    topGlow.addColorStop(1, 'rgba(255, 253, 240, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, 32);

    const botGlow = ctx.createLinearGradient(0, H - 28, 0, H);
    botGlow.addColorStop(0, 'rgba(255, 253, 240, 0)');
    botGlow.addColorStop(1, 'rgba(255, 253, 240, 0.18)');
    ctx.fillStyle = botGlow;
    ctx.fillRect(0, H - 28, W, 28);
  }

  /**
   * Barra vertical de progreso: tramos de 500m hasta 7000m (Transbordador, ISS, Luna, Hubble, Webb, Challenger, Constelaciones),
   * y maravillas cósmicas cada 1500m en el Espacio Profundo (desde 7000m: Sistema de 3 Soles, Vía Láctea...)!
   */
  drawAltitudeRail(ctx, game, W, H) {
    const railX = W - 23;
    const topY = 58;
    const botY = H - 58;
    const railH = botY - topY;
    const m = game.currentMeters;
    const span = m >= 7000 ? 1500 : 500;
    const baseM = m >= 7000 ? 7000 + Math.floor((m - 7000) / 1500) * 1500 : Math.floor(m / 500) * 500;
    const targetM = baseM + span;
    const frac = Math.max(0, Math.min(1, (m - baseM) / span));

    ctx.save();
    ctx.fillStyle = PALETTE.parchment;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.2;
    this.roundRect(ctx, railX - 7, topY - 10, 14, railH + 20, 7);
    ctx.fill();
    ctx.stroke();

    // Marcas intermedias cada 100m dentro del tramo de 500m
    for (let step = 1; step <= 4; step++) {
      const sy = botY - (step / 5) * railH;
      ctx.fillStyle = 'rgba(184, 124, 62, 0.55)';
      ctx.fillRect(railX - 4, sy - 1, 8, 2);
    }

    ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.outline;
    ctx.fillText(`${targetM}m`, railX, topY - 18);
    ctx.fillText(`${baseM}m`, railX, botY + 20);

    const curY = botY - frac * railH;
    ctx.fillStyle = getSectorForMeters(game.currentMeters).accent;
    this.roundRect(ctx, railX - 3, curY, 6, botY - curY, 3);
    ctx.fill();

    ctx.fillStyle = PALETTE.goldBright;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(railX, topY - 2, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.heroGreen;
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(railX, curY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
}
