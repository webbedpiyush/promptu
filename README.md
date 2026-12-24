# Promptu

An invisible teleprompter for **macOS, Windows and Linux**.

Your script sits in a small panel right under your camera, so you keep eye contact while you read.
The people on your call or in your recording don't see it: the panel is left out of screen sharing,
screenshots and recordings wherever the operating system allows it.

> Status: v0.1, early development.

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
cd src-tauri && cargo test
bun run tauri build    # installers in src-tauri/target/release/bundle
```

GitHub Actions builds macOS, Windows and Linux installers on every push (`.github/workflows/build.yml`).

### Layout

```
index.html, src/editor/     editor window: script list, editor, controls
prompter.html, src/prompter/ the prompter panel and its scrolling
src/shared/                 settings, event names, script parsing, shortcut labels
src-tauri/src/
  prompter.rs               creates the panel, docking, capture hiding, click-through
  platform.rs               macOS: above the menu bar, notch size
  storage.rs                scripts as .md files, settings JSON
  shortcuts.rs              global shortcuts
tools/captest/              check whether a capture-hidden window is really hidden
```

## Roadmap

- Voice-follow: scroll as you speak, with on-device speech recognition on every OS
- Phone remote over the local network
- A built-in "share check" that captures the screen and shows whether the prompter is visible

## Background

Promptu grew out of [webbedpiyush/invisible-window](https://github.com/webbedpiyush/invisible-window),
a Tauri test that showed a window can be hidden from screen capture on macOS and Windows.
