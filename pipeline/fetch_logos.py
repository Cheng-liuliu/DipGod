"""Download company logos once and store them as small square tiles.

Run by hand when many new tickers appear (needs Pillow, which the daily job does
not): python3 pipeline/fetch_logos.py [TICKER ...]
Existing files are kept, unless their tickers are named: do that after a company changes its
logo or a ticker passes to another company. Pages show the ticker's first letter when there is none.
"""
import concurrent.futures as cf
import io
import json
import os
import shutil
import subprocess
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "site", "assets", "logos")
SIZE = 64
# the first follows rebrands and reused tickers; the others still have marks given up years ago
SOURCES = ("https://companiesmarketcap.com/img/company-logos/64/{dot}.webp",
           "https://images.financialmodelingprep.com/symbol/{t}.png",
           "https://raw.githubusercontent.com/nvstly/icons/main/ticker_icons/{t}.png")
# the first source has an empty or cut shape for these, or a mark few would know
SKIP_FIRST = {"BBY", "CALY", "FISV", "HUYA", "NGVT", "ONT", "PACB", "PUBM", "SEIC"}
# the other sources show someone else here
NONE = {"CALY", "MGRT", "NGVT"}
# other share classes, preferred shares and notes of a company, and funds of one house
SAME = {a: b for b, group in {
    "ACGL": "ACGLN ACGLO", "AFG": "AFGB AFGC AFGD AFGE", "AGNC": "AGNCL AGNCM AGNCN AGNCO AGNCP AGNCZ", "BCS": "VXX",
    "BHF": "BHFAL BHFAN BHFAO BHFAP", "BRK-B": "BRK-A", "BUSE": "BUSEP", "BWB": "BWBBP", "CCNE": "CCNEP", "CENT": "CENTA",
    "CMCSA": "CCZ", "CNOB": "CNOBP", "DGICA": "DGICB", "DTE": "DTB DTG DTW", "DUK": "DUKB", "EFSC": "EFSCP", "FOX": "FOXA",
    "FRME": "FRMEP", "FULT": "FULTP", "GEF": "GEF-B", "HBAN": "HBANL HBANM HBANP HBANZ", "JEPQ": "JEPI", "KMPR": "KMPB",
    "LEN": "LEN-B", "MBIN": "MBINL MBINM MBINN", "MCHP": "MCHPP", "MKC": "MKC-V", "MSBI": "MSBIP", "NTRS": "NTRSO", "NWS": "NWSA",
    "ONB": "ONBPO ONBPP", "QQQM": "DBA RSP", "RGA": "RZC", "SIGI": "SIGIP", "UHAL": "UHAL-B", "UMBF": "UMBFO", "WAFD": "WAFDP",
    "WSBC": "WSBCO", "WTFC": "WTFCN", "XLK": "XBI XLB XLC XLE XLF XLY", "Z": "ZG", "ZION": "ZIONP"}.items() for a in group.split()}


def get(url):
    r = subprocess.run(["curl", "-sfL", "--retry", "2", "--max-time", "20", url], capture_output=True)
    try:
        return Image.open(io.BytesIO(r.stdout)).convert("RGBA") if r.returncode == 0 else None
    except OSError:
        return None


def tile(im):
    """A square with its own background: dark behind light artwork, white otherwise."""
    box = im.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox()
    if not box:
        return None
    im = im.crop(box)
    if im.width < 14 or im.height < 5:
        return None
    small = im.resize((32, 32))
    px = [(r, g, b, a) for r, g, b, a in small.getdata() if a > 60]
    solid = len(px) > 32 * 32 * .97
    light = sum(.3 * r + .59 * g + .11 * b > 205 for r, g, b, a in px) / max(1, len(px))
    if solid and len({(r // 12, g // 12, b // 12) for r, g, b, a in px}) < 2:
        return None                                     # a blank square
    bg = (23, 24, 27) if not solid and light > .6 else (255, 255, 255)
    room = SIZE if solid and .8 < im.width / im.height < 1.25 else SIZE - 12
    k = room / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    out = Image.new("RGB", (SIZE, SIZE), bg)
    out.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2), im)
    return out


def one(t, again=False):
    path = os.path.join(OUT, f"{t}.webp")
    if os.path.exists(path) and not again:
        return True
    if t in NONE:
        return False
    for src in SOURCES[t in SKIP_FIRST:]:
        im = get(src.format(t=t, dot=t.replace("-", ".")))
        im = im and tile(im)
        if im:
            im.save(path, "WEBP", quality=82, method=6)
            return True
    return False


def main():
    os.makedirs(OUT, exist_ok=True)
    data = os.path.join(ROOT, "site", "data")
    want = named = sys.argv[1:]
    if not want:
        want = [r["t"] for r in json.load(open(os.path.join(data, "screener.json")))["stocks"]]
        want += [r["t"] for r in json.load(open(os.path.join(data, "extra_rows.json")))["rows"]]
        sec = json.load(open(os.path.join(data, "sectors.json")))
        want += [s["etf"] for k in ("sectors", "industries") for s in sec.get(k, [])]
    with cf.ThreadPoolExecutor(12) as ex:
        ok = sum(ex.map(lambda t: one(t, bool(named)), sorted(set(want) - set(SAME))))
    for t in set(want) & set(SAME):
        own = os.path.join(OUT, f"{SAME[t]}.webp")
        if os.path.exists(own):
            shutil.copyfile(own, os.path.join(OUT, f"{t}.webp"))
            ok += 1
    print(f"logos: {ok} / {len(set(want))}")


if __name__ == "__main__":
    main()
