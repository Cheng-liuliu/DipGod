"""Shared helpers: HTTP fetching, CSV parsing, time-series math.

Standard library only (no pandas / requests required).
A series is a list of [date_str, float] pairs, ascending by date, no Nones.
"""
from __future__ import annotations

import csv
import gzip
import io
import json
import math
import os
import re
import time
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
SITE_DATA = os.path.join(ROOT, "site", "data")

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")

Point = list  # [date_str, float]

# Hours a daily download counts as fresh. Scheduled cloud runs set this to 1:
# with 20, a run started by a daytime merge made that night's run skip everything.
MAX_AGE = float(os.environ.get("DIPGOD_MAX_AGE") or 20)


# ---------------------------------------------------------------- http
def http_get(url: str, tries: int = 3, timeout: int = 30, ua: str | None = None,
             headers: dict | None = None, secret: str = "") -> bytes:
    """Download via curl (more robust than urllib on this network).

    An HTTP error status is a failure (--fail): without it curl exits 0 and
    hands back the error page, which then gets cached as if it were data.

    `secret` is appended to the URL but passed on stdin and left out of error
    messages, so a key never shows up in the process list or in a public log.
    """
    import subprocess
    last = ""
    for i in range(tries):
        cmd = ["curl", "-sSL", "--fail", "--http1.1", "--compressed", "--retry", "1", "--retry-delay", "1",
               "--max-time", str(timeout)]
        if ua:
            cmd += ["-A", ua]
        for k, v in (headers or {}).items():
            cmd += ["-H", f"{k}: {v}"]
        if secret:
            p = subprocess.run(cmd + ["--config", "-"], capture_output=True,
                               input=f'url = "{url}{secret}"\n'.encode())
        else:
            p = subprocess.run(cmd + [url], capture_output=True)
        if p.returncode == 0 and p.stdout and not p.stdout.startswith(b"Too Many Requests"):
            return p.stdout
        err = (p.stderr or b"").decode("utf-8", "ignore")
        last = ((err.replace(secret, "") if secret else err).strip()[:160]
                or ("throttled" if p.stdout else f"empty response, exit {p.returncode}"))
        if i < tries - 1:
            time.sleep(2.0 * (i + 1))
    raise RuntimeError(f"GET failed: {last} {url}")


_NASDAQ_OK = None


def nasdaq_reachable(timeout: int = 12) -> bool:
    """One quick probe of api.nasdaq.com, remembered for the rest of the process.

    Nasdaq does not answer cloud data centres (GitHub's runners included): it
    leaves connections hanging until they time out. Scripts that still use it
    for metadata ask here first and fall back to their last saved copy, so an
    unreachable Nasdaq costs seconds instead of hours.
    """
    global _NASDAQ_OK
    if _NASDAQ_OK is None:
        import subprocess
        p = subprocess.run(
            ["curl", "-s", "--http1.1", "--compressed", "-o", "/dev/null",
             "-w", "%{http_code}", "--max-time", str(timeout), "-A", UA,
             "-H", "Accept: application/json", "-H", "Referer: https://www.nasdaq.com/",
             "https://api.nasdaq.com/api/market-info"],
            capture_output=True)
        _NASDAQ_OK = p.stdout.strip() == b"200"
    return _NASDAQ_OK


_LOWER = {"INC": "Inc", "LTD": "Ltd", "CORP": "Corp", "AND": "and", "OF": "of", "THE": "The", "NEW": "New", "CO": "Co"}
_BRANDS = {"POSCO", "ICONIQ", "RELX", "BHP", "NVIDIA"}


def tidy_name(name: str) -> str:
    """Company and firm names as people write them: "MUELLER WATER PRODUCTS" -> "Mueller Water Products".

    Short words, initials and dotted names stay as they are, since most are abbreviations."""
    name = re.sub(r"\b(\w+) \1$", r"\1", " ".join((name or "").split()))   # "RELX PLC PLC"
    name = re.sub(r"\b([A-Z]\.[A-Z])$", r"\1.", name)                       # "JBS N.V"
    name = re.sub(r"^(.+) \1$", r"\1", name)                              # "Ternium S.A. Ternium S.A"
    if not name.isupper() or len(name) < 7:
        return name

    def word(m):
        w = m.group()
        if w in _LOWER:
            return _LOWER[w]
        return w if len(w) < 4 or w in _BRANDS or not re.search("[AEIOUY]", w) and w != "BROS" else w.capitalize()
    # a run joined by dots, digits, & or hyphens is an abbreviation or a brand
    return re.sub(r"(?<![\w.&-])[A-Z']+(?![\w&-]|\.\w)", word, name)


def seed_path(name: str) -> str:
    """A copy committed to the repo, used when a live source cannot be reached."""
    return os.path.join(ROOT, "pipeline", "seed", name)


def is_fresh(path: str, hours: float = MAX_AGE) -> bool:
    """True when the cache file exists, has content, and is younger than `hours`."""
    try:
        if not os.path.exists(path) or os.path.getsize(path) <= 0:
            return False
        return (time.time() - os.path.getmtime(path)) < hours * 3600
    except OSError:
        return False


def _read_valid(path: str, valid) -> bytes | None:
    """The cached bytes, or None when missing or rejected by `valid`."""
    try:
        with open(path, "rb") as f:
            data = f.read()
    except OSError:
        return None
    return data if data and (valid is None or valid(data)) else None


def cached_get(url: str, path: str, refresh: bool = False, ua: str | None = None,
               max_age: float = MAX_AGE, valid=None, tries: int = 3, get=None) -> bytes:
    """Cached download. `valid(bytes) -> bool` says whether a body is real data.

    A cached file that fails `valid` is never reused, however fresh it is, and
    a new body that fails it is never written, so the last good copy survives.
    `get()`, when given, produces the body instead of downloading `url`.
    Raises when the download fails; see keep_last_good().
    """
    if not refresh and is_fresh(path, max_age):
        data = _read_valid(path, valid)
        if data is not None:
            return data
    data = get() if get else http_get(url, ua=ua, tries=tries)
    if valid is not None and not valid(data):
        raise RuntimeError(f"not the expected data ({len(data)} bytes, {data[:60]!r}) {url}")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".part"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, path)
    return data


def keep_last_good(path: str, valid) -> str | None:
    """After a failed download: date of the usable cached copy, else None.

    The file keeps its old mtime, so the next run tries to download again. An
    unusable file is deleted so no builder can read it.
    """
    if _read_valid(path, valid) is not None:
        return date.fromtimestamp(os.path.getmtime(path)).isoformat()
    if os.path.exists(path):
        os.remove(path)
    return None


# ---------------------------------------------------------------- csv
def parse_csv(text: str):
    rdr = csv.reader(io.StringIO(text))
    rows = [r for r in rdr if r and any(c.strip() for c in r)]
    if not rows:
        return [], []
    return rows[0], rows[1:]


def to_float(s: str):
    s = (s or "").strip().replace(",", "")
    if s in ("", ".", "NA", "N/A", "null", "None", "-"):
        return None
    try:
        v = float(s)
    except ValueError:
        return None
    if math.isnan(v) or math.isinf(v):
        return None
    return v


def norm_date(s: str):
    """Normalise many date formats to YYYY-MM-DD."""
    s = s.strip()
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%Y/%m/%d", "%d/%m/%Y", "%Y-%m", "%Y%m%d"):
        try:
            return datetime.strptime(s, fmt).date().isoformat()
        except ValueError:
            continue
    if "T" in s:  # ISO datetime
        return s[:10]
    return None


def csv_series(text: str, date_col: str = None, value_col: str = None) -> list:
    header, rows = parse_csv(text)
    if not header:
        return []
    hdr = [h.strip().strip('"') for h in header]
    di = hdr.index(date_col) if date_col in hdr else 0
    vi = hdr.index(value_col) if value_col in hdr else 1
    out = []
    for r in rows:
        if len(r) <= max(di, vi):
            continue
        d = norm_date(r[di])
        v = to_float(r[vi])
        if d and v is not None:
            out.append([d, v])
    out.sort(key=lambda p: p[0])
    return out


# ---------------------------------------------------------------- math
def sma(vals: list, n: int) -> list:
    out, s = [], 0.0
    for i, v in enumerate(vals):
        s += v
        if i >= n:
            s -= vals[i - n]
        out.append(s / n if i >= n - 1 else None)
    return out


def stdev(vals: list) -> float:
    if len(vals) < 2:
        return 0.0
    m = sum(vals) / len(vals)
    return math.sqrt(sum((v - m) ** 2 for v in vals) / (len(vals) - 1))


def asof(points: list, d: str):
    """Last value with date <= d."""
    lo, hi, res = 0, len(points) - 1, None
    while lo <= hi:
        mid = (lo + hi) // 2
        if points[mid][0] <= d:
            res = points[mid]
            lo = mid + 1
        else:
            hi = mid - 1
    return res


def add_days(d: str, days: int) -> str:
    return (datetime.strptime(d, "%Y-%m-%d").date() + timedelta(days=days)).isoformat()


def pct_change(points: list, days: int):
    """Value change vs. the last observation on/before (date - days)."""
    out = []
    for d, v in points:
        prev = asof(points, add_days(d, -days))
        if prev and prev[1]:
            out.append([d, (v / prev[1] - 1) * 100])
    return out


def yoy(points: list, years: int = 1):
    return pct_change(points, int(365.25 * years))


def diff_series(a: list, b: list, scale: float = 1.0, offset: float = 0.0):
    """a - b, aligned as-of on a's dates."""
    out = []
    for d, v in a:
        p = asof(b, d)
        if p is not None:
            out.append([d, (v - p[1]) * scale + offset])
    return out


def ratio_series(a: list, b: list, scale: float = 1.0):
    out = []
    for d, v in a:
        p = asof(b, d)
        if p is not None and p[1]:
            out.append([d, v / p[1] * scale])
    return out


def align_asof(base: list, other: list):
    """Resample `other` onto base dates using last-known value."""
    out = []
    for d, _ in base:
        p = asof(other, d)
        if p is not None:
            out.append([d, p[1]])
    return out


def rolling_stat(points: list, years: float, fn: str, min_n: int = 20):
    """Rolling percentile rank / z-score of the current value vs. trailing window."""
    span = int(365.25 * years)
    out = []
    j = 0
    for i, (d, v) in enumerate(points):
        start = add_days(d, -span)
        while j < i and points[j][0] < start:
            j += 1
        window = [p[1] for p in points[j:i + 1]]
        if len(window) < min_n:
            continue
        if fn == "pct":
            less = sum(1 for x in window if x < v)
            eq = sum(1 for x in window if x == v)
            out.append([d, (less + 0.5 * eq) / len(window) * 100])
        elif fn == "z":
            m = sum(window) / len(window)
            sd = stdev(window)
            out.append([d, (v - m) / sd if sd else 0.0])
    return out


def rolling_apply(points: list, n: int, fn):
    """Apply fn(window_values) on the trailing n observations."""
    out = []
    vals = []
    for d, v in points:
        vals.append(v)
        if len(vals) > n:
            vals.pop(0)
        if len(vals) == n:
            r = fn(vals)
            if r is not None:
                out.append([d, r])
    return out


def downsample(points: list, max_points: int = 120):
    if len(points) <= max_points:
        return points
    step = len(points) / max_points
    out = [points[int(i * step)] for i in range(max_points)]
    out[-1] = points[-1]
    return out


def record(points):
    """[lowest, highest] reading of the full history; compact() may drop those days."""
    return [min(points, key=lambda p: p[1]), max(points, key=lambda p: p[1])]


def compact(points: list, recent_years: float = 5.0, max_points: int = 4000):
    """Keep daily detail for recent years, monthly sampling for older history."""
    if not points:
        return points
    cutoff = add_days(points[-1][0], -int(365.25 * recent_years))
    old = [p for p in points if p[0] < cutoff]
    new = [p for p in points if p[0] >= cutoff]
    monthly, seen = [], set()
    for d, v in reversed(old):
        key = d[:7]
        if key not in seen:
            seen.add(key)
            monthly.append([d, v])
    monthly.reverse()
    out = monthly + new
    if len(out) > max_points:
        out = downsample(out, max_points)
    return out


def fmt(v, nd=2):
    if v is None:
        return None
    return round(v, nd)


def load_json(path, default=None):
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return default


def save_json(path, obj, indent=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":") if indent is None else None,
                  indent=indent)
