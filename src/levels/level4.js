/* Coral Autoclave - Level 4: High-Pressure Manifold */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});
  CA.LEVEL_DEFS = CA.LEVEL_DEFS || [];

  CA.LEVEL_DEFS.push({
    id: 4,
    name: 'High-Pressure Manifold',
    subtitle: 'Dual-Wing Pressure Routing',
    depth: '128m DEPTH',
    targetPressure: '6.2',
    timeLimit: 115,
    briefing: 'Open the manifold valve to lower the east bulkhead and vent the north corridor.',

    spawn: { x: 130, y: 382 },
    exit: { x: 1135, y: 382, radius: 34 },

    walls: [
      { id: 'h-left', x: 240, y: 364, w: 290, h: 36, kind: 'bulkhead' },
      { id: 'h-right', x: 680, y: 364, w: 240, h: 36, kind: 'bulkhead' },
      { id: 'v-east-t', x: 920, y: 96, w: 36, h: 205, kind: 'bulkhead' },
      { id: 'v-east-b', x: 920, y: 463, w: 36, h: 205, kind: 'bulkhead' },
      { id: 'gate-east', x: 925, y: 301, w: 26, h: 162, kind: 'gate', open: false },
    ],

    valves: [
      { id: 'v-north', x: 380, y: 175, targetId: 'vent-north' },
      { id: 'v-east', x: 760, y: 585, targetId: 'gate-east' },
    ],

    corals: [
      { id: 'c-1', x: 205, y: 185, variant: 0 },
      { id: 'c-2', x: 605, y: 185, variant: 1 },
      { id: 'c-3', x: 205, y: 580, variant: 2 },
      { id: 'c-4', x: 460, y: 575, variant: 0 },
      { id: 'c-5', x: 1085, y: 185, variant: 1 },
      { id: 'c-6', x: 1085, y: 580, variant: 2 },
    ],

    vents: [
      { id: 'vent-north', x: 605, y: 112, dirX: 0, dirY: 1, length: 215, period: 3.4, activeDuration: 1.35, phase: 0.2 },
      { id: 'vent-south', x: 605, y: 652, dirX: 0, dirY: -1, length: 225, period: 3.5, activeDuration: 1.35, phase: 1.8 },
      { id: 'vent-mid-l', x: 340, y: 400, dirX: 0, dirY: 1, length: 140, period: 4.1, activeDuration: 1.25, phase: 0.9 },
    ],

    spores: [
      { id: 's-1', x: 430, y: 265, patrolX: 110, patrolY: 0, speed: 1.4, phase: 0.3 },
      { id: 's-2', x: 785, y: 265, patrolX: 90, patrolY: 0, speed: 1.3, phase: 1.7 },
      { id: 's-3', x: 385, y: 490, patrolX: 115, patrolY: 0, speed: 1.45, phase: 2.2 },
      { id: 's-4', x: 1060, y: 382, patrolX: 0, patrolY: 120, speed: 1.2, phase: 0.9 },
    ],
  });
})(window);
