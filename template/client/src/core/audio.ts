// Playing the character's voice.
//
// One AudioContext for the page, made on the first tap: a browser lets a
// context made during a tap keep playing later, when a reply arrives while
// nobody touches the page. Everything plays through an analyser, so the skin
// can read how loud the voice is (level) and move with it.

let context: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let current: AudioBufferSourceNode | null = null;
const samples = new Float32Array(1024);

function graph(): { ctx: AudioContext; out: AnalyserNode } {
  if (!context || !analyser) {
    context = new AudioContext();
    analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    analyser.connect(context.destination);
  }
  return { ctx: context, out: analyser };
}

/** Call from a tap. Returns whether sound can play now. */
export async function unlockAudio(): Promise<boolean> {
  const { ctx } = graph();
  if (ctx.state !== "running") {
    try {
      await ctx.resume();
    } catch {
      // stays suspended until a tap
    }
  }
  return ctx.state === "running";
}

export function audioReady(): boolean {
  return context?.state === "running";
}

function bytesOf(base64: string): Uint8Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/** A WAVE file (base64) as an AudioBuffer. */
export async function decodeWav(base64: string): Promise<AudioBuffer> {
  const bytes = bytesOf(base64);
  return graph().ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
}

/** Little-endian 16-bit mono PCM (base64) as an AudioBuffer. */
export function decodePcm(base64: string, sampleRate: number): AudioBuffer {
  const bytes = bytesOf(base64);
  const pcm = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  const buffer = graph().ctx.createBuffer(1, Math.max(1, pcm.length), sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < pcm.length; i++) data[i] = (pcm[i] ?? 0) / 32768;
  return buffer;
}

/** Play a buffer to its end, or until stopAudio(). */
export function playBuffer(buffer: AudioBuffer): Promise<void> {
  const { ctx, out } = graph();
  stopAudio();
  return new Promise((resolve) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(out);
    source.onended = () => {
      if (current === source) current = null;
      resolve();
    };
    current = source;
    source.start();
  });
}

export function stopAudio(): void {
  if (current) {
    const source = current;
    current = null;
    try {
      source.stop();
    } catch {
      // already ended
    }
  }
}

/** How loud the voice is right now, from 0 to about 1. */
export function audioLevel(): number {
  if (!analyser || !current) return 0;
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const v of samples) sum += v * v;
  return Math.min(1, Math.sqrt(sum / samples.length) * 4);
}
