// The conversation, as the skin sees it: one store that sends what the user
// says, waits for the character's reply, and says it sentence by sentence with
// the face following each sentence's emotion.
//
// The skin reads the state with useTalk() and calls the methods of `talk`.
import { useSyncExternalStore } from "react";
import { api } from "../api";
import { EMOTIONS, type Emotion, type Segment } from "../../../server/src/talk";
import { audioLevel, audioReady, playBuffer, stopAudio, unlockAudio } from "./audio";
import { replyVoice, sleep, type VoiceSource } from "./voice";

export { audioLevel, EMOTIONS };
export type { Emotion, Segment, VoiceSource };

export type Turn = {
  id: number;
  userText: string;
  createdAt: string;
  dispatched: boolean;
  segments: Segment[] | null;
  repliedAt: string | null;
  error: string | null;
};

export type Mood = "idle" | "waiting" | "speaking";

export type TalkState = {
  loaded: boolean;
  turns: Turn[];
  mood: Mood;
  emotion: Emotion;
  /** The sentence being said, or the last one said. */
  line: string | null;
  /** The turn being said. */
  speakingTurn: number | null;
  /** The voice saying it: the character's own, the spare one, or none. */
  voiceSource: VoiceSource | null;
  /** What went wrong, for the user to read. */
  notice: string | null;
  /** A reply is ready, but the browser allows sound only after a tap. */
  needsTap: boolean;
  voiceOn: boolean;
};

const FIRST_WAIT = 10_000; // ms for the first sentence's voice, from the reply's arrival
const NEXT_WAIT = 8_000; // ms for each later sentence's
const REPLAY_WAIT = 1_500; // ms when saying an old reply again: its files are there or gone
const POLL_REPLY = 1_000;
const REPLY_TIMEOUT = 120_000;
const RESUME_WITHIN = 3 * 60_000; // a reply still due when the page opens is waited for if this recent
const REST_AFTER = 5_000; // ms after a reply until the face is neutral again

/** How long to show a sentence that has no voice. */
function readingTime(text: string): number {
  return 600 + text.length * 110;
}

class TalkStore {
  private state: TalkState = {
    loaded: false,
    turns: [],
    mood: "idle",
    emotion: "neutral",
    line: null,
    speakingTurn: null,
    voiceSource: null,
    notice: null,
    needsTap: false,
    voiceOn: true,
  };
  private listeners = new Set<() => void>();
  private opened = false;
  /** Counts what the character is asked to do; only the latest run goes on. */
  private run = 0;
  private onTap: (() => void) | null = null;
  private restTimer: ReturnType<typeof setTimeout> | undefined;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  get = () => this.state;

  private set(patch: Partial<TalkState>) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }

  private putTurn(turn: Turn) {
    const { turns } = this.state;
    const known = turns.some((t) => t.id === turn.id);
    this.set({ turns: known ? turns.map((t) => (t.id === turn.id ? turn : t)) : [...turns, turn] });
  }

  /** End whatever is going on, and start a new run. Returns whether it is still the latest. */
  private begin(): () => boolean {
    const run = ++this.run;
    clearTimeout(this.restTimer);
    stopAudio();
    this.onTap?.();
    return () => run === this.run;
  }

  private fail(notice: string) {
    this.set({ mood: "idle", emotion: "troubled", notice });
  }

  // ----- opening -----

  /** Call once, when the skin mounts. */
  async load() {
    if (this.opened) return;
    this.opened = true;
    this.warm();
    document.addEventListener("visibilitychange", this.warm);
    try {
      const { turns, settings } = await api.getState({});
      this.set({ loaded: true, turns: turns as Turn[], voiceOn: settings.voice !== "off" });
    } catch (error) {
      this.fail(`会話を読み込めませんでした(${String(error)})`);
      return;
    }
    const last = this.state.turns.at(-1);
    const due = last && last.dispatched && !last.segments;
    if (due && this.state.mood === "idle" && Date.now() - Date.parse(last.createdAt) < RESUME_WITHIN) {
      const live = this.begin();
      this.set({ mood: "waiting", emotion: "thinking" });
      await this.waitForReply(last.id, live);
    }
  }

  /** Ask for the voice to be made ready; the server decides whether it is due. */
  private warm = () => {
    if (document.visibilityState !== "visible") return;
    api.warmVoice({}).catch(() => {
      // Only a head start: without it, the first reply uses the spare voice.
    });
  };

  // ----- talking -----

  /** Call from a tap or a key press, so that sound is unlocked too. */
  async send(text: string) {
    const userText = text.trim();
    if (!userText || this.state.mood === "waiting") return;
    void this.unlock();
    const live = this.begin();
    this.set({ mood: "waiting", emotion: "thinking", line: null, speakingTurn: null, notice: null });
    try {
      const turn = (await api.talk({ text: userText })).turn as Turn;
      if (!live()) return;
      this.putTurn(turn);
      if (turn.dispatched) await this.waitForReply(turn.id, live);
      else this.fail(turn.error ?? "Muse に届きませんでした");
    } catch (error) {
      if (live()) this.fail(`送れませんでした(${String(error)})`);
    }
  }

  private async waitForReply(turnId: number, live: () => boolean) {
    const deadline = Date.now() + REPLY_TIMEOUT;
    while (Date.now() < deadline) {
      await sleep(POLL_REPLY);
      const reply = await api.getTurn({ turnId }).catch(() => null); // a missed poll is asked again
      if (!live()) return;
      if (!reply) continue;
      const turn = reply.turn as Turn | null;
      if (!turn) break;
      if (turn.segments) {
        this.putTurn(turn);
        await this.say(turn, FIRST_WAIT);
        return;
      }
    }
    this.fail("返事が届きませんでした。もう一度話しかけてみてください。");
  }

  /** Say an old reply again. */
  replay(turnId: number) {
    const turn = this.state.turns.find((t) => t.id === turnId);
    if (!turn?.segments || this.state.mood === "waiting") return;
    void this.unlock();
    void this.say(turn, REPLAY_WAIT);
  }

  /** Stop saying the reply. */
  stop() {
    if (this.state.mood !== "speaking") return;
    this.begin();
    this.rest();
  }

  /** Call from a tap: allows sound, and lets a reply that waits for it go on. */
  async unlock() {
    if (await unlockAudio()) this.onTap?.();
  }

  async setVoice(on: boolean) {
    this.set({ voiceOn: on });
    if (!on) stopAudio();
    await api.setSetting({ key: "voice", value: on ? "on" : "off" });
  }

  async clearHistory() {
    this.begin();
    this.rest();
    this.set({ line: null, emotion: "neutral", notice: null });
    await api.clearHistory({});
    this.set({ turns: [] });
  }

  // ----- saying a reply -----

  private async say(turn: Turn, firstWait: number) {
    const segments = turn.segments ?? [];
    const live = this.begin();
    const voiceOf = replyVoice(turn.id, segments, live);
    const fetch = (index: number, wait: number) => (this.state.voiceOn ? voiceOf(index, wait) : null);

    let next = fetch(0, firstWait);
    for (const [index, segment] of segments.entries()) {
      const voice = await next;
      if (!live()) return;
      // The next sentence's voice is fetched while this one plays.
      next = index + 1 < segments.length ? fetch(index + 1, NEXT_WAIT) : null;
      if (voice?.buffer && !audioReady()) await this.tap();
      if (!live()) return;
      const buffer = this.state.voiceOn ? (voice?.buffer ?? null) : null;
      this.set({
        mood: "speaking",
        emotion: segment.emotion,
        line: segment.text,
        speakingTurn: turn.id,
        voiceSource: buffer ? (voice?.source ?? null) : "text",
        notice: null,
      });
      await (buffer ? playBuffer(buffer) : sleep(readingTime(segment.text)));
      if (!live()) return;
    }
    this.rest();
  }

  /** Wait until the user taps, or something else begins. */
  private async tap() {
    this.set({ needsTap: true });
    await new Promise<void>((resolve) => {
      this.onTap = resolve;
    });
    this.onTap = null;
    this.set({ needsTap: false });
  }

  private rest() {
    this.set({ mood: "idle", speakingTurn: null, voiceSource: null });
    this.restTimer = setTimeout(() => this.set({ emotion: "neutral" }), REST_AFTER);
  }
}

export const talk = new TalkStore();

export function useTalk(): TalkState {
  return useSyncExternalStore(talk.subscribe, talk.get, talk.get);
}
