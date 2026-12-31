#!/usr/bin/env python3
"""Update splash-page bundled version labels from synced world modules.

The four synced worlds keep their APP_VERSION in app.js (or update.js for Rhea).
Keeping the splash labels aligned prevents false "update available" badges after
CI syncs a newer upstream release into the combined app.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "app/src/main/assets"
WORLD_VERSION_FILES = {
    "mars": "js/app.js",
    "moon": "js/app.js",
    "mercury": "js/app.js",
    "rhea": "js/update.js",
}


def main() -> int:
    splash = ASSETS / "index.html"
    html = splash.read_text(encoding="utf-8")
    updates: list[tuple[str, str]] = []
    for world, rel in WORLD_VERSION_FILES.items():
        source = ASSETS / world / rel
        if not source.is_file():
            print(f"warning: {world}/{rel} not found; leaving splash version unchanged", file=sys.stderr)
            continue
        match = re.search(r"APP_VERSION\s*=\s*['\"]([^'\"]+)", source.read_text(encoding="utf-8"))
        if not match:
            print(f"warning: APP_VERSION not found in {world}/{rel}", file=sys.stderr)
            continue
        version = match.group(1).strip().lstrip("v")
        if not re.fullmatch(r"\d+(?:\.\d+)*", version):
            print(f"warning: invalid APP_VERSION {version!r} in {world}/{rel}", file=sys.stderr)
            continue
        pattern = re.compile(r"(\{id:'" + re.escape(world) + r"'[^}\n]*bundled:'v)[^']*(')")
        html, count = pattern.subn(lambda m: m.group(1) + version + m.group(2), html, count=1)
        if count != 1:
            print(f"warning: splash entry not found for {world}", file=sys.stderr)
            continue
        updates.append((world, version))

    new_html = html
    if new_html != splash.read_text(encoding="utf-8"):
        splash.write_text(new_html, encoding="utf-8")
    if updates:
        print("Splash versions:", ", ".join(f"{w}=v{v}" for w, v in updates))
    return 0


if __name__ == "__main__":
    sys.exit(main())
