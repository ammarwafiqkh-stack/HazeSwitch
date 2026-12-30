#!/usr/bin/env python3
"""Fetch official air readings and write readings.json for HazeSwitch.
Usage: python3 refresh.py READINGS_PATH
Reads the saved file first and asks only for what is missing, so a normal hourly
run makes one request to MyEQMS. If a country fails, its last good readings stay
in the file with their own times, and the script ends with an error (exit 1).
Malaysia: Department of Environment (MyEQMS). Singapore: NEA via data.gov.sg."""
import json, os, sys, time, urllib.request, datetime as dt
TZ = dt.timezone(dt.timedelta(hours=8))
now = dt.datetime.now(TZ)
MY = "https://eqms.doe.gov.my/api3/publicportalapims/apitablehourly?DATETIME="
SG = "https://api-open.data.gov.sg/v2/real-time/api/"

def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "HazeSwitch student project"}), timeout=60) as r:
                return json.load(r)
        except Exception as e:
            err = e; time.sleep(4 * (i + 1))
    raise err

STATES = {"PERLIS":"Perlis","KEDAH":"Kedah","PULAU PINANG":"Pulau Pinang","PERAK":"Perak","SELANGOR":"Selangor",
 "NEGERI SEMBILAN":"Negeri Sembilan","MELAKA":"Melaka","JOHOR":"Johor","PAHANG":"Pahang","TERENGGANU":"Terengganu",
 "KELANTAN":"Kelantan","SABAH":"Sabah","SARAWAK":"Sarawak","W.P. KUALA LUMPUR":"Kuala Lumpur",
 "W.P. PUTRAJAYA":"Putrajaya","W.P. LABUAN":"Labuan"}

def pack(series, days):
    """series: {iso hour: int or None} -> latest reading, last 24 hours, daily peaks"""
    ok = {k: v for k, v in series.items() if isinstance(v, (int, float))}
    if not ok: return None
    last = max(ok)
    keys = sorted(k for k in series if k <= last)[-24:]
    return {"at": last, "v": ok[last], "hours": [[k, series[k]] for k in keys],
            "days": [[d, max((v for k, v in ok.items() if k[:10] == d), default=None)] for d in days]}

def saved_days(station, days):
    """Daily peaks already saved, so that only new hours have to be fetched."""
    old = dict(station.get("days", [])) if station else {}
    return {d: old.get(d) for d in days}

def merge(new, old, days):
    """Keep the higher of the saved peak and the new peak for each day."""
    if not new:   # the station sent nothing this time: keep its last reading
        new = {k: old[k] for k in ("at", "v", "hours", "psi") if k in old} if old else {"at": None, "v": None, "hours": []}
        new["days"] = [[d, None] for d in days]
    was = saved_days(old, days)
    new["days"] = [[d, max((x for x in (v, was[d]) if x is not None), default=None)] for d, v in new["days"]]
    return new

def hours_old(stations):
    """Age in hours of the newest saved reading."""
    at = max((s["at"] for s in stations if s.get("at")), default=None)
    return (now - dt.datetime.fromisoformat(at + "+08:00")).total_seconds() / 3600 if at else 1e9

def malaysia(days, old):
    st, known = {}, {s["id"]: s for s in old}
    # One page holds the last 24 hours. Older days are needed only after a long gap.
    ends = [now.strftime("%Y-%m-%dT%H:00:00")] + ([d + "T23:00:00" for d in days[:-1]] if hours_old(old) > 20 else [])
    for e in ends:
        for r in get(MY + e)["api_table_hourly"]:
            place, state = [x.strip() for x in r["STATION_LOCATION"].rsplit(",", 1)]
            s = st.setdefault(r["STATION_ID"], {"id": r["STATION_ID"], "state": STATES.get(state.upper(), state.title()),
                "name": "Johan Setia" if place == "JOHAN SETIA" else place, "h": {}})
            v = r["API"]
            s["h"][r["DATETIME"]] = v if isinstance(v, int) and 0 <= v <= 1000 else None
        time.sleep(1)
    out = []
    for s in st.values():
        reading = merge(pack(s.pop("h"), days), known.get(s["id"]), days)
        out.append({**s, **reading})
    assert len(out) > 50, f"only {len(out)} Malaysian stations"
    # A station missing from the page keeps its last reading, so nobody is moved to another station.
    out += [{**s, **merge(None, s, days)} for i, s in known.items() if i not in st]
    return sorted(out, key=lambda s: (s["state"], s["name"]))

def singapore(days, old):
    pm, psi, known = {}, {}, {s["id"]: s for s in old}
    for d in (days if hours_old(old) > 20 else days[-2:]):
        for path, key, tgt in (("psi", "psi_twenty_four_hourly", psi), ("pm25", "pm25_one_hourly", pm)):
            tok = ""
            while True:
                j = get(f"{SG}{path}?date={d}" + (f"&paginationToken={tok}" if tok else "")); time.sleep(2)
                for it in j["data"]["items"]:
                    for reg, v in it["readings"].get(key, {}).items():
                        tgt.setdefault(reg, {})[it["timestamp"][:19]] = v
                tok = j["data"].get("paginationToken")
                if not tok: break
    out = []
    for reg in ("central", "north", "south", "east", "west"):
        a, b = pack(pm.get(reg, {}), days), pack(psi.get(reg, {}), days)
        if a and b:
            a["days"] = b["days"]; a["psi"] = b["v"]
            out.append({"id": "SG-" + reg, "state": "Singapore", "name": reg.title(), **merge(a, known.get("SG-" + reg), days)})
    assert len(out) == 5, f"only {len(out)} Singapore regions"
    return out

days = [(now - dt.timedelta(days=i)).strftime("%Y-%m-%d") for i in range(6, -1, -1)]
path, old, failed = sys.argv[1], {}, []
if os.path.exists(path):
    with open(path) as f: old = json.load(f)
data = {"fetched": now.isoformat(timespec="seconds")}
for code, job in (("MY", malaysia), ("SG", singapore)):
    saved = old.get(code, [])
    # Skip a country when nearly all its places already have this hour's reading.
    if saved and sum(hours_old([s]) < 1 for s in saved) >= 0.9 * len(saved):
        data[code] = saved; print(code, "already up to date"); continue
    try:
        data[code] = job(days, saved); print(code, "ok,", len(data[code]), "places, newest", max(s["at"] for s in data[code] if s["at"]))
    except Exception as e:
        failed.append(code); data[code] = saved; print(code, "FAILED, last good readings kept:", repr(e))
if any(data[c] != old.get(c) for c in ("MY", "SG")) and all(data[c] for c in ("MY", "SG")):
    with open(path + ".tmp", "w") as f: json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(path + ".tmp", path)
sys.exit(1 if failed else 0)
