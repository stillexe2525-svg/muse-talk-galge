// The home-screen widget: the character's face with the last thing she said.
// The host draws it in place of the app (main.tsx chooses by #hatch_view).
// It is laid out by the box it is drawn in, not by the size's name, since real
// hosts vary: a small square stacks the face over the text, a wide one sets
// them side by side, and the text is cut to the lines that fit.
import { useEffect, useState } from "react";
import { character } from "../../server/src/talk";
import { api } from "./api";
import { faceOf } from "./core/faces";

const CSS = `
.mtw { position: fixed; inset: 0; container-type: size; overflow: hidden; color: #f4f5fb;
  background: linear-gradient(160deg, #1c2a55, #0d1430);
  font-family: "Hiragino Maru Gothic ProN", "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif; }
.mtw-in { height: 100%; box-sizing: border-box; padding: 12px; display: flex; align-items: center; gap: 12px; }
.mtw img { width: 72px; height: 72px; border-radius: 50%; flex: none; box-shadow: 0 0 0 3px rgba(255, 211, 143, 0.7); }
.mtw-text { min-width: 0; flex: 1; }
.mtw-name { font-weight: 700; font-size: 14px; line-height: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mtw-line { font-size: 13px; line-height: 19px; opacity: 0.85; overflow: hidden; overflow-wrap: anywhere;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; }
@container (max-width: 239px) {
  .mtw-in { flex-direction: column; justify-content: center; gap: 6px; text-align: center; }
  .mtw img { width: 56px; height: 56px; }
  .mtw-text { flex: none; width: 100%; }
  .mtw-line { font-size: 12px; line-height: 17px; -webkit-line-clamp: 2; }
}
@container (max-width: 239px) and (max-height: 139px) { .mtw-line { display: none; } }
@container (min-width: 240px) and (min-height: 260px) {
  .mtw-in { flex-direction: column; justify-content: center; text-align: center; }
  .mtw img { width: 128px; height: 128px; }
  .mtw-text { flex: none; width: 100%; }
}
`;

export function Widget() {
  const [last, setLast] = useState<{ emotion: string; text: string } | null>(null);
  useEffect(() => {
    void api.getState({}).then((s) => {
      const turn = [...s.turns].reverse().find((t) => t.segments && t.segments.length > 0);
      const segs: { emotion: string; text: string }[] = turn?.segments ?? [];
      const first = segs[0];
      if (first) setLast({ emotion: first.emotion, text: segs.map((x) => x.text).join("") });
    });
  }, []);
  return (
    <div className="mtw">
      <style>{CSS}</style>
      <div className="mtw-in">
        <img src={faceOf(last?.emotion ?? "happy")} alt="" />
        <div className="mtw-text">
          <div className="mtw-name">{character.name}</div>
          <div className="mtw-line">{last?.text ?? character.greeting}</div>
        </div>
      </div>
    </div>
  );
}
