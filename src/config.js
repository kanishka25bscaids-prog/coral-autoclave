/* Coral Autoclave - Shared configuration and constants */
(function (global) {
  'use strict';

  const CA = (global.CoralAutoclave = global.CoralAutoclave || {});

  CA.CONFIG = {
    TITLE: 'CORAL AUTOCLAVE',
    VERSION: '0.1.0',
    WIDTH: 1280,
    HEIGHT: 720,
    TOTAL_LEVELS: 5,

    // Playable chamber bounds inside the brass autoclave frame
    BOUNDS: {
      left: 56,
      right: 1224,
      top: 96,
      bottom: 668,
    },

    // Fixed timestep simulation settings
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,

    // Player bathysphere tuning
    PLAYER: {
      radius: 18,
      accel: 1180,
      maxSpeed: 295,
      drag: 4.2,
      maxHull: 3,
      invulnDuration: 1.35,
      pulseCooldown: 0.72,
      pulseMaxRadius: 118,
      pulseSpeed: 390,
      pulseDuration: 0.42,
    },

    // Scoring values
    SCORE: {
      coralSterilized: 150,
      valveOpened: 200,
      sporeCleared: 100,
      levelClearBonus: 500,
      hullBonus: 150,
    },

    // Visual palette (bioluminescent blue, cyan, purple, and turquoise)
    COLORS: {
      bgTop: '#0b2f66',
      bgMid: '#071a42',
      bgBottom: '#040b21',
      frameOuter: '#0e1733',
      frameInner: '#102447',
      brass: '#58b8ff',
      brassLight: '#9be2ff',
      brassDark: '#264b80',
      teal: '#2ae8c8',
      tealSoft: 'rgba(42, 232, 200, 0.24)',
      cyan: '#3df5ff',
      purple: '#b06cff',
      coralRaw: '#ff6ec7',
      coralPure: '#3df5ff',
      amber: '#c48bff',
      steam: '#dffbff',
      danger: '#ff5286',
      spore: '#7affd4',
      text: '#eaf9ff',
      textMuted: '#89b4d9',
    },

    STATES: {
      TITLE: 'title',
      LEVEL_SELECT: 'level_select',
      PLAYING: 'playing',
      PAUSED: 'paused',
      LEVEL_COMPLETE: 'level_complete',
      GAME_OVER: 'game_over',
      VICTORY: 'victory',
    },
  };
})(window);
