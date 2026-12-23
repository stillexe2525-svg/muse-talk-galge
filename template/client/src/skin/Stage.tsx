// The galge stage: the character standing in the room, and the dialogue
// window at the bottom of the screen.
//
// The standing picture is a stack of expression portraits that crossfade,
// like the original face icon did, only taller. Around it, the skin fakes
// Live2D: the picture breathes and sways on its own, leans a little toward
// the pointer, and bounces gently while she speaks, with a glow that
// follows her voice. The dialogue window types her line out; a click on
// the window shows the whole line at once. In chat mode the user's last
// message floats above the window, chat-style.
import { useEffect, useRef, useState } from "react";
import { character } from "../../../server/src/talk";
import { faceOf } from "../core/faces";
import { audioLevel, EMOTIONS, type Emotion, type Mood } from "../core/talk";

/** Writes the voice's loudness to --level on the element, every frame. */
function useVoiceLevel(active: boolean) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!active || !element) return;
    let level = 0;
    let frame = requestAnimationFrame(function tick() {
      level = level * 0.7 + audioLevel() * 0.3;
      element.style.setProperty("--level", level.toFixed(3));
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      element.style.setProperty("--level", "0");
    };
  }, [active]);
  return ref;
}

/** Leans the standing picture a little toward the pointer, smoothly. */
function usePointerLean() {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let frame = 0;
    const tick = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      element.style.setProperty("--lean-x", `${(x * 6).toFixed(2)}px`);
      element.style.setProperty("--lean-r", `${(x * 1.2).toFixed(3)}deg`);
      element.style.setProperty("--lean-y", `${(y * 3).toFixed(2)}px`);
      if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
      }
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      tx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      ty = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      kick();
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
  return ref;
}

const TYPE_MS = 30; // one character of the dialogue, in ms

/** Types a line into the dialogue window; a click shows it all. */
function useTypewriter(line: string | null, waiting: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    setCount(0);
    if (!line || waiting) return;
    const timer = setInterval(() => {
      setCount((current) => {
        if (current >= line.length) {
          clearInterval(timer);
          return current;
        }
        return current + 1;
      });
    }, TYPE_MS);
    return () => clearInterval(timer);
  }, [line, waiting]);
  return {
    shown: line ? line.slice(0, count) : "",
    typing: !!line && count < line.length,
    complete: () => {
      if (line) setCount(line.length);
    },
  };
}

export function Stage({
  mood,
  emotion,
  line,
  userText,
  chatMode,
}: {
  mood: Mood;
  emotion: Emotion;
  line: string | null;
  /** The user's latest message, shown chat-style in chat mode. */
  userText: string | null;
  chatMode: boolean;
}) {
  const portrait = useVoiceLevel(mood === "speaking");
  const lean = usePointerLean();
  const type = useTypewriter(mood === "waiting" ? null : (line ?? character.greeting), mood === "waiting");

  return (
    <main className="stage">
      <div className="tachie-lean" ref={lean}>
        <div className={`tachie is-${mood}`} ref={portrait} role="img" aria-label={character.name}>
          <div className="halo" />
          <div className="faces">
            {/* All expressions stay loaded, one over another, so that a change is a clean crossfade. */}
            {EMOTIONS.map((e) => (
              <img key={e} className={e === emotion ? "shown" : ""} src={faceOf(e)} alt="" />
            ))}
          </div>
        </div>
      </div>

      {chatMode && userText && (
        <p className="said user-line">{userText}</p>
      )}

      <button type="button" className="dialogue" onClick={type.complete} aria-label="セリフを全部表示する">
        <span className="nameplate">{character.name}</span>
        {mood === "waiting" ? (
          <span className="dots" role="img" aria-label="考え中">
            <i />
            <i />
            <i />
          </span>
        ) : (
          <span className="dialogue-text">
            {type.shown}
            {type.typing && <span className="caret" aria-hidden="true" />}
          </span>
        )}
        {!type.typing && mood !== "waiting" && <span className="next-mark" aria-hidden="true" />}
      </button>
    </main>
  );
}
