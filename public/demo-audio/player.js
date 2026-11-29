import { clips } from './clips.js';

// Resume in the Start demo click so later turns can play without further taps.
let context, source;
let generation = 0;
export function startDemoAudio() {
  try {
    context ||= new AudioContext();
    context.resume().catch(() => {});
  } catch { /* Captions remain available when audio output is unavailable. */ }
}

export function stopDemoAudio() {
  generation++;
  if (source) { source.stop(); source = null; }
}

export async function speakDemoLine(who, text) {
  const file = clips[who + '|' + text];
  if (!file || context?.state !== 'running') return 'none';
  const token = generation;
  try {
    const response = await fetch(new URL(file, import.meta.url));
    if (!response.ok) return 'none';
    const audio = await context.decodeAudioData(await response.arrayBuffer());
    if (generation !== token) return 'stopped';
    const clip = context.createBufferSource();
    source = clip;
    clip.buffer = audio;
    clip.connect(context.destination);
    await new Promise(resolve => { clip.onended = resolve; clip.start(); });
    clip.disconnect();
    if (source === clip) source = null;
    return 'clip';
  } catch { return 'none'; }
}
