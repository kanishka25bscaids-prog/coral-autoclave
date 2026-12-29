/* Coral Autoclave - Level 5: Deep Autoclave Core */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});
  CA.LEVEL_DEFS = CA.LEVEL_DEFS || [];

  CA.LEVEL_DEFS.push({
    id: 5,
    name: 'Deep Autoclave Core',
    subtitle: 'Full-Chamber Synthesis Finale',
    depth: '185m DEPTH',
    targetPressure: '8.0',
    timeLimit: 130,
    briefing: 'Neutralize the core valve systems, sterilize all seven specimens, and escape through the core airlock.',

    spawn: { x: 128, y: 382 },
    exit: { x: 1142, y: 382, radius: 36 },

    walls: [
      // Outer diamond containment ribs around the central core
      { id: 'core-tl', x: 470, y: 218, w: 120, h: 32, kind: 'bulkhead' },
      { id: 'core-tr', x: 690, y: 218, w: 120, h: 32, kind: 'bulkhead' },
      { id: 'core-bl', x: 470, y: 514, w: 120, h: 32, kind: 'bulkhead' },
      { id: 'core-br', x: 690, y: 514, w: 120, h: 32, kind: 'bulkhead' },
      { id: 'core-gate-l', x: 470, y: 250, w: 26, h: 264, kind: 'gate', open: false },
      { id: 'core-gate-r', x: 784, y: 250, w: 26, h: 264, kind: 'gate', open: false },
    ],

    valves: [
      { id: 'v-core-l', x: 295, y: 175, targetId: 'core-gate-l' },
      { id: 'v-core-r', x: 960, y: 585, targetId: 'core-gate-r' },
      { id: 'v-vent-off', x: 295, y: 585, targetId: 'vent-core-top' },
    ],

    corals: [
      { id: 'c-1', x: 195, y: 185, variant: 0 },
      { id: 'c-2', x: 195, y: 580, variant: 1 },
      { id: 'c-3', x: 640, y: 150, variant: 2 },
      { id: 'c-4', x: 640, y: 382, variant: 0 },
      { id: 'c-5', x: 640, y: 612, variant: 1 },
      { id: 'c-6', x: 1085, y: 185, variant: 2 },
      { id: 'c-7', x: 960, y: 195, variant: 0 },
    ],

    vents: [
      { id: 'vent-core-top', x: 640, y: 106, dirX: 0, dirY: 1, length: 120, period: 3.3, activeDuration: 1.25, phase: 0.0 },
      { id: 'vent-core-bot', x: 640, y: 658, dirX: 0, dirY: -1, length: 120, period: 3.3, activeDuration: 1.25, phase: 1.65 },
      { id: 'vent-w', x: 72, y: 270, dirX: 1, dirY: 0, length: 165, period: 3.9, activeDuration: 1.2, phase: 0.8 },
      { id: 'vent-e', x: 1208, y: 494, dirX: -1, dirY: 0, length: 165, period: 3.9, activeDuration: 1.2, phase: 2.3 },
    ],

    spores: [
      { id: 's-1', x: 380, y: 382, patrolX: 0, patrolY: 155, speed: 1.35, phase: 0.2 },
      { id: 's-2', x: 900, y: 382, patrolX: 0, patrolY: 155, speed: 1.4, phase: 1.7 },
      { id: 's-3', x: 640, y: 295, patrolX: 95, patrolY: 0, speed: 1.5, phase: 0.9 },
      { id: 's-4', x: 640, y: 468, patrolX: 95, patrolY: 0, speed: 1.5, phase: 2.4 },
    ],
  });
})(window);
