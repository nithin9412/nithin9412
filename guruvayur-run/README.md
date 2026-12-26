# Guruvayur Run

An endless runner on the real streets of Guruvayur and Mammiyur, Kerala, covering 3 km around Mammiyur temple. Open `index.html` in a browser to play.

- **Controls:** swipe or arrow keys. Left/right changes lane, or turns when the junction sign lights up. Up jumps, down slides, P pauses, M mutes.
- **Map:** true scale (1 unit = 1 metre). Roads, building footprints, ponds, canals, railway and bus stops come from OpenStreetMap through Overture Maps (release 2026-12-16.0).
- **Not surveyed:** building heights are mostly estimated, ground is flat, lanes are widened to fit three running lanes, and temples are stylised. Dead-end lanes are drawn but not runnable.

| File | What it does |
|---|---|
| `world.js` | Builds the town from the map data |
| `game.js` | Runner, obstacles, junctions, HUD, sound |
| `map-data.js` | Generated map |
| `tools/` | `fetch_overture.py` downloads extracts to the current folder, `build_map.py <folder> map-data.js` rebuilds the map |

Map data © OpenStreetMap contributors and Overture Maps Foundation, under ODbL. three.js r128, MIT licence.
