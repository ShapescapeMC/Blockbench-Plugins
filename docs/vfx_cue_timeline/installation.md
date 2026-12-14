# Installation

## Steps

### 1. Install the plugin

#### From a URL (stays up to date)

1. Open Blockbench.
2. Go to `File -> Plugins... -> Load Plugin from URL` and paste
   `https://raw.githubusercontent.com/ShapescapeMC/Blockbench-Plugins/main/plugins/vfx_cue_timeline/vfx_cue_timeline.js`.
3. Blockbench fetches the plugin from that URL every time it starts. To pick up an update straight away, open `File -> Plugins...`, select `VFX Cue Timeline` and click `Reload`.

#### From a file

1. Clone this repository.
2. Open Blockbench.
3. Go to `File -> Plugins... -> Load Plugin from File`. Navigate to `plugins/vfx_cue_timeline` in the cloned repository and select `vfx_cue_timeline.js`.
4. Blockbench loads the plugin from that file every time it starts. After pulling an update, use `Help -> Developer -> Reload Plugins`.

To confirm the plugin installed correctly, go to `File -> Plugins...`. Under the "Installed" section you should see `VFX Cue Timeline`.

### 2. Open it

Open a `.bbmodel` that has a `*vfx_cues.json` beside it and switch to the Animate tab. The `VFX Cues` panel appears on the right and finds the cue file by itself. If it doesn't, use `Preview settings -> Cue file...`.

## Requirements

- Desktop Blockbench 4.8 or newer: the plugin reads and writes files.
- A `*vfx_catalog.json` beside the cue file, written by your build (see [Usage](./usage.md)).
