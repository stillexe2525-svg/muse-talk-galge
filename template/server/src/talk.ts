// What the server and the page share about a conversation, and the prompt the
// agent gets for each reply.
//
// spawnTask's task is taken by another agent, not by the conversation the user
// has with Muse: it knows neither the character nor what was said before. So
// the prompt carries the character, the latest turns and what the character
// remembers, and says exactly which three things to do.
import character from "./character.json";

export const EMOTIONS = [
  "neutral",
  "happy",
  "laugh",
  "shy",
  "surprised",
  "sad",
  "angry",
  "thinking",
  "troubled",
  "sleepy",
] as const;

export type Emotion = (typeof EMOTIONS)[number];

export type Segment = { emotion: Emotion; text: string };

export type Character = typeof character;

export { character };

export function isEmotion(value: string): value is Emotion {
  return (EMOTIONS as readonly string[]).includes(value);
}

/** The WAVE file the agent writes for a sentence, under <space>/shared/voice/. */
export function voiceFileName(turnId: number, index: number): string {
  return `turn-${turnId}-${index + 1}.wav`;
}

/** The task that gets the voice ready before the user speaks (warmVoice). */
export function warmPrompt(): string {
  const c = character;
  return `Muse のスペース「${c.title}」が開かれました。${c.name}がすぐ声で返事できるように、次の2つだけを行ってください。ユーザーへの報告は要りません。

1. 次のコマンドを1回だけ実行する。
   python3 ${c.install.repoDir}/scripts/speak-reply.py --config ${c.install.spaceDir}/server/src/character.json --setup
2. このスペースの voiceReady アクションを { "ok": true } で呼ぶ。コマンドが失敗したときは { "ok": false } で呼ぶ。`;
}

type PastTurn = { userText: string; segments: Segment[] | null };

function quote(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function replyPrompt(args: {
  turnId: number;
  userText: string;
  history: PastTurn[];
  memories: string[];
}): string {
  const c = character;
  const speak = `python3 ${c.install.repoDir}/scripts/speak-reply.py --config ${c.install.spaceDir}/server/src/character.json --turn ${args.turnId}`;
  const history = args.history
    .map((t) => {
      const reply = t.segments ? t.segments.map((s) => s.text).join("") : "(返事なし)";
      return `${c.userName}: ${quote(t.userText)}\n${c.name}: ${quote(reply)}`;
    })
    .join("\n");
  const memories = args.memories.length ? args.memories.map((m) => `- ${quote(m)}`).join("\n") : "(まだない)";

  return `あなたは、Muse のスペース「${c.title}」のキャラクター「${c.name}」として、ユーザーへの返事を1つ作ります。返事と声が届くまでの時間をユーザーが待っているので、下の3つだけを、この順に、間を空けずに行ってください。調べ物やほかの作業はしません。

## キャラクター
- 名前: ${c.name}
- 一人称: ${c.firstPerson}
- ユーザーの呼び方: ${c.userName}
- 人物: ${c.persona}
- 話し方: ${c.speakingStyle}

## ${c.name}が覚えていること
${memories}

## 最近の会話
${history || "(まだない)"}

## 今回の話しかけ
${c.userName}: ${quote(args.userText)}

## すること
1. ${c.name}として、1〜3文で返事を作り、このスペースの saveReply アクションを { "turnId": ${args.turnId}, "segments": [{ "emotion": "happy", "text": "1文目。" }, ...] } で呼ぶ。1文を1つの要素にする。emotion はその文の気持ちに合うものを次から選ぶ: ${EMOTIONS.join(", ")}。声に出して読むので、絵文字、顔文字、記号、URL、括弧書きは入れない。
2. 同じ文を声にする。文ごとに --seg 'emotion:文' を順に単一引用符で並べて、次のコマンドを1回だけ実行する(文に ' があれば取り除く)。失敗しても実行し直さない(ページが予備の声で読む)。
   ${speak} --seg 'happy:1文目。' --seg 'neutral:2文目。'
3. 今回の話しかけに、これからも覚えておくべきこと(${c.userName}の名前、好きなもの、予定、気持ちの変化など)があれば、remember アクションを { "text": "覚えること" } で呼ぶ。なければ何もしない。

調べ物や作業を頼まれたときは、ここでは引き受けず、「Muse のチャットで頼んでね」と返事の中で伝えてください。`;
}
