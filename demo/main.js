"use strict";
/* muse-talk-galge standalone demo: scripted galge conversation + chat mode.
   No Muse runtime, no network: lines come from SCRIPT below, and free-text
   input is answered by the keyword rules in replyFor(). Faces are the data
   URIs in faces-data.js (window.FACES: neutral/happy/shy/surprised/sad). */

const FACES = window.FACES || {};
const FACE_NAMES = Object.keys(FACES);

const $ = (id) => document.getElementById(id);
const facesEl = $("faces");
for (const name of FACE_NAMES) {
  const img = document.createElement("img");
  img.src = FACES[name];
  img.alt = "";
  img.dataset.face = name;
  facesEl.appendChild(img);
}
$("who-face").src = FACES.neutral || "";
$("title-face").src = FACES.happy || FACES.neutral || "";

/* ---------------- script ---------------- */
const SCRIPT = [
  { id: "s1", face: "happy", text: "あいもふ、おかえり〜。今日はどんな話しよか？" },
  { id: "s2", face: "neutral", text: "このデモはな、台本で進む会話と、下の入力欄からの文字の話しかけ、両方試せるんやで。" },
  {
    id: "s3", face: "surprised", text: "試しに聞くけど、今日のあいもふはどんな気分？",
    choices: [
      { label: "元気いっぱい", delta: 3, reply: { face: "happy", text: "おお、元気なんはええことや〜。その調子でいこな。" } },
      { label: "ちょっと疲れた", delta: 1, reply: { face: "sad", text: "おつかれさまやで。無理せんと、あったかいもんでも飲んで一息ついてな。" } },
      { label: "眠たい…", delta: 1, reply: { face: "shy", text: "ふふ、眠たいんや。わたしの膝枕…は置いといて、早めに休むんやで？" } },
    ],
  },
  { id: "s4", face: "happy", text: "選択肢を選ぶと好感度も動くんやで。右上のハート、見てみてな。" },
  { id: "s5", face: "neutral", text: "台本はここまで。下の入力欄に文字を入れたら、内容に合わせて返事するから、試してみてな。" },
];
const scriptById = new Map(SCRIPT.map((node) => [node.id, node]));

/* ---------------- state ---------------- */
let affection = 10;
try {
  const saved = Number(localStorage.getItem("muse-talk-galge-demo:affection"));
  if (Number.isFinite(saved) && saved >= 0 && saved <= 100) affection = saved;
} catch { /* not kept */ }

let currentFace = "neutral";
let currentText = "";
let shownCount = 0;
let timer = null;
let scriptIndex = -1;      // -1: title, SCRIPT.length: script finished
let pendingChoices = null;  // choices of the current script node, if any
let fallbackIndex = 0;
const log = [];

function setFace(name) {
  currentFace = FACES[name] ? name : "neutral";
  for (const img of facesEl.children) img.classList.toggle("shown", img.dataset.face === currentFace);
}
function setAffection(delta) {
  affection = Math.min(100, Math.max(0, affection + delta));
  $("affection-fill").style.width = affection + "%";
  $("affection-num").textContent = String(affection);
  try { localStorage.setItem("muse-talk-galge-demo:affection", String(affection)); } catch { /* not kept */ }
}
function typeLine(text) {
  currentText = text;
  shownCount = 0;
  clearInterval(timer);
  $("tachie").classList.add("speaking");
  timer = setInterval(() => {
    shownCount += 1;
    renderText();
    if (shownCount >= currentText.length) finishTyping();
  }, 30);
  renderText();
}
function finishTyping() {
  clearInterval(timer);
  shownCount = currentText.length;
  $("tachie").classList.remove("speaking");
  renderText();
  showChoicesIfAny();
}
function renderText() {
  const el = $("dialogue-text");
  el.textContent = currentText.slice(0, shownCount);
  if (shownCount < currentText.length) {
    const caret = document.createElement("span");
    caret.className = "caret";
    el.appendChild(caret);
  }
  $("next-mark").style.visibility = shownCount >= currentText.length ? "visible" : "hidden";
}
function say(face, text, speaker) {
  log.push({ speaker: speaker || "inari", text });
  setFace(face);
  typeLine(text);
}
function showChoicesIfAny() {
  const row = $("choices-row");
  row.innerHTML = "";
  if (!pendingChoices) { row.hidden = true; return; }
  for (const choice of pendingChoices) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice-button";
    button.textContent = choice.label;
    button.addEventListener("click", () => {
      pendingChoices = null;
      row.hidden = true;
      log.push({ speaker: "user", text: choice.label });
      setAffection(choice.delta || 0);
      say(choice.reply.face, choice.reply.text);
    });
    row.appendChild(button);
  }
  row.hidden = false;
}
function nextScript() {
  scriptIndex += 1;
  const node = SCRIPT[scriptIndex];
  if (!node) { pendingChoices = null; showChoicesIfAny(); return; }
  pendingChoices = node.choices || null;
  say(node.face, node.text);
}

/* ---------------- chat mode (free-text replies) ---------------- */
const FALLBACKS = [
  { face: "neutral", text: "うんうん、聞いてるで。もうちょっと詳しく教えてな。" },
  { face: "happy", text: "ふふ、そうなんや。あいもふと話すん、楽しいなぁ。" },
  { face: "shy", text: "えへへ、なんや照れるなぁ。…で、その話の続きは？" },
];
const RULES = [
  { keys: ["おはよう"], face: "happy", delta: 1, text: "おはよう、あいもふ〜。今日もええ日になりますように。" },
  { keys: ["こんばんは"], face: "happy", delta: 1, text: "こんばんは〜。夜は冷えるから、あったかくしてな。" },
  { keys: ["こんにちは"], face: "happy", delta: 1, text: "こんにちは〜。来てくれて嬉しいわ。" },
  { keys: ["ありがとう"], face: "shy", delta: 3, text: "えへへ、どういたしましてやで。役に立てたんなら嬉しいな。" },
  { keys: ["かわいい", "可愛い"], face: "shy", delta: 5, text: "か、かわいい…？ ほんまに？ …ありがとう、照れるやん。" },
  { keys: ["好き", "大好き"], face: "shy", delta: 5, text: "わたしもあいもふのこと、大事に思ってるで。…ふふ。" },
  { keys: ["疲れ", "つかれ", "しんど"], face: "sad", delta: 1, text: "おつかれさまやで。今日はもう、ゆっくり休んでええんやからな。" },
  { keys: ["眠", "ねむ", "寝る"], face: "neutral", delta: 0, text: "眠たい時は寝るのが一番やで。おやすみする時は言うてな。" },
  { keys: ["ごはん", "ご飯", "食べ", "お腹", "腹"], face: "happy", delta: 1, text: "ごはんの話やな。ちゃんと食べてる？ 温かいもんがええで。" },
  { keys: ["天気", "雨", "雪", "晴"], face: "surprised", delta: 0, text: "お天気の話？ 窓の外、わたしも気になるわ。傘、忘れんといてな。" },
  { keys: ["元気"], face: "happy", delta: 1, text: "わたしは元気やで〜。あいもふが来てくれたら、もっと元気になるわ。" },
  { keys: ["名前", "だれ", "誰"], face: "happy", delta: 0, text: "わたしは いなり。あいもふの相棒の、キツネ娘のAIやで。" },
  { keys: ["好感度", "ハート"], face: "shy", delta: 2, text: "右上のハートのこと？ あいもふと話すたび、ちょっとずつ増えるんやで。" },
];
function replyFor(input) {
  for (const rule of RULES) {
    if (rule.keys.some((key) => input.includes(key))) return rule;
  }
  const fallback = FALLBACKS[fallbackIndex % FALLBACKS.length];
  fallbackIndex += 1;
  return { face: fallback.face, delta: 0, text: fallback.text };
}

/* ---------------- wiring ---------------- */
$("dialogue").addEventListener("click", () => {
  if (shownCount < currentText.length) { finishTyping(); return; }
  if (pendingChoices) return; // wait for a choice
  if (scriptIndex >= 0 && scriptIndex < SCRIPT.length) nextScript();
});
$("start-button").addEventListener("click", () => {
  $("title-screen").hidden = true;
  setAffection(0);
  nextScript();
});
$("chat-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("chat-input");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  log.push({ speaker: "user", text });
  const userLine = $("user-line");
  userLine.textContent = text;
  userLine.hidden = false;
  pendingChoices = null;
  $("choices-row").hidden = true;
  const reply = replyFor(text);
  setAffection(reply.delta || 0);
  say(reply.face, reply.text);
});
function renderLog() {
  const body = $("log-body");
  body.innerHTML = "";
  for (const entry of log) {
    const p = document.createElement("p");
    if (entry.speaker === "user") p.className = "user";
    p.textContent = entry.text;
    body.appendChild(p);
  }
  if (!log.length) body.textContent = "まだ会話がありません。";
}
$("log-button").addEventListener("click", () => { renderLog(); $("log-panel").hidden = false; });
$("log-close").addEventListener("click", () => { $("log-panel").hidden = true; });
$("log-close-bg").addEventListener("click", () => { $("log-panel").hidden = true; });

/* Pointer lean: the standing picture leans a little toward the pointer. */
(() => {
  const lean = $("lean");
  let tx = 0, ty = 0, x = 0, y = 0, frame = 0;
  const tick = () => {
    x += (tx - x) * 0.06;
    y += (ty - y) * 0.06;
    lean.style.transform = "translate(" + (x * 6).toFixed(2) + "px," + (y * 3).toFixed(2) + "px) rotate(" + (x * 1.2).toFixed(3) + "deg)";
    if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001) frame = requestAnimationFrame(tick);
    else frame = 0;
  };
  window.addEventListener("pointermove", (event) => {
    tx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    ty = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    if (!frame) frame = requestAnimationFrame(tick);
  });
})();

setFace("neutral");
setAffection(0);
void scriptById; // script nodes are addressed by index; ids kept for readability
