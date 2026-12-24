# captest — is a capture-hidden window really hidden?

A tiny macOS tool that shows two windows for a while:

- **RED** has `NSWindow.sharingType = .none` (what Promptu uses to hide the prompter)
- **GREEN** is a normal window, as a control

Start a screen share or recording, then look at what the other side sees.
If the viewer sees RED, that capture app is not honouring `.none`.

```sh
swiftc -O tools/captest/main.swift -o tools/captest/captest
./tools/captest/captest 90    # keep the windows up for 90 seconds
```

Record results here (macOS version, app, whole screen vs. window share, RED visible?):

| macOS | Capture app | Share type | RED visible? |
|---|---|---|---|
| | Zoom | whole screen | |
| | Google Meet (Chrome) | whole screen | |
| | Microsoft Teams | whole screen | |
| | QuickTime screen recording | whole screen | |
| | ⌘⇧5 screenshot | whole screen | |
| | OBS (macOS Screen Capture) | display | |

On Windows the same check is `WDA_EXCLUDEFROMCAPTURE`; Promptu's own window is the test there.
The original cross-platform test lives in [webbedpiyush/invisible-window](https://github.com/webbedpiyush/invisible-window).
