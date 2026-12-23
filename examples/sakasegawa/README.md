# サンプルのキャラクター: 逆瀬川ちゃん

muse-talk のサンプルのキャラクターです。顔アイコンを作る手順を試したときの画像と、そのときに使ったプロンプトと切り抜きの範囲を置いています。

![10の表情](sheet.png)

## 作り方

画像は OpenAI の `gpt-image-2.6-sunburst` で、1024 × 1024、背景は不透明、品質は high で作りました。1枚目に約40秒、残りの9枚は5枚ずつ並行して、合わせて約2分かかりました。作り直しはしていません。

1. 逆瀬川ちゃんの顔の絵([reference.jpg](reference.jpg)、400 × 400)を参照画像にして、基準になる neutral のバストアップを作りました。

   ```text
   Use the attached image as the character reference. Draw the same original character: a girl with long silver-white twin tails tied with black ribbons, straight bangs, a small gold heart-shaped hair clip on the left side of her bangs, blue eyes, a black choker with a small bow, and a black top. Keep the same flat anime illustration style with clean lines and soft cel shading.

   New image: a front-facing bust shot from the chest up, the head centered horizontally, both twin tails visible, looking straight at the viewer with a calm neutral expression, a soft closed-mouth smile at most. Plain flat dark navy blue background like the reference, no gradient, no white outline around the character, no props. No text, no watermark, no border.
   ```

2. neutral の1枚を参照画像にして、残りの9つの表情を作りました。`<表情>` のところだけを変えています。

   ```text
   Edit the attached image. Change only the facial expression to: <表情>
   Keep everything else exactly the same: the same character, the same framing and camera distance, the same head position and size in the frame, the same hair, twin tails, ribbons, heart hair clip, choker, clothes, the same flat dark navy background, and the same art style. Do not add any text, symbols, effects or props.
   ```

   | 表情 | `<表情>` に入れた文 |
   |---|---|
   | happy | a happy, bright smile with the mouth slightly open and eyes gently curved, cheeks a little more blushed. |
   | sad | sad, eyebrows drawn up in the middle, eyes slightly lowered and teary but no tears falling, mouth a small downturned line. |
   | surprised | surprised, eyes wide open, eyebrows raised high, mouth a small round open 'o' shape. |
   | laugh | laughing happily, eyes closed in upward crescent arcs, mouth wide open in a big cheerful laugh, cheeks blushed. |
   | shy | shy and embarrassed, cheeks strongly blushed, eyes looking slightly to the side, a small bashful smile with the mouth closed. |
   | angry | pouting and a little angry in a cute way, eyebrows angled down toward the center, cheeks slightly puffed, mouth a small frown. |
   | thinking | thinking, eyes looking up and to the side, one eyebrow slightly raised, mouth a small neutral line pushed to one side. |
   | troubled | troubled and worried, eyebrows raised and drawn together, a weak uneasy smile, eyes slightly lowered. |
   | sleepy | sleepy, eyelids half closed and drooping, relaxed eyebrows, mouth slightly open in a small soft yawn. |

   laugh から sleepy までの6枚では、末尾の禁止に「sweat drops」も加えました。

3. neutral に64 px ごとの目盛りを描き、それを見て、髪の上から顎の下までが入る正方形を `192,64,640` に決めました。10枚とも顔の位置がそろっていたので、同じ範囲で切り抜いています。

   ```sh
   python3 scripts/faces.py grid neutral.png neutral-grid.png --step 64
   python3 scripts/faces.py crop --box 192,64,640 --out faces neutral.png happy.png laugh.png shy.png surprised.png sad.png angry.png thinking.png troubled.png sleepy.png
   ```
