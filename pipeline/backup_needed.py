"""Does GitHub's own scheduled run still have work to do?

The backend starts the daily update on time (api/src/trigger.js); GitHub's schedule is the
backup and usually begins hours later. It is needed only when the site has not been rebuilt
since the slot it was scheduled for. Any doubt (site unreachable, odd content) means yes.

Usage: python3 pipeline/backup_needed.py "17 22 * * *"   -> prints needed=true or needed=false
"""
import json
import os
import sys
import urllib.request
from datetime import datetime, timedelta, timezone


def slot(cron, now):
    """The latest time at or before now that a daily "minute hour * * *" cron names (UTC)."""
    minute, hour = map(int, cron.split()[:2])
    t = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    return t if t <= now else t - timedelta(days=1)


def needed(cron, generated_at, now):
    try:
        built = datetime.strptime(generated_at, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        return built < slot(cron, now)
    except (TypeError, ValueError, AttributeError):
        return True


def main():
    now = datetime.now(timezone.utc)
    site = (os.environ.get("SITE_URL") or "https://dipgod.com").rstrip("/")
    try:
        # the query string gets past the page cache
        with urllib.request.urlopen(f"{site}/data/site_stats.json?t={int(now.timestamp())}", timeout=20) as r:
            built = json.load(r).get("generated_at")
    except Exception as e:  # noqa: BLE001
        print(f"site not readable: {e}", file=sys.stderr)
        built = None
    out = needed(sys.argv[1], built, now)
    print(f"built {built}, slot {slot(sys.argv[1], now):%Y-%m-%dT%H:%MZ}", file=sys.stderr)
    print(f"needed={'true' if out else 'false'}")


if __name__ == "__main__":
    main()
