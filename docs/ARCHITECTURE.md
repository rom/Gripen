# Architecture

One Go program serves a browser game. The server knows nothing about flying: it
delivers files, a few starting values and the top 10. Everything else happens in
the browser.

```
browser                                    gripen (one static file)
┌──────────────────────────────┐           ┌───────────────────────────┐
│ ui/     menus, HUD overlays  │  files    │ embedded client           │
│ game/   flight, battle, films│◄──────────│ /api/config  start values │
│ gfx/    models, world, light │           │ /api/sortie  score token  │
│ core/   input, sound, texts  │◄─────────►│ /api/scores  top 10       │
└──────────────────────────────┘   JSON    │ /healthz                  │
                                           └───────────────────────────┘
```

## Server

| Package | Task |
|---|---|
| `cmd/gripen` | start-up order: configuration, sockets, certificates, sandbox, serve, shut down |
| `internal/config` | options from file, environment and flags, with validation |
| `internal/server` | routes, headers, rate limits, tokens, certificate reload |
| `internal/scores` | the list in memory, written to a temporary file and renamed |
| `internal/sandbox` | Landlock, seccomp, capabilities; only on Linux |
| `web` | the client, embedded in the program |

The one dependency is `golang.org/x/sys`.

`POST /api/scores` takes `{name, score, difficulty, country, campaign, level,
token}` and answers `{rank, entries}`. `GET /api/scores?difficulty=normal` (or
`all`) returns `{entries}`. The arcade launcher uses the same two.

## Client

Plain ES modules with no build step: what is in `web/` is what the browser runs.
`make dev` serves it from disk. The only library is three.js.

| Folder | Content |
|---|---|
| `core/` | `settings` (stored choices, server defaults, progress), `i18n`, `input` (keys, mouse, gamepad, touch), `audio` (effects, music, recorded speech) |
| `gfx/` | `airframes`, `aircraft` and `livery` (every aircraft and its paint), `cockpit` and `displays`, `human`, `sets` (briefing room, radar aircraft cabin), `vehicles`, `ships`, `buildings`, `trees`, `flags`, `fx`, `trails`, `world` (terrain, sea, sky, roads, towns), `common` |
| `game/` | `custom` (free flight, instant action and editor missions), `game` (one mission), `flight`, `battle`, `air` (aircraft, missiles, bombs), `pilot` (the computer's pilots), `units`, `arms` (weapons, stations, loads), `missions`, `hud`, `radio` (every spoken line), `film`, `stage` (renderer and picture grading) |
| `ui/` | `screens`, `hudui`, `help`, `backdrop` (the apron behind the menu and the hangar), `dom` |

`main.js` holds the `app` object: which screen is shown, the change between
menu, briefing, flight and debriefing, the demo, and the frame loop.

### One frame

1. `Input` turns whatever device is in use into the same few axes and actions.
2. `flight.js` flies: lift, drag, thrust, stall, landing gear, damage. With the mouse,
   `steer` works out the stick that takes the nose to the circle.
3. `Battle.step` moves units, shells, bombs and missiles, works out who sees
   whom, decides who shoots, and checks the objectives. It reports what happens as events.
4. `Game.event` turns events into radio calls, sounds, camera shake and text.
5. `Stage.render` draws the world, then the cockpit with a camera of its own,
   so that near and far never compete for depth precision. A bloom pass and one
   grading pass follow: tone mapping, night vision, vignette, grain, damage.

`battle.js` and `flight.js` never touch the screen's size or frame rate, which
is why the demo pilot can fly whole missions faster than real time in the tests.

### Quality

`QUALITY` in `stage.js` lists the levels: resolution, shadows, terrain density,
number of trees, clouds and particles. `auto` starts from what the device
reports and lowers the resolution if frames take too long. Low skips the
post-processing altogether.

### People

The characters are MakeHuman bodies reduced to a game skeleton by
`tools/build_humans.py`, with face shapes for talking, blinking and expression.
`human.js` dresses them (flight suit, helmet, vest, boots) and moves them:
actions such as `run`, `radio`, `salute` and `wave` are written as poses over
time and blended.

### Who sees what

A unit is on your map when somebody on your side sees it: your own radar or
infrared sensor, a wingman, a controller on the ground, or a radar aircraft on
the datalink. `Battle` works that out several times a second and remembers the
source, so a Meteor can be fired at a target that only the GlobalEye sees.
Hills hide targets, and a radar that sends can be heard.

### Sound

`audio.js` makes music and effects with the Web Audio API. Each campaign has
its own style, and tempo, key and arrangement follow from the level, so every
mission has its own piece. The music gets busier when the fight does.

Speech is recorded: `web/assets/voice/{en,sv,uk}` holds one short MP3 for each line
in `radio.js`. `tools/voices.py` reads the lines, speaks them with Piper voices,
adds the sound of a radio and writes the index. `tools/voices.lock.json` pins the
voices by checksum. Run it again after changing a line.

### Axes

x is east, z is south, y is up, in metres. The map is 24 km square with its
centre at 0, 0. Heading 0 is north and 90 is east. Models look along +z.

## Mission format

Missions are data in `web/js/game/missions.js`:

```js
L.push(M('finland', 2, ['The road to Vyborg', 'Vägen från Viborg', 'Дорога з Виборга'],      // name
  ['A tank battalion rolls west …', 'En stridsvagnsbataljon …', 'Танковий батальйон …'],  // briefing
  { sky: 'partly', load: 'tank', start: { at: [-6000, 5000], to: 'cross', alt: 1100 },
    units: [ … ], goals: [ … ], wings: [ … ] }))
```

The helpers at the top of the file build the parts. Every text is a list:
English, Swedish and Ukrainian.

| Units | |
|---|---|
| `e(type, count, tag, place, options)` | enemies |
| `f(type, count, tag, place, options)` | your own side |
| `wing(type, slot)` | somebody who flies with you |
| `aew(type, place)`, `gas(place)` | a radar aircraft, a tanker |
| `road(…)`, `train(…)` | a column on a road, a train on the railway |

| Goals | |
|---|---|
| `kill(tag, text)` | destroy the units with this tag, or a share of them |
| `guard(tag, min, text)` | at least `min` of them must survive |
| `stop(tag, max, text)` | the mission is lost when `max` of them get through |
| `hold(seconds, text)` | hold out this long |
| `ident(tag, count, text)` | fly close enough to identify them |
| `jam(tag, seconds, text)` | keep these radars blind for so long, with the Arexis pod |
| `reach`, `fuel`, `land` | fly somewhere, refuel, land |

A type is a name from `units.js`, or a list to take turns from. A place is
`[x, z]` or a name that `place` in `world.js` knows. The comment at the top of
`missions.js` lists the rest. To try a mission without earning it, run with
`-unlock-all`.

### Missions outside the campaigns

`custom.js` turns the choices for free flight and instant action, and the plans from
the editor, into the same kind of mission data, marked with `own`. `main.js` keeps
such missions away from medals, progress and the top 10.

A plan is small JSON: place, seed, weather, load, start and up to 40 groups of units.
`cleanPlan` checks every field and is the only way in, so a mission from a stranger
can contain nothing but known units, numbers within limits and plain text. The editor
(`ui/create.js`) draws the chart from `World.plan`, which computes the same layout and
heights as the real landscape without drawing anything.

## Languages

`web/i18n/en.json`, `sv.json` and `uk.json` hold the interface. Mission texts, unit
names, radio lines and help are lists next to the content they belong to, in the
order of `LANGS` in `web/js/core/i18n.js`. A Go test checks that the files have
the same keys and that every key in the code exists. The browser test checks the
lists and that every radio line has a recording in every language.

Saira has no Cyrillic letters. `app.css` fills that gap in the same family names
with Exo 2 and Roboto Condensed, and `loadLang` fetches them before a canvas
is drawn.

To add a language: a file in `web/i18n`, one more text in every list, a voice set
in `tools/voices.py`, the code in `LANGS`, `config.go` and `client_test.go`, and a
flag in `flags.js`.

## Tests

```bash
make test
```

runs the Go tests: configuration, scores, server, sandbox, languages and
references between client files.

```bash
make browser-test
```

starts the real program and drives a browser through the menus in all
languages, the mission editor, two phone sizes, missions with the demo pilot, and
the high score list. It needs Node with Playwright.
