# Line Tracking Simulator

[Open the classroom simulator](https://nic816.github.io/Line-Tracking-Simulator/)

Learn to program a line-following robot by testing steering strength (Kp) and damping (Kd) one at a time.

Open index.html directly or use F5 in VS Code with Edge or Chrome. No build or backend is required.

## Camera controls

Use **3D table** to orbit by dragging the mat, tap to place the robot or drag it directly. **Follow robot** keeps the robot centred as you orbit and zoom. **Top view** shows the original flat diagram and runs automatically if WebGL is unavailable. Switching cameras preserves the current run.

The 3D view uses Nicholas’s Technic L competition base, converted from the Studio OBJ and MTL into technic-l.js. The geometry is simplified, grouped by material and compressed for offline use. Each wheel turns independently. The model is scaled to the simulator’s 112 mm wheel spacing. Coloured markers indicate the simulated sensor points, which can differ from the physical housings. The top view and 3D view use the same controller and wheel speeds. The floor grid, light and shadows are visual only. The additional sensor arrays are virtual. The renderer in table.js uses a local copy of Three.js r160 (MIT licence in vendor/LICENSE).

## Teach a short lesson

Choose each lesson and press Start. All three use the oval, two sensors, an 8 mm starting offset and 32% drive speed.

1. Go straight (0, 0). Ask why both sensors reading white can give zero error.
2. Steer with Kp (4, 0). Look for swings across the line.
3. Add Kd (4, 11). Compare the trail and the last eight seconds of error.

Use 0.4× playback to pause and discuss the readings. Change drive speed separately to explore how motion affects tracking. The teacher guide below the graph has discussion prompts.

## Model

The top view interprets LauXiao’s WRO 2026 SPIKE medium motor competition base with two SPIKE colour sensors replacing the MBC board. It is an illustration. The original simulation geometry and motor response are retained. Extra sensor counts are virtual experiments.

Every 20 ms, read() averages each side and subtracts right from left. tick() computes Kp × error + Kd × (error − previous error), limited to ±240°/s. There is no division by time. Reset and repositioning initialise previous error from the new reading.

## Development

Edit index.html for controls, styles.css for layout and simulator.js for simulation and rendering. Check all three tracks with 2, 4, 6 and 8 sensors. Verify reset, drag, play, pause, graph, trail and lesson presets. GitHub Pages publishes from the root of main.