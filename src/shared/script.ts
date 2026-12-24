/** Turning a Markdown-ish script into prompter blocks. */

export type Block =
  | { kind: "heading"; text: string }
  | { kind: "para"; parts: Part[] };

/** Text in [brackets] or (parentheses) is a cue for the speaker: shown dimmed, not counted as words. */
export type Part = { cue: boolean; text: string };

const CUE = /(\[[^\]]*\]|\([^)]*\))/g;

export function parseScript(source: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of source.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const text = chunk.trim();
    if (!text) continue;
    const heading = /^#{1,6}\s+(.*)$/.exec(text);
    if (heading && !text.includes("\n")) {
      blocks.push({ kind: "heading", text: heading[1] });
      continue;
    }
    const clean = text.replace(/\s*\n\s*/g, " ").replace(/\*\*|__/g, "");
    const parts: Part[] = clean
      .split(CUE)
      .filter(Boolean)
      .map((t) => ({ cue: /^[[(]/.test(t), text: t }));
    blocks.push({ kind: "para", parts });
  }
  return blocks;
}

/** Spoken words only (cues and headings excluded). */
export function countWords(source: string): number {
  let n = 0;
  for (const b of parseScript(source)) {
    if (b.kind !== "para") continue;
    for (const p of b.parts) if (!p.cue) n += p.text.split(/\s+/).filter((w) => /\w/.test(w)).length;
  }
  return n;
}

export function formatDuration(words: number, wpm: number): string {
  const secs = Math.round((words / Math.max(wpm, 1)) * 60);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export const WELCOME_SCRIPT = `# Welcome to Promptu

Hi! This panel sits right under your camera, so when you read it, it looks like you're looking at people.

The people on your call can't see it. Promptu is left out of screen sharing and recordings. (Try it: share your screen and check.)

Press Control + Alt + Space to start or pause (on a Mac that's Control + Option + Space). Control + Alt + Up and Down change the speed. Control + Alt + Left and Right nudge the text back or forward.

[pause] Text in square brackets or parentheses is a note for you. It's shown dimmed and not counted in the timing.

Write your own script in the editor. It's saved as a Markdown file you can open in any app.`;
