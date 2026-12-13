# Changelog

## 0.32.0

Nothing to change in your configuration.

**New**
- **Light strips**: a lamp can be a light strip now – drawn as a narrow beam of its real length and direction instead of a round button, glowing in its colour and as bright as it is set, and lighting a band along it instead of a round glow. Like every lamp its light stops at the walls and falls through doors and windows, a tap switches it, and *All off* and the Home card count it. In the editor: a lamp's settings → *Light* → *Light strip*, then drag either end of it on the plan to set its length and direction (or type them; **R** turns it by 45°). In YAML: `strip: 300` (length in cm) and `angle: 90` (degrees, clockwise; 0 is lying)

**Fixed**
- **Lamp buttons in their colour**: the round button of a lamp on the plan showed a warm yellow when on, whatever the lamp's colour – it shows the lamp's real colour now (a blue LED blue, a cool white cool), like its glow

## 0.31.2

Nothing to change in your configuration.

**Fixed**
- **All off switches off every light in the home**: with several floors, *All off* on the Home card only switched off the lamps of the floor shown, and stayed greyed out when those were all off while lamps on another floor were still on. It now switches off the lamps of every floor, and the Home card counts them all (*13 lights on*, power, the strip of lamps)

## 0.31.1

Only if you set `slide: false` under `door:` with 0.31.0: it does nothing any more – use `door_tile: false`.

**New**
- **Front door tile optional**: `door_tile: false` hides the front door tile with *Open door* on laptop and phone. The front door on the plan stays, and a tap on it still opens its pop-up with the lock and *Slide to open*. In the editor: *Tiles → Front door*

**Removed**
- `door: { slide: false }` from 0.31.0 – it hid only the slider; the whole tile goes now instead

## 0.31.0

Nothing to change in your configuration.

**New**
- **Front door slider optional**: `door: { slide: false }` hid *Slide to open* in the front door tile and pop-up (replaced in 0.31.1 by `door_tile: false`)

## 0.30.1

Nothing to change in your configuration. The card looks exactly as before.

**Faster**
- **Switching floors**: two to five times faster with many lamps on, on a laptop and on a phone, the most on a floor shown before. The soft light of every lamp is worked out once and kept, instead of again on every switch
- **Opening the dashboard**: the card is complete about a fifth sooner, and building it again (another view and back, a new window size) takes a third of the time
- **Updates from Home Assistant**: a new temperature, power reading or lamp state no longer makes the browser measure and lay out the whole card again; an update takes less than half the time
- **Less work in the background**: the card's styles are read once for all cards on the page, and texts that did not change are no longer written again

## 0.30.0

Nothing to change in your configuration.

**New**
- **Room labels optional**: `room_labels: name` shows only the room's name in its upper left corner, `room_labels: none` hides the label with the temperature and the lamps that are on altogether. `full` (the default) stays as before. In the editor: *Settings → Room labels*

**Changed**
- **Softer edges of lit rooms**: a room with lamps on no longer gets a bright frame in the lamps' colour around its glass tile. The frame is only a little warmer than an unlit room's, so the tiles' edges and corners no longer stand out against the light

## 0.29.4

Nothing to change in your configuration.

**Fixed**
- **No bright square corners around lit rooms**: with many lamps on, the light of a room ended sharply in the gap around its glass tile, as a bright band with square corners that stood out against the tile's round corners. The light now fades out softly across the gap and follows the tile's round corners. The same goes for the light that falls through a door into the next room and for the light outside the house along the other rooms' walls

## 0.29.3

Nothing to change in your configuration.

**Fixed**
- **No more crashes on tablets and phones**: the card (and with it the Home Assistant app or the browser tab) could crash at random times, most of all with many lamps. Each lamp's light was drawn by the browser as several large blurred masks, up to five times the card's size, again and again: with ten or more lamps that used up the memory of an iPad or a phone. The light is now drawn once per lamp on a few small canvases and only put together when a lamp changes. It looks the same, fades the same, and switching lamps is about three times faster
- **No constant redrawing**: the shimmer on "slide to open" of the front door ran forever and made the browser redraw the card 60 times a second, all day long on a wall tablet. It now shimmers twice, and again while the pointer is on it
- **Sturdier**: an unexpected state of a device no longer stops the card (the error is logged and the rest keeps working); the card no longer lays itself out in a loop when its own height changes its size; nothing keeps running while the card is on another view of the dashboard, and it catches up when it comes back

## 0.29.2

Nothing to change in your configuration.

**Changed**
- **Brighter light outside the house**: the light that falls through the windows and the front door out across the card is clearly brighter now. It stays soft at its sides, fades with the distance from the lamp and is gone at the card's corners

## 0.29.1

Nothing to change in your configuration.

**Fixed**
- **Soft light through doors and windows**: the light that falls through a door into the next room, or through a window out across the card, now has soft edges instead of sharp rays. A room with many lamps no longer throws a bright starburst into the room next door: lamps behind the same door or window share its light, so together they are only a little brighter than one
- **No bright strip beside a window**: a lamp close to a window no longer draws a bright strip along the outside of the wall that ended in a hard edge. Its light now spreads softly away from the window

## 0.29.0

Nothing to change in your configuration.

**Changed**
- **Light beams through the doors**: a lamp that is on now throws a beam of its light through each door of its room into the room behind it, on every floor. The beam is as wide as the door lets it through, seen from the lamp, lies in the next room's glass like that room's own light and gets dimmer with the distance from the lamp
- **Gone at the corners**: the light that falls through the windows and the front door out across the card now fades away completely towards the card's corners

## 0.28.0

Nothing to change in your configuration.

**Changed**
- **Light through the windows reaches the edge of the card**: the light that falls out of a room through its windows or the front door no longer stops close to the house. It goes on to the edges and corners of the whole card, getting dimmer all the way, and softly spreads to the sides. Inside the house nothing changes: walls still stop the light and only doors let it into the next room

## 0.27.0

Nothing to change in your configuration.

**Changed**
- **Walls stop the light**: the soft light around a lamp that is on no longer shines through walls into the rooms next to it or out of the house. It fills the lamp's own room and falls only through the room's doors into the room behind them and through its windows and the front door to the outside, as wide as the opening lets it through, seen from the lamp. A room without doors keeps its light to itself. The same goes for the blue light of a playing TV

## 0.26.0

Nothing to change in your configuration.

**Changed**
- **The Home card matches the floor slider**: beside the plan, the Home card now has exactly the slider's width and height, and its words are as large as the slider's floor labels. On the left or right it is a column as tall as the slider's column, with *Mode* and *All off* sharing its height (a tall button shows the icon above the word, like the slider's floors). Above or below the plan it is a row as wide and as high as the slider's row, centred under the plan like the slider. On a phone it is as wide and as high as the slider's row and sits in the middle. Without floors, or when a narrow card puts the Home card in a row under a slider column, it keeps its own size

## 0.25.0

Nothing to change in your configuration.

**Changed**
- **The Home card beside the plan is only its buttons**: *Mode* and *All off*, without the heading, the number of lights, the climate line and the strip. It is as wide as the floor slider when it stands beside the plan (the buttons stacked), and as high as the slider's row when it sits above or below the plan (the buttons side by side – in a tall row the icon above the word, like the slider's floors). On a phone it is as high as the slider's row. Put into the plan (*Tiles → Layer card → Place → In the plan*), it stays the full card as before

## 0.24.0

Nothing to change in your configuration. `background: dark` (or `true`) and `background: glass` are gone: such a card looks like your other cards now (the default); the editor removes the key the next time you save.

**Changed**
- **The Home card beside the plan, opposite the floor slider**: it leaves the plan's corner and sits outside the plan on the side across from the floor slider, in the slider's glass – a column with *Mode* and *All off* stacked when the slider is on the left or right (by default: the slider left, the card right), a row with the buttons side by side when the slider is above or below the plan. On a phone it is a row as wide as the card: at the bottom, or at the top when the slider is below the plan. With little room it leaves out the strip, then the buttons' words. Floor plan editor: *Tiles → Layer card → Place*: *Beside the plan* or *In the plan* (a free corner as before, with its three sizes; `widgets: { card: { place: plan } }`)
- **Two backgrounds**: *Like your cards* (the default) and *None*. *Dark* and *Glass* are gone

## 0.23.2

Nothing to change in your configuration.

**Fixed**
- **The theme's light on the card's corners**: with a glass theme (Liquid Glass and others), the floor plan card now shows the same rim as the dashboard's other cards – the light along its edge and on its corners. The plan's colour wash used to lie over it and almost hid it. The card's surface, blur and shadow stay as they were

## 0.23.1

Nothing to change in your configuration.

**Fixed**
- **The pop-up's blurred background on the whole screen**: the blur behind an open pop-up now always fills the entire screen, edge to edge, and reaches a little past every edge – also where the browser reports a smaller window than it shows (a zoomed page, a phone's address bar sliding in or out, a page pulled past its end). It used to be sized once when the pop-up opened, so a strip of the page could stay sharp

## 0.23.0

Nothing to change in your configuration.

**Changed**
- **The pop-up above everything**: every pop-up of the card – a room, a room's dashboard view, the front door, the weather – now opens in the browser's top layer, above Home Assistant's header and sidebar and every other card on the dashboard. It is centred on the whole screen and its blurred background covers all of it; nothing is cut off or drawn over it any more. The *Mode* menu and the card's short messages come up above it too

**Fixed**
- **The floor plan vanished after a room's view**: closing the pop-up of a room's dashboard view took the whole floor plan away until the page was reloaded – only the floor slider stayed

## 0.22.0

Nothing to change in your configuration – but a narrow card on a laptop or tablet now keeps the laptop layout. Add `layout: mobile` to a card that should keep the phone layout there.

**Changed**
- **The phone layout on phones, by the screen**: the card picks the phone layout when the device's screen is less than 600 px on its short side – every phone, upright or turned – and the laptop layout on tablets and computers, however wide the card is. It used to go by the card's width (below 700 px), so a narrow column in a sections view or a tablet in portrait got the phone layout. `layout: mobile` or `layout: desktop` (editor: *Settings → Layout*) still decides instead

**Fixed**
- **The laptop layout in a narrow card**: the plan, the floor slider and the tiles beside the plan get smaller so all of them fit side by side in a narrow column – nothing sticks out of the card

## 0.21.0

Nothing to change in your configuration. `floor_slider: auto` from 0.19.0 keeps working as `left`.

**New**
- **The floor slider on any side**: `floor_slider: left` (the default), `right`, `top` or `bottom` puts the floor slider with the miniatures on that side of the plan on a laptop or tablet – always in the middle of that side. Above or below the plan it is a row, and the plan and the tiles share the rest of the card's height
- **Its own place on a phone**: `mobile: { floor_slider: bottom }` puts it below the plan on a phone (`top`, the default, above it), always in the middle. In the floor plan editor: *Settings → Floors → Floor slider – laptop, tablet* and *Floor slider – phone*

**Changed**
- On a phone the slider is no longer moved to the left or right edge: it always sits in the middle

**Fixed**
- **Tiles beside the plan in a low box**: in a very low card (e.g. 4 rows) the Home card beside the plan stuck out of its column; it is now drawn smaller so it fits

## 0.20.0

Nothing to change in your configuration.

**New**
- **Pick the front door on the plan**: under *Windows & doors* there are windows and doors now. Add a door on any wall (inner or outer), tap it and switch on **Front door**: that door becomes your entrance. Switching it on for another door moves the front door there
- **Smart locks, Nuki via Matter included**: the front door links any `lock` entity – a Nuki added via Matter, the Nuki integration or another brand – and its door sensor (by default the lock's own one, which a Nuki with door sensor reports over Matter). If Home Assistant has only one lock, it is taken right away. In YAML: `door: { lock: lock.front_door, contact: binary_sensor.front_door_door }`
- **The lock on the plan**: a small disc in the middle of the front door shows the lock – white locked, orange unlocked, green while the door is unlatched, red when jammed – and the door swings open when its sensor reports open. A tap on the door opens the front door pop-up
- **Lock and unlock in the pop-up and the tile**: the lock's state and whether the door is open, a **Lock / Unlock** button (unlocking needs a second tap) and **Slide to open** when the lock can unlatch. A door opener (buzzer) is still possible and then does the opening

**Fixed**
- **Windows and doors on a phone or tablet**: tapping a wall in *Windows & doors* now adds the window or door – it only worked with a mouse before, so the front door could not be set on an iPad or phone
- A lock picked as the door opener before 0.20.0 counts as the front door's lock: its state shows and the button locks and unlocks it

## 0.19.0

Nothing to change in your configuration.

**New**
- **Choose where the floor slider goes**: `floor_slider: left` or `floor_slider: right` puts the floor slider with the miniatures on that side of the plan; `auto` (the default) keeps it where it was, on the left. With tiles beside the plan, a slider on the right sits between the plan and the tiles. On a phone it stays above the plan and moves to that edge. In the floor plan editor: *Settings → Floors → Place of the floor slider*

**Fixed**
- **Floor slider in a narrow card on a phone**: in a card narrower than the slider's smallest row (e.g. `width: 60%` on a phone) the row stuck out of the card; it is now drawn smaller so it stays inside

## 0.18.0

Nothing to change in your configuration.

**New**
- **The card fits the size you give it**: in a sections view, set the card's rows and columns in the dashboard editor (tab *Layout*) – the card fills exactly that box and the plan, the floor slider, the tiles and the Home card scale to fit. A free size by default (`rows: auto`), as before; the card now goes down to 3 columns and 2 rows
- **Height and width in the configuration**: `height:` (e.g. `600` or `70vh`) and `width:` (e.g. `900` or `80%`, centred) set the card's size in any view, numbers are pixels. In the floor plan editor: *Settings → Height → Fixed size*, with fields for both
- **Phone layout in a low box**: the plan shrinks to fit; if the tiles and the Home card still do not fit below it, they scroll inside the card, and the layer bar sits at the card's bottom instead of the screen's

## 0.17.0

Nothing to change in your configuration.

**New**
- **Furniture turns in 45° steps**: **R** or the turn button next to a selected piece turns it by 45° (it used to be 90°), **Shift + R** turns it back. A diagonal sofa, bed or table is drawn turned on the card, on phones and in the dashboard preview; its handles turn with it, so you resize it along its own sides. In YAML the angle is a number after the kind, `[x1, y1, x2, y2, sofa, 45]` (or `angle: 45`); pieces standing straight keep their configuration as it was

## 0.16.0

Nothing to change in your configuration. `language:` is no longer read: the card speaks the language of your Home Assistant profile.

**Changed**
- **Language from Home Assistant**: the language setting is gone from the editor; the card and the editor follow the language of the Home Assistant user (English or German, otherwise English). A `language:` key in the configuration is ignored and removed the next time you save in the editor
- **The view pop-up looks like the view**: its cards get Home Assistant's fonts, text size and colours instead of the card's own, and the view's own `theme` if it has one (colours, rounded corners, borders …)
- **Hidden devices in the editor's lists**: devices hidden in Home Assistant are listed too (lights, other layers, the entity pickers), so you can place them on the plan. *Place all* still leaves them out

**Fixed**
- **The view pop-up opens at its final size**: it no longer opens small and grows after a second or two. Its cards are laid out out of sight first and the pop-up opens once they are drawn; the card also loads the linked views' cards ahead, a few seconds after it is shown, so the pop-up opens at once

## 0.15.0

Nothing to change in your configuration.

**New**
- **Dashboards pick up updates by themselves**: after an update of the card (HACS or a new file in `/www`), every open dashboard – browser, wall tablet, the companion app – reloads once the new version is there, so there is no need to refresh by hand or clear the cache. The card looks every 10 minutes and whenever the page comes back to the foreground. It waits while a pop-up, the floor plan editor or the dashboard editor is open and until nobody has touched the screen for 30 seconds, and reloads at most once per version, so a stubborn cache can't cause a reload loop. `auto_reload: false` switches it off
- The first update to benefit is the one after this version: a dashboard still running 0.14.1 or older needs one last manual refresh

## 0.14.1

Nothing to change in your configuration (`floor_labels: subtitle` from v0.14.0 keeps working as `name`).

**Changed**
- **Floor names under the miniatures**: instead of a separate subtitle, the floor slider shows the floor's name under its miniature. `floor_labels: name` shows only the name, `both` the short label beside it too, `short` (the default) only the label. The floor key `subtitle` is gone. In the editor: *Settings → Floors → Labels on the floor slider*

**Fixed**
- **The view pop-up grows with its cards**: Home Assistant's cards draw themselves a moment after the pop-up opens, and the glass panel kept the size of the header while the cards spilled out below it. It now grows to fit them, up to 90 % of the screen, and scrolls beyond that

## 0.14.0

Nothing to change in your configuration, but tapping a room works differently now: the room pop-up and the three dots in the rooms' corners are gone. A tap on a room with a `link` opens that link – a dashboard view in a pop-up.

**New**
- **Floor subtitles**: every floor can have a longer `subtitle`, shown under its miniature on the floor slider. `floor_labels: subtitle` shows only the subtitle (no short label), `short` only the label. In the editor: *Settings → Floors*
- **A room's view in a pop-up**: a tap on the free space of a room with a `link` to a dashboard view opens that view's cards in the card's pop-up – sections, masonry or panel, at most 90 % of the screen, scrolling when the view is taller – in place of a pop-up that is open. The arrow in its header goes to the whole view. A web address opens in a new tab; a view made by a strategy is opened directly

**Removed**
- **The room pop-up**: a tap on a room without a link does nothing. A device on the plan that opened its room now opens Home Assistant's info dialog (holding it: the device's page)
- **The three dots** in the top right corner of linked rooms

## 0.13.1

Visual polish – nothing to change in your configuration.

**Changed**
- **Floor miniatures like the plan**: the rooms in the floor slider's miniatures are glass tiles with gaps between them and rounded corners, and every lamp shows the plan's glow – the same gradient, colour and brightness, at its reach, cut off at the room's edge. The rim of a lit room takes the colour of its lamps

## 0.13.0

Everything from v0.12.0 keeps working – nothing to change in your configuration.

**Changed**
- **Larger floor slider with miniatures**: the floor slider is now a large glass column on the left of the card, in the middle of its height (a row above the plan on a phone). Every floor shows a miniature of its plan next to its label, and its rooms light up in the colour of their lamps, like the big plan – on the floors not shown too. A slider placed by hand (`widgets: { floors: [...] }`) stays the small one inside the plan

## 0.12.0

Nothing to change in your configuration, but the default look is new: the card now takes its background and corners from your theme's cards. `background: dark` (or an explicit `background: true`) keeps the old dark background.

**Changed**
- **Looks like your other cards**: by default the card now takes its background, rounded corners, rim, shadow and blur from your theme's cards (a real `ha-card` behind the plan, so themes that style cards through card-mod apply too). The plan keeps a gap to the rounded corners, and the card ends a little above the screen's bottom edge so its lower corners show. `background: dark` brings back the card's own dark background (before: the default, `true`); `glass` and `false` stay as they were. In the editor: *Settings → Background → Like your cards*

## 0.11.0

Nothing to change in your configuration, but two defaults are new: a smaller floor now sits centred in the shared frame (`floor_align: none` keeps the old placement), and the card always takes its full height.

**Changed**
- **The card takes its full height** (`fit: screen`, the default) on every floor, and the plan sits in its middle. Before, a plan limited by the width ended the card below it
- **Floors are centred** in the frame shared by all floors when `floor_align` is not set. `floor_align: none` keeps each floor where it is drawn
- **Pop-ups open centred in the dashboard view** and fit it, wherever the card sits (a card in a column or section used to centre them on itself). A narrow card on a tablet opens a dialog, not a phone sheet

**Fixed**
- With `background: glass`, pop-ups opened shifted and were cut off at the card's edge (the glass pane's blur made the card the frame of the pop-up)

## 0.10.0

Everything from v0.9.0 keeps working – nothing to change in your configuration.

**New**
- **Line up the floors**: `floor_align: top_left` (also `top`, `top_right`, `left`, `center`, `right`, `bottom_left`, `bottom`, `bottom_right`) puts a smaller floor at that corner of the frame shared by all floors, instead of where it is drawn. In the editor: *Settings → Floors → Line up the floors*

**Changed**
- **Room links from a list**: in the editor, *Link to the room's view* lists the views of all your dashboards (grouped by dashboard). *Own address …* still takes any dashboard path or web address. Without admin rights (Home Assistant does not list the dashboards then) it stays a text field

## 0.9.0

Everything from v0.8.0 keeps working – nothing to change in your configuration.

**New**
- **Room links**: `link: /lovelace/kitchen` (or a web address) on a room puts three dots in its top right corner – in the room's own corner also for L, T and U shapes – that open the room's view. Dashboard paths open inside Home Assistant, web addresses in a new tab. In the editor: select a room → *Link to the room's view*

**Changed**
- **Floors keep their size**: every floor is drawn in the same frame (the rooms of all floors), so the card no longer grows or shrinks and the plan keeps its scale when you switch floors
- **The floor slider stays put**: it takes a spot that is free on every floor and no longer moves or changes size with the floor shown

## 0.8.0

Everything from v0.7.0 keeps working – nothing to change in your configuration.

**New**
- **Home card optional**: `home_card: false` hides the layer card ("Home") on laptop and phone (`widgets: { card: false }` hides it in one view). In the editor: *Tiles → Layer card → Show*, or *Settings*

**Changed**
- **Scales to the space it gets**: the plan grows on large screens (no more fixed upper size) and shrinks into narrow columns. Where the width limits it, the card now ends below the plan instead of leaving an empty band (a panel view keeps filling the screen)
- **Pop-ups scale too**: room and device pop-ups grow with a large screen and shrink in a small window or column (a little more when their content would not fit the height); on a phone the sheet's content follows the screen width
- **Floor slider in the top left corner** on laptop and phone
- The dot grid behind the plan is gone

## 0.7.0

**Breaking:** rooms are now defined by their corner points. `rect` and `cut` are gone – a room with only `rect` is no longer drawn. Draw the rooms again in the editor, or change `rect: [x1, y1, x2, y2]` to `points: [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]`. Floor plan files from the Claude skill need the updated skill.

**New**
- **Rooms of any shape**: `points: [[x, y], …]` lists a room's corners in order – a rectangle, an L, a T, a U, a room with a notch or a bay. The glass tile, its frame, the room name and badge, windows and doors on every wall, devices, the robot's routes (now around inside corners) and the tiles in the free space all follow the outline
- **Corners in the editor**: select a room, drag a corner or a wall (they snap to the other rooms' corners, the changing wall lengths are shown), double-click a wall for a new corner and drag one half of it, double-click a corner or press *Delete* to remove it. *Shape* offers a rectangle, L, T and U in the room's rectangle and turns the shape by 90°
- The example home has two L-shaped rooms
- **Glass background**: `background: glass` gives the card a semi-transparent, blurred background that suits glass themes like Liquid Glass

**Fixed**
- **Editor**: a card with one floor showed only a small icon above the plan to add floors – it is now an *Add floor* button that adds one right away

## 0.6.0

Everything from v0.5.0 keeps working – nothing to change in your configuration.

**New**
- **Floors in the floor plan editor**: add, rename, reorder and delete floors under *Settings*, pick the floor to draw above the plan, and draw each floor's rooms, windows, doors and devices with the usual steps. The plan you have becomes the ground floor; *Start over* only empties the floor shown

## 0.5.0

Existing configurations keep loading – nothing to change. The layer bar is gone: lights and climate now show together on one plan, and a `layers:` list is ignored except for its extra `entities`.

**New**
- **Floors**: one card for a house with several storeys. A glass slider (top floor on top, lying on a phone) switches between them – tap, drag the knob or use the arrow keys; the choice is remembered per viewer. Each floor brings its own rooms, windows, doors and devices (`floors:` in YAML, see [Floors](docs/configuration.md#floors)). Try it in the demo with `?floors=1`
- **L-shaped rooms**: a room can leave out one of its corners (`cut: [x1, y1, x2, y2]` next to its `rect`). In the editor: select the room, choose *Shape → L-shaped* and the corner, then size the cut-out with the square handle in the inside corner. The glass tile, its frame, the room name, windows and doors on the inner walls, devices, the robot's routes and the tiles in the free corner all follow the L. Plans with rectangles only stay exactly as they are
- **Transparent background**: `background: false` drops the card's own background, so the dashboard shows through

**Changed**
- **One layer: lights and climate together.** The plan shows lamps, the front door, media and thermostats / temperature sensors at once: lit rooms glow in their lamps' colour, unlit rooms are tinted by their temperature, room names read e.g. *21.5° · 2 on*, and the card below the plan adds the inside average and what is heating. The layer bar and the editor's *Layers* step are gone
- Existing configurations keep loading: a `layers:` list is ignored except for the extra `entities` in it, which still show on the plan. Covers, the vacuum and the departures no longer have a layer of their own

## 0.4.0

Everything from v0.3.1 keeps working – nothing to change in your configuration.

**New**
- **The editor on a phone**: the panel is a sheet above the tool bar and can be put away (button in the header, or drag the handle down). The phone preview then shows the card exactly as Home Assistant does on this phone – same size, nothing around it. Tap a device and the sheet comes back with its settings

**Changed**
- **Windows with a shutter and a contact**: the window line always shows the shutter (dark bar, in every layer); an open or tilted contact only lights the sash orange, so both can be seen at once

**Fixed**
- **Editor, phone preview**: window, passage and front door markers sat beside their wall and looked far too long – shifted by half their length on upright walls (nearly all of them on the turned phone plan) and lit like a window. They now sit exactly on the wall and can be clicked again (also on upright walls in the laptop preview)

**Demo**
- On a phone the demo's sidebar is a drawer behind ☰, as in Home Assistant – the card gets the full width

## 0.3.1

Fixes and small improvements – nothing to change in your configuration.

**Fixed**
- **Door opener**: the door now swings open the moment it is pressed. Before, when the browser's clock ran a moment behind Home Assistant's, it stayed closed until the page was reloaded (the front door's green line as well)

**Changed**
- A device assigned to a window or door (door opener, lock, switch, contact) now shows only there, without an extra round button – the front door tile's button too, when its opener is on the door. The setting is called *Assign to window / door (open/closed sensor)*

**Editor**
- Door opener, doorbell and window contact are picked like *Add entity*: search, by area or by label, folding groups, "none" and a check on the current one

## 0.3.0

Everything from v0.2.0 keeps working – updating adds to your card, your floor plan stays as it is.

**New**
- **Window and door contacts on their window**: a contact (`binary_sensor` of class `window` / `door` / `garage_door` / `opening`, or a handle sensor with open / tilted / closed) shows on the nearest drawn window or the front door of its room instead of as a button. Open = the frame glows orange and the sash swings into the room, tilted = the sash sits a little inside. In every layer; tap for the contact's details
- **Door openers, locks and switches** can show on a door or window too (*On a window*: On): a door opener swings the door open in green for a minute after it was pressed, a lock while it reports open, a switch (e.g. a window drive) while it is on. They keep their button on the plan
- `opening: true | false` per entity to put any entity on a window or keep it a button

**Editor**
- *On a window*: Automatic / On / Off in the device settings, a **Contact** field on every window and the front door, drag a contact onto another window; contacts of linked areas go onto free windows by themselves
- Dragging a device from the list onto the plan now shows clearly where it goes: the room under the pointer lights up, the device's name travels with the pointer and its row fades while it is carried
- "Trace a photo or sketch" is now **Add a photo or sketch** – draw the rooms on it yourself or let *Find rooms* detect them

**Fixed**
- A contact that only appears after the plan was built (Home Assistant still starting) now moves onto its window by itself
- Relay inputs that report their switch input as an "opening" are no longer put on the front door when the editor places devices

## 0.2.0

Everything from v0.1.0 keeps working – updating adds to your card, your floor plan stays as it is.

**New**
- **Actions** for every device: `tap_action`, `hold_action`, `double_tap_action` (the Home Assistant ones, with confirmation), also inside room pop-ups
- **Own tiles** beside the plan: values of your choice, **buttons** like the ones on the plan, or any Home Assistant card in the glass look
- **Laptop and phone arranged separately** (`widgets` / `mobile.widgets`); on the phone, the layer card and layer bar can sit below or inside the plan
- Layer card in **three sizes** (`size: normal | small | mini`) that leave out what does not fit; layer bar vertical or horizontal
- **Departures** layer: the next trains and buses of your stops on a glass board (VBB / BVG, directly or from the VBB/BVG integration's sensors)
- **Live map** layer (`departures.map`): your stops' buses and trains moving on a glass map of the streets around you (OpenStreetMap)

**Editor**
- A clear way through – three ways to start side by side, numbered steps for a template picture (scale, then rooms), a **Next** button at the end of every step and **Done** after the devices
- While the plan itself is built (template, rooms, furniture, windows), no devices are shown; at **Devices** every linked area's devices are in their room by themselves (once – what you remove stays away, undo takes them back)
- A room linked to an area takes the area's name (rename it as you like – linking again names it again). Rooms are linked by name on import and when you type a name, also across languages (*Living* ↔ *Wohnzimmer*)
- Import without an extra question when nothing is drawn yet
- After an import with an estimated size only the size check shows, then it goes on to Rooms; a plan with devices opens at Devices
- Without a template, dragging a room moves it; new rooms are drawn on free space
- **Typical furniture** in one click for rooms without furniture (bed, sofa and TV, kitchen, bath …)
- Floor plan files may say where lamps and devices are (`devices`, without entity ids) – they go onto the matching devices of the room's area
- Claude skill: asks where furniture and devices are and whether to add typical furniture before it builds the file
- Opens again the way you left it: tool, phone or laptop view, selection, the size check after an import and an import still waiting
- The template picture only shows once you choose it. Before, a picture loaded earlier (for any card) could show up under an imported plan
- English by default wherever Home Assistant's language is unknown; the demo starts in English, the example sketch and skill examples are English

## 0.1.0 – first version

- Glass floor plan with rooms, furniture, windows, passages and front door (centimetres, edge-to-edge rooms)
- Layers: light (with media + front door), climate, covers, Roborock vacuum, own layers combining categories and single entities
- Room pop-ups (lights, colour, media, thermostat dial, cover tiles, device rows, helper sliders), weather, front door slider, modes from a label
- Phone layout in the same card (plan turned upright, layer bar at the bottom, sheets)
- Automatic layout of info tiles in free corners, otherwise a side column / row; markers of a layer never overlap
- Visual floor plan editor: template picture with scale, automatic room + passage detection, rooms from Home Assistant areas, furniture palette, windows/doors on walls, devices by drag & drop, layers, live preview, undo/redo
- Link Home Assistant areas to rooms by dragging, tapping or automatically by name
- Import a `.floorplan.json` file or pasted text (with a size check), export the floor plan
- Claude skill `floorplan-setup`: a picture of a floor plan in, a ready-to-import file out
- The editor shows the real card live at the real screen size (laptop / phone); tap a lamp to edit it, lights on / off / real
- Built-in layers take extra entities (picker with search, by area or label); the light layer lists lamps only
- English and German
