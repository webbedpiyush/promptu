export type Placement = "camera" | "free";

export interface Settings {
  /** Reading speed in words per minute. */
  speedWpm: number;
  fontSize: number;
  /** Panel size in logical pixels. */
  width: number;
  height: number;
  /** Background opacity of the panel, 0.3–1. */
  opacity: number;
  placement: Placement;
  /** Flip the text horizontally, for beam-splitter glass teleprompters. */
  mirror: boolean;
  /** Keep Promptu's windows out of screen sharing, screenshots and recordings. */
  hideFromCapture: boolean;
  /** Let clicks pass through the panel to the app underneath. */
  clickThrough: boolean;
  /** Seconds of 3-2-1 before scrolling starts from the top. 0 = none. */
  countdown: number;
}

export const DEFAULT_SETTINGS: Settings = {
  speedWpm: 140,
  fontSize: 22,
  width: 560,
  height: 190,
  opacity: 0.92,
  placement: "camera",
  mirror: false,
  hideFromCapture: true,
  clickThrough: false,
  countdown: 3,
};

export const LIMITS = {
  speedWpm: { min: 60, max: 320, step: 10 },
  fontSize: { min: 14, max: 64, step: 1 },
  width: { min: 320, max: 1400, step: 10 },
  height: { min: 100, max: 700, step: 10 },
  opacity: { min: 0.3, max: 1, step: 0.02 },
  countdown: { min: 0, max: 5, step: 1 },
} as const;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Fill in anything missing or out of range from a saved settings file. */
export function normalizeSettings(raw: unknown): Settings {
  const s = { ...DEFAULT_SETTINGS, ...(typeof raw === "object" && raw ? raw : {}) } as Settings;
  for (const [key, lim] of Object.entries(LIMITS) as [keyof typeof LIMITS, { min: number; max: number }][]) {
    const v = Number(s[key]);
    s[key] = Number.isFinite(v) ? clamp(v, lim.min, lim.max) : DEFAULT_SETTINGS[key];
  }
  if (s.placement !== "camera" && s.placement !== "free") s.placement = DEFAULT_SETTINGS.placement;
  for (const key of ["mirror", "hideFromCapture", "clickThrough"] as const) s[key] = Boolean(s[key]);
  return s;
}
