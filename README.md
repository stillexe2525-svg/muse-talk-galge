# muse-talk-galge ― いなりとおしゃべり 〜Live2D風ギャルゲー〜

[muse-talk](https://github.com/nyosegawa/muse-talk)（逆瀬川 @gyakuse さん作）をベースに、キャラクターをキツネ娘のAIアシスタント「いなり」に差し替え、Live2D風のギャルゲー要素を足した改造版です。

> **クレジット**：元のリポジトリは [nyosegawa/muse-talk](https://github.com/nyosegawa/muse-talk) です。本リポジトリはそのフォーク的改造版で、ライセンスは元の **Apache License 2.0** を継承します（[LICENSE](LICENSE) は元のまま保持）。会話・音声のコア（talk / voice / ears など）は元の仕組みをそのまま使っています。

## 何が増えたか（ギャルゲー要素）

- **疑似Live2D**：立ち絵が呼吸（3.2秒周期のスケール＋揺れ）し、ポインタの動きに合わせて少し傾いて視線を寄せ、発話中は小さく弾みます。表情の切り替えはクロスフェードです。実装は skin 側の CSS/JS のみで、コアには触っていません。
- **ダイアログ窓＋名前プレート**：画面下の横長ウィンドウに名前プレート「いなり」を付け、セリフはタイプライター表示（30ms/字、クリックで全表示）。
- **タイトル画面**：「はじめから」ボタンから始まるタイトル画面を追加。
- **選択肢UI**：返事側が選択肢を提示できる拡張ポイント（`template/client/src/skin/choices.ts`）を用意し、選択肢行から次の発言を送れます。
- **好感度メーター**：右上にハート＋バー＋数値。返事の感情で増減し、ブラウザに保存されます。高い状態（70以上）では立ち絵のまわりが温かく光ります。
- **チャット反応対応**：声で話す従来モードに加えて、**テキストチャットでも反応するモード**を追加しました。声／チャットの切替ボタンで声を切るとチャットモードになり、返事はダイアログ窓に文字で表示され、自分の発言がチャット風に画面へ残ります。入力は Composer のテキスト欄です（単体デモでも文字入力への反応が試せます）。

## キャラクター

- 名前：いなり（キツネ娘のAIアシスタント。大きな長いお耳と赤いフード、もふもふのしっぽ）
- 一人称「わたし」、大阪の関西弁でおっとり優しく話します。
- 設定は `template/server/src/character.json` にあります。

### 表情について

用意できた表情素材は **5種のみ**（neutral / happy / shy / surprised / sad）です。元の仕様の10感情のうち不足分は、近い表情へマッピングして代替しています（READMEに明記する約束どおりの一覧です）。

| 感情 | 使う表情 |
|---|---|
| neutral | neutral |
| happy | happy |
| laugh | happy |
| shy | shy |
| surprised | surprised |
| angry | surprised |
| sad | sad |
| troubled | sad |
| thinking | neutral |
| sleepy | neutral |

## 単体デモ（`demo/`）

Muse のランタイム無しで開ける静的デモです。台本で進む会話（タイプライター、クリック送り、選択肢分岐＋好感度増減、バックログ、表情クロスフェード、疑似Live2D）に加えて、**自由テキスト入力への定型応答分岐（チャット反応モード）**が試せます。キーワードに反応する返事と、数種のフォールバック返事（いずれも関西弁）を用意しています。

開き方：

```bash
cd demo
python3 -m http.server 8000
# ブラウザで http://localhost:8000/ を開く
```

（`file://` で直接開いても動く想定ですが、ローカルサーバー経由を推奨します。）

## 素材の data URI 化について

公開の都合上、表情画像と部屋背景はバイナリのままではなく、`scripts/embed-assets.py` で生成した data URI モジュールとして同梱しています。

- `template/client/src/character/faces-data.ts`（表情）
- `template/client/src/skin/assets-data.ts`（部屋背景）
- `demo/faces-data.js`（デモ用表情）

コード側（`core/faces.ts`、`skin/scene.tsx`）はこれらのモジュールを参照します。素材の原本（`faces-src/`、`assets-src/`）から再生成する場合は `scripts/embed-assets.py` を実行してください。なお、この公開リポジトリには一部のバイナリ素材（ドキュメント画像、サンプルキャラの画像、素材原本など）が含まれていません。コードは生成済み data モジュールを参照するため、テンプレートとしての整合性は保たれます。

## 元の muse-talk の使い方

スペースとしての組み立て方は元リポジトリの手順どおりです。Muse に次のように頼みます。

```text
https://github.com/nyosegawa/muse-talk を clone して(あれば pull して)、skills/muse-talk/SKILL.md に従って、わたしの話し相手のスペースを作って。
```

- 返事は Muse のエージェントがキャラクターとして書き、文ごとに感情が付いて顔が切り替わります。
- 声は [irodori-cpu](https://github.com/nyosegawa/irodori-cpu) で作ります。声が間に合わない文は予備の声（[chibi-tts](https://github.com/simulacra-inc/chibi-tts)）で読みます。
- 他人の声を、本人の同意なくまねることはできません（Irodori-TTS のライセンス）。

## ファイル

| パス | 中身 |
|---|---|
| `skills/muse-talk/` | Muse のエージェントが読む手順書（元のまま） |
| `template/` | スペースのテンプレート。`client/src/core/` が会話と声とマイク、`client/src/skin/` がガワ（ギャルゲー化はこちら） |
| `demo/` | ランタイム無しで開ける単体デモ |
| `scripts/speak-reply.py` | エージェントが返事の音声を作るスクリプト |
| `scripts/embed-assets.py` | 画像素材を data URI モジュールに変換するスクリプト |
| `scripts/fetch-chibi.py` | 予備の声のモデルを置くスクリプト |
| `scripts/faces.py` | 顔アイコンを切り抜くスクリプト |
| `examples/sakasegawa/` | 元のサンプルキャラクター（逆瀬川ちゃん）の作り方 |

## ライセンス

コードは Apache License 2.0 です（[LICENSE](LICENSE)）。irodori-cpu のモデル（Irodori-TTS）、chibi-tts と chibi-asr のモデルには、それぞれのライセンスがあります。

作者：stillexe2525-svg（改造部分）
