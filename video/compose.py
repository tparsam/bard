"""Join the demo video: 3D shots (frames/<shot>), the screen recording (app/), the cards (cards/<name>),
the HUD of the cold spell, burned-in captions and the voice.

Usage: python compose.py sheet OUT.jpg [t1 t2 ...]     sample frames, no ffmpeg needed
       python compose.py render OUT.mp4 FFMPEG          the whole video
"""
import bisect, glob, json, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

B = os.path.dirname(os.path.abspath(__file__))
W, H, FPS, XF = 1920, 1080, 30, 0.45
TL = json.load(open(B + "/voice/timeline.json")); LINES = TL["lines"]
TOTAL = TL["duration"] + 3.4
JAN = json.load(open(B + "/data/jan2025.json"))["bu_tinah"]
SERIF = "/System/Library/Fonts/Supplemental/Baskerville.ttc"
font = lambda size, index=0: ImageFont.truetype(SERIF, size, index=index)
F_CAP, F_HUD, F_HUDS, F_BIG, F_NOTE = font(46), font(40), font(30, 1), font(92), font(26, 1)

# shots in order: (name, start, end, kind)
SHOTS = []
for ln in LINES:
    name = "app" if ln["shot"].startswith("app_") else "intro" if ln["shot"] in ("sea", "swim", "cool", "float", "beach") else ln["shot"]
    if not SHOTS or SHOTS[-1][0] != name: SHOTS.append([name, ln["start"]])
SHOTS[0][1] = 0.0
SHOTS = [(n, s, SHOTS[i + 1][1] if i + 1 < len(SHOTS) else TOTAL) for i, (n, s) in enumerate(SHOTS)]
BLENDER = {"intro"}      # shots that are numbered frames at 30 fps (the illustrated opening draws its own words)


class Rec:
    """A screencast: frames with their own clock."""
    def __init__(self, folder):
        d = json.load(open(folder + "/frames.json")); self.dir = folder; self.t0 = d["T0"]
        self.ts = [x[0] for x in d["frames"]]; self.fs = [x[1] for x in d["frames"]]
    def at(self, t):
        i = max(0, bisect.bisect_right(self.ts, t - self.t0) - 1)
        return os.path.join(self.dir, self.fs[i])

RECS = {}
def source(shot, t):
    """Path of the picture that shot shows at video time t."""
    name, s, e = shot
    if name in BLENDER:
        n = len(glob.glob(f"{B}/frames/{name}/f_*.jpg"))
        if not n: return None
        return f"{B}/frames/{name}/f_{min(n, max(1, int((t - s) * FPS) + 1)):04d}.jpg"
    folder = B + "/app" if name == "app" else f"{B}/cards/{name}"
    if folder not in RECS: RECS[folder] = Rec(folder)
    return RECS[folder].at(t)

_cache = {}
def picture(path):
    if path is None: return Image.new("RGB", (W, H), (11, 53, 82))
    if path not in _cache:
        if len(_cache) > 6: _cache.pop(next(iter(_cache)))
        im = Image.open(path).convert("RGB")
        if "/app/" in path:      # the screen recording sits in a frame, above a band kept free for the captions
            bg = Image.new("RGB", (W, H), (8, 28, 44)); bg.paste(im.resize((1652, 929), Image.LANCZOS), (134, 14)); im = bg
        _cache[path] = im if im.size == (W, H) else im.resize((W, H), Image.LANCZOS)
    return _cache[path]


def shadow_text(d, xy, text, f, fill=(255, 255, 255), anchor="la"):
    x, y = xy
    d.text((x + 2, y + 3), text, font=f, fill=(0, 0, 0, 150), anchor=anchor)
    d.text((x, y), text, font=f, fill=fill, anchor=anchor)

DIRS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"]
def hud(im, shot, t):
    """Over the 3D shots: where we are, and the real readings of the cold spell."""
    return im
    name, s, e = shot
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    u = (t - s) / (e - s)
    if name == "sea":
        a = int(255 * min(1, max(0, (t - s - 1.0) / 0.8)) * min(1, max(0, (e - t) / 0.6)))
        d.text((92, 86), "Al Dhafra coast, Abu Dhabi", font=F_BIG, fill=(255, 255, 255, a))
        d.text((96, 196), "the Arabian Gulf", font=font(44, 1), fill=(255, 255, 255, int(a * 0.85)))
    if name in ("cool", "float"):
        # the days 15 to 22 January 2025 run across the "cool" shot; "float" holds the 22nd
        days = [x for x in JAN if "2025-01-15" <= x["date"] <= "2025-01-22"]
        k = min(len(days) - 1, int(max(0, (u - 0.06) / 0.82) * len(days))) if name == "cool" else len(days) - 1
        day = days[k]
        a = int(255 * min(1, max(0, (t - s) / 0.6))) if name == "cool" else int(255 * min(1, max(0, (e - t) / 0.6)))
        d.rounded_rectangle((70, 64, 760, 318), 14, fill=(8, 28, 44, int(a * 0.62)))
        d.text((104, 84), "Bu Tinah, " + str(int(day["date"][8:])) + " January 2025", font=F_HUD, fill=(246, 238, 223, a))
        d.text((104, 138), f"{day['sst']:.1f} °C", font=F_BIG, fill=(246, 238, 223, a))
        d.text((420, 176), "sea temperature", font=F_HUDS, fill=(201, 214, 214, a))
        d.text((104, 252), f"wind {round(day['wind'])} km/h from the {DIRS[round(day['dir'] / 45) % 8]}", font=F_HUDS, fill=(201, 214, 214, a))
    if name in BLENDER:
        d.text((W - 60, 56), "3D illustration", font=F_NOTE, fill=(255, 255, 255, 150), anchor="ra")
    return Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")


def cues():
    """Captions: each narration line split into cues of at most two short lines, timed by length."""
    out = []
    for ln in LINES:
        parts, cur = [], ""
        for w in re.split(r"(?<=[,.?])\s+", ln["text"]):
            if cur and len(cur) + 1 + len(w) > 74: parts.append(cur); cur = w
            else: cur = (cur + " " + w).strip()
        if cur: parts.append(cur)
        t, tot = ln["start"], sum(len(p) for p in parts)
        for p in parts:
            dur = (ln["end"] - ln["start"]) * len(p) / tot
            out.append((t, t + dur + (0.25 if p is parts[-1] else 0), p.replace("U A E", "UAE"))); t += dur
    return out
CUES = cues()

in_app = lambda t: any(n == 'app' and s + XF <= t < e for n, s, e in SHOTS)

def caption(im, t):
    cue = next((c for c in CUES if c[0] <= t < c[1]), None)
    if not cue: return im
    d = ImageDraw.Draw(im, "RGBA")
    words, lines, cur = cue[2].split(), [], ""
    for w in words:
        if d.textlength((cur + " " + w).strip(), font=F_CAP) > 1560: lines.append(cur); cur = w
        else: cur = (cur + " " + w).strip()
    lines.append(cur)
    lh = 58; y0 = H - (16 if len(lines) > 1 else 44) - lh * len(lines) if in_app(t) else H - 74 - lh * len(lines)
    wmax = max(d.textlength(l, font=F_CAP) for l in lines)
    d.rounded_rectangle((W / 2 - wmax / 2 - 34, y0 - 16, W / 2 + wmax / 2 + 34, y0 + lh * len(lines) + 12), 16, fill=(6, 22, 36, 190))
    for i, l in enumerate(lines): d.text((W / 2, y0 + i * lh), l, font=F_CAP, fill=(250, 246, 236), anchor="ma")
    return im


def frame(t):
    i = next((k for k, (n, s, e) in enumerate(SHOTS) if s <= t < e), len(SHOTS) - 1)
    sh = SHOTS[i]
    im = hud(picture(source(sh, t)), sh, t)
    if i > 0 and t - sh[1] < XF:      # crossfade from the shot before, held on its last picture
        prev = SHOTS[i - 1]
        im = Image.blend(hud(picture(source(prev, prev[2] - 1e-3)), prev, prev[2] - 1e-3), im, (t - sh[1]) / XF)
    if t < 0.5: im = Image.blend(Image.new("RGB", (W, H), (0, 0, 0)), im, t / 0.5)
    if t > TOTAL - 0.7: im = Image.blend(Image.new("RGB", (W, H), (0, 0, 0)), im, max(0, (TOTAL - t) / 0.7))
    return caption(im.copy(), t)


def srt(path):
    ts = lambda x: "%02d:%02d:%02d,%03d" % (x // 3600, x % 3600 // 60, x % 60, round(x % 1 * 1000) % 1000)
    open(path, "w").write("".join(f"{i}\n{ts(a)} --> {ts(b)}\n{txt}\n\n" for i, (a, b, txt) in enumerate(CUES, 1)))


if __name__ == "__main__":
    mode, out = sys.argv[1], sys.argv[2]
    if mode == "sheet":
        ts = [float(x) for x in sys.argv[3:]] or [(s + e) / 2 for n, s, e in SHOTS]
        cols = 3; rows = -(-len(ts) // cols); sheet = Image.new("RGB", (640 * cols, 360 * rows))
        for k, t in enumerate(ts): sheet.paste(frame(t).resize((640, 360), Image.LANCZOS), ((k % cols) * 640, (k // cols) * 360))
        sheet.save(out, quality=88); print([(n, round(s, 1), round(e, 1)) for n, s, e in SHOTS])
    else:
        ff = sys.argv[3]; nf = int(TOTAL * FPS)
        srt(os.path.splitext(out)[0] + ".srt")
        p = subprocess.Popen([ff, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                              "-i", B + "/voice/voice.wav", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11,apad", "-c:v", "libx264", "-preset", "medium", "-crf", "19",
                              "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
        for k in range(nf):
            p.stdin.write(frame(k / FPS).tobytes())
            if k % 300 == 0: print(f"{k}/{nf}", flush=True)
        p.stdin.close(); p.wait(); print("wrote", out, f"{TOTAL:.1f} s")
