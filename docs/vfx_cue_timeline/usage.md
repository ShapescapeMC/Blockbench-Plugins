# Usage

## The panel

Select an animation in the Animate tab. The `VFX Cues` panel lists its cues: clip seconds first, then one group per moment.

- **Add cue at playhead** opens a form: the effect, when it plays (a clip second or a moment plus seconds after it), where (a locator, `@ground` or `@origin`), its radius in blocks of area, its intensity (0 to 2) and its duration in seconds (0 is one burst).
- **Mark moment here** names a moment at the playhead, for clips whose timing is fixed (a cinematic).
- Each cue row: click it to jump to it and select its keyframe. The buttons edit, duplicate or delete it.
- **Show cues on the timeline and play their particles** turns the preview keyframes on or off.
- **Write timeline changes to the cue file** turns the write-back on or off.

## On the timeline

With the preview on, every cue is a particle keyframe on the Effects track, its effect reading `vfx:<cue>`.

- Scrub or play: the cues' particles play at their locators. A cue with a duration repeats the way it will in the game, and a coloured ring shows its area while it plays.
- **Drag** a cue's keyframe to retime it. A cue on a moment keeps its moment and changes the seconds after it.
- **Change a keyframe's locator** in the keyframe panel and the cue moves there.
- **Add a particle keyframe yourself** and type a cue id as its effect (`steam.jet`): it becomes a cue.
- Cues at the same moment share one keyframe and move together. Give one a different offset in the form to split them.
- Deleting a cue's keyframe brings it back: delete cues in the panel. Blockbench's undo doesn't reach the cue file, so drag a cue back or use the panel.
- Cues after the clip's end play over its held last pose: the plugin lengthens the animation while the preview is on, and puts the length back on save and export.

## Moments

A cue's time is a clip second (`1.25`) or a moment with seconds after it (`@impact+0.3`). In the preview:

- `@start` is the clip's beginning.
- A **mark** (`"marks": { "explode": 3.4 }` in the cue file) is its second.
- On an **attack clip** (one the catalog flags as an attack), `@impact` is where the **Arm stops at** slider says, and `@contact` just before it. **Full swing** puts it at the clip's end.
- Moments that only code raises have no preview time; the panel lists the cues waiting for them.

## Preview settings

- **Ground preview locator**: where `@ground` cues play in the preview (in the game they play where the moment happened).
- **Vanilla RP folder...**: a vanilla resource pack, for particles that use vanilla textures. Without it those draw untextured.
- **Cue file...**: pick the cue file when it isn't found beside the project.
- **Re-read particles**: copies the particles again after you change them.

## The cue file

```json
{
	"clips": {
		"fist_slam": {
			"marks": { "lift": 1.2 },
			"cues": [
				{ "at": 1.2, "cue": "terrain.fall_off", "where": "vfx_knuckles_r", "duration": 1.5 },
				{ "at": "@impact", "cue": "impact.shockwave", "where": "@ground", "scale_by": "blocks" },
				{ "at": "@impact+0.3", "cue": "steam.jet", "where": "vfx_elbow_r", "radius": 1, "duration": 2.5 }
			]
		}
	}
}
```

Clip names are the last part of the animation's name (`animation.<namespace>.<entity>.fist_slam` is `fist_slam`). Optional per cue: `radius`, `intensity`, `duration`, `follow` (false keeps a cue with a duration where it started), `scale_by`, `note`. The plugin writes one cue per line, so a diff shows exactly the cue that changed.

## The catalog

Written by your build beside the cue file, with the same name ending in `vfx_catalog.json`:

```json
{
	"particle_root": "../..",
	"sets": [{ "id": "steam", "title": "Steam", "description": "..." }],
	"cues": [
		{
			"id": "steam.jet", "set": "steam", "description": "...", "status": "database",
			"radius": 1, "intensity": 1, "duration": 0,
			"takes": [{ "label": "...", "particles": ["steam_leak_y_p"], "period": 0.6, "footprint": 1, "spread": "point", "approved": true }]
		}
	],
	"moments": [{ "id": "impact", "appliesTo": "attack clips", "description": "..." }],
	"clips": [{ "name": "fist_slam", "length": 6.625, "attack": true, "stopWindowStart": 4.58, "mirrored": true }],
	"locators": [{ "name": "vfx_elbow_r", "bone": "rightForearm" }]
}
```

- `particle_root`: the folder, relative to the catalog, that holds your particles. The plugin copies every `*.particle.json` and `*.particle.png` under it into a preview pack in the system temp folder, so Blockbench can find the textures.
- `takes[0].particles`: the particle identifiers' names (after the colon) the preview plays for that cue.
- `period`: seconds between repeats while a cue's duration runs.
- `clips`: the animations cues may go on. `attack` and `stopWindowStart` drive the "Arm stops at" slider.
- `locators`: the locators your exported geometry has; the form marks others as not exported yet.
