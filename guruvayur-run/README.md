# Guruvayur Run

An endless runner on the real streets of Guruvayur and Mammiyur, Kerala, covering 3 km around Mammiyur temple. To play it from this folder, run `python3 -m http.server` here and open http://localhost:8000. Opening `index.html` by double-click will not work, because browsers block local pages from loading the 3D files.

- **Controls:** swipe or arrow keys. Left/right changes lane, or turns when the junction sign lights up. Up jumps, down slides, P pauses, M mutes.
- **Map:** true scale (1 unit = 1 metre). Roads, building footprints, ponds, canals, railway and bus stops come from OpenStreetMap through Overture Maps (release 2026-12-16.0).
- **Look:** photographed surfaces and sky, sun and sky lighting, skinned people and animals. It contains no Google imagery, whose terms do not allow copying it into a game.
- **Not surveyed:** building fronts, shop names, trees, poles and walls are invented; building heights are mostly estimated, ground is flat, lanes are widened to fit three running lanes, and temples are stylised. Dead-end lanes are drawn but not runnable.

| File | What it does |
|---|---|
| `map.js` | Road graph, routes and landmarks |
| `world.js` | Materials, light, buildings, plants, temples, people |
| `actors.js` | Vehicles, obstacles, pick-ups, turn arrow |
| `assets/` | Generated textures and models |
| `game.js` | Runner, obstacles, junctions, HUD, sound |
| `map-data.js` | Generated map |
| `tools/` | `fetch_overture.py` downloads extracts to the current folder, `build_map.py <folder> map-data.js` rebuilds the map. `build_textures.py` and `build_models.py` rebuild `assets/` |

Map data © OpenStreetMap contributors and Overture Maps Foundation, under ODbL. three.js r128, MIT licence.

Photographed surfaces and sky: Poly Haven, CC0. People: MakeHuman, CC0. Leaves, bark and grass: ez-tree by Daniel Greenheck, MIT (`ez-tree-LICENSE.txt`).
