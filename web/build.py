"""Build index.html at the top of the repository (the page GitHub Pages serves) from web/src/ and bot/.

web/src/index.html is the main page: the markup, then in order every file it uses (web/src/ has one per feature, bot/ the
computer players). Each is pulled into the page here:
  //@include web/src/core/cards.js      the line is replaced by that file
  //@include bot/clint/clint-bot.js     the line is replaced by that file
  //@json BOT_MODELS bot/models.json     the line becomes  const BOT_MODELS=<the file's JSON>;
The page gets the <!doctype html>/<head>/<body> skeleton and reset a plain web host needs. Pages publishes the whole
main branch, so the page loads the network weights straight from bot/ (each is checked here against bot/models.json).

Run:  python web/build.py
Then: python -m http.server 8000   (from the top of the repository) and open http://localhost:8000/
(the weights are fetched over http, so opening index.html straight from the disk plays with the Clint rules only)
"""
import hashlib
import json
import re
import sys
from datetime import datetime
from pathlib import Path

root = Path(__file__).resolve().parent.parent
web = root / "web"


def inline(src):
    def include(m):
        path = root / m.group(1)
        return path.read_text(encoding="utf-8").removesuffix("\n")

    def as_json(m):
        data = json.loads((root / m.group(2)).read_text(encoding="utf-8"))
        return f"const {m.group(1)}={json.dumps(data, ensure_ascii=False, separators=(',', ':'))};"

    src = re.sub(r"^//@include (\S+)$", include, src, flags=re.M)
    src = re.sub(r"^//@json (\w+) (\S+)$", as_json, src, flags=re.M)
    assert "//@include" not in src and "//@json" not in src
    return src


# Keep the local onnxruntime-web 1.31.1 loader, glue and WebAssembly binary together.
RUNTIME = {
    "neural/vendor/ort.wasm.min.mjs": ("c21d9c326d453a4a61398270c804d5979e118540597cb0c07f7b3d64e6098234", 53725),
    "neural/vendor/ort-wasm-simd-threaded.mjs": ("30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3", 24738),
    "neural/vendor/ort-wasm-simd-threaded.wasm": ("4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d", 14848852),
}


def check_models():
    catalog = json.loads((root / "bot" / "models.json").read_text(encoding="utf-8"))
    ids = {m["id"] for m in catalog["models"]}
    networks = {m["id"] for m in catalog["models"] if m["kind"] == "onnx"}
    if catalog["defaultId"] not in ids or catalog["coachId"] not in networks:
        sys.exit("Invalid default or coach model in bot/models.json")
    files = dict(RUNTIME)
    for m in catalog["models"]:
        if m["kind"] == "rules":
            if not (root / "bot" / m["path"]).is_file():
                sys.exit(f"Missing rule bot: {m['path']}")
            continue  # Included in the page, no network weights to load.
        files[m["path"]] = (m["sha256"], m["bytes"])
    for rel, (sha, size) in files.items():
        data = (root / "bot" / rel).read_bytes()
        if len(data) != size or hashlib.sha256(data).hexdigest() != sha:
            sys.exit(f"bot/{rel}: SHA-256 or size mismatch")
        print(f"  bot/{rel}  {len(data):,} bytes  sha256 ok")


def build(version=None):
    src = inline((web / "src" / "index.html").read_text(encoding="utf-8"))
    # Short, same-origin MP3s are fetched on demand. Re-recording one line invalidates just that clip.
    clips = {p.stem: hashlib.sha256(p.read_bytes()).hexdigest()[:12]
             for p in sorted((root / "audio/mandarin").glob("*.mp3"))}
    presets = {"default", *re.findall(r"^  theme\('([a-z0-9]+)'", src, re.M),
               *re.findall(r"\['(p\d+)'\s*,\s*'", src)}
    extras = json.loads((web / "src/effects/holiday-extras.json").read_text(encoding="utf-8"))
    for key, entry in extras.items():
        if key not in presets:
            sys.exit(f"Unknown holiday: {key}")
        presets.update(f"{key}{i}" for i in range(2, len(entry["greetings"]) + 2))
    if presets != clips.keys() or src.count("/* @mandarin */{}") != 1:
        sys.exit(f"Check Mandarin speech catalogue: {sorted(presets ^ clips.keys())}")
    src = src.replace("/* @mandarin */{}", json.dumps(clips, separators=(',', ':')))
    # stamp the build time as the page version, shown in the lobby and compared between players in a room
    version = version or datetime.now().strftime("%m%d-%H%M")
    assert "const VERSION='dev';" in src and "const APP_HASH='dev';" in src
    # the round records name the page by its content: c1977 (this project) and five hex digits of its SHA-256
    app_hash = "c1977" + hashlib.sha256(src.encode("utf-8")).hexdigest()[:5]
    src = src.replace("const VERSION='dev';", f"const VERSION='{version}';")
    src = src.replace("const APP_HASH='dev';", f"const APP_HASH='{app_hash}';")

    split = src.index('<div id="app">')
    head, body = src[:split].rstrip(), src[split:].strip()
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
<style>html,body{{margin:0}}[hidden]{{display:none!important}}</style>
{head}
</head>
<body>
{body}
</body>
</html>
""", version


if __name__ == "__main__":
    page, version = build(sys.argv[1] if len(sys.argv) > 1 else None)
    check_models()
    (root / "index.html").write_text(page, encoding="utf-8")
    app_hash = re.search(r"const APP_HASH='([^']+)';", page).group(1)
    (root / "version.json").write_text(json.dumps({"version": version, "hash": app_hash}) + "\n", encoding="utf-8")
    print("wrote index.html", len(page), "chars, version", version)
