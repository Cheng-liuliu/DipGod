"""Published signals must never change. Synthetic prices, no network, a few seconds.

Usage: python3 pipeline/test_signal_log.py
"""
import contextlib
import datetime
import io
import math
import os
import random
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
import signal_log as sl  # noqa: E402
import signal_rules as sr  # noqa: E402

N, FIRST = 1100, 900      # sessions in all; index of the first session of the final rules
DAYS = []
_d = datetime.date(2020, 1, 1)
while len(DAYS) < N:
    if _d.weekday() < 5:
        DAYS.append(_d.isoformat())
    _d += datetime.timedelta(days=1)


def prices(seed):
    rng, x, out = random.Random(seed), math.log(300), []
    for i in range(N):
        # odd seeds swing less, so some of their falls lie between MOVE and ALONE
        x += math.sin(i / 25 + seed) * (0.004 if seed % 2 else 0.012) + (rng.random() + rng.random() - 1) * 0.04
        out.append(round(math.exp(x), 2))
    return out


class Record(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        for name, value in (("SITE_DATA", self.tmp.name), ("DIR", os.path.join(self.tmp.name, "signals")),
                            ("START", DAYS[FIRST])):
            p = mock.patch.object(sl, name, value)
            p.start()
            self.addCleanup(p.stop)
        self.px = {f"T{i}": prices(i) for i in range(12)}
        self.px["SPY"] = prices(99)

    def rule(self, c):
        return sr.signals(c, sr.market_down(self.px["SPY"])[:len(c)])

    def run_day(self, i, px=None):
        """One nightly run with prices up to session i -> {ticker: {(date, side)}} on the charts."""
        for t, c in (px or self.px).items():
            pxstore.write_js(os.path.join(self.tmp.name, "px", t + ".js"), t, list(zip(DAYS, c, [0] * N))[:i + 1])
        sl._loaded = sl._market = None
        with contextlib.redirect_stdout(io.StringIO()):
            sl.main()
        sl._loaded = None
        out = {}
        for t in self.px:
            rows = pxstore.read(os.path.join(self.tmp.name, "px", t + ".js"))
            h = sl.signals(t, [r[0] for r in rows], [r[1] for r in rows])
            out[t] = {(DAYS[j], k) for k in sr.KIND for j in h[k]}
        return out

    def log(self):
        with open(sl.paths()[0], encoding="utf-8") as f:
            return f.read()

    def until(self, day, marks):
        return {t: {m for m in v if m[0] <= day} for t, v in marks.items()}

    def test_daily_runs_equal_one_run_and_repeat_adds_nothing(self):
        for i in range(FIRST, FIRST + 60):
            before = self.log() if i > FIRST else ""
            marks = self.run_day(i)
            self.assertTrue(self.log().startswith(before))
        text = self.log()
        self.assertEqual(self.run_day(FIRST + 59), marks)
        self.assertEqual(self.log(), text)
        for t, c in self.px.items():
            h = self.rule(c[:FIRST + 60])
            self.assertEqual(marks[t], {(DAYS[j], k) for k in sr.KIND for j in h[k]})

    def test_split_and_corrected_prices_change_nothing(self):
        a = self.run_day(FIRST)
        bad = {}
        for t, c in self.px.items():
            c = [round(x / 20, 2) for x in c]                       # 20-for-1 split
            for j in range(300, FIRST, 40):
                c[j] = round(c[j] * 1.08, 2)                        # corrected old closes
            bad[t] = c
        moved = sum({(DAYS[j], k) for k in sr.KIND for j in self.rule(c[:FIRST + 1])[k]} != a[t] for t, c in bad.items())
        self.assertGreater(moved, 3)                                # without a record they would move
        b = self.run_day(FIRST + 30, bad)
        self.assertEqual(self.until(DAYS[FIRST], b), a)

    def test_new_rule_only_decides_later_sessions(self):
        a = self.run_day(FIRST + 5)
        with mock.patch.object(sr, "MOVE", 1.0):
            with self.assertRaises(SystemExit):                     # changed without a new number
                self.run_day(FIRST + 6)
            with mock.patch.object(sr, "RULE", "2"):
                with self.assertRaises(SystemExit):                 # changed without an entry in CHANGES
                    self.run_day(FIRST + 6)
                for begins, ok in ((DAYS[FIRST + 5], False), (DAYS[FIRST + 6], True)):
                    entry = {"v": "2", "from": begins, "text": {"en": "x"}}
                    with mock.patch.object(sr, "CHANGES", sr.CHANGES + [entry]):
                        if not ok:
                            with self.assertRaises(SystemExit):     # would reach back
                                self.run_day(FIRST + 6)
                            continue
                        self.run_day(FIRST + 5)                     # deployed before the new session closes
                        b = self.run_day(N - 1)
        self.assertEqual(self.until(DAYS[FIRST + 5], b), a)
        late = [r.split(",") for r in self.log().splitlines()[1:] if r.split(",")[1] > DAYS[FIRST + 5]]
        self.assertTrue(late)
        self.assertEqual({r[4] for r in late}, {"2"})

    def test_missing_record_stops_the_run(self):
        self.run_day(FIRST)
        os.remove(sl.paths()[1])
        with self.assertRaises(SystemExit):
            self.run_day(FIRST + 1)
        os.remove(sl.paths()[0])
        with self.assertRaises(SystemExit):
            self.run_day(FIRST + 30)

    def test_off_writes_no_record(self):
        with mock.patch.object(sl, "START", ""):
            self.run_day(FIRST)
            self.assertFalse(os.path.exists(sl.DIR))
            self.assertEqual(sl.changes(), [])

    def test_nothing_is_recorded_without_todays_market(self):
        self.run_day(FIRST)
        before = self.log()
        late = {t: c for t, c in self.px.items() if t != "SPY"}       # SPY's file stays a session behind
        with self.assertRaises(SystemExit):
            self.run_day(FIRST + 1, late)
        self.assertEqual(self.log(), before)


class MarketCondition(unittest.TestCase):
    def test_only_buys_depend_on_the_market(self):
        held = 0
        for seed in range(12):
            c = prices(seed)
            down, calm = sr.signals(c, [True] * N), sr.signals(c, [False] * N)
            self.assertEqual(down["sell"], calm["sell"])
            self.assertLessEqual(set(calm["buy"]), set(down["buy"]))    # a held-back buy opens no new place
            held += len(down["buy"]) - len(calm["buy"])
        self.assertGreater(held, 0)

    def test_market_is_down_six_percent_below_its_high(self):
        self.assertEqual(sr.market_down([100, 95, 94, 96, 101, 94.9]), [False, False, True, False, False, True])


class OnePrice(unittest.TestCase):
    old = [("2026-01-05", 100.0, 5), ("2026-01-06", 101.0, 5), ("2026-01-07", 102.0, 0)]

    def test_stored_close_stays(self):
        got = pxstore.merge(self.old, [("2026-01-06", 101.3, 5), ("2026-01-07", 104.0, 9), ("2026-01-08", 103.0, 7)])
        self.assertEqual(got, self.old[:2] + [("2026-01-07", 102.0, 9), ("2026-01-08", 103.0, 7)])

    def test_split_asks_for_a_refetch(self):
        self.assertIsNone(pxstore.merge(self.old, [(d, c / 4, v) for d, c, v in self.old]))
        self.assertIsNone(pxstore.merge(self.old, [("2026-01-07", 51.0, 0)]))


if __name__ == "__main__":
    unittest.main()
