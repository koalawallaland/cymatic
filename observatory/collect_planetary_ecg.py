"""Collect public, timestamped Schumann snapshot facts. No fabricated values."""
import json
import math
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

API = "https://schumann.today/api/public/snapshot"
FILE = Path(__file__).parent / "data" / "planetary-ecg.json"
MODES = {"F1": (5, 10), "F2": (10, 17), "F3": (17, 24), "F4": (23, 31)}

def parse_time(value):
    return datetime.strptime(value, "%d.%m.%Y %H:%M").replace(tzinfo=timezone.utc)

def iso(t):
    return t.isoformat(timespec="minutes").replace("+00:00", "Z")

def collect(raw, previous, now):
    result = {"source": "Schumann Monitor / Tomsk SOS70 (digitized)",
              "sourceUrl": API, "sourceStatus": "unavailable",
              "sourceCheckedAt": iso(now), "sourceObservedAt": None,
              "samples": previous.get("samples", [])}
    try:
        stamp = parse_time(raw["timestamp"])
        if stamp > now + timedelta(minutes=5):
            raise ValueError("Future observation timestamp")
        modes = raw["frequencies"]
        values = {key: float(modes[key]) for key in MODES}
        if any(not math.isfinite(v) or not MODES[k][0] <= v <= MODES[k][1] for k, v in values.items()):
            raise ValueError("Invalid mode estimate")
        result["sourceStatus"] = "current" if raw.get("data_current") is True else "last available"
        result["sourceObservedAt"] = iso(stamp)
        sample = {"observedAt": iso(stamp), "frequencies": values}
        rows = {s["observedAt"]: s for s in result["samples"] if isinstance(s, dict) and "observedAt" in s}
        rows[sample["observedAt"]] = sample
        result["samples"] = sorted(rows.values(), key=lambda s: s["observedAt"])[-168:]
    except (ValueError, KeyError, TypeError):
        pass
    return result

def main():
    try:
        previous = json.loads(FILE.read_text())
    except (OSError, ValueError):
        previous = {}
    try:
        request = urllib.request.Request(API, headers={"Accept": "application/json", "User-Agent": "CymaticObservatory/1.0 (public widget snapshot)"})
        with urllib.request.urlopen(request, timeout=20) as response:
            raw = json.load(response)
    except Exception as exc:
        print("Snapshot unavailable:", type(exc).__name__)
        raw = {}
    result = collect(raw, previous, datetime.now(timezone.utc))
    FILE.parent.mkdir(exist_ok=True)
    FILE.write_text(json.dumps(result, indent=2)+"\n")
    print(result["sourceStatus"], len(result["samples"]), "stored samples")

if __name__ == "__main__":
    main()
