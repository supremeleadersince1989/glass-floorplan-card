# Configuration

← [Back to the README](../README.md)

Everything can be set in the floor plan editor. This page walks through it and is the reference for the YAML it writes.

## The editor step by step

1. Create a dashboard view of type **Panel** (best) or **Sections**, then add the card *Glass Floorplan Card*. It starts empty.
2. In the card editor, click **Open floor plan editor**. It shows your card live, at the size of your screen (switch between *Laptop* and *Phone* at the top). Tapping a lamp there opens its settings instead of switching it.
3. **Template**: pick one of three ways – load a picture of your floor plan (**1 · Scale**: measure one wall, **2 · Rooms**: **Find rooms automatically** or trace them), import a file from the [Claude skill](claude-skill.md), or start with one room per Home Assistant area. **Next** at the bottom of every step leads on. **Start over** (bottom left) empties everything. The editor opens again the way you left it. A template picture only shows once you choose it, and it stays in this browser.
4. **Rooms**: rooms named like an area are linked by themselves (on import and when you type a name, also across languages: *Living* ↔ *Wohnzimmer*); drag any other area onto its room. A linked room takes the area's name – rename it as you like, linking again names it again. **Link to the room's view** picks the dashboard view a tap on the room opens (see [Room views](#room-views)). Without a template, drag a room to move it and draw new ones on free space. While you build the plan (template, rooms, furniture, windows) devices stay hidden.
5. **Furniture**, **Windows & doors**: optional. A lamp's light stays in its room and only falls through its doors into the next room and through its windows and the front door to the outside. *Add typical furniture* fills empty rooms by their kind (bed, sofa and TV, kitchen, bath …). Tap a window to pick its **contact** – see [Window and door contacts](#window-and-door-contacts). Tap a door and switch on **Front door** to make it your entrance with its smart lock – see [Front door and smart lock](#front-door-and-smart-lock).
6. **Devices**: every linked area's devices are in their room already (once – what you remove stays away; lamps and the TV where a floor plan file says). Drag to move, tap for settings, drag more from the list. Under *More entities* any other entity can be added to the plan (search, by area or label). The front door's lock, door sensor, opener and doorbell are set on the front door itself (tap the door under **Windows & doors**) or under **Tiles**.
   A lamp's settings choose its **Light**: a round *Glow*, 1–3 light cones (spots) or a **Light strip** – a narrow beam whose length and direction you set: drag either end of it on the plan (the other end stays), type the length and angle, or turn it by 45° with **R** (Shift + R back).
   In a device's settings, **Actions** sets what tapping, holding and double tapping do – the same choices as everywhere in Home Assistant (toggle, more info, open a dashboard page or website, perform any action …). Inside Home Assistant this is Home Assistant's own action editor. *Default* keeps the card's own behaviour.
7. **Tiles**: weather, inside climate, front door – and **your own tiles**: a few values of your choice (the first one large, e.g. power now + energy today), **buttons** like the ones on the plan (each switches a device of your choice or runs its own action, e.g. *open a dashboard page*; a larger tile holds more buttons) or **any Home Assistant card** (camera, graph, thermostat, a card from HACS …) in a glass frame. They find a free corner of the plan like the others; drag them to place them yourself.
   The **Home card** (the overview with *Mode* and *All off*) sits beside the plan on the side opposite the floor slider, in the slider's glass, as only its two buttons: exactly the slider's size, with its words as large as the slider's – a column with the buttons stacked when the slider is on the left or right, a row with the buttons side by side when the slider is above or below the plan (on a phone always a row – below the tiles, or above the plan when the slider is below it). It leaves out what does not fit and can be hidden. Put it into the plan (*Place → In the plan*, or drag it) to have it in a free corner as before, in three sizes – *normal*, *small* (round buttons beside the state), *smaller* (without the strip as well). Laptop and phone are arranged separately (*Arranging for* at the top of the list).
8. **Floors** (several storeys): click **Add floor** above the plan (or under **Settings**) – the plan you have becomes the ground floor. The floors show above the plan (the top floor first): pick one and draw its rooms, windows, doors and devices with the same steps. **Start over** then only empties the floor shown. In **Settings** rename a floor, set its short label on the slider, move it up or down, delete it, choose which floor is shown first, what the slider's labels show and how smaller floors line up.
9. **Settings** also holds the background and the layout. The card speaks the language of your Home Assistant profile (English or German).
10. Click **Done**, then **Save**.

## Room views

Give a room a **link** and a tap on its free space opens that place:

- **A dashboard view** (`/lovelace/kitchen`, `/dashboard-rooms/kitchen`): its cards open in the card's own glass pop-up, centred on the screen and above everything on it (Home Assistant's header and sidebar too) – sections, masonry or panel views, at most 90 % of the screen, scrolling when the view is taller. A tap on another linked room while it is open replaces it. The arrow in the pop-up's header goes to the whole view, the cross closes it. On a phone it is a sheet from below. The cards look as in the view itself: Home Assistant's fonts and colours, the view's own `theme` if it has one. The pop-up opens once its cards are drawn, at its final size; the card loads the linked views' cards ahead, a few seconds after it is shown. A view made by a strategy (for example an auto-generated area view) is opened directly instead.
- **A web address** (`https://…`): opens in a new tab.
- **No link**: a tap on the room does nothing. Lamps and other devices on the plan keep their own tap, hold and double tap actions.

In the editor: **Rooms** → select a room → **Link to the room's view**. It lists the views of all your dashboards, grouped by dashboard; *Own address …* takes any dashboard path or web address. Without admin rights Home Assistant does not list the dashboards, so it is a text field. In YAML: `link:` on the room (see [YAML](#yaml)).

## Window and door contacts

A window or door contact shows **on its window**, not as a button: when the window is open, its sash glows orange and swings into the room (a wide window as two sashes, the front door wide open and its frame orange too). A tilted window shows its sash a little inside, parallel to the frame. The window line itself keeps showing the shutter: bright when open, a dark slat when closed. Tap the window for the contact's details.

- **Automatic**: a `binary_sensor` with the device class `window`, `door`, `garage_door` or `opening`, or a handle sensor that reports `open` / `tilted` / `closed`, sits on the drawn window (or front door) nearest to it in its room. A door contact prefers the front door, a window contact a window. When the editor places the devices of your areas, it puts contacts straight onto a free window of their room.
- **By hand**: in the editor, tap a window and choose its *Contact*, or drag a contact onto another window. In a device's settings, *Assign to window / door* is *Automatic*, *On* (any entity, e.g. a sensor without a device class, onto the nearest window) or *Off* (a normal round button). In YAML that is `opening: true` / `opening: false`.
- A contact in a room without a drawn window stays a button. Draw the window under **Windows & doors** and it moves there.
- **Devices that open something** can show there too (*On*): a door opener (button) swings the door open in green for a minute after it was pressed, a lock while it reports *open*, a switch (e.g. a window drive) while it is on. Like contacts they show only there, without a round button.

## Front door and smart lock

Any door on the plan can be the front door. In the editor: **Windows & doors** → **Door** → click on a wall to add a door (also by tapping on a phone or tablet) → tap the door → switch on **Front door**. Switching it on for another door moves the front door there; the old one stays a normal door.

The front door then takes its devices, all optional:

- **Smart lock**: any `lock` entity – a **Nuki added via Matter**, the Nuki integration or another brand. If Home Assistant has only one lock, it is taken right away. The lock shows as a small disc in the middle of the door: white when locked, orange when unlocked, green while the door is unlatched (`open`), red when jammed. A tap on the door opens the front door pop-up with the lock's state, a **Lock / Unlock** button (unlocking needs a second tap) and **Slide to open**, if the lock can unlatch (the lock's *open* feature, which a Nuki via Matter reports when unbolting is on).
- **Door sensor**: a `binary_sensor` of class `door`. By default the lock's own one: a Nuki with its door sensor reports the door state over Matter as a door sensor on the lock's device. The door swings open on the plan while it reports open.
- **Door opener**: a buzzer, button, switch or script. With one, *Slide to open* uses it instead of the lock.
- **Doorbell**: an `event` or a `binary_sensor`.

```yaml
entrance: [1180, 450, 1180, 530]          # the front door: a door on any wall
door:
  lock: lock.front_door                   # Nuki via Matter (or any lock)
  contact: binary_sensor.front_door_door  # optional – default: the lock's own door sensor
  open: button.front_door_buzzer          # optional door opener
  doorbell: event.front_door_doorbell     # optional
```

A lock under `open:` (as before 0.20.0) still works and counts as the lock.

## Size

By default the card fills the visible height of the screen below the header and draws the plan as large as fits (`fit: screen`); `fit: width` makes it only as high as the plan needs at the card's width.

You can also give the card a **fixed size**, and everything in it – plan, floor slider, tiles, Home card – scales to fit:

- **Sections view**: set the card's rows (and columns) in the dashboard editor, tab *Layout*. The card fills exactly that box.
- **Any view**: `height:` (e.g. `600`, `70vh`) and `width:` (e.g. `900`, `80%`, centred). Numbers are pixels. In the floor plan editor: *Settings → Height → Fixed size*.

On a phone, a box too low for the plan, the tiles and the Home card scrolls inside the card.

```yaml
height: 600                # the card's height – the content scales to fit (also: fit: container with the rows of a sections view)
width: 80%                 # the card's width, centred
grid_options:              # set by the dashboard editor in a sections view
  rows: 10
  columns: 12
```

## Floors

A house with several storeys gets one card with a **floor slider** (set up in the floor plan editor, or in YAML): a large glass column on the left of the card, in the middle of its height, with one stop per floor – the top floor on top, each a miniature of that floor's plan whose rooms light up with their lamps, next to its label. On a phone it is a row above the plan. Tap a floor, drag the knob up or down, or use the arrow keys. Each viewer's choice is remembered in their browser. One floor is shown at a time.

```yaml
rooms: [...]               # the card's own plan – here the ground floor, drawn in the floor plan editor
entities: [...]
floors:                    # from the bottom up
  - name: Basement
    short: B               # label on the slider (default: the name's initials, e.g. "Upper floor" → UF)
    rooms: [...]
    windows: [...]
    doors: [...]
    entities: [...]
    entrance: null         # no front door down here
    door: null
  - name: Ground floor     # nothing but a name: the card's own plan
    short: GF
    default: true          # shown first (otherwise the first floor)
  - name: Upper floor
    short: UF
    rooms: [...]
    entities: [...]
```

| Floor option | Meaning |
|---|---|
| `name`, `short`, `id` | Name (tooltip), label on the slider, id for the remembered choice (default: from the name) |
| `default` | `true`: the floor a new viewer sees first |
| any card key | Replaces that key of the card on this floor – usually `rooms`, `windows`, `doors`, `entrance`, `entities`; also `door`, `vacuum`, `tiles`, `widgets` … (`null` removes it) |

- What a floor does not set comes from the card: weather, own tiles, departures and modes are the same on every floor.
- The floor plan editor draws every floor (see [step 8](#the-editor-step-by-step)). What a floor shares with the card's own plan, like the front door, it keeps sharing; a floor added in the editor starts with nothing of its own.
- All floors share one frame – the box around the rooms of every floor, drawn on top of each other – so the card keeps its size and the plan its scale when you switch floors. 
- `floor_labels` (a card key): what the miniatures show – `short` (default: the short label beside the miniature), `name` (only the floor's name under it) or `both`. In the editor: *Settings → Floors → Labels on the floor slider*.
- `floor_slider` (a card key): the side of the plan the floor slider with the miniatures sits on, always in the middle of that side – `left` (default), `right`, `top` or `bottom` (laptop and tablet). A phone has its own: `mobile: { floor_slider: bottom }` – `top` (default) or `bottom`; it applies wherever the phone layout is used (on a phone, or `layout: mobile`). With the slider above or below the plan, the plan and the tiles beside it share the rest of the card's height. In the editor: *Settings → Floors → Floor slider – laptop, tablet* and *Floor slider – phone*.
- `floor_align` (a card key, not a floor key): where a smaller floor sits in that frame – `top_left`, `top`, `top_right`, `left`, `center`, `right`, `bottom_left`, `bottom`, `bottom_right`. Not set: `center`; `none` keeps each floor where it is drawn. The corner is the plan's own (as drawn on a laptop): on a phone that turns the plan, it turns with it. In the editor: *Settings → Floors → Line up the floors* (the editor keeps drawing each floor where it is).
- The slider stays in the same place on every floor, beside the plan (it takes no room in it). Placed yourself, it is the small slider without miniatures, inside the plan: place it with `widgets: { floors: [x1, y1, x2, y2] }`, lay it down with `{ direction: horizontal }` or hide it with `false` (also under `mobile.widgets`).

## Modes

Give scenes or scripts the label **Dashboard mode** (or `Dashboard-Modus`) in Home Assistant. They appear under *Mode* with their name and icon. A leading number (`1 Evening`) only sets the order.

## Older options

Before 0.5.0 the card had a layer bar with layers for light, climate, covers, the vacuum and departures. Today the plan shows lights, media, the front door and climate together, and the room pop-up and the three dots in linked rooms are gone (0.14.0: a tap on a room opens its [view](#room-views)). Configurations from then still load:

- `layers:` is ignored, except for the extra `entities` listed in it, which still show on the plan.
- `vacuum:`, `departures:` and the widget positions of the layer bar (`widgets: { bar: … }`) are accepted but not shown.
- A room's `helpers:` (sliders of the old room pop-up) are not shown any more.

See the [changelog](../CHANGELOG.md) for what changed in each version.

## YAML

The editor writes everything for you. For reference, all coordinates are **centimetres**, with x to the right and y downwards. Rooms are stored edge to edge, and the card draws the wall gaps itself.

A **room is the list of its corner points** `points: [[x, y], …]`, in order around the room (clockwise or counter-clockwise, the start does not matter). Any shape with straight walls works – a rectangle has four corners, an L six, a T or a U eight, a room with a notch or a bay more. Walls run horizontally or vertically; a slanted wall between two points is drawn as a step. The glass tile, its frame, the room name, windows and doors on any of its walls, devices, the robot's routes and the tiles in the free space around it all follow the outline.

In the editor, select a room: drag a **corner** or a **wall** to change the shape (they snap to the other rooms' corners), double-click a wall to put a **new corner** there – then drag one half of the wall for a step, an L or a notch – and double-click a corner (or select it and press *Delete*) to **remove** it. *Shape* in the room's settings starts from a rectangle, an L, a T or a U and turns the shape by 90°.

```yaml
type: custom:glass-floorplan-card
rooms:
  - id: living
    name: Living room
    area: living_room     # Home Assistant area id (its devices are placed in this room)
    points: [[0, 320], [580, 320], [580, 660], [0, 660]]    # corners in order around the room
    label: bottom         # room name at the top (default) or bottom
    link: /lovelace/living-room   # a tap on the room's free space opens this view in a pop-up (a web address: in a new tab); the editor lists your dashboards' views
    furniture:
      - [70, 580, 290, 652, sofa]      # x1, y1, x2, y2, kind
      - [100, 430, 180, 520, round_table]
      - [330, 400, 490, 490, table, 45]  # a number after the kind: turned by 45° (clockwise, about its middle)
  - id: hallway
    name: Hall
    area: hallway
    points: [[580, 420], [1180, 420], [1180, 560], [580, 560]]
  - id: kitchen
    name: Kitchen
    points: [[0, 0], [250, 0], [250, 120], [400, 120], [400, 320], [0, 320]]   # L-shaped: six corners
windows: [[100, 660, 480, 660], [0, 400, 0, 600]]     # segments on walls
doors: [[580, 460, 580, 540]]                         # passages between rooms
entrance: [1180, 450, 1180, 530]                      # the front door (a door on any wall)
entities:
  - entity: light.living_room_ceiling
    at: [300, 470]        # position on the plan
    icon: chandelier      # glass symbol or mdi:… icon
    watt: 24              # rated power for the estimate
  - { entity: light.hallway_spot_1, at: [660, 490], icon: spot, beams: 3, kelvin: 3400 }
  - { entity: light.kitchen_counter, at: [170, 78], strip: 300 }                  # a light strip, 3 m long, lying
  - { entity: light.office_shelf, at: [812, 710], strip: 200, angle: 90 }         # … standing (turned by 90°)
  - { entity: light.living_room_ceiling_2, at: [300, 470], plan: false }   # glow + tile, no button
  - { entity: media_player.living_room_tv, at: [210, 392] }
  - { entity: climate.living_room, at: [250, 630] }
  - { entity: cover.living_room_left, at: [50, 500] }
  - { entity: binary_sensor.living_room_window, at: [15, 500] }   # a contact: shows on the nearest window of its room
  - entity: lock.front_door
    at: [1140, 490]
    tap_action: { action: toggle, confirmation: true }   # Home Assistant's action schema
    hold_action: { action: more-info }
door: { lock: lock.front_door, doorbell: event.front_door_doorbell, at: [1140, 490] }   # see Front door and smart lock
weather: weather.home      # default: first weather entity; false hides the tile
indoor: [sensor.kitchen_temperature]   # default: all placed climate entities; false hides the tile
tiles:                     # own tiles
  - id: energy
    name: Energy
    icon: bolt
    entities: [sensor.home_power, { entity: sensor.energy_today, name: Today }]   # the first one large
    tap_action: { action: navigate, navigation_path: /energy }
  - id: camera
    card: { type: picture-entity, entity: camera.front_door }   # any Home Assistant card
    size: [1, 2]           # width, height in tiles (a card: 2 high by default)
  - id: living
    name: Living room      # optional heading
    buttons:               # three per tile of width, one row per tile of height
      - light.living_room_ceiling
      - { entity: scene.movie_time, name: Movie, icon: tv }
      - { name: Energy, icon: bolt, tap_action: { action: navigate, navigation_path: /energy } }
    size: [1, 1]
modes_label: Dashboard mode
layout: auto               # auto: the phone layout on a phone (screen under 600 px on its short side), else the laptop layout | desktop | mobile
auto_reload: true          # after an update of the card, open dashboards reload themselves when idle; false on any card switches it off
fit: screen                # screen (fill the visible height, plan centred) | width – the plan scales with the space it is given | container (the box the dashboard gives it)
height: 600                # a fixed height (px or any CSS length, e.g. 70vh) – the content scales to fit; see Size
width: 80%                 # a fixed width (px or any CSS length), centred
room_labels: full          # what each room shows in its upper left corner: full (name and status line) | name (only the name) | none
home_card: true            # false hides the Home card on laptop and phone; widgets: { card: false } hides it in one view
door_tile: true            # false hides the front door tile (with Open door) on laptop and phone – a tap on the front door still opens its pop-up
background: card           # card (default): like your theme's other cards – background, rounded corners, rim, blur | false: none – the dashboard shows through (the former dark and glass are card)
widgets:                   # laptop: optional fixed positions of the tiles (normally automatic)
  card: { rect: [0, 660, 580, 900], size: small }     # the Home card in the plan: normal | small | mini; a bare [x1, y1, x2, y2] is fine too – { place: plan }: a free corner; not set: beside the plan, opposite the floor slider
  energy: [580, 660, 760, 900]                        # own tiles by their id
mobile:
  rotate: auto             # auto | 0 | 90 | -90
  widgets:                 # phone: its own places, in the turned plan (the editor sets them)
    card: { place: plan, size: mini }      # not set (default): a row below the tiles, or above the plan when the floor slider is below it | plan – a rect puts it into the plan as well
```

| Entity option | Meaning |
|---|---|
| `at` | Position in cm. Without `at`, the entity gets no button on the plan. |
| `room` | Room id. By default it is the room under the marker. |
| `name`, `icon` | Override the name and symbol. Symbols include `bulb`, `ceiling`, `chandelier`, `pendant`, `lamp`, `floorlamp`, `desklamp`, `strip`, `spot`, `wall`, `sprout`, `candle`, `plug`, `fan`, `lock`, `blinds`, `thermo` …, or any `mdi:` icon. |
| `watt`, `power` | Rated power (estimate × brightness) or a power sensor |
| `kelvin`, `color` | Display colour for lamps without colour information |
| `beams` | 1–6 light cones (spots) instead of a round glow |
| `strip` | A **light strip**: its length in cm (20–2000). It is drawn as a narrow beam through `at` (its middle) that glows in the lamp's colour and brightness, and its light falls in a band along it instead of a round glow. Walls, doors and windows, *All off* and the Home card count it like any lamp. |
| `angle` | A light strip's direction in degrees, clockwise: `0` lying (the default), `90` standing, `45` diagonal … |
| `reach` | Glow radius in cm |
| `plan: false` | No button on the plan (a lamp still lights its room) |
| `opening` | Window and door contacts: shown on the nearest window / front door of their room automatically. `true` puts any entity there (door opener, lock, switch …), `false` keeps it a round button. |
| `tap_action`, `hold_action`, `double_tap_action` | What tapping, holding and double tapping the button do, in [Home Assistant's action schema](https://www.home-assistant.io/dashboards/actions/): `toggle`, `more-info`, `navigate`, `url`, `perform-action`, `assist`, `fire-dom-event`, `none`, each with an optional `confirmation`. Without them: a tap switches lamps and switches, moves covers, runs scenes and opens Home Assistant's info dialog for everything else; holding opens the device's page. |

| Tile option | Meaning |
|---|---|
| `id` | Name for its position under `widgets` (the editor sets it) |
| `name`, `icon` | Title and symbol. Default: the first value's name and symbol. |
| `entities` | Values: entity ids or `{ entity, name }`. The first one is shown large. A tap opens its info dialog, holding its device page. |
| `buttons` | Buttons instead of values: entity ids or `{ entity, name, icon, tap_action, hold_action, double_tap_action }` – without an entity only the action. A tap switches the device like on the plan (lamps, switches, covers, scenes …, else its info), holding opens its device page. |
| `card` | Any Home Assistant card instead of values. It keeps its own look, without its background. |
| `size` | `[width, height]` in tiles |
| `tap_action`, `hold_action`, `double_tap_action` | As for entities |

Furniture kinds: `sofa armchair bed bed_single table round_table chair desk wardrobe shelf sideboard tv counter fridge bath shower toilet sink washer plant rug stairs block`. A `tv` piece glows while a media player in the room is on. A piece can be turned by any angle: a number after the kind (`[x1, y1, x2, y2, kind, 45]`, or `angle: 45` in the `{ rect, kind }` form). The rectangle is the unturned piece; it turns about its middle. In the editor, **R** (or the turn button next to a piece) turns it by 45°, **Shift + R** back.

