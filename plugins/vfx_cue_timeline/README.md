# VFX Cue Timeline

Places particle cues on a model's animations and plays them in Blockbench, while the cues themselves live in one JSON file next to the model instead of inside the animations.

- **See it play:** the selected animation's cues appear as particle keyframes on the Effects track and play their real particles at their locators as you scrub or press play. A cue with a duration repeats; its area shows as a coloured ring.
- **Edit on the timeline:** drag a cue's keyframe to retime it, change its locator in the keyframe panel to move it, or add a particle keyframe named after a cue to create one. Every change is written to the cue file.
- **Moments, not only seconds:** a cue can wait for a moment that gameplay decides (`@impact+0.3`); on attack clips an "Arm stops at" slider sets where that moment sits in the preview.
- **Nothing leaks into your work:** the preview keyframes are stripped from saved projects and exported animations.

The cue file (`*vfx_cues.json`) and a catalog of available cues (`*vfx_catalog.json`, written by your build) sit beside the `.bbmodel`. Requires desktop Blockbench 4.8 or newer.

[Learn More](https://blockbench-plugins.readthedocs.io/en/latest/vfx_cue_timeline/about.html)
