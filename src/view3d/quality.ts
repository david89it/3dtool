// The 3D quality setting. "Fast" keeps the view smooth on an iPad, "Beautiful"
// adds the effects that cost the most (ambient occlusion, bigger and softer
// shadows, rounded furniture edges, sharper pixels).
//
// It is automatic: the device is looked at once (touch screen or iPad, a weak
// or software GPU, little memory) and, over the first seconds of 3D, the real
// frame rate is sampled; a slow Beautiful view drops to Fast by itself. She can
// override it (Auto / Fast / Beautiful) with <QualitySetting/> or
// `useQualitySetting()`, for the Menu > Settings page. It is a viewing
// preference, so it lives outside the project (never saved with the flat or
// undone) and is remembered in this browser only.

import { create } from 'zustand';
import { isPhoneNow } from '../ui/phoneMode';

export type Quality = 'fast' | 'beautiful';
export type QualityMode = 'auto' | Quality;

export interface QualityProfile {
  /** Sun shadow map size in pixels. */
  shadowMap: number;
  /** Soft shadow blur radius. */
  shadowRadius: number;
  /** Screen-space ambient occlusion: contact shadows in corners and under furniture. */
  ao: boolean;
  /** Corner radius of furniture parts in mm (0 = sharp boxes). */
  bevelMm: number;
  /** Highest pixel ratio the canvas may use. */
  maxDpr: number;
  /** Multisampling for the post-processed picture. */
  msaa: number;
}

export const PROFILES: Record<Quality, QualityProfile> = {
  fast: { shadowMap: 1024, shadowRadius: 2, ao: false, bevelMm: 0, maxDpr: 1.5, msaa: 0 },
  beautiful: { shadowMap: 4096, shadowRadius: 5, ao: true, bevelMm: 6, maxDpr: 2, msaa: 4 },
};

/** What we can tell about the device without asking her. */
export interface DeviceInfo {
  coarsePointer?: boolean;
  maxTouchPoints?: number;
  platform?: string;
  /** GB of memory, where the browser says (Chrome only; rounded down to 8). */
  deviceMemory?: number;
  cores?: number;
  /** The graphics chip's name, where the browser says. */
  gpu?: string;
  /** A phone-sized screen (the viewer): always Fast. */
  phone?: boolean;
  /** Under test automation. */
  webdriver?: boolean;
}

const SOFTWARE_GPU = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i;
const WEAK_GPU = /mali-(4|t[4-7])|adreno \(tm\) [2-4]\d\d|powervr|videocore|intel.*(gma|hd graphics [2-4]\d{3})/i;

/** Fast or Beautiful for a device, with the reason in plain words. */
export function classifyDevice(d: DeviceInfo): { quality: Quality; reason: string } {
  if (d.webdriver) return { quality: 'fast', reason: 'automated browser' };
  if (d.phone) return { quality: 'fast', reason: 'phone' };
  const ipad = d.platform === 'MacIntel' && (d.maxTouchPoints ?? 0) > 1;
  if (d.coarsePointer || ipad) return { quality: 'fast', reason: 'touch screen' };
  if (d.gpu && SOFTWARE_GPU.test(d.gpu)) return { quality: 'fast', reason: 'no graphics card' };
  if (d.gpu && WEAK_GPU.test(d.gpu)) return { quality: 'fast', reason: 'basic graphics chip' };
  if (d.deviceMemory !== undefined && d.deviceMemory <= 2) return { quality: 'fast', reason: 'little memory' };
  if (d.cores !== undefined && d.cores <= 2) return { quality: 'fast', reason: 'slow processor' };
  return { quality: 'beautiful', reason: 'fast computer' };
}

/** Frames per second below which Beautiful is not smooth enough. */
export const SLOW_FPS = 24;
/** Samples (one per second, after the warm-up) needed before judging. */
export const FPS_SAMPLES = 4;

/** After sampling the frame rate: stay, or drop to Fast. Only ever goes down. */
export function fpsVerdict(samples: number[], current: Quality): Quality {
  if (current === 'fast' || samples.length < FPS_SAMPLES) return current;
  const sorted = [...samples].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return median < SLOW_FPS ? 'fast' : current;
}

const KEY = 'flatplan.quality3d';

function readMode(): QualityMode {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === 'fast' || stored === 'beautiful') return stored;
  } catch {
    /* private window: automatic */
  }
  return 'auto';
}

/** Read the device (the graphics chip is added later, once 3D has a context to ask). */
export function detectDevice(): DeviceInfo {
  if (typeof navigator === 'undefined') return {};
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    coarsePointer: typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches,
    maxTouchPoints: nav.maxTouchPoints,
    platform: nav.platform,
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    phone: isPhoneNow(),
    webdriver: !!nav.webdriver,
  };
}

let cachedDevice: ReturnType<typeof classifyDevice> | null = null;
const getDevice = () => (cachedDevice ??= classifyDevice(detectDevice()));

/** What a stored or automatic choice means right now. */
export function defaultQuality(): Quality {
  const m = readMode();
  return m === 'auto' ? getDevice().quality : m;
}

interface QualityState {
  /** What she chose: Auto (the default), or Fast / Beautiful to force it. */
  mode: QualityMode;
  /** What is in use now. */
  quality: Quality;
  /** Why Auto picked it, in plain words ("touch screen"). */
  reason: string;
  setMode: (m: QualityMode) => void;
  /** Older name for forcing one quality. */
  set: (q: Quality) => void;
  /** The graphics chip's name, from the 3D context (Auto only: a weak or software chip means Fast). */
  noteGpu: (name: string) => void;
  /** One frames-per-second reading from the running 3D view (Auto only). */
  sampleFps: (fps: number) => void;
}

const probe = { samples: [] as number[], seen: 0, done: false };

export const useQuality = create<QualityState>((set, get) => ({
  mode: readMode(),
  quality: defaultQuality(),
  reason: readMode() === 'auto' ? getDevice().reason : 'your choice',
  setMode: (mode) => {
    try {
      if (mode === 'auto') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, mode);
    } catch {
      /* not remembered */
    }
    probe.samples = [];
    probe.seen = 0;
    probe.done = mode !== 'auto';
    set(mode === 'auto' ? { mode, quality: getDevice().quality, reason: getDevice().reason } : { mode, quality: mode, reason: 'your choice' });
  },
  set: (q) => get().setMode(q),
  noteGpu: (name) => {
    const s = get();
    if (s.mode !== 'auto') return;
    const verdict = classifyDevice({ ...detectDevice(), gpu: name });
    if (verdict.quality === 'fast' && s.quality !== 'fast') set({ quality: 'fast', reason: verdict.reason });
  },
  sampleFps: (fps) => {
    const s = get();
    if (s.mode !== 'auto' || probe.done || fps < 1) return;
    probe.seen += 1;
    if (probe.seen <= 2) return; // shaders compiling and shadow maps filling: not representative
    probe.samples.push(fps);
    if (probe.samples.length < FPS_SAMPLES) return;
    probe.done = true;
    if (fpsVerdict(probe.samples, s.quality) === 'fast' && s.quality !== 'fast') set({ quality: 'fast', reason: 'it was running slowly' });
  },
}));

export const useProfile = (): QualityProfile => PROFILES[useQuality((s) => s.quality)];

/** For Menu > Settings: the choice, what it resolved to, and a plain-words summary. */
export function useQualitySetting() {
  const mode = useQuality((s) => s.mode);
  const quality = useQuality((s) => s.quality);
  const reason = useQuality((s) => s.reason);
  const setMode = useQuality((s) => s.setMode);
  const summary = mode === 'auto' ? `Automatic: using ${quality === 'fast' ? 'Fast' : 'Beautiful'} (${reason}).` : `Always ${mode === 'fast' ? 'Fast' : 'Beautiful'}.`;
  return { mode, quality, reason, setMode, summary };
}
