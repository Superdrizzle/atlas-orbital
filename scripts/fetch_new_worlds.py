#!/usr/bin/env python3
"""Fetch tiles/hero/audio for Atlas Orbital worlds without individual repos:
Venus (Magellan), Titan (Cassini), Ceres + Vesta (Dawn), Enceladus (Cassini).
Complete/near-complete global orbital mosaics only. Run in CI before build;
skips anything already present. Usage: fetch_new_worlds.py [world ...]"""
import os, random, re, subprocess, sys, time, urllib.error, urllib.request
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone

UA = {"User-Agent": "AtlasOrbital/1.1 (open-source atlas; contact via github.com/Superdrizzle/atlas-orbital)"}
BASE = os.path.join(os.path.dirname(__file__), "..", "app/src/main/assets")
TMP = os.environ.get("ATLAS_TMP", "/tmp/atlas-new-worlds")
os.makedirs(TMP, exist_ok=True)

WORLDS = {
    "venus": dict(
        mosaic="https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Venus_Magellan_C3-MDIR_Colorized_Global_Mosaic_4641m.tif",
        transform=None,  # already -180..180 east
        hero="https://images-assets.nasa.gov/image/PIA00478/PIA00478~orig.jpg",
        audio=[("00-parker-venus-ionosphere.mp3", "https://svs.gsfc.nasa.gov/vis/a010000/a013800/a013847/13847_Parker_Venus.mp4", 0, 47.5),
               ("01-holst-venus-bringer-of-peace.mp3", "https://upload.wikimedia.org/wikipedia/commons/4/4c/Holst-_venus.ogg", 0, 118)],
    ),
    "titan": dict(
        mosaic="https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Titan_ISS_P19658_Mosaic_Global_4km.tif",
        transform="flip_roll",  # USGS Titan mosaic is west-positive centred 180W
        hero="https://images-assets.nasa.gov/image/PIA22770/PIA22770~orig.jpg",
        audio=[("00-huygens-landing.mp3", "https://planetary.s3.amazonaws.com/assets/audio/huygens/huygens_sound_landing_nowind.mp3", 0, 30),
               ("01-huygens-descent-reconstruction.mp3", "https://planetary.s3.amazonaws.com/assets/audio/huygens/huygens_sound_NominalDecent_short.wav", 0, 60),
               ("02-huygens-descent-10-seconds.mp3", "https://planetary.s3.amazonaws.com/assets/audio/huygens/huygens_sound_descent_2_fil.mp3", 0, 30),
               ("03-huygens-radar-altimeter.mp3", "https://planetary.s3.amazonaws.com/assets/audio/huygens/huygens_sound_RADAR_sound.mp3", 0, 60),
               ("04-cassini-radio-ear-huygens.mp3", "https://planetary.s3.amazonaws.com/assets/audio/huygens/huygens_sound_radio-signal-to-cassini.mp3", 0, 60)],
    ),
    "ceres": dict(
        mosaic="https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Ceres_Dawn_FC_DLR_global_59ppd_Feb2016.cub",
        transform=None,  # ISIS label: LongitudeDomain 180, -180..180 already
        hero="https://images-assets.nasa.gov/image/PIA21906/PIA21906~orig.jpg",
        audio=[("00-vivaldi-autumn-harvest.mp3", "https://upload.wikimedia.org/wikipedia/commons/0/0f/Vivaldi_-_Four_Seasons_3_Autumn_mvt_1_Allegro_-_John_Harrison_violin.oga", 0, 118),
               ("01-vivaldi-spring-sowing.mp3", "https://upload.wikimedia.org/wikipedia/commons/f/ff/Vivaldi_-_Four_Seasons_1_Spring_mvt_1_Allegro_-_John_Harrison_violin.oga", 0, 118),
               ("02-beethoven-pastoral.mp3", "https://upload.wikimedia.org/wikipedia/commons/d/d5/Ludwig_van_Beethoven_-_symphony_no._6_in_f_major_%27pastoral%27%2C_op._68_-_i._allegro_non_troppo.ogg", 0, 118),
               ("03-vivaldi-winter-ice.mp3", "https://upload.wikimedia.org/wikipedia/commons/2/2a/Vivaldi_-_Four_Seasons_4_Winter_mvt_1_Allegro_non_molto_-_John_Harrison_violin.oga", 0, 118)],
    ),
    "vesta": dict(
        mosaic="https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/Vesta_Dawn_FC_HAMO_Mosaic_Global_74ppd.tif",
        transform="roll",  # Claudia Double Prime east 0..360 -> -180..180
        hero="https://images-assets.nasa.gov/image/PIA14894/PIA14894~orig.jpg",
        audio=[("00-wagner-magic-fire.mp3", "https://upload.wikimedia.org/wikipedia/commons/4/48/Die_Walkure_-_Magic_Fire_Music%2C_act_3.ogg", 0, 118),
               ("01-falla-ritual-fire-dance.mp3", "https://upload.wikimedia.org/wikipedia/commons/8/8f/Illinois_Brass_Band_-_09_-_De_Falla_Ritual_Fire_Dance.ogg", 0, 118),
               ("02-respighi-pines-appian-way.mp3", "https://upload.wikimedia.org/wikipedia/commons/b/b9/The_Pines_of_Rome_-_IV._The_Pines_of_the_Appian_Way_-_United_States_Army_Band.mp3", 0, 118),
               ("03-bach-air-hearth.mp3", "https://upload.wikimedia.org/wikipedia/commons/e/ec/Air_-_Air_Force_Strings_-_United_States_Air_Force_Band.mp3", 0, 118)],
    ),
    "enceladus": dict(
        mosaic="https://asc-astropedia.s3.us-west-2.amazonaws.com/Enceladus/Cassini/Enceladus_Cassini_mosaic_global_100m_schenk2024.tif",
        transform="roll",  # simple cylindrical centred lon 180 -> -180..180 (verify landmarks)
        hero="https://images-assets.nasa.gov/image/PIA17202/PIA17202~orig.jpg",
        audio=[("00-cassini-rpws-saturn-enceladus-hiss.mp3", "https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/c/cas-enceladus-tulip-black-17-245-1214-1230.mp4", 0, 28.5),
               ("01-scheherazade-festival-at-baghdad.mp3", "https://commons.wikimedia.org/wiki/Special:FilePath/Rimsky-Korsakov._Scheherazade%2C_Symphonic_Suite%2C_Op._35_-_04_Festival_At_Baghdad_The_Sea.ogg", 0, 118)],
    ),
}


def _retry_after(headers, attempt):
    """Seconds to wait: Retry-After header if present, else exp backoff+jitter."""
    val = headers.get("Retry-After") if headers else None
    if val:
        try:
            return min(max(float(val), 1), 300)
        except ValueError:
            try:
                when = parsedate_to_datetime(val)
                if when.tzinfo is None:
                    when = when.replace(tzinfo=timezone.utc)
                return min(max((when - datetime.now(timezone.utc)).total_seconds(), 1), 300)
            except Exception:
                pass
    return min(2 ** attempt * 5, 120) + random.uniform(0, 3)


def download(url, out, attempts=8):
    if os.path.exists(out) and os.path.getsize(out) > 0:
        return out
    part = out + ".part"
    for attempt in range(attempts):
        try:
            print("download", url, flush=True)
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=120) as r, open(part, "wb") as f:
                while True:
                    chunk = r.read(1 << 20)
                    if not chunk:
                        break
                    f.write(chunk)
            if os.path.getsize(part) == 0:
                raise IOError("empty download: " + url)
            os.replace(part, out)
            time.sleep(1)  # gentle pacing helps avoid Wikimedia 429s
            return out
        except urllib.error.HTTPError as e:
            if os.path.exists(part):
                os.remove(part)
            if e.code not in (408, 425, 429, 500, 502, 503, 504) or attempt == attempts - 1:
                raise
            wait = _retry_after(e.headers, attempt)
            print(f"HTTP {e.code} for {url}; retry {attempt + 1}/{attempts - 1} in {wait:.0f}s", flush=True)
            time.sleep(wait)
        except (urllib.error.URLError, TimeoutError, ConnectionError, IOError) as e:
            if os.path.exists(part):
                os.remove(part)
            if attempt == attempts - 1:
                raise
            wait = _retry_after(None, attempt)
            print(f"{type(e).__name__}: {e} for {url}; retry {attempt + 1}/{attempts - 1} in {wait:.0f}s", flush=True)
            time.sleep(wait)


def load_mosaic(path):
    """Return PIL RGB image from TIFF/JPG or ISIS3 .cub (float core)."""
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    if path.endswith(".cub"):
        import numpy as np
        with open(path, "rb") as f:
            label = f.read(1 << 20).decode("latin1", "ignore")
        def num(key):
            m = re.search(r"(?m)^\s*" + key + r"\s*=\s*(\d+)", label)
            return int(m.group(1)) if m else None
        samples, lines = num("Samples"), num("Lines")
        start = num("StartByte") - 1
        print("cub", samples, lines, "start", start)
        if "UnsignedByte" in label and "Format      = Tile" in label:
            ts, tl = num("TileSamples"), num("TileLines")
            nx, ny = -(-samples // ts), -(-lines // tl)
            raw = np.memmap(path, dtype="uint8", mode="r", offset=start,
                            shape=(ny, nx, tl, ts))
            arr = np.array(raw.transpose(0, 2, 1, 3)).reshape(ny * tl, nx * ts)
            arr = arr[:lines:2, :samples:2].astype("float64")
        else:
            data = np.memmap(path, dtype="<f4", mode="r", offset=start,
                             shape=(lines, samples))
            arr = np.array(data[::2, ::2], dtype="float64")
        valid = np.isfinite(arr) & (np.abs(arr) < 1e30) & (arr != 0)
        lo, hi = np.percentile(arr[valid], [1, 99])
        img = np.clip((arr - lo) / max(hi - lo, 1e-9), 0, 1)
        img[~valid] = 0
        return Image.fromarray((img * 255).astype("uint8")).convert("RGB")
    im = Image.open(path)
    if im.mode in ("I;16", "I", "F"):
        import numpy as np
        arr = np.array(im, dtype="float64")
        valid = np.isfinite(arr) & (np.abs(arr) < 1e30)
        lo, hi = np.percentile(arr[valid], [1, 99])
        img = np.clip((arr - lo) / max(hi - lo, 1e-9), 0, 1)
        img[~valid] = 0
        return Image.fromarray((img * 255).astype("uint8")).convert("RGB")
    return im.convert("RGB")


def tiles(world, cfg):
    out = os.path.join(BASE, world, "tiles/global")
    if os.path.exists(os.path.join(out, "5/0/0.webp")):
        print(world, "tiles exist"); return
    from PIL import Image
    ext = ".cub" if cfg["mosaic"].endswith(".cub") else ".tif"
    src = download(cfg["mosaic"], os.path.join(TMP, world + ext))
    im = load_mosaic(src)
    print(world, "mosaic", im.size, cfg["transform"])
    if cfg["transform"] in ("flip_roll", "flip"):
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if cfg["transform"] in ("roll", "flip_roll"):
        w, h = im.size
        rolled = Image.new("RGB", (w, h))
        rolled.paste(im.crop((w // 2, 0, w, h)), (0, 0))
        rolled.paste(im.crop((0, 0, w // 2, h)), (w // 2, 0))
        im = rolled
    for z in range(1, 6):
        nx, ny = 2 ** z, 2 ** (z - 1)
        r = im.resize((nx * 512, ny * 512), Image.LANCZOS)
        for x in range(nx):
            os.makedirs(os.path.join(out, str(z), str(x)), exist_ok=True)
            for y in range(ny):
                r.crop((x * 512, y * 512, (x + 1) * 512, (y + 1) * 512)).save(
                    os.path.join(out, str(z), str(x), str(y) + ".webp"), quality=80)
    print(world, "tiles done")


def hero(world, cfg):
    out = os.path.join(BASE, world, "img/hero.jpg")
    if os.path.exists(out):
        return
    os.makedirs(os.path.dirname(out), exist_ok=True)
    src = download(cfg["hero"], os.path.join(TMP, world + "-hero.jpg"))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-vf",
                    "scale='min(1200,iw)':-2", "-q:v", "3", out], check=True)
    print(world, "hero done")


def audio(world, cfg):
    snd = os.path.join(BASE, world, "sounds")
    os.makedirs(snd, exist_ok=True)
    for name, url, start, dur in cfg["audio"]:
        out = os.path.join(snd, name)
        if os.path.exists(out):
            continue
        src = download(url, os.path.join(TMP, world + "-" + name + ".src"))
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-t", str(dur),
                        "-i", src, "-vn", "-af",
                        "loudnorm=I=-18:TP=-2:LRA=11,afade=t=in:st=0:d=2,afade=t=out:st=%s:d=3" % max(dur - 3, 1),
                        "-codec:a", "libmp3lame", "-b:a", "96k", "-ar", "44100", "-ac", "2", out],
                       check=True)
        print(world, "audio", name)


DISCS = {  # full-disc button images, Venus style: square, disc on black
 "mars":"PIA18184","moon":"GSFC_20171208_Archive_e001861","mercury":"PIA11245",
 "rhea":"PIA20495","venus":"PIA00478","titan":"PIA06230","ceres":"PIA21906",
 "vesta":"PIA14317","enceladus":"PIA08353"}

def discs():
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    for world, nid in DISCS.items():
        out = os.path.join(BASE, world, "img/disc.jpg")
        if os.path.exists(out):
            continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        src = download(f"https://images-assets.nasa.gov/image/{nid}/{nid}~orig.jpg",
                       os.path.join(TMP, world + "-disc-src.jpg"))
        im = Image.open(src).convert("RGB")
        im.thumbnail((900, 900), Image.LANCZOS)
        canvas = Image.new("RGB", (900, 900), (0, 0, 0))
        canvas.paste(im, ((900 - im.width) // 2, (900 - im.height) // 2))
        canvas.save(out, quality=88)
        print(world, "disc done", nid)


if __name__ == "__main__":
    worlds = sys.argv[1:] or list(WORLDS)
    for w in worlds:
        tiles(w, WORLDS[w]); hero(w, WORLDS[w]); audio(w, WORLDS[w])
    discs()
    print("all done")
