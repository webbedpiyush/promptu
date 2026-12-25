# Changelog

All notable changes to Promptu. Versions follow [Semantic Versioning](https://semver.org).

## [Unreleased]

### Added
- A landing page (`site/`), published to GitHub Pages.
- Menu bar / tray icon: Open Promptu, Play / Pause, Back to the Top, Show / Hide Prompter, Quit.
- MIT licence.
- Draft GitHub Releases with installers for macOS (Apple Silicon and Intel), Windows and Linux when a version tag is pushed.
- Tests for script parsing and settings.

### Changed
- A redesigned editor: scripts listed with when they were last edited, a Play / Pause button with icons,
  settings in Reading, Panel and Behaviour groups, switches instead of checkboxes, and shortcuts shown as keys.
- macOS: the title bar blends into the window.
- The prompter: a handle to drag the floating panel by, and a softer progress bar.
- The editor's progress bar moves while the script scrolls, not only on play and pause.

### Fixed
- The 3-2-1 overlay never went away, so the script on the prompter was always dimmed.
- The saved reading speed went back to 140 wpm every time Promptu started.
- Closing the editor left Promptu running with no window. It now quits, and saves the script first.
- macOS: clicking the prompter took focus away from the call or presentation app.
- A floating prompter forgot where it was dragged.

## [0.1.0] — 2026-12-24

First working version.

### Added
- Prompter panel docked under the camera (blends into the MacBook notch) or floating.
- Hidden from screen sharing, screenshots and recordings on Windows (`WDA_EXCLUDEFROMCAPTURE`) and macOS (`sharingType = .none`); a note with workarounds on Linux.
- Auto-scroll at a words-per-minute speed, 3-2-1 countdown, progress bar, mirror mode.
- `[cues]`, `(cues)` and `# headings` in scripts.
- Editor with a script list; scripts are Markdown files in `Documents/Promptu`.
- Settings for speed, text size, width, height, opacity, countdown, placement, click-through.
- Global shortcuts with Control+Alt (⌃⌥ on a Mac).
- `tools/captest` to check whether a capture-hidden window is really hidden.
- CI builds for macOS, Windows and Linux.
