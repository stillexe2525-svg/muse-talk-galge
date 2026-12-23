#!/usr/bin/env python3
"""Put chibi-tts's model files in the space's folder, for the spare voice.

The space's privileged handler starts afresh for every call, so without these
files chibi-runtime fetches the models from Hugging Face every time (about
8 s). With them in <space>/voice/chibi/, laid out as the Hugging Face
repositories are, it reads them from disk.

  python3 fetch-chibi.py <space folder>

The revisions, sizes and hashes are those of chibi-runtime 0.4.0's catalog,
the version the space's package.json names; each file is checked against them.
Only the Python standard library is used.
"""
import hashlib
import sys
import urllib.request
from pathlib import Path

FILES = [
    ("chibi-tts", "simulacra-inc/chibi-tts", "f1d97065f3bd87586e2af41aef24e9acc8569c95",
     "chibi-runtime/chibi-tts-int4.gguf", 3100096,
     "1679d028b8a70e3fe5838b1b96be94ec3f97dd375dfd7122b038b9cdd1004fe2"),
    ("chibi-yomi", "simulacra-inc/chibi-yomi", "d76d99c3c193db5bdd3086cb1723e80fb70749fd",
     "chibi-runtime/chibi-yomi-int4.gguf", 6764960,
     "a3257c28c7c8666c9918bcd59e9865098d94382af58bb515198816bade85a873"),
    ("chibi-yomi", "simulacra-inc/chibi-yomi", "d76d99c3c193db5bdd3086cb1723e80fb70749fd",
     "words.tsv", 193974,
     "81fe65501b38d1428b8b23b721163d4cd80a2add9789f30fa1b66f799c0e5c3e"),
]


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    root = Path(sys.argv[1]) / "voice" / "chibi"
    for name, repo, revision, file, size, digest in FILES:
        target = root / name / file
        if target.exists() and target.stat().st_size == size and sha256(target) == digest:
            print(f"ok      {target}")
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        url = f"https://huggingface.co/{repo}/resolve/{revision}/{file}"
        tmp = target.with_name(target.name + ".part")
        with urllib.request.urlopen(url, timeout=120) as res, open(tmp, "wb") as out:
            while chunk := res.read(1 << 20):
                out.write(chunk)
        if tmp.stat().st_size != size or sha256(tmp) != digest:
            tmp.unlink()
            sys.exit(f"{url} の大きさかハッシュが合いません")
        tmp.replace(target)
        print(f"fetched {target}")


if __name__ == "__main__":
    main()
