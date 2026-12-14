# VFX Cue Timeline
This plugin lets you place particle cues on a model's animations and watch them play, while the cues themselves live in one JSON file next to the model.

Keeping cues out of the animations has two benefits. A cue survives anyone re-exporting any clip from any project, because the animation never carries it. And the game's own code decides when and where a cue plays, so a cue can wait for a moment that gameplay decides, such as an arm hitting the ground wherever the terrain stops it.

In Blockbench the plugin shows the cue file on the selected animation's Effects track as preview keyframes. They play the cues' real particles at their locators, repeat for a cue's duration, and draw its area as a coloured ring. You place and retime cues on the timeline or in a form, and every change is written back to the cue file.

```{note}
The preview keyframes never reach your work. The plugin strips them from the saved project and from exported animations, and puts the animation's length back.
```

## What it needs
Two files beside the `.bbmodel`:

- **`<name>vfx_cues.json`**, the cue file: where each cue goes. The plugin reads and writes it.
- **`<name>vfx_catalog.json`**, the catalog: which cues exist and what they look like. Your build writes it; the plugin only reads it.

Both formats are described in [Usage](./usage.md).
