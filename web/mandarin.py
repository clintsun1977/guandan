"""Render the game's preset lines with Qwen3-TTS on Apple Silicon, outside the page build."""
import argparse
import json
import re
import subprocess
from pathlib import Path

SRC = Path(__file__).resolve().parent / "src"
AUDIO = SRC.parents[1] / "audio" / "mandarin"
VOICE = "Serena"
CASUAL = "自然亲切的普通话，像和熟悉的朋友围桌打牌一样，声音带着笑意，语气轻松明快。"
QUIET = "平静温柔的普通话，轻声送上诚挚的祝福，语速舒缓，语气庄重。"
RETAKES = set("""
    p03 p07 little littlesouth eve lantern dragon qixi party army victory nationalcn peace
    riel islander heritage friday easter indigenous discovery labourca truth remember
    thanks april youth double9 patrick
""".split())
STYLES = {
    "p01": "像好朋友催对方快点出牌，语气俏皮，带点撒娇和无奈。",
    "p02": "像朋友间开玩笑，轻松俏皮，重音落在卡布奇诺。",
    "p04": "真诚开心地夸一夸刚刚赢牌的好搭档，轻松口语化。",
    "p05": "调皮又兴奋，像和朋友约好一起打牌，语气爽快。",
    "p06": "亲切地跟刚见面的朋友们打招呼，轻松自然。",
    "p12": "赢牌后开心地邀请好友再玩一把，兴致很高。",
    "p13": "笑着跟好朋友拜年，轻快、热情、真诚。",
}


def lines():
    """Use the game's own local catalogue. Never synthesize player input."""
    yield "default", "二零二七，好牌常来！", CASUAL
    emotes = (SRC / "social/emotes.js").read_text(encoding="utf-8")
    for key, text in re.findall(r"\['(p\d+)'\s*,\s*'([^']+)'\]", emotes):
        end = "。" if key == "p07" else "！"
        yield key, text.rstrip("！") + end, STYLES.get(key, CASUAL)
    for line in (SRC / "effects/holidays.js").read_text(encoding="utf-8").splitlines():
        if line.strip().startswith("theme('"):
            fields = re.findall(r"'([^']+)'", line)
            quiet = fields[3] == "quiet" or fields[0] in {"army", "riel", "indigenous"}
            yield fields[0], fields[-4] + ("。" if quiet else "！"), QUIET if quiet else CASUAL
    extras = json.loads((SRC / "effects/holiday-extras.json").read_text(encoding="utf-8"))
    for key, entry in extras.items():
        for number, text in enumerate(entry["greetings"], start=2):
            yield f"{key}{number}", text + ("？" if text.endswith("吗") else "！"), CASUAL


def render(model, key, text, style):
    import imageio_ffmpeg
    import mlx.core as mx
    import numpy as np

    # Some short rhyming lines tend to be sung syllable by syllable. Use a conversational take.
    retake = key in RETAKES or bool(re.fullmatch(r"[a-z]+[2-5]", key))
    if retake:
        style = ("自然流畅地用普通话交谈，语气平和真诚，正常语速，一口气说完。" if style == QUIET
                 else "用普通话和好朋友聊天，语速稍快，轻松自然，流畅地一口气说完。")
    if key == "christmas2":
        style = "请用标准普通话微笑着和朋友打招呼，语气温暖欢快，节奏自然，吐字清楚。"
    seeds = {"spring2": 1234, "eve3": 23, "nationalcn3": 123, "dragon2": 539, "christmas2": 99}
    mx.random.seed(seeds.get(key, 42 if retake else 2027))
    results = list(model.generate_custom_voice(
        text=text, speaker=VOICE, language="chinese", instruct=style,
        temperature=0.7, top_p=0.95, max_tokens=100,
    ))
    rate = results[0].sample_rate
    wave = np.concatenate([np.asarray(result.audio).flatten() for result in results])
    voiced = np.flatnonzero(np.abs(wave) > 0.008)
    if voiced.size < 2 or not np.isfinite(wave).all():
        raise ValueError(f"{key}: empty speech")
    start = max(0, voiced[0] - rate // 16)
    wave = wave[start:voiced[-1] + rate // 6]
    # Keep the pause between clauses of a quiet greeting short enough for the banner.
    if retake and text.endswith("。"):
        gaps = np.diff(voiced)
        i = int(np.argmax(gaps))
        if gaps[i] > 0.38 * rate:
            cut = voiced[i] - start + rate // 6
            end = cut + gaps[i] - rate // 3
            wave = np.concatenate((wave[:cut], wave[end:]))
    # Keep headroom for the game's other sounds, and fade only the extreme edges.
    wave *= min(0.81 / np.abs(wave).max(), 0.105 / np.sqrt(np.mean(wave**2)))
    fade = rate // 200
    wave[:fade] *= np.linspace(0, 1, fade)
    wave[-fade:] *= np.linspace(1, 0, fade)
    if len(wave) > rate * 3.15:
        # A small tempo change preserves pitch on the longest greetings.
        tempo = ["-af", f"atempo={min(1.12, len(wave) / (rate * 3.12)):.4f}"]
    else:
        tempo = []
    mp3 = subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-f", "f32le",
        "-ar", str(rate), "-ac", "1", "-i", "pipe:0", *tempo, "-c:a", "libmp3lame",
        "-b:a", "64k", "-f", "mp3", "pipe:1",
    ], input=wave.astype("<f4").tobytes(), stdout=subprocess.PIPE, check=True)
    (AUDIO / f"{key}.mp3").write_bytes(mp3.stdout)
    print(f"{key:14} {len(mp3.stdout)/8000:.2f}s  {text}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path, help="Local MLX Qwen3-TTS 1.7B CustomVoice directory")
    parser.add_argument("ids", nargs="*", help="Only regenerate these preset IDs (default all)")
    parser.add_argument("--missing", action="store_true", help="Only generate missing files")
    args = parser.parse_args()
    catalog = list(lines())
    unknown = set(args.ids) - {row[0] for row in catalog}
    if unknown:
        parser.error(f"Unknown preset IDs: {unknown}")
    from mlx_audio.tts.utils import load_model

    AUDIO.mkdir(exist_ok=True, parents=True)
    tts = load_model(str(args.model.resolve()))
    for row in catalog:
        if (not args.ids or row[0] in args.ids) and not (args.missing and (AUDIO / f"{row[0]}.mp3").exists()):
            render(tts, *row)
