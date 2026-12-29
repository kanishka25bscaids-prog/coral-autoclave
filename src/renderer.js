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
    }

    getButtons() {
      return this.buttons;
    }

    render(state) {
      const ctx = this.ctx;
      this.buttons = [];

      ctx.save();
      this._drawBackground(ctx, state.time);
      this._drawCaustics(ctx, state.time);
      this._drawReefSilhouettes(ctx, state.time);
      this._drawAmbientBubbles(ctx, state.bubbles, state.time);

      // Draw active chamber scene behind title/pause/result overlays
      if (state.level) {
        this._drawConduitLinks(ctx, state);
        this._drawAirlock(ctx, state.exit, state.airlockOpen, state.time);
        this._drawWalls(ctx, state.walls, state.time);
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

    _drawBackground(ctx, time) {
      const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      grad.addColorStop(0, COLORS.bgTop);
      grad.addColorStop(0.52, COLORS.bgMid);
      grad.addColorStop(1, COLORS.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle autoclave blueprint grid inside the chamber
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 232, 209, 0.045)';
      ctx.lineWidth = 1;
      const step = 48;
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

      // Central chamber glass vignette glow
      const pulse = 0.06 + Math.sin(time * 0.9) * 0.015;
      const radial = ctx.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.45, 80, WIDTH * 0.5, HEIGHT * 0.5, 620);
      radial.addColorStop(0, `rgba(77, 232, 209, ${pulse})`);
      radial.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
      ctx.fillStyle = radial;
      ctx.fillRect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.restore();
    }

    _drawCaustics(ctx, time) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      for (let i = 0; i < 6; i++) {
        const sway = Math.sin(time * 0.35 + i * 1.3) * 45;
        const xBase = 160 + i * 195 + sway;
        const rayWidth = 65 + (i % 3) * 26;
        const grad = ctx.createLinearGradient(xBase, BOUNDS.top, xBase + 120, BOUNDS.bottom);
        grad.addColorStop(0, 'rgba(130, 245, 235, 0.085)');
        grad.addColorStop(0.55, 'rgba(77, 232, 209, 0.032)');
        grad.addColorStop(1, 'rgba(77, 232, 209, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(xBase - rayWidth * 0.5, BOUNDS.top);
        ctx.lineTo(xBase + rayWidth * 0.5, BOUNDS.top);
        ctx.lineTo(xBase + rayWidth * 1.3 + 90, BOUNDS.bottom);
        ctx.lineTo(xBase - rayWidth * 0.4 + 90, BOUNDS.bottom);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawReefSilhouettes(ctx, time) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
      ctx.clip();

      ctx.fillStyle = 'rgba(4, 24, 32, 0.52)';
      const stalks = [
        { x: 110, h: 120, w: 34 },
        { x: 215, h: 86, w: 28 },
        { x: 380, h: 72, w: 42 },
        { x: 590, h: 98, w: 32 },
        { x: 840, h: 80, w: 40 },
        { x: 1020, h: 118, w: 36 },
        { x: 1150, h: 92, w: 30 },
      ];
      stalks.forEach((s, idx) => {
        const lean = Math.sin(time * 0.8 + idx) * 6;
        ctx.beginPath();
        ctx.moveTo(s.x - s.w, BOUNDS.bottom);
        ctx.quadraticCurveTo(s.x - s.w * 0.4 + lean, BOUNDS.bottom - s.h * 0.6, s.x + lean, BOUNDS.bottom - s.h);
        ctx.quadraticCurveTo(s.x + s.w * 0.5 + lean, BOUNDS.bottom - s.h * 0.55, s.x + s.w, BOUNDS.bottom);
        ctx.closePath();
        ctx.fill();
      });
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
      for (const v of valves) {
        ctx.save();
        ctx.translate(v.x, v.y);

        const glow = v.activated ? 'rgba(77, 232, 209, 0.32)' : 'rgba(255, 184, 92, 0.25)';
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, v.radius + 10 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(v.spin);
        ctx.strokeStyle = v.activated ? COLORS.teal : COLORS.brassLight;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, v.radius - 2, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(v.radius - 2, 0);
          ctx.stroke();
        }

        ctx.fillStyle = v.activated ? COLORS.teal : COLORS.amber;
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        ctx.save();
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = v.activated ? COLORS.teal : COLORS.amber;
        ctx.fillText(v.activated ? 'OPEN' : 'VALVE', v.x, v.y + v.radius + 16);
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

      // Bottom chamber status rail
      ctx.font = '12px Consolas, monospace';
      ctx.fillStyle = COLORS.textMuted;
      ctx.textAlign = 'left';
      const briefing = state.level ? state.level.briefing : 'Pressurized Reef Sterilization Chamber';
      ctx.fillText(`CHAMBER LOG // ${briefing}`, BOUNDS.left, HEIGHT - 20);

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
        this._drawButton(
          ctx,
          `level:${idx}`,
          x,
          y,
          cardW,
          cardH,
          `${lvl.id}. ${lvl.name.toUpperCase()}`,
          cleared ? COLORS.teal : COLORS.brass,
          `${lvl.depth} • ${lvl.corals.length} CORALS${cleared ? ' • CLEARED' : ''}`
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
      this._drawBackdropScrim(ctx, 0.66);
      const hasNext = state.levelIndex < state.levels.length - 1;
      const lvl = state.level;
      this._drawModalPanel(
        ctx,
        `CHAMBER ${lvl.id} STERILIZED`,
        `Score: ${state.score}  •  Hull Bonus: +${state.player.hull * CA.CONFIG.SCORE.hullBonus}`
      );
      if (hasNext) {
        this._drawButton(ctx, 'next_level', WIDTH * 0.5 - 150, 336, 300, 58, 'NEXT CHAMBER', COLORS.teal, `ENTER LEVEL ${lvl.id + 1}`);
      }
      this._drawButton(ctx, 'restart', WIDTH * 0.5 - 150, 410, 300, 48, 'REPLAY CHAMBER', COLORS.brass);
      this._drawButton(ctx, 'levels', WIDTH * 0.5 - 150, 472, 300, 48, 'LEVEL SELECT', COLORS.brass);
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
