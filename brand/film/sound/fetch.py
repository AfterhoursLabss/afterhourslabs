"""Gets what the film needs but the repo doesn't keep: the recordings, from archive.org, and the website's own font.

    python3 sound/fetch.py

Files already in work/ are left alone, so it can be run again.
"""
import glob
import json
import os
import re
import shutil
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, "..", "work")
SITE = os.path.join(HERE, "..", "..", "..", ".next", "static")


def recording(job):
    folder, r = job
    path = os.path.join(WORK, folder, r["id"] + os.path.splitext(r["file"])[1])
    if os.path.exists(path):
        return
    url = f"https://archive.org/download/{r['item']}/{urllib.parse.quote(r['file'])}"
    ask = urllib.request.Request(url, headers={"User-Agent": "launch-film/1.0"})
    with urllib.request.urlopen(ask, timeout=120) as answer, open(path + ".part", "wb") as f:
        size = int(answer.headers.get("Content-Length") or 0)
        shutil.copyfileobj(answer, f, 1 << 20)
    if size and os.path.getsize(path + ".part") != size:
        raise OSError(f"{r['id']} arrived incomplete, run this again")
    os.replace(path + ".part", path)
    print("got", r["id"], flush=True)


def font():
    """The typeface, as next/font already downloaded it for the website."""
    for sheet in glob.glob(os.path.join(SITE, "**", "*.css"), recursive=True):
        css = open(sheet, encoding="utf8").read()
        for face in re.findall(r"@font-face\s*{([^}]*)}", css):
            name = re.search(r"font-family:\s*[\"']?([^;\"']+)", face)
            url = re.search(r"url\([\"']?([^)\"']+)", face)
            latin = re.search(r"unicode-range:\s*U\+(0000-00FF|0-FF|\?\?),", face, re.I)
            if name and url and latin and name[1].strip() == "Figtree":
                source = os.path.normpath(os.path.join(os.path.dirname(sheet), url[1]))
                return shutil.copy(source, os.path.join(WORK, "fonts", "Figtree.woff2"))
    sys.exit("Can't find Figtree: run `npm run build` first, the film uses the website's font.")


if __name__ == "__main__":
    for folder in ("sfx", "music", "fonts"):
        os.makedirs(os.path.join(WORK, folder), exist_ok=True)
    if not os.path.exists(os.path.join(WORK, "fonts", "Figtree.woff2")):
        font()
    wanted = json.load(open(os.path.join(HERE, "recordings.json"), encoding="utf8"))
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(recording, [(k, r) for k in ("sfx", "music") for r in wanted[k]]))
