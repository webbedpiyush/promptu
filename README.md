# Promptu

An invisible teleprompter for **macOS, Windows and Linux**.

Your script sits in a small panel right under your camera, so you keep eye contact while you read.
The people on your call or in your recording don't see it: the panel is left out of screen sharing,
screenshots and recordings wherever the operating system allows it.

> Status: early development (v0.1).

## Why

Reading notes on a call or a recording makes your eyes drift away from the lens, and a normal
notes window shows up the moment you share your screen. Several Mac apps already solve this
(see [docs/research.md](docs/research.md)), but none of them run on Windows or Linux.
Promptu is built to work on all three.

## Background

This project grew out of [webbedpiyush/invisible-window](https://github.com/webbedpiyush/invisible-window),
a Tauri test that showed a window can be hidden from screen capture on macOS and Windows.
Promptu keeps that idea and builds the teleprompter around it.

## Plan for v0.1

- Prompter panel docked under the camera (blends into the notch on MacBooks that have one), or free-floating
- Hidden from screen capture: `WDA_EXCLUDEFROMCAPTURE` on Windows, `NSWindow.sharingType = .none` on macOS
- Auto-scroll at a words-per-minute speed, with a countdown
- Global hotkeys: play/pause, faster/slower, nudge back/forward, show/hide
- Scripts saved as Markdown files in a folder you can open
- Font size, width, height and opacity settings

Later: voice-follow scrolling (on-device speech recognition), a phone remote over the local network.
