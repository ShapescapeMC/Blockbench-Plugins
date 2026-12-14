```{toctree}
:hidden:
:caption: Render Model

About <render_model/about>
Installation <render_model/installation>
Usage <render_model/usage>
```

```{toctree}
:hidden:
:caption: VFX Cue Timeline

About <vfx_cue_timeline/about>
Installation <vfx_cue_timeline/installation>
Usage <vfx_cue_timeline/usage>
```

```{toctree}
:hidden:
:caption: System Template File Loading

About <system_template_file_loader/about>
Installation <system_template_file_loader/installation>
Usage <system_template_file_loader/usage>
```

![](../header.jpg)

# Blockbench Plugins
This repository hosts a set of custom plugins for the open-source 3D modelling software Blockbench.

## 🧑‍🏫 About
### Render Model
This plugin renders the model you have open into finished images and GIFs: still PNGs from preset camera angles, a looping turntable, and a looping GIF per animation, at one or more resolutions in a single pass. Animations can be layered, so an idle or a blink plays over a walk cycle, views and animations can be grouped into labelled sheets, and every run writes into its own folder.

[Learn More](./render_model/about.md)

### VFX Cue Timeline
This plugin places particle cues on a model's animations and plays them in Blockbench, while the cues live in one JSON file next to the model instead of inside the animations. The selected animation's cues play their real particles at their locators as you scrub, with their area drawn as a ring, and dragging a cue on the timeline writes it back to the file. Cues can wait for moments that gameplay decides, such as an arm hitting the ground.

[Learn More](./vfx_cue_timeline/about.md)

### System Template File Loader
This plugin allows for easy importing of PNG and animation files into a project when the geometry file is located in the same directory as the other files. For example, when using a custom folder structure in the Regolith filter system template. It can currently read files from the same directory or from subdirectories.

[Learn More](./system_template_file_loader/about.md)

## 👷 Contributing

We welcome contributions from the community! If you'd like to contribute to this project, please read our [contribute file](https://github.com/ShapescapeMC/Blockbench-Plugins/blob/main/CONTRIBUTING.md) for guidelines on how to get started.
## 🗒️ License

This project is licensed under the GNU v.3.0 License - see the [LICENSE](https://github.com/ShapescapeMC/Blockbench-Plugins/blob/main/LICENSE) file for details.

This license ensures that the tool remains open source, while still allowing you to use the generated content in your commercial Minecraft projects.

## ⚒️ Other Filters And Tools
You can find all of our filters and tools on our organisation page [https://www.github.com/ShapescapeMC](https://www.github.com/ShapescapeMC).

## 📧 Contact
For questions, suggestions, or support, please reach out via mail to [contact@shapescape.com](mailto:contact@shapescape.com)
