# Making the faces

The page shows the character as a round face icon that changes with each sentence's emotion. You make ten images with
image generation, decide where to crop them by looking, and crop them with `scripts/faces.py`. An icon only needs the
face, so a close-up is fine; what matters is that the ten images frame the face the same way, so that switching between
them looks like one person changing expression.

The emotions, and the files the page imports (all ten must exist):

`neutral` `happy` `laugh` `shy` `surprised` `sad` `angry` `thinking` `troubled` `sleepy`

Keep the sources in `/home/hatch/muse-talk-data/<id>/faces-src/`, so that one expression can be remade later.

## 1. The base image (neutral)

If the user attached an image, pass it as the reference. Ask for a calm face, looking straight ahead, the whole head
with some margin, on a plain single-color background. Write the character's features out in words as well; the model
keeps them better that way. Example (逆瀬川ちゃん's):

```text
Use the attached image as the character reference. Draw the same original character: a girl with long silver-white twin tails tied with black ribbons, straight bangs, a small gold heart-shaped hair clip on the left side of her bangs, blue eyes, a black choker with a small bow, and a black top. Keep the same flat anime illustration style with clean lines and soft cel shading.

New image: a front-facing bust shot from the chest up, the head centered horizontally, both twin tails visible, looking straight at the viewer with a calm neutral expression, a soft closed-mouth smile at most. Plain flat dark navy blue background like the reference, no gradient, no white outline around the character, no props. No text, no watermark, no border.
```

Without an image, write the look in the same way and make two or three candidates; let the user choose one before
going on. Show the base to the user before making the rest: every other face copies it.

Muse's image generation may return another size than you asked (1600 × 1600 for 1024 × 1024), and may follow the
reference's framing more than the words. Neither matters, as long as the face is whole.

## 2. The other nine

Pass the base as the reference, and change only the expression:

```text
Edit the attached image. Change only the facial expression to: <expression>
Keep everything else exactly the same: the same character, the same framing and camera distance, the same head position and size in the frame, the same hair, <the character's hair ornaments and clothes>, the same flat <color> background, and the same art style. Do not add any text, symbols, sweat drops, effects or props.
```

| Emotion | `<expression>` |
|---|---|
| happy | a happy, bright smile with the mouth slightly open and eyes gently curved, cheeks a little more blushed. |
| laugh | laughing happily, eyes closed in upward crescent arcs, mouth wide open in a big cheerful laugh, cheeks blushed. |
| shy | shy and embarrassed, cheeks strongly blushed, eyes looking slightly to the side, a small bashful smile with the mouth closed. |
| surprised | surprised, eyes wide open, eyebrows raised high, mouth a small round open 'o' shape. |
| sad | sad, eyebrows drawn up in the middle, eyes slightly lowered and teary but no tears falling, mouth a small downturned line. |
| angry | pouting and a little angry in a cute way, eyebrows angled down toward the center, cheeks slightly puffed, mouth a small frown. |
| thinking | thinking, eyes looking up and to the side, one eyebrow slightly raised, mouth a small neutral line pushed to one side. |
| troubled | troubled and worried, eyebrows raised and drawn together, a weak uneasy smile, eyes slightly lowered. |
| sleepy | sleepy, eyelids half closed and drooping, relaxed eyebrows, mouth slightly open in a small soft yawn. |

Look at each result. Make it again if the character changed (hair, eyes, clothes), if text or effects appeared, or if
the head moved or changed size a lot. A small shift is fixed by cropping that image differently.

## 3. Crop

Draw a grid on the base, and read off a square that holds the whole head, from the top of the hair to just under the
chin, with the face in the middle:

```sh
python3 /home/hatch/muse-talk/scripts/faces.py grid neutral.png neutral-grid.png
```

Crop all ten with that square (`x,y,size`), and look at the sheet it writes:

```sh
python3 /home/hatch/muse-talk/scripts/faces.py crop --box 192,64,640 --out faces/ \
  neutral.png happy.png laugh.png shy.png surprised.png sad.png angry.png thinking.png troubled.png sleepy.png
```

If one face sits higher, lower or larger than the others in `faces/_sheet.png`, crop that image alone with its own box
(`--box sad=200,70,640`) and look again. If the mouth or chin is cut, make the square larger. Pillow is needed
(`python3 -m pip install --user pillow`).

## 4. Show the user

Show `faces/_sheet.png` and ask whether the faces are right. Remake any the user does not like (step 2 for that
emotion, then crop it with the same box). The ten `faces/<emotion>.webp` go to the space's
`client/src/character/faces/`.
