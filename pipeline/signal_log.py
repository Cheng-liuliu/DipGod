"""The record of published buy and sell signals: added to, never edited.

Everything users see (chart markers, signal list, landing page, stock pages,
email) asks signals() here, never signal_rules directly. While START is empty
the rules are still being tuned and every marker is recomputed from prices.

Set START to the first session of the final rules to switch the record on:
  * the first run stores all markers on the charts as they are that day;
  * from then on each session of a ticker is decided once, with the rule and
    the closing prices of that day, and appended to log.csv;
  * a later rule, a split or a corrected price changes no stored marker. A new
    rule only decides sessions that nothing has decided yet.

Files (data/raw/signals/, kept for good on the data-history branch):
  log.csv    ticker,date,side,close,rule,logged   append only; close is the price
             of that day before any later split, logged the day it was recorded
  seen.json  {"through": {ticker: last decided session}, "rules": {rule: fingerprint}}

Usage: python3 pipeline/signal_log.py   (after all prices are fetched)
"""
from __future__ import annotations

import bisect
import csv
import datetime
import glob
import hashlib
import json
import math
import os
import random
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
import signal_rules as sr  # noqa: E402
from common import RAW, SITE_DATA  # noqa: E402

START = ""             # e.g. "2027-02-01"; must be a trading day. Never move it once set
GRACE = 7              # days after START in which a missing record may still be created

DIR = os.path.join(RAW, "signals")
FIELDS = ["ticker", "date", "side", "close", "rule", "logged"]
_loaded = None


def paths():
    return os.path.join(DIR, "log.csv"), os.path.join(DIR, "seen.json")


def load():
    """(markers {ticker: [(date, side)]}, seen); empty when nothing is recorded."""
    global _loaded
    if _loaded is None:
        log, seen = paths()
        marks, state = {}, {"through": {}, "rules": {}}
        if START and os.path.exists(log) != os.path.exists(seen):
            sys.exit("signal log: log.csv and seen.json must exist together; restore both from data-history")
        if START and os.path.exists(log):
            with open(log, encoding="utf-8", newline="") as f:
                for r in csv.DictReader(f):
                    marks.setdefault(r["ticker"], []).append((r["date"], r["side"]))
            with open(seen, encoding="utf-8") as f:
                state = json.load(f)
        _loaded = marks, state
    return _loaded


_market = None


def rule(dates, c, kept=None, done=-1):
    """signal_rules.signals() with the state of the market on each of `dates` (SPY, the price store's copy)."""
    global _market
    if _market is None:
        spy = pxstore.read(os.path.join(SITE_DATA, "px", "SPY.js"))
        if not spy:
            sys.exit("signal log: site/data/px/SPY.js is missing; the buy rule needs it")
        _market = [r[0] for r in spy], sr.market_fall([r[1] for r in spy])
    days, fall = _market
    at = [bisect.bisect_right(days, d) - 1 for d in dates]
    return sr.signals(c, [fall[i] if i >= 0 else 0 for i in at], kept, done)


def signals(ticker, dates, c):
    """Same shape as signal_rules.signals(): recorded markers, then the rule for newer sessions."""
    marks, state = load()
    through = state["through"].get(ticker)
    if not through:
        return rule(dates, c)
    at = {d: i for i, d in enumerate(dates)}
    kept = {k: sorted(at[d] for d, side in marks.get(ticker, []) if side == k and d in at) for k in sr.KIND}
    # a session missed before a new rule began is not the new rule's to decide
    done = max(bisect.bisect_right(dates, through), bisect.bisect_left(dates, sr.CHANGES[-1]["from"])) - 1
    return rule(dates, c, kept, done)


def today(ticker, dates, c):
    """The two row fields the signal list needs: today's signal and its stretch."""
    h, i = signals(ticker, dates, c), len(c) - 1
    z = h["z"][i] if c else None
    return {"sig": h["kind"].get(i), "z": None if z is None else round(z, 2)}


def fingerprint():
    """Changes whenever the rule does, but not with comments or layout."""
    rng, out = random.Random(1), [sr.SPAN, sr.LOW, sr.HIGH, sr.MOVE, sr.CLIMB, sr.ALONE, sr.DIP, sr.UP_LOW, sr.UP_FALL, sr.UP_MIN, sr.UP_DIP,
                                  sr.UP_FURTHER, sr.TREND, sr.RISE, sorted(sr.Z20.items()), sr.APART, sr.VOL, sr.WARMUP,
                                  sorted(sr.QUIET.items()), sorted(sr.FURTHER.items())]
    for _ in range(20):
        x, c = 4.0, []
        for _ in range(1500):
            x += (rng.random() + rng.random() - 1) * 0.05
            c.append(math.exp(x))
        h = sr.signals(c, [i // 100 % 3 * 0.04 for i in range(len(c))])
        out.append([h["buy"], h["sell"]])
    return hashlib.sha256(json.dumps(out).encode()).hexdigest()[:16]


def changes():
    """Rule versions for the signals page; none before the rules are final."""
    return [{"d": x["from"] or START, "text": x["text"]} for x in sr.CHANGES] if START else []


def check(state, newest):
    """Stop the run rather than publish markers the record cannot vouch for."""
    if [x["v"] for x in sr.CHANGES][-1] != sr.RULE:
        sys.exit("signal log: the last entry of signal_rules.CHANGES must describe the current RULE")
    fp = fingerprint()
    if not state["through"]:
        if (datetime.date.fromisoformat(newest) - datetime.date.fromisoformat(START)).days > GRACE:
            sys.exit(f"signal log: rules are final since {START} but the record is missing; "
                     "restore signals/ from the data-history branch")
    elif state["rules"].get(sr.RULE, fp) != fp:
        sys.exit("signal log: the rule changed; give it a new RULE number and add a CHANGES entry")
    else:
        begins, last = sr.CHANGES[-1]["from"], max(state["through"].values())
        if sr.RULE not in state["rules"] and begins <= last:
            sys.exit(f"signal log: a new rule must start after the last recorded session, {last}")
        if last < newest < begins:
            sys.exit(f"signal log: no rule covers {newest}; the new one starts on {begins}")
    return fp


def main():
    log, seen = paths()
    marks, state = load()
    files = [p for p in sorted(glob.glob(os.path.join(SITE_DATA, "px", "*.js")))
             if not os.path.basename(p).startswith("_")]
    data = {os.path.basename(p)[:-3]: (p, pxstore.read(p)) for p in files}
    newest = max((r[-1][0] for _, r in data.values() if r), default="")
    on = bool(START) and newest >= START
    fp = check(state, newest) if on else None
    if on:      # a buy recorded with yesterday's market could not be corrected later
        usual = statistics.mode(r[-1][0] for _, r in data.values() if r)
        if not data.get("SPY", ("", []))[1] or data["SPY"][1][-1][0] < usual:
            sys.exit(f"signal log: SPY has no close for {usual} yet; the buy rule needs it")
    new, through, shown = [], dict(state["through"]), 0
    day = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
    for t, (p, rows) in data.items():
        if not rows:
            continue
        dates, c = [r[0] for r in rows], [r[1] for r in rows]
        h = signals(t, dates, c)
        pxstore.write_marks(p, [h["buy"], h["sell"]])
        shown += len(h["kind"])
        if on:
            old = set(marks.get(t, []))
            new += [[t, dates[i], k, c[i], sr.RULE, day] for k in sr.KIND for i in h[k] if (dates[i], k) not in old]
            through[t] = max(through.get(t, ""), dates[-1])
    if on:
        os.makedirs(DIR, exist_ok=True)
        fresh = not os.path.exists(log)
        with open(log, "a", encoding="utf-8", newline="") as f:
            w = csv.writer(f, lineterminator="\n")
            if fresh:
                w.writerow(FIELDS)
            w.writerows(sorted(new, key=lambda r: (r[1], r[0], r[2])))
        with open(seen + ".tmp", "w", encoding="utf-8") as f:
            json.dump({"through": through, "rules": state["rules"] | {sr.RULE: fp}}, f, sort_keys=True, indent=0)
        os.replace(seen + ".tmp", seen)
    print(f"signal log: {shown} markers on {len(data)} charts · "
          + (f"{len(new)} added to the record" if on else "record off, rules still being tuned"), flush=True)


if __name__ == "__main__":
    main()
