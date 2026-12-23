// The galge skin: a title screen, the room, the character standing in it,
// a dialogue window, and the composer — plus the two meters a galge
// wants, her mood and the affection meter.
//
// She can be talked to two ways. In voice mode she answers out loud, as
// muse-talk always did. In chat mode (the voice switch off) she answers in
// the dialogue window only, and what you said stays on the stage as a chat
// message. The composer's text field is the chat input either way; the
// microphone is there too, where the browser allows it.
//
// This folder is the whole look, and the part to change for a new one. What it
// may use of the rest is listed in skills/muse-talk/references/skin.md.
import { useCallback, useEffect, useRef, useState } from "react";
import { character } from "../../../server/src/talk";
import { faceOf } from "../core/faces";
import { talk, useTalk, type Emotion, type Mood } from "../core/talk";
import { clearChoices, useChoices } from "./choices";
import { Composer } from "./Composer";
import { ICONS } from "./icons";
import { LogPanel, MemoryPanel, SettingsPanel } from "./panels";
import { Room, useScene } from "./scene";
import { Stage } from "./Stage";
import { CSS } from "./style";

const PANELS = [
  { name: "log", label: "これまでの会話" },
  { name: "memory", label: "覚えていること" },
  { name: "settings", label: "設定" },
] as const;

type PanelName = (typeof PANELS)[number]["name"];

const STATUS: Record<Mood, string> = { idle: "お話しできます", waiting: "考えています", speaking: "話しています" };

// How a sentence's emotion moves the affection meter. Warm sentences add a
// little, cold ones take a little; the meter is this viewer's own, so it
// stays in the browser.
const AFFECTION_DELTA: Record<Emotion, number> = {
  happy: 2,
  laugh: 3,
  shy: 3,
  surprised: 1,
  neutral: 0,
  thinking: 0,
  sleepy: 0,
  sad: -1,
  troubled: -1,
  angry: -2,
};
const AFFECTION_KEY = "muse-talk-galge:affection";
const AFFECTION_START = 10;

function savedAffection(): number {
  try {
    const saved = Number(localStorage.getItem(AFFECTION_KEY));
    return Number.isFinite(saved) && saved >= 0 && saved <= 100 ? saved : AFFECTION_START;
  } catch {
    return AFFECTION_START;
  }
}

function useAffection(state: ReturnType<typeof useTalk>) {
  const [affection, setAffection] = useState(savedAffection);
  const counted = useRef("");
  useEffect(() => {
    if (!state.line || state.speakingTurn == null) return;
    const key = `${state.speakingTurn}:${state.line}`;
    if (counted.current === key) return;
    counted.current = key;
    const delta = AFFECTION_DELTA[state.emotion] ?? 0;
    if (delta === 0) return;
    setAffection((current) => {
      const next = Math.min(100, Math.max(0, current + delta));
      try {
        localStorage.setItem(AFFECTION_KEY, String(next));
      } catch {
        // not kept
      }
      return next;
    });
  }, [state.line, state.speakingTurn, state.emotion]);
  return affection;
}

export function Skin() {
  const state = useTalk();
  const { scene, choice, choose } = useScene();
  const [panel, setPanel] = useState<PanelName | null>(null);
  const [started, setStarted] = useState(false);
  const affection = useAffection(state);
  const choices = useChoices();
  const close = useCallback(() => setPanel(null), []);
  const chatMode = !state.voiceOn;

  useEffect(() => {
    document.title = character.title;
    void talk.load();
  }, []);

  // A choice is an offer for the next message; once she is thinking, it is gone.
  useEffect(() => {
    if (state.mood === "waiting") clearChoices();
  }, [state.mood]);

  const lastUserText = state.turns.at(-1)?.userText ?? null;

  return (
    <div className={`mt scene-${scene} ${panel ? "has-panel" : ""} ${affection >= 70 ? "is-warm" : ""}`} lang="ja">
      <style>{CSS}</style>
      <Room scene={scene} />

      <header className="topbar">
        <div className="who">
          <img src={faceOf("neutral")} alt="" />
          <div>
            <h1>{character.name}</h1>
            <p className={`is-${state.mood}`}>{STATUS[state.mood]}</p>
          </div>
        </div>
        <div className="affection" role="img" aria-label={`好感度 ${affection}`}>
          <span className="affection-heart">{ICONS.memory}</span>
          <span className="affection-bar">
            <span style={{ width: `${affection}%` }} />
          </span>
          <span className="affection-num">{affection}</span>
        </div>
        <nav>
          <button
            type="button"
            className="mode-toggle"
            aria-pressed={chatMode}
            aria-label={chatMode ? "チャットモード(文字で返事)。声モードに切り替える" : "声モード。チャットモード(文字で返事)に切り替える"}
            onClick={() => void talk.setVoice(chatMode)}
          >
            {chatMode ? "チャット" : "声"}
          </button>
          {PANELS.map(({ name, label }) => (
            <button
              key={name}
              className="round glass"
              aria-label={label}
              aria-expanded={panel === name}
              onClick={() => setPanel(panel === name ? null : name)}
            >
              {ICONS[name]}
            </button>
          ))}
        </nav>
      </header>

      <Stage mood={state.mood} emotion={state.emotion} line={state.line} userText={lastUserText} chatMode={chatMode} />

      {choices.length > 0 && state.mood === "idle" && (
        <div className="choices-row" role="group" aria-label="返事の選択肢">
          {choices.map((choiceOption) => (
            <button
              key={choiceOption.label}
              type="button"
              className="choice-button"
              onClick={() => {
                clearChoices();
                void talk.send(choiceOption.text);
              }}
            >
              {choiceOption.label}
            </button>
          ))}
        </div>
      )}

      <Composer state={state} />

      {!started && (
        <div className="title-screen">
          <div className="title-inner">
            <img className="title-face" src={faceOf("happy")} alt="" />
            <p className="title-kicker">Live2D風ギャルゲー</p>
            <h2 className="title-name">{character.title}</h2>
            <p className="title-greeting">{character.greeting}</p>
            <button
              type="button"
              className="button primary title-start"
              onClick={() => {
                setStarted(true);
                void talk.unlock();
              }}
            >
              はじめから
            </button>
            <p className="title-note">声でも、文字のチャットでも話せます</p>
          </div>
        </div>
      )}

      {panel === "log" && <LogPanel state={state} onClose={close} />}
      {panel === "memory" && <MemoryPanel onClose={close} />}
      {panel === "settings" && (
        <SettingsPanel voiceOn={state.voiceOn} scene={choice} onScene={choose} onClose={close} />
      )}
    </div>
  );
}
