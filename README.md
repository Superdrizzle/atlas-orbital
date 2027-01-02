# Atlas Orbital — All Atlases, One App

**Exploring beyond. Scanning what's next.**

Offline Android atlas app with a splash selector for nine worlds:

- **Ares** (Mars) · **Luna** (The Moon) · **Mercury** · **Rhea**
- **Venus** (Magellan radar) · **Titan** (Cassini ISS + Huygens sounds) · **Ceres** and **Vesta** (Dawn) · **Enceladus** (Cassini)

Each world includes a global offline orbital mosaic, 12–27 curated places with voice descriptions, streamed NASA high-resolution gallery images, optional sounds/music, 3D models where available, and a color-coded interface. Rovers are collected in a separate selector.

New worlds are chosen for complete/near-complete orbital scans: Venus (Magellan SAR, 98%), Titan (Cassini ISS global, ~95–97%; the gap is shown), Ceres + Vesta (Dawn Framing Camera), and Enceladus (Cassini ISS, Schenk & McKinnon 2024). Pluto is excluded because the New Horizons scan is only partial. New-world tiles, heroes, disc images, and audio are fetched by `scripts/fetch_new_worlds.py` from USGS/NASA/Wikimedia sources (credits are shown in-app).

## Demo — v1.3.1 3D pin terrain

Latest update: every pin in all nine worlds now has a **View 3D terrain** button that builds a high-resolution 3D model of that exact location from real mission elevation data (for example NASA MGS MOLA for Mars, Magellan GTDR for Venus, LRO LOLA for the Moon), honestly labeled with its source, resolution, and vertical exaggeration.

<a href="docs/demo/atlas-orbital-v1.3.1-demo.mp4"><img src="docs/demo/atlas-orbital-v1.3.1-demo-poster.jpg" width="360" alt="Atlas Orbital v1.3.1 demo — Jezero Crater 3D terrain scan"></a>

▶ [Watch the v1.3.1 demo video](docs/demo/atlas-orbital-v1.3.1-demo.mp4) (67 seconds — tap the poster above)

### Ground textures from the maps (v1.5.0)

Every pin's 3D terrain scan and rover-driving ground plane now use a **1024×1024 ground texture** stored in the repo at `app/src/main/assets/textures/<world>/<pin>.jpg.b64` (base64 JPEG, loaded from the app assets at runtime). Each texture is cropped from the exact same geographic window as that pin's DEM heightmap, taken from the world's bundled global orbital mosaic map tiles, then upscaled/enhanced to 1024×1024 with a DEM hillshade overlay so the ground carries the map's real colours and texture. The terrain manifest (`app/src/main/assets/terrain/<world>.json`) labels each texture's source mosaic, native crop size in pixels, and upscale factor — upscaling adds no new imagery detail, and small windows (for example a 30 km Moon pin, ~45 native pixels across) are honestly labelled as large upscales. Map gaps are filled with a base tone and labelled with their percentage. Palette vertex colours remain the fallback if a texture cannot load.

### Driving visuals + suspension (v1.5.0)

Rover driving now renders a per-world sky and atmosphere: gradient sky dome with sun disc/halo, Mars butterscotch haze, thick orange Venus/Titan fog, black starry skies on the airless worlds (Moon, Mercury, Rhea, Ceres, Vesta, Enceladus), directional sun shadows that follow the rover, a fogged horizon apron with distant peaks, scattered rocks, dust kicked up behind the wheels (plus ambient drift on Mars/Venus/Titan), wheel tracks left in the ground, and twin headlights with visible beams (strongest on dark worlds). Sky, rocks, dust and tracks are visual dressing only — seeded scatter, not mission data; the terrain remains the real labelled DEM. A performance guard caps pixel ratio, uses instanced rocks/tracks and one 1024px shadow map, and steps pixel ratio down then drops shadows if the device cannot hold frame rate.

### Faded horizon + dynamic weather (unreleased)

Distant background mountains now fade into the horizon: a shader blends each peak toward the fog colour with distance and fades its base out, and the horizon apron melts radially from ground tone to fog colour, so the terrain edge never shows hard cones against the sky. Worlds with an atmosphere get dynamic weather while driving — **Mars** wind-blown dust, **Venus** sulfuric-acid haze with distant cloud lightning (no surface acid rain is shown; it evaporates aloft), and **Titan** methane rain falling slowly in orange haze. Intensity gusts and eases over time (calm → breezy → gusting → storm, shown in the HUD), thickening the fog, darkening the sky and dimming the sun together; airless worlds stay clear and starry. Weather, like the sky/rocks/dust/tracks, is visual dressing only — not mission data or a forecast; the terrain remains the real labelled DEM. The performance guard also drops weather particles if the device cannot hold frame rate.

### Surface dust on the terrain (unreleased)

Dust now settles on the driving terrain where it belongs for each world, blended into the ground vertex colours over the pin's map texture: bright wind-blown dust pooling in lows with elongated wind streaks on **Mars**, fine sediment in hollows on **Venus**, organic sediment/dune sand with streaks on **Titan**, grey regolith dust in hollows on the **Moon** and **Mercury**, and icy regolith/frost dust on **Rhea**, **Ceres**, **Vesta** and **Enceladus** (no wind streaks without an atmosphere). Cover is computed from the real DEM — dust pools in low, concave, flat ground and sheds off steep slopes, with seeded patchiness so the same pin looks the same every visit. The wheels interact with it: driving through thick dust throws a bigger plume and leaves deeper tracks, bare steep rock barely any; kicked-up dust flies in ballistic arcs on airless worlds and lingers/drifts downwind where there is air, and ambient motes settle into the hollows on Mars/Venus/Titan. Surface dust is visual dressing only — not mission data; the terrain and map texture remain the real labelled DEM/mosaic.

### Rover driving — every pin (v1.4.0)

Every pin card in all 9 worlds (132 pins) has **Drive Perseverance — <pin>**: the same NASA Perseverance 3D model from the Rovers section, driven on that pin's real DEM terrain scan (centre crop, DEM source/resolution/vertical exaggeration and gap coverage as labelled on the pin scan) with a chase camera. Drive with the touch joystick, WASD/arrows, or a controller (PS Portal/DualSense: left stick drive, R2/L2 throttle/reverse, ○ exit, △ camera, □ reset). Top speed is about 5× the v1.3.2 Jezero prototype, and the wheels spin with ground speed with front/rear steering (the model's wheels are one combined mesh, split procedurally into six pivots at load). The rover is enlarged in proportion to the terrain crop for visibility — at true scale it would be invisible — and the model loads online from the same source as the Rovers section. Three.js (MIT) is bundled under `app/src/main/assets/vendor/` and lazy-loaded only when driving starts.

On the Mars **Perseverance** pin, **Drive Perseverance (prototype)** puts the NASA Perseverance 3D model on the real MOLA DEM terrain scan (centre 30 km of Jezero, 463 m/px, vertical exaggeration as labelled on the pin scan) with a chase camera. Drive with the touch joystick, WASD/arrows, or a controller (PS Portal/DualSense: left stick drive, R2/L2 throttle/reverse, ○ exit, △ camera, □ reset). The rover is enlarged to 150 m long for visibility — at true scale it would be invisible on a 30 km terrain — and the model loads online from the same source as the Rovers section. Three.js (MIT) is bundled under `app/src/main/assets/vendor/` and lazy-loaded only when driving starts.

## Project layout

- `app/src/main/assets/<world>/` — bundled offline atlas pages, scripts, tiles, audio, and local vendor libraries.
- `app/src/main/assets/{mars,moon,mercury,rhea}/` — synced from their individual atlas repositories by `scripts/sync-modules.sh`; treat those directories as generated.
- `app/src/main/assets/{venus,titan,ceres,vesta,enceladus}/` — maintained directly in this repository.
- `app/src/main/java/com/atlasorbital/all/` — Android WebView shell, update installer, TTS, and share bridge.
- `.github/workflows/build-release.yml` — scheduled/manual sync, validation, signed build, and GitHub release.

## Local build

Requirements:

- JDK 17 or newer (the project is built with Java 17 bytecode)
- Android SDK with platform `android-35` and build-tools `35.0.0`
- `ANDROID_HOME` (or `ANDROID_SDK_ROOT`) pointing at the SDK
- Network access on the first Gradle run to download AGP/Gradle dependencies

```bash
export ANDROID_HOME="$HOME/android-sdk"
./gradlew assembleDebug
```

The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk` with application ID `com.atlasorbital.all.debug`.

A fallback manual build is available when Gradle cannot run:

```bash
JAVA_HOME=/path/to/jdk ANDROID_HOME=/path/to/sdk bash scripts/build-apk.sh 1.5.0
```

That script produces a debug-signed APK and is suitable for local testing only.

## Versioning and release signing

The default version lives in `app/build.gradle.kts` (`1.5.0` / version code `10500`, derived as `major*10000 + minor*100 + patch`). CI overrides both values per release with Gradle properties:

```bash
./gradlew assembleRelease -PversionName=1.5.0 -PversionCode=10500
```

Release signing is configured either through `keystore.properties` (git-ignored) or environment variables:

```properties
storeFile=/absolute/path/to/atlas-release.jks
storePassword=...
keyAlias=...
keyPassword=...
```

```bash
export ANDROID_KEYSTORE_PATH=/absolute/path/to/atlas-release.jks
export ANDROID_KEYSTORE_PASSWORD=...
export ANDROID_KEY_ALIAS=...
export ANDROID_KEY_PASSWORD=...
./gradlew assembleRelease -PversionName=1.5.0 -PversionCode=10500
```

Without a release keystore, `assembleRelease` produces an unsigned APK and the release workflow skips publishing (it still validates and commits synced atlas assets). Add these GitHub Actions repository secrets to let CI publish signed releases:

- `ANDROID_KEYSTORE_BASE64` — base64 of the `.jks` file (`base64 -w0 atlas-release.jks`)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Keep the keystore and passwords backed up outside GitHub Actions. Losing them prevents in-place updates.

> **Migration from early releases:** v1.1.0–v1.1.2 APKs were accidentally built and published as debug packages (`com.atlasorbital.all.debug`, debug-signed with a different ephemeral key each run). They cannot be upgraded in place. Starting with the first properly release-signed build, the app uses `com.atlasorbital.all`; uninstall the old debug app once before installing.

## CI and automatic releases

`.github/workflows/build-release.yml` runs every six hours and can be dispatched manually.

- Syncs `ares-atlas`, `luna-atlas`, `mercury-atlas`, and `rhea-atlas` into their asset directories with `scripts/sync-modules.sh` (retries transient clone failures in a temporary directory and updates the splash page's bundled-version labels via `scripts/update_world_versions.py`).
- Fetches any missing new-world assets with `scripts/fetch_new_worlds.py` (idempotent; existing assets are skipped).
- Runs `python3 scripts/validate_assets.py` to catch missing local scripts/images/audio and incomplete new-world NASA photo URLs before building.
- Commits synced atlas asset changes.
- When signing secrets are present, computes the next version (or uses the manual dispatch input), builds a release-signed APK with Gradle, verifies the signature and version, and creates or updates the matching `vX.Y.Z` GitHub release.
- Scheduled builds without a manual input bump the patch version from the latest release tag. Manual dispatches accept an optional `X.Y.Z` version; this avoids reusing `v1.0.0` on scheduled runs.

## In-app updates

The splash page polls GitHub Releases for the combined app and individual atlas repositories. Only valid HTTPS downloads from `github.com/Superdrizzle/<repo>/releases/download/` ending in `.apk` are accepted by the Android bridge. The app requests install permission when needed (`Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES`), downloads to app-specific external storage, then opens the system package installer. External web links are restricted to `http`, `https`, and `mailto`.

## Validation

```bash
python3 scripts/validate_assets.py
node --check app/src/main/assets/venus/js/app.js
bash -n scripts/sync-modules.sh scripts/build-apk.sh
```

## License

No license file is currently included in this repository. Add an explicit license before redistributing or accepting outside contributions.

Source: https://github.com/Superdrizzle/atlas-orbital · https://buymeacoffee.com/Superdrizzle


Unreleased: surface dust on the driving terrain where appropriate per world (Mars/Venus/Titan wind-blown dust/sediment pooling in lows with wind streaks, Moon/Mercury regolith dust, Rhea/Ceres/Vesta/Enceladus icy regolith/frost), blended over the map texture from the real DEM (pools in lows/hollows, sheds off steep slopes), with wheel-dust plumes and track depth scaled by local dust thickness (visual dressing, not mission data). Background mountains fade into horizon fog; dynamic weather on atmosphere worlds (Mars dust wind, Venus acid haze + distant lightning, Titan methane rain) with gusting intensity, thickening fog and dimming sun (visual dressing, not mission data).
v1.5.0: working rocker-bogie suspension with per-wheel ground contact. 1024×1024 map ground textures for every pin (3D terrain + driving), cropped from the bundled orbital mosaics, upscaled/enhanced with DEM hillshade, native size/upscale labelled. Driving visuals: per-world sky/atmosphere/sun/shadows/fog/stars, horizon peaks, rocks, dust, wheel tracks and headlights (visual dressing, not mission data), with a mobile performance guard.
v1.4.0: drive Perseverance at every pin in all 9 worlds, ~5× faster, spinning/steering wheels.
v1.3.2: rover driving prototype — drive Perseverance on Jezero DEM terrain (touch/controller, chase camera; rover enlarged, labelled).
v1.3.1: fix 3D terrain button on device (file:// fetch blocked in WebView; XHR load + visible errors).
v1.3.0: high-res 3D terrain for all 132 pins across 9 worlds, linked to each pin's 3D button.
