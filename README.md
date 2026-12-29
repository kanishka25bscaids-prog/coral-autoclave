# Coral Autoclave

An HTML5 Canvas (`1280×720`) and vanilla JavaScript game project built around five modular, pressurized underwater sterilization chambers. No build step or external dependencies required—open `index.html` directly in any modern browser or serve the folder over HTTP.

## Project Structure

```text
coral autoclave/
├── index.html          # Entry point with the 1280×720 <canvas> and script loader
├── style.css           # Responsive 16:9 viewport framing and deep-sea autoclave theme
├── game.js             # Main engine, fixed-timestep loop, input, collisions, state machine
├── src/
│   ├── config.js       # Resolution, chamber bounds, physics tuning, palette, game states
│   ├── audio.js        # Procedural Web Audio synthesizer (steam pulse, chimes, valves, hits)
│   ├── entities.js     # Entity factories and collision helpers
│   ├── renderer.js     # Canvas 2D rendering (caustics, brass frame, HUD, overlays, buttons)
│   └── levels/
│       ├── index.js    # Level registry managing all 5 playable levels
│       ├── level1.js   # Level 1: Intake Chamber
│       ├── level2.js   # Level 2: Thermal Vent Array
│       ├── level3.js   # Level 3: Calcification Vault
│       ├── level4.js   # Level 4: High-Pressure Manifold
│       └── level5.js   # Level 5: Deep Autoclave Core
└── README.md
```

## Controls

- **Move:** `WASD` or `Arrow Keys`
- **Steam Pulse (sterilize corals, trigger valves, disperse spores):** `Space` (or click during play)
- **Pause / Resume:** `P` or `Esc`
- **Restart Current Level:** `R`
- **Mute / Unmute Audio:** `M`

## Developing the Five Levels

Each chamber in `src/levels/level1.js` – `level5.js` registers a self-contained definition object into `window.CoralAutoclave.LEVEL_DEFS` with:

- `id`, `name`, `subtitle`, `depth`, `targetPressure`, `timeLimit`, `briefing`
- `spawn` (`{ x, y }`) and `exit` (`{ x, y, radius }`)
- `walls` (solid `bulkhead` segments or valve-linked `gate` barriers)
- `valves` (linked via `targetId` to open a gate or depressurize a steam vent)
- `corals` (specimens to sterilize to unlock the airlock)
- `vents` (cyclical steam jet hazards)
- `spores` (patrolling bio-spore clusters)
- Optional `onStart(state)` and `onUpdate(state, dt)` hooks for custom per-level mechanics.
