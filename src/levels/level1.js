/* Coral Autoclave - Level 1: Intake Chamber */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});
  CA.LEVEL_DEFS = CA.LEVEL_DEFS || [];

  CA.LEVEL_DEFS.push({
    id: 1,
    name: 'Intake Chamber',
    subtitle: 'Calibration & Basic Sterilization',
    depth: '18m DEPTH',
    targetPressure: '2.1',
    timeLimit: 90,
    briefing: 'Press SPACE near coral specimens and the brass valve, then enter the unlocked airlock.',

    spawn: { x: 145, y: 382 },
    exit: { x: 1120, y: 382, radius: 34 },

    walls: [
      { id: 'w-top', x: 590, y: 96, w: 38, h: 175, kind: 'bulkhead' },
      { id: 'w-bot', x: 590, y: 493, w: 38, h: 175, kind: 'bulkhead' },
      { id: 'gate-1', x: 596, y: 271, w: 26, h: 222, kind: 'gate', open: false },
    ],

    valves: [
      { id: 'v-intake', x: 380, y: 245, role: 'intake', targetId: 'gate-1' },
      { id: 'v-relief', x: 900, y: 245, role: 'relief' },
      { id: 'v-stab', x: 640, y: 215, role: 'stabilizer' },
    ],

    corals: [
      { id: 'c-1', x: 320, y: 515, variant: 0 },
      { id: 'c-2', x: 770, y: 225, variant: 1 },
      { id: 'c-3', x: 865, y: 530, variant: 2 },
    ],

    vents: [],
    spores: [],
  });
})(window);
