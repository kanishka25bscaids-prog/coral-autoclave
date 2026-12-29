/* Coral Autoclave - HTML5 Canvas 2D renderer (1280x720) */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});
  const { WIDTH, HEIGHT, BOUNDS, COLORS, STATES } = CA.CONFIG;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.buttons = [];
      this.bioMotes = this._initBioMotes();
      this.reefPlants = this._initReefPlants();
      this.reefCorals = this._initReefCorals();
    }

    _initBioMotes() {
      const palette = ['#3df5ff', '#2ae8c8', '#b06cff', '#75b8ff', '#e0b8ff'];
      const motes = [];
      for (let i = 0; i < 68; i++) {
        motes.push({
          x: BOUNDS.left + Math.random() * (BOUNDS.right - BOUNDS.left),
          y: BOUNDS.top + Math.random() * (BOUNDS.bottom - BOUNDS.top),
          r: 1.0 + Math.random() * 2.8,
          speedY: 6 + Math.random() * 14,
          driftAmp: 12 + Math.random() * 26,
          driftSpeed: 0.45 + Math.random() * 0.9,
          phase: Math.random() * Math.PI * 2,
          color: palette[i % palette.length],
          alpha: 0.28 + Math.random() * 0.55,
        });
      }
      return motes;
    }

    _initReefPlants() {
      return [
        { x: 96, height: 185, width: 10, blades: 3, color: '#1ed6c8', glow: '#3df5ff', phase: 0.2 },
        { x: 162, height: 145, width: 8, blades: 2, color: '#5c6eff', glow: '#8fa4ff', phase: 1.4 },
        { x: 248, height: 120, width: 8, blades: 2, color: '#2ae8c8', glow: '#3df5ff', phase: 2.3 },
        { x: 358, height: 95, width: 7, blades: 2, color: '#9966ff', glow: '#c89eff', phase: 0.8 },
        { x: 922, height: 105, width: 7, blades: 2, color: '#8c5cff', glow: '#c49bff', phase: 1.9 },
        { x: 1030, height: 132, width: 8, blades: 2, color: '#2ae8c8', glow: '#3df5ff', phase: 2.7 },
        { x: 1118, height: 175, width: 9, blades: 3, color: '#3b82ff', glow: '#6cd4ff', phase: 0.5 },
        { x: 1184, height: 210, width: 10, blades: 3, color: '#1de0c5', glow: '#3df5ff', phase: 1.7 },
      ];
    }

    _initReefCorals() {
      return [
        { x: 126, y: BOUNDS.bottom - 12, scale: 1.15, type: 'branch', color: '#ff6ec7', glow: 'rgba(176, 108, 255, 0.36)', phase: 0.3 },
        { x: 212, y: BOUNDS.bottom - 6, scale: 0.92, type: 'fan', color: '#3df5ff', glow: 'rgba(61, 245, 255, 0.30)', phase: 1.1 },
        { x: 306, y: BOUNDS.bottom - 4, scale: 0.85, type: 'dome', color: '#b06cff', glow: 'rgba(176, 108, 255, 0.32)', phase: 2.0 },
        { x: 428, y: BOUNDS.bottom - 4, scale: 0.72, type: 'branch', color: '#2ae8c8', glow: 'rgba(42, 232, 200, 0.28)', phase: 2.9 },
        { x: 855, y: BOUNDS.bottom - 4, scale: 0.75, type: 'dome', color: '#3df5ff', glow: 'rgba(61, 245, 255, 0.28)', phase: 0.7 },
        { x: 974, y: BOUNDS.bottom - 5, scale: 0.88, type: 'branch', color: '#b06cff', glow: 'rgba(176, 108, 255, 0.34)', phase: 1.6 },
        { x: 1068, y: BOUNDS.bottom - 8, scale: 0.95, type: 'fan', color: '#2ae8c8', glow: 'rgba(42, 232, 200, 0.32)', phase: 2.4 },
        { x: 1152, y: BOUNDS.bottom - 12, scale: 1.18, type: 'branch', color: '#ff6ec7', glow: 'rgba(255, 110, 199, 0.30)', phase: 3.1 },
      ];
    }

    getButtons() {
      return this.buttons;
    }

    render(state) {
      const ctx = this.ctx;
      this.buttons = [];

      ctx.save();
      if (state.screenShake > 0) {
        const mag = state.screenShake * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      this._drawBackground(ctx, state.time, state.level);
      this._drawWaterSurface(ctx, state.time);
      this._drawCaustics(ctx, state.time, state.level);
      if (state.level && state.level.id >= 2) {
        this._drawOceanCurrents(ctx, state.time, state.oceanCurrent);
      }
      this._drawRhythmStagePulse(ctx, state.time);
      this._drawReefSilhouettes(ctx, state.time, state.level);
      this._drawReefPlants(ctx, state.time);
      this._drawGlowingReefCorals(ctx, state.time);
      this._drawBioMotes(ctx, state.time);
      this._drawAmbientBubbles(ctx, state.bubbles, state.time);
      this._drawAutoclaveAssembly(ctx, state);

      // Draw active chamber scene behind title/pause/result overlays
      if (state.level) {
        this._drawConduitLinks(ctx, state);
        this._drawAirlock(ctx, state.exit, state.airlockOpen, state.time);
        this._drawWalls(ctx, state.walls, state.time);
        this._drawTideBarriers(ctx, state.tideBarriers, state.time);
        this._drawVents(ctx, state.vents, state.time);
        this._drawValves(ctx, state.valves, state.time);
        this._drawCorals(ctx, state.corals, state.time);
        this._drawSpores(ctx, state.spores, state.time);
        this._drawPulses(ctx, state.pulses);
        this._drawParticles(ctx, state.particles);
        if (state.player && state.mode !== STATES.TITLE) {
          this._drawPlayer(ctx, state.player, state.time);
        }
      }

      // Draw riveted brass autoclave chamber frame & HUD bar
      this._drawChamberFrame(ctx, state);
      if (state.mode !== STATES.TITLE && state.mode !== STATES.LEVEL_SELECT) {
        this._drawHUD(ctx, state);
      }
      if (state.mode === STATES.PLAYING) {
        this._drawRhythmTrackHUD(ctx, state);
      }

      // Subtle screen flash on damage / pulse
      if (state.flashAlpha > 0.01) {
        ctx.fillStyle = state.flashColor.replace('ALPHA', state.flashAlpha.toFixed(3));
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      // Floating notifications
      this._drawToasts(ctx, state.toasts);

      // Screen overlays
      switch (state.mode) {
        case STATES.TITLE:
          this._drawTitleOverlay(ctx, state);
          break;
        case STATES.LEVEL_SELECT:
          this._drawLevelSelectOverlay(ctx, state);
          break;
        case STATES.PAUSED:
          this._drawPauseOverlay(ctx, state);
          break;
        case STATES.LEVEL_COMPLETE:
          this._drawLevelCompleteOverlay(ctx, state);
          break;
        case STATES.GAME_OVER:
          this._drawGameOverOverlay(ctx, state);
          break;
        case STATES.VICTORY:
          this._drawVictoryOverlay(ctx, state);
          break;
        default:
          break;
      }

      ctx.restore();
    }

    _drawBackground(ctx, time, level) {
      const isDeep = level && level.id >= 2;
      const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      if (isDeep) {
        grad.addColorStop(0, '#091f52');
        grad.addColorStop(0.45, '#071136');
        grad.addColorStop(1, '#020616');
      } else {
        grad.addColorStop(0, COLORS.bgTop);
        grad.addColorStop(0.45, COLORS.bgMid);
        grad.addColorStop(1, COLORS.bgBottom);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Ambient bioluminescent color pools (blue, cyan, purple, turquoise)
      ctx.save();
      const beat = 0.5 + 0.5 * Math.sin(time * 2.1);

      const leftPool = ctx.createRadialGradient(210, 560, 20, 210, 560, 380);
      leftPool.addColorStop(0, `rgba(176, 108, 255, ${0.18 + beat * 0.06})`);
      leftPool.addColorStop(0.55, 'rgba(61, 130, 255, 0.07)');
      leftPool.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = leftPool;
      ctx.fillRect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);

      const rightPool = ctx.createRadialGradient(1070, 540, 20, 1070, 540, 390);
      rightPool.addColorStop(0, `rgba(42, 232, 200, ${0.17 + beat * 0.06})`);
      rightPool.addColorStop(0.55, 'rgba(61, 245, 255, 0.06)');
      rightPool.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rightPool;
      ctx.fillRect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);

      const centerPool = ctx.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.42, 40, WIDTH * 0.5, HEIGHT * 0.42, 540);
      centerPool.addColorStop(0, `rgba(61, 245, 255, ${0.11 + beat * 0.04})`);
      centerPool.addColorStop(0.5, 'rgba(110, 82, 255, 0.05)');
      centerPool.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
      ctx.fillStyle = centerPool;
      ctx.fillRect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);

      // Clean subtle geometric grid suitable for rhythm-game spatial clarity
      ctx.strokeStyle = 'rgba(61, 245, 255, 0.05)';
      ctx.lineWidth = 1;
      const step = 64;
      for (let x = BOUNDS.left; x <= BOUNDS.right; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, BOUNDS.top);
        ctx.lineTo(x, BOUNDS.bottom);
        ctx.stroke();
      }
      for (let y = BOUNDS.top; y <= BOUNDS.bottom; y += step) {
        ctx.beginPath();
        ctx.moveTo(BOUNDS.left, y);
        ctx.lineTo(BOUNDS.right, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawWaterSurface(ctx, time) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, 110);
      ctx.clip();

      for (let wave = 0; wave < 3; wave++) {
        ctx.beginPath();
        const baseY = BOUNDS.top + 10 + wave * 16;
        for (let x = BOUNDS.left; x <= BOUNDS.right; x += 24) {
          const y = baseY + Math.sin(x * 0.012 + time * (1.2 + wave * 0.35) + wave * 1.4) * (5 + wave * 2);
          if (x === BOUNDS.left) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wave === 0
          ? 'rgba(130, 248, 255, 0.34)'
          : wave === 1
          ? 'rgba(42, 232, 200, 0.20)'
          : 'rgba(176, 108, 255, 0.16)';
        ctx.lineWidth = 2.5 - wave * 0.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawCaustics(ctx, time, level) {
      const isDeep = level && level.id >= 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      for (let i = 0; i < 7; i++) {
        const sway = Math.sin(time * (isDeep ? 0.52 : 0.4) + i * 1.15) * (isDeep ? 58 : 48);
        const xBase = 120 + i * 175 + sway;
        const rayWidth = (isDeep ? 72 : 60) + (i % 3) * 24;
        const isPurple = isDeep ? i % 2 === 0 : i % 3 === 1;
        const grad = ctx.createLinearGradient(xBase, BOUNDS.top, xBase + 110, BOUNDS.bottom);
        if (isPurple) {
          grad.addColorStop(0, isDeep ? 'rgba(176, 108, 255, 0.16)' : 'rgba(176, 108, 255, 0.11)');
          grad.addColorStop(0.55, 'rgba(98, 125, 255, 0.055)');
          grad.addColorStop(1, 'rgba(61, 245, 255, 0)');
        } else {
          grad.addColorStop(0, isDeep ? 'rgba(61, 245, 255, 0.16)' : 'rgba(61, 245, 255, 0.12)');
          grad.addColorStop(0.55, 'rgba(42, 232, 200, 0.055)');
          grad.addColorStop(1, 'rgba(42, 232, 200, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(xBase - rayWidth * 0.5, BOUNDS.top);
        ctx.lineTo(xBase + rayWidth * 0.5, BOUNDS.top);
        ctx.lineTo(xBase + rayWidth * 1.25 + 80, BOUNDS.bottom);
        ctx.lineTo(xBase - rayWidth * 0.45 + 80, BOUNDS.bottom);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawOceanCurrents(ctx, time, current) {
      const active = current && current.active;
      const dir = current ? current.direction : 1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      // Sweeping glowing underwater current ribbons
      const streams = [
        { y: 215, amp: 24, freq: 0.0055, speed: active ? dir * 2.1 : 1.15, color: active ? 'rgba(61, 245, 255, 0.32)' : 'rgba(61, 245, 255, 0.18)', width: active ? 12 : 10 },
        { y: 315, amp: 32, freq: 0.0042, speed: active ? dir * 1.8 : -0.85, color: active ? 'rgba(42, 232, 200, 0.28)' : 'rgba(176, 108, 255, 0.16)', width: active ? 15 : 14 },
        { y: 455, amp: 28, freq: 0.0050, speed: active ? dir * 2.0 : 1.0, color: active ? 'rgba(61, 245, 255, 0.28)' : 'rgba(42, 232, 200, 0.16)', width: active ? 13 : 12 },
        { y: 545, amp: 20, freq: 0.0062, speed: active ? dir * 2.3 : -1.25, color: active ? 'rgba(176, 108, 255, 0.26)' : 'rgba(100, 170, 255, 0.14)', width: active ? 10 : 8 },
      ];

      for (const s of streams) {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
        ctx.lineCap = 'round';
        ctx.setLineDash([70, 48]);
        ctx.lineDashOffset = -time * (active ? 110 : 55) * Math.sign(s.speed);
        ctx.beginPath();
        for (let x = BOUNDS.left - 20; x <= BOUNDS.right + 20; x += 28) {
          const y = s.y + Math.sin(x * s.freq + time * s.speed) * s.amp;
          if (x === BOUNDS.left - 20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Active current indicator badge
      if (active) {
        const bx = BOUNDS.right - 166;
        const by = BOUNDS.top + 16;
        ctx.fillStyle = 'rgba(7, 20, 52, 0.88)';
        ctx.strokeStyle = '#3df5ff';
        ctx.lineWidth = 2;
        this._roundRect(ctx, bx, by, 150, 28, 8);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.fillStyle = '#3df5ff';
        ctx.fillText(dir > 0 ? 'CURRENT ACTIVE →' : '← CURRENT ACTIVE', bx + 75, by + 18);
      }
      ctx.restore();
    }

    _drawRhythmStagePulse(ctx, time) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      // Gentle concentric pulse rings for single-screen 2D rhythm-game framing
      const cx = WIDTH * 0.5;
      const cy = HEIGHT * 0.52;
      const cycle = (time * 0.55) % 1;
      for (let i = 0; i < 2; i++) {
        const p = (cycle + i * 0.5) % 1;
        const r = 120 + p * 420;
        const alpha = (1 - p) * 0.095;
        ctx.strokeStyle = i === 0 ? `rgba(61, 245, 255, ${alpha})` : `rgba(176, 108, 255, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawReefSilhouettes(ctx, time, level) {
      const isDeep = level && level.id >= 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      // Deeper coral spires for Level 2+
      if (isDeep) {
        ctx.fillStyle = 'rgba(26, 20, 82, 0.65)';
        const spires = [
          [92, 310, 44], [195, 390, 38], [320, 455, 32],
          [955, 445, 36], [1085, 380, 42], [1185, 295, 48],
        ];
        for (const [sx, sy, sw] of spires) {
          ctx.beginPath();
          ctx.moveTo(sx - sw, BOUNDS.bottom);
          ctx.quadraticCurveTo(sx - sw * 0.35, sy + 90, sx, sy);
          ctx.quadraticCurveTo(sx + sw * 0.35, sy + 90, sx + sw, BOUNDS.bottom);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Far violet-blue ridge silhouette
      ctx.fillStyle = 'rgba(20, 26, 74, 0.58)';
      ctx.beginPath();
      ctx.moveTo(BOUNDS.left, BOUNDS.bottom);
      ctx.quadraticCurveTo(210, 565, 360, 610);
      ctx.quadraticCurveTo(510, 645, 640, 628);
      ctx.quadraticCurveTo(790, 608, 930, 588);
      ctx.quadraticCurveTo(1090, 558, BOUNDS.right, 600);
      ctx.lineTo(BOUNDS.right, BOUNDS.bottom);
      ctx.closePath();
      ctx.fill();

      // Near indigo reef shelf framing left & right edges
      ctx.fillStyle = 'rgba(8, 18, 48, 0.84)';
      ctx.beginPath();
      ctx.moveTo(BOUNDS.left, BOUNDS.bottom);
      ctx.lineTo(BOUNDS.left, 565);
      ctx.quadraticCurveTo(175, 585, 315, 635);
      ctx.quadraticCurveTo(490, 666, 640, 654);
      ctx.quadraticCurveTo(830, 638, 990, 618);
      ctx.quadraticCurveTo(1125, 595, BOUNDS.right, 562);
      ctx.lineTo(BOUNDS.right, BOUNDS.bottom);
      ctx.closePath();
      ctx.fill();

      // Subtle glowing rim highlight along the reef shelf
      ctx.strokeStyle = `rgba(61, 245, 255, ${0.14 + Math.sin(time * 1.4) * 0.04})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(BOUNDS.left, 565);
      ctx.quadraticCurveTo(175, 585, 315, 635);
      ctx.quadraticCurveTo(490, 666, 640, 654);
      ctx.quadraticCurveTo(830, 638, 990, 618);
      ctx.quadraticCurveTo(1125, 595, BOUNDS.right, 562);
      ctx.stroke();

      ctx.restore();
    }

    _drawReefPlants(ctx, time) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      for (const plant of this.reefPlants) {
        for (let b = 0; b < plant.blades; b++) {
          const offset = (b - (plant.blades - 1) * 0.5) * 14;
          const h = plant.height * (0.78 + (b % 2) * 0.22);
          const sway = Math.sin(time * 1.45 + plant.phase + b * 0.9) * 16;
          const baseX = plant.x + offset;
          const baseY = BOUNDS.bottom + 4;

          const grad = ctx.createLinearGradient(baseX, baseY, baseX + sway, baseY - h);
          grad.addColorStop(0, 'rgba(9, 28, 66, 0.9)');
          grad.addColorStop(0.55, plant.color);
          grad.addColorStop(1, plant.glow);

          ctx.strokeStyle = grad;
          ctx.lineWidth = plant.width * (0.72 + (b % 2) * 0.28);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(baseX, baseY);
          ctx.quadraticCurveTo(baseX + sway * 0.5, baseY - h * 0.52, baseX + sway, baseY - h);
          ctx.stroke();

          // Bioluminescent plant tip orb
          ctx.fillStyle = plant.glow;
          ctx.globalAlpha = 0.72 + Math.sin(time * 2.8 + plant.phase + b) * 0.22;
          ctx.beginPath();
          ctx.arc(baseX + sway, baseY - h, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
    }

    _drawGlowingReefCorals(ctx, time) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      for (const rc of this.reefCorals) {
        ctx.save();
        ctx.translate(rc.x, rc.y);
        ctx.scale(rc.scale, rc.scale);
        const pulse = 0.75 + Math.sin(time * 2.1 + rc.phase) * 0.25;

        // Soft glowing aura
        const halo = ctx.createRadialGradient(0, -18, 6, 0, -18, 66);
        halo.addColorStop(0, rc.glow);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, -18, 66, 0, Math.PI * 2);
        ctx.fill();

        if (rc.type === 'branch') {
          ctx.strokeStyle = rc.color;
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          const angles = [-2.25, -1.85, -1.45, -1.05, -0.75];
          angles.forEach((a, idx) => {
            const len = 34 + (idx % 2) * 16;
            const sway = Math.sin(time * 1.5 + rc.phase + idx) * 0.05;
            const tx = Math.cos(a + sway) * len;
            const ty = Math.sin(a + sway) * len;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(tx * 0.4, ty * 0.75, tx, ty);
            ctx.stroke();

            ctx.fillStyle = '#e9ffff';
            ctx.globalAlpha = pulse;
            ctx.beginPath();
            ctx.arc(tx, ty, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          });
        } else if (rc.type === 'fan') {
          ctx.strokeStyle = rc.color;
          ctx.lineWidth = 2.5;
          for (let i = -4; i <= 4; i++) {
            const a = -Math.PI * 0.5 + i * 0.22;
            const len = 42 - Math.abs(i) * 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(0, -6, 30, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
        } else {
          // Glowing brain/dome coral
          ctx.fillStyle = 'rgba(18, 28, 70, 0.85)';
          ctx.strokeStyle = rc.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 2, 26, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = rc.color;
          ctx.globalAlpha = 0.45 * pulse;
          ctx.beginPath();
          ctx.arc(0, 0, 18, Math.PI, 0);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }
      ctx.restore();
    }

    _drawBioMotes(ctx, time) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      const spanH = BOUNDS.bottom - BOUNDS.top + 20;
      for (const m of this.bioMotes) {
        const y = BOUNDS.bottom - (((BOUNDS.bottom - m.y) + time * m.speedY) % spanH);
        const x = m.x + Math.sin(time * m.driftSpeed + m.phase) * m.driftAmp;
        const twinkle = 0.5 + 0.5 * Math.sin(time * 2.6 + m.phase);

        ctx.fillStyle = m.color;
        ctx.globalAlpha = m.alpha * twinkle;
        ctx.beginPath();
        ctx.arc(x, y, m.r * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f2ffff';
        ctx.globalAlpha = Math.min(1, m.alpha * twinkle * 1.25);
        ctx.beginPath();
        ctx.arc(x, y, m.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawAutoclaveAssembly(ctx, state) {
      const time = state.time;
      const cx = WIDTH * 0.5;   // 640
      const cy = 382;           // Vertical center of chamber bounds (96..668)
      const leftNodeX = 250;
      const rightNodeX = 1030;

      // Compute dynamic pressure readout from current level state
      const targetBar = state.level ? Number(state.level.targetPressure) || 2.1 : 2.1;
      const doneCount = state.corals ? state.corals.filter((c) => c.sterilized).length : 0;
      const totalCount = state.corals && state.corals.length ? state.corals.length : 1;
      const chargeRatio = doneCount / totalCount;
      const liveBar = targetBar * (0.68 + chargeRatio * 0.32) + Math.sin(time * 2.2) * 0.08;
      const pressureNorm = Math.max(0.1, Math.min(1, liveBar / Math.max(targetBar * 1.15, 2.5)));

      ctx.save();
      // Slightly soften the assembly during active play so foreground corals/player pop cleanly
      ctx.globalAlpha = state.mode === STATES.PLAYING ? 0.88 : 0.96;

      // 1. Steam pipes (behind the vessel & rails)
      this._drawSteamPipes(ctx, cx, cy, time, pressureNorm);

      // 2. Connecting rails between both charged nodes and the central autoclave
      this._drawConnectingRails(ctx, leftNodeX, rightNodeX, cx, cy, time, chargeRatio);

      // 3. Left & Right Interactive Charged Nodes
      if (state.chargeNodes && state.chargeNodes.length > 0) {
        for (const n of state.chargeNodes) {
          const isPos = n.charge === 'positive';
          this._drawChargedNode(
            ctx,
            n.x,
            n.y,
            n.label,
            isPos ? '#b06cff' : '#2ae8c8',
            isPos ? '#ff8ef5' : '#3df5ff',
            time + (n.id === 'node-b' ? 1.4 : 0),
            0.78 + chargeRatio * 0.22,
            n,
            state
          );
        }
      } else {
        this._drawChargedNode(ctx, leftNodeX, cy, 'NODE A', '#b06cff', '#3df5ff', time, 0.78 + chargeRatio * 0.22, null);
        this._drawChargedNode(ctx, rightNodeX, cy, 'NODE B', '#2ae8c8', '#58b8ff', time + 1.4, 0.78 + chargeRatio * 0.22, null);
      }

      // 4. Central Autoclave Vessel
      this._drawCentralAutoclave(ctx, cx, cy, time, pressureNorm, chargeRatio, state);

      // 5. Pressure Information & Sealed Tray Sterilization Panel
      this._drawPressurePanel(ctx, cx, 556, state);

      // 6. Individual Sealed Trays with safe pressure bands & progress
      if (state.sealedTrays && state.sealedTrays.length > 0) {
        this._drawSealedTrays(ctx, cx, 622, state.sealedTrays, state.time);
      }

      ctx.restore();
    }

    _drawSteamPipes(ctx, cx, cy, time, pressureNorm) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const drawPipe = (pts) => {
        // Outer dark casing
        ctx.strokeStyle = '#0d2244';
        ctx.lineWidth = 22;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();

        // Metallic sheen
        ctx.strokeStyle = '#2d5c94';
        ctx.lineWidth = 14;
        ctx.stroke();

        // Specular cyan highlight stripe
        ctx.strokeStyle = 'rgba(130, 232, 255, 0.42)';
        ctx.lineWidth = 4;
        ctx.stroke();
      };

      // Top feed pipes descending from chamber ceiling into autoclave dome
      drawPipe([[cx - 190, BOUNDS.top], [cx - 190, cy - 150], [cx - 88, cy - 150], [cx - 88, cy - 115]]);
      drawPipe([[cx + 190, BOUNDS.top], [cx + 190, cy - 150], [cx + 88, cy - 150], [cx + 88, cy - 115]]);

      // Bottom exhaust pipes extending out symmetrically
      drawPipe([[cx - 112, cy + 78], [cx - 185, cy + 78], [cx - 185, cy + 128], [cx - 265, cy + 128]]);
      drawPipe([[cx + 112, cy + 78], [cx + 185, cy + 78], [cx + 185, cy + 128], [cx + 265, cy + 128]]);

      // Pipe collar flanges
      const flanges = [
        [cx - 190, BOUNDS.top + 34, true],
        [cx + 190, BOUNDS.top + 34, true],
        [cx - 140, cy - 150, false],
        [cx + 140, cy - 150, false],
        [cx - 235, cy + 128, false],
        [cx + 235, cy + 128, false],
      ];
      flanges.forEach(([fx, fy, horiz]) => {
        ctx.fillStyle = '#193a6b';
        ctx.strokeStyle = '#6fd4ff';
        ctx.lineWidth = 2;
        if (horiz) {
          this._roundRect(ctx, fx - 16, fy - 5, 32, 10, 3);
        } else {
          this._roundRect(ctx, fx - 5, fy - 16, 10, 32, 3);
        }
        ctx.fill();
        ctx.stroke();
      });

      // Gentle animated steam wisps near top exhaust elbows
      for (const side of [-1, 1]) {
        const vx = cx + side * 190;
        const vy = cy - 164;
        for (let i = 0; i < 3; i++) {
          const p = (time * (0.55 + pressureNorm * 0.3) + i * 0.33 + (side > 0 ? 0.2 : 0)) % 1;
          const sx = vx + side * p * 18 + Math.sin(time * 3 + i) * 4;
          const sy = vy - p * 34;
          ctx.fillStyle = `rgba(215, 248, 255, ${(1 - p) * 0.26})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 5 + p * 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawConnectingRails(ctx, leftX, rightX, cx, cy, time, chargeRatio) {
      ctx.save();
      const railSegments = [
        { x1: leftX + 46, x2: cx - 114, dir: 1, color: '#b06cff', glow: '#3df5ff' },
        { x1: cx + 114, x2: rightX - 46, dir: -1, color: '#2ae8c8', glow: '#58b8ff' },
      ];

      for (const seg of railSegments) {
        const len = seg.x2 - seg.x1;

        // Backing energy conduit glow
        const halo = ctx.createLinearGradient(seg.x1, cy, seg.x2, cy);
        halo.addColorStop(0, 'rgba(61, 245, 255, 0.08)');
        halo.addColorStop(0.5, 'rgba(176, 108, 255, 0.16)');
        halo.addColorStop(1, 'rgba(42, 232, 200, 0.08)');
        ctx.fillStyle = halo;
        ctx.fillRect(seg.x1, cy - 26, len, 52);

        // Dual metallic rail bars
        for (const offsetY of [-16, 16]) {
          ctx.fillStyle = '#122c55';
          ctx.strokeStyle = '#6ec8ff';
          ctx.lineWidth = 2;
          ctx.fillRect(seg.x1, cy + offsetY - 4, len, 8);
          ctx.strokeRect(seg.x1, cy + offsetY - 4, len, 8);
        }

        // Cross-tie brackets
        const ties = 5;
        for (let i = 1; i < ties; i++) {
          const tx = seg.x1 + (len / ties) * i;
          ctx.fillStyle = '#1c3e73';
          ctx.fillRect(tx - 3, cy - 20, 6, 40);
        }

        // Animated flowing energy pulses along center rail line
        ctx.strokeStyle = seg.glow;
        ctx.lineWidth = 3;
        ctx.setLineDash([16, 22]);
        ctx.lineDashOffset = -seg.dir * time * (48 + chargeRatio * 36);
        ctx.beginPath();
        ctx.moveTo(seg.x1, cy);
        ctx.lineTo(seg.x2, cy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Glowing travelling energy orb
        const p = (time * 0.65) % 1;
        const orbX = seg.dir > 0 ? seg.x1 + p * len : seg.x2 - p * len;
        ctx.fillStyle = seg.color;
        ctx.beginPath();
        ctx.arc(orbX, cy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(orbX, cy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawChargedNode(ctx, x, y, label, primaryColor, secondaryColor, time, charge, node, state) {
      ctx.save();
      const repelShake = node && node.repelTimer > 0 ? Math.sin(time * 65) * 7 : 0;
      ctx.translate(x + repelShake, y);
      const pulse = 0.85 + Math.sin(time * 3.0) * 0.15;
      const hoverScale = node && node.hover ? 1.08 : 1.0;
      ctx.scale(hoverScale, hoverScale);

      // Outer bioluminescent aura
      const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 82);
      aura.addColorStop(0, primaryColor + '66');
      aura.addColorStop(0.55, secondaryColor + '22');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 82, 0, Math.PI * 2);
      ctx.fill();

      // Charge change / movement shockwave ring
      if (node && node.flashTimer > 0) {
        const p = 1 - Math.min(1, node.flashTimer / 0.4);
        ctx.strokeStyle = `rgba(61, 245, 255, ${(1 - p) * 0.9})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 44 + p * 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Repulsion warning ring when same-charge collision is blocked
      if (node && node.repelTimer > 0) {
        ctx.strokeStyle = '#ff5286';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 52, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Base metallic housing
      ctx.fillStyle = '#0c1f42';
      ctx.strokeStyle = node && node.hover ? '#ffffff' : secondaryColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating inner coil ring
      ctx.save();
      ctx.rotate(time * (node && node.charge === 'negative' ? -0.95 : 0.95));
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.arc(0, 0, 32, -0.45, 0.45);
        ctx.stroke();
      }
      ctx.restore();

      // Charge arc indicator
      ctx.strokeStyle = '#d9faff';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 49, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.min(1, charge));
      ctx.stroke();

      // Glowing plasma core
      const core = ctx.createRadialGradient(-4, -4, 2, 0, 0, 22 * pulse);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.42, secondaryColor);
      core.addColorStop(1, primaryColor);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, 20 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Valid / invalid next-rail movement indicator when hovered
      if (node && node.hover && state && state.chargeNodes) {
        const order = state.chargeNodes.length >= 3 ? ['left', 'center', 'right'] : ['left', 'right'];
        const nextRail = order[(order.indexOf(node.rail) + 1) % order.length];
        const blocked = state.chargeNodes.some(
          (o) => o.id !== node.id && o.rail === nextRail && o.charge === node.charge
        );
        ctx.textAlign = 'center';
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.fillStyle = blocked ? '#ff5286' : '#2ae8c8';
        ctx.fillText(
          blocked ? `✕ ${nextRail.toUpperCase()} BLOCKED` : `✓ → ${nextRail.toUpperCase()} VALID`,
          0,
          -56
        );
      }

      // Charge polarity glyph (+ or −)
      if (node) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 26px Consolas, monospace';
        ctx.fillStyle = '#041024';
        ctx.fillText(node.charge === 'positive' ? '+' : '−', 0, 1);
      }

      // Node label & control hint
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px Consolas, monospace';
      ctx.fillStyle = secondaryColor;
      ctx.fillText(label, 0, 68);
      ctx.font = '10px Consolas, monospace';
      ctx.fillStyle = '#eaf9ff';
      ctx.fillText(
        node ? (node.charge === 'positive' ? 'POSITIVE (+)' : 'NEGATIVE (−)') : `${Math.round(charge * 100)}% CHARGED`,
        0,
        83
      );
      if (node && node.hint) {
        ctx.fillStyle = 'rgba(155, 226, 255, 0.78)';
        ctx.fillText(node.hint, 0, 97);
      }

      ctx.restore();
    }

    _drawCentralAutoclave(ctx, cx, cy, time, pressureNorm, chargeRatio, state) {
      ctx.save();
      ctx.translate(cx, cy);

      // Ambient backlight behind the vessel
      const backGlow = ctx.createRadialGradient(0, 0, 40, 0, 0, 175);
      backGlow.addColorStop(0, 'rgba(61, 245, 255, 0.28)');
      backGlow.addColorStop(0.55, 'rgba(176, 108, 255, 0.16)');
      backGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = backGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 175, 0, Math.PI * 2);
      ctx.fill();

      // Main pressurized vessel silhouette
      const bodyGrad = ctx.createLinearGradient(-112, 0, 112, 0);
      bodyGrad.addColorStop(0, '#0f2750');
      bodyGrad.addColorStop(0.28, '#1f497d');
      bodyGrad.addColorStop(0.5, '#2b67a0');
      bodyGrad.addColorStop(0.75, '#193d6c');
      bodyGrad.addColorStop(1, '#0b1e3f');

      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#6fd4ff';
      ctx.lineWidth = 3.5;
      this._roundRect(ctx, -108, -118, 216, 236, 42);
      ctx.fill();
      ctx.stroke();

      // Heavy reinforcement bands & bolts
      [-68, 68].forEach((by) => {
        ctx.fillStyle = '#0c2042';
        ctx.fillRect(-108, by - 7, 216, 14);
        ctx.strokeStyle = '#58b8ff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-108, by - 7, 216, 14);
        for (let bx = -84; bx <= 84; bx += 28) {
          ctx.fillStyle = '#9be2ff';
          ctx.beginPath();
          ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Top safety valve cap
      ctx.fillStyle = '#183a69';
      ctx.strokeStyle = '#3df5ff';
      ctx.lineWidth = 2.5;
      this._roundRect(ctx, -28, -138, 56, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b06cff';
      this._roundRect(ctx, -40, -148, 80, 10, 5);
      ctx.fill();

      // Central pressurized core porthole
      const portGrad = ctx.createRadialGradient(0, 6, 6, 0, 12, 56);
      portGrad.addColorStop(0, '#e8ffff');
      portGrad.addColorStop(0.32, '#3df5ff');
      portGrad.addColorStop(0.7, '#5a3ec9');
      portGrad.addColorStop(1, '#091533');
      ctx.fillStyle = portGrad;
      ctx.beginPath();
      ctx.arc(0, 12, 52, 0, Math.PI * 2);
      ctx.fill();

      // Rotating inner energy rings inside porthole
      ctx.save();
      ctx.translate(0, 12);
      ctx.rotate(time * (1.1 + chargeRatio * 0.9));
      ctx.strokeStyle = 'rgba(220, 255, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-time * 2.2);
      ctx.strokeStyle = 'rgba(176, 108, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Porthole metallic rim
      ctx.strokeStyle = '#9be2ff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 12, 53, 0, Math.PI * 2);
      ctx.stroke();

      // Rhythm Beat Ring shrinking toward the target porthole rim
      if (state && state.mode === STATES.PLAYING) {
        const beatR = 53 + (1 - state.beatPhase) * 58;
        const nearBeat = Math.min(state.beatPhase, 1 - state.beatPhase) <= CA.CONFIG.RHYTHM.perfectWindow;
        ctx.strokeStyle = nearBeat ? '#3df5ff' : 'rgba(176, 108, 255, 0.72)';
        ctx.lineWidth = nearBeat ? 5 : 2.5;
        ctx.beginPath();
        ctx.arc(0, 12, beatR, 0, Math.PI * 2);
        ctx.stroke();

        // Compact rhythm judgment badge
        if (state.judgeTimer > 0 && state.lastJudge) {
          ctx.textAlign = 'center';
          ctx.font = 'bold 14px Consolas, monospace';
          ctx.fillStyle = state.judgeColor;
          ctx.fillText(state.lastJudge, 0, 92);
        }
      }

      // Analog pressure dial mounted above the porthole
      ctx.save();
      ctx.translate(0, -68);
      ctx.fillStyle = '#07142e';
      ctx.strokeStyle = '#6fd4ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Gauge arc zones (turquoise -> cyan -> purple)
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#2ae8c8';
      ctx.beginPath();
      ctx.arc(0, 0, 18, Math.PI * 0.8, Math.PI * 1.35);
      ctx.stroke();
      ctx.strokeStyle = '#b06cff';
      ctx.beginPath();
      ctx.arc(0, 0, 18, Math.PI * 1.35, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = '#ff5286';
      ctx.beginPath();
      ctx.arc(0, 0, 18, Math.PI * 1.85, Math.PI * 2.2);
      ctx.stroke();

      // Animated pressure needle
      const needleAngle = Math.PI * 0.8 + pressureNorm * Math.PI * 1.4;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(needleAngle) * 16, Math.sin(needleAngle) * 16);
      ctx.stroke();
      ctx.fillStyle = '#3df5ff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Side clamp latches
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#183663';
        ctx.strokeStyle = '#58b8ff';
        ctx.lineWidth = 2;
        this._roundRect(ctx, side > 0 ? 102 : -118, -22, 16, 44, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Advanced containment ring & stabilizer pylons for Level 2+
      if (state && state.level && state.level.id >= 2) {
        ctx.save();
        ctx.rotate(-time * 0.55);
        ctx.strokeStyle = 'rgba(176, 108, 255, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([18, 14]);
        ctx.beginPath();
        ctx.arc(0, 0, 148, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawSealedTrays(ctx, cx, cy, trays, time) {
      const cardW = 132;
      const cardH = 44;
      const gap = 14;
      const totalW = trays.length * cardW + (trays.length - 1) * gap;
      const startX = cx - totalW * 0.5;

      trays.forEach((tray, i) => {
        const x = startX + i * (cardW + gap);
        const y = cy - cardH * 0.5;
        const isDone = tray.status === 'complete';
        const isActive = tray.status === 'sterilizing';
        const isWarn = tray.status === 'warning' || tray.status === 'failed';
        const shake = tray.failTimer > 0 ? Math.sin(time * 55) * 2.5 : 0;

        ctx.save();
        ctx.translate(shake, 0);

        ctx.fillStyle = isDone
          ? 'rgba(18, 66, 72, 0.90)'
          : isWarn
          ? 'rgba(66, 18, 38, 0.90)'
          : 'rgba(7, 20, 52, 0.88)';
        ctx.strokeStyle = isDone
          ? '#2ae8c8'
          : isActive
          ? '#3df5ff'
          : isWarn
          ? '#ff5286'
          : 'rgba(155, 226, 255, 0.42)';
        ctx.lineWidth = isDone || isActive ? 2.2 : 1.5;
        this._roundRect(ctx, x, y, cardW, cardH, 8);
        ctx.fill();
        ctx.stroke();

        // Success flash ring
        if (tray.flashTimer > 0) {
          ctx.strokeStyle = `rgba(42, 232, 200, ${Math.min(1, tray.flashTimer)})`;
          ctx.lineWidth = 3;
          this._roundRect(ctx, x - 3, y - 3, cardW + 6, cardH + 6, 10);
          ctx.stroke();
        }

        // Title & safe pressure band
        ctx.textAlign = 'left';
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.fillStyle = isDone ? '#2ae8c8' : isWarn ? '#ff7aa4' : '#eaf9ff';
        ctx.fillText(isDone ? `${tray.label} ✓` : tray.label, x + 8, y + 14);

        ctx.textAlign = 'right';
        ctx.font = '9px Consolas, monospace';
        ctx.fillStyle = isActive ? '#3df5ff' : '#89b4d9';
        ctx.fillText(`${tray.minP}–${tray.maxP}%`, x + cardW - 8, y + 14);

        // Individual progress bar
        const bx = x + 8;
        const by = y + 23;
        const bw = cardW - 16;
        const bh = 8;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        this._roundRect(ctx, bx, by, bw, bh, 4);
        ctx.fill();

        const fillW = Math.max(tray.progress > 0 ? 5 : 0, (tray.progress / 100) * bw);
        if (fillW > 0) {
          ctx.fillStyle = isDone ? '#2ae8c8' : isWarn ? '#ff5286' : '#3df5ff';
          this._roundRect(ctx, bx, by, fillW, bh, 4);
          ctx.fill();
        }

        // Status footer
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px Consolas, monospace';
        ctx.fillStyle = isDone ? '#2ae8c8' : isActive ? '#3df5ff' : isWarn ? '#ff5286' : '#89b4d9';
        ctx.fillText(
          isDone ? 'STERILIZED' : isActive ? `${Math.round(tray.progress)}% ACTIVE` : isWarn ? 'OUT OF BAND' : 'WAITING',
          x + cardW * 0.5,
          y + 39
        );

        ctx.restore();
      });
    }

    _drawPressurePanel(ctx, cx, cy, state) {
      ctx.save();
      const R = CA.CONFIG.RHYTHM;
      const p = state.chamberPressure !== undefined ? state.chamberPressure : 48;
      const tray = state.trayProgress !== undefined ? state.trayProgress : 0;
      const inSafe = p >= R.minSafePressure && p <= R.maxSafePressure;
      const pw = 420;
      const ph = 74;
      const px = cx - pw * 0.5;
      const py = cy - ph * 0.5;

      ctx.fillStyle = 'rgba(7, 20, 52, 0.90)';
      ctx.strokeStyle = inSafe ? '#2ae8c8' : '#ff5286';
      ctx.lineWidth = 2;
      this._roundRect(ctx, px, py, pw, ph, 10);
      ctx.fill();
      ctx.stroke();

      // Top row: Pressure control bar with MIN/MAX safe limits
      const barX = px + 14;
      const barY = py + 24;
      const barW = pw - 28;
      const barH = 12;

      ctx.textAlign = 'left';
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.fillStyle = '#89b4d9';
      ctx.fillText(`PRESSURE: ${Math.round(p)}%`, barX, py + 16);

      ctx.textAlign = 'right';
      const phaseName = state.activePhase ? state.activePhase.name : 'NORMAL';
      ctx.fillStyle = inSafe ? '#2ae8c8' : '#ff5286';
      ctx.fillText(
        inSafe
          ? `SAFE • ${phaseName}`
          : p < R.minSafePressure
          ? `LOW DANGER • ${phaseName}`
          : `HIGH DANGER • ${phaseName}`,
        px + pw - 14,
        py + 16
      );

      // Bar background + highlighted safe zone band
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      this._roundRect(ctx, barX, barY, barW, barH, 6);
      ctx.fill();

      const minX = barX + (R.minSafePressure / 100) * barW;
      const maxX = barX + (R.maxSafePressure / 100) * barW;
      ctx.fillStyle = 'rgba(42, 232, 200, 0.24)';
      ctx.fillRect(minX, barY, maxX - minX, barH);

      // Current pressure fill
      ctx.fillStyle = inSafe ? '#3df5ff' : '#ff5286';
      this._roundRect(ctx, barX, barY, Math.max(8, (p / 100) * barW), barH, 6);
      ctx.fill();

      // MIN / MAX ticks
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(minX, barY - 2);
      ctx.lineTo(minX, barY + barH + 2);
      ctx.moveTo(maxX, barY - 2);
      ctx.lineTo(maxX, barY + barH + 2);
      ctx.stroke();

      // Bottom row: Sealed Tray Sterilization progress
      const tBarY = py + 54;
      ctx.textAlign = 'left';
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.fillStyle = '#9be2ff';
      ctx.fillText(`SEALED TRAY STERILIZATION: ${Math.round(tray)}%`, barX, py + 48);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#b06cff';
      ctx.fillText(`${state.bpm || R.baseBpm} BPM`, px + pw - 14, py + 48);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      this._roundRect(ctx, barX, tBarY, barW, 10, 5);
      ctx.fill();

      const tGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      tGrad.addColorStop(0, '#b06cff');
      tGrad.addColorStop(0.55, '#3df5ff');
      tGrad.addColorStop(1, '#2ae8c8');
      ctx.fillStyle = tGrad;
      this._roundRect(ctx, barX, tBarY, Math.max(6, (tray / 100) * barW), 10, 5);
      ctx.fill();

      ctx.restore();
    }

    _drawAmbientBubbles(ctx, bubbles, time) {
      ctx.save();
      for (const b of bubbles) {
        const bx = b.x + Math.sin(time * 1.4 + b.driftPhase) * b.driftAmp;
        ctx.strokeStyle = `rgba(195, 248, 245, ${b.alpha})`;
        ctx.fillStyle = `rgba(195, 248, 245, ${b.alpha * 0.25})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawConduitLinks(ctx, state) {
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -state.time * 24;
      ctx.lineWidth = 2.5;

      for (const valve of state.valves) {
        if (!valve.targetId) continue;
        const target =
          state.walls.find((w) => w.id === valve.targetId) ||
          state.vents.find((v) => v.id === valve.targetId);
        if (!target) continue;

        const tx = target.w !== undefined ? target.x + target.w * 0.5 : target.x;
        const ty = target.h !== undefined ? target.y + target.h * 0.5 : target.y;

        ctx.strokeStyle = valve.activated
          ? 'rgba(77, 232, 209, 0.55)'
          : 'rgba(212, 162, 89, 0.35)';
        ctx.beginPath();
        ctx.moveTo(valve.x, valve.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawAirlock(ctx, exit, isOpen, time) {
      if (!exit) return;
      ctx.save();
      ctx.translate(exit.x, exit.y);

      const glow = isOpen ? 0.48 + Math.sin(time * 4) * 0.16 : 0.14;
      const halo = ctx.createRadialGradient(0, 0, exit.radius * 0.2, 0, 0, exit.radius * 1.9);
      halo.addColorStop(0, isOpen ? `rgba(77, 232, 209, ${glow})` : 'rgba(255, 107, 122, 0.22)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, exit.radius * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Brass hatch ring
      ctx.fillStyle = '#1b2b32';
      ctx.strokeStyle = isOpen ? COLORS.teal : COLORS.brass;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, exit.radius + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner portal
      if (isOpen) {
        ctx.fillStyle = 'rgba(77, 232, 209, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, exit.radius - 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.rotate(time * 1.4);
        ctx.strokeStyle = COLORS.teal;
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(exit.radius - 4, 0);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Locked bulkhead crossbars
        ctx.fillStyle = '#102028';
        ctx.beginPath();
        ctx.arc(0, 0, exit.radius - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 107, 122, 0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-14, -14);
        ctx.lineTo(14, 14);
        ctx.moveTo(14, -14);
        ctx.lineTo(-14, 14);
        ctx.stroke();
      }

      // Label
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = isOpen ? COLORS.teal : COLORS.textMuted;
      ctx.fillText(isOpen ? 'AIRLOCK OPEN' : 'LOCKED', 0, exit.radius + 22);
      ctx.restore();
    }

    _drawTideBarriers(ctx, barriers, time) {
      if (!barriers || barriers.length === 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      for (const b of barriers) {
        if (b.state === 'idle') continue;

        if (b.state === 'warn') {
          const blink = 0.14 + Math.abs(Math.sin(time * 12)) * 0.2;
          ctx.fillStyle = `rgba(255, 82, 134, ${blink})`;
          ctx.strokeStyle = 'rgba(255, 110, 199, 0.72)';
          ctx.lineWidth = 2;
          ctx.setLineDash([10, 8]);
          if (b.pattern === 'sweep_lr') {
            ctx.fillRect(BOUNDS.left, b.y, BOUNDS.right - BOUNDS.left, b.h);
            ctx.strokeRect(BOUNDS.left, b.y, BOUNDS.right - BOUNDS.left, b.h);
            ctx.setLineDash([]);
            ctx.font = 'bold 11px Consolas, monospace';
            ctx.fillStyle = '#ff7aa4';
            ctx.textAlign = 'left';
            ctx.fillText('⚠ TIDE BARRIER APPROACHING →', BOUNDS.left + 16, b.y + b.h * 0.5 + 4);
          } else {
            ctx.fillRect(b.x, BOUNDS.top, b.w, BOUNDS.bottom - BOUNDS.top);
            ctx.strokeRect(b.x, BOUNDS.top, b.w, BOUNDS.bottom - BOUNDS.top);
            ctx.setLineDash([]);
            ctx.font = 'bold 11px Consolas, monospace';
            ctx.fillStyle = '#ff7aa4';
            ctx.textAlign = 'center';
            ctx.fillText('⚠ BARRIER', b.x + b.w * 0.5, BOUNDS.top + 28);
          }
          continue;
        }

        // Active calcifying coral-mineral barrier
        const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
        grad.addColorStop(0, '#4f2f9e');
        grad.addColorStop(0.5, '#b06cff');
        grad.addColorStop(1, '#3df5ff');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#e8ffff';
        ctx.lineWidth = 2.5;
        this._roundRect(ctx, b.x, b.y, b.w, b.h, 8);
        ctx.fill();
        ctx.stroke();

        // Calcified ridge texture lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 1.5;
        for (let i = 16; i < Math.max(b.w, b.h) - 12; i += 24) {
          ctx.beginPath();
          if (b.pattern === 'sweep_lr') {
            ctx.moveTo(b.x + i, b.y + 6);
            ctx.lineTo(b.x + i + 8, b.y + b.h - 6);
          } else {
            ctx.moveTo(b.x + 6, b.y + i);
            ctx.lineTo(b.x + b.w - 6, b.y + i + 8);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawWalls(ctx, walls, time) {
      for (const w of walls) {
        ctx.save();
        if (w.kind === 'gate') {
          const alpha = 1 - w.openAmount;
          if (alpha <= 0.04) {
            // Draw faint floor track when open
            ctx.strokeStyle = 'rgba(77, 232, 209, 0.25)';
            ctx.setLineDash([6, 6]);
            ctx.strokeRect(w.x, w.y, w.w, w.h);
            ctx.restore();
            continue;
          }

          ctx.globalAlpha = Math.max(0.18, alpha);
          const grad = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
          grad.addColorStop(0, '#5a3a22');
          grad.addColorStop(0.5, COLORS.brass);
          grad.addColorStop(1, '#4c2e19');
          ctx.fillStyle = grad;
          ctx.fillRect(w.x, w.y, w.w, w.h);

          // Energy stripe indicating gate status
          const pulse = 0.55 + Math.sin(time * 5) * 0.25;
          ctx.strokeStyle = `rgba(255, 184, 92, ${pulse})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 4));
        } else {
          // Riveted steel bulkhead
          const grad = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
          grad.addColorStop(0, '#2a4652');
          grad.addColorStop(0.5, '#1b313a');
          grad.addColorStop(1, '#122229');
          ctx.fillStyle = grad;
          this._roundRect(ctx, w.x, w.y, w.w, w.h, 6);
          ctx.fill();

          ctx.strokeStyle = 'rgba(212, 162, 89, 0.55)';
          ctx.lineWidth = 2;
          this._roundRect(ctx, w.x, w.y, w.w, w.h, 6);
          ctx.stroke();

          // Corner rivets
          ctx.fillStyle = COLORS.brassDark;
          const r = 2.6;
          if (w.w > 24 && w.h > 24) {
            const pts = [
              [w.x + 9, w.y + 9],
              [w.x + w.w - 9, w.y + 9],
              [w.x + 9, w.y + w.h - 9],
              [w.x + w.w - 9, w.y + w.h - 9],
            ];
            for (const [rx, ry] of pts) {
              ctx.beginPath();
              ctx.arc(rx, ry, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }
    }

    _drawVents(ctx, vents, time) {
      for (const v of vents) {
        ctx.save();
        ctx.translate(v.x, v.y);
        const angle = Math.atan2(v.dirY, v.dirX);
        ctx.rotate(angle);

        if (!v.disabled) {
          if (v.state === 'warn') {
            const blink = 0.22 + Math.abs(Math.sin(time * 18)) * 0.26;
            ctx.fillStyle = `rgba(255, 184, 92, ${blink})`;
            ctx.fillRect(10, -v.width * 0.42, v.length, v.width * 0.84);
            ctx.strokeStyle = 'rgba(255, 184, 92, 0.65)';
            ctx.setLineDash([8, 6]);
            ctx.lineWidth = 1.5;
            ctx.strokeRect(10, -v.width * 0.42, v.length, v.width * 0.84);
          } else if (v.state === 'active') {
            const jetGrad = ctx.createLinearGradient(8, 0, 8 + v.length, 0);
            jetGrad.addColorStop(0, 'rgba(255, 250, 235, 0.92)');
            jetGrad.addColorStop(0.45, 'rgba(255, 155, 102, 0.68)');
            jetGrad.addColorStop(1, 'rgba(255, 95, 95, 0)');
            ctx.fillStyle = jetGrad;

            const wobble = Math.sin(time * 42) * 3;
            ctx.beginPath();
            ctx.moveTo(8, -v.width * 0.34);
            ctx.lineTo(8 + v.length, -v.width * 0.68 + wobble);
            ctx.lineTo(8 + v.length, v.width * 0.68 + wobble);
            ctx.lineTo(8, v.width * 0.34);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Brass nozzle housing
        ctx.setLineDash([]);
        ctx.fillStyle = v.disabled ? '#1e353d' : '#4a351d';
        ctx.strokeStyle = v.disabled ? COLORS.teal : COLORS.brass;
        ctx.lineWidth = 2.5;
        this._roundRect(ctx, -14, -15, 26, 30, 5);
        ctx.fill();
        ctx.stroke();

        // Status diode
        ctx.fillStyle = v.disabled
          ? COLORS.teal
          : v.state === 'active'
          ? COLORS.danger
          : v.state === 'warn'
          ? COLORS.amber
          : '#56757a';
        ctx.beginPath();
        ctx.arc(-2, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    _drawValves(ctx, valves, time) {
      const roleMeta = {
        intake: { color: '#3df5ff', glow: 'rgba(61, 245, 255, ', label: 'INTAKE', glyph: '+' },
        relief: { color: '#b06cff', glow: 'rgba(176, 108, 255, ', label: 'RELIEF', glyph: '−' },
        stabilizer: { color: '#2ae8c8', glow: 'rgba(42, 232, 200, ', label: 'STABILIZE', glyph: '≈' },
      };

      for (const v of valves) {
        const meta = roleMeta[v.role] || roleMeta.intake;
        ctx.save();
        ctx.translate(v.x, v.y);

        const activeScale = 1 + v.hoverAmount * 0.14 + Math.max(0, v.flashTimer) * 0.35;
        ctx.scale(activeScale, activeScale);

        // Outer ambient role-colored glow
        ctx.fillStyle = `${meta.glow}${v.activated ? 0.34 + v.hoverAmount * 0.2 : 0.18 + v.hoverAmount * 0.2})`;
        ctx.beginPath();
        ctx.arc(0, 0, v.radius + 14 + Math.sin(time * 3.2) * 2, 0, Math.PI * 2);
        ctx.fill();

        if (v.selected || v.hover) {
          ctx.strokeStyle = v.hover ? '#ffffff' : meta.color;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.lineDashOffset = -time * (v.role === 'relief' ? -24 : 24);
          ctx.beginPath();
          ctx.arc(0, 0, v.radius + 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Interaction flash ring
        if (v.flashTimer > 0) {
          const p = 1 - Math.min(1, v.flashTimer / 0.35);
          ctx.strokeStyle = `${meta.glow}${(1 - p) * 0.9})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, v.radius + 6 + p * 26, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Smooth circular pressure gauge arc around valve
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, v.radius + 6, -Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();

        if (v.pressure > 0.01) {
          ctx.strokeStyle = meta.color;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, v.radius + 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * v.pressure);
          ctx.stroke();
        }

        // Individual wheel animation per valve role
        ctx.save();
        ctx.rotate(v.role === 'relief' ? -v.spin : v.spin);
        ctx.fillStyle = '#0d2244';
        ctx.beginPath();
        ctx.arc(0, 0, v.radius - 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = v.activated ? meta.color : v.hover ? '#ffffff' : 'rgba(155, 226, 255, 0.72)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, v.radius - 2, 0, Math.PI * 2);
        ctx.stroke();

        const spokes = v.role === 'stabilizer' ? 6 : 4;
        for (let i = 0; i < spokes; i++) {
          ctx.rotate((Math.PI * 2) / spokes);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(v.radius - 2, 0);
          ctx.stroke();
        }
        ctx.restore();

        // Center role glyph badge
        ctx.fillStyle = v.activated ? meta.color : '#102850';
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 14px Consolas, monospace';
        ctx.fillStyle = v.activated ? '#041024' : meta.color;
        ctx.fillText(meta.glyph, 0, 1);

        ctx.restore();

        // Role label & live percentage readout
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 10px Consolas, monospace';
        const pct = Math.round(v.pressure * 100);
        ctx.fillStyle = v.activated || v.hover || v.selected ? meta.color : '#9be2ff';
        ctx.fillText(`${meta.label} ${pct}%`, v.x, v.y + v.radius + 20);
        ctx.restore();
      }
    }

    _drawCorals(ctx, corals, time) {
      for (const c of corals) {
        ctx.save();
        ctx.translate(c.x, c.y);
        const bob = Math.sin(time * 2.2 + c.pulsePhase) * 2.5;
        ctx.translate(0, bob);

        const color = c.sterilized ? COLORS.coralPure : COLORS.coralRaw;
        const glowColor = c.sterilized ? 'rgba(77, 232, 209, 0.34)' : 'rgba(255, 107, 122, 0.30)';

        // Bioluminescent halo
        const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, c.radius * 1.9);
        halo.addColorStop(0, glowColor);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, c.radius * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Draw stylized coral branches
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineWidth = 6;
        const branches = 5 + (c.variant % 2);
        for (let i = 0; i < branches; i++) {
          const a = -Math.PI + ((i + 0.5) / branches) * Math.PI * 1.15 - Math.PI * 0.08;
          const sway = Math.sin(time * 2.8 + i + c.pulsePhase) * 0.08;
          const len = c.radius * (0.72 + (i % 2) * 0.25);
          ctx.beginPath();
          ctx.moveTo(0, 6);
          ctx.quadraticCurveTo(
            Math.cos(a) * len * 0.55,
            Math.sin(a) * len * 0.55 + 4,
            Math.cos(a + sway) * len,
            Math.sin(a + sway) * len
          );
          ctx.stroke();

          ctx.fillStyle = c.sterilized ? '#c2fff5' : '#ffbbc2';
          ctx.beginPath();
          ctx.arc(Math.cos(a + sway) * len, Math.sin(a + sway) * len, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Porcelain containment pedestal
        ctx.fillStyle = '#213a44';
        ctx.strokeStyle = c.sterilized ? COLORS.teal : COLORS.brass;
        ctx.lineWidth = 2;
        this._roundRect(ctx, -14, 6, 28, 10, 4);
        ctx.fill();
        ctx.stroke();

        // Unsterilized pulsing prompt ring
        if (!c.sterilized) {
          const ring = c.radius + 5 + Math.sin(time * 5 + c.pulsePhase) * 3;
          ctx.strokeStyle = 'rgba(255, 107, 122, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, ring, 0, Math.PI * 2);
          ctx.stroke();
        } else if (c.bloom > 0) {
          ctx.strokeStyle = 'rgba(77, 232, 209, 0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, c.radius * (0.85 + c.bloom * 0.2), 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    _drawSpores(ctx, spores, time) {
      for (const s of spores) {
        if (s.cleared) continue;
        ctx.save();
        ctx.translate(s.x, s.y);

        const pulse = 1 + Math.sin(time * 4.5 + s.wobble) * 0.1;
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s.radius * 1.9);
        glow.addColorStop(0, 'rgba(182, 230, 91, 0.48)');
        glow.addColorStop(1, 'rgba(182, 230, 91, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * 1.9 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Spiky spore body
        ctx.fillStyle = '#48691e';
        ctx.strokeStyle = COLORS.spore;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const spikes = 10;
        for (let i = 0; i < spikes * 2; i++) {
          const r = i % 2 === 0 ? s.radius * 1.05 * pulse : s.radius * 0.66;
          const a = (i / (spikes * 2)) * Math.PI * 2 + time * 0.8;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#dfff99';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    _drawPulses(ctx, pulses) {
      for (const p of pulses) {
        const progress = p.age / p.maxAge;
        const alpha = Math.max(0, 1 - progress);
        ctx.save();
        ctx.strokeStyle = `rgba(240, 202, 130, ${alpha * 0.9})`;
        ctx.lineWidth = 6 * alpha + 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(77, 232, 209, ${alpha * 0.65})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawParticles(ctx, particles) {
      ctx.save();
      for (const p of particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPlayer(ctx, player, time) {
      ctx.save();
      ctx.translate(player.x, player.y);

      if (player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      ctx.rotate(player.angle);

      // Soft bioluminescent aura around the bathysphere
      const pHalo = ctx.createRadialGradient(0, 0, 8, 0, 0, player.radius * 2.1);
      pHalo.addColorStop(0, 'rgba(61, 245, 255, 0.28)');
      pHalo.addColorStop(0.6, 'rgba(176, 108, 255, 0.10)');
      pHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = pHalo;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Rear thruster glow when moving
      if (player.thrusting) {
        const flicker = 12 + Math.random() * 8;
        const tGrad = ctx.createLinearGradient(-16, 0, -16 - flicker, 0);
        tGrad.addColorStop(0, 'rgba(77, 232, 209, 0.9)');
        tGrad.addColorStop(1, 'rgba(77, 232, 209, 0)');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(-14, -7);
        ctx.lineTo(-16 - flicker, 0);
        ctx.lineTo(-14, 7);
        ctx.closePath();
        ctx.fill();
      }

      // Outer bathysphere brass ring
      ctx.fillStyle = '#3d2e1b';
      ctx.strokeStyle = COLORS.brassLight;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Forward stabilizer fins
      ctx.fillStyle = COLORS.brass;
      ctx.fillRect(-16, -player.radius - 3, 12, 6);
      ctx.fillRect(-16, player.radius - 3, 12, 6);

      // Glowing glass viewport dome
      const dome = ctx.createRadialGradient(5, -3, 2, 3, 0, 11);
      dome.addColorStop(0, '#dcfffb');
      dome.addColorStop(0.55, '#4de8d1');
      dome.addColorStop(1, '#115961');
      ctx.fillStyle = dome;
      ctx.beginPath();
      ctx.arc(5, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();

      // Forward beam cone hint
      const beam = ctx.createLinearGradient(14, 0, 56, 0);
      beam.addColorStop(0, 'rgba(77, 232, 209, 0.22)');
      beam.addColorStop(1, 'rgba(77, 232, 209, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(14, -5);
      ctx.lineTo(56, -20);
      ctx.lineTo(56, 20);
      ctx.lineTo(14, 5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _drawChamberFrame(ctx, state) {
      ctx.save();
      // Outer metallic casing
      ctx.fillStyle = '#0e1d24';
      ctx.fillRect(0, 0, WIDTH, BOUNDS.top);
      ctx.fillRect(0, BOUNDS.bottom, WIDTH, HEIGHT - BOUNDS.bottom);
      ctx.fillRect(0, BOUNDS.top, BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.fillRect(BOUNDS.right, BOUNDS.top, WIDTH - BOUNDS.right, BOUNDS.bottom - BOUNDS.top);

      // Brass inner bezel
      ctx.strokeStyle = COLORS.brass;
      ctx.lineWidth = 4;
      this._roundRect(ctx, BOUNDS.left - 2, BOUNDS.top - 2, BOUNDS.right - BOUNDS.left + 4, BOUNDS.bottom - BOUNDS.top + 4, 8);
      ctx.stroke();

      // Decorative rivets along the bezel
      ctx.fillStyle = COLORS.brassDark;
      for (let x = 90; x <= WIDTH - 90; x += 110) {
        ctx.beginPath();
        ctx.arc(x, BOUNDS.top - 12, 3.2, 0, Math.PI * 2);
        ctx.arc(x, BOUNDS.bottom + 14, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let y = 140; y <= HEIGHT - 110; y += 110) {
        ctx.beginPath();
        ctx.arc(28, y, 3.2, 0, Math.PI * 2);
        ctx.arc(WIDTH - 28, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bottom chamber control instructions rail
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.fillStyle = '#9be2ff';
      ctx.textAlign = 'left';
      ctx.fillText(
        'VALVES: [CLICK] Toggle  •  [SCROLL] Adjust  •  [E] Activate  •  [- / =] Pressure  •  [TAB] Next',
        BOUNDS.left,
        HEIGHT - 20
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = state.soundMuted ? COLORS.amber : COLORS.teal;
      ctx.fillText(state.soundMuted ? 'AUDIO: MUTED [M]' : 'AUDIO: ON [M]', BOUNDS.right, HEIGHT - 20);

      ctx.restore();
    }

    _drawHUD(ctx, state) {
      ctx.save();
      const level = state.level;
      if (!level) {
        ctx.restore();
        return;
      }

      // Level title & depth
      ctx.textAlign = 'left';
      ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.text;
      ctx.fillText(`LEVEL ${level.id}: ${level.name.toUpperCase()}`, BOUNDS.left, 40);
      ctx.font = '12px Consolas, monospace';
      ctx.fillStyle = COLORS.brassLight;
      ctx.fillText(`${level.depth}  •  TARGET ${level.targetPressure} BAR`, BOUNDS.left, 62);

      // Coral sterilization counter
      const done = state.corals.filter((c) => c.sterilized).length;
      const total = state.corals.length;
      ctx.textAlign = 'center';
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.fillStyle = COLORS.textMuted;
      ctx.fillText('CORALS STERILIZED', 540, 34);
      ctx.font = 'bold 24px Consolas, monospace';
      ctx.fillStyle = done === total ? COLORS.teal : COLORS.coralRaw;
      ctx.fillText(`${done} / ${total}`, 540, 63);

      // Score
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.fillStyle = COLORS.textMuted;
      ctx.fillText('SCORE', 725, 34);
      ctx.font = 'bold 24px Consolas, monospace';
      ctx.fillStyle = COLORS.brassLight;
      ctx.fillText(String(state.score).padStart(5, '0'), 725, 63);

      // Timer
      const timeLeft = Math.max(0, state.timeRemaining);
      const mins = Math.floor(timeLeft / 60);
      const secs = Math.floor(timeLeft % 60);
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.fillStyle = COLORS.textMuted;
      ctx.fillText('TIMER', 885, 34);
      ctx.font = 'bold 24px Consolas, monospace';
      ctx.fillStyle = timeLeft <= 15 ? COLORS.danger : COLORS.text;
      ctx.fillText(`${mins}:${String(secs).padStart(2, '0')}`, 885, 63);

      // Hull integrity pips
      ctx.textAlign = 'right';
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.fillStyle = COLORS.textMuted;
      ctx.fillText('HULL INTEGRITY', BOUNDS.right - 95, 34);
      const maxHull = state.player ? state.player.maxHull : 3;
      const hull = state.player ? state.player.hull : 0;
      for (let i = 0; i < maxHull; i++) {
        const px = BOUNDS.right - 165 + i * 32;
        const py = 54;
        ctx.fillStyle = i < hull ? COLORS.teal : 'rgba(255, 255, 255, 0.1)';
        ctx.strokeStyle = i < hull ? '#c8fff7' : COLORS.brassDark;
        ctx.lineWidth = 2;
        this._roundRect(ctx, px, py - 9, 24, 16, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Pulse cooldown mini-bar
      const readyRatio = state.player
        ? Math.max(0, Math.min(1, 1 - state.player.pulseCooldown / CA.CONFIG.PLAYER.pulseCooldown))
        : 1;
      const barX = BOUNDS.right - 66;
      const barY = 30;
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.fillStyle = readyRatio >= 1 ? COLORS.amber : COLORS.textMuted;
      ctx.fillText('PULSE', barX + 30, barY + 2);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      this._roundRect(ctx, barX, barY + 12, 60, 12, 4);
      ctx.fill();
      ctx.fillStyle = readyRatio >= 1 ? COLORS.amber : COLORS.teal;
      this._roundRect(ctx, barX, barY + 12, 60 * readyRatio, 12, 4);
      ctx.fill();

      ctx.restore();
    }

    _drawRhythmTrackHUD(ctx, state) {
      const R = CA.CONFIG.RHYTHM;
      const trackW = 540;
      const trackH = 44;
      const tx = (WIDTH - trackW) * 0.5;
      const ty = BOUNDS.top + 12;
      const hitX = tx + 112;
      const pixelsPerBeat = 102;
      const cy = ty + trackH * 0.5;

      ctx.save();
      // Track panel background
      ctx.fillStyle = 'rgba(7, 20, 52, 0.88)';
      ctx.strokeStyle = state.targetFlash > 0 ? state.judgeColor : 'rgba(61, 245, 255, 0.45)';
      ctx.lineWidth = 2;
      this._roundRect(ctx, tx, ty, trackW, trackH, 10);
      ctx.fill();
      ctx.stroke();

      // Clip scrolling notes inside track bounds
      ctx.save();
      this._roundRect(ctx, tx + 2, ty + 2, trackW - 4, trackH - 4, 8);
      ctx.clip();

      // Subtle guide rail
      ctx.strokeStyle = 'rgba(155, 226, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx + 12, cy);
      ctx.lineTo(tx + trackW - 12, cy);
      ctx.stroke();

      // Timing target zone highlight
      ctx.fillStyle = state.targetFlash > 0 ? 'rgba(61, 245, 255, 0.24)' : 'rgba(42, 232, 200, 0.14)';
      ctx.beginPath();
      ctx.arc(hitX, cy, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = state.targetFlash > 0 ? state.judgeColor : '#3df5ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hitX, cy, 14, 0, Math.PI * 2);
      ctx.stroke();

      // Moving rhythm notes from the active level pattern
      for (let i = 0; i < state.patternBeats.length; i++) {
        if (state.hitNotes && state.hitNotes.has(i)) continue;
        const beatPos = state.patternBeats[i];
        let delta = beatPos - state.measureBeat;
        while (delta < -0.75) delta += R.measureBeats;
        while (delta > R.measureBeats - 0.75) delta -= R.measureBeats;

        const nx = hitX + delta * pixelsPerBeat;
        if (nx < tx + 10 || nx > tx + trackW - 10) continue;

        const isDownbeat = Math.abs(beatPos) < 0.01;
        const isMissed = state.missedNotes && state.missedNotes.has(i);
        const color = isMissed ? '#ff5286' : isDownbeat ? '#3df5ff' : beatPos % 1 === 0 ? '#2ae8c8' : '#b06cff';

        ctx.fillStyle = color;
        ctx.globalAlpha = isMissed ? 0.45 : 0.92;
        ctx.beginPath();
        ctx.arc(nx, cy, isDownbeat ? 10 : 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(nx, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // Pattern & accuracy badges
      const total = (state.hitCount || 0) + (state.missCount || 0);
      const acc = total > 0 ? Math.round(((state.hitCount || 0) / total) * 100) : 100;
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9be2ff';
      ctx.fillText(`${state.patternName}  •  ${state.bpm} BPM`, tx + 14, ty + trackH + 13);

      ctx.textAlign = 'right';
      ctx.fillStyle = state.combo > 0 ? '#3df5ff' : '#89b4d9';
      ctx.fillText(`COMBO x${state.combo}  •  ACC ${acc}%`, tx + trackW - 14, ty + trackH + 13);

      ctx.restore();
    }

    _drawToasts(ctx, toasts) {
      if (!toasts || toasts.length === 0) return;
      ctx.save();
      ctx.textAlign = 'center';
      for (const t of toasts) {
        const alpha = Math.max(0, Math.min(1, t.life / 0.5));
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = t.color || COLORS.teal;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.restore();
    }

    _drawBackdropScrim(ctx, alpha) {
      ctx.fillStyle = `rgba(3, 15, 22, ${alpha})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    _drawButton(ctx, id, x, y, w, h, label, accent, sublabel) {
      ctx.save();
      const hover = this.hoverButtonId === id;
      const fill = hover ? 'rgba(212, 162, 89, 0.28)' : 'rgba(11, 38, 49, 0.92)';
      const stroke = accent || COLORS.brass;

      ctx.fillStyle = fill;
      ctx.strokeStyle = hover ? COLORS.teal : stroke;
      ctx.lineWidth = hover ? 3 : 2;
      this._roundRect(ctx, x, y, w, h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = sublabel ? 'bold 19px "Segoe UI", system-ui, sans-serif' : 'bold 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = hover ? '#ffffff' : COLORS.text;
      ctx.fillText(label, x + w * 0.5, sublabel ? y + h * 0.38 : y + h * 0.52);

      if (sublabel) {
        ctx.font = '12px Consolas, monospace';
        ctx.fillStyle = COLORS.teal;
        ctx.fillText(sublabel, x + w * 0.5, y + h * 0.7);
      }

      ctx.restore();
      this.buttons.push({ id, x, y, w, h });
    }

    _drawTitleOverlay(ctx, state) {
      this._drawBackdropScrim(ctx, 0.42);
      ctx.save();
      ctx.textAlign = 'center';

      // Title emblem
      ctx.font = 'bold 14px Consolas, monospace';
      ctx.fillStyle = COLORS.teal;
      ctx.fillText('PRESSURIZED REEF STERILIZATION UNIT  •  5 CHAMBERS', WIDTH * 0.5, 198);

      ctx.font = 'bold 76px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.text;
      ctx.shadowColor = 'rgba(77, 232, 209, 0.35)';
      ctx.shadowBlur = 24;
      ctx.fillText('CORAL AUTOCLAVE', WIDTH * 0.5, 278);
      ctx.shadowBlur = 0;

      // Brass divider rule
      const grad = ctx.createLinearGradient(WIDTH * 0.5 - 240, 0, WIDTH * 0.5 + 240, 0);
      grad.addColorStop(0, 'rgba(212, 162, 89, 0)');
      grad.addColorStop(0.5, COLORS.brassLight);
      grad.addColorStop(1, 'rgba(212, 162, 89, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(WIDTH * 0.5 - 240, 304, 480, 3);

      ctx.font = '18px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.textMuted;
      ctx.fillText(
        'Pilot the bathysphere, release steam pulses to sterilize coral nodes, and escape each airlock.',
        WIDTH * 0.5,
        344
      );
      ctx.restore();

      this._drawButton(ctx, 'start', WIDTH * 0.5 - 150, 396, 300, 62, 'START CAMPAIGN', COLORS.teal, 'ENTER CHAMBER 01');
      this._drawButton(ctx, 'levels', WIDTH * 0.5 - 150, 476, 300, 54, 'SELECT CHAMBER (1–5)', COLORS.brass);

      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '13px Consolas, monospace';
      ctx.fillStyle = COLORS.textMuted;
      ctx.fillText('WASD / ARROWS: Move   •   SPACE: Steam Pulse   •   P: Pause   •   R: Restart', WIDTH * 0.5, 578);
      ctx.fillText(`v${CA.CONFIG.VERSION}  •  1280×720 Canvas  •  ${state.levels.length} Playable Levels Ready`, WIDTH * 0.5, 606);
      ctx.restore();
    }

    _drawLevelSelectOverlay(ctx, state) {
      this._drawBackdropScrim(ctx, 0.72);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = 'bold 42px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.text;
      ctx.fillText('SELECT AUTOCLAVE CHAMBER', WIDTH * 0.5, 132);
      ctx.font = '14px Consolas, monospace';
      ctx.fillStyle = COLORS.brassLight;
      ctx.fillText('All five modular level definitions live in src/levels/level1.js – level5.js', WIDTH * 0.5, 166);
      ctx.restore();

      const cols = 3;
      const cardW = 300;
      const cardH = 136;
      const gapX = 28;
      const gapY = 26;
      const totalRowW = cols * cardW + (cols - 1) * gapX;
      const startX = (WIDTH - totalRowW) * 0.5;
      const startY = 212;

      state.levels.forEach((lvl, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const rowCount = row === 1 ? state.levels.length - cols : cols;
        const rowOffset = row === 1 ? ((cols - rowCount) * (cardW + gapX)) * 0.5 : 0;
        const x = startX + col * (cardW + gapX) + rowOffset;
        const y = startY + row * (cardH + gapY);

        const cleared = state.completedLevels.has(lvl.id);
        const unlocked = !state.unlockedLevels || state.unlockedLevels.has(lvl.id);
        this._drawButton(
          ctx,
          `level:${idx}`,
          x,
          y,
          cardW,
          cardH,
          unlocked ? `${lvl.id}. ${lvl.name.toUpperCase()}` : `🔒 ${lvl.id}. ${lvl.name.toUpperCase()}`,
          cleared ? COLORS.teal : unlocked ? COLORS.brass : '#3b4e73',
          cleared ? `${lvl.depth} • CLEARED` : unlocked ? `${lvl.depth} • READY` : 'LOCKED'
        );
      });

      this._drawButton(ctx, 'back_title', WIDTH * 0.5 - 120, 560, 240, 50, 'BACK TO TITLE', COLORS.brass);
    }

    _drawPauseOverlay(ctx) {
      this._drawBackdropScrim(ctx, 0.62);
      this._drawModalPanel(ctx, 'CHAMBER PAUSED', 'Simulation halted. Ready to resume sterilization.');
      this._drawButton(ctx, 'resume', WIDTH * 0.5 - 140, 326, 280, 54, 'RESUME [P]', COLORS.teal);
      this._drawButton(ctx, 'restart', WIDTH * 0.5 - 140, 394, 280, 50, 'RESTART LEVEL [R]', COLORS.brass);
      this._drawButton(ctx, 'levels', WIDTH * 0.5 - 140, 458, 280, 50, 'LEVEL SELECT', COLORS.brass);
    }

    _drawLevelCompleteOverlay(ctx, state) {
      this._drawBackdropScrim(ctx, 0.68);
      const hasNext = state.levelIndex < state.levels.length - 1;
      const lvl = state.level;
      const total = (state.hitCount || 0) + (state.missCount || 0);
      const acc = total > 0 ? Math.round(((state.hitCount || 0) / total) * 100) : 100;

      this._drawModalPanel(
        ctx,
        `LEVEL ${lvl.id} COMPLETE!`,
        `Score: ${state.score}  •  Accuracy: ${acc}%  •  Hull Bonus: +${state.player.hull * CA.CONFIG.SCORE.hullBonus}`
      );

      if (hasNext) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 13px Consolas, monospace';
        ctx.fillStyle = '#2ae8c8';
        ctx.fillText(`★ LEVEL ${lvl.id + 1} UNLOCKED! ★`, WIDTH * 0.5, 322);
        ctx.restore();

        this._drawButton(
          ctx,
          'next_level',
          WIDTH * 0.5 - 155,
          342,
          310,
          58,
          `CONTINUE TO LEVEL ${lvl.id + 1}`,
          COLORS.teal,
          'UNLOCK & LAUNCH CHAMBER'
        );
      }
      this._drawButton(ctx, 'restart', WIDTH * 0.5 - 155, 414, 310, 48, `REPLAY LEVEL ${lvl.id}`, COLORS.brass);
      this._drawButton(ctx, 'levels', WIDTH * 0.5 - 155, 474, 310, 46, 'LEVEL SELECT', COLORS.brass);
    }

    _drawGameOverOverlay(ctx, state) {
      this._drawBackdropScrim(ctx, 0.72);
      this._drawModalPanel(
        ctx,
        'HULL BREACHED',
        state.failReason || `Chamber ${state.level.id} containment lost.`
      );
      this._drawButton(ctx, 'restart', WIDTH * 0.5 - 145, 340, 290, 56, 'RETRY CHAMBER [R]', COLORS.coralRaw);
      this._drawButton(ctx, 'levels', WIDTH * 0.5 - 145, 412, 290, 50, 'LEVEL SELECT', COLORS.brass);
    }

    _drawVictoryOverlay(ctx, state) {
      this._drawBackdropScrim(ctx, 0.74);
      this._drawModalPanel(
        ctx,
        'ALL 5 CHAMBERS STERILIZED',
        `Coral Autoclave Complete! Final Score: ${state.score}`
      );
      this._drawButton(ctx, 'start', WIDTH * 0.5 - 150, 340, 300, 56, 'PLAY AGAIN', COLORS.teal);
      this._drawButton(ctx, 'levels', WIDTH * 0.5 - 150, 412, 300, 50, 'CHAMBER SELECT', COLORS.brass);
    }

    _drawModalPanel(ctx, title, subtitle) {
      ctx.save();
      const pw = 560;
      const ph = 340;
      const px = (WIDTH - pw) * 0.5;
      const py = 200;

      ctx.fillStyle = 'rgba(7, 29, 38, 0.94)';
      ctx.strokeStyle = COLORS.brass;
      ctx.lineWidth = 3;
      this._roundRect(ctx, px, py, pw, ph, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.text;
      ctx.fillText(title, WIDTH * 0.5, py + 58);

      ctx.font = '16px Consolas, monospace';
      ctx.fillStyle = COLORS.teal;
      ctx.fillText(subtitle, WIDTH * 0.5, py + 96);
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  }

  CA.Renderer = Renderer;
})(window);
