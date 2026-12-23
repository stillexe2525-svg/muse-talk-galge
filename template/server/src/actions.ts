// muse-talk: server actions.
//
// The page sends what the user said (talk). Muse's agent answers in a task:
// it sends the sentences with an emotion each (saveReply), speaks them with
// irodori-cpu in its own VM into <space>/shared/voice/turn-<id>-<n>.wav, and
// keeps what is worth remembering (remember). The page polls the turn, reads
// each sentence's voice through readVoice as it lands, and falls back to
// chibi-tts (chibiSpeak) for a sentence whose voice does not come in time.
//
// Actions the agent calls (saveReply, remember, voiceReady) must not call
// ctx.invalidateQueries(): the host would reload the page as each reply lands.
// The page polls instead.
import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import { contracts } from "@space/privileged";
import * as schema from "./schema";
import { character, EMOTIONS, isEmotion, replyPrompt, warmPrompt, type Segment } from "./talk";

const HISTORY_TURNS = 10;
const MEMORY_LIMIT = 40;
// Muse's VM restarts now and then (twice in an hour, once), and irodori-cpu serve with it.
const WARM_AFTER_MS = 10 * 60_000;

const segmentSchema = z.object({ emotion: z.string(), text: z.string() });
const turnSchema = z.object({
  id: z.number(),
  userText: z.string(),
  createdAt: z.string(),
  dispatched: z.boolean(),
  segments: z.array(segmentSchema).nullable(),
  repliedAt: z.string().nullable(),
  error: z.string().nullable(),
});

type TurnRow = typeof schema.turns.$inferSelect;

function parseSegments(json: string | null): Segment[] | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as Segment[];
  } catch {
    return null;
  }
}

function toTurn(row: TurnRow) {
  return {
    id: row.id,
    userText: row.userText,
    createdAt: row.createdAt.toISOString(),
    dispatched: row.dispatched === 1,
    segments: parseSegments(row.segments),
    repliedAt: row.repliedAt ? row.repliedAt.toISOString() : null,
    error: row.error,
  };
}

/** Sentences as the page will show and speak them: known emotions, no empty text. */
function normalize(segments: { emotion: string; text: string }[]): Segment[] {
  return segments
    .map((s) => ({ emotion: isEmotion(s.emotion) ? s.emotion : "neutral", text: s.text.trim() }))
    .filter((s) => s.text.length > 0) as Segment[];
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export const Actions = {
  getState: defineAction({
    description: "キャラクター、最近の会話、設定を返す。",
    request: z.object({}),
    response: z.object({
      turns: z.array(turnSchema),
      settings: z.record(z.string(), z.string()),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.turns).orderBy(desc(schema.turns.id)).limit(40);
      const settings = await db.select().from(schema.settings);
      return {
        turns: rows.reverse().map(toTurn),
        settings: Object.fromEntries(settings.map((s) => [s.key, s.value])),
      };
    },
  }),

  talk: defineAction({
    description: "ユーザーの話しかけを保存し、Muse のエージェントに返事を頼む。返事は saveReply で届く。",
    request: z.object({ text: z.string().trim().min(1).max(500) }),
    response: z.object({ turn: turnSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const history = await db.select().from(schema.turns).orderBy(desc(schema.turns.id)).limit(HISTORY_TURNS);
      const memories = await db.select().from(schema.memories).orderBy(asc(schema.memories.id)).limit(MEMORY_LIMIT);
      const [row] = await db
        .insert(schema.turns)
        .values({ userText: args.text, createdAt: new Date() })
        .returning();
      if (!row) throw new Error("話しかけを保存できませんでした");
      const prompt = replyPrompt({
        turnId: row.id,
        userText: args.text,
        history: history.reverse().map((t) => ({ userText: t.userText, segments: parseSegments(t.segments) })),
        memories: memories.map((m) => m.text),
      });
      let dispatched = false;
      let error: string | null = null;
      try {
        const result = await ctx.agent.spawnTask(prompt, { expectsAction: "saveReply", allowParallel: true });
        dispatched = result.ok;
        if (!result.ok) error = "Muse にタスクを渡せませんでした";
      } catch (e) {
        error = errorText(e);
      }
      const [updated] = await db
        .update(schema.turns)
        .set({ dispatched: dispatched ? 1 : 0, error })
        .where(eq(schema.turns.id, row.id))
        .returning();
      return { turn: toTurn(updated ?? row) };
    },
  }),

  warmVoice: defineAction({
    description: "ページを開いたときに、しばらく話していなければ、声の準備(speak-reply.py --setup)を Muse に頼む。",
    request: z.object({}),
    response: z.object({ started: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const saved = new Map<string, string>(rows.map((r) => [r.key, r.value]));
      if (saved.get("voice") === "off") return { started: false };
      const [last] = await db.select().from(schema.turns).orderBy(desc(schema.turns.id)).limit(1);
      const usedAt = Math.max(last ? last.createdAt.getTime() : 0, Number(saved.get("warmedAt") ?? 0));
      if (Date.now() - usedAt < WARM_AFTER_MS) return { started: false };
      // Written before the task starts, so that opening the page twice asks once.
      const value = String(Date.now());
      await db
        .insert(schema.settings)
        .values({ key: "warmedAt", value })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value } });
      const result = await ctx.agent.spawnTask(warmPrompt(), { expectsAction: "voiceReady", allowParallel: true });
      return { started: result.ok };
    },
  }),

  voiceReady: defineAction({
    description: "Muse のエージェントが、声の準備が終わったことを知らせる。",
    request: z.object({ ok: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler() {
      // The page reads the voice's state from shared/voice/status.json; this
      // only gives the task an action to end with.
      return { ok: true };
    },
  }),

  saveReply: defineAction({
    description: `Muse のエージェントが、${character.name}の返事を届けるためのアクション。segments は1文ごとの { emotion, text }。emotion は ${EMOTIONS.join(", ")} のどれか。`,
    request: z.object({
      turnId: z.number().int(),
      segments: z.array(segmentSchema).min(1).max(8),
    }),
    response: z.object({ ok: z.boolean(), segments: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const segments = normalize(args.segments);
      if (segments.length === 0) throw new Error("segments に文がありません");
      await db
        .update(schema.turns)
        .set({ segments: JSON.stringify(segments), repliedAt: new Date(), error: null })
        .where(eq(schema.turns.id, args.turnId));
      return { ok: true, segments: segments.length };
    },
  }),

  getTurn: defineAction({
    description: "1つのやりとりの今の状態を返す(ページが返事を待つあいだに呼ぶ)。",
    request: z.object({ turnId: z.number().int() }),
    response: z.object({ turn: turnSchema.nullable() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.turns).where(eq(schema.turns.id, args.turnId)).limit(1);
      return { turn: row ? toTurn(row) : null };
    },
  }),

  remember: defineAction({
    description: `${character.name}がユーザーについて覚えておくことを1つ足す。Muse のエージェントが呼ぶ。`,
    request: z.object({ text: z.string().trim().min(1).max(300) }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db.insert(schema.memories).values({ text: args.text, createdAt: new Date() }).returning();
      return { id: row?.id ?? 0 };
    },
  }),

  listMemories: defineAction({
    description: `${character.name}が覚えていることの一覧。`,
    request: z.object({}),
    response: z.object({ memories: z.array(z.object({ id: z.number(), text: z.string(), createdAt: z.string() })) }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.memories).orderBy(desc(schema.memories.id));
      return { memories: rows.map((r) => ({ id: r.id, text: r.text, createdAt: r.createdAt.toISOString() })) };
    },
  }),

  forget: defineAction({
    description: "覚えていることを1つ消す。",
    request: z.object({ id: z.number().int() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.memories).where(eq(schema.memories.id, args.id));
      return { ok: true };
    },
  }),

  clearHistory: defineAction({
    description: "会話の履歴を消す(覚えていることは残す)。",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.turns);
      return { ok: true };
    },
  }),

  setSetting: defineAction({
    description: "設定を1つ保存する。",
    request: z.object({ key: z.enum(["voice"]), value: z.string().max(20) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.settings)
        .values({ key: args.key, value: args.value })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value: args.value } });
      return { ok: true };
    },
  }),

  readVoice: defineAction({
    description: "エージェントが作った1文の声(WAVE)を読む。まだなければ found=false と、声の準備の状態を返す。",
    request: z.object({ name: z.string().regex(/^turn-\d+-\d+\.wav$/) }),
    response: z.object({ found: z.boolean(), audio: z.string(), status: z.string().nullable() }),
    privileged: [contracts.readVoice],
    async handler(ctx, args) {
      return ctx.executePrivileged(contracts.readVoice, { name: args.name });
    },
  }),

  chibiSpeak: defineAction({
    description: "予備の声(chibi-tts)で1文を読む。",
    request: z.object({ text: z.string().trim().min(1).max(400) }),
    response: z.object({
      ok: z.boolean(),
      audio: z.string(),
      sampleRate: z.number(),
      error: z.string().nullable(),
      ms: z.number(),
    }),
    privileged: [contracts.chibiSpeak],
    async handler(ctx, args) {
      return ctx.executePrivileged(contracts.chibiSpeak, { text: args.text, voice: character.voice.chibi.voice });
    },
  }),
} satisfies ActionsModule;
