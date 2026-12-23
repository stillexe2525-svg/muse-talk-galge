// The three panels: the conversation so far, what the character remembers, and
// the settings. A sheet from the bottom on a phone, a card at the side on a
// wide screen.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { character } from "../../../server/src/talk";
import { api } from "../api";
import { faceOf } from "../core/faces";
import { talk, type TalkState, type Turn } from "../core/talk";
import { ICONS } from "./icons";
import { SCENE_CHOICES, type SceneChoice } from "./scene";

function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="panel" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button className="round" aria-label="閉じる" onClick={onClose}>
            {ICONS.close}
          </button>
        </header>
        <div className="panel-body">{children}</div>
      </section>
    </>
  );
}

// ---------- the conversation ----------

function Reply({ turn, speaking, busy }: { turn: Turn; speaking: boolean; busy: boolean }) {
  if (!turn.segments) {
    return <p className="hint">{turn.error ? `届きませんでした(${turn.error})` : "返事はまだありません"}</p>;
  }
  return (
    <div className="reply">
      <img src={faceOf(turn.segments[0]?.emotion ?? "neutral")} alt="" />
      <div>
        <p>{turn.segments.map((s) => s.text).join("")}</p>
        <button className="button small" disabled={busy} onClick={() => (speaking ? talk.stop() : talk.replay(turn.id))}>
          {speaking ? ICONS.stop : ICONS.play}
          {speaking ? "止める" : "もう一度聞く"}
        </button>
      </div>
    </div>
  );
}

export function LogPanel({ state, onClose }: { state: TalkState; onClose: () => void }) {
  const end = useRef<HTMLDivElement | null>(null);
  const last = state.turns.at(-1);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [last?.id, last?.repliedAt]);
  return (
    <Panel title="これまでの会話" onClose={onClose}>
      {state.loaded && state.turns.length === 0 && <p className="hint">まだ何も話していません。</p>}
      {state.turns.map((turn) => (
        <article key={turn.id}>
          <p className="said">{turn.userText}</p>
          <Reply turn={turn} speaking={state.speakingTurn === turn.id} busy={state.mood === "waiting"} />
        </article>
      ))}
      <div ref={end} />
    </Panel>
  );
}

// ---------- what she remembers ----------

type Memory = { id: number; text: string };

export function MemoryPanel({ onClose }: { onClose: () => void }) {
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.listMemories({}).then(
      (r) => setMemories(r.memories),
      () => setFailed(true),
    );
  }, []);
  async function forget(id: number) {
    await api.forget({ id });
    setMemories((old) => old?.filter((m) => m.id !== id) ?? null);
  }
  return (
    <Panel title="覚えていること" onClose={onClose}>
      {failed && <p className="hint">読み込めませんでした。閉じて、もう一度開いてください。</p>}
      {memories?.length === 0 && (
        <p className="hint">まだ何も覚えていません。話しているうちに、{character.name}が大事なことを覚えていきます。</p>
      )}
      <ul>
        {memories?.map((memory) => (
          <li key={memory.id}>
            <span>{memory.text}</span>
            <button className="button small" onClick={() => void forget(memory.id)}>
              忘れてもらう
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ---------- settings ----------

function ClearHistory() {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button className="button" onClick={() => setAsking(true)}>
        履歴を消す
      </button>
    );
  }
  return (
    <div className="choices">
      <button className="button danger" onClick={() => void talk.clearHistory().then(() => setAsking(false))}>
        すべて消す
      </button>
      <button className="button" onClick={() => setAsking(false)}>
        やめる
      </button>
    </div>
  );
}

export function SettingsPanel({
  voiceOn,
  scene,
  onScene,
  onClose,
}: {
  voiceOn: boolean;
  scene: SceneChoice;
  onScene: (value: SceneChoice) => void;
  onClose: () => void;
}) {
  return (
    <Panel title="設定" onClose={onClose}>
      <div className="setting inline">
        <div>
          <h3>声で返事をする</h3>
          <p>オフにすると、文字だけで返事をします。</p>
        </div>
        <button
          role="switch"
          className="switch"
          aria-checked={voiceOn}
          aria-label="声で返事をする"
          onClick={() => void talk.setVoice(!voiceOn)}
        />
      </div>
      <div className="setting">
        <h3>部屋の時間</h3>
        <p>「自動」では、時刻に合わせて変わります。</p>
        <div className="segments" role="group" aria-label="部屋の時間">
          {SCENE_CHOICES.map(({ value, label }) => (
            <button key={value} aria-pressed={scene === value} onClick={() => onScene(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="setting">
        <h3>会話の履歴</h3>
        <p>消しても、{character.name}が覚えていることは残ります。</p>
        <ClearHistory />
      </div>
    </Panel>
  );
}
