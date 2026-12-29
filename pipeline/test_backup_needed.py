"""Usage: python3 pipeline/test_backup_needed.py"""
from datetime import datetime, timezone

from backup_needed import needed, slot

EVENING, NIGHT = "17 22 * * *", "47 2 * * *"


def at(s):
    return datetime.strptime(s, "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)


assert slot(EVENING, at("2026-12-29 01:30")) == at("2026-12-28 22:17")
assert slot(EVENING, at("2026-12-28 22:17")) == at("2026-12-28 22:17")
assert slot(NIGHT, at("2026-12-29 09:30")) == at("2026-12-29 02:47")
late, morning = at("2026-12-29 01:30"), at("2026-12-29 09:30")


def site(built, cboe="2026-12-28"):
    return {"generated_at": built, "px_as_of": "2026-12-28", "cboe_as_of": cboe}


assert not needed(EVENING, site("2026-12-28T22:30:00Z"), late), "the backend's run did it"
assert not needed(EVENING, site("2026-12-28T22:30:00Z", "2026-12-24"), late), "Cboe is not out yet in the first slot"
assert needed(EVENING, site("2026-12-28T13:29:30Z"), late), "last build is from before the slot"
assert needed(NIGHT, site("2026-12-28T22:30:00Z"), morning), "the first run does not cover the second slot"
assert not needed(NIGHT, site("2026-12-29T02:58:01Z"), morning)
assert needed(NIGHT, site("2026-12-29T02:58:01Z", "2026-12-24"), morning), "rebuilt, but with Cboe's old files"
assert needed(NIGHT, {"generated_at": "2026-12-29T02:58:01Z"}, morning)
for odd in (None, {}, [], site(None), site(""), site("yesterday"), site(5)):
    assert needed(EVENING, odd, late), "unknown means run"
print("backup_needed: ok")
