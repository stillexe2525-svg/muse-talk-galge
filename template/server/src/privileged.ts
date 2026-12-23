// What runs behind the space, in the privileged handler.
//
// On Muse the handler starts afresh for every call, sees only the space's own
// folder (read-only), and cannot reach 127.0.0.1, so irodori-cpu cannot run
// here. The agent makes the voice in its own VM and writes WAVE files to
// <space>/shared/voice/; readVoice hands them to the page. chibi-tts, the
// spare voice, is small enough to load on every call from model files kept in
// <space>/voice/chibi/ (scripts/fetch-chibi.py puts them there).
//
// The schemas are written inside each contract: the build copies the text of
// the contract definitions alone, so a schema kept in a variable outside them
// is not found.
import { definePrivilegedContracts, definePrivilegedHandlers, z } from "@hatch/space-sdk";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const contracts = definePrivilegedContracts({
  readVoice: {
    request: z.object({ name: z.string().regex(/^turn-\d+-\d+\.wav$/) }),
    response: z.object({
      found: z.boolean(),
      audio: z.string(),
      status: z.string().nullable(),
    }),
    timeoutMs: 20_000,
  },
  chibiSpeak: {
    request: z.object({ text: z.string().min(1).max(400), voice: z.string().max(40) }),
    response: z.object({
      ok: z.boolean(),
      audio: z.string(),
      sampleRate: z.number(),
      error: z.string().nullable(),
      ms: z.number(),
    }),
    timeoutMs: 60_000,
  },
});

function voiceDir(): string {
  return join(process.cwd(), "shared", "voice");
}

function readText(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

function encodePcm(audio: Float32Array): string {
  const pcm = new Int16Array(audio.length);
  for (let i = 0; i < audio.length; i++) {
    const v = Math.max(-1, Math.min(1, audio[i] ?? 0));
    pcm[i] = Math.round(v * 32767);
  }
  return Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength).toString("base64");
}

type Speaker = { speak: (text: string, opts: { voice: string }) => { audio: Float32Array; sampleRate: number } };
type TtsModule = { load: (name: string, opts?: { base?: string }) => Promise<Speaker> };

export const handlers = definePrivilegedHandlers(contracts, {
  async readVoice({ name }) {
    const path = join(voiceDir(), name);
    // speak-reply.py writes each file under another name and renames it, so a
    // file that exists is complete.
    if (existsSync(path)) {
      return { found: true, audio: readFileSync(path).toString("base64"), status: null };
    }
    return { found: false, audio: "", status: readText(join(voiceDir(), "status.json")) };
  },

  async chibiSpeak({ text, voice }) {
    const startedAt = Date.now();
    try {
      // Imported by file URL from the space's node_modules: bundled into
      // server/dist, chibi-runtime looks for its wasm beside the bundle.
      const module = join(process.cwd(), "node_modules", "chibi-runtime", "js", "tts.mjs");
      const tts = (await import(pathToFileURL(module).href)) as TtsModule;
      const models = join(process.cwd(), "voice", "chibi");
      // Without the model files in the space, they come from Hugging Face on
      // every call, which takes seconds.
      const speaker = await tts.load("chibi-tts", existsSync(models) ? { base: pathToFileURL(models).href } : {});
      const { audio, sampleRate } = speaker.speak(text, { voice });
      return { ok: true, audio: encodePcm(audio), sampleRate, error: null, ms: Date.now() - startedAt };
    } catch (error) {
      return {
        ok: false,
        audio: "",
        sampleRate: 0,
        error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
        ms: Date.now() - startedAt,
      };
    }
  },
});
