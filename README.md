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
- `index.html?stage=<stageId>` opens the `stage` scene on that stage.

## Test

```sh
node --test
```

Node 20 or newer. The timestep, input, sprite sheets, scenes and progress are pure modules tested
without a browser.

## Layout

- `src/engine/` — loop, screen and scaling, input, scenes, sprite sheets, pixel font, progress.
- `src/screens/` — the screens; `placeholder-title.js` stands in for the title screen.
- `test/` mirrors `src/`.

Sprite sheets are data: a palette, a frame size and one string per pixel row, `"."` transparent and
`"1"`–`"f"` indexing the palette. Give a sheet a `name` so a malformed frame is reported by it.
