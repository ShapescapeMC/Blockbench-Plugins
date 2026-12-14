/**
 * VFX Cue Timeline — Blockbench plugin (Shapescape)
 *
 * Place particle cues on a model's animations and watch them play, while the cues themselves live in
 * one JSON file next to the model (`<name>vfx_cues.json`), never in an animation. So cues survive
 * anyone re-exporting any clip from any project, and the game's own code (not the animation) decides
 * when and where they play: in this setup a server-side director spawns them.
 *
 *   PREVIEW KEYFRAMES. For the selected animation each cue becomes a particle keyframe on the Effects
 *   track (its effect reads "vfx:<cue>"), loaded with the cue's real particles and parented to its
 *   locator, so Blockbench plays them as you scrub. A cue with a duration gets its repeats; its area
 *   (radius) shows as a coloured ring while it plays. Cues at the same moment share one keyframe.
 *   EDIT ON THE TIMELINE. Drag a preview keyframe and the cue's time (or its offset after its moment)
 *   is written back; change a data point's locator in the keyframe panel and the cue moves there.
 *   Add a particle keyframe yourself with a cue id as its effect (e.g. "steam.jet") and it becomes a
 *   cue. Deleting a preview keyframe does nothing: delete cues in the panel.
 *   NEVER SAVED. Preview keyframes are stripped from the saved project and from exported animations,
 *   and the animation's length is put back (they extend it so cues after the clip's end can play
 *   over its held last pose).
 *
 * THE CATALOG. A build step writes `<name>vfx_catalog.json` beside the cue file: the cues (with their
 * particles, default radius, intensity and duration), the moments, the clips and the exported
 * locators, and `particle_root`, the folder to read particles from. The plugin only reads it.
 *
 * MOMENTS IN THE PREVIEW: `@start` is 0; a mark is its second; on an attack clip, `@impact` is where
 * the "Arm stops at" slider says (default: the clip's end) and `@contact` just before it.
 *
 * WHERE THE PARTICLES COME FROM: every particle and `.particle.png` under `particle_root` is copied
 * into a preview pack in the system temp folder, laid out so Blockbench finds the textures. Particles
 * that use vanilla textures need the "Vanilla RP" folder (a vanilla resource pack) or they draw
 * untextured. `@ground` cues play at the "Ground preview" locator.
 *
 * Copyright (c) Shapescape. Licensed under the GNU General Public License v3.0,
 * like the rest of this repository (see LICENSE).
 *
 * Credits:
 * - Written with AI assistance (Claude Code). Commits carry a Co-Authored-By line.
 * - No third-party code or libraries are bundled. How particle keyframes are previewed (Wintersky
 *   emitters per data point), where a particle's texture is looked up, and the save and export
 *   events follow Blockbench's own code (https://github.com/JannisX11/blockbench, GPL-3.0), read and
 *   reimplemented here, not copied.
 */
(function () {
	"use strict";

	const PLUGIN_ID = "vfx_cue_timeline";
	const MIRROR = "_mirrored";
	const TAG = "vfx:"; // a preview keyframe's effect: "vfx:steam.jet"
	const UNITS = 16; // Blockbench units per block
	const STORE = "vfx_cue_timeline.settings";
	const RING_MIN_SECONDS = 0.6; // how long a burst's ring shows
	const SET_COLOURS = { impact: 0xff9a3c, explosion: 0xff4a3a, terrain: 0xb08a5a, steam: 0xf2f2f2, friction: 0xffd23c, energy: 0x3cd6ff, sculk: 0x2fc7a8 };

	const nodeRequire = (name) => (typeof requireNativeModule === "function" ? requireNativeModule(name) : require(name));
	const fs = nodeRequire("fs");

	let settings = { cueFile: null, vanillaRp: null, groundLocator: "vfx_ground_r", preview: true, autoWrite: true };
	let panel;
	let pollId;
	let lastClip;
	let lastMtime = 0;
	let pack; // { dir, byName: Map(particle name -> preview file), key }
	let rebuilding = false;
	const tracked = new Map(); // preview keyframe uuid -> { time, items: [{ index, cue, moment, rep, points, locators }] }
	const originalLength = new Map(); // animation uuid -> its length before previews
	const stopAt = new Map(); // attack clip -> the "Arm stops at" preview second
	const rings = [];
	let activeRings = []; // [{ start, end, where, radius, colour }]

	// ---- Settings and files ---------------------------------------------------------------------

	function loadSettings() {
		try {
			Object.assign(settings, JSON.parse(localStorage.getItem(STORE) || "{}"));
		} catch (e) {
			// defaults
		}
	}

	function saveSettings() {
		try {
			localStorage.setItem(STORE, JSON.stringify(settings));
		} catch (e) {
			// this session only
		}
	}

	/** The cue file: the one chosen, or the `*vfx_cues.json` beside the open project. */
	function cueFilePath() {
		if (settings.cueFile && fs.existsSync(settings.cueFile)) return settings.cueFile;
		const dir = Project && Project.save_path ? PathModule.dirname(Project.save_path) : null;
		if (!dir) return null;
		try {
			const name = fs.readdirSync(dir).find((f) => f.endsWith("vfx_cues.json"));
			return name ? PathModule.join(dir, name) : null;
		} catch (e) {
			return null;
		}
	}

	function readJson(file) {
		return JSON.parse(fs.readFileSync(file, "utf-8"));
	}

	function load() {
		const file = cueFilePath();
		if (!file) return { file: null };
		const data = readJson(file);
		data.clips = data.clips || {};
		const catalogPath = file.replace(/vfx_cues\.json$/, "vfx_catalog.json");
		const catalog = catalogPath !== file && fs.existsSync(catalogPath) ? readJson(catalogPath) : null;
		const modulesDir = PathModule.resolve(PathModule.dirname(file), (catalog && catalog.particle_root) || "."); // where the particles are
		return { file, data, catalog, modulesDir };
	}

	/** The cue file's own layout: one cue per line, so a diff shows exactly the cue that changed. */
	function inline(obj) {
		return "{ " + Object.keys(obj).map((k) => JSON.stringify(k) + ": " + JSON.stringify(obj[k])).join(", ") + " }";
	}

	function format(data) {
		const lines = ["{", '\t"clips": {'];
		const clips = Object.keys(data.clips || {});
		clips.forEach((name, ci) => {
			const clip = data.clips[name];
			const parts = [];
			if (clip.note) parts.push('\t\t\t"note": ' + JSON.stringify(clip.note));
			if (clip.marks && Object.keys(clip.marks).length > 0) parts.push('\t\t\t"marks": ' + inline(clip.marks));
			const cues = clip.cues || [];
			parts.push('\t\t\t"cues": [' + (cues.length === 0 ? "]" : "\n" + cues.map((c, i) => "\t\t\t\t" + inline(c) + (i < cues.length - 1 ? "," : "")).join("\n") + "\n\t\t\t]"));
			lines.push("\t\t" + JSON.stringify(name) + ": {", parts.join(",\n"), "\t\t}" + (ci < clips.length - 1 ? "," : ""));
		});
		lines.push("\t}", "}");
		return lines.join("\n") + "\n";
	}

	function writeCueFile(file, data) {
		fs.writeFileSync(file, format(data), "utf-8");
		try {
			lastMtime = fs.statSync(file).mtimeMs;
		} catch (e) {
			// next poll re-reads it
		}
	}

	// ---- The preview pack -----------------------------------------------------------------------

	function tempRoot(cueFile) {
		try {
			return PathModule.join(nodeRequire("os").tmpdir(), "blockbench_vfx_cue_timeline_preview");
		} catch (e) {
			return PathModule.join(PathModule.dirname(cueFile), ".vfx_preview"); // gitignore it
		}
	}

	function walk(dir, out) {
		let entries = [];
		try {
			entries = fs.readdirSync(dir, { withFileTypes: true });
		} catch (e) {
			return out;
		}
		for (const e of entries) {
			if (e.name === "node_modules" || e.name.startsWith(".")) continue;
			const p = PathModule.join(dir, e.name);
			if (e.isDirectory()) walk(p, out);
			else out.push(p);
		}
		return out;
	}

	/**
	 * Every module's particles copied unchanged to <pack>/particles, every `.particle.png` to the path
	 * the particles name (`textures/shapescape/particle/<name>.png`), and vanilla textures from the
	 * vanilla RP when one is set: Blockbench looks for a texture beside the particle's `particles` folder.
	 */
	function ensurePack(loaded, force) {
		const key = loaded.modulesDir + "|" + (settings.vanillaRp || "");
		if (pack && pack.key === key && !force) return pack;
		const dir = tempRoot(loaded.file);
		const particles = PathModule.join(dir, "particles");
		fs.mkdirSync(particles, { recursive: true });
		const byName = new Map();
		const textures = new Set();
		const files = walk(loaded.modulesDir, []);
		for (const f of files) {
			if (f.endsWith(".particle.png")) {
				const name = PathModule.basename(f, ".particle.png");
				const dest = PathModule.join(dir, "textures", "shapescape", "particle", name + ".png");
				fs.mkdirSync(PathModule.dirname(dest), { recursive: true });
				fs.copyFileSync(f, dest);
				continue;
			}
			if (!f.endsWith(".particle.json")) continue;
			let json;
			try {
				json = JSON.parse(fs.readFileSync(f, "utf-8"));
			} catch (e) {
				continue;
			}
			const desc = json && json.particle_effect && json.particle_effect.description;
			if (!desc || !desc.identifier) continue;
			const dest = PathModule.join(particles, PathModule.basename(f));
			fs.copyFileSync(f, dest);
			byName.set(String(desc.identifier).split(":").pop().toLowerCase(), dest);
			const tex = desc.basic_render_parameters && desc.basic_render_parameters.texture;
			if (tex) textures.add(String(tex).replace(/\.png$/, ""));
		}
		if (settings.vanillaRp) {
			for (const tex of textures) {
				if (tex.startsWith("textures/shapescape/")) continue;
				const src = PathModule.join(settings.vanillaRp, tex + ".png");
				if (!fs.existsSync(src)) continue;
				const dest = PathModule.join(dir, tex + ".png");
				fs.mkdirSync(PathModule.dirname(dest), { recursive: true });
				fs.copyFileSync(src, dest);
			}
		}
		pack = { dir, byName, key };
		return pack;
	}

	// ---- Clips, cues and moments ----------------------------------------------------------------

	function currentClip() {
		const anim = typeof Animation !== "undefined" ? Animation.selected : null;
		if (!anim) return null;
		const name = anim.name.split(".").pop(); // "animation.<namespace>.<entity>.fist_slam" -> "fist_slam"
		return name.endsWith(MIRROR) ? name.slice(0, -MIRROR.length) : name;
	}

	function parseAt(at) {
		if (typeof at === "number") return { kind: "time", seconds: at };
		const m = /^@([a-z][a-z0-9_]*)(?:\+(\d+(?:\.\d+)?))?$/.exec(String(at).trim());
		if (m) return { kind: "moment", moment: m[1], offset: m[2] ? Number(m[2]) : 0 };
		const n = Number(at);
		return isNaN(n) ? null : { kind: "time", seconds: n };
	}

	function round3(n) {
		return Math.round(n * 1000) / 1000;
	}

	function clipInfo(catalog, clip) {
		return catalog && catalog.clips ? catalog.clips.find((c) => c.name === clip) : null;
	}

	function previewStop(info) {
		if (!info) return 0;
		const s = stopAt.get(info.name);
		return s === undefined ? info.length : s;
	}

	/** The second a moment happens at in the preview; null for a moment only code raises. */
	function momentTime(info, clipData, moment) {
		if (moment === "start") return 0;
		if (clipData && clipData.marks && clipData.marks[moment] !== undefined) return clipData.marks[moment];
		if (info && info.attack) {
			const stop = previewStop(info);
			if (moment === "impact") return stop;
			if (moment === "contact") return Math.max(info.stopWindowStart || 0, stop - 0.1);
		}
		return null;
	}

	function previewLocator(where) {
		if (!where) return "";
		if (where === "@ground") return Locator.all.some((l) => l.name === settings.groundLocator) ? settings.groundLocator : "";
		if (where.startsWith("@")) return "";
		return where;
	}

	// ---- Preview keyframes ----------------------------------------------------------------------

	function isPreview(kf) {
		return kf && kf.channel === "particle" && (kf.data_points || []).some((dp) => String(dp.effect || "").startsWith(TAG));
	}

	function clearPreviews(anim) {
		const fx = anim && anim.animators && anim.animators.effects;
		if (fx && fx.particle) {
			for (const kf of fx.particle.slice()) {
				if (!isPreview(kf)) continue;
				tracked.delete(kf.uuid);
				kf.remove();
			}
		}
		if (anim && originalLength.has(anim.uuid)) {
			anim.setLength(originalLength.get(anim.uuid));
			originalLength.delete(anim.uuid);
		}
	}

	function clearAllPreviews() {
		if (typeof Animation === "undefined") return;
		for (const anim of Animation.all) clearPreviews(anim);
		activeRings = [];
		hideRings();
	}

	/** Rebuilds the selected animation's preview keyframes from the cue file. */
	function showPreviews() {
		const anim = Animation.selected;
		activeRings = [];
		if (!anim) return;
		rebuilding = true;
		try {
			for (const other of Animation.all) if (other !== anim) clearPreviews(other); // previews only ever on one animation
			clearPreviews(anim);
			if (!settings.preview) return;
			const loaded = load();
			if (!loaded.file || !loaded.catalog) return;
			const clip = currentClip();
			const clipData = loaded.data.clips[clip];
			const cues = (clipData && clipData.cues) || [];
			if (cues.length === 0) return;
			const info = clipInfo(loaded.catalog, clip);
			const thePack = ensurePack(loaded, false);
			originalLength.set(anim.uuid, anim.length);
			if (!anim.animators.effects) anim.animators.effects = new EffectAnimator(anim);
			const fx = anim.animators.effects;

			const buckets = new Map(); // snapped time -> { time, points: [], items: [] }
			const add = (time, points, item) => {
				const t = Timeline.snapTime(Math.max(0, time), anim);
				const key = t.toFixed(4);
				if (!buckets.has(key)) buckets.set(key, { time: t, points: [], items: [] });
				const b = buckets.get(key);
				b.items.push(Object.assign({ points: points.length, locators: points.map((p) => p.locator) }, item));
				b.points.push(...points);
			};
			cues.forEach((cue, index) => {
				const def = loaded.catalog.cues.find((c) => c.id === cue.cue);
				const at = parseAt(cue.at);
				if (!def || !at) return;
				let time;
				let moment = null;
				let base = 0; // where the cue's time counts from in the preview: 0, or its moment
				if (at.kind === "time") time = at.seconds;
				else {
					moment = at.moment;
					base = momentTime(info, clipData, moment);
					if (base === null) return; // a moment only code raises: no preview time
					time = base + at.offset;
				}
				const take = def.takes && def.takes[0];
				const files = take ? take.particles.map((n) => thePack.byName.get(String(n).toLowerCase())).filter(Boolean) : [];
				const locator = previewLocator(cue.where);
				const points = (files.length ? files : [""]).map((file) => ({ effect: TAG + cue.cue, locator, script: "", file }));
				add(time, points, { index, cue: cue.cue, moment, base, rep: false });
				const duration = cue.duration !== undefined ? cue.duration : def.duration;
				const period = take ? Math.max(0.05, take.period) : 1;
				if (files.length && duration > 0) {
					for (let k = 1; k * period < duration - 1e-6 && k < 200; k++) add(time + k * period, points.map((p) => Object.assign({}, p)), { index, cue: cue.cue, moment, base, rep: true });
				}
				activeRings.push({ start: time, end: time + Math.max(RING_MIN_SECONDS, duration), where: cue.where, radius: cue.radius !== undefined ? cue.radius : def.radius, colour: SET_COLOURS[def.set] || 0xffffff });
			});

			let last = 0;
			for (const b of buckets.values()) {
				const kf = fx.createKeyframe({ data_points: b.points }, b.time, "particle", false, false);
				if (!kf) continue;
				tracked.set(kf.uuid, { time: kf.time, items: b.items });
				last = Math.max(last, kf.time);
			}
			anim.setLength(Math.max(originalLength.get(anim.uuid), last + 1)); // room for what plays after the clip's end
			Animator.preview();
		} catch (e) {
			console.error("[vfx cue timeline] preview failed", e);
		} finally {
			rebuilding = false;
		}
	}

	/** Timeline edits to preview keyframes, written back to the cue file. */
	function onFinishedEdit() {
		if (rebuilding || !settings.preview || !settings.autoWrite) return;
		const anim = Animation.selected;
		const fx = anim && anim.animators && anim.animators.effects;
		if (!fx || !fx.particle) return;
		let loaded;
		try {
			loaded = load();
		} catch (e) {
			return;
		}
		if (!loaded.file || !loaded.catalog) return;
		const clip = currentClip();
		const cueIds = new Set(loaded.catalog.cues.filter((c) => !c.callerOnly).map((c) => c.id));
		let changed = false;
		let clamped = false;
		const clipData = (loaded.data.clips[clip] = loaded.data.clips[clip] || { cues: [] });
		clipData.cues = clipData.cues || [];

		for (const kf of fx.particle) {
			const rec = tracked.get(kf.uuid);
			if (rec) {
				const moved = Math.abs(kf.time - rec.time) > 1e-4;
				let p = 0;
				for (const item of rec.items) {
					const cue = clipData.cues[item.index];
					const points = kf.data_points.slice(p, p + item.points);
					p += item.points;
					if (!cue || item.rep) continue;
					if (moved) {
						// The keyframe's own time, not a delta: the preview snapped the cue to a frame
						const at = parseAt(cue.at);
						if (at && at.kind === "time") cue.at = round3(Math.max(0, kf.time));
						else if (at) {
							const offset = round3(kf.time - item.base);
							if (offset < 0) clamped = true;
							cue.at = "@" + at.moment + (offset > 0 ? "+" + offset : "");
						}
						changed = true;
					}
					const point = points[0];
					if (point && point.locator !== item.locators[0]) {
						cue.where = point.locator ? point.locator : "@ground";
						changed = true;
					}
					const effect = point && String(point.effect || "");
					if (effect.startsWith(TAG) && effect.slice(TAG.length) !== cue.cue && cueIds.has(effect.slice(TAG.length))) {
						cue.cue = effect.slice(TAG.length);
						changed = true;
					}
				}
				continue;
			}
			// A particle keyframe you added, named after a cue: it becomes one.
			const point = kf.data_points && kf.data_points[0];
			const id = point ? String(point.effect || "").replace(TAG, "").trim() : "";
			if (!isPreview(kf) && cueIds.has(id)) {
				clipData.cues.push({ at: round3(kf.time), cue: id, where: point.locator ? point.locator : "@ground" });
				changed = true;
			}
		}
		if (!changed) return;
		writeCueFile(loaded.file, loaded.data);
		if (clamped) Blockbench.showQuickMessage("A cue on a moment can't play before its moment: kept at the moment", 2500);
		showPreviews();
		if (panel && panel.vue) panel.vue.refresh();
	}

	// ---- Area rings -----------------------------------------------------------------------------

	function ring(i) {
		if (!rings[i]) {
			const points = [];
			for (let k = 0; k <= 64; k++) {
				const a = (k / 64) * Math.PI * 2;
				points.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
			}
			const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }));
			line.renderOrder = 999;
			rings[i] = line;
		}
		if (!rings[i].parent) Canvas.scene.add(rings[i]);
		return rings[i];
	}

	function hideRings() {
		for (const r of rings) r.visible = false;
	}

	function spotOf(where) {
		const v = new THREE.Vector3(0, 0, 0);
		const name = previewLocator(where);
		const loc = name ? Locator.all.find((l) => l.name === name) : null;
		if (loc && loc.mesh) loc.mesh.getWorldPosition(v);
		return v;
	}

	function drawRings() {
		if (!settings.preview || !Animation.selected || typeof THREE === "undefined") return hideRings();
		const t = Timeline.time;
		let i = 0;
		for (const r of activeRings) {
			if (t < r.start || t > r.end) continue;
			const line = ring(i++);
			const at = spotOf(r.where);
			line.position.copy(at);
			line.scale.set(r.radius * UNITS, 1, r.radius * UNITS);
			line.material.color.setHex(r.colour);
			line.material.opacity = 1 - Math.min(0.7, (t - r.start) / Math.max(0.01, r.end - r.start));
			line.visible = true;
		}
		for (; i < rings.length; i++) rings[i].visible = false;
	}

	// ---- Never saved, never exported --------------------------------------------------------------

	function stripSavedProject(event) {
		const model = event && event.model;
		if (!model || !Array.isArray(model.animations)) return;
		for (const a of model.animations) {
			if (originalLength.has(a.uuid)) a.length = originalLength.get(a.uuid);
			for (const id in a.animators || {}) {
				const animator = a.animators[id];
				if (!Array.isArray(animator.keyframes)) continue;
				animator.keyframes = animator.keyframes.filter((k) => !(k.data_points || []).some((dp) => String(dp.effect || "").startsWith(TAG)));
			}
		}
	}

	function stripExportedAnimation(event) {
		const json = event && event.json;
		const anim = event && event.animation;
		if (!json) return;
		if (anim && originalLength.has(anim.uuid)) json.animation_length = originalLength.get(anim.uuid);
		if (!json.particle_effects) return;
		for (const time of Object.keys(json.particle_effects)) {
			const value = json.particle_effects[time];
			const list = (Array.isArray(value) ? value : [value]).filter((p) => !String((p && p.effect) || "").startsWith(TAG));
			if (list.length === 0) delete json.particle_effects[time];
			else json.particle_effects[time] = list.length === 1 ? list[0] : list;
		}
		if (Object.keys(json.particle_effects).length === 0) delete json.particle_effects;
	}

	// ---- The form ---------------------------------------------------------------------------------

	function cueDialog(catalog, info, clipData, existing, onDone) {
		const cueOptions = {};
		for (const set of catalog.sets) {
			for (const c of catalog.cues.filter((x) => x.set === set.id && !x.callerOnly)) cueOptions[c.id] = c.id + "  [" + c.status.replace("_", " ") + "]";
		}
		const whenOptions = { time: "At a clip second", start: "@start (the clip begins)" };
		if (info && info.attack) {
			whenOptions.contact = "@contact (first contact)";
			whenOptions.impact = "@impact (the arm stops)";
		}
		for (const m of Object.keys((clipData && clipData.marks) || {})) whenOptions[m] = "@" + m + " (marked)";
		whenOptions.custom = "Another moment…";
		const whereOptions = { "@ground": "@ground (where the moment happened)", "@origin": "@origin (the model's origin, its feet)" };
		const exported = new Set(catalog.locators.map((l) => l.name));
		for (const l of Locator.all) whereOptions[l.name] = l.name + (exported.has(l.name) ? "" : "  (not exported yet)");

		let when = "time";
		let seconds = Timeline.time;
		let offset = 0;
		let custom = "";
		if (existing) {
			const at = parseAt(existing.at);
			if (at && at.kind === "time") seconds = at.seconds;
			else if (at) {
				when = whenOptions[at.moment] !== undefined ? at.moment : "custom";
				custom = at.moment;
				offset = at.offset;
			}
		}
		const first = existing ? catalog.cues.find((c) => c.id === existing.cue) || catalog.cues[0] : catalog.cues[0];

		new Dialog({
			id: "vfx_cue_timeline_dialog",
			title: existing ? "Edit VFX cue" : "Add VFX cue",
			width: 540,
			form: {
				cue: { label: "Effect", type: "select", options: cueOptions, value: existing ? existing.cue : first.id },
				when: { label: "When", type: "select", options: whenOptions, value: when },
				seconds: { label: "Clip second", type: "number", value: round3(seconds), min: 0, step: 0.01, condition: (f) => f.when === "time" },
				custom: { label: "Moment name", type: "text", value: custom, condition: (f) => f.when === "custom" },
				offset: { label: "Seconds after it", type: "number", value: offset, min: 0, step: 0.05, condition: (f) => f.when !== "time" },
				where: { label: "Where", type: "select", options: whereOptions, value: existing ? existing.where : "@ground" },
				radius: { label: "Radius (blocks of area)", type: "number", value: existing && existing.radius !== undefined ? existing.radius : first.radius, min: 0.1, max: 200, step: 0.5 },
				intensity: { label: "Intensity (0–2)", type: "number", value: existing && existing.intensity !== undefined ? existing.intensity : first.intensity, min: 0, max: 4, step: 0.1 },
				duration: { label: "Duration (s, 0 = burst)", type: "number", value: existing && existing.duration !== undefined ? existing.duration : first.duration, min: 0, max: 60, step: 0.1 },
				follow: { label: "Follow the locator", type: "checkbox", value: existing ? existing.follow !== false : true },
				scale_blocks: { label: "Bigger the more ground it ate", type: "checkbox", value: existing ? existing.scale_by === "blocks" : false, condition: (f) => f.when === "impact" || f.when === "contact" },
				note: { label: "Note", type: "text", value: existing && existing.note ? existing.note : "" },
			},
			onConfirm(r) {
				const def = catalog.cues.find((c) => c.id === r.cue);
				const moment = r.when === "custom" ? String(r.custom).trim().toLowerCase() : r.when;
				if (r.when === "custom" && !/^[a-z][a-z0-9_]*$/.test(moment)) {
					Blockbench.showQuickMessage("Moment names are lowercase_with_underscores", 2500);
					return false;
				}
				const out = { at: r.when === "time" ? round3(r.seconds) : "@" + moment + (r.offset > 0 ? "+" + round3(r.offset) : ""), cue: r.cue, where: r.where };
				if (r.radius !== def.radius) out.radius = r.radius;
				if (r.intensity !== def.intensity) out.intensity = r.intensity;
				if (r.duration !== def.duration) out.duration = r.duration;
				if (!r.follow) out.follow = false;
				if (r.scale_blocks && (r.when === "impact" || r.when === "contact")) out.scale_by = "blocks";
				if (r.note) out.note = r.note;
				onDone(out);
			},
		}).show();
	}

	// ---- The panel ------------------------------------------------------------------------------

	function editCueFile(mutate) {
		const loaded = load();
		if (!loaded.file) return;
		mutate(loaded.data);
		writeCueFile(loaded.file, loaded.data);
		showPreviews();
		if (panel && panel.vue) panel.vue.refresh();
	}

	const component = {
		data() {
			return { clip: null, file: null, problem: "", rows: [], marks: {}, status: {}, attack: false, length: 0, windowStart: 0, stop: 0, preview: true, autoWrite: true, groundLocator: "", locators: [], vanilla: "", known: true, codeMoments: [] };
		},
		methods: {
			refresh() {
				this.preview = settings.preview;
				this.autoWrite = settings.autoWrite;
				this.groundLocator = settings.groundLocator;
				this.vanilla = settings.vanillaRp || "";
				this.locators = typeof Locator !== "undefined" ? Locator.all.map((l) => l.name) : [];
				this.clip = currentClip();
				let loaded;
				try {
					loaded = load();
				} catch (e) {
					this.problem = "Could not read the cue file: " + e.message;
					return;
				}
				this.file = loaded.file;
				if (!loaded.file) {
					this.problem = "No cue file found beside this project. Choose the *vfx_cues.json file.";
					this.rows = [];
					return;
				}
				this.problem = loaded.catalog ? "" : "The *vfx_catalog.json file is missing beside the cue file: run the build step that writes it.";
				this.status = {};
				for (const c of (loaded.catalog && loaded.catalog.cues) || []) this.status[c.id] = c.status;
				const info = clipInfo(loaded.catalog, this.clip);
				this.known = !loaded.catalog || !this.clip || !!info;
				this.attack = !!(info && info.attack);
				this.length = info ? info.length : 0;
				this.windowStart = info && info.stopWindowStart !== undefined ? info.stopWindowStart : 0;
				this.stop = info ? previewStop(info) : 0;
				const clipData = this.clip && loaded.data.clips[this.clip];
				this.marks = (clipData && clipData.marks) || {};
				const cues = (clipData && clipData.cues) || [];
				this.codeMoments = [];
				this.rows = cues
					.map((c, i) => {
						const at = parseAt(c.at);
						const base = at && at.kind === "moment" ? momentTime(info, clipData, at.moment) : 0;
						if (at && at.kind === "moment" && base === null) this.codeMoments.push(c.cue + " @" + at.moment);
						return { c, i, group: at && at.kind === "moment" ? "@" + at.moment : "Clip seconds", sort: at ? (at.kind === "time" ? at.seconds : (base || 0) + at.offset) : 0 };
					})
					.sort((a, b) => (a.group === b.group ? a.sort - b.sort : a.group === "Clip seconds" ? -1 : b.group === "Clip seconds" ? 1 : a.group < b.group ? -1 : 1));
			},
			groupStart(index) {
				return index === 0 || this.rows[index - 1].group !== this.rows[index].group;
			},
			label(c) {
				return typeof c.at === "number" ? c.at.toFixed(2) + " s" : String(c.at);
			},
			chooseFile() {
				Blockbench.import({ extensions: ["json"], type: "VFX cue file", readtype: "text" }, (files) => {
					if (!files[0] || !files[0].path) return;
					settings.cueFile = files[0].path;
					saveSettings();
					pack = undefined;
					showPreviews();
					this.refresh();
				});
			},
			chooseVanilla() {
				const dir = Blockbench.pickDirectory ? Blockbench.pickDirectory({ title: "Vanilla resource pack folder" }) : null;
				if (!dir) return;
				settings.vanillaRp = dir;
				saveSettings();
				pack = undefined;
				showPreviews();
				this.refresh();
			},
			setPreview(on) {
				settings.preview = on;
				saveSettings();
				if (on) showPreviews();
				else clearAllPreviews();
			},
			setAutoWrite(on) {
				settings.autoWrite = on;
				saveSettings();
			},
			setGround(name) {
				settings.groundLocator = name;
				saveSettings();
				showPreviews();
			},
			setStop(value) {
				const v = Math.min(this.length, Math.max(this.windowStart, Number(value)));
				stopAt.set(this.clip, v);
				this.stop = v;
				showPreviews();
				this.refresh();
			},
			add() {
				const loaded = load();
				if (!loaded.catalog || !this.clip) return;
				const clipData = loaded.data.clips[this.clip] || { cues: [] };
				cueDialog(loaded.catalog, clipInfo(loaded.catalog, this.clip), clipData, null, (out) =>
					editCueFile((data) => {
						data.clips[this.clip] = data.clips[this.clip] || { cues: [] };
						(data.clips[this.clip].cues = data.clips[this.clip].cues || []).push(out);
					}),
				);
			},
			edit(index) {
				const loaded = load();
				if (!loaded.catalog || !this.clip) return;
				const clipData = loaded.data.clips[this.clip];
				if (!clipData || !clipData.cues[index]) return;
				cueDialog(loaded.catalog, clipInfo(loaded.catalog, this.clip), clipData, clipData.cues[index], (out) =>
					editCueFile((data) => {
						data.clips[this.clip].cues[index] = out;
					}),
				);
			},
			duplicate(index) {
				editCueFile((data) => {
					const cues = data.clips[this.clip].cues;
					cues.splice(index + 1, 0, Object.assign({}, cues[index]));
				});
			},
			remove(index) {
				editCueFile((data) => {
					data.clips[this.clip].cues.splice(index, 1);
					if (data.clips[this.clip].cues.length === 0 && !data.clips[this.clip].marks) delete data.clips[this.clip];
				});
			},
			jump(index) {
				for (const [uuid, rec] of tracked) {
					if (!rec.items.some((it) => it.index === index && !it.rep)) continue;
					const fx = Animation.selected && Animation.selected.animators.effects;
					const kf = fx && fx.particle.find((k) => k.uuid === uuid);
					if (kf) {
						kf.select();
						Timeline.setTime(kf.time);
						Animator.preview();
					}
					return;
				}
			},
			markHere() {
				Blockbench.textPrompt("Moment name (lowercase_with_underscores)", "", (name) => {
					name = String(name || "").trim().toLowerCase();
					if (!/^[a-z][a-z0-9_]*$/.test(name) || name === "start") {
						Blockbench.showQuickMessage("Not a usable moment name", 2500);
						return;
					}
					editCueFile((data) => {
						data.clips[this.clip] = data.clips[this.clip] || { cues: [] };
						data.clips[this.clip].marks = Object.assign({}, data.clips[this.clip].marks, { [name]: round3(Timeline.time) });
					});
				});
			},
			rebuildPack() {
				const loaded = load();
				if (!loaded.file) return;
				ensurePack(loaded, true);
				showPreviews();
				Blockbench.showQuickMessage("Particles re-read from the repo", 1500);
			},
		},
		template: `
			<div style="padding: 6px 8px; display: flex; flex-direction: column; gap: 6px; overflow-y: auto;">
				<div v-if="problem" style="color: var(--color-warning, #e8b100);">{{ problem }}</div>
				<div style="display: flex; gap: 4px; flex-wrap: wrap;">
					<button :disabled="!clip || !file || !known" @click="add()">Add cue at playhead</button>
					<button :disabled="!clip || !file || !known" @click="markHere()">Mark moment here</button>
				</div>
				<label><input type="checkbox" :checked="preview" @change="setPreview($event.target.checked)"> Show cues on the timeline and play their particles</label>
				<label><input type="checkbox" :checked="autoWrite" @change="setAutoWrite($event.target.checked)"> Write timeline changes to the cue file</label>
				<div v-if="!clip" style="opacity: 0.7;">Select an animation.</div>
				<template v-else>
					<div><b>{{ clip }}</b> <span style="opacity: 0.7;">· {{ rows.length }} cue{{ rows.length === 1 ? "" : "s" }}</span></div>
					<div v-if="!known" style="color: var(--color-warning, #e8b100);">This animation isn't among the catalog's clips: cues on it would be rejected.</div>
					<div v-if="attack" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
						<span title="Where the terrain stops the arm, for @impact and @contact in the preview">Arm stops at</span>
						<input type="range" :min="windowStart" :max="length" step="0.05" :value="stop" @change="setStop($event.target.value)" style="flex: 1; min-width: 90px;">
						<span style="font-family: var(--font-code, monospace);">{{ stop.toFixed(2) }} s</span>
						<button @click="setStop(length)" title="Nothing stops it: the end of the clip">Full swing</button>
					</div>
					<div v-if="Object.keys(marks).length" style="opacity: 0.8;">Marks: <span v-for="(s, m) in marks" :key="m" style="margin-right: 8px;">@{{ m }} {{ s }} s</span></div>
					<div v-if="codeMoments.length" style="opacity: 0.8;">Not previewed (moments only code raises): {{ codeMoments.join(", ") }}</div>
					<template v-for="(row, n) in rows">
						<div v-if="groupStart(n)" :key="'g' + row.i" style="margin-top: 4px; font-weight: bold; opacity: 0.85;">{{ row.group }}</div>
						<div :key="row.i" style="display: flex; align-items: center; gap: 6px; padding: 3px 4px; border-radius: 4px; background: var(--color-back); cursor: pointer;" @click="jump(row.i)" title="Click: jump to it and select its keyframe">
							<span style="min-width: 84px; font-family: var(--font-code, monospace);">{{ label(row.c) }}</span>
							<span style="flex: 1; min-width: 0;">{{ row.c.cue }} <span style="opacity: 0.65;">· {{ row.c.where }}<template v-if="row.c.radius !== undefined"> · r{{ row.c.radius }}</template><template v-if="row.c.duration"> · {{ row.c.duration }} s</template></span>
								<span v-if="status[row.c.cue] === 'needs_art'" style="color: var(--color-warning, #e8b100);"> needs art</span></span>
							<i class="material-icons" style="cursor: pointer;" @click.stop="edit(row.i)" title="Edit">edit</i>
							<i class="material-icons" style="cursor: pointer;" @click.stop="duplicate(row.i)" title="Duplicate">content_copy</i>
							<i class="material-icons" style="cursor: pointer;" @click.stop="remove(row.i)" title="Delete">delete</i>
						</div>
					</template>
				</template>
				<details style="margin-top: 6px;">
					<summary style="cursor: pointer; opacity: 0.85;">Preview settings</summary>
					<div style="display: flex; flex-direction: column; gap: 5px; margin-top: 5px;">
						<div>Ground preview locator
							<select :value="groundLocator" @change="setGround($event.target.value)">
								<option value="">(the model's origin)</option>
								<option v-for="l in locators" :key="l" :value="l">{{ l }}</option>
							</select>
						</div>
						<div style="opacity: 0.8;">Vanilla RP: {{ vanilla || "not set (vanilla-textured particles draw untextured)" }}</div>
						<div style="display: flex; gap: 4px; flex-wrap: wrap;">
							<button @click="chooseVanilla()">Vanilla RP folder…</button>
							<button @click="chooseFile()">Cue file…</button>
							<button @click="rebuildPack()">Re-read particles</button>
						</div>
						<div style="opacity: 0.7; font-size: 0.9em;">{{ file || "" }}</div>
					</div>
				</details>
			</div>`,
	};

	// ---- Lifecycle --------------------------------------------------------------------------------

	function poll() {
		if (!panel || !panel.vue) return;
		const clip = currentClip();
		let mtime = 0;
		const file = cueFilePath();
		try {
			mtime = file ? fs.statSync(file).mtimeMs : 0;
		} catch (e) {
			mtime = 0;
		}
		if (clip !== lastClip || mtime !== lastMtime) {
			lastClip = clip;
			lastMtime = mtime;
			showPreviews();
			panel.vue.refresh();
		}
	}

	BBPlugin.register(PLUGIN_ID, {
		title: "VFX Cue Timeline",
		author: "Shapescape",
		icon: "auto_awesome",
		description: "Places particle cues on a model's animations from a cue file beside the model: plays their particles at their locators on the timeline and writes your timeline edits back to the file.",
		version: "1.0.0",
		variant: "desktop",
		min_version: "4.8.0",
		onload() {
			loadSettings();
			panel = new Panel(PLUGIN_ID, {
				name: "VFX Cues",
				icon: "auto_awesome",
				growable: true,
				condition: { modes: ["animate"] },
				default_position: { slot: "right_bar", float_position: [0, 0], float_size: [340, 460], height: 460 },
				component,
			});
			Blockbench.on("finished_edit", onFinishedEdit);
			Blockbench.on("display_animation_frame", drawRings);
			Blockbench.on("save_project", stripSavedProject);
			Blockbench.on("compile_bedrock_animation", stripExportedAnimation);
			pollId = setInterval(poll, 500);
		},
		onunload() {
			clearInterval(pollId);
			Blockbench.removeListener("finished_edit", onFinishedEdit);
			Blockbench.removeListener("display_animation_frame", drawRings);
			Blockbench.removeListener("save_project", stripSavedProject);
			Blockbench.removeListener("compile_bedrock_animation", stripExportedAnimation);
			clearAllPreviews();
			for (const r of rings) if (r.parent) r.parent.remove(r);
			if (panel) panel.delete();
		},
	});
})();
