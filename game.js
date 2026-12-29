/* Coral Autoclave - Main game engine and 1280x720 fixed-timestep loop */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});
  const { WIDTH, HEIGHT, BOUNDS, FIXED_DT, MAX_FRAME_DT, PLAYER, SCORE, COLORS, STATES } = CA.CONFIG;

  class CoralAutoclaveGame {
    constructor(canvas, statusEl) {
      this.canvas = canvas;
      this.statusEl = statusEl;
      this.renderer = new CA.Renderer(canvas);
      this.sound = new CA.SoundEngine();
      this.levels = CA.Levels.all();

      // Enforce exact internal logical game resolution
      this.canvas.width = WIDTH;
      this.canvas.height = HEIGHT;

      this.keys = new Set();
      this.lastTimestamp = 0;
      this.accumulator = 0;
      this.rafId = null;

      this.state = {
        mode: STATES.TITLE,
        time: 0,
        levelIndex: 0,
        level: this.levels[0] || null,
        levels: this.levels,
        completedLevels: new Set(),
        unlockedLevels: new Set([1]),
        score: 0,
        timeRemaining: 90,
        airlockOpen: false,
        failReason: '',
        player: null,
        corals: [],
        valves: [],
        walls: [],
        vents: [],
        spores: [],
        pulses: [],
        particles: [],
        toasts: [],
        bubbles: [],
        flashAlpha: 0,
        flashColor: 'rgba(255, 79, 94, ALPHA)',
        screenShake: 0,
        soundMuted: false,

        // Rhythm-based autoclave state
        bpm: CA.CONFIG.RHYTHM.baseBpm,
        beatPhase: 0,        // 0..1 continuous cycle
        beatIndex: 0,
        lastJudge: '',
        judgeTimer: 0,
        judgeColor: '#3df5ff',
        combo: 0,
        chamberPressure: 48, // Starts safely inside [30, 80]
        trayProgress: 0,     // 0..100% sealed tray sterilization
        dangerTimer: 0,
        measureBeat: 0,      // 0..4 position in the current rhythm bar
        patternIndex: 0,
        patternName: 'STEADY PULSE',
        patternBeats: [0, 1, 2, 3],
        hitNotes: new Set(),
        missedNotes: new Set(),
        hitCount: 0,
        missCount: 0,
        targetFlash: 0,

        // Interactive charged nodes on the connecting rails
        chargeNodes: [],

        // Individual sealed trays with their own safe pressure bands
        sealedTrays: [],

        // Dynamic ocean current state (Level 2+)
        oceanCurrent: { active: false, direction: 1, strength: 0, timer: 0 },

        // Animated calcifying tide barriers (Level 2+)
        tideBarriers: [],
      };

      this._seedBubbles();
      this._loadLevel(0, false);
      this._bindEvents();
      this._updateStatusBar();
    }

    start() {
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        const rawDt = (now - this.lastTimestamp) / 1000;
        this.lastTimestamp = now;
        const dt = Math.min(MAX_FRAME_DT, Math.max(0, rawDt));

        this.accumulator += dt;
        while (this.accumulator >= FIXED_DT) {
          this.update(FIXED_DT);
          this.accumulator -= FIXED_DT;
        }

        this.renderer.render(this.state);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    _seedBubbles() {
      this.state.bubbles = [];
      for (let i = 0; i < 36; i++) {
        this.state.bubbles.push(CA.Entities.createBubble(BOUNDS, true));
      }
    }

    _loadLevel(index, resetScore) {
      const safeIndex = Math.max(0, Math.min(this.levels.length - 1, index));
      const def = this.levels[safeIndex];
      if (!def) return;

      this.state.levelIndex = safeIndex;
      this.state.level = def;
      this.state.timeRemaining = def.timeLimit || 90;
      this.state.airlockOpen = false;
      this.state.failReason = '';
      if (resetScore) {
        this.state.score = 0;
      }

      this.state.player = CA.Entities.createPlayer(def.spawn);
      this.state.exit = { ...def.exit };
      this.state.walls = (def.walls || []).map((w, i) => CA.Entities.createWall(w, i));
      this.state.valves = (def.valves || []).map((v, i) => CA.Entities.createValve(v, i));
      this.state.corals = (def.corals || []).map((c, i) => CA.Entities.createCoral(c, i));
      this.state.vents = (def.vents || []).map((v, i) => CA.Entities.createVent(v, i));
      this.state.spores = (def.spores || []).map((s, i) => CA.Entities.createSpore(s, i));
      this.state.pulses = [];
      this.state.particles = [];
      this.state.toasts = [];
      this.state.flashAlpha = 0;

      // Reset rhythm & sterilization telemetry for this chamber
      this.state.bpm = CA.CONFIG.RHYTHM.baseBpm + safeIndex * CA.CONFIG.RHYTHM.bpmStepPerLevel;
      this.state.beatPhase = 0;
      this.state.beatIndex = 0;
      this.state.lastJudge = '';
      this.state.judgeTimer = 0;
      this.state.combo = 0;
      this.state.chamberPressure = 48;
      this.state.trayProgress = 0;
      this.state.dangerTimer = 0;
      const patterns = CA.CONFIG.RHYTHM.patterns;
      const pat = patterns[safeIndex % patterns.length];
      this.state.measureBeat = 0;
      this.state.patternIndex = safeIndex % patterns.length;
      this.state.patternName = pat.name;
      this.state.patternBeats = pat.beats.slice();
      this.state.hitNotes = new Set();
      this.state.missedNotes = new Set();
      this.state.hitCount = 0;
      this.state.missCount = 0;
      this.state.targetFlash = 0;
      this.state.phaseTimer = 0;
      this.state.phaseIndex = 0;
      this.state.activePhase = CA.CONFIG.RHYTHM.pressureSequences[0];
      this.state.oceanCurrent = { active: false, direction: 1, strength: 0, timer: 0 };

      // Initialize moving calcifying tide barriers on Level 2+
      if (def.id >= 2) {
        this.state.tideBarriers = [
          {
            id: 'tb-1',
            pattern: 'sweep_lr',
            period: 12,
            phase: 0,
            warnLead: 2.2,
            y: 265,
            h: 40,
            w: 185,
            x: -200,
            state: 'idle',
          },
          {
            id: 'tb-2',
            pattern: 'sweep_lr',
            period: 15,
            phase: 6.5,
            warnLead: 2.2,
            y: 445,
            h: 40,
            w: 175,
            x: -200,
            state: 'idle',
          },
          {
            id: 'tb-3',
            pattern: 'sweep_ud',
            period: 14,
            phase: 4,
            warnLead: 2.2,
            x: 780,
            w: 38,
            h: 170,
            y: -200,
            state: 'idle',
          },
        ];
      } else {
        this.state.tideBarriers = [];
      }

      // Initialize the two interactive charged nodes on left & right rails
      this.state.chargeNodes = [
        {
          id: 'node-a',
          label: 'NODE A',
          rail: 'left',
          slotOffset: -24,
          x: 250,
          targetX: 250,
          y: 382,
          radius: 44,
          charge: 'positive', // 'positive' (+) | 'negative' (-)
          hover: false,
          flashTimer: 0,
          repelTimer: 0,
          hint: '[1] Charge • [Q] Rail',
        },
        {
          id: 'node-b',
          label: 'NODE B',
          rail: 'right',
          slotOffset: 24,
          x: 1030,
          targetX: 1030,
          y: 382,
          radius: 44,
          charge: 'negative',
          hover: false,
          flashTimer: 0,
          repelTimer: 0,
          hint: '[2] Charge • [C] Rail',
        },
      ];

      // On Level 2+, add a 3rd charged node on the center rail for complex 3-rail juggling
      if (def.id >= 2) {
        this.state.chargeNodes.push({
          id: 'node-c',
          label: 'NODE C',
          rail: 'center',
          slotOffset: 0,
          x: 640,
          targetX: 640,
          y: 295,
          radius: 34,
          charge: 'positive',
          hover: false,
          flashTimer: 0,
          repelTimer: 0,
          hint: '[3] Charge • [V] Rail',
        });
      }

      // Initialize individual sealed trays with distinct safe pressure bands & requirements
      if (def.id >= 2) {
        this.state.sealedTrays = [
          { id: 'tray-a', label: 'BIO-A', minP: 30, maxP: 50, rateMul: 1.05, progress: 0, status: 'waiting', flashTimer: 0, failTimer: 0 },
          { id: 'tray-b', label: 'BIO-B', minP: 42, maxP: 62, rateMul: 0.95, progress: 0, status: 'waiting', flashTimer: 0, failTimer: 0 },
          { id: 'tray-c', label: 'BIO-C', minP: 52, maxP: 72, rateMul: 0.90, progress: 0, status: 'waiting', flashTimer: 0, failTimer: 0 },
          { id: 'tray-d', label: 'CORE-D', minP: 60, maxP: 80, rateMul: 0.80, progress: 0, status: 'waiting', flashTimer: 0, failTimer: 0 },
        ];
      } else {
        this.state.sealedTrays = [
          { id: 'tray-a', label: 'TRAY A', minP: 30, maxP: 55, rateMul: 1.15, progress: 0, status: 'waiting', flashTimer: 0, failTimer: 0 },
          { id: 'tray-b', label: 'TRAY B', minP: 45, maxP: 70, rateMul: 1.05, progress: 0, status: 'waiting', flashTimer: 0, failTimer: 0 },
          { id: 'tray-c', label: 'TRAY C', minP: 55, maxP: 80, rateMul: 0.95, progress: 0, status: 'waiting', flashTimer: 0, failTimer: 0 },
        ];
      }

      if (typeof def.onStart === 'function') {
        def.onStart(this.state);
      }

      this._updateStatusBar();
    }

    _startLevel(index, resetScore) {
      this.sound.unlock();
      this._loadLevel(index, resetScore);
      this.state.mode = STATES.PLAYING;
      this.canvas.focus();
      this._spawnToast(WIDTH * 0.5, 145, `CHAMBER ${this.state.level.id}: ${this.state.level.name.toUpperCase()}`, COLORS.brassLight, 2.0);
      this._updateStatusBar();
    }

    _triggerPulse() {
      const player = this.state.player;
      if (!player || player.pulseCooldown > 0) return;

      player.pulseCooldown = PLAYER.pulseCooldown;
      this.state.pulses.push({
        x: player.x,
        y: player.y,
        radius: player.radius,
        maxRadius: PLAYER.pulseMaxRadius,
        age: 0,
        maxAge: PLAYER.pulseDuration,
        hitIds: new Set(),
      });

      this.sound.playPulse();
      this._spawnBurst(player.x, player.y, 14, COLORS.teal, 140);
      this._flash('rgba(240, 202, 130, ALPHA)', 0.08);
    }

    _spawnBurst(x, y, count, color, speed) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.35 + Math.random() * 0.75) * speed;
        this.state.particles.push(
          CA.Entities.createParticle(
            x,
            y,
            Math.cos(a) * s,
            Math.sin(a) * s,
            2 + Math.random() * 3.8,
            0.35 + Math.random() * 0.4,
            color
          )
        );
      }
    }

    _spawnToast(x, y, text, color, life) {
      this.state.toasts.push({ x, y, text, color: color || COLORS.teal, life: life || 1.2 });
    }

    _flash(rgbaTemplate, alpha) {
      this.state.flashColor = rgbaTemplate;
      this.state.flashAlpha = Math.max(this.state.flashAlpha, alpha);
    }

    _damagePlayer(reason) {
      const player = this.state.player;
      if (!player || player.invulnTimer > 0) return;

      player.hull -= 1;
      player.invulnTimer = PLAYER.invulnDuration;
      this.state.screenShake = 0.24;
      this.sound.playHit();
      this._spawnBurst(player.x, player.y, 20, COLORS.danger, 190);
      this._flash('rgba(255, 79, 94, ALPHA)', 0.28);
      this._spawnToast(player.x, player.y - 28, 'HULL HIT!', COLORS.danger, 1.0);

      if (player.hull <= 0) {
        this.state.failReason = reason || 'Containment hull integrity depleted.';
        this.state.mode = STATES.GAME_OVER;
        this._updateStatusBar();
      }
    }

    update(dt) {
      this.state.time += dt;
      this.state.flashAlpha = Math.max(0, this.state.flashAlpha - dt * 0.9);
      this.state.screenShake = Math.max(0, this.state.screenShake - dt);

      // Ambient bubbles always drift smoothly across every screen
      for (let i = 0; i < this.state.bubbles.length; i++) {
        const b = this.state.bubbles[i];
        b.y -= b.speed * dt;
        if (b.y < BOUNDS.top - 10) {
          this.state.bubbles[i] = CA.Entities.createBubble(BOUNDS, false);
        }
      }

      // Fade floating toasts
      for (let i = this.state.toasts.length - 1; i >= 0; i--) {
        const t = this.state.toasts[i];
        t.y -= 28 * dt;
        t.life -= dt;
        if (t.life <= 0) {
          this.state.toasts.splice(i, 1);
        }
      }

      // Update live coral/vent animation even on title screen
      if (this.state.mode !== STATES.PLAYING) {
        this._updateVents(dt, false);
        this._updateSpores(dt, false);
        this._updateParticles(dt);
        return;
      }

      // Active gameplay timer
      this.state.timeRemaining -= dt;
      if (this.state.timeRemaining <= 0) {
        this.state.timeRemaining = 0;
        this.state.failReason = 'Chamber sterilization pressure timer expired.';
        this.state.mode = STATES.GAME_OVER;
        this._updateStatusBar();
        return;
      }

      this._updatePlayer(dt);
      this._updateWalls(dt);
      this._updateValves(dt);
      this._updateChargeNodes(dt);
      this._updateOceanCurrent(dt);
      this._updateTideBarriers(dt);
      this._updateRhythmAndTray(dt);
      this._updateCorals(dt);
      this._updatePulses(dt);
      this._updateVents(dt, true);
      this._updateSpores(dt, true);
      this._updateParticles(dt);
      this._checkAirlock();

      if (typeof this.state.level.onUpdate === 'function') {
        this.state.level.onUpdate(this.state, dt);
      }
    }

    _updatePlayer(dt) {
      const p = this.state.player;
      p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      p.pulseCooldown = Math.max(0, p.pulseCooldown - dt);

      let ix = 0;
      let iy = 0;
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) ix -= 1;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) ix += 1;
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) iy -= 1;
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) iy += 1;

      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
        p.vx += ix * PLAYER.accel * dt;
        p.vy += iy * PLAYER.accel * dt;
        p.thrusting = true;

        const targetAngle = Math.atan2(iy, ix);
        let diff = targetAngle - p.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.angle += diff * Math.min(1, dt * 12);
      } else {
        p.thrusting = false;
      }

      // Apply underwater drag & speed cap
      const dragFactor = Math.exp(-PLAYER.drag * dt);
      p.vx *= dragFactor;
      p.vy *= dragFactor;

      const speed = Math.hypot(p.vx, p.vy);
      if (speed > PLAYER.maxSpeed) {
        p.vx = (p.vx / speed) * PLAYER.maxSpeed;
        p.vy = (p.vy / speed) * PLAYER.maxSpeed;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Clamp to chamber bounds
      if (p.x - p.radius < BOUNDS.left) {
        p.x = BOUNDS.left + p.radius;
        p.vx = Math.max(0, p.vx);
      }
      if (p.x + p.radius > BOUNDS.right) {
        p.x = BOUNDS.right - p.radius;
        p.vx = Math.min(0, p.vx);
      }
      if (p.y - p.radius < BOUNDS.top) {
        p.y = BOUNDS.top + p.radius;
        p.vy = Math.max(0, p.vy);
      }
      if (p.y + p.radius > BOUNDS.bottom) {
        p.y = BOUNDS.bottom - p.radius;
        p.vy = Math.min(0, p.vy);
      }

      // Resolve collisions with solid bulkheads and closed gates
      for (const wall of this.state.walls) {
        if (wall.kind === 'gate' && wall.open) continue;
        CA.Entities.resolveCircleRect(p, wall);
      }
    }

    _updateWalls(dt) {
      for (const wall of this.state.walls) {
        if (wall.kind !== 'gate') continue;
        const target = wall.open ? 1 : 0;
        wall.openAmount += (target - wall.openAmount) * Math.min(1, dt * 6);
      }
    }

    _updateValves(dt) {
      for (const v of this.state.valves) {
        // Smooth hover scale & flash ring decay
        const targetHover = v.hover ? 1 : 0;
        v.hoverAmount += (targetHover - v.hoverAmount) * Math.min(1, dt * 12);
        v.flashTimer = Math.max(0, v.flashTimer - dt);

        // Smooth pressure interpolation
        const prevPressure = v.pressure;
        v.pressure += (v.targetPressure - v.pressure) * Math.min(1, dt * 8);

        // Spin valve wheel proportionally to pressure change + gentle ambient drift when open
        const deltaSpin = (v.pressure - prevPressure) * Math.PI * 3.5;
        v.spinVel += deltaSpin * 6 - v.spinVel * Math.min(1, dt * 6);
        v.spin += deltaSpin + v.spinVel * dt + (v.activated ? dt * (0.4 + v.pressure * 1.6) : 0);
      }
    }

    _getValveAt(pt) {
      return this.state.valves.find(
        (v) => Math.hypot(pt.x - v.x, pt.y - v.y) <= v.radius + 16
      ) || null;
    }

    _getSelectedValve() {
      const valves = this.state.valves;
      if (!valves || valves.length === 0) return null;
      return valves.find((v) => v.selected) || valves[0];
    }

    _selectValve(target) {
      for (const v of this.state.valves) {
        v.selected = v === target;
      }
    }

    _cycleValveSelection() {
      const valves = this.state.valves;
      if (!valves || valves.length === 0) return;
      const curIdx = valves.findIndex((v) => v.selected);
      const nextIdx = (curIdx + 1) % valves.length;
      this._selectValve(valves[nextIdx]);
      const v = valves[nextIdx];
      v.flashTimer = 0.25;
      this.sound.playClick();
      this._spawnToast(v.x, v.y - 30, `SELECTED VALVE ${nextIdx + 1}`, '#9be2ff', 0.85);
    }

    _applyValveTarget(v, isOpen) {
      const targetWall = this.state.walls.find((w) => w.id === v.targetId);
      if (targetWall) {
        targetWall.open = isOpen;
      }
      const targetVent = this.state.vents.find((vt) => vt.id === v.targetId);
      if (targetVent) {
        targetVent.disabled = isOpen;
        if (isOpen) targetVent.state = 'idle';
      }
    }

    _updateChargeNodes(dt) {
      const nodes = this.state.chargeNodes || [];
      const railX = { left: 250, center: 640, right: 1030 };
      for (const n of nodes) {
        n.flashTimer = Math.max(0, n.flashTimer - dt);
        n.repelTimer = Math.max(0, n.repelTimer - dt);

        // Compute target X from assigned rail ('left' | 'center' | 'right')
        const sameRail = nodes.filter((o) => o.rail === n.rail);
        const idx = sameRail.indexOf(n);
        const spread = sameRail.length > 1 ? (idx - (sameRail.length - 1) * 0.5) * 66 : 0;
        n.targetX = (railX[n.rail] || 640) + spread;

        // Smooth rail movement interpolation
        n.x += (n.targetX - n.x) * Math.min(1, dt * 8.5);
      }
    }

    _getNextRail(node) {
      const order = this.state.chargeNodes.length >= 3 ? ['left', 'center', 'right'] : ['left', 'right'];
      return order[(order.indexOf(node.rail) + 1) % order.length];
    }

    _isMoveValid(node, targetRail) {
      return !this.state.chargeNodes.some(
        (o) => o.id !== node.id && o.rail === targetRail && o.charge === node.charge
      );
    }

    _getChargeNodeAt(pt) {
      return (this.state.chargeNodes || []).find(
        (n) => Math.hypot(pt.x - n.x, pt.y - n.y) <= n.radius + 10
      ) || null;
    }

    _toggleNodeCharge(node) {
      if (!node) return;
      const nextCharge = node.charge === 'positive' ? 'negative' : 'positive';
      const blocked = this.state.chargeNodes.some(
        (o) => o.id !== node.id && o.rail === node.rail && o.charge === nextCharge
      );
      if (blocked) {
        node.repelTimer = 0.45;
        this.sound.playHit();
        this._spawnBurst(node.x, node.y, 12, '#ff5286', 140);
        this._spawnToast(node.x, node.y - 54, 'SAME CHARGE BLOCKED!', '#ff5286', 1.1);
        return;
      }
      node.charge = nextCharge;
      node.flashTimer = 0.4;
      this.sound.playPulse();
      this._spawnBurst(node.x, node.y, 16, nextCharge === 'positive' ? '#b06cff' : '#3df5ff', 160);
      this._evaluateRhythmHit(node.x, node.y);
      this._spawnToast(
        node.x,
        node.y - 34,
        `${node.label}: ${nextCharge === 'positive' ? 'POSITIVE (+)' : 'NEGATIVE (−)'}`,
        nextCharge === 'positive' ? '#b06cff' : '#3df5ff',
        1.0
      );
    }

    _moveNodeRail(node) {
      if (!node) return;
      const targetRail = this._getNextRail(node);

      // Collision / repulsion rule: cannot move onto a rail holding an identically charged node
      if (!this._isMoveValid(node, targetRail)) {
        node.repelTimer = 0.45;
        this.sound.playHit();
        this._spawnBurst(node.x, node.y, 14, '#ff5286', 150);
        this._spawnToast(node.x, node.y - 54, `BLOCKED: ${targetRail.toUpperCase()} HAS SAME CHARGE`, '#ff5286', 1.15);
        return;
      }

      node.rail = targetRail;
      node.flashTimer = 0.4;
      this.sound.playValve();
      this._spawnBurst(node.x, node.y, 16, '#2ae8c8', 155);
      this._evaluateRhythmHit(node.x, node.y);
      this._spawnToast(node.x, node.y - 34, `${node.label} → ${targetRail.toUpperCase()} RAIL`, '#2ae8c8', 1.0);
    }

    _updateOceanCurrent(dt) {
      const c = this.state.oceanCurrent;
      if (!this.state.level || this.state.level.id < 2) {
        c.active = false;
        c.strength = 0;
        return;
      }

      c.timer += dt;
      // 14-second cycle: 8s calm, 6s active current switching direction each time
      const cycle = c.timer % 14;
      const wasActive = c.active;
      c.active = cycle >= 8;
      if (c.active && !wasActive) {
        c.direction = Math.floor(c.timer / 14) % 2 === 0 ? 1 : -1;
        this._spawnToast(
          WIDTH * 0.5,
          172,
          c.direction > 0 ? 'OCEAN CURRENT → EAST' : '← OCEAN CURRENT WEST',
          '#3df5ff',
          1.4
        );
      }

      const targetStrength = c.active ? 115 + (this.state.level.id - 2) * 20 : 0;
      c.strength += (targetStrength - c.strength) * Math.min(1, dt * 3.5);

      if (c.strength > 5) {
        const push = c.direction * c.strength * dt;
        // Gently push player bathysphere
        if (this.state.player) {
          this.state.player.vx += push * 1.45;
        }
        // Gently drift bubbles
        for (const b of this.state.bubbles) {
          b.x += push * 0.55;
          if (b.x > BOUNDS.right) b.x = BOUNDS.left;
          if (b.x < BOUNDS.left) b.x = BOUNDS.right;
        }
        // Subtle drift on floating particles
        for (const pt of this.state.particles) {
          pt.x += push * 0.7;
        }
      }
    }

    _updateTideBarriers(dt) {
      const p = this.state.player;
      for (const b of this.state.tideBarriers || []) {
        const t = (this.state.time + b.phase) % b.period;
        const activeDur = 4.6;
        if (t < activeDur) {
          b.state = 'active';
          const prog = t / activeDur;
          if (b.pattern === 'sweep_lr') {
            b.x = BOUNDS.left - b.w + prog * (BOUNDS.right - BOUNDS.left + b.w * 2);
          } else {
            b.y = BOUNDS.top - b.h + prog * (BOUNDS.bottom - BOUNDS.top + b.h * 2);
          }

          // Accurate circle-vs-rect collision detection & smooth pushback resolution
          if (p && CA.Entities.resolveCircleRect(p, b)) {
            const cx = b.x + b.w * 0.5;
            const cy = b.y + b.h * 0.5;
            const nx = p.x - cx;
            const ny = p.y - cy;
            const len = Math.hypot(nx, ny) || 1;
            p.vx += (nx / len) * 240;
            p.vy += (ny / len) * 240;
            this._damagePlayer('Struck by a calcifying tide barrier!');
            this.state.chamberPressure = Math.min(100, this.state.chamberPressure + 6);
            this._spawnBurst(p.x, p.y, 16, '#ff6ec7', 180);
            this._flash('rgba(255, 82, 134, ALPHA)', 0.22);
          }
        } else if (t > b.period - b.warnLead) {
          b.state = 'warn';
        } else {
          b.state = 'idle';
        }
      }
    }

    _updateRhythmAndTray(dt) {
      const R = CA.CONFIG.RHYTHM;
      const beatsPerSec = this.state.bpm / 60;
      const prevPhase = this.state.beatPhase;
      this.state.beatPhase = (prevPhase + dt * beatsPerSec) % 1;
      if (this.state.beatPhase < prevPhase) {
        this.state.beatIndex += 1;
        this.sound.playBeatTick(this.state.beatIndex % 4 === 0);
      }

      // Advance 4-beat pattern measure & reset per-bar note tracking
      const prevMeasure = this.state.measureBeat;
      this.state.measureBeat = (prevMeasure + dt * beatsPerSec) % R.measureBeats;
      if (this.state.measureBeat < prevMeasure) {
        this.state.hitNotes.clear();
        this.state.missedNotes.clear();
      }

      // Detect missed rhythm notes that passed the target window
      for (let i = 0; i < this.state.patternBeats.length; i++) {
        if (this.state.hitNotes.has(i) || this.state.missedNotes.has(i)) continue;
        const b = this.state.patternBeats[i];
        const age = this.state.measureBeat - b;
        if (age > R.goodWindow && age < R.goodWindow + 0.35) {
          this.state.missedNotes.add(i);
          this.state.missCount += 1;
          this.state.combo = 0;
          this.state.lastJudge = 'MISSED';
          this.state.judgeColor = '#ff5286';
          this.state.judgeTimer = 0.65;
          this.state.targetFlash = 0.25;
        }
      }

      if (this.state.judgeTimer > 0) {
        this.state.judgeTimer = Math.max(0, this.state.judgeTimer - dt);
      }
      if (this.state.targetFlash > 0) {
        this.state.targetFlash = Math.max(0, this.state.targetFlash - dt);
      }

      // Cycle changing pressure sequences every 12 seconds on Level 2+
      const seq = R.pressureSequences;
      if (this.state.level && this.state.level.id >= 2 && seq && seq.length > 0) {
        this.state.phaseTimer += dt;
        if (this.state.phaseTimer >= 12) {
          this.state.phaseTimer = 0;
          this.state.phaseIndex = (this.state.phaseIndex + 1) % seq.length;
          this.state.activePhase = seq[this.state.phaseIndex];
          this._spawnToast(WIDTH * 0.5, 198, `PRESSURE PHASE: ${this.state.activePhase.name}`, this.state.activePhase.color, 1.8);
        }
      }

      // Natural chamber pressure decay + sequence drift + individual valve role contributions
      const seqDrift = this.state.activePhase ? this.state.activePhase.drift : 0;
      let netRate = -R.naturalBleedRate + seqDrift;
      let trayBoost = 0;
      for (const v of this.state.valves) {
        if (v.pressure <= 0.02) continue;
        if (v.role === 'intake') {
          netRate += v.pressure * 9.5;
        } else if (v.role === 'relief') {
          netRate -= v.pressure * 8.5;
        } else if (v.role === 'stabilizer') {
          // Gently pulls pressure toward 55% center of the safe zone
          const diff = 55 - this.state.chamberPressure;
          netRate += Math.max(-5, Math.min(5, diff * 0.22)) * v.pressure;
          trayBoost += v.pressure * 2.8;
        }
      }
      this.state.chamberPressure = Math.max(0, Math.min(100, this.state.chamberPressure + netRate * dt));

      const p = this.state.chamberPressure;
      const inSafeZone = p >= R.minSafePressure && p <= R.maxSafePressure;

      if (inSafeZone) {
        this.state.dangerTimer = Math.max(0, this.state.dangerTimer - dt * 1.5);
      } else {
        this.state.dangerTimer += dt;
        if (p >= R.criticalPressure) {
          this.state.sealedTrays.forEach((t) => {
            if (t.status !== 'complete') {
              t.status = 'failed';
              t.failTimer = 1.0;
            }
          });
          this.state.failReason = 'CRITICAL OVERPRESSURE! Sealed trays ruptured.';
          this.state.mode = STATES.GAME_OVER;
          this.sound.playHit();
          this._updateStatusBar();
          return;
        }
        if (this.state.dangerTimer >= 2.2) {
          this.state.dangerTimer = 0;
          this._damagePlayer(
            p < R.minSafePressure
              ? 'Pressure dropped below minimum control limit.'
              : 'Pressure exceeded maximum safe limit.'
          );
        }
      }

      // Update each individual sealed tray strictly within its own safe pressure band
      const totalHits = this.state.hitCount + this.state.missCount;
      const accuracyFactor = totalHits > 0 ? 0.65 + (this.state.hitCount / totalHits) * 0.75 : 1.0;
      const comboBonus = 1 + Math.min(0.6, this.state.combo * 0.08);
      let completedCount = 0;
      let progressSum = 0;

      for (const tray of this.state.sealedTrays) {
        tray.flashTimer = Math.max(0, tray.flashTimer - dt);
        tray.failTimer = Math.max(0, tray.failTimer - dt);

        if (tray.status === 'complete') {
          completedCount += 1;
          progressSum += 100;
          continue;
        }

        const inTrayBand = p >= tray.minP && p <= tray.maxP;
        if (inTrayBand) {
          tray.status = 'sterilizing';
          const rate = (R.trayRateInZone * (tray.rateMul || 1.0) + trayBoost) * comboBonus * accuracyFactor;
          tray.progress = Math.min(100, tray.progress + rate * dt);
          if (tray.progress >= 100) {
            tray.status = 'complete';
            tray.flashTimer = 0.75;
            this.state.score += 250;
            this.sound.playCoralPurified();
            this._spawnToast(WIDTH * 0.5, 495, `${tray.label} STERILIZED! +250`, '#2ae8c8', 1.5);
            completedCount += 1;
          }
        } else {
          tray.status = p > R.maxSafePressure || p < R.minSafePressure ? 'warning' : 'waiting';
          if (tray.status === 'warning') {
            tray.failTimer = 0.15;
          }
        }
        progressSum += tray.progress;
      }

      this.state.trayProgress =
        this.state.sealedTrays.length > 0 ? progressSum / this.state.sealedTrays.length : 0;

      // Win condition: All sealed trays reach 100% within their safe pressure bands
      if (this.state.sealedTrays.length > 0 && completedCount === this.state.sealedTrays.length) {
        this.state.completedLevels.add(this.state.level.id);
        const nextId = this.state.level.id + 1;
        if (nextId <= this.levels.length) {
          this.state.unlockedLevels.add(nextId);
        }
        this.state.score += SCORE.levelClearBonus + this.state.player.hull * SCORE.hullBonus;
        this.sound.playLevelComplete();
        this._spawnBurst(WIDTH * 0.5, 382, 36, COLORS.teal, 230);
        this.state.mode =
          this.state.levelIndex >= this.levels.length - 1 ? STATES.VICTORY : STATES.LEVEL_COMPLETE;
        this._updateStatusBar();
      }
    }

    _evaluateRhythmHit(x, y) {
      const R = CA.CONFIG.RHYTHM;
      const tightness = Math.min(0.055, this.state.levelIndex * 0.014);
      const perfectWin = Math.max(0.09, R.perfectWindow - tightness);
      const goodWin = Math.max(0.18, R.goodWindow - tightness);
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < this.state.patternBeats.length; i++) {
        if (this.state.hitNotes.has(i)) continue;
        const raw = Math.abs(this.state.measureBeat - this.state.patternBeats[i]);
        const d = Math.min(raw, R.measureBeats - raw);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }

      this.state.targetFlash = 0.35;
      if (bestIdx !== -1 && bestDist <= perfectWin) {
        this.state.hitNotes.add(bestIdx);
        this.state.hitCount += 1;
        this.state.combo += 1;
        this.state.lastJudge = `PERFECT! x${this.state.combo}`;
        this.state.judgeColor = '#3df5ff';
        this.state.judgeTimer = 0.9;
        this.state.score += SCORE.rhythmPerfect + this.state.combo * 15;
        // Synergy: pull pressure gently toward 55% safe center on PERFECT hits
        const pull = (55 - this.state.chamberPressure) * 0.14;
        this.state.chamberPressure = Math.max(0, Math.min(100, this.state.chamberPressure + 8 + pull));
        this.state.trayProgress = Math.min(100, this.state.trayProgress + 7);
        this._spawnToast(x, y - 52, this.state.lastJudge, '#3df5ff', 0.95);
      } else if (bestIdx !== -1 && bestDist <= goodWin) {
        this.state.hitNotes.add(bestIdx);
        this.state.hitCount += 1;
        this.state.combo += 1;
        this.state.lastJudge = `GOOD x${this.state.combo}`;
        this.state.judgeColor = '#2ae8c8';
        this.state.judgeTimer = 0.85;
        this.state.score += SCORE.rhythmGood;
        this.state.chamberPressure = Math.min(100, this.state.chamberPressure + 13);
        this.state.trayProgress = Math.min(100, this.state.trayProgress + 4);
        this._spawnToast(x, y - 52, this.state.lastJudge, '#2ae8c8', 0.85);
      } else {
        this.state.missCount += 1;
        this.state.combo = 0;
        this.state.lastJudge = 'OFF-BEAT';
        this.state.judgeColor = '#ff5286';
        this.state.judgeTimer = 0.75;
        this.state.chamberPressure = Math.min(100, this.state.chamberPressure + 18);
        this._spawnToast(x, y - 52, 'OFF-BEAT (+SURGE)', '#ff5286', 0.85);
      }
    }

    _toggleValve(v) {
      if (!v) return;
      this._selectValve(v);
      const firstOpen = !v.activated && v.pressure < 0.05;
      v.activated = !v.activated;
      v.targetPressure = v.activated ? Math.max(0.75, v.targetPressure || 1.0) : 0;
      v.flashTimer = 0.35;
      v.spinVel += v.activated ? 5.5 : -5.5;

      if (firstOpen) {
        this.state.score += SCORE.valveOpened;
      }

      this._evaluateRhythmHit(v.x, v.y);
      // Synergy: opening a RELIEF valve on-beat slightly delays approaching tide barriers
      if (v.role === 'relief' && v.activated && this.state.lastJudge && this.state.lastJudge.startsWith('PERFECT')) {
        for (const b of this.state.tideBarriers || []) {
          b.phase -= 0.65;
        }
        this._spawnToast(v.x, v.y - 72, 'BARRIER DELAYED!', '#3df5ff', 1.0);
      }
      this._applyValveTarget(v, v.activated);
      this.sound.playValve();
      this._spawnBurst(v.x, v.y, 18, v.activated ? COLORS.teal : COLORS.purple, 150);
      this._flash(v.activated ? 'rgba(42, 232, 200, ALPHA)' : 'rgba(176, 108, 255, ALPHA)', 0.08);
      this._spawnToast(
        v.x,
        v.y - 32,
        v.activated ? `VALVE OPEN (${Math.round(v.targetPressure * 100)}%)` : 'VALVE CLOSED',
        v.activated ? COLORS.teal : COLORS.purple,
        1.15
      );
    }

    _adjustValve(v, delta) {
      if (!v) return;
      this._selectValve(v);
      const next = Math.max(0, Math.min(1, v.targetPressure + delta));
      if (Math.abs(next - v.targetPressure) < 0.001) return;

      const wasOpen = v.activated;
      v.targetPressure = next;
      v.activated = next >= 0.5;
      v.flashTimer = 0.25;
      v.spinVel += delta > 0 ? 4.2 : -4.2;

      if (!wasOpen && v.activated) {
        this.state.score += SCORE.valveOpened;
        this._applyValveTarget(v, true);
      } else if (wasOpen && !v.activated) {
        this._applyValveTarget(v, false);
      }

      this.sound.playClick();
      this._spawnBurst(v.x, v.y, 8, delta > 0 ? COLORS.cyan : COLORS.purple, 110);
      this._spawnToast(v.x, v.y - 30, `PRESSURE ${Math.round(next * 100)}%`, COLORS.cyan, 0.85);
    }

    _updateCorals(dt) {
      for (const c of this.state.corals) {
        if (c.sterilized) {
          c.bloom = Math.min(1, c.bloom + dt * 2.5);
        }
      }
    }

    _updatePulses(dt) {
      for (let i = this.state.pulses.length - 1; i >= 0; i--) {
        const pulse = this.state.pulses[i];
        pulse.age += dt;
        pulse.radius = Math.min(pulse.maxRadius, pulse.radius + PLAYER.pulseSpeed * dt);

        // Sterilize corals inside pulse radius
        for (const c of this.state.corals) {
          if (c.sterilized || pulse.hitIds.has(c.id)) continue;
          const dist = Math.hypot(c.x - pulse.x, c.y - pulse.y);
          if (dist <= pulse.radius + c.radius * 0.75) {
            pulse.hitIds.add(c.id);
            c.sterilized = true;
            this.state.score += SCORE.coralSterilized;
            this.sound.playCoralPurified();
            this._spawnBurst(c.x, c.y, 18, COLORS.teal, 155);
            this._spawnToast(c.x, c.y - 28, `+${SCORE.coralSterilized} STERILIZED`, COLORS.teal, 1.15);

            // Unlock airlock when every coral is sterilized
            if (!this.state.airlockOpen && this.state.corals.every((node) => node.sterilized)) {
              this.state.airlockOpen = true;
              this.sound.playAirlockOpen();
              this._spawnToast(this.state.exit.x, this.state.exit.y - 52, 'AIRLOCK UNLOCKED!', COLORS.teal, 2.2);
            }
          }
        }

        // Toggle valves inside pulse radius
        for (const v of this.state.valves) {
          if (v.activated || pulse.hitIds.has(v.id)) continue;
          const dist = Math.hypot(v.x - pulse.x, v.y - pulse.y);
          if (dist <= pulse.radius + v.radius) {
            pulse.hitIds.add(v.id);
            v.activated = true;
            this.state.score += SCORE.valveOpened;
            this.sound.playValve();
            this._spawnBurst(v.x, v.y, 16, COLORS.amber, 145);

            const targetWall = this.state.walls.find((w) => w.id === v.targetId);
            if (targetWall) {
              targetWall.open = true;
              this._spawnToast(v.x, v.y - 26, 'GATE OPENED', COLORS.amber, 1.5);
            }

            const targetVent = this.state.vents.find((vt) => vt.id === v.targetId);
            if (targetVent) {
              targetVent.disabled = true;
              targetVent.state = 'idle';
              this._spawnToast(v.x, v.y - 26, 'VENT DEPRESSURIZED', COLORS.teal, 1.5);
            }
          }
        }

        // Disperse drifting bio-spores temporarily
        for (const s of this.state.spores) {
          if (s.cleared || pulse.hitIds.has(s.id)) continue;
          const dist = Math.hypot(s.x - pulse.x, s.y - pulse.y);
          if (dist <= pulse.radius + s.radius) {
            pulse.hitIds.add(s.id);
            s.cleared = true;
            s.respawnTimer = 8.5;
            this.state.score += SCORE.sporeCleared;
            this._spawnBurst(s.x, s.y, 14, COLORS.spore, 130);
            this._spawnToast(s.x, s.y - 20, `+${SCORE.sporeCleared} DISPERSED`, COLORS.spore, 0.9);
          }
        }

        if (pulse.age >= pulse.maxAge) {
          this.state.pulses.splice(i, 1);
        }
      }
    }

    _updateVents(dt, checkCollision) {
      const p = this.state.player;
      for (const v of this.state.vents) {
        if (v.disabled) {
          v.state = 'idle';
          continue;
        }

        const cycle = (this.state.time + v.phase) % v.period;
        if (cycle < v.activeDuration) {
          v.state = 'active';
          if (Math.random() < dt * 28) {
            this.state.particles.push(
              CA.Entities.createParticle(
                v.x + v.dirX * (12 + Math.random() * v.length * 0.8),
                v.y + v.dirY * (12 + Math.random() * v.length * 0.8),
                v.dirX * (70 + Math.random() * 50) + (Math.random() - 0.5) * 30,
                v.dirY * (70 + Math.random() * 50) + (Math.random() - 0.5) * 30,
                2.5 + Math.random() * 3.5,
                0.28 + Math.random() * 0.2,
                COLORS.steam
              )
            );
          }

          if (checkCollision && p) {
            const x1 = v.x + v.dirX * 10;
            const y1 = v.y + v.dirY * 10;
            const x2 = v.x + v.dirX * (10 + v.length * 0.94);
            const y2 = v.y + v.dirY * (10 + v.length * 0.94);
            const distSq = CA.Entities.distToSegmentSq(p.x, p.y, x1, y1, x2, y2);
            const hitRadius = p.radius * 0.72 + v.width * 0.34;
            if (distSq <= hitRadius * hitRadius) {
              this._damagePlayer('Scalded by pressurized thermal steam jet.');
            }
          }
        } else if (cycle > v.period - v.warnDuration) {
          v.state = 'warn';
        } else {
          v.state = 'idle';
        }
      }
    }

    _updateSpores(dt, checkCollision) {
      const p = this.state.player;
      for (const s of this.state.spores) {
        if (s.cleared) {
          s.respawnTimer -= dt;
          if (s.respawnTimer <= 0) {
            s.cleared = false;
            this._spawnBurst(s.x, s.y, 10, COLORS.spore, 80);
          }
          continue;
        }

        const t = this.state.time * s.speed + s.phase;
        s.x = s.originX + Math.sin(t) * s.patrolX;
        s.y = s.originY + Math.cos(t) * s.patrolY;

        if (checkCollision && p) {
          const dist = Math.hypot(p.x - s.x, p.y - s.y);
          if (dist < p.radius + s.radius - 3) {
            this._damagePlayer('Damaged by corrosive bio-spore cluster.');
          }
        }
      }
    }

    _updateParticles(dt) {
      for (let i = this.state.particles.length - 1; i >= 0; i--) {
        const pt = this.state.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        pt.life -= dt;
        if (pt.life <= 0) {
          this.state.particles.splice(i, 1);
        }
      }
    }

    _checkAirlock() {
      if (!this.state.airlockOpen) return;
      const p = this.state.player;
      const exit = this.state.exit;
      const dist = Math.hypot(p.x - exit.x, p.y - exit.y);
      if (dist <= exit.radius + p.radius * 0.45) {
        this.state.completedLevels.add(this.state.level.id);
        this.state.score += SCORE.levelClearBonus + p.hull * SCORE.hullBonus;
        this.sound.playLevelComplete();
        this._spawnBurst(exit.x, exit.y, 32, COLORS.teal, 210);

        if (this.state.levelIndex >= this.levels.length - 1) {
          this.state.mode = STATES.VICTORY;
        } else {
          this.state.mode = STATES.LEVEL_COMPLETE;
        }
        this._updateStatusBar();
      }
    }

    _handleButtonAction(id) {
      this.sound.unlock();
      this.sound.playClick();

      if (id === 'start') {
        this._startLevel(0, true);
      } else if (id === 'levels') {
        this.state.mode = STATES.LEVEL_SELECT;
        this._updateStatusBar();
      } else if (id === 'back_title') {
        this.state.mode = STATES.TITLE;
        this._updateStatusBar();
      } else if (id === 'resume') {
        this.state.mode = STATES.PLAYING;
        this.canvas.focus();
        this._updateStatusBar();
      } else if (id === 'restart') {
        this._startLevel(this.state.levelIndex, false);
      } else if (id === 'next_level') {
        const nextIdx = this.state.levelIndex + 1;
        if (this.levels[nextIdx]) {
          this.state.unlockedLevels.add(this.levels[nextIdx].id);
        }
        this._startLevel(nextIdx, false);
      } else if (id.startsWith('level:')) {
        const idx = Number(id.split(':')[1]);
        const targetLvl = this.levels[idx];
        if (targetLvl && !this.state.unlockedLevels.has(targetLvl.id)) {
          this._spawnToast(WIDTH * 0.5, 195, `COMPLETE LEVEL ${targetLvl.id - 1} TO UNLOCK`, '#ff5286', 1.2);
          return;
        }
        this._startLevel(idx, false);
      }
    }

    _canvasCoords(evt) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((evt.clientX - rect.left) / rect.width) * WIDTH,
        y: ((evt.clientY - rect.top) / rect.height) * HEIGHT,
      };
    }

    _bindEvents() {
      global.addEventListener('keydown', (evt) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(evt.code)) {
          evt.preventDefault();
        }
        this.keys.add(evt.code);
        this.sound.unlock();

        if (evt.repeat) return;

        if (evt.code === 'KeyM') {
          this.state.soundMuted = this.sound.toggleMute();
          this._updateStatusBar();
          return;
        }

        if (this.state.mode === STATES.TITLE && (evt.code === 'Enter' || evt.code === 'Space')) {
          this._startLevel(0, true);
          return;
        }

        if (this.state.mode === STATES.PLAYING) {
          if (evt.code === 'Space') {
            this._triggerPulse();
          } else if (evt.code === 'KeyE') {
            this._toggleValve(this._getSelectedValve());
          } else if (evt.code === 'Digit1') {
            this._toggleNodeCharge(this.state.chargeNodes[0]);
          } else if (evt.code === 'Digit2') {
            this._toggleNodeCharge(this.state.chargeNodes[1]);
          } else if (evt.code === 'Digit3' && this.state.chargeNodes[2]) {
            this._toggleNodeCharge(this.state.chargeNodes[2]);
          } else if (evt.code === 'KeyQ') {
            this._moveNodeRail(this.state.chargeNodes[0]);
          } else if (evt.code === 'KeyC') {
            this._moveNodeRail(this.state.chargeNodes[1]);
          } else if (evt.code === 'KeyV' && this.state.chargeNodes[2]) {
            this._moveNodeRail(this.state.chargeNodes[2]);
          } else if (evt.code === 'Tab') {
            evt.preventDefault();
            this._cycleValveSelection();
          } else if (evt.code === 'Minus' || evt.code === 'BracketLeft') {
            this._adjustValve(this._getSelectedValve(), -0.15);
          } else if (evt.code === 'Equal' || evt.code === 'BracketRight') {
            this._adjustValve(this._getSelectedValve(), 0.15);
          } else if (evt.code === 'KeyP' || evt.code === 'Escape') {
            this.state.mode = STATES.PAUSED;
            this._updateStatusBar();
          } else if (evt.code === 'KeyR') {
            this._startLevel(this.state.levelIndex, false);
          }
        } else if (this.state.mode === STATES.PAUSED) {
          if (evt.code === 'KeyP' || evt.code === 'Escape') {
            this.state.mode = STATES.PLAYING;
            this._updateStatusBar();
          } else if (evt.code === 'KeyR') {
            this._startLevel(this.state.levelIndex, false);
          }
        } else if (this.state.mode === STATES.GAME_OVER && (evt.code === 'KeyR' || evt.code === 'Enter')) {
          this._startLevel(this.state.levelIndex, false);
        } else if (this.state.mode === STATES.LEVEL_COMPLETE && evt.code === 'Enter') {
          if (this.state.levelIndex < this.levels.length - 1) {
            this._startLevel(this.state.levelIndex + 1, false);
          }
        }
      });

      global.addEventListener('keyup', (evt) => {
        this.keys.delete(evt.code);
      });

      global.addEventListener('blur', () => {
        this.keys.clear();
      });

      this.canvas.addEventListener('mousemove', (evt) => {
        const pt = this._canvasCoords(evt);
        const hit = this.renderer.getButtons().find(
          (b) => pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h
        );
        this.renderer.hoverButtonId = hit ? hit.id : null;

        let hoveredValve = null;
        let hoveredNode = null;
        if (this.state.mode === STATES.PLAYING) {
          hoveredValve = this._getValveAt(pt);
          for (const v of this.state.valves) {
            v.hover = v === hoveredValve;
          }
          hoveredNode = this._getChargeNodeAt(pt);
          for (const n of this.state.chargeNodes) {
            n.hover = n === hoveredNode;
          }
        }
        this.canvas.style.cursor = hit || hoveredValve || hoveredNode ? 'pointer' : 'crosshair';
      });

      this.canvas.addEventListener('click', (evt) => {
        const pt = this._canvasCoords(evt);
        const hit = this.renderer.getButtons().find(
          (b) => pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h
        );
        if (hit) {
          this._handleButtonAction(hit.id);
        } else if (this.state.mode === STATES.PLAYING) {
          const node = this._getChargeNodeAt(pt);
          if (node) {
            if (evt.shiftKey) {
              this._moveNodeRail(node);
            } else {
              this._toggleNodeCharge(node);
            }
            return;
          }
          const valve = this._getValveAt(pt);
          if (valve) {
            this._toggleValve(valve);
          } else {
            this._triggerPulse();
          }
        }
      });

      this.canvas.addEventListener('contextmenu', (evt) => {
        if (this.state.mode !== STATES.PLAYING) return;
        const pt = this._canvasCoords(evt);
        const node = this._getChargeNodeAt(pt);
        if (node) {
          evt.preventDefault();
          this._moveNodeRail(node);
        }
      });

      this.canvas.addEventListener('wheel', (evt) => {
        if (this.state.mode !== STATES.PLAYING) return;
        const pt = this._canvasCoords(evt);
        const valve = this._getValveAt(pt) || this._getSelectedValve();
        if (!valve) return;
        evt.preventDefault();
        const delta = evt.deltaY < 0 ? 0.12 : -0.12;
        this._adjustValve(valve, delta);
      }, { passive: false });
    }

    _updateStatusBar() {
      if (!this.statusEl) return;
      const lvl = this.state.level;
      const modeLabel = this.state.mode.replace('_', ' ').toUpperCase();
      this.statusEl.textContent = lvl
        ? `MODE: ${modeLabel} | LEVEL ${lvl.id}/${this.levels.length} | CANVAS: ${WIDTH}x${HEIGHT}`
        : `MODE: ${modeLabel} | CANVAS: ${WIDTH}x${HEIGHT}`;
    }
  }

  global.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const statusEl = document.getElementById('statusReadout');
    if (!canvas) {
      throw new Error('Coral Autoclave: #gameCanvas element not found.');
    }

    const game = new CoralAutoclaveGame(canvas, statusEl);
    CA.game = game;
    game.start();
  });
})(window);
