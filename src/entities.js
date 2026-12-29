/* Coral Autoclave - Entity factories and collision helpers */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});
  const { PLAYER } = CA.CONFIG;

  CA.Entities = {
    createPlayer(spawn) {
      return {
        x: spawn.x,
        y: spawn.y,
        vx: 0,
        vy: 0,
        angle: 0,
        radius: PLAYER.radius,
        hull: PLAYER.maxHull,
        maxHull: PLAYER.maxHull,
        invulnTimer: 0,
        pulseCooldown: 0,
        thrusting: false,
      };
    },

    createCoral(def, index) {
      return {
        id: def.id || `coral-${index + 1}`,
        x: def.x,
        y: def.y,
        radius: def.radius || 22,
        variant: def.variant || (index % 3),
        sterilized: false,
        bloom: 0,
        pulsePhase: Math.random() * Math.PI * 2,
      };
    },

    createValve(def, index) {
      const roles = ['intake', 'relief', 'stabilizer'];
      const role = def.role || roles[index % roles.length];
      return {
        id: def.id || `valve-${index + 1}`,
        x: def.x,
        y: def.y,
        radius: def.radius || 24,
        role,               // 'intake' (+P) | 'relief' (-P) | 'stabilizer' (=P)
        targetId: def.targetId || null,
        activated: false,
        spin: 0,
        spinVel: 0,
        pressure: 0,        // Smoothed 0..1 opening level
        targetPressure: 0,  // Desired 0..1 opening level
        hover: false,
        hoverAmount: 0,
        selected: index === 0,
        flashTimer: 0,
      };
    },

    createWall(def, index) {
      return {
        id: def.id || `wall-${index + 1}`,
        x: def.x,
        y: def.y,
        w: def.w,
        h: def.h,
        kind: def.kind || 'bulkhead', // 'bulkhead' | 'gate'
        open: Boolean(def.open),
        openAmount: def.open ? 1 : 0,
      };
    },

    createVent(def, index) {
      return {
        id: def.id || `vent-${index + 1}`,
        x: def.x,
        y: def.y,
        dirX: def.dirX || 0,
        dirY: def.dirY !== undefined ? def.dirY : -1,
        length: def.length || 145,
        width: def.width || 28,
        period: def.period || 4.0,
        activeDuration: def.activeDuration || 1.4,
        warnDuration: def.warnDuration || 0.75,
        phase: def.phase || 0,
        linkedValveId: def.linkedValveId || null,
        disabled: false,
        state: 'idle', // 'idle' | 'warn' | 'active'
        intensity: 0,
      };
    },

    createSpore(def, index) {
      const originX = def.x;
      const originY = def.y;
      return {
        id: def.id || `spore-${index + 1}`,
        x: originX,
        y: originY,
        originX,
        originY,
        radius: def.radius || 15,
        patrolX: def.patrolX || 0,
        patrolY: def.patrolY || 0,
        speed: def.speed || 1.1,
        phase: def.phase || 0,
        cleared: false,
        respawnTimer: 0,
        wobble: Math.random() * Math.PI * 2,
      };
    },

    createBubble(bounds, randomY) {
      return {
        x: bounds.left + Math.random() * (bounds.right - bounds.left),
        y: randomY ? bounds.top + Math.random() * (bounds.bottom - bounds.top) : bounds.bottom + 8,
        radius: 1.5 + Math.random() * 4.2,
        speed: 18 + Math.random() * 34,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: 8 + Math.random() * 14,
        alpha: 0.14 + Math.random() * 0.28,
      };
    },

    createParticle(x, y, vx, vy, radius, life, color) {
      return {
        x,
        y,
        vx,
        vy,
        radius,
        life,
        maxLife: life,
        color,
      };
    },

    // Circle vs axis-aligned rectangle collision resolution
    resolveCircleRect(circle, rect) {
      const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
      const dx = circle.x - closestX;
      const dy = circle.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= circle.radius * circle.radius) {
        return false;
      }

      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const overlap = circle.radius - dist;
        const nx = dx / dist;
        const ny = dy / dist;
        circle.x += nx * overlap;
        circle.y += ny * overlap;

        // Dampen velocity going into the wall
        const vn = circle.vx * nx + circle.vy * ny;
        if (vn < 0) {
          circle.vx -= vn * nx * 1.25;
          circle.vy -= vn * ny * 1.25;
        }
      } else {
        // Center is inside rect; push out along shortest axis
        const leftPen = Math.abs(circle.x - rect.x);
        const rightPen = Math.abs(rect.x + rect.w - circle.x);
        const topPen = Math.abs(circle.y - rect.y);
        const bottomPen = Math.abs(rect.y + rect.h - circle.y);
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) circle.x = rect.x - circle.radius;
        else if (minPen === rightPen) circle.x = rect.x + rect.w + circle.radius;
        else if (minPen === topPen) circle.y = rect.y - circle.radius;
        else circle.y = rect.y + rect.h + circle.radius;
      }

      return true;
    },

    // Distance from point to line segment (for steam jets)
    distToSegmentSq(px, py, x1, y1, x2, y2) {
      const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
      if (l2 === 0) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
      let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
      t = Math.max(0, Math.min(1, t));
      const projX = x1 + t * (x2 - x1);
      const projY = y1 + t * (y2 - y1);
      return (px - projX) * (px - projX) + (py - projY) * (py - projY);
    },
  };
})(window);
