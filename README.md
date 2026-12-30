# Trainings you play

Short 3D games that teach one useful thing about work. Each one asks a few questions first, then becomes a story about the player's kind of job.

**To play:** open https://shoffmarquez.github.io/smart-mystery-room/ and choose a training. It works on a computer, a phone and a Meta Quest (choose Play in VR in the Quest browser).

## Training 1: SMART objectives

The last one in the office has to finish a guide for the team, "How to Be SMART", before the party starts. The door only opens for smart objectives. Five puzzles turn a vague goal into one a team could deliver. To get out, the player writes one for their own job.

The player answers five questions. The first two pick the scenario:

| Job | Scenarios |
|---|---|
| Executives | `growth` (growing company), `hotels` (hotel group), `shops` (retail chain) |
| Operations | `warehouse`, `factory`, `clinic`, `building` |
| Service teams | `restaurant`, `reception` (front desk), `support` (customer support) |

The other three tailor it: what the team wants to improve sets the examples at the door, experience with objectives sets how much help the puzzles give, and the team's name goes on the finished guide. The answers stay on the player's device.

To send people straight to one scenario, add its name to the link, such as https://shoffmarquez.github.io/smart-mystery-room/smart-objectives/?case=factory

The companies and figures in the scenarios are invented.

## Training 2: Fire extinguishers

Six small fires in a practice hall. For each one the player works out the class of fire, picks one of six extinguishers from the rack, then does PASS by hand: pull the pin, aim at the base, squeeze, sweep. The wrong extinguisher does nothing or makes it worse, and the game explains why. One fire, a leaking gas cylinder, should be left alone. Two questions first: where the player works (sets the stories) and how much practice they have had (sets how much help they get).

It is practice, not a certificate, and does not replace hands-on training.

**The rules are for the UAE.** Everything that depends on the country is in `trainings/fire-extinguisher/uae.js`: classes, extinguishers, colours, emergency number and advice. For another country, copy that file, change it, and name it in `trainings/menu.json`. The hall has room for five classes, six extinguishers and six fires. `node build.mjs` fights every fire with every extinguisher and stops if a label and a result disagree.

**Have a UAE fire safety professional check it before it is used as official training.** What the sources do and don't show:

- The classes (A solids, B liquids and gases, C live electrical, D metals, K cooking oil) come from excerpts of copies of the UAE Fire and Life Safety Code, chapter 4, 2017 and 2018. The official Civil Defence site could not be reached, so the current edition was not checked.
- The coloured bands are common on extinguishers sold in the UAE. No confirmation was found in the Code, and the game says the label decides, not the colour.
- Some suppliers in the UAE use European letters, where C is gas and F is cooking oil. The game warns about this.

## Change or add a scenario

Each scenario is one file in `trainings/smart-objectives/cases/`. It holds the story, clues, choices, reasons, posters and colours. The posters are drawn from the same file, so they can't disagree with the puzzle.

1. Copy the closest file and give it a new name and `id`.
2. In every list of choices, an entry with only its text is the right answer. The others carry the reason they are wrong.
3. Add an answer that opens it to `trainings/smart-objectives/questions.js`.
4. Run `node build.mjs`. It plays every scenario first and stops with a message if one can't be solved, a wrong answer has no reason, or a text is too long.

`lines.js` holds the wording all scenarios share.

## Add a training

Give it a folder in `trainings/` and an entry in `trainings/menu.json`, which is what the menu page shows. A training that uses the same five locks needs only new content. A different kind of game needs its own code, as the fire training does (`"engine": "fire"` in the menu file). The page style, panels, VR, sound and drawing are shared.

## What is where

| File | What it holds |
|---|---|
| `trainings/` | The menu, and the questions, wording and scenarios of each training |
| `content.blood`, `game.blood` | Puzzle shape and rules, walking, camera |
| `drill.blood`, `hall.blood` | The fire training: its rules, and the hall, extinguishers and burning objects |
| `web/fire/` | The fire training: page, posters, safety signs, flames and spray, controls |
| `coach.blood` | The checks on the player's own objective |
| `scene.blood` | The room's 3D shapes, and the furniture for each kind of workplace |
| `api.blood` | The functions the page calls |
| `game_tests.blood`, `drill_tests.blood`, `check.mjs`, `check-fire.mjs` | Automatic tests of the rules, of every scenario, and of every fire with every extinguisher |
| `web/shell.js`, `web/device.js` | What every training's page shares: the log window, VR notes, and settings for each kind of device |
| `web/ask.js`, `web/story.js` | The opening questions, and turning the answers into a scenario |
| `web/menu.html`, `web/hall.jpg` | The page that lists the trainings, and its blurred backdrop |
| `web/pictures.js` | Everything printed: posters, screen, rug, view from the window |
| `web/render.js`, `web/shaders.js` | Light, reflections, glass and materials |
| `web/plain.js` | The simpler drawing that iPhones need |
| `web/vr.js`, `web/board.js`, `web/hands.js` | VR: headset, the floating panel, the cartoon gloves |
| `web/sound.js` | Sound effects and music, all generated, no audio files |
| `web/log.js` | The log of steps and errors, kept in the browser. Save or copy it with the Log button |
| `web/main.js`, `web/index.html`, `web/style.css` | Page, panels and controls. `web/style.css` holds the look every training shares |

## Build and test

Needs Blood 0.0.28 in `~/.blood` and wasi-sdk in `~/.blood-tools`.

    blood test --engine vm
    node build.mjs

The build writes `docs/index.html` (the menu) and one `index.html` per training. Blood is early pre-alpha, and a later version may not compile this code without changes. The finished pages keep working either way.

## Where the fire training's facts come from

- UAE Fire and Life Safety Code, chapter 4, copies seen as excerpts: https://www.scribd.com/document/1106493441, https://www.scribd.com/document/373596164, https://www.scribd.com/document/362660557
- Emergency number 997: https://u.ae (Handling emergencies)
- PASS and when to fight a fire: https://www.osha.gov (portable extinguishers eTool), https://www.nfpa.org, https://www.usfa.fema.gov
- Extinguisher types and colours: https://www.thefpa.co.uk

## Where the true stories come from

- SMART and "assignable": https://www.projectsmart.co.uk/brief-history-of-smart-goals.php
- Mars Climate Orbiter: https://spectrum.ieee.org/why-the-mars-probe-went-off-course
- Quitter's Day (the exact date moves each year): https://www.bikeradar.com/news/strava-2020-quitters-day
- Babylonian promises (popular history, dates are approximate): https://www.history.com/articles/the-history-of-new-years-resolutions
- Sydney Opera House: https://nma.gov.au/defining-moments/resources/sydney-opera-house
