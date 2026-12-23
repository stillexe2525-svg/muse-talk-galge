// The default skin's stylesheet, as a string the skin puts in a <style>.
// The colors are tokens on .mt, set per scene, so that the first blocks alone
// can change the whole look.
export const CSS = `
.mt {
  --text: #f4f5fb;
  --muted: rgba(236, 239, 250, 0.72);
  --glass: rgba(14, 19, 38, 0.55);
  --solid: #12172c;
  --fill: rgba(255, 255, 255, 0.09);
  --line: rgba(255, 255, 255, 0.14);
  --accent: #ffd38f;
  --on-accent: #2a1d08;
  --rim: conic-gradient(from 210deg, #c9d6ff, #6f86c9, #ffd38f, #c9d6ff);
  --halo: rgba(255, 214, 150, 0.6);
  --bubble: #f3f4f9;
  --on-bubble: #1c2233;
  --shade: linear-gradient(rgba(6, 9, 22, 0.5), transparent 26%, transparent 52%, rgba(6, 9, 22, 0.82));
  --base: #0b1024;

  /* Fixed to the screen: the host adds its own insets around the page, so a
     page as tall as the viewport would slide under its header. */
  position: fixed;
  inset: 0;
  display: grid;
  grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
  overflow: hidden;
  background: var(--base);
  color: var(--text);
  font: 15px/1.6 "Hiragino Maru Gothic ProN", "M PLUS Rounded 1c", "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
.mt.scene-evening {
  --glass: rgba(48, 24, 52, 0.5);
  --solid: #2f1b35;
  --accent: #ffb990;
  --on-accent: #3a1606;
  --rim: conic-gradient(from 210deg, #ffe0cf, #b07ab8, #ffb48a, #ffe0cf);
  --halo: rgba(255, 180, 140, 0.6);
  --bubble: #fbf4f3;
  --shade: linear-gradient(rgba(40, 18, 40, 0.35), transparent 26%, transparent 52%, rgba(28, 12, 34, 0.78));
  --base: #3a2140;
}
.mt.scene-day {
  --text: #1b2234;
  --muted: #56607a;
  --glass: rgba(255, 255, 255, 0.72);
  --solid: #fcfdff;
  --fill: rgba(47, 79, 143, 0.07);
  --line: rgba(20, 32, 70, 0.12);
  --accent: #2f4f8f;
  --on-accent: #ffffff;
  --rim: conic-gradient(from 210deg, #ffffff, #9fb6e8, #2f4f8f, #ffffff);
  --halo: rgba(120, 160, 255, 0.5);
  --bubble: #ffffff;
  --shade: linear-gradient(rgba(255, 255, 255, 0.15), transparent 26%, transparent 52%, rgba(240, 244, 252, 0.7));
  --base: #eef2fa;
}

/* ---------- basics ---------- */
.mt *, .mt *::before, .mt *::after { box-sizing: border-box; }
/* :where keeps the resets weaker than every rule below. */
:where(.mt) :where(h1, h2, h3, p, ul) { margin: 0; padding: 0; font: inherit; list-style: none; }
:where(.mt) :where(button) { min-height: 0; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
.mt button:disabled { cursor: default; opacity: 0.45; }
.mt :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.mt svg { width: 22px; height: 22px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.mt svg.solid { fill: currentColor; stroke: none; }

.round { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 50%; transition: background 0.2s, color 0.2s, opacity 0.2s, transform 0.15s; }
.button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; padding: 8px 18px;
  border-radius: 999px; background: var(--fill); font-size: 14px; line-height: 1.4; white-space: nowrap; transition: background 0.2s, transform 0.15s;
}
.mt .button svg { width: 18px; height: 18px; }
.button.small { min-height: 32px; padding: 5px 12px; font-size: 12px; color: var(--muted); }
.mt .button.small svg { width: 14px; height: 14px; }
.button.primary { background: var(--accent); color: var(--on-accent); font-weight: 700; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3); }
.button.danger { background: #c9403c; color: #fff; font-weight: 700; }
.round:not(:disabled):active, .button:not(:disabled):active { transform: scale(0.95); }
.glass, .who, .note { background: var(--glass); border: 1px solid var(--line); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); }
.said {
  width: fit-content; max-width: 84%; margin-left: auto; padding: 9px 15px; border-radius: 18px 18px 5px 18px;
  background: var(--accent); color: var(--on-accent); font-size: 14px; overflow-wrap: anywhere;
}

/* ---------- the room ---------- */
.room, .room picture, .room .shade { position: absolute; inset: 0; }
.room picture { opacity: 0; transition: opacity 1.6s; }
.room picture.shown { opacity: 1; }
.room img { display: block; width: 100%; height: 100%; object-fit: cover; }
.room .shade { background: var(--shade); }

/* ---------- top bar ---------- */
.topbar { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: calc(12px + env(safe-area-inset-top)) 16px 8px; }
.who { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 5px 18px 5px 5px; border-radius: 999px; }
.who img { width: 38px; height: 38px; border-radius: 50%; object-fit: cover; }
.who > div { min-width: 0; }
.who h1 { overflow: hidden; font-size: 15px; font-weight: 700; line-height: 1.35; text-overflow: ellipsis; white-space: nowrap; }
.who p { display: flex; align-items: center; gap: 6px; min-width: 8.5em; color: var(--muted); font-size: 11px; line-height: 1.4; white-space: nowrap; }
.who p::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: #45c486; transition: background 0.3s; }
.who p.is-waiting::before { background: var(--accent); animation: blink 1.2s ease-in-out infinite; }
.who p.is-speaking::before { background: #6ea8ff; }
@keyframes blink { 50% { opacity: 0.3; } }
.topbar nav { display: flex; gap: 8px; }
.topbar .round[aria-expanded="true"] { background: var(--accent); color: var(--on-accent); }

/* ---------- the stage ---------- */
/* The rows do not depend on what is in them, so the face never moves. */
.stage { position: relative; isolation: isolate; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 10px; min-height: 0; padding: 0 16px 10px; transition: padding 0.3s; }
.portrait { --size: clamp(110px, min(56vw, 34dvh), 280px); grid-row: 2; position: relative; width: var(--size); height: var(--size); padding: 6px; border-radius: 50%; background: var(--rim); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32); }
.halo { position: absolute; inset: -24%; z-index: -1; border-radius: 50%; background: radial-gradient(circle, var(--halo) 40%, transparent 70%); opacity: calc(0.3 + var(--level, 0) * 0.7); transform: scale(calc(0.94 + var(--level, 0) * 0.16)); }
.is-waiting .halo { animation: think 2.4s ease-in-out infinite; }
@keyframes think { 50% { opacity: 0.75; transform: scale(1.04); } }
.faces { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 50%; isolation: isolate; }
/* The new face fades in over the old one, which leaves only once it is covered. */
.faces img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 0s 0.22s; }
.faces img.shown { z-index: 1; opacity: 1; transition: opacity 0.22s; }

.speech { grid-row: 3; display: flex; justify-content: center; width: 100%; min-height: 0; padding-top: 24px; }
.bubble {
  position: relative; display: grid; align-self: flex-start; place-items: center; width: min(100%, 520px); min-height: 64px; max-height: 100%;
  padding: 16px 22px; border-radius: 24px; background: var(--bubble); color: var(--on-bubble); text-align: center; box-shadow: 0 14px 40px rgba(0, 0, 0, 0.22);
}
.bubble::before { content: ""; position: absolute; top: -9px; left: calc(50% - 11px); width: 22px; height: 10px; background: var(--bubble); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
.bubble p { max-height: 100%; overflow-y: auto; font-size: 17px; line-height: 1.75; overflow-wrap: anywhere; word-break: auto-phrase; text-wrap: balance; animation: appear 0.25s ease-out; }
@keyframes appear { from { opacity: 0; } }
.dots { display: flex; gap: 7px; }
.dots i { width: 9px; height: 9px; border-radius: 50%; background: #8a93ab; animation: hop 1.2s ease-in-out infinite; }
.dots i:nth-child(2) { animation-delay: 0.15s; }
.dots i:nth-child(3) { animation-delay: 0.3s; }
@keyframes hop { 0%, 60%, 100% { opacity: 0.45; } 30% { opacity: 1; transform: translateY(-5px); } }

/* ---------- the composer ---------- */
.composer { position: relative; z-index: 3; width: 100%; max-width: 668px; margin: 0 auto; padding: 0 14px calc(14px + env(safe-area-inset-bottom)); }
.messages { position: absolute; right: 14px; bottom: 100%; left: 14px; display: flex; justify-content: center; padding-bottom: 10px; pointer-events: none; }
.messages > * { pointer-events: auto; animation: appear 0.25s ease-out; }
.messages .said { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.note { padding: 5px 14px; border-radius: 999px; font-size: 12px; text-align: center; }
.composer form { display: flex; align-items: center; gap: 4px; padding: 5px; border: 1px solid var(--line); border-radius: 999px; background: var(--solid); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.22); transition: border-color 0.2s, box-shadow 0.2s; }
.composer form:focus-within { border-color: var(--accent); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.22), 0 0 0 3px color-mix(in srgb, var(--accent) 24%, transparent); }
/* The whole pill shows the focus. The host's own focus frame on the field is a
   rectangle that does not fit it, and needs !important to go. */
.composer input, .composer input:focus, .composer input:focus-visible {
  flex: 1; min-width: 0; height: 44px; margin: 0; padding: 0 8px 0 16px; border: 0 !important; border-radius: 999px; outline: 0 !important; box-shadow: none !important;
  background: transparent !important; color: var(--text); font: inherit; font-size: 16px; -webkit-appearance: none; appearance: none;
}
.composer input::placeholder { color: var(--muted); opacity: 1; }
.act { background: var(--accent); color: var(--on-accent); }
.act:disabled { background: var(--fill); color: var(--muted); }
.mic { color: var(--muted); }
.mic.is-loading { color: var(--accent); animation: blink 1.2s ease-in-out infinite; }
.mic.is-listening { background: color-mix(in srgb, var(--accent) 20%, transparent); color: var(--accent); animation: listen 1.8s ease-in-out infinite; }
@keyframes listen { 50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--accent) 16%, transparent); } }

/* ---------- panels ---------- */
.scrim { position: absolute; inset: 0; z-index: 1; }
.panel {
  position: absolute; right: 0; bottom: 0; left: 0; z-index: 2; display: flex; flex-direction: column; max-height: 66%;
  padding: 12px 16px calc(84px + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); border-radius: 26px 26px 0 0;
  background: var(--solid); box-shadow: 0 -16px 50px rgba(0, 0, 0, 0.28); animation: rise 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
}
@keyframes rise { from { opacity: 0; transform: translateY(24px); } }
.panel header { display: flex; align-items: center; justify-content: space-between; padding-left: 4px; }
.panel h2 { font-size: 16px; font-weight: 700; }
.panel-body { overflow-y: auto; overscroll-behavior: contain; padding: 4px; }
.hint { padding: 8px 0; color: var(--muted); font-size: 14px; }
.panel article { display: grid; gap: 10px; padding: 10px 0 14px; }
.reply { display: flex; align-items: flex-start; gap: 10px; max-width: 94%; }
.reply img { width: 36px; height: 36px; flex: none; border-radius: 50%; object-fit: cover; }
.reply p { margin-bottom: 6px; padding: 9px 15px; border-radius: 5px 18px 18px 18px; background: var(--fill); font-size: 14px; overflow-wrap: anywhere; }
.panel li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
.panel li:last-child { border-bottom: 0; }
.panel li span { min-width: 0; overflow-wrap: anywhere; }
.setting { display: grid; justify-items: start; padding: 14px 0; border-bottom: 1px solid var(--line); }
.setting:last-child { border-bottom: 0; }
.setting.inline { grid-template-columns: 1fr auto; align-items: center; gap: 16px; }
.setting h3 { font-weight: 700; }
.setting p { color: var(--muted); font-size: 13px; }
.setting > .button, .setting > .choices, .segments { margin-top: 10px; }
.choices { display: flex; gap: 8px; }
.segments { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; width: 100%; padding: 4px; border-radius: 14px; background: var(--fill); }
.segments button { min-height: 38px; border-radius: 10px; font-size: 14px; transition: background 0.2s; }
.segments button[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); font-weight: 700; }
.switch { position: relative; width: 52px; height: 32px; border-radius: 999px; background: color-mix(in srgb, var(--muted) 40%, transparent); transition: background 0.2s; }
.switch::after { content: ""; position: absolute; top: 4px; left: 4px; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25); transition: transform 0.2s; }
.switch[aria-checked="true"] { background: var(--accent); }
.switch[aria-checked="true"]::after { transform: translateX(20px); }

/* ---------- galge stage (standing picture + dialogue window) ---------- */
.tachie-lean { margin-top: auto; transform: translate(var(--lean-x, 0px), var(--lean-y, 0px)) rotate(var(--lean-r, 0deg)); will-change: transform; }
.tachie {
  --size: clamp(190px, min(64vw, 40dvh), 330px);
  position: relative; width: var(--size); height: calc(var(--size) * 1.12); padding: 6px;
  border-radius: 38px; background: var(--rim); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32);
  animation: breathe 3.2s ease-in-out infinite;
}
@keyframes breathe { 0%, 100% { transform: scale(1) rotate(-0.4deg); } 50% { transform: scale(1.015) rotate(0.4deg); } }
.tachie.is-speaking { animation: speak-bounce 0.9s ease-in-out infinite; }
@keyframes speak-bounce { 0%, 100% { transform: translateY(0) scale(1.01); } 50% { transform: translateY(-4px) scale(1.02); } }
.tachie.is-waiting { animation: breathe 4.6s ease-in-out infinite; }
.tachie .faces { border-radius: 32px; }
.tachie .faces img { transition: opacity 0s 0.24s; }
.tachie .faces img.shown { transition: opacity 0.24s; }
.is-warm .tachie { box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32), 0 0 42px var(--halo); }

.user-line { position: relative; z-index: 2; align-self: flex-end; margin-right: max(0px, calc(50% - 320px)); }

.dialogue {
  position: relative; z-index: 2; display: block; width: min(100%, 640px); min-height: 104px;
  padding: 24px 22px 18px; border-radius: 20px; background: var(--bubble); color: var(--on-bubble);
  text-align: left; box-shadow: 0 14px 40px rgba(0, 0, 0, 0.22); cursor: pointer;
}
.nameplate {
  position: absolute; top: -14px; left: 18px; padding: 3px 16px; border-radius: 999px;
  background: var(--accent); color: var(--on-accent); font-size: 13px; font-weight: 700; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
}
.dialogue-text { display: block; font-size: 17px; line-height: 1.75; overflow-wrap: anywhere; word-break: auto-phrase; }
.dialogue .dots { padding: 10px 0; }
.caret { display: inline-block; width: 2px; height: 1em; margin-left: 2px; vertical-align: -0.12em; background: currentColor; animation: blink 0.8s steps(1) infinite; }
.next-mark {
  position: absolute; right: 16px; bottom: 12px; width: 0; height: 0;
  border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 8px solid var(--on-bubble);
  opacity: 0.55; animation: next-bob 1.1s ease-in-out infinite;
}
@keyframes next-bob { 50% { transform: translateY(3px); } }

/* ---------- affection + mode toggle ---------- */
.affection { display: flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px; }
.affection-heart { display: grid; place-items: center; color: #ff7d9c; }
.affection-heart svg { width: 18px; height: 18px; }
.affection-bar { display: block; width: 84px; height: 8px; overflow: hidden; border-radius: 999px; background: var(--fill); }
.affection-bar > span { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #ff9eb5, #ff5d84); transition: width 0.4s ease; }
.affection-num { min-width: 2em; color: var(--muted); font-size: 12px; text-align: right; }
.mode-toggle {
  min-height: 36px; padding: 6px 14px; border: 1px solid var(--line); border-radius: 999px;
  background: var(--glass); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px);
  font-size: 13px; white-space: nowrap; transition: background 0.2s, transform 0.15s;
}
.mode-toggle:active { transform: scale(0.95); }

/* ---------- choices ---------- */
.choices-row { position: relative; z-index: 3; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; width: 100%; max-width: 668px; margin: 0 auto; padding: 0 14px 8px; }
.choice-button {
  min-height: 38px; padding: 7px 16px; border: 1px solid var(--line); border-radius: 999px;
  background: var(--solid); box-shadow: 0 8px 22px rgba(0, 0, 0, 0.2); font-size: 14px;
  transition: background 0.2s, transform 0.15s, border-color 0.2s;
}
.choice-button:hover { border-color: var(--accent); }
.choice-button:active { transform: scale(0.96); }

/* ---------- title screen ---------- */
.title-screen {
  position: absolute; inset: 0; z-index: 10; display: grid; place-items: center; padding: 24px;
  background: linear-gradient(rgba(6, 9, 22, 0.42), rgba(6, 9, 22, 0.66));
  -webkit-backdrop-filter: blur(5px); backdrop-filter: blur(5px); animation: appear 0.35s ease-out;
}
.title-inner { display: grid; justify-items: center; gap: 10px; max-width: 520px; text-align: center; color: #f4f5fb; }
.title-face { width: 118px; height: 118px; border-radius: 50%; object-fit: cover; padding: 4px; background: var(--rim); box-shadow: 0 14px 38px rgba(0, 0, 0, 0.4); }
.title-kicker { color: var(--accent); font-size: 13px; font-weight: 700; letter-spacing: 0.18em; }
.title-name { font-size: clamp(24px, 6vw, 38px); font-weight: 800; line-height: 1.35; }
.title-greeting { color: rgba(236, 239, 250, 0.85); font-size: 15px; }
.title-start { margin-top: 8px; min-height: 48px; padding: 10px 34px; font-size: 16px; }
.title-note { color: rgba(236, 239, 250, 0.65); font-size: 12px; }

@media (min-width: 960px) {
  .scrim { display: none; }
  .panel { top: calc(72px + env(safe-area-inset-top)); right: 20px; bottom: 88px; left: auto; width: 380px; max-height: none; padding-bottom: 12px; border: 1px solid var(--line); border-radius: 24px; }
  .has-panel .stage { padding-right: 420px; }
}

@media (prefers-reduced-motion: reduce) {
  .mt *, .mt *::before { animation: none !important; transition: none !important; }
}
`;
