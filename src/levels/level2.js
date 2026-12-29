/* Coral Autoclave - Level 2: Thermal Vent Array */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});
  CA.LEVEL_DEFS = CA.LEVEL_DEFS || [];

  CA.LEVEL_DEFS.push({
    id: 2,
    name: 'Thermal Vent Array',
    subtitle: 'Steam Timing & Relief Valve',
    depth: '46m DEPTH',
    targetPressure: '3.4',
    timeLimit: 95,
    briefing: 'Time your movement between scalding steam vents. Pulse the relief valve to shut down the center jet.',

    spawn: { x: 135, y: 560 },
    exit: { x: 1125, y: 195, radius: 34 },

    walls: [
      { id: 'b-1', x: 340, y: 96, w: 36, h: 310, kind: 'bulkhead' },
      { id: 'b-2', x: 640, y: 340, w: 36, h: 328, kind: 'bulkhead' },
      { id: 'b-3', x: 920, y: 96, w: 36, h: 280, kind: 'bulkhead' },
    ],

    valves: [
      { id: 'v-intake-a', x: 380, y: 240, role: 'intake', targetId: 'vent-mid' },
      { id: 'v-relief-a', x: 505, y: 565, role: 'relief' },
      { id: 'v-stab-a', x: 640, y: 215, role: 'stabilizer' },
      { id: 'v-relief-b', x: 900, y: 240, role: 'relief' },
    ],

    corals: [
      { id: 'c-1', x: 205, y: 205, variant: 0 },
      { id: 'c-2', x: 510, y: 215, variant: 1 },
      { id: 'c-3', x: 805, y: 545, variant: 2 },
      { id: 'c-4', x: 1095, y: 535, variant: 0 },
    ],

    vents: [
      { id: 'vent-left', x: 358, y: 652, dirX: 0, dirY: -1, length: 210, period: 3.8, activeDuration: 1.35, phase: 0.0 },
      { id: 'vent-mid', x: 658, y: 112, dirX: 0, dirY: 1, length: 215, period: 3.6, activeDuration: 1.35, phase: 1.2 },
      { id: 'vent-right', x: 938, y: 652, dirX: 0, dirY: -1, length: 225, period: 4.0, activeDuration: 1.4, phase: 2.1 },
    ],

    spores: [],
  });
})(window);
