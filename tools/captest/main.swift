// Usage: ./captest [seconds]   — shows a RED window (sharingType = .none) and a GREEN control window.
// Start a screen share / recording (Zoom, Meet in Chrome, Teams, QuickTime, OBS, Cmd+Shift+5) and look at what the viewer sees.
import AppKit
let secs = Double(CommandLine.arguments.dropFirst().first ?? "90") ?? 90
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
func make(_ x: CGFloat, _ color: NSColor, _ share: NSWindow.SharingType, _ label: String) -> NSWindow {
  let w = NSWindow(contentRect: NSRect(x: x, y: 300, width: 380, height: 220), styleMask: [.borderless], backing: .buffered, defer: false)
  w.backgroundColor = color; w.level = .floating; w.sharingType = share
  w.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
  let t = NSTextField(labelWithString: label); t.font = .boldSystemFont(ofSize: 26); t.textColor = .white
  t.frame = NSRect(x: 20, y: 90, width: 350, height: 40); w.contentView?.addSubview(t)
  w.orderFrontRegardless(); return w
}
let a = make(100, .systemRed, .none, "RED = should be hidden")
let b = make(540, .systemGreen, .readOnly, "GREEN = control")
print("Windows up for \(Int(secs))s. If the viewer sees RED, sharingType=.none is NOT hiding it from that app.")
DispatchQueue.main.asyncAfter(deadline: .now() + secs) { app.terminate(nil) }
_ = (a, b); app.run()
