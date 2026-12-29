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
      rhythmPerfect: 120,
      rhythmGood: 60,
    },

    // Rhythm & autoclave pressure control limits
    RHYTHM: {
      baseBpm: 78,
      bpmStepPerLevel: 10,
      perfectWindow: 0.16,
      goodWindow: 0.30,
      minSafePressure: 30,   // % minimum control pressure
      maxSafePressure: 80,   // % maximum safe pressure
      criticalPressure: 98,  // % overpressure rupture limit
      naturalBleedRate: 5.5, // % pressure decay per second
      trayRateInZone: 6.8,   // % sterilization per second while in safe band
      measureBeats: 4,       // 4-beat repeating bar
      pressureSequences: [
        { name: 'NORMAL', drift: 0, color: '#2ae8c8' },
        { name: 'SURGE ▲', drift: 4.5, color: '#ff5286' },
        { name: 'DROP ▼', drift: -4.2, color: '#58b8ff' },
        { name: 'PEAK ▲▲', drift: 6.5, color: '#b06cff' },
      ],
      patterns: [
        { name: 'STEADY PULSE', beats: [0, 1, 2, 3] },
        { name: 'DOUBLE SURGE', beats: [0, 0.5, 1.5, 2, 3] },
        { name: 'SYNCOPATED REEF', beats: [0, 0.75, 1.5, 2.5, 3] },
        { name: 'PRESSURE TRIPLETS', beats: [0, 0.66, 1.33, 2, 2.66, 3.33] },
        { name: 'CORE FINALE', beats: [0, 0.5, 1, 1.75, 2.25, 2.75, 3.5] },
      ],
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
