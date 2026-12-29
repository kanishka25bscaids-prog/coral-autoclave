/* Coral Autoclave - Level 3: Calcification Vault */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});
  CA.LEVEL_DEFS = CA.LEVEL_DEFS || [];

  CA.LEVEL_DEFS.push({
    id: 3,
    name: 'Calcification Vault',
    subtitle: 'Bio-Spore Containment',
    depth: '82m DEPTH',
    targetPressure: '4.8',
    timeLimit: 105,
    briefing: 'Use your steam pulse to temporarily disperse bio-spores and unlock the vault containment gate.',

    spawn: { x: 135, y: 382 },
    exit: { x: 1125, y: 382, radius: 34 },

    walls: [
      { id: 'v-top', x: 460, y: 190, w: 38, h: 130, kind: 'bulkhead' },
      { id: 'v-bot', x: 460, y: 444, w: 38, h: 130, kind: 'bulkhead' },
      { id: 'v-mid-top', x: 830, y: 96, w: 38, h: 210, kind: 'bulkhead' },
      { id: 'v-mid-bot', x: 830, y: 458, w: 38, h: 210, kind: 'bulkhead' },
      { id: 'gate-vault', x: 836, y: 306, w: 26, h: 152, kind: 'gate', open: false },
    ],

    valves: [
      { id: 'v-vault', x: 645, y: 382, targetId: 'gate-vault' },
    ],

    corals: [
      { id: 'c-1', x: 280, y: 195, variant: 1 },
      { id: 'c-2', x: 280, y: 565, variant: 2 },
      { id: 'c-3', x: 645, y: 185, variant: 0 },
      { id: 'c-4', x: 645, y: 578, variant: 1 },
      { id: 'c-5', x: 1020, y: 205, variant: 2 },
    ],

    vents: [
      { id: 'vent-1', x: 479, y: 112, dirX: 0, dirY: 1, length: 95, period: 3.8, activeDuration: 1.3, phase: 0.4 },
    ],

    spores: [
      { id: 's-1', x: 325, y: 382, patrolX: 0, patrolY: 115, speed: 1.25, phase: 0 },
      { id: 's-2', x: 645, y: 280, patrolX: 115, patrolY: 0, speed: 1.35, phase: 1.1 },
      { id: 's-3', x: 645, y: 486, patrolX: 115, patrolY: 0, speed: 1.35, phase: 2.6 },
      { id: 's-4', x: 1020, y: 520, patrolX: 0, patrolY: 85, speed: 1.15, phase: 0.7 },
    ],
  });
})(window);
