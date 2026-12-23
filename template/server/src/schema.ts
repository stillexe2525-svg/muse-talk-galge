import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** One exchange: what the user said, and the character's reply when it comes. */
export const turns = sqliteTable("turns", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userText: text("user_text").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  // 1 once spawnTask accepted the task.
  dispatched: integer("dispatched").notNull().default(0),
  // JSON of [{ emotion, text }], one element per sentence, from saveReply.
  segments: text("segments"),
  repliedAt: integer("replied_at", { mode: "timestamp_ms" }),
  error: text("error"),
});

/** What the character keeps about the user, written by the agent (remember). */
export const memories = sqliteTable("memories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

/** Per-space settings, such as whether the voice is on. */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
