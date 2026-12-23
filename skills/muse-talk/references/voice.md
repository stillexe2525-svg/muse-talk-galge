# Making the voice

The character speaks with irodori-cpu in this VM. Its voice is a voice file that you make once and keep in
`/home/hatch/irodori/voices/<id>.voice.gguf`. The spare voice (chibi-tts) has two voices only, `mio` and `yamato`, and
sounds like another person; it is used only when irodori-cpu's voice is late.

## 1. Set up irodori-cpu

irodori-cpu has its own skill. Clone it and follow its "1. Set up, every time":

```sh
if [ -d /home/hatch/irodori-cpu/.git ]; then git -C /home/hatch/irodori-cpu pull -q --ff-only
else git clone -q --depth 1 https://github.com/nyosegawa/irodori-cpu /home/hatch/irodori-cpu; fi
```

Then read `/home/hatch/irodori-cpu/skills/irodori-cpu/SKILL.md` and set up as it says. Also fetch what muse-talk uses:

```sh
~/.local/bin/irodori-cpu pull irodori-tts-v5-mf fast-24k
```

## 2. Make the voice

Follow irodori-cpu's skill, "2. The voice" and "3. Making a voice to keep", with these choices:

- **A recording.** Only the user's own voice, or the voice of someone who agreed. Irodori-TTS's license forbids
  imitating a person without consent; decline otherwise.
- **Words.** Make candidates with `candidates.py --caption "<words>"`, give the user the files, and let them choose.
  You cannot hear them.
- Keep the chosen voice as `/home/hatch/irodori/voices/<id>.voice.gguf`, with its line in `voices/notes.md`.

For 逆瀬川ちゃん, the sample, use the words 「明るく若い女性の声。少し高めで、やわらかい」.

## 3. Use it

Write the path into the space's `server/src/character.json` as `voice.irodori.voiceFile`, then (re)start the server:

```sh
python3 /home/hatch/muse-talk/scripts/speak-reply.py --config <space>/server/src/character.json --setup
```

`speak-reply.py` restarts the server by itself when the voice file in `character.json` changes, but `--setup` does it
now, so that the next reply does not wait about 15 s for it.

`voice.styleByEmotion` sets how each emotion is spoken (irodori-cpu's `instructions`). Change the words if the user
finds an emotion overdone or too flat. Choose `voice.chibi.voice` (`mio` or `yamato`) by asking the user which of the two
spare voices is closer; `mio` is the default.
