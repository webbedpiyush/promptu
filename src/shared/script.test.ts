import { describe, expect, test } from "bun:test";
import { countWords, formatDuration, parseScript } from "./script";
import { DEFAULT_SETTINGS, normalizeSettings } from "./settings";

describe("parseScript", () => {
  test("blank lines split paragraphs; single newlines join lines", () => {
    const blocks = parseScript("Hello there\nfriend.\n\nSecond paragraph.");
    expect(blocks).toEqual([
      { kind: "para", parts: [{ cue: false, text: "Hello there friend." }] },
      { kind: "para", parts: [{ cue: false, text: "Second paragraph." }] },
    ]);
  });

  test("a lone '# ' line is a heading", () => {
    expect(parseScript("# Intro\n\nHi.")[0]).toEqual({ kind: "heading", text: "Intro" });
  });

  test("[brackets] and (parentheses) are cues", () => {
    const [block] = parseScript("Hi [smile] everyone (slow down) today.");
    expect(block.kind).toBe("para");
    if (block.kind !== "para") return;
    expect(block.parts.filter((p) => p.cue).map((p) => p.text)).toEqual(["[smile]", "(slow down)"]);
  });

  test("Windows line endings and bold markers", () => {
    expect(parseScript("**Bold** text\r\n\r\nNext")).toEqual([
      { kind: "para", parts: [{ cue: false, text: "Bold text" }] },
      { kind: "para", parts: [{ cue: false, text: "Next" }] },
    ]);
  });
});

describe("countWords", () => {
  test("counts spoken words only", () => {
    expect(countWords("# Title\n\nOne two [three four] five (six).")).toBe(3);
  });

  test("ignores stray punctuation", () => {
    expect(countWords("Wait — what? ... okay")).toBe(3);
  });

  test("empty script", () => {
    expect(countWords("   \n\n  ")).toBe(0);
  });
});

describe("formatDuration", () => {
  test("words at a speed as m:ss", () => {
    expect(formatDuration(150, 150)).toBe("1:00");
    expect(formatDuration(75, 150)).toBe("0:30");
    expect(formatDuration(0, 150)).toBe("0:00");
  });
});

describe("normalizeSettings", () => {
  test("fills defaults from nothing", () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  test("clamps out-of-range and bad values", () => {
    const s = normalizeSettings({ speedWpm: 9999, fontSize: "big", placement: "moon", mirror: 1 });
    expect(s.speedWpm).toBe(320);
    expect(s.fontSize).toBe(DEFAULT_SETTINGS.fontSize);
    expect(s.placement).toBe("camera");
    expect(s.mirror).toBe(true);
  });
});
