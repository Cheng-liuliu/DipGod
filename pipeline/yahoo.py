"""Daily OHLCV history from Yahoo's chart API, shared by every price fetcher.

Why Yahoo and not Nasdaq: api.nasdaq.com does not answer requests from cloud
data centres (GitHub's runners included): connections simply time out, so a
scheduled run spent two hours fetching nothing. Yahoo's chart endpoint is
keyless and reachable from those runners (the benchmark and panic fetchers
already used it).

Price basis matches what Nasdaq served before: `close` is split-adjusted but
not dividend-adjusted (Yahoo's separate `adjclose` folds dividends in; we
ignore it). The overlap check in each fetcher still catches re-based series.

Yahoo throttles bursts with HTTP 429 / a "Too Many Requests" body. Callers keep
to a few workers; chart() backs off and retries, and a shared gate makes every
worker pause together once one of them is throttled. If symbols keep failing
that way, blocked() turns true and every later call fails at once, so a run
that Yahoo has shut out ends in minutes and leaves the rest for tomorrow.

Rows: [(YYYY-MM-DD, open, high, low, close, volume)] ascending.
"""
from __future__ import annotations

import datetime
import json
import subprocess
import threading
import time

# A full browser user agent without Yahoo's cookies is answered with 429;
# the bare token is what the chart endpoint expects from scripts.
UA = "Mozilla/5.0"
HOSTS = ("https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com")

_gate = threading.Lock()
_pause_until = [0.0]
_streak = [0]           # symbols in a row that ended throttled
GIVE_UP_AFTER = 6


def blocked():
    return _streak[0] >= GIVE_UP_AFTER


class Throttled(RuntimeError):
    pass


def _wait_gate():
    with _gate:
        wait = _pause_until[0] - time.time()
    if wait > 0:
        time.sleep(wait)


def _throttle(seconds):
    with _gate:
        _pause_until[0] = max(_pause_until[0], time.time() + seconds)


def _curl(url, timeout):
    cmd = ["curl", "-sL", "--compressed", "--http1.1", "--max-time", str(timeout),
           "-A", UA, "-H", "Accept: application/json", "-w", "\n%{http_code}", url]
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode != 0:
        raise RuntimeError((p.stderr or b"").decode("utf-8", "ignore")[:120]
                           or f"curl exit {p.returncode}")
    body, _, code = p.stdout.rpartition(b"\n")
    return int(code or 0), body


def chart(sym, frm, to=None, timeout=30, tries=4):
    """Raw chart JSON, or None when Yahoo says the symbol does not exist."""
    p1 = int(datetime.datetime.combine(datetime.date.fromisoformat(frm),
                                       datetime.time(), datetime.timezone.utc).timestamp())
    end = datetime.date.fromisoformat(to) if to else datetime.date.today()
    p2 = int(datetime.datetime.combine(end + datetime.timedelta(days=1),
                                       datetime.time(), datetime.timezone.utc).timestamp())
    q = sym.replace("^", "%5E")
    if blocked():
        raise Throttled(f"{sym}: skipped, Yahoo is throttling this run")
    last = ""
    for i in range(tries):
        _wait_gate()
        host = HOSTS[i % len(HOSTS)]
        url = (f"{host}/v8/finance/chart/{q}?period1={p1}&period2={p2}"
               f"&interval=1d&events=split&includeAdjustedClose=false")
        try:
            code, body = _curl(url, timeout)
        except RuntimeError as exc:
            last = str(exc)
            time.sleep(1.5 * (i + 1))
            continue
        if code == 429 or body.startswith(b"Too Many Requests"):
            last = "429"
            _throttle(10 * (i + 1))
            continue
        if code == 404:
            _streak[0] = 0
            return None                    # unknown symbol: not worth retrying
        if code != 200 or not body.startswith(b"{"):
            last = f"HTTP {code}"
            time.sleep(1.5 * (i + 1))
            continue
        try:
            js = json.loads(body)
            _streak[0] = 0
            return js
        except json.JSONDecodeError:
            last = "bad json"
            time.sleep(1.0)
    if last == "429":
        with _gate:
            _streak[0] += 1
        raise Throttled(f"{sym}: throttled")
    raise RuntimeError(f"{sym}: {last}")


def fill_pending_close(res, fetched=None):
    """Give a finished session its close while Yahoo's daily bar still has none.

    For hours after the US close the newest bar of a stock or ETF has volume but
    close = null, so every evening run used to skip the day. The same response
    already carries the closing price as meta.regularMarketPrice (never an
    after-hours price). Used only when that price is from the bar's own day and
    the session was over by at least the 15-minute quote delay when the response
    was fetched. For stocks and ETFs this is then the close we keep
    (pxstore.merge does not replace a stored day).

    `res` is chart.result[0], changed in place; `fetched` is when it was
    downloaded (a cached file's mtime), default now.
    """
    ts = res.get("timestamp") or []
    closes = (((res.get("indicators") or {}).get("quote") or [{}])[0]).get("close") or []
    meta = res.get("meta") or {}
    price, at = meta.get("regularMarketPrice"), meta.get("regularMarketTime")
    reg = (meta.get("currentTradingPeriod") or {}).get("regular") or {}
    if (not ts or len(closes) != len(ts) or closes[-1] is not None
            or not price or price <= 0 or not at or not reg.get("start") or not reg.get("end")):
        return res
    off = int(meta.get("gmtoffset") or 0)
    if (ts[-1] + off) // 86400 != (at + off) // 86400:
        return res
    # once Yahoo moves on to the next session's hours, this bar's session is over
    over = ts[-1] < reg["start"] or (fetched or time.time()) >= reg["end"] + 1800
    if over:
        closes[-1] = price
    return res


def unfinished(res, fetched=None):
    """True when the newest bar was a session still trading as the response was fetched."""
    ts = res.get("timestamp") or []
    reg = ((res.get("meta") or {}).get("currentTradingPeriod") or {}).get("regular") or {}
    return bool(ts and reg.get("start") and reg.get("end") and ts[-1] >= reg["start"]
                and (fetched or time.time()) < reg["end"])


def parse(js):
    res = ((js or {}).get("chart") or {}).get("result") or []
    if not res:
        return []
    r = fill_pending_close(res[0])
    ts = r.get("timestamp") or []
    q = ((r.get("indicators") or {}).get("quote") or [{}])[0]
    o, h, l, c, v = (q.get(k) or [] for k in ("open", "high", "low", "close", "volume"))
    # Yahoo stamps a session at the exchange's open; the exchange offset gives
    # the local trading date (otherwise late-UTC sessions shift by a day)
    off = int((r.get("meta") or {}).get("gmtoffset") or 0)
    by_day = {}
    for i, t in enumerate(ts):
        ci = c[i] if i < len(c) else None
        if ci is None or ci <= 0:
            continue
        d = datetime.datetime.fromtimestamp(t + off, datetime.timezone.utc).date().isoformat()
        oi = o[i] if i < len(o) and o[i] else ci
        hi = h[i] if i < len(h) and h[i] else max(ci, oi)
        li = l[i] if i < len(l) and l[i] else min(ci, oi)
        vi = v[i] if i < len(v) and v[i] else 0
        hi, li = max(hi, ci, oi), min(li, ci, oi)
        by_day[d] = (d, round(oi, 4), round(hi, 4), round(li, 4), round(ci, 4), int(vi))
    # during market hours the last bar is today's unfinished session; storing it
    # would make tomorrow's overlap check see a "re-based" series
    if unfinished(r):
        live = datetime.datetime.fromtimestamp(ts[-1] + off, datetime.timezone.utc).date().isoformat()
        by_day.pop(live, None)
    return [by_day[d] for d in sorted(by_day)]


def since_listing(sym, frm):
    """closes() from `frm`, but only when they reach back to it or to the first day of trading.

    A new company has a short history; a short answer for an old one is a
    fault, and storing it would lose the years before. -> (rows, complete)"""
    js = chart(sym, frm)
    rows = [(r[0], r[4], r[5]) for r in parse(js)] if js else []
    if not rows:
        return [], False
    first = (js["chart"]["result"][0].get("meta") or {}).get("firstTradeDate")
    if first is None:
        return rows, False
    start = max(datetime.datetime.fromtimestamp(first, datetime.timezone.utc).date(), datetime.date.fromisoformat(frm))
    return rows, (datetime.date.fromisoformat(rows[0][0]) - start).days <= 10


def daily(sym, frm, to=None):
    """OHLCV rows since `frm`; [] when the symbol is unknown or has no bars."""
    js = chart(sym, frm, to)
    return parse(js) if js else []


def closes(sym, frm, to=None):
    """[(date, close, volume)] - the shape pxstore stores."""
    return [(r[0], r[4], r[5]) for r in daily(sym, frm, to)]


def _json(url):
    """A small Yahoo document, or None. Nothing depends on one, so it is tried twice at most."""
    for host in HOSTS:
        _wait_gate()
        try:
            code, body = _curl(host + url, 20)
            if code == 200:
                return json.loads(body)
        except (RuntimeError, ValueError):
            pass
        time.sleep(1)
    return None


def shares(sym):
    """Shares outstanding at the end of the latest quarter, or None."""
    now = int(time.time())
    js = _json(f"/ws/fundamentals-timeseries/v1/finance/timeseries/{sym}?type=quarterlyOrdinarySharesNumber"
               f"&period1={now - 550 * 86400}&period2={now}")
    for r in ((js or {}).get("timeseries") or {}).get("result") or []:
        got = [x["reportedValue"]["raw"] for x in r.get("quarterlyOrdinarySharesNumber") or [] if x]
        if got:
            return got[-1]
    return None


def profile(sym):
    """(sector, industry) in Yahoo's words, "" when unknown."""
    js = _json(f"/v1/finance/search?q={sym}&quotesCount=5&newsCount=0")
    q = next((q for q in (js or {}).get("quotes") or [] if q.get("symbol") == sym), {})
    return q.get("sector") or "", q.get("industry") or ""
