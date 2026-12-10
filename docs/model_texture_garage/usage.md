# Usage

## Edge Noise Brush

Switch to the Paint tab, click the small arrow on the Brush tool and pick `Edge Noise Brush`. Paint over an edge between two tones. Brush size, shape, softness and opacity work as with the normal brush, and softness and opacity blend between the original pixel and the stepped result.

Hold Alt to pick a colour from the texture, as with the normal brush.

`Grows`, at the top of the panel, decides which tone grows into its neighbour:

- `Brush colour`: the default. Only the brush colour grows, so pick it first, with Alt or from the colour panel.
- `Colour where the stroke starts`: whatever tone is under the brush when you start the stroke grows, whatever the brush colour. Start inside the tone you want to grow.
- `Both tones`: both sides push into each other.

Painting away from any edge does nothing, since there is nothing to break up.

### On block lines

Tick `On block lines` in the panel to break up only the seams between blocks. The brush then picks the block-grid line nearest to where you paint and only changes a band along it, as wide as the steps can reach, so the rest of each block keeps its edges as they are. A sideways stroke follows the line running across, an up-and-down stroke the line running up and down, and at the start of a stroke the nearest line wins. The part of the line under the brush is highlighted in see-through yellow on the model, both while you hover and while you paint: just the stretch beside the block the brush is over, as wide as the band the noise can change, so you can see where the noise will go before you start. It goes away when the cursor leaves the model.

`Noise sits` decides which side of the line the noise goes:

- `Outer edge`: only in the block next to the one you are painting in.
- `Centred`: on both sides of the line.
- `Inner edge`: only inside the block you are painting in.

The block you are painting in is the one the brush is over when the stroke picks the line, so start the stroke on the side you mean. Switching the option on also ticks `Block grid` at the bottom of the panel, so the grid shows; untick that to hide the grid again while still painting on block lines. `Block size` below it sets the spacing, shared with the Block Grid Brush.

The seam needs two different tones on either side to break up, as with any edge: paint the blocks in different colours first, for example with the Block Grid Brush.

Going back over a spot without letting go grows the brush colour another step each time, so scrubbing back and forth over an edge pushes it further. Each return also varies the steps, so the edge keeps breaking up rather than just getting thicker. A new stroke starts from what is on the texture again. `Max extra growth per stroke` in the settings caps how far one stroke can go, and `Grow on repeated passes` turns it off.

The direction you paint in picks which edges change: paint up or down along a vertical edge and only vertical edges break up, paint sideways along a horizontal edge and only horizontal edges do. That keeps a stroke along one edge from also roughening a corner it passes. Turn `Follow stroke direction` off in the settings to always break up both.

To go back to the normal brush, pick any other entry from the Brush tool's dropdown, such as `Pixel Brush`.

## The panel

While the Edge Noise Brush is active, its panel, Texture Garage, shows on the right in the Paint tab.

- The list at the top holds `Random steps` and every preset. Click one to use it.
- Below the list is the selected preset at full size, or a sample edge for random steps.
- At the bottom is the selected texture as it would look if you painted over all of it with the current preset, settings and colour. Use it to judge a preset before painting.

The buttons along the top add presets from PNG files, save a preset from the texture, make a new folder for presets, open the preset folder, reload the presets, and open the brush settings. Hover over a preset to delete it.

## Presets

A preset is a PNG with a bright side and a dark side that meet at the jagged edge you want.

The quickest way to make one is from a texture you already have. Use the selection tool in the UV editor to draw a box around an edge you like, then click the selection button in the panel. Only the selected area is saved. With nothing selected, the whole texture is saved.

You can also draw one from scratch, the way the finished edge should look:

```
################
######..########
##..#....###..##
.......#........
................
```

- The edge can run across or up and down, and either side can be the bright one. The brush works that out.
- Two flat colours are clearest, but any two tones work: the pixels are split into the brighter and darker half. Transparent pixels count as the dark side.
- The width of the image is the length of the repeating pattern. Make it as long as the stretch you want before it repeats.
- Leave a few rows of plain bright and plain dark on either side of the edge. Stray specks away from the edge are ignored: the edge is where the largest bright area meets the largest dark area.

The brush repeats the edge's shape along every edge you paint over, horizontal and vertical. With `Grow brush colour only` on, the edge is shifted so the colour you paint with only ever grows. When the brush colour is the brighter tone, the bright side of the preset grows into the dark one, and the other way round. With it off, both tones move, and the straight edge sits at the preset's middle line.

Presets are stored as PNG files in the `edge_noise_presets` folder in Blockbench's user data folder, with one folder per brush: `edges`, `highlights`, `shadows` and `noise`. Click the folder button in the panel to open the active brush's folder. You can copy PNGs straight into it and click reload. Edge presets from older versions, which sat loose in `edge_noise_presets`, are moved into `edges` automatically.

### Preset folders

Each brush's presets can be sorted into folders, such as `stone` and `wood` inside `shadows`, and folders inside those, up to four deep. In the panel, presets without a folder come first, then each folder as a group you can click to fold away.

- When you save a preset from the texture, a dialog asks for its name and its folder: an existing one, no folder, or `New folder…` with a name such as `stone` or `stone/rough`. The folder you used last is picked by default.
- Adding PNGs asks for the folder the same way.
- The new folder button in the panel makes an empty folder to fill later.
- You can also make and fill folders straight in the file browser and click reload.

Presets are remembered by their folder and name, so moving a preset to another folder makes it a new preset with default options.

### Preset options

Each preset keeps its own options, shown in the panel under the list when it is selected:

- `Depth`: scales how far the steps reach. At ×2 every step is twice as deep.
- `Length`: stretches the pattern along the edge. At ×2 every pixel of the preset covers two pixels of the edge.

## Settings

Open `Tools -> Edge Noise Brush Settings`, or the settings button in the panel. Changes apply from the next stroke and are remembered between sessions.

- `Grows`: the same choice as at the top of the panel.
- `Grow on repeated passes`: on by default. Going back over a spot in the same stroke grows it another step.
- `Max extra growth per stroke`: how many extra steps one stroke can add by going back over a spot.
- `Colour tolerance`: how close a pixel has to be to the brush colour, per RGB channel out of 255, to count as that colour. It never goes past `Edge threshold`, so a close shade still counts as a different tone the brush can grow into.
- `Roughness %`, `Max step depth (px)`, `Max segment length (px)`: shape the random steps. They are ignored when a preset is selected.
- `Horizontal edges` / `Vertical edges`: which edge directions to break up.
- `Follow stroke direction`: on by default. Once a stroke has moved a few pixels, a stroke going mostly up or down only breaks up vertical edges, with the pattern turned to run along them, and a stroke going mostly sideways only breaks up horizontal edges. A single click, or the start of a stroke, breaks up both. The edge toggles above still apply, so with `Vertical edges` off an upward stroke does nothing.
- `Edge threshold`: how different two neighbouring pixels must be to count as an edge, as the largest difference in any of red, green and blue, out of 255. The default of 2 catches very close shades. Raise it to skip soft shading and only affect strong contrasts.
- `Seed`: changes the random pattern. With a preset, it shifts where the pattern starts along the edge.

```{note}
If the brush does nothing on an edge, check `Grows`: with `Brush colour`, the brush colour has to be one of the two tones. Two shades closer than `Edge threshold` are also seen as one tone; lower it if a boundary is being ignored.
```

## Noise Brush

The Noise Brush is a second mode in the Brush tool's dropdown, for surfaces rather than edges. It scatters the brush colour as single pixels or small clumps, densest in the middle of the brush and thinning out towards its edge. Use a big brush to start texture on a flat area, then scrub back and forth over the spots you want fuller. Each time the brush comes back over a spot without letting go, more of it fills in. A new stroke starts afresh.

It only ever places the brush colour, at the brush opacity. Hold Alt to pick the colour. While it is active, the Brush icon turns into a dotted circle and the panel on the right shows its presets and settings:

- `Density`: how full the middle of the brush gets on the first pass.
- `Falloff`: how much thinner the noise gets towards the edge of the brush. At 0 it is even across the whole brush.
- `Grain`: the size of the clumps of `Random noise` in pixels. 1 gives single pixels.
- `Seed`: changes the pattern.

The panel shows what one pass and three passes over the same spot look like in the current brush colour. Brush softness also thins out the edge of the brush, on top of `Falloff`.

### Noise presets

A noise preset is a PNG of the specks and clumps you want, drawn over a plain background. The noise is whichever tone there is less of, or everything that is not transparent on a transparent background. As with the other presets, the quickest way is to draw it on a texture, select it with the selection tool and click the selection button in the panel while the Noise Brush is active.

The preset is repeated across the texture, and the brush shows it clump by clump: pixels that touch side by side form one clump, and each clump appears whole or not at all, so the shapes you drew are never broken up. `Density` and `Falloff` decide how many clumps show, and at full density in the middle of the brush the whole pattern shows. Nothing outside the drawn clumps is ever painted.

Each noise preset has its own options:

- `Scale`: draws every pixel of the preset this many pixels wide and tall.
- `Shuffle`: on by default. Starts each repeat of the preset at a random point and mirrors some, so the repeat does not show as a grid.

## Highlight Brush and Shadow Brush

The Highlight Brush and the Shadow Brush are two more modes in the Brush tool's dropdown. They draw a line of the brush colour along the edges you brush over, following the edge's outline, steps and all. Break an edge up with the Edge Noise Brush first, then brush over it with these to add a highlight or a shadow that follows every step.

They work the same way and only differ in their starting options: highlights sit on the brighter side of the edge, shadows on the darker side. Pick the highlight or shadow colour as the brush colour, or hold Alt to pick it from the texture. Brush opacity applies. Going back over a spot in the same stroke does not thicken the line, so you can brush over it freely.

Without a preset, the line is a plain unbroken line, one pixel thick. A preset decides where the line breaks and how thick it gets.

### Line presets

A line preset is a PNG of a line drawn over a plain background, the way the finished highlight or shadow should look if the edge were straight:

```
................
.####..###.#####
.##.....#...##..
................
```

- Draw the line with the gaps and changes in thickness you want. The top row of the line is the row against the edge, and thicker parts grow away from it.
- The line can be drawn running across or up and down.
- The line is whichever tone there is less of, so a light line on a dark background and a dark line on a light background both work. On a transparent background, the line is everything that is not transparent.
- The width of the image is the length of the pattern before it repeats.

As with edge presets, the quickest way is to draw the line on a texture, select it with the selection tool and click the selection button in the panel. It is saved to the brush you have active.

### Line options

Each line preset, and the plain line, keeps its own options in the panel:

- `Thickness`: scales how thick the line is drawn. At ×2 every pixel of the preset is two pixels deep. Use it to keep shadows heavier than highlights.
- `Distance`: how many pixels between the edge and the line. At 0 the line touches the edge.
- `Side`: whether the line sits on the brighter or the darker side of the edge.
- `Flip`: puts the bottom of the preset against the edge instead of the top.
- `Length`: stretches the pattern along the edge.

Lines drawn earlier are taken into account. A highlight counts as part of the brighter side of its edge and a shadow as part of the darker side, so a shadow brushed over a highlight lands right under it rather than around it, and brushing over a line again leaves it as it is. This works for lines up to 8 pixels thick that are brighter or darker than both tones they sit between.

The `Horizontal edges`, `Vertical edges` and `Edge threshold` settings apply to these brushes too. `Follow stroke direction` does not: the line always follows both the flat runs and the steps of an edge, so it stays joined up.

### Edges across cubes

`Find edges across cubes` (Edge Noise, Highlight and Shadow Brush panels, on by default): the faces of neighbouring cubes that lie in the same plane and face the same way are treated as one surface, laid out as the model shows them. Edges that carry on from one cube into the next, or run exactly along the seam between two cubes (a light cube on top of a dark one), are found like edges inside one face, and the texture just outside a face's area (another face's pixels) never counts as an edge. Faces only join up when they are at the same pixel size and turned the same way; a plane larger than 4096 pixels works on the texture as before.


### Line colour

A line preset can be drawn in two ways:

- **A line over a plain background** (two tones): only the line's shape counts, and the brush paints it in the brush colour.
- **A whole edge with the line on it** (three tones): the dark and mid tones are the edge, and the brightest tone shows where a highlight goes on it (the darkest, for a shadow). The brush learns from it how deep the line goes from the edge, whether inner corners (the other tone on two sides) get it, and how often and how long the gaps along the edge are. Then it outlines the edge in your texture the same way: every pixel along it, up the sides of each step, in the preset's colour. `Style` switches such a preset to `Line shape` (the way plain line presets work) if you want that instead. `Full line` outlines the whole edge without the preset's gaps, corners included.

This works the same for both brushes: for a highlight the brightest tone is the line and sits on the bright side of the edge, for a shadow the darkest tone is the line and sits on the dark side (`Side` switches it).

`Going over again` (Highlight and Shadow panels) fills an area up row by row: going over a line again moves it a step further out from the edge. `adds a row each stroke` (the default): every new stroke over the line adds the next row, on the line's own side only. `adds rows while holding`: going back and forth in one stroke adds rows, up to `Max extra growth per stroke` in the brush settings. `changes nothing`: going over a line again leaves it as it is.

`Colour` in the preset's options picks what the line is painted in: `Preset colour`, `Brush colour`, or `Auto` (the default: the preset's colour for presets drawn as a whole edge, the brush colour otherwise). The swatch next to it shows the preset's line colour.
## Painting across cubes

Two switches in the Brush tool bar (and at the top of the Texture Garage panel) work for every brush: the normal brush, the eraser and the brush modes of this plugin.

- `Paint Across Cubes` (on by default): a stroke carries on over every cube it passes, so you can paint a whole surface made of many cubes, such as a chest face after cut-outs and hollows, in one go. It ignores Brush Lock Mode `Element` or `Face` for the stroke (your choice comes back afterwards; `Selected Faces` still applies), and splits quick mouse moves into short steps, so the first pixels on each new cube aren't skipped and the seams get painted.
- `Keep Hollow Openings` (on by default): see-through pixels in a face that is otherwise painted, such as the opening over a hollow, stay see-through when you paint over them. A face that is see-through all over, like a new empty texture, still paints as usual. Turn it off to paint an opening closed.

For a soft brush that covers seams in a single dab, also turn on Blockbench's own `Screen Space Brush Projection` in the Brush tool bar.

## Texture Reference panel

The Texture Reference panel is a second, zoomed view of your texture to pick colours from while you paint. It shows in the Paint tab whichever brush you use, and like any panel it can be moved, docked on either side, or floated.

- `Whole texture` shows the selected texture.
- To save a part of a texture as a reference, select it with the selection tool in the UV editor and click the add button in the panel. With nothing selected, the whole texture is saved. References are listed along the top of the panel; click one to show it.
- Click a pixel to pick its colour as the brush colour, and right-click to pick it as the secondary colour. Transparent pixels are skipped.
- Scroll to zoom in and out around the cursor, drag to move around, and double-click or use the fit button to go back to the saved area. The saved area is outlined so you can find it again, and a pixel grid shows when zoomed in far.
- The line at the bottom shows the position and colour of the pixel under the cursor.
- The view updates after every stroke, so it always shows the texture as it is now.

References are remembered between sessions. A reference keeps working while its texture is open in a project; otherwise the panel says so.

## Block Grid Brush

The Block Grid Brush is another mode in the Brush tool's dropdown. It fills whole block cells with the brush colour, snapped to the model's block grid, for blocking out colour per block on models built from whole blocks.

Paint on the model in the viewport. On each cube face the brush works out where the model's block edges fall, every 16 units, and lines the cells up with them, whatever the face's position on the texture. A face that starts halfway into a block gets a half cell first. On formats with a centred grid, such as Bedrock entities, block edges sit at ±8 on the x and z axes, and the brush follows that. Paint stays inside the face you are painting.

The panel has two settings:

- `Block size` (2, 4, 8, 16, 32, 64 or 128 px, or Auto): how big one cell is in texture pixels: 8, 16, 32, 64 or 128. `Auto` uses the size of one block on the face you are painting, from its UV, so it matches the model exactly even if faces differ in texture density.
- `Snap to model`: on by default. Turn it off, or paint in the UV editor, and the cells start at the top left corner of the texture instead.
- `Show grid`: on by default. While the Block Grid Brush is active and the Brush tool is selected, the cells are drawn on the model in red, on every cube face, exactly where the brush will fill them. They follow `Block size`, update as you edit the model, and disappear when you pick another tool or brush. With `Snap to model` off there is no grid on the model, since the cells then follow the texture rather than the blocks.

Brush size decides how many cells one dab covers: at size 1 it fills the cell under the cursor. Brush opacity applies once per cell in each stroke, so going over a cell again in the same stroke does not darken it further. Hold Alt to pick a colour, as with the normal brush.

The grid can show with the other brushes too. At the bottom of their panel, tick `Block grid` to draw the model's blocks in the viewport while that brush is selected, for example to keep edges, highlights or noise in step with the blocks. Each brush remembers its own choice, and `Block size` below it is shared with the Block Grid Brush.

```{note}
Cells line up with the model on faces with their UV turned by 0 or 180 degrees. On faces turned by 90 or 270 degrees, the cells start at the face's corner on the texture instead.
```

## Block Grid Cube tool

Pick the `Block Grid Cube` tool in the Edit tab and move the mouse over the model. A wire box shows where the next cube will go, in the colour of the mode: green for Add, red for Cut out, blue for Hollow. Click to place it.

Hold the mouse and drag to draw a line of cubes. The stroke stays on the layer of the first cube: drag across the top of a wall and every cube lands on top of it, even where you pass over cubes you just placed. Moving quickly leaves no gaps, and the whole stroke is one undo step. Turn `Hold to draw a line of cubes` off in the panel to place one cube per click.

While the tool is in hand, its panel shows on the right with everything you need while placing:

- `Mode`: Add, Cut out or Hollow. Press X to switch between Add and Cut out; Hollow is picked by hand. X only does this while the tool is in hand, and does its usual job (the Vertex Snap tool) otherwise. The switch at the bottom of the panel turns it off.
- `Cube size`: 4, 8, 16 (one block), 32 or 64 units, or any other size typed into the box next to them. Tick `Width, height and depth separately` to set the cube's width (along x), height (along y) and depth (along z) one by one, for slabs, beams or walls. Picking a single size again, here or in the tool bar, goes back to cubes of one size.
- `Ctrl` + mouse wheel over the model (`Cmd` on a Mac) makes the cube bigger or smaller while the tool is in hand: each step doubles or halves it (16, 32, 64, ...; 24 goes to 32 or 16). With separate sizes, width, height and depth all double or halve together, keeping the box's shape. Without `Ctrl`, the wheel zooms as usual.
- `Grid`: where cubes may sit, in model units: `Cube size` (the default, a grid as big as the cube) or 4, 8, 16, 32 or 64, on the model's block grid. A finer grid than the cube lets you place, say, 16 cubes in 4-unit steps; a coarser one keeps small cubes to the corners of bigger cells.
- `Show block grid`: on by default. While the tool is in hand, thin lines on the model show the grid you place on: the cube size on each axis with `Grid` on `Cube size`, or the chosen step, laid over the model's block grid. They follow size and grid changes straight away, and are not drawn on `ADD`, `CUTOUT` and `HOLLOW` cubes.
- `Names`: what each kind of cube is called, for your build script, with how many there are in the model. Names are always written in capitals.
- `Inflate`: how much Cut out and Hollow cubes are inflated, 0.025 by default.
- `Hold to draw a line of cubes`: on by default, see above.
- `Right-click deletes placed ADD, CUTOUT and HOLLOW cubes and geo preset copies`: on by default. A right-click on one of those deletes it (one undo step; a geo preset copy goes as a whole) instead of opening the menu, also when it sits inside the model where the overlay shows it. Other cubes are never deleted this way: right-clicking them opens the menu as usual. A right-drag still pans the view.
- `Show placed cubes`: a see-through box in the mode's colour (green, red, blue) over every `ADD`, `CUTOUT` and `HOLLOW` cube, drawn on top of the model, so cubes placed inside it stay easy to find. `always` (the default), `while placing` (only with the tool in hand) or `off`. Not shown in the BlockPatcher preview.

The mode and the standard sizes are also in the tool bar at the top, and the names and inflate under `Tools -> Block Grid Cube Settings`.

### Modes

- `Add`: the new cube goes just outside the face you point at, as if you were stacking a block onto it. Where an `ADD` cube already takes that spot, the new one stacks on top of it (further out from the face), so clicking the same spot again builds a pile. Named `ADD`.
- `Cut out`: the new cube goes just inside the face you point at: its outer side is flush with that face, even where the face is not on a block edge, and it reaches the cube size inwards. Along the face it stays on the block grid. It is inflated so it sits slightly proud of the surface, where you can see it. Named `CUTOUT`.
- `Hollow`: placed like Cut out, flush with the face you point at and inflated, but named `HOLLOW`, for a build script that hollows that part out rather than removing it.

BlockPatcher (below) turns these cubes into real geometry. A build script of your own can also look for them by name.

### Cube size and grid

With `Grid` on `Cube size`, cubes snap to a grid of their own size laid over the model's block grid (with separate sizes, each axis snaps to its own size), so a 16 cube always fills exactly one block, a 32 cube two blocks on each side, and an 8 cube a quarter of a block's face.

Pick another `Grid` to snap to a different step. Across the face, the cube is centred on the cursor as near as the grid allows. In depth, an added cube starts at the grid line nearest the face, so on a fine grid it stacks flush on faces that are not on a block edge. Cut out and Hollow cubes always start at the face itself. A line drawn by dragging keeps its cubes a whole cube apart, starting from the first one, so a fine grid never leaves overlaps along the line. On formats with a centred grid, such as Bedrock entities, blocks span -8 to 8 on the x and z axes, and the grid follows that.

### Geo presets

`Geo preset` mode sprays a saved piece of geometry, such as a 16 × 16 vein block, rubble or studs, onto the model.

1. Build the piece anywhere in the model, either lying on a floor or standing like a panel on a wall. Its back (the flat side) is what sits on the face you spray onto, and its front points out of that face.
2. Select its cubes, pick `Geo preset` in the Block Grid Cube panel and click `Save selection as preset`. Give it a name, and check `Faces`: it says which way the front of the piece points (up, north, south, east, west or down). The plugin guesses it from the thinnest side of the piece: the flat side goes against the wall, and tilted cubes (like vine strands) lean out, away from it. A solid back plate always counts as the back. Change it if the guess is wrong. Presets saved before version 1.23.0 count as facing up, so save a standing piece again.

   A standing piece (facing north, south, east or west) is always placed exactly as you modelled it, only turned around Y: on a wall it turns so its front looks out of the wall, and on top or underneath it stands upright as built (turned by `R` and `Random rotation`).

   It also keeps its place next to the block it was built against: build it next to the centre block (or any block-grid cell), and that block stands for the wall. A piece built 1 pixel away from the block is placed 1 pixel away from the wall; one that reaches 2 pixels into the block reaches 2 pixels into the wall; one built off to the side or higher up stays off to the side or higher up. The block you point at is the block-grid cell under the cursor (snapped to the `Grid` setting). On top of a face, the block stands on the face and the piece stands beside it. Only the space in front of the face counts when checking whether a spot is already taken, so parts reaching into the wall don't stop a copy. Presets saved before version 1.26.0 don't know their block; save them again. A piece facing up or down (built lying flat) instead lies flat on whatever face you spray, walls included. The preset keeps the cubes, their names and rotations, and the pixels of every face. Presets are kept in Blockbench and work in every model.
3. Pick the preset in the list. Hovering a face shows every cube of it where the next copy goes; click to place one, or hold and drag to spray copies along the surface, a whole copy apart. It works on every side: on a wall the piece stands out sideways, underneath it hangs down. The whole spray is one undo step.

A spot that already has something in it (an earlier copy, or any other cube) is skipped, so spraying over the same area twice adds nothing.

Options:

- `Place as`: `the preset's cubes and texture` (the default): every cube of a copy is named after the preset with a running number, `veins_1`, `veins_2`, and so on (counting on from the highest number already in the model), so each copy can be found and edited later. Copies keep the preset's rotations (turned along with the copy) and texture. All copies of a preset share **one spot** of the texture: the first spray writes the preset's pixels into free space (the texture grows downwards if there is none, with the UV size growing to match), and every copy's faces point there, turned and flipped through their UV so each copy looks like the preset. Later sprays reuse the spot as long as its pixels are unchanged; painting over it changes every copy. `ADD cubes`: copies are named `ADD`, so BlockPatcher joins them to the model and paints them like what they sit on.
- `Random rotation`: every copy gets a random quarter turn on the surface (half turns for presets that aren't square), so the pattern doesn't repeat. The preview shows the turn the next copy gets.
- `Random mirror`: mirrors copies at random.
- `Outline placed copies`: an orange outline over every copy of a saved preset that you placed and haven't confirmed yet, drawn on top of the model so copies are easy to find. On by default; untick it to hide the outlines. It works on its own, whatever `Show placed cubes` is set to.
- `Done: stop marking ... placed copies`: shows while there are unconfirmed copies. Click it when you're happy with them: they lose the outline, and right-click no longer removes them. BlockPatcher's `Confirm` does the same for every copy placed so far. Which copies are still unconfirmed is saved with the model, so it survives closing and reopening the file.

Right-click an unconfirmed copy (without dragging) to remove it. The whole copy goes, all its cubes at once, in one undo step. Other cubes are never removed this way, and right-drag still pans the view. This uses the same `Right-click deletes ...` tick as ADD, CUTOUT and HOLLOW cubes. A copy is recognised by its name (`veins_1`, `veins_2`, ...), so a copy you rename, or whose preset you delete, is treated as a normal cube.
- Press `R` while hovering to turn the next copy a quarter turn. The panel shows the current turn; it adds to `Random rotation`.

The `Grid` setting still applies: `Cube size` snaps copies to a grid as big as the preset, a smaller step lets you place them more freely. Hover the trash icon next to a preset to delete it.

### Placing in hollows

Clicks go through see-through parts of the texture, such as the opening over a hollow, to the walls inside it. A hollow's walls count as seen from inside: `Add` fills the hollow back in from the wall you point at, and `Cut out` cuts on behind that wall, deeper into the model. BlockPatcher then does the rest (see below).

### The new cubes

- They go into the same bone as the cube you clicked, with the same pivot, so they move with it.
- Every face gets the texture of the face you clicked, and the UV is laid out automatically. BlockPatcher repaints and remaps it.
- In Cut out and Hollow mode, clicking a spot that already has a cube of the same name and size does nothing.
- Placed `ADD`, `CUTOUT` and `HOLLOW` cubes always catch clicks, even where their texture is see-through.

```{note}
If the toolbox shows the Block Grid Cube tool more than once, another copy of it is installed, such as the separate Block Grid Modeler plugin from before the two were combined. Uninstall that one. Model & Texture Garage also tidies up leftover toolbox entries when it loads, so after a restart there is one again.
```

## BlockPatcher

BlockPatcher does what the `ADD`, `CUTOUT` and `HOLLOW` cubes ask for, and tidies the model up. Run it with the `BlockPatcher` button in the Block Grid Cube panel, or `Tools -> BlockPatcher`.

Your model is not changed yet. The result opens in a new tab, looking at the same spot your view was on, `<model> · BlockPatcher`, with the BlockPatcher panel on the right. Look it over, fix what went wrong, then press `Confirm`: the tab closes and your model gets the result, as one undo step. `Cancel`, or closing the tab, leaves your model as it was.

### What it does

1. `ADD` cubes become part of the cube they sit against: same bone, same name, and painted with that cube's pattern so it carries on across the join. Any part of an `ADD` cube that is already inside the model is dropped.
2. `CUTOUT` cubes carve real empty space. The cubes they cut into are rebuilt around the hole from as few cubes as possible, keeping every pixel of their texture where it was. The new walls inside the hole get the pattern of the surface, darkened by `Wall shade`.
3. `HOLLOW` cubes make a see-through pocket without extra geometry. The faces of the cube they sit in turn transparent where the hollow is. The hollow cube itself is kept, renamed `HOLLOW into <cube>`, and painted like its surroundings (darkened by `Wall shade`). Its sides that lie on the outside of the model are removed, so you look into it, while the sides inside the model become its walls. Hollow cubes that together form one box, such as a line drawn with the tool, become one hollow first, and where two hollows touch, the walls between them open up, so the pocket has nothing inside it. Hollows made earlier (any cube whose name starts with `HOLLOW` followed by more words) are not made again when you rerun BlockPatcher, but `ADD` and `CUTOUT` cubes can change them: an `ADD` cube placed in one fills it back in (the hollow shrinks, or goes when it is full), and a `CUTOUT` behind its wall cuts on through, opening the wall.
4. Exact duplicate cubes are removed. Cubes in the same bone that together form one box are merged into one cube.
5. Faces nobody can see are dropped: faces fully covered by touching cubes, or inside another cube. Faces next to see-through texture are kept.
6. The UV is laid out again. `repack everything by group` packs every face into a new, tighter texture, bone by bone, with each cube's faces side by side like box UV. `keep untouched UVs` leaves every face that didn't change exactly where it was and adds the new ones below the old texture.

Cubes in a rotated bone, or rotated themselves, only work with cubes turned the same way. Cubes with `inflate` are left as they are.

### Fixing what went wrong

- `Show outlines of what changed`, under the summary at the top of the panel (off by default): outlines every `ADD`, `CUTOUT` and `HOLLOW` cube BlockPatcher applied in the preview, in its colour (green, red, blue).
- Pick the `BlockPatcher Marker` (the button in the panel, or the toolbox) and click parts of the preview that came out wrong. They get a red dotted grid. Click again to unmark.
- Deleting a part of the preview that BlockPatcher changed marks it too: the delete is undone and the part gets the red grid.
- `Confirm` puts the marked parts back the way they were before BlockPatcher, then applies the rest. The button shows how many parts it restores. The `ADD`, `CUTOUT` or `HOLLOW` cubes that made a marked part are removed from the model, so there is no placeholder left to delete, and the cubes they touched are kept unchanged. A part an original cube was split into is restored with that whole cube, which undoes every patch that changed that cube.
- `Restore now` does the same straight away, so you can see the result before confirming. With nothing marked, it restores the selected cubes.
- Marks stay when you change a setting.
- The `Patch cubes` list shows every `ADD`, `CUTOUT` and `HOLLOW` cube, which cube it works on, and `no effect` when it touches nothing. Untick one to skip it: unlike a restore, a skipped cube stays in your model, for later. Tick it again to bring it back. Click its name to select what it made.
- `Undo all restores` brings back everything you restored.

Restoring (also on `Confirm` with marked parts) and changing settings rebuild the preview from your model, so changes made by hand in the preview are lost then (BlockPatcher asks first). Hand edits are kept when you confirm with nothing marked.

### Settings

- `Wall shade`: how bright new inner walls are, compared with the surface they are cut into.
- `Merge`: merge all cubes that form one box, only around patches, or not at all.
- `UV`: repack everything, or keep untouched UVs (see above).
- `Padding`: pixels between packed faces.
- `Drop faces nobody can see`: on by default.
- `Paint ADD cubes like what they attach to`: on by default; off keeps the ADD cube's own texture.

The names BlockPatcher looks for are the ones set in the Block Grid Cube panel.

If the texture has painted pixels that no face of the model uses, the panel warns you: they may belong to another model that shares the texture, and repacking everything drops them. Use `keep untouched UVs` for such a model.

## Simplify Model

`Tools -> Simplify Model` does BlockPatcher's tidying without applying any patches: cubes in the same bone that form one box are merged, exact duplicates removed, and faces nobody can see dropped. `ADD`, `CUTOUT` and `HOLLOW` cubes stay as they are. It opens in the same kind of preview tab, with the Marker to restore parts, and by default keeps untouched UVs where they are, adding new faces (merged cubes) below the old texture.

## Organize UV

`Tools -> Organize UV` (also in the UV menu) lays out the whole UV again without changing the model: no cubes are added, cut, merged or removed, and `ADD`, `CUTOUT` and `HOLLOW` cubes are left alone. Every face keeps its pixels and moves to a new place in a tighter texture, bone by bone, with each cube's faces side by side.

It opens in a preview tab like BlockPatcher, with the same `Confirm` and `Cancel`, and `UV`, `Padding` and `Drop faces nobody can see` (off by default here) as settings.

```{note}
Repacking moves pixels in the texture. Anything else laid out on the same UV, such as a height map or a normal map painted to match the texture, does not move with it. Use `keep untouched UVs` for models like that, or redo those maps afterwards.
```

