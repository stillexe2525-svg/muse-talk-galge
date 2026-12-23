// Talking by voice, on screens where the microphone works (the Android app).
//
// The microphone runs in a 16 kHz AudioContext; an AudioWorklet passes its
// samples straight to the ears worker (./ears.worker.ts) over a MessagePort.
// When the worker hears the end of an utterance, the text goes to talk.send().
// While the character is thinking or speaking, the ears are muted: her voice
// from the speaker would otherwise be heard as the next thing the user said.
import { useSyncExternalStore } from "react";
import { talk } from "./talk";

export type EarsState = {
  status: "off" | "loading" | "listening" | "error";
  /** The utterance being heard, so far. */
  partial: string;
  /** Model download, 0 to 1, while loading. */
  progress: number;
  error: string | null;
};

// Passes the microphone to the MessagePort it is given, 1,024 samples (64 ms) at a time.
const WORKLET = `
class Mic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(1024);
    this.filled = 0;
    this.out = null;
    this.port.onmessage = ({ data }) => { if (data && data.port) this.out = data.port; };
  }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    let i = 0;
    while (i < channel.length) {
      const take = Math.min(channel.length - i, this.buffer.length - this.filled);
      this.buffer.set(channel.subarray(i, i + take), this.filled);
      this.filled += take;
      i += take;
      if (this.filled === this.buffer.length) {
        if (this.out) { const copy = this.buffer.slice(); this.out.postMessage(copy, [copy.buffer]); }
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor("mic", Mic);
`;

const GUARD_MS = 700; // after she stops, the echo of her last word fades

class EarsStore {
  private state: EarsState = { status: "off", partial: "", progress: 0, error: null };
  private listeners = new Set<() => void>();
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private unmuteTimer: ReturnType<typeof setTimeout> | undefined;
  private unsubscribeTalk: (() => void) | null = null;
  /** Counts starts and stops, so that a stop during a start wins. */
  private session = 0;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  get = () => this.state;

  private set(patch: Partial<EarsState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }

  private async startWorker(): Promise<void> {
    if (this.ready) return this.ready;
    this.ready = (async () => {
      const res = await fetch(new URL("./assets/ears.worker.data", self.location.href));
      if (!res.ok) throw new Error(`耳のプログラムを読めませんでした(${res.status})`);
      const code = await res.text();
      const worker = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })), { type: "module" });
      this.worker = worker;
      await new Promise<void>((resolve, reject) => {
        worker.onmessage = (e: MessageEvent) => {
          const msg = e.data as { type: string; fraction?: number; text?: string; message?: string };
          if (msg.type === "progress") this.set({ progress: msg.fraction ?? 0 });
          else if (msg.type === "ready") resolve();
          else if (msg.type === "error") reject(new Error(msg.message));
          else if (msg.type === "partial") this.set({ partial: msg.text ?? "" });
          else if (msg.type === "final" && msg.text) {
            this.set({ partial: "" });
            void talk.send(msg.text);
          }
        };
        worker.onerror = (e) => reject(new Error(e.message || "耳のプログラムが止まりました"));
        worker.postMessage({ type: "load" });
      });
    })().catch((error: unknown) => {
      this.ready = null;
      this.worker?.terminate();
      this.worker = null;
      throw error;
    });
    return this.ready;
  }

  /** Call from a tap. */
  async start() {
    if (this.state.status === "listening" || this.state.status === "loading") return;
    const session = ++this.session;
    const stopped = () => session !== this.session;
    this.set({ status: "loading", error: null, progress: 0 });
    void talk.unlock();
    try {
      // Ask for the microphone first, inside the tap, before the long model load.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      });
      if (stopped()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      await this.startWorker();
      if (stopped()) return;
      const ctx = new AudioContext({ sampleRate: 16000 });
      this.context = ctx;
      await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" })));
      if (stopped()) return;
      const node = new AudioWorkletNode(ctx, "mic");
      const channel = new MessageChannel();
      node.port.postMessage({ port: channel.port1 }, [channel.port1]);
      this.worker?.postMessage({ type: "port", port: channel.port2 }, [channel.port2]);
      ctx.createMediaStreamSource(stream).connect(node);
      this.followTalk();
      this.set({ status: "listening" });
    } catch (error) {
      if (stopped()) return;
      this.stopMicrophone();
      const e = error as { name?: string; message?: string };
      const message =
        e.name === "NotAllowedError" || e.name === "SecurityError"
          ? "マイクを使えませんでした。文字で話しかけてください。"
          : `声で話しかける準備ができませんでした(${e.message ?? String(error)})`;
      this.set({ status: "error", error: message });
    }
  }

  stop() {
    this.session += 1;
    this.stopMicrophone();
    this.set({ status: "off", partial: "" });
  }

  private stopMicrophone() {
    clearTimeout(this.unmuteTimer);
    this.unsubscribeTalk?.();
    this.unsubscribeTalk = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    void this.context?.close();
    this.context = null;
    // The worker and its model stay, so that listening again starts at once.
  }

  /** Mute while the character thinks or speaks, and a moment after. */
  private followTalk() {
    let last: boolean | null = null;
    const apply = () => {
      const busy = talk.get().mood !== "idle";
      if (busy === last) return; // act on changes only; talk's state changes often while she speaks
      last = busy;
      clearTimeout(this.unmuteTimer);
      if (busy) this.worker?.postMessage({ type: "mute", value: true });
      else this.unmuteTimer = setTimeout(() => this.worker?.postMessage({ type: "mute", value: false }), GUARD_MS);
    };
    apply();
    this.unsubscribeTalk = talk.subscribe(apply);
  }
}

export const ears = new EarsStore();

export function useEars(): EarsState {
  return useSyncExternalStore(ears.subscribe, ears.get, ears.get);
}
