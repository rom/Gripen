#!/usr/bin/env python3
"""Turn the radio script into sound files.

  python3 tools/voices.py --voices DIR [--only KEY...] [--force]

Needs piper (pip install piper-tts), node and ffmpeg. DIR holds the voice models
named in VOICES below, from https://huggingface.co/rhasspy/piper-voices.
The script itself is web/js/game/radio.js; files go to web/assets/voice/.
"""
import argparse, concurrent.futures as cf, hashlib, json, pathlib, subprocess, tempfile, threading, wave

try: from piper_tts import PiperVoice, SynthesisConfig
except ImportError: from piper import PiperVoice, SynthesisConfig

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "web/assets/voice"
# speaker: (model, pitch factor, speaking length, sound)
VOICES = {
    "en": {"lead": ("en_US-john-medium", 1.0, 0.88, "mask"), "me": ("en_US-john-medium", 0.92, 0.90, "mask"), "aew": ("en_GB-cori-medium", 1.0, 0.92, "radio"), "jtac": ("en_US-bryce-medium", 1.0, 0.86, "field"), "base": ("en_US-bryce-medium", 0.92, 0.95, "tower"), "tank": ("en_US-john-medium", 1.07, 0.95, "radio"), "warn": ("en_US-kristin-medium", 1.03, 0.92, "warn")},
    "sv": {"lead": ("sv_SE-nst-medium", 1.0, 0.90, "mask"), "me": ("sv_SE-nst-medium", 0.92, 0.90, "mask"), "aew": ("sv_SE-alma-medium", 1.0, 0.95, "radio"), "jtac": ("sv_SE-nst-medium", 1.07, 0.88, "field"), "base": ("sv_SE-nst-medium", 0.95, 0.98, "tower"), "tank": ("sv_SE-nst-medium", 1.04, 0.95, "radio"), "warn": ("sv_SE-alma-medium", 1.06, 0.92, "warn")},
    "uk": {"lead": ("uk_UA-mykyta-high", 1.0, 0.88, "mask"), "me": ("uk_UA-mykyta-high", 0.93, 0.90, "mask"), "aew": ("uk_UA-tetiana-high", 1.0, 0.93, "radio"), "jtac": ("uk_UA-mykyta-high", 1.06, 0.86, "field"), "base": ("uk_UA-mykyta-high", 0.95, 0.96, "tower"), "tank": ("uk_UA-mykyta-high", 1.03, 0.94, "radio"), "warn": ("uk_UA-lada-medium", 1.03, 0.92, "warn")},
}
BAND = {
    "mask": "highpass=f=330,lowpass=f=3300,equalizer=f=1500:t=q:w=1.2:g=5,acrusher=bits=9:mix=0.22,acompressor=threshold=-20dB:ratio=7:attack=3:release=60,volume=1.5",
    "radio": "highpass=f=300,lowpass=f=3700,equalizer=f=2100:t=q:w=1:g=3,acrusher=bits=10:mix=0.16,acompressor=threshold=-20dB:ratio=6:attack=3:release=60,volume=1.5",
    "field": "highpass=f=380,lowpass=f=2900,equalizer=f=1200:t=q:w=1:g=5,acrusher=bits=8:mix=0.28,acompressor=threshold=-22dB:ratio=9:attack=2:release=50,volume=1.6",
    "tower": "highpass=f=240,lowpass=f=4200,acrusher=bits=11:mix=0.1,acompressor=threshold=-20dB:ratio=5:attack=4:release=70,volume=1.4",
    "warn": "highpass=f=260,lowpass=f=5200,equalizer=f=2600:t=q:w=1:g=3,acompressor=threshold=-20dB:ratio=5:attack=3:release=50,volume=1.5",
    "room": "highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=90,aecho=0.8:0.5:23|37:0.10|0.06,volume=1.5",
}
SAY = {"en": {"Su ": "S U ", "Bears": "Bears", "SAMs": "sams", "C/D": "C D", "IL-": "Ill ", "Suwałki": "Suvalki", "Shaheds": "Shah heds", "Constanța": "Constantsa", "Chișinău": "Kishinow", "Focșani": "Fokshani"}, "sv": {"Suwałki": "Suvalki", "SA-": "S A ", "C/D": "C D", "Constanța": "Constantsa", "Chișinău": "Kisjinau", "Focșani": "Foksjani"},
    "uk": {"’": "'", "«": "", "»": "", "Gripen": "Ґріпен", "GlobalEye": "Глобал Ай", "Saab 340 Erieye": "Сааб триста сорок Еріай", "Erieye": "Еріай", "HMS Visby": "Вісбю", "RBS 15": "ер бе ес п'ятнадцять", "Taurus": "Таурус", "Meteor": "Метеор", "HARM": "Гарм", "HIMARS": "Гаймарси", "Mjölner": "Мйольнір",
        "F-35": "Еф тридцять п'ять", "F-16": "Еф шістнадцять", "Су-57": "Су п'ятдесят сім", "Су-30": "Су тридцять", "Су-27": "Су двадцять сім", "Су-25": "Су двадцять п'ять", "Су-24": "Су двадцять чотири", "МіГ-31": "Міг тридцять один", "МіГ-29": "Міг двадцять дев'ять", "Су-34": "Су тридцять чотири", "Ту-22М3": "Ту двадцять два ем три", "Ту-95": "Ту дев'яносто п'ять", "Мі-24": "Мі двадцять чотири", "Ту-160": "Ту сто шістдесят", "Іл-76": "Іл сімдесят шість", "А-50": "А п'ятдесят", "С-400": "Ес чотириста", "С-70": "Ес сімдесят"}}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--voices", required=True); ap.add_argument("--only", nargs="*"); ap.add_argument("--force", action="store_true"); a = ap.parse_args()
    js = "import(process.argv[1]).then(m => process.stdout.write(JSON.stringify(m.allLines())))"
    lines = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js, str(ROOT / "web/js/game/radio.js")]))
    stamp_file = ROOT / "tools/voices.lock.json"; stamps = json.loads(stamp_file.read_text()) if stamp_file.exists() else {}
    models, locks, guard = {}, {}, threading.Lock()

    def voice(name):
        with guard:
            if name not in models: models[name] = PiperVoice.load(f"{a.voices}/{name}.onnx"); locks[name] = threading.Lock()
        return models[name], locks[name]

    def one(job):
        lang, key, i, who, text = job; model, pitch, length, band = VOICES[lang][who]
        if key[:2] in ("b_", "c_"): band = "room"
        for x, y in SAY[lang].items(): text = text.replace(x, y)
        sig = hashlib.sha256(json.dumps([text, model, pitch, length, BAND[band]]).encode()).hexdigest()[:12]; name = f"{lang}/{key}-{i}"; dst = OUT / f"{name}.mp3"
        if dst.exists() and stamps.get(name) == sig and not a.force: return
        v, lock = voice(model); dst.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
            with lock, wave.open(tmp.name, "wb") as w: v.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=length * pitch, noise_scale=0.6, noise_w_scale=0.75))
            rate = v.config.sample_rate; cut = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp.name, "-af", f"asetrate={int(rate * pitch)},aresample=22050,{cut},{BAND[band]},loudnorm=I=-17:TP=-2:LRA=7,aresample=22050", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "32k", "-map_metadata", "-1", str(dst)], check=True)
        stamps[name] = sig; print(name, flush=True)

    jobs = [(l, k, i, v[0], t) for k, v in lines.items() if not a.only or k in a.only for l, L in zip(VOICES, v[1:]) for i, t in enumerate(L)]
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(one, jobs))
    want = {f"{l}/{k}-{i}" for k, v in lines.items() for l, L in zip(VOICES, v[1:]) for i in range(len(L))}
    for f in OUT.glob("*/*.mp3"):
        if str(f.relative_to(OUT))[:-4] not in want: f.unlink()
    stamp_file.write_text(json.dumps({k: v for k, v in sorted(stamps.items()) if k in want}, indent=0) + "\n")
    count = {k: len(v[1]) for k, v in lines.items()}; (OUT / "index.json").write_text(json.dumps(count, separators=(",", ":")))

if __name__ == "__main__": main()
