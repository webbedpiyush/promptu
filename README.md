# Promptu

An invisible teleprompter for **macOS, Windows and Linux**.

Your script sits in a small panel right under your camera, so you keep eye contact while you read.
The people on your call or in your recording don't see it: the panel is left out of screen sharing,
screenshots and recordings wherever the operating system allows it.

**Website: [promptu.piyushtiwari.engineer](https://promptu.piyushtiwari.engineer/)**

> Status: v0.1, early development. See the [roadmap](#roadmap) and [CHANGELOG.md](CHANGELOG.md).

<p align="center">
  <img src="docs/screenshots/editor.png" alt="The Promptu editor: a list of scripts, the script being edited, and playback and panel settings" width="880">
</p>

<p align="center">
  <img src="docs/screenshots/prompter.png" alt="The prompter panel scrolling a script, with a cue in square brackets shown dimmed" width="560">
  <br>
  <sub>The prompter panel while it scrolls. It hangs under the camera, and screen sharing doesn't see it<br>(these screenshots were taken with <b>Hide from screen sharing</b> turned off).</sub>
</p>

## Demo

<p align="center">
  <a href="https://youtu.be/YViI2NctZE8">
    <img src="docs/demo/poster.jpg" alt="Promptu demo video: the prompter panel under the camera, and what the call sees when you share" width="880">
  </a>
  <br>
  <sub><a href="https://youtu.be/YViI2NctZE8">Watch the 34-second demo on YouTube</a> · or <a href="site/demo.mp4">download the MP4</a>.
  The video's source is <a href="docs/demo/video.html">docs/demo/video.html</a>.</sub>
</p>

## Download

Installers for macOS (Apple Silicon and Intel), Windows and Linux are attached to each
[release](https://github.com/webbedpiyush/promptu/releases). They are not code-signed yet:

- **macOS:** if Promptu "is damaged" or "can't be opened", right-click the app and choose **Open**,
  or run `xattr -cr /Applications/Promptu.app`.
- **Windows:** SmartScreen may warn about an unknown publisher: **More info → Run anyway**.

## Why

Reading notes on a call or a recording makes your eyes drift away from the lens, and a normal
notes window shows up the moment you share your screen. Several Mac apps already solve this
(see [docs/research.md](docs/research.md)), but none of them run on Windows or Linux.
Promptu is built to work on all three.

## What it does

- **Under the camera.** The panel hangs from the top centre of the screen. On a MacBook with a notch
  it sits above the menu bar and blends into the notch. Or switch to **Floating** and drag it anywhere.
- **Hidden from screen sharing.** On by default, for both the prompter and the editor (see the table below).
- **Scrolls at your speed.** Set words per minute; the editor shows the word count and how long the
  script takes to read. 3-2-1 countdown, progress bar, click the panel to pause, scroll wheel to move by hand.
- **Cues.** Text in `[brackets]` or `(parentheses)` is a note for you: shown dimmed, not counted as words.
  `# Heading` lines become section labels.
- **Scripts are Markdown files** in `Documents/Promptu`. Edit them in any app, sync the folder however you like.
  Deleted scripts go to `Documents/Promptu/.trash`.
- **Global shortcuts** that work while Zoom, Meet or Keynote is in front.
- **Doesn't steal focus.** On macOS the panel is a non-activating panel: clicking it to pause
  doesn't pull you out of the call app.
- **Menu bar / tray icon** with Play / Pause, Back to the Top, Show / Hide Prompter and Quit.
- A floating panel remembers where you dragged it.
- Text size, width, height, background opacity, mirror mode, click-through.

### Shortcuts

| Keys (⌃⌥ on a Mac, Ctrl+Alt elsewhere) | Action |
|---|---|
| Space | Play / pause |
| ↑ / ↓ | Faster / slower |
| ← / → | Back / forward |
| R | Back to the top |
| H | Show / hide the prompter |

## Hidden from screen sharing: per OS

| OS | How | Status |
|---|---|---|
| Windows 10 (2004+) / 11 | `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` | Hidden from Zoom, Teams, Meet, OBS |
| macOS | `NSWindow.sharingType = .none` | Hidden from many capture apps; reports differ for ScreenCaptureKit on macOS 15+. Check yours with [`tools/captest`](tools/captest) |
| Linux | No standard API | Not hidden. Share a single window instead of the whole screen, or keep the prompter on a screen you don't share. Hyprland: add a `no_screen_share` window rule for Promptu |

Both macOS and Windows use Tauri's `set_content_protected`, which makes exactly these calls.

## Develop

Needs [Rust](https://rustup.rs), [Bun](https://bun.sh) and the
[Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS.

```sh
bun install
bun run tauri dev      # run the app with hot reload
bun run typecheck      # TypeScript
bun run test           # script parsing and settings tests
cd src-tauri && cargo test
bun run tauri build    # installers in src-tauri/target/release/bundle
```

GitHub Actions builds macOS, Windows and Linux installers on every push (`.github/workflows/build.yml`).

The landing page is plain HTML, CSS and JS in `site/`. Preview it with `cd site && python3 -m http.server`;
`.github/workflows/pages.yml` publishes it to GitHub Pages when `site/` changes on `main`.

### Releasing

1. Bump the version in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json`,
   and add the changes to `CHANGELOG.md`.
2. Tag and push: `git tag v0.2.0 && git push origin v0.2.0`.
3. `.github/workflows/release.yml` builds every installer and attaches them to a **draft** release.
   Check it on GitHub, then publish it.

### Layout

```
index.html, src/editor/     editor window: script list, editor, controls
prompter.html, src/prompter/ the prompter panel and its scrolling
src/shared/                 settings, event names, script parsing, shortcut labels
src-tauri/src/
  prompter.rs               creates the panel, docking, capture hiding, click-through
  platform.rs               macOS: non-activating panel, above the menu bar, notch size
  storage.rs                scripts as .md files, settings JSON
  shortcuts.rs              global shortcuts
  tray.rs                   menu bar / tray icon
tools/captest/              check whether a capture-hidden window is really hidden
```

## Roadmap

Planned by version, not by date. Each version ships when it works on all three OSes.

### v0.1 — the core prompter (now)
- [x] Panel under the camera / in the notch, or floating
- [x] Hidden from screen capture on Windows and macOS
- [x] Words-per-minute scrolling, countdown, cues, mirror mode
- [x] Markdown scripts in a folder, autosave
- [x] Global shortcuts, menu bar / tray icon
- [x] CI builds and draft releases for macOS, Windows and Linux

### v0.2 — prove it's invisible
- [ ] Test hiding on real calls (Zoom, Meet, Teams, OBS, QuickTime) on macOS and Windows; publish the results in `tools/captest`
- [ ] Built-in **share check**: capture the screen and show whether the prompter is visible
- [ ] Choose which screen the panel docks to on multi-monitor setups
- [ ] First public release (`v0.1.0` tag) and a landing page

### v0.3 — voice-follow
- [ ] Scroll as you speak, with on-device speech recognition on every OS (whisper.cpp or similar)
- [ ] Keep the place when you skip a line, repeat yourself, or say "uh"

### v0.4 — remote control
- [ ] Phone remote over the local network: play / pause / speed, and edit the script live

### v1.0 — ready for everyone
- [ ] Code-signed and notarized macOS builds, signed Windows builds
- [ ] Auto-update
- [ ] Linux: Wayland compositors that support hiding (Hyprland `no_screen_share`, others as they add it)

## Background

Promptu grew out of [webbedpiyush/invisible-window](https://github.com/webbedpiyush/invisible-window),
a Tauri test that showed a window can be hidden from screen capture on macOS and Windows.
