#!/usr/bin/env python3
"""Validate bundled atlas assets before building or releasing.

Catches broken local script/image/audio references and accidental placeholder
data (for example missing gallery URLs) without needing a full Android build.
"""
from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "app/src/main/assets"
WORLDS = ["mars", "moon", "mercury", "rhea", "venus", "titan", "ceres", "vesta", "enceladus"]
DIRECT_PHOTO_WORLDS = {"venus", "titan", "ceres", "vesta", "enceladus"}
REQUIRED_FILES = ["index.html", "js/app.js", "js/places.js", "js/audio.js"]
TILE_PROBE = "tiles/global/1/0/0.webp"

errors: list[str] = []


def err(message: str) -> None:
    errors.append(message)


class LocalRefParser(HTMLParser):
    """Collect local src/href attributes from actual HTML tags."""

    ATTRS = ("src", "href", "poster")

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.refs: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        for name, value in attrs:
            if name in self.ATTRS and value:
                self.refs.append(value)


def is_external(ref: str) -> bool:
    lowered = ref.strip().lower()
    return (
        not lowered
        or lowered.startswith(("#", "http://", "https://", "data:", "mailto:", "tel:", "javascript:", "blob:"))
    )


def check_html_refs(world_dir: Path, rel_html: str) -> None:
    html_path = world_dir / rel_html
    if not html_path.is_file():
        err(f"{world_dir.name}/{rel_html}: missing HTML file")
        return
    parser = LocalRefParser()
    parser.feed(html_path.read_text(encoding="utf-8"))
    for ref in parser.refs:
        ref = ref.strip()
        if is_external(ref):
            continue
        clean = ref.split("#", 1)[0].split("?", 1)[0]
        if not clean:
            continue
        target = (html_path.parent / clean).resolve()
        try:
            target.relative_to(ASSETS.resolve())
        except ValueError:
            err(f"{world_dir.name}/{rel_html}: reference escapes assets/: {ref}")
            continue
        if not target.exists():
            err(f"{world_dir.name}/{rel_html}: missing local reference {ref}")


def check_audio(world_dir: Path) -> None:
    audio_js = world_dir / "js/audio.js"
    if not audio_js.is_file():
        return
    text = audio_js.read_text(encoding="utf-8")
    for src in re.findall(r'"src"\s*:\s*"([^"]+)"', text):
        if is_external(src):
            continue
        target = (world_dir / src).resolve()
        if not target.is_file():
            err(f"{world_dir.name}/js/audio.js: missing audio file {src}")


def check_direct_photos(world_dir: Path) -> None:
    images_js = world_dir / "js/images.js"
    if not images_js.is_file():
        return
    text = images_js.read_text(encoding="utf-8")
    checked = 0
    for match in re.finditer(r"\{[^{}]*\}", text, re.S):
        block = match.group(0)
        nid_match = re.search(r'"nasa_id"\s*:\s*"([^"]+)"', block)
        if not nid_match:
            continue
        checked += 1
        nasa_id = nid_match.group(1)
        url_match = re.search(r'"url"\s*:\s*"([^"]+)"', block)
        if not url_match:
            err(f"{world_dir.name}/js/images.js: {nasa_id} has no NASA image url")
            continue
        url = url_match.group(1)
        expected_prefix = f"https://images-assets.nasa.gov/image/{nasa_id}/{nasa_id}~"
        if not url.startswith(expected_prefix) or not url.endswith((".jpg", ".jpeg", ".png")):
            err(f"{world_dir.name}/js/images.js: {nasa_id} has unexpected url {url}")
    if checked == 0:
        err(f"{world_dir.name}/js/images.js: no photo entries parsed")


def check_root_splash() -> None:
    splash = ASSETS / "index.html"
    if not splash.is_file():
        err("assets/index.html: missing")
        return
    html = splash.read_text(encoding="utf-8")
    for world in WORLDS:
        if f"id:'{world}'" not in html:
            err(f"assets/index.html: world card missing for {world}")
    for world in ("mars", "moon", "mercury", "rhea"):
        if not re.search(r"\{id:'" + re.escape(world) + r"'[^}\n]*bundled:'v[^']+'", html):
            err(f"assets/index.html: missing bundled version for {world}")


def main() -> int:
    for world in WORLDS:
        world_dir = ASSETS / world
        if not world_dir.is_dir():
            err(f"{world}: missing world directory")
            continue
        for rel in REQUIRED_FILES:
            if not (world_dir / rel).is_file():
                err(f"{world}/{rel}: missing required file")
        for rel in ("img/hero.jpg", "img/disc.jpg", TILE_PROBE):
            if not (world_dir / rel).is_file():
                err(f"{world}/{rel}: missing bundled asset")
        check_html_refs(world_dir, "index.html")
        check_audio(world_dir)
        if world in DIRECT_PHOTO_WORLDS:
            check_direct_photos(world_dir)

    check_html_refs(ASSETS, "index.html")
    check_root_splash()

    if errors:
        print(f"Asset validation failed with {len(errors)} issue(s):", file=sys.stderr)
        for issue in errors:
            print(f"  - {issue}", file=sys.stderr)
        return 1
    print(f"Asset validation passed for {len(WORLDS)} worlds.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
