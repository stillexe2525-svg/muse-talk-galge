# Changing the look (the skin)

Everything the user sees is in `<space>/client/src/skin/`. When the user asks for another look, change these files, and
nothing else. `client/src/core/` holds the conversation, the voice and the microphone; a change there breaks replies, and
an update of muse-talk overwrites it.

| File | What |
|---|---|
| `Skin.tsx` | the whole: the room, the top bar, the stage, the composer, the panels |
| `Stage.tsx` | the face and the bubble |
| `Composer.tsx` | the text field, the microphone, the button that sends or stops, and the messages above them |
| `panels.tsx` | the conversation so far, what she remembers, the settings |
| `scene.tsx`, `assets/` | the background for day, evening and night |
| `style.ts` | the stylesheet, as a string; the colors are tokens in its first blocks |
| `icons.tsx` | the icons |

A change of colors needs only the tokens in `style.ts`; another background only `assets/` and those tokens.

## What the skin gets from core

| Import | Gives |
|---|---|
| `useTalk()` from `../core/talk` | `mood` (`idle`, `waiting`, `speaking`), `emotion`, `line` (the sentence being said), `turns` (the history), `speakingTurn`, `voiceSource` (`irodori`, `chibi`, `text`), `notice` (what went wrong), `needsTap`, `voiceOn`, `loaded` |
| `talk` from `../core/talk` | `load()`, `send(text)`, `stop()`, `replay(turnId)`, `unlock()`, `setVoice(on)`, `clearHistory()` |
| `audioLevel()` from `../core/talk` | how loud the voice is now, 0 to about 1; read it every frame to move with the voice |
| `EMOTIONS` from `../core/talk`, `faceOf(emotion)` from `../core/faces` | the ten emotions, and the face image for each |
| `useEars()`, `ears` from `../core/ears` | the microphone: `status`, `partial`, `progress`, `error`; `start()`, `stop()` |
| `micSupport()` from `../core/input` | whether this screen can use a microphone at all |
| `character` from `../../../server/src/talk` | the name, greeting and the rest of `character.json` |
| `api` from `../api` | `listMemories`, `forget`, and the other actions |

The skin must call `talk.load()` once when it mounts, call `talk.send()` (or `talk.unlock()`) from a tap or key press so
that sound is allowed, and show `needsTap` as a button that calls `talk.unlock()`: a reply that arrives before any tap
cannot play until then.

## Keep these

- The text field carries `{...FIELDS.talk.text}` (see space.md); the build checks it.
- On a PC the space runs in a frame with no microphone and no clipboard. Do not make anything depend on either: show the
  microphone button only when `micSupport().usable`, and show text to select instead of a copy button.
- Show which voice is speaking when it is the spare one (`voiceSource === "chibi"`), so that the other voice does not
  surprise the user.
- Keep the face where it is, whatever she says: give it a place that does not depend on the length of the sentence, and
  float messages over the stage instead of putting them in the flow.
- Keep all ten faces in the page, one over another, and switch which is shown. Changing one image's `src` flickers.
- The host draws a rectangular focus frame on text fields. Turn it off on the field, and show the focus on the shape
  around it.
- Keep the root fixed to the screen (`position: fixed; inset: 0`). The host adds insets around the page, so a root of
  `100dvh` is taller than the screen, and its top slides under Muse's header.
- The phone is the main screen (portrait, about 390 px wide); check that nothing overflows there, and that the text field
  stays above the keyboard and the safe area (`env(safe-area-inset-bottom)`).

## Images

Use image generation for backgrounds and decorations; ask for no people, no text, and a calm, low-detail middle where
the face and the bubble go. The default skin has a room by a window for day, evening and night, each in portrait (for
phones) and landscape (for wide screens), as webp under 100 KB. Import images from `assets/` so that the bundler emits
them; do not link to outside URLs.

The default skin, 窓辺, is the reference for how the parts fit together. Read it before writing a new one.
