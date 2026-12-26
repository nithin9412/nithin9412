# Guruvayur Anayottam

A cartoon elephant race for the browser. You start at Manjulal, run down the East Nada, pass through the east gopuram and complete seven rounds of the temple. The first elephant home carries the thidambu.

Open `index.html` through any web server, for example `python3 -m http.server`.

**Controls:** arrow keys or WASD to change lane, jump and duck; Shift for the trumpet charge, which fills as you collect coins and bananas; P or Esc to pause. On a phone, swipe, and tap the trumpet button.

| File | What it holds |
| --- | --- |
| `build.js` | Modelling kit: roofs, walls, drawn textures |
| `temple.js` | The temple: gopurams, Koothambalam, wall, lamps, flagstaff, sreekovil |
| `world.js` | Race route, East Nada, pandal, Manjulal and Garuda, crowd |
| `elephant.js` | Elephants, riders, thidambu |
| `game.js`, `sound.js` | Race rules, camera, screens, sound |

## How true is the temple?

- **Positions** follow OpenStreetMap building outlines.
- **The outside** (east gopuram and side towers, orange wall with white coping, bell tower, lamp tower, flagstaff, Koothambalam roof, nadapandal, Garuda statue) is modelled by eye from photographs on Wikimedia Commons. Heights are estimates, not measurements.
- **The inside** follows written descriptions, because photography is not allowed there. The sreekovil murals and the nalambalam details are simplified.
- **Changed for play:** the courtyard is wider than the real one and the inner temple is drawn 1.2 times larger, to give a longer round of about 210 m. The roofs over the walking path disappear once you are inside, so the temple stays in view. The East Nada shops are invented.

Map data © OpenStreetMap contributors (ODbL). 3D library: three.js (MIT). Font: Baloo Chettan 2 (OFL). No photographs are included.
