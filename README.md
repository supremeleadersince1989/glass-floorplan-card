<div align="center">

# Glass Floorplan Card

**A beautiful floor plan dashboard for Home Assistant.**<br>
Your home as a plan made of frosted glass, where every lamp glows in its real colour.

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5?style=flat-square)](https://hacs.xyz)
[![Release](https://img.shields.io/github/v/release/supremeleadersince1989/glass-floorplan-card?style=flat-square&color=f6c859)](https://github.com/supremeleadersince1989/glass-floorplan-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square)](LICENSE)

[**▶ Try the live demo**](https://supremeleadersince1989.github.io/glass-floorplan-card/demo/?floors=1) &nbsp;·&nbsp; [Install](#install) &nbsp;·&nbsp; [Configuration](docs/configuration.md) &nbsp;·&nbsp; [⬇ Claude skill](https://github.com/supremeleadersince1989/glass-floorplan-card/raw/main/dist/floorplan-setup-skill.zip)

<br>

<img src="docs/images/light.webp" alt="Tapping lamps on the plan: each one lights up its room in its real colour; a tap on the kitchen opens its view, then the floor slider switches to the upper floor and the basement" width="100%">

</div>

<br>

## Tap a lamp. Tap a room.

A lamp switches with one tap and its glow fills the room – warm white, cool white or the colour of your LED strip. A **light strip** is drawn as what it is: a narrow beam of its real length and direction that lights a band along it. Hold it for the device's page.

Tap the free space of a room and **that room's dashboard view** opens right on top of the plan: its cards in a glass pop-up, up to 90 % of the screen and scrolling when the view is taller. Sections, masonry and panel views all work. The arrow in the header takes you to the whole view. Pick the view for each room from a list in the editor.

<img src="docs/images/view-popup-2x.jpg" alt="The kitchen's dashboard view opened in a glass pop-up above the plan: its lights, climate and a note" width="100%">

## Lights and climate together

The plan shows lights and climate at once: lit rooms glow in their lamps' colour, the others are tinted by their temperature, and every room name carries its temperature and how many lights are on. The **Home** card sums it up (lights on, power, inside average, what is heating) with *Mode* for your scenes and *All off*.

Window and door contacts sit on their window: an open window glows orange and its sash swings into the room, a tilted one shows its sash slightly inside.

<img src="docs/images/hero-2x.jpg" alt="An evening at home: lit rooms glow in their lamps' colours, thermostats heating in orange, the weather, inside climate, front door and energy tiles beside the plan, the Home card with 9 lights on" width="100%">

## Every floor of your house

One card for the whole house. The **floor slider** on the left shows a miniature of every floor, with its rooms lit in the colour of their lamps – even on the floors you are not looking at. Each floor shows its short label beside the miniature, its name under it, or both. Tap a floor, drag the knob or use the arrow keys; every floor keeps the same frame and scale.

<img src="docs/images/upper-2x.jpg" alt="The upper floor shown: the kids room, studio and landing lit, the miniatures on the slider glowing" width="49.6%"> <img src="docs/images/cold-2x.jpg" alt="A cold day: unlit rooms tinted blue by their temperature, thermostats heating in orange" width="49.6%">

<p align="center"><sub>The <b>upper floor</b> with its own lamps &nbsp;·&nbsp; a <b>cold day</b>: unlit rooms are tinted by their temperature</sub></p>

## On your phone

<img src="docs/images/phone-2x.jpg" alt="Phone layout: the floor slider as a row on top, the plan upright with its lamps glowing, tiles and the Home card below" width="240" align="right">
<img src="docs/images/phone-view-2x.jpg" alt="On the phone a room's view opens as a sheet from below" width="240" align="right">

On a phone the same card turns into a phone layout on its own: the plan stands upright, the floor slider becomes a row on top, the tiles sit below and the Home card as a row at the bottom, and a room's view opens as a sheet from below.

No second dashboard, no extra configuration.

<br clear="right">

## Make it yours

Your own tiles show **values** of your choice, **buttons** like the ones on the plan or **any Home Assistant card** in the glass look. Every device can get its own tap, hold and double tap action, the same ones as anywhere in Home Assistant. Laptop and phone are arranged separately.

The card takes its background, corners and blur from **your theme's cards** – or has none at all, so the dashboard shows through.

## Your floor plan, your way

You never write coordinates. Pick whatever you have at hand:

| You have … | Do this |
|---|---|
| 📷 **A picture** of your floor plan (listing, photo, screenshot, hand sketch) | Add it in the editor and measure one wall. Then draw the rooms on it yourself, or click **Find rooms automatically** and rooms and doorways appear on their own. |
| ✨ **A hard-to-read picture** (taken at an angle, busy, hand-drawn) | Send it to **Claude** with the floor plan skill: **[⬇ Download the skill](https://github.com/supremeleadersince1989/glass-floorplan-card/raw/main/dist/floorplan-setup-skill.zip)** ([how it works](docs/claude-skill.md)). You get a file back and import it with one click. |
| 🏠 **Your Home Assistant areas** | One click creates a room for each area. Drag them where they are – the devices follow by themselves. |
| ✏️ **Nothing but your memory** | Drag rectangles, then drag their corners and walls into shape – L, T, U or a notch. Edges snap together, so the rooms line up like walls. |

<img src="docs/images/editor-start-2x.jpg" alt="The editor on an empty card: three ways to start – add a photo or sketch, import a floor plan file, or start from your Home Assistant areas" width="100%">

<p align="center"><sub>Three ways to start: add a picture and draw the rooms or let them be found, import a file, or begin with your areas.</sub></p>

<img src="docs/images/editor-rooms-2x.jpg" alt="Rooms step: the L-shaped guest room selected with its corner handles, its area, name and the dashboard view it opens on the right" width="49.6%"> <img src="docs/images/editor-devices-2x.jpg" alt="Devices step: the lamps of every area already in their rooms, the device list on the right" width="49.6%">

<p align="center"><sub><b>Rooms</b> of any shape, each with its area and its view &nbsp;·&nbsp; <b>Devices</b> are already in their rooms</sub></p>

<img src="docs/images/editor-floors-2x.jpg" alt="Settings: three floors with their names and short labels, the floor shown first, the labels on the slider and how smaller floors line up" width="100%">

<p align="center"><sub><b>Floors</b>: names, labels and order under <i>Settings</i>; pick the floor to draw above the plan.</sub></p>

Rooms named like a Home Assistant area are linked by themselves (also across languages, *Living* ↔ *Wohnzimmer*) and take its name; drag any other area onto its room. **Next** takes you through furniture (one click for typical pieces), windows and doors to your devices, which are in their rooms already. Click **Done**. The editor always shows the real card at the real size of your screen.

## Simple by default, deep if you want

**Out of the box** link your rooms to Home Assistant areas and the rest falls into place: devices land in their rooms, lamps get the right symbol, thermostats and temperature sensors tint their rooms.

**If you like**, you can fine-tune a lot: floors, the view each room opens, furniture, windows and the front door with its smart lock (Nuki via Matter or any other), symbols for each device, light cones for spots, a door opener and doorbell, modes from your scenes and scripts, your own tiles. All of it is in the editor. YAML is there if you want it, but you never need it.

## Install

[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=supremeleadersince1989&repository=glass-floorplan-card&category=plugin)

Or in HACS: ⋮ → *Custom repositories* → `https://github.com/supremeleadersince1989/glass-floorplan-card`, category **Dashboard**. Install **Glass Floorplan Card** and reload the browser. After later updates you don't need to: open dashboards reload themselves once the new version is there.

Then add the card to a dashboard view of type **Panel** (best) or **Sections**, and click **Open floor plan editor**.

<details>
<summary>Manual installation</summary>

Copy [`dist/glass-floorplan-card.js`](dist/glass-floorplan-card.js) to `/config/www/` and add it under *Settings → Dashboards → ⋮ → Resources* as `/local/glass-floorplan-card.js` (*JavaScript module*).
</details>

## Credits

This project is a fork of [**glass-floorplan-card**](https://github.com/michael-schroeter/glass-floorplan-card) by [Michael Schroeter](https://github.com/michael-schroeter), who created the card: the glass plan, the lamp glow, the editor and the Claude skill all started there. This fork continues it from v0.5.0 on with floors, rooms of any shape, room views in a pop-up and more (see the [changelog](CHANGELOG.md)). Both are MIT licensed.

## More

- [Configuration reference](docs/configuration.md): all options, floors, room views, modes, YAML
- [Floor plan from a picture with Claude](docs/claude-skill.md): **[⬇ download the skill](https://github.com/supremeleadersince1989/glass-floorplan-card/raw/main/dist/floorplan-setup-skill.zip)**
- [Development](docs/development.md): build, local demo, file overview
- [Changelog](CHANGELOG.md)

English and German.

---

<sub>Built with Claude. It started as a private dashboard and became this card. Forked from [michael-schroeter/glass-floorplan-card](https://github.com/michael-schroeter/glass-floorplan-card). All pictures show the made-up demo home with simulated devices. · [MIT License](LICENSE)</sub>
