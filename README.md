# elijah-ascent

Elijah's Ascent — a 16-bit-style browser platformer, built with Normandy.

Vanilla JavaScript ES modules, HTML and CSS: nothing to install and nothing to build.

## Play

Serve the repository root from any static file server and open `index.html`:

```sh
python3 -m http.server 8173 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8173/index.html>. The game draws at 256×224, scaled by the largest whole
number that fits the window.

| Action | Keys |
| --- | --- |
| Move | Arrows or W A S D |
| Jump | Z or J |
| Fire | X or K |
| Previous / next weapon | Q / E |
| Start or pause | Enter |
| Back | Escape |
| Mute | M |

## Boot into a scene

- `index.html?scene=<id>` opens a scene directly: `title`, `stage-select`, `stage`, `power-received`
  or `heaven`. An id nobody registered shows `UNKNOWN SCENE: <id>`.
- `index.html?stage=<stageId>` opens the `stage` scene on that stage; an id no stage has shows
  `UNKNOWN STAGE: <id>`.
- `index.html?stage=test` opens the five-room test stage, played by Elijah: arrows move, Z jumps
  (tap for a hop, hold for a full jump), X fires a Light Bolt and holding it charges a bigger one, up
  and down climb ladders, Z lets go of one. Through the chamber gate in room 3 waits Testiel, a grey
  placeholder angel that hops and fires a slow orb; beat it to see the angel's defeat and the
  power-received screen, which grants nothing for Testiel.
- `index.html?stage=test&powers=all` lends Elijah every power for that visit, without recording any:
  Q and E switch, Enter pauses on the weapon menu, and the training dummy on room 0's middle floor
  floats up what each hit would deal Kerubiel, Seraphiel and Gabriel, a weakness in gold.
- `index.html?stage=gabriel` opens The Herald's Tower, Gabriel's trial: twelve rooms climbing from
  the bells at the tower's foot to the chamber gate under the stars, with its checkpoint in the room-5
  belfry. Gabriel grants Trumpet Call; add `&powers=all` to try Living Coal, his weakness, on him.
  `test/stages/gabriel-route.js` writes out a route through every room, and the tests play it.
- `index.html?scene=jukebox` lists every song, jingle and sound effect: up and down choose, Z plays
  and X stops.

## Sound

Nothing plays until the first key press or click. M mutes and unmutes everything.

Songs are data in `src/audio/songs/`, registered in its `index.js`. Each channel names a wave
(`pulse12`, `pulse25`, `pulse50`, `triangle`, `sawtooth` or `noise`) and its notes as text:
`C4:8` is an eighth-note C in octave 4, `G#3:4.` a dotted quarter, `r:4` a rest, `k`, `s` and `h`
kick, snare and hat, and a trailing `~` ties a note into the next one of the same pitch. Durations
are 1, 2, 4, 8 and 16; songs are in 4/4 and loop from `loopFromBar`.

## Stages

A stage is data in `src/stages/<id>/`, registered by id in `src/stages/index.js`. Each room is 14 rows
of 16 characters per screen (`widthInScreens`, default 1): `.` empty, `#` solid, `=` one-way
platform, `H` ladder, `^` spikes, `~` pit of light, `G` chamber gate. `tileTypes` adds characters,
each naming a tileset frame and one of those behaviours. `exits` name the next room by side (`left`,
`right`, `up`, `down`). `start` and `checkpoint` are `{ room, x, y }` in tiles; `spawns` place
`enemyTypes` by tile, each type a function of `{ x, y, spawn }` in pixels returning an entity. The
stage also names its `tileset`, `song` and optional `backdrop.draw(screen, camera)`, and its `angel`.

## Angels

A stage's `angel` is data too: its `id`, `name`, `title`, `sheet`, the `power` it grants,
`maximumHealth`, its `patterns`, `choosePattern(angel, world)` and `weaknessReaction`
(`{ pattern, durationTicks }`). Exactly one pattern runs at a time. Each pattern is
`{ enter(angel, world), update(angel, world) }`: `update` returns `null` to carry on, another
pattern's id to switch to it, or `CHOOSE` (from `src/angels/angel.js`) to end and let
`choosePattern` pick. Patterns set the angel's `vx`, `vy`, `facing` and `frame`, keep their own state
in `angel.memory`, read `angel.patternSteps` and draw chance from `angel.random`, which is seeded.
An optional `introPose` names the frame the angel strikes in its introduction.

## Test

```sh
node --test
```

Node 20 or newer. The timestep, input, sprite sheets, scenes, progress, note parser, music
schedule, tile collision, room transitions, the stage scene, Elijah's movement, charge, hurt and
bolts, the weakness table, weapon energy and weapon cycling, the angels' pattern machine, the
chamber and the power-received screen are pure modules tested without a browser.

## Layout

- `src/engine/` — loop, screen and scaling, input, scenes, sprite sheets, pixel font, progress.
- `src/audio/` — note parser, schedule, chip synthesiser, effects, the `audio` player and the songs.
- `src/screens/` — the screens; `placeholder-title.js` stands in for the title screen.
- `src/world/` — tile maps, collision, camera and rooms, entities and enemies, the HUD and the
  `stage` scene.
- `src/player/` — Elijah: his movement, charge, hurt, the Light Bolt and his sprite sheet.
- `src/combat/` — the weakness table, weapon energy and cycling, the three powers and the pause menu.
- `src/angels/` — the angel and its patterns, the chamber's introduction, battle and defeat, the
  angel's health bar and the power-received screen.
- `src/stages/` — the stage definitions; `test/` is the test stage.
- `test/` mirrors `src/`.

Sprite sheets are data: a palette, a frame size and one string per pixel row, `"."` transparent and
`"1"`–`"f"` indexing the palette. Give a sheet a `name` so a malformed frame is reported by it.
