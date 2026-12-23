// The ears: chibi-asr in a worker, listening to the microphone.
//
// The space's page may ship one JS bundle only, so client/build.mjs bundles
// this worker separately into dist/assets/ears.worker.data, with chibi-asr's
// wasm inlined as base64, and the page starts it from a Blob URL. The model
// file (int4, 18 MB) comes from Hugging Face once and is kept in the browser's
// cache by chibi-runtime, which checks its size and SHA-256.
//
// chibi-runtime's Listener ends an utterance where the speaker pauses, by the
// level of the audio, so no separate voice activity detector is needed.
//
// In:  {type:"load"}                  fetch the model and get ready
//      {type:"port", port}            the microphone's 16 kHz samples arrive here
//      {type:"mute", value}           while the character speaks: drop audio, forget the utterance
// Out: {type:"progress", fraction} {type:"ready"} {type:"partial", text}
//      {type:"final", text} {type:"error", message}

// @ts-ignore: plain JS of the npm package
import * as relaxedGlue from "../../../node_modules/chibi-runtime/dist/asr/web/relaxed/chibi_asr.js";
// @ts-ignore: plain JS of the npm package
import * as simdGlue from "../../../node_modules/chibi-runtime/dist/asr/web/simd/chibi_asr.js";
// @ts-ignore: a base64 string, by client/build.mjs's wasm plugin
import relaxedWasm from "../../../node_modules/chibi-runtime/dist/asr/web/relaxed/chibi_asr_bg.wasm";
// @ts-ignore: a base64 string, by client/build.mjs's wasm plugin
import simdWasm from "../../../node_modules/chibi-runtime/dist/asr/web/simd/chibi_asr_bg.wasm";
// @ts-ignore: plain JS of the npm package
import { fetchModel } from "../../../node_modules/chibi-runtime/js/fetch.mjs";
// @ts-ignore: plain JS of the npm package
import { place, relaxed } from "../../../node_modules/chibi-runtime/js/load.mjs";

type Listener = { push(samples: Int16Array): string; finish(): string; free(): void };
type Recognizer = { listen(pause?: number): Listener; recognize(samples: Int16Array): string };
type Heard = { utterances: { text: string }[]; partial: string };

const PAUSE = 0.7; // seconds of quiet that end an utterance

let recognizer: Recognizer | null = null;
let listener: Listener | null = null;
let muted = false;
let caption = "";

const post = (message: object) => (self as unknown as Worker).postMessage(message);

function bytesOf(base64: string): Uint8Array {
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function load() {
  if (recognizer) {
    post({ type: "ready" });
    return;
  }
  const glue = relaxed ? relaxedGlue : simdGlue;
  await glue.default({ module_or_path: bytesOf(relaxed ? relaxedWasm : simdWasm) });
  const model: Uint8Array = await fetchModel("chibi-asr:int4", {
    cache: true,
    progress: (fraction: number) => post({ type: "progress", fraction }),
  });
  place(glue, model);
  recognizer = glue.Recognizer.from_reserved() as Recognizer;
  // The first run compiles the busy code; do it now rather than on the first word.
  recognizer.recognize(new Int16Array(8000));
  listener = recognizer.listen(PAUSE);
  post({ type: "ready" });
}

function heard(result: Heard) {
  for (const u of result.utterances) {
    const text = u.text.trim();
    if (text) post({ type: "final", text });
  }
  if (result.partial !== caption) {
    caption = result.partial;
    post({ type: "partial", text: caption });
  }
}

function feed(samples: Float32Array) {
  if (!listener || muted) return;
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) pcm[i] = Math.max(-32768, Math.min(32767, Math.round((samples[i] ?? 0) * 32767)));
  heard(JSON.parse(listener.push(pcm)) as Heard);
}

function restart() {
  if (!recognizer) return;
  listener?.free();
  listener = recognizer.listen(PAUSE);
  if (caption) {
    caption = "";
    post({ type: "partial", text: "" });
  }
}

self.onmessage = (event: MessageEvent) => {
  const msg = event.data as { type: string; port?: MessagePort; value?: boolean };
  if (msg.type === "load") {
    load().catch((error: unknown) => post({ type: "error", message: error instanceof Error ? error.message : String(error) }));
  } else if (msg.type === "port" && msg.port) {
    msg.port.onmessage = (e: MessageEvent) => feed(e.data as Float32Array);
  } else if (msg.type === "mute") {
    muted = Boolean(msg.value);
    // What was heard while the character spoke is her own voice, or talk over
    // her: either way it is not the next thing to send.
    restart();
  }
};
