# Research notes

Collected December 2026 before starting Promptu.

## The idea

> make a mac os screen reader like a teleprompter but which is not visible if I'm sharing the screen

…for every OS: macOS, Windows and Linux.

## Existing apps (all macOS only)

| App | Price | Notes |
|---|---|---|
| NotchPrompter | Free, MIT, macOS 15+ | Under-camera panel that blends into the notch; on-device voice-follow (skips, fillers, pauses); auto-scroll with countdown; records camera/screen with `.srt` subtitles; "screen light"; Markdown scripts synced via iCloud; global shortcuts. Source: github.com/magnram/notchprompter |
| Cue | Free, MIT, macOS 14+ | Thin strip under the notch; scrolls at a chosen wpm, ⌃⌥←/→ nudges; beta voice-follow; a helper can edit/scroll the script from a phone on the same Wi-Fi; fonts, weight, glow. Source: github.com/opixdown/cue |
| Aira | Free, macOS 14.4+ | Under-camera prompter, scrolls as you speak, on-device speech, no account. Built for HireVue interviews and presentations. |
| Notchie | $29.99 (Mac App Store, Setapp) | Notch teleprompter with voice-follow, macOS 14.6+ |
| CueNotch, GlassCue ($9.99), NotchPrompt, Upgaze, Avocado, Tellie Prompter | various | All Mac, all claim to be hidden from screen share |

**Takeaway:** on the Mac the core product (free, private, under the camera, hidden, voice-follow) is
already given away. Nobody covers Windows or Linux. That is Promptu's opening.

What people praise: eye contact (text right under the lens), "no account, no analytics", free / one-time
price, hidden from the call, global shortcuts that work while the call app is in front.

## Hiding a window from screen capture

### Windows
`SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE)` (Windows 10 2004+). The window is left out of
Windows Graphics Capture / desktop duplication, so Zoom, Teams, Meet and OBS don't see it.
Older Windows only has `WDA_MONITOR`, which shows a black box instead.

### macOS
`NSWindow.sharingType = .none`. Conflicting reports for macOS 15+:

- tauri-apps/tauri#14200 and electron/electron#48258 say ScreenCaptureKit ignores it from macOS 15 (or 15.4).
- NotchPrompter (requires macOS 15, updated Dec 2026) relies only on `.none`, and its own screenshot code
  has to switch to `.readOnly` first because "the window server hides it from capture otherwise".

So it hides the window from at least some modern capture paths, and may differ per capturing app.
Measure it with [`tools/captest`](../tools/captest) on each target (Zoom, Meet in Chrome, Teams, QuickTime, OBS).

### Linux
No standard mechanism.

- X11: any client can read the whole screen; nothing to opt out of.
- Wayland: capture goes through xdg-desktop-portal + PipeWire, and the compositor decides.
  Hyprland has a per-window `no_screen_share` rule. KWin (KDE) and Mutter (GNOME) have no equivalent yet.
- Workarounds: share a single window instead of the whole screen, or keep the prompter on a monitor you don't share.

## Sources

- https://github.com/webbedpiyush/invisible-window — the original test
- https://github.com/tauri-apps/tauri/issues/14200
- https://github.com/electron/electron/issues/48258
- https://developer.apple.com/forums/thread/792152
- https://github.com/magnram/notchprompter
- https://github.com/opixdown/cue
- https://discuss.kde.org/t/exclude-application-from-capture/34171
- https://forum.hypr.land/t/fr-whitelist-for-no-screen-share/1486
- Reddit launch posts for NotchPrompter, Cue and Aira (r/macapps, r/SideProject)
