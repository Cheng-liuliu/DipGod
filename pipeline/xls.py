"""Numbers out of an old binary .xls (BIFF8) or a simple .xlsx, with the standard library only.

Two public sources publish nothing else: Robert Shiller's ie_data.xls and FINRA's margin statistics.
"""
from __future__ import annotations

import io
import re
import struct
import zipfile

END = 0xFFFFFFFE


def _stream(raw: bytes) -> bytes:
    """The workbook stream of an OLE compound file."""
    if raw[:8] != b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1":
        raise ValueError("not an .xls file")
    size = 1 << struct.unpack_from("<H", raw, 30)[0]
    first_dir, difat_at = struct.unpack_from("<I", raw, 48)[0], struct.unpack_from("<I", raw, 68)[0]

    def sector(n):
        return raw[(n + 1) * size:(n + 2) * size]
    per = size // 4
    fat_at = [x for x in struct.unpack_from("<109I", raw, 76) if x < END - 2]
    while difat_at < END - 2:
        ids = struct.unpack(f"<{per}I", sector(difat_at))
        fat_at += [x for x in ids[:-1] if x < END - 2]
        difat_at = ids[-1]
    fat = [x for s in fat_at for x in struct.unpack(f"<{per}I", sector(s))]

    def chain(n):
        out, seen = [], 0
        while n < END - 2:
            out.append(sector(n))
            n, seen = fat[n], seen + 1
            if seen > len(fat):
                raise ValueError("damaged .xls file")
        return b"".join(out)
    entries = chain(first_dir)
    for at in range(0, len(entries), 128):
        e = entries[at:at + 128]
        name = e[:max(0, struct.unpack_from("<H", e, 64)[0] - 2)].decode("utf-16-le", "ignore")
        if name in ("Workbook", "Book"):
            start, length = struct.unpack_from("<II", e, 116)
            return chain(start)[:length]
    raise ValueError("no workbook in the .xls file")


def _rk(v: int) -> float:
    x = float(struct.unpack("<i", struct.pack("<I", v))[0] >> 2) if v & 2 else struct.unpack("<d", struct.pack("<Q", (v & 0xFFFFFFFC) << 32))[0]
    return x / 100 if v & 1 else x


def read_xls(raw: bytes, sheet: str) -> dict:
    """{row: {column: number}}, both counted from 0. Formulas give their saved result; text is left out."""
    data = _stream(raw)
    pos, start = 0, None
    while start is None:
        kind, n = struct.unpack_from("<HH", data, pos)
        if kind == 0x85:                                   # one per sheet: where it starts and its name
            chars, wide = data[pos + 10], data[pos + 11] & 1
            name = data[pos + 12:pos + 12 + chars * (2 if wide else 1)].decode("utf-16-le" if wide else "latin-1")
            if name == sheet:
                start = struct.unpack_from("<I", data, pos + 4)[0]
        elif kind == 0x0A:
            raise ValueError(f"no sheet called {sheet}")
        pos += 4 + n
    rows, pos = {}, start
    while True:
        kind, n = struct.unpack_from("<HH", data, pos)
        body = data[pos + 4:pos + 4 + n]
        pos += 4 + n
        if kind == 0x0A:
            return rows
        if kind in (0x203, 0x27E, 0x06):
            r, c = struct.unpack_from("<HH", body)
            if kind == 0x27E:
                v = _rk(struct.unpack_from("<I", body, 6)[0])
            elif kind == 0x06 and body[12:14] == b"\xff\xff":    # the result is text, an error or empty
                continue
            else:
                v = struct.unpack_from("<d", body, 6)[0]
            rows.setdefault(r, {})[c] = v
        elif kind == 0xBD:
            r, c = struct.unpack_from("<HH", body)
            for k in range((n - 6) // 6):
                rows.setdefault(r, {})[c + k] = _rk(struct.unpack_from("<I", body, 6 + k * 6)[0])


def read_xlsx(raw: bytes) -> list:
    """Rows of the first sheet as lists of text, for files that keep their text inside the cells."""
    xml = zipfile.ZipFile(io.BytesIO(raw)).read("xl/worksheets/sheet1.xml").decode("utf-8")
    return [[re.sub(r"<[^>]+>", "", cell) for cell in re.findall(r"<c [^>]*>(.*?)</c>", row, re.S)]
            for row in re.findall(r"<row [^>]*>(.*?)</row>", xml, re.S)]


def shiller(raw: bytes) -> dict:
    """{"cape": [[day, ratio]], "pe": [[day, price over the last 12 months of earnings]]}, monthly."""
    out = {"cape": [], "pe": []}
    for _, r in sorted(read_xls(raw, "Data").items()):
        when = r.get(0, 0)
        month = round((when - int(when)) * 100)            # 1871.01 is January, 1871.1 October
        if not (1871 <= when < 2200 and 1 <= month <= 12):
            continue
        day = f"{int(when)}-{month:02d}-01"
        if r.get(12, 0) > 0:
            out["cape"].append([day, r[12]])
        if r.get(1, 0) > 0 and r.get(3, 0) > 0:
            out["pe"].append([day, r[1] / r[3]])
    return out


def margin_debt(raw: bytes) -> list:
    """[[day, money investors have borrowed against their shares, in billion dollars]], monthly."""
    rows = [r for r in read_xlsx(raw) if len(r) > 1 and re.fullmatch(r"\d{4}-\d\d", r[0])]
    return sorted([f"{r[0]}-01", float(r[1]) / 1000] for r in rows)
