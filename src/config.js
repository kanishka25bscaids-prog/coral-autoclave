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

    // Visual palette
    COLORS: {
      bgTop: '#0d4554',
      bgMid: '#072a36',
      bgBottom: '#041820',
      frameOuter: '#2d2318',
      frameInner: '#1a2f36',
      brass: '#d4a259',
      brassLight: '#f0ca82',
      brassDark: '#7d5928',
      teal: '#4de8d1',
      tealSoft: 'rgba(77, 232, 209, 0.22)',
      coralRaw: '#ff6b7a',
      coralPure: '#4de8d1',
      amber: '#ffb85c',
      steam: '#eef9fa',
      danger: '#ff4f5e',
      spore: '#b6e65b',
      text: '#eaf7f4',
      textMuted: '#8eb6bd',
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
