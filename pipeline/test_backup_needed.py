"""Usage: python3 pipeline/test_backup_needed.py"""
from datetime import datetime, timezone

from backup_needed import needed, slot

EVENING, NIGHT = "17 22 * * *", "47 2 * * *"


def at(s):
    return datetime.strptime(s, "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)


assert slot(EVENING, at("2026-12-29 01:30")) == at("2026-12-28 22:17")
assert slot(EVENING, at("2026-12-28 22:17")) == at("2026-12-28 22:17")
assert slot(NIGHT, at("2026-12-29 09:30")) == at("2026-12-29 02:47")
late = at("2026-12-29 01:30")
assert not needed(EVENING, "2026-12-28T22:30:00Z", late), "the backend's run did it"
assert needed(EVENING, "2026-12-28T13:29:30Z", late), "last build is from before the slot"
assert needed(NIGHT, "2026-12-28T22:30:00Z", at("2026-12-29 09:30")), "the first run does not cover the second slot"
for odd in (None, "", "yesterday", 5):
    assert needed(EVENING, odd, late), "unknown means run"
print("backup_needed: ok")
