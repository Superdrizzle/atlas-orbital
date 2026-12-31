# Atlas Orbital — All Atlases, One App

**Exploring beyond. Scanning what's next.**

Splash planet selector → Ares (Mars) · Luna (Moon) · Mercury · Rhea · **Venus · Titan · Ceres · Vesta · Enceladus** (v1.1.2), each a full offline atlas: global orbital-scan mosaic tiles, 12–15 places with voice descriptions, streamed NASA high-res images, sounds/music, color-coded interface per world.

New worlds chosen for complete orbital scans: Venus (Magellan SAR, 98%), Titan (Cassini ISS global, ~95–97% — gap shown honestly), Ceres + Vesta (Dawn Framing Camera global), Enceladus (Cassini ISS global, Schenk & McKinnon 2024 gap-free). Pluto excluded: New Horizons scan is partial. Tiles/hero/audio for new worlds are fetched by `scripts/fetch_new_worlds.py` in CI from USGS/NASA/Wikimedia sources (see module credits in-app).

## Auto-updates
- In-app: splash polls GitHub Releases for ares-atlas, luna-atlas, mercury-atlas, rhea-atlas + atlas-orbital, badges worlds with newer releases.
- Repo: Actions runs every 6 hours, `scripts/sync-modules.sh` pulls latest assets from each individual repo; if changed, rebuilds + publishes combined release. Individual updates are represented here automatically.
- Bundled at v1.1.2: Ares v1.5.1, Luna v1.0.1, Mercury v1.0.3, Rhea v1.0.2, Venus/Titan/Ceres/Vesta/Enceladus new.

Free & open source · https://buymeacoffee.com/Superdrizzle
