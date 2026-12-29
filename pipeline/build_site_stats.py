"""Headline numbers for the landing page, computed from the generated data.

The landing page used to hard-code these counts in index.html. They change
with every daily run (a delisted ticker, a new ETF, one more day of backtest
observations), so the hard-coded copy drifted and verify.py failed every
morning. Now this script writes site/data/site_stats.js after the screener,
ETF and backtest steps; landing.js reads it and fills every [data-stat]
counter. The numbers left in index.html are only a no-JS fallback.

Usage: python3 pipeline/build_site_stats.py
"""
import json
import os
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
from common import SITE_DATA  # noqa: E402


def load(name):
    path = os.path.join(SITE_DATA, f"{name}.json")
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def macro_as_of(cat):
    """Median latest date of FRED's daily series (yields, spreads, breakevens).

    The median, because a few of them (dollar index, oil, term premium) are
    always published about a week late.
    """
    days = sorted(i["latest"]["date"] for i in cat.get("indicators") or []
                  if i.get("source") == "FRED" and i.get("freq") == "日")
    return days[(len(days) - 1) // 2] if days else None


def px_as_of(scr):
    """The session at least nine in ten listed stocks have reached; a few delisted ones always trail.
    as_of below is the newest date anywhere, so it hides a run that got only some of the closes."""
    days = sorted(filter(None, (pxstore.last_date(os.path.join(SITE_DATA, "px", f"{s['t']}.js")) for s in scr.get("stocks") or [])))
    return days[len(days) // 10] if days else None


def cboe_as_of(cat):
    """The older of Cboe's VIX and SPX: their files are not uploaded at the same moment."""
    days = [i["latest"]["date"] for i in cat.get("indicators") or [] if i["id"] in ("vix", "spx")]
    return min(days) if days else None


def compute():
    cat = load("catalog")
    scr = load("screener")
    extra = load("extra_rows")
    ev = load("screener_evidence")
    hold = load("holdings")
    n_obs = ((ev.get("baseline") or {}).get("n")) or 0
    return {
        "indicators": len(cat.get("indicators") or []),
        "categories": len(cat.get("categories") or []),
        "instruments": int(scr.get("count") or 0) + int(extra.get("count") or 0),
        "holders": len(hold.get("filers") or []),
        "etfs": int(extra.get("etf_count") or 0),
        "equities": int(ev.get("stocks") or 0),
        "obs_m": round(n_obs / 1e6, 2),
        # The newest market date across the daily feeds: what "data as of" means.
        "as_of": max(filter(None, [scr.get("as_of"), extra.get("as_of"),
                                   ev.get("as_of")]), default=None),
        "px_as_of": px_as_of(scr),           # read by the backend's hourly check (api/src/watch.js)
        "cboe_as_of": cboe_as_of(cat),       # read by backup_needed.py
        "macro_as_of": macro_as_of(cat),
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


def main():
    stats = compute()
    missing = [k for k in ("indicators", "instruments", "obs_m") if not stats[k]]
    if missing:
        sys.exit(f"site_stats: empty {missing}; upstream build steps failed")
    body = json.dumps(stats, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(SITE_DATA, "site_stats.json"), "w", encoding="utf-8") as f:
        f.write(body)
    with open(os.path.join(SITE_DATA, "site_stats.js"), "w", encoding="utf-8") as f:
        f.write(f"window.DIPGOD_STATS={body};\n")
    print(f"site_stats: {stats['instruments']} instruments · {stats['indicators']} indicators · "
          f"{stats['obs_m']}M obs · as of {stats['as_of']} · macro as of {stats['macro_as_of']}")


if __name__ == "__main__":
    main()
