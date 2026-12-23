# Building the space

Make a TypeScript space with your usual space tools, named after `character.json`'s `title` (「逆瀬川ちゃんと話す」).
Its folder is `/home/hatch/workspace/ts-spaces/<slug>/` (below, `<space>`). Then lay the template over it, as follows.
Build and publish only with your space tools.

## 1. Files

`T` is `/home/hatch/muse-talk/template`.

| From `T/` | To `<space>/` | Kind |
|---|---|---|
| `server/src/actions.ts`, `privileged.ts`, `schema.ts`, `talk.ts` | `server/src/` (replace) | core |
| `server/src/character.json` | `server/src/` | the user's (write it for this character) |
| `drizzle/0002_muse_talk.sql` | `drizzle/`, as the migration after the scaffold's own, with its journal entry | core |
| `client/build.mjs` | `client/build.mjs` (replace) | core |
| `client/src/App.tsx`, `Widget.tsx` | `client/src/` (replace) | core |
| `client/src/core/` | `client/src/core/` | core |
| `client/src/skin/` | `client/src/skin/` | the user's (the look) |
| `client/src/character/faces/` | `client/src/character/faces/` (the ten faces you made) | the user's |

Keep the scaffold's `main.tsx`, `api.ts`, `theme.css`, `index.html` and `spaceTarget.ts`. The template imports `./api`
(`createActionClient<typeof Actions>()`) and expects `main.tsx` to render `App` (and `Widget` for `#hatch_view=widget`).

## 2. What the scaffold needs added

- `package.json`: add `"chibi-runtime": "0.4.0"` to `dependencies`. (It may be recorded as a `file:` path; either works.)
  After installing, check that `<space>/node_modules/chibi-runtime/js/tts.mjs` exists: the handler imports it from
  there by file URL, because bundling chibi-runtime into `server/dist` loses its wasm.
- A type declaration for images, if the scaffold has none, e.g. in `client/src/globals.d.ts`:
  `declare module "*.webp" { const src: string; export default src; }`
- `space.json`: give the space a description such as 「<name>と、声で話せるスペース」. If the scaffold declares widgets,
  keep them; `Widget.tsx` draws the face with the last reply.

## 3. character.json

Write it for this character (see SKILL.md for the fields). `install.spaceDir` must be `<space>` exactly: the reply's
task runs `speak-reply.py --config <space>/server/src/character.json`, and the script writes the voice under
`<space>/shared/voice/`. `install.repoDir` is `/home/hatch/muse-talk`.

## 4. Folders and models the handler reads

```sh
mkdir -p <space>/shared/voice
python3 /home/hatch/muse-talk/scripts/fetch-chibi.py <space>
```

`fetch-chibi.py` puts chibi-tts's models (10 MB) in `<space>/voice/chibi/`. Without them the spare voice still works,
but fetches the models from Hugging Face on every sentence, which takes seconds.

## 5. Build

Rules the build has enforced on Muse, which the template already follows; keep them when you edit:

- In `privileged.ts`, write each schema inside its contract. The build copies the text of the contract definitions
  alone, so a schema kept in a variable outside them is not found.
- Every `<input>` carries the SDK's field props: `{...FIELDS.talk.text}` with
  `const FIELDS = actionFields<typeof Actions>()` from `@hatch/space-sdk/fields` (imported `with { type: "macro" }`).
- `client/build.mjs` bundles the ears worker into `dist/assets/ears.worker.data` after the SDK's own build: the page may
  ship one JS bundle only.
- Actions that the agent calls (`saveReply`, `remember`, `voiceReady`) do not call `ctx.invalidateQueries()`: the host
  would reload the page as each reply lands. The page polls instead.

If the build fails for another reason, fix it without changing what the code does, and tell the user what you changed.
