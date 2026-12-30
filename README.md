# The Last Objective of the Year

A 3D mystery room that teaches SMART objectives. It's New Year's Eve, the party is upstairs, and the last one in the office still has to finish a gift for the team: a guide called "How to Be SMART". Five puzzles turn "Improve customer support" into an objective a team could deliver. To get out, the player writes one for their own job.

**To play:** open https://shoffmarquez.github.io/smart-mystery-room/ in a current browser. The game is one file, `docs/index.html`, so you can also download it and open it. Without internet it falls back to plainer lettering.

**To play in VR:** open that link in the Meta Quest browser and choose Play in VR. Opened as a downloaded file on a Quest 3, VR was refused.

## What is where

| File | What it holds |
|---|---|
| `content.blood` | All the wording, answers, hints and feedback. Change the scenario here. |
| `coach.blood` | The checks on the player's own objective |
| `game.blood` | Puzzle rules, walking, camera |
| `scene.blood` | The room's 3D shapes |
| `api.blood` | The functions the page calls |
| `game_tests.blood` | Automatic tests |
| `web/render.js`, `web/shaders.js` | Light, reflections, glass and materials |
| `web/sound.js` | Sound effects and the music, all generated, no audio files |
| `web/log.js` | The log of VR steps and errors, kept in the browser. Save or copy it with the Log button |
| `web/vr.js`, `web/board.js` | VR: headset, controllers, and the panel that floats in the room |
| `web/hands.js` | The cartoon gloves seen in VR: their shape, colours, outline, finger poses and tracking |
| `web/pictures.js` | Everything printed: posters, screen, rug, view from the window |
| `web/main.js`, `web/index.html`, `web/style.css` | Page, panels and controls |

The posters in `web/pictures.js` repeat some clues from `content.blood`, so change both together.

The game lowers its own resolution and then its effects on slower machines.

## Build and test

Needs Blood 0.0.28 in `~/.blood` and wasi-sdk in `~/.blood-tools`.

    blood test --engine vm
    node build.mjs

Blood is early pre-alpha, and a later version may not compile this code without changes. The finished `docs/index.html` keeps working either way.

## Where the true stories come from

- SMART and "assignable": https://www.projectsmart.co.uk/brief-history-of-smart-goals.php
- Mars Climate Orbiter: https://spectrum.ieee.org/why-the-mars-probe-went-off-course
- Quitter's Day (the exact date moves each year): https://www.bikeradar.com/news/strava-2020-quitters-day
- Babylonian promises (popular history, dates are approximate): https://www.history.com/articles/the-history-of-new-years-resolutions
- Sydney Opera House: https://nma.gov.au/defining-moments/resources/sydney-opera-house
