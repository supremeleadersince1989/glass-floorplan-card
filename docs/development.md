# Development

← [Back to the README](../README.md)

## Try it without Home Assistant

The `demo/` folder contains a made-up flat with simulated devices, and nothing is switched for real.

```bash
python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/demo/        (?floors=1, ?lang=de, ?scene=day|off|playing|cold, ?open=kitchen, ?labels=name|both, ?height=600|70vh, ?width=80%, ?rows=8, ?edit=1, ?blank=1, ?reset=1)
#      http://127.0.0.1:8765/demo/phone.html
```

`?floors=1` adds a basement and an upper floor with the floor slider. A tap on the kitchen, living room or office opens that room's view in the pop-up (the demo draws a few stand-in cards in `demo/cards.js`). Use **Edit floor plan** in the demo sidebar to try the editor ([`demo/sketch-example.png`](../demo/sketch-example.png) is a sketch to practise with).

## Build

No build tools besides Python 3 are needed.

```bash
python3 tools/build.py          # src/*.js → dist/glass-floorplan-card.js (+ syntax check on macOS), skills/floorplan-setup → dist/floorplan-setup-skill.zip
python3 tools/build.py 0.2.0    # with a version
```

| File | Content |
|---|---|
| `src/01-util.js` … `03-icons.js` | helpers, texts (en/de), glass icons |
| `src/04-model.js` | config → geometry, devices, automatic tile layout, room graph |
| `src/05-styles.js` | all styles (everything scales with `--u`) |
| `src/06-card.js` | card: build, stage, markers, room tints, tiles, Home card |
| `src/07-popup.js` … `12-mobile.js` | device pop-ups and controls, climate, covers, other devices, vacuum, phone layout |
| `src/13-departures.js`, `14-transit.js` | departures board and live map (kept from older versions, not shown since 0.5.0) |
| `src/15-openings.js` | window and door contacts on the plan |
| `src/16-floors.js` | floors and the floor slider with its miniatures |
| `src/17-viewpop.js` | a room's dashboard view in the pop-up |
| `src/18-autoreload.js` | reloads open dashboards after an update of the card |
| `src/20-…28-editor*.js` | floor plan editor, example home, room detection, card editor for Home Assistant, import, actions and own tiles, floors |
| `skills/floorplan-setup/` | the Claude skill (packed into `dist/floorplan-setup-skill.zip` by the build) |
| `demo/` | demo page with simulated `hass` and stand-in cards for the room views |

