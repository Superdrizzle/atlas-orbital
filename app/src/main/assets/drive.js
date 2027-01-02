/* Atlas Orbital rover driving — every pin, all 9 worlds (132 pins).
   Terrain: the real mission DEM heightmap already bundled for that pin's
   3D terrain scan (assets/terrain/<world>/<pin>.hgt.b64), centre crop.
   Rover: the same NASA Perseverance GLB from the Rovers section at every
   site, enlarged in proportion to the terrain crop for visibility
   (labelled in HUD/footer; terrain keeps the pin scan's DEM source,
   resolution and vertical exaggeration, gaps flat as labelled there).
   The GLB's wheels are one combined mesh (Wheels_objs, not rigged), so
   they are split procedurally into 6 wheel pivots that spin with ground
   speed; front/rear wheels steer. Suspension: every wheel samples the
   DEM at its own contact patch and springs independently to the ground
   (no floating/clipping); body heave/pitch/roll come from rocker-bogie
   averaging (per-side rocker + bogie angles, differential-averaged)
   through spring-dampers, so the body settles and leans like the real
   linkage instead of snapping to the centre slope. Controls: touch joystick, WASD/arrows,
   gamepad (PS Portal/DualSense): left stick steer+throttle, R2/L2
   throttle/reverse, Circle exit, Triangle camera, Square reset.
   Ground texture: the pin's 1024x1024 map texture from
   assets/textures/<world>/<pin>.jpg.b64 (cropped from the same window
   of the world's bundled global orbital mosaic, upscaled/enhanced +
   DEM hillshade; native size/upscale labelled in the footer, upscale
   adds no new imagery detail), loaded from the repo assets. Palette
   vertex colours remain the fallback if it cannot load.
   Visuals: per-world sky gradient + sun disc/halo, atmosphere fog,
   stars on airless worlds, directional sun shadows that follow the
   rover, horizon apron + distant peaks, scattered rocks, kicked-up
   dust, wheel tracks and headlights. Distant peaks fade into the
   horizon fog (distance + base fade). Atmosphere worlds get dynamic
   weather: Mars wind-blown dust, Venus sulfuric-acid haze with
   distant lightning, Titan methane rain in orange haze; intensity
   gusts and eases over time, thickening fog and dimming the sun.
   Surface dust settles on the terrain where it belongs per world:
   wind-blown dust/sediment pooling in lows with wind streaks on
   Mars/Venus/Titan, regolith dust in hollows on the Moon/Mercury,
   icy regolith/frost dust on Rhea/Ceres/Vesta/Enceladus (no wind
   streaks without an atmosphere). It is blended into the ground
   vertex colours over the map texture, and the wheels kick up more
   of it (ballistic arcs on airless worlds, wind-drifted where there
   is air) where the surface dust is thickest.
   Sky/rocks/dust/tracks/weather are visual dressing only (seeded
   scatter, not mission data or a forecast); the
   terrain and its labels remain the real DEM. Performance guard:
   instanced rocks/tracks, one 1024px shadow map, capped pixel
   ratio, and an FPS monitor that steps pixel ratio down then drops
   shadows if the device cannot hold frame rate.
   Chase camera. */
(function () {
  'use strict';
  var parts = location.pathname.split('/').filter(Boolean);
  var world = parts[parts.length - 2] || '';
  var WORLDS = ['mars','moon','mercury','venus','titan','rhea','ceres','vesta','enceladus'];
  if (WORLDS.indexOf(world) < 0) return;
  var WORLD_LABEL = { mars:'Mars', moon:'Moon', mercury:'Mercury', venus:'Venus',
    titan:'Titan', rhea:'Rhea', ceres:'Ceres', vesta:'Vesta', enceladus:'Enceladus' };
  /* Terrain palettes + sky/fog per world (palettes match terrain3d.js). */
  var PALETTES = {
    mars: [[43,26,18],[122,62,32],[180,102,52],[214,150,96],[238,205,160]],
    moon: [[38,38,44],[88,88,96],[138,138,146],[188,188,194],[232,232,236]],
    mercury: [[40,34,28],[96,82,66],[146,128,104],[192,172,142],[232,216,188]],
    venus: [[46,24,12],[128,66,24],[196,116,40],[232,172,84],[250,224,160]],
    titan: [[42,28,10],[110,74,26],[168,118,44],[214,170,88],[244,220,160]],
    rhea: [[30,36,48],[74,92,116],[124,150,178],[182,204,226],[240,248,255]],
    ceres: [[36,34,38],[92,86,92],[144,136,140],[196,188,190],[238,232,230]],
    vesta: [[38,32,28],[98,84,70],[152,132,108],[200,178,148],[240,224,196]],
    enceladus: [[24,40,58],[62,104,140],[116,168,204],[182,222,242],[248,253,255]]
  };
  var SKY = { mars:0xc8a075, moon:0x0b0e16, mercury:0x14100c, venus:0xd9a860,
    titan:0xc98a3e, rhea:0x0a1018, ceres:0x0b0d12, vesta:0x100d0a, enceladus:0x0a1622 };
  /* Per-world atmosphere/sky/sun. Airless worlds: black sky + stars,
     hard sun, no fog. Mars: butterscotch haze. Venus/Titan: thick
     orange fog, diffuse low-contrast sun. fogNear/fogFar in crop
     widths; dust/head are relative strengths. */
  var ATMO = {
    mars:      { top:0x9a683c, horizon:0xe0b98a, fog:0xc8a075, fogNear:0.22, fogFar:1.15,
                 sun:0xffe3c0, sunI:1.25, sunElev:0.55, sunAz:0.7, hemiSky:0xe8c39a, hemiGround:0x5a3418, hemiI:0.85,
                 stars:0, dust:0xd8a878, dustAmt:0.8, rock:0x7a4a30, head:0.35 },
    moon:      { top:0x000000, horizon:0x0b0e16, fog:0x05070c, fogNear:0.9, fogFar:3.2,
                 sun:0xffffff, sunI:1.5, sunElev:0.42, sunAz:0.7, hemiSky:0x8fa3c0, hemiGround:0x222222, hemiI:0.35,
                 stars:900, dust:0xbbbbbb, dustAmt:0.25, rock:0x777780, head:1.2 },
    mercury:   { top:0x000000, horizon:0x14100c, fog:0x0a0806, fogNear:0.9, fogFar:3.2,
                 sun:0xfff2dd, sunI:1.7, sunElev:0.5, sunAz:0.9, hemiSky:0xa89880, hemiGround:0x2a2118, hemiI:0.32,
                 stars:800, dust:0xcbb99a, dustAmt:0.2, rock:0x8a7a66, head:1.1 },
    venus:     { top:0xb97a2e, horizon:0xecc07c, fog:0xd9a860, fogNear:0.05, fogFar:0.55,
                 sun:0xffd9a0, sunI:0.7, sunElev:0.8, sunAz:0.6, hemiSky:0xf0cd92, hemiGround:0x6a3c14, hemiI:1.0,
                 stars:0, dust:0xe8c088, dustAmt:0.5, rock:0x8a5a30, head:0.8 },
    titan:     { top:0x8a5518, horizon:0xe2a856, fog:0xc98a3e, fogNear:0.07, fogFar:0.7,
                 sun:0xffcf90, sunI:0.65, sunElev:0.6, sunAz:0.8, hemiSky:0xe0aa60, hemiGround:0x4a2f0e, hemiI:0.95,
                 stars:0, dust:0xdca860, dustAmt:0.6, rock:0x6a4a24, head:0.9 },
    rhea:      { top:0x000000, horizon:0x0a1018, fog:0x05090f, fogNear:0.9, fogFar:3.2,
                 sun:0xf2f6ff, sunI:1.3, sunElev:0.45, sunAz:0.7, hemiSky:0x7d94b8, hemiGround:0x1c2733, hemiI:0.32,
                 stars:900, dust:0xcfe0f2, dustAmt:0.15, rock:0x9ab4cc, head:1.1 },
    ceres:     { top:0x000000, horizon:0x0b0d12, fog:0x060709, fogNear:0.9, fogFar:3.2,
                 sun:0xffffff, sunI:1.35, sunElev:0.48, sunAz:0.75, hemiSky:0x8b93a3, hemiGround:0x232326, hemiI:0.32,
                 stars:900, dust:0xbfc3c9, dustAmt:0.15, rock:0x7d7a80, head:1.1 },
    vesta:     { top:0x000000, horizon:0x100d0a, fog:0x080605, fogNear:0.9, fogFar:3.2,
                 sun:0xfff4e0, sunI:1.45, sunElev:0.46, sunAz:0.8, hemiSky:0xa3947d, hemiGround:0x2b2118, hemiI:0.32,
                 stars:900, dust:0xd6c4a8, dustAmt:0.15, rock:0x96836c, head:1.1 },
    enceladus: { top:0x020814, horizon:0x1a3a54, fog:0x0a1622, fogNear:0.7, fogFar:2.6,
                 sun:0xeaf4ff, sunI:1.25, sunElev:0.4, sunAz:0.65, hemiSky:0x6f9cc4, hemiGround:0x24384a, hemiI:0.45,
                 stars:700, dust:0xe6f4ff, dustAmt:0.3, rock:0xcfe8f5, head:0.9 }
  };
  /* Dynamic weather, atmosphere worlds only. Visual dressing, not a
     forecast: Mars dust/wind, Venus acid haze + cloud lightning
     (surface acid rain evaporates aloft, so no ground rain is shown),
     Titan methane rain. storm = sky/fog colour at peak intensity. */
  var WEATHER = {
    mars:  { type:'dust',    label:'Mars dust wind', storm:0xa8763e, particle:0xe0b078, haze:0xd8a878 },
    venus: { type:'acid',    label:'Venus acid haze + distant lightning', storm:0xb57e2c, particle:0xf2d492, haze:0xecc07c },
    titan: { type:'methane', label:'Titan methane rain', storm:0x9a5f1c, particle:0xf0c078, haze:0xe2a856 }
  };
  /* Surface dust on the terrain, per world. amount = overall cover,
     wind = wind-streak strength (atmosphere worlds only; airless
     worlds get none), air = has an atmosphere (dust drifts/lingers
     instead of flying ballistic arcs), label for the footer.
     Mars: bright dust pooling in lows + streaks. Venus: fine
     sediment in hollows, weak streaks. Titan: organic sediment /
     dune sand. Moon/Mercury: grey regolith dust in hollows.
     Rhea/Ceres/Vesta: icy/rocky regolith dust. Enceladus: frost. */
  var SURFACE = {
    mars:      { amount:0.85, wind:0.8,  air:true,  color:[232,186,138], label:'Mars surface dust in lows + wind streaks' },
    venus:     { amount:0.45, wind:0.35, air:true,  color:[238,198,138], label:'Venus fine sediment in hollows' },
    titan:     { amount:0.7,  wind:0.65, air:true,  color:[226,178,104], label:'Titan organic sediment in lows + wind streaks' },
    moon:      { amount:0.6,  wind:0,    air:false, color:[196,196,202], label:'lunar regolith dust in hollows' },
    mercury:   { amount:0.5,  wind:0,    air:false, color:[210,192,164], label:'Mercury regolith dust in hollows' },
    rhea:      { amount:0.35, wind:0,    air:false, color:[214,230,244], label:'Rhea icy regolith dust in hollows' },
    ceres:     { amount:0.35, wind:0,    air:false, color:[205,205,210], label:'Ceres regolith dust in hollows' },
    vesta:     { amount:0.35, wind:0,    air:false, color:[224,206,180], label:'Vesta regolith dust in hollows' },
    enceladus: { amount:0.55, wind:0,    air:false, color:[240,250,255], label:'Enceladus frost dust in hollows' }
  };
  var ROVER_URL = 'https://raw.githubusercontent.com/Superdrizzle/ares-atlas/main/docs/models/perseverance.glb';
  var CROP_HALF = 48;               /* grid cells each way from pin centre */
  /* Rover length, top speed and camera scale with the crop so driving
     feels the same on a 30 km Moon pin and a 1600 km Mercury pin.
     Top speed is ~3 rover lengths/s (prototype was 0.6: ~5x faster). */
  var ROVER_FRAC = 0.005;           /* rover length / crop width */
  var SPEED_FRAC = 0.015;           /* top speed, crop widths per second */

  function loadText(url) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.onload = function () {
        if ((xhr.status === 0 || xhr.status === 200) && xhr.responseText) resolve(xhr.responseText);
        else reject(new Error('load ' + url + ' status ' + xhr.status));
      };
      xhr.onerror = function () { reject(new Error('load failed ' + url)); };
      xhr.send();
    });
  }
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve;
      s.onerror = function () { reject(new Error('script failed ' + src)); };
      document.head.appendChild(s);
    });
  }
  function decodeHeightmap(b64) {
    var bin = atob(b64.trim());
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('gzip unsupported'));
    var src = (typeof Blob !== 'undefined' && Blob.prototype.stream) ? new Blob([bytes]).stream() : new Response(bytes).body;
    return new Response(src.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      .then(function (buf) { return new Int16Array(buf); });
  }

  function loadGroundTexture(meta) {
    if (!meta.texture) return Promise.resolve(null);
    return loadText('../' + meta.texture).then(function (b64) {
      var bin = atob(b64.trim()), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = url;
      });
    }).catch(function () { return null; });
  }

  var ov = null, running = false, raf = 0, cleanup = [];

  function ensureOverlay() {
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'driveOverlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;flex-direction:column;background:#1a0f08;color:#fff;font-family:system-ui';
    ov.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:rgba(5,8,15,.85)">' +
      '<span id="driveTitle" style="font-weight:700;font-size:15px">🚗 Drive Perseverance</span>' +
      '<span><button id="driveCam" style="background:#123;color:#fff;border:1px solid #00D9FF;border-radius:8px;padding:6px 10px;margin-right:8px">Camera</button>' +
      '<button id="driveReset" style="background:#123;color:#fff;border:1px solid #00D9FF;border-radius:8px;padding:6px 10px;margin-right:8px">Reset</button>' +
      '<button id="driveClose" aria-label="Close driving" style="background:none;border:0;color:#fff;font-size:22px;cursor:pointer">✕</button></span></div>' +
      '<div id="driveStage" style="position:relative;flex:1;overflow:hidden;touch-action:none">' +
      '<div id="driveHud" style="position:absolute;left:12px;top:10px;z-index:5;background:rgba(5,8,15,.72);border:1px solid rgba(0,217,255,.5);border-radius:10px;padding:8px 12px;font-size:13px;line-height:1.55;pointer-events:none">Loading…</div>' +
      '<div id="driveHelp" style="position:absolute;right:12px;top:10px;z-index:5;background:rgba(5,8,15,.72);border-radius:10px;padding:8px 12px;font-size:12px;line-height:1.55;pointer-events:none;text-align:right">' +
      'Joystick / WASD / left stick — drive<br>R2/L2 throttle · ○ exit · △ camera · □ reset<br>Drag right side — look around</div>' +
      '<div id="driveStick" style="position:absolute;left:26px;bottom:26px;z-index:6;width:128px;height:128px;border-radius:50%;background:rgba(255,255,255,.10);border:2px solid rgba(0,217,255,.65);touch-action:none">' +
      '<div id="driveKnob" style="position:absolute;left:39px;top:39px;width:50px;height:50px;border-radius:50%;background:rgba(0,217,255,.55)"></div></div>' +
      '</div>' +
      '<div id="driveFoot" style="padding:7px 14px;background:rgba(5,8,15,.85);font-size:12px;color:#cfe6ff"></div>';
    document.body.appendChild(ov);
    ov.querySelector('#driveClose').addEventListener('click', closeDrive);
    return ov;
  }

  function closeDrive() {
    running = false;
    window.__atlasDriving = false;
    if (raf) cancelAnimationFrame(raf); raf = 0;
    cleanup.forEach(function (fn) { try { fn(); } catch (e) {} });
    cleanup = [];
    if (ov) { ov.style.display = 'none'; }
  }

  var manifest = null, manifestLoading = null;
  function loadManifest() {
    if (manifest) return Promise.resolve(manifest);
    if (!manifestLoading) manifestLoading = loadText('../terrain/' + world + '.json')
      .then(function (t) { manifest = JSON.parse(t); return manifest; })
      .catch(function (e) { manifestLoading = null; throw e; });
    return manifestLoading;
  }
  function currentPin(m) {
    var el = document.getElementById('placeName');
    var name = el ? el.textContent.trim() : '';
    var ps = window.MARS_PLACES || window.RHEA_PLACES || [];
    for (var i = 0; i < ps.length; i++) {
      if (ps[i].name === name && m[ps[i].id]) return { id: ps[i].id, name: name, meta: m[ps[i].id] };
    }
    for (var id in m) if (m[id].name === name) return { id: id, name: name, meta: m[id] };
    return null;
  }

  function openDrive() {
    ensureOverlay();
    ov.style.display = 'flex';
    window.__atlasDriving = true;
    var hud = ov.querySelector('#driveHud');
    hud.textContent = 'Loading terrain + Perseverance model…';
    var pinName = (document.getElementById('placeName') || {}).textContent || '';
    ov.querySelector('#driveTitle').textContent =
      '🚗 Drive Perseverance — ' + pinName.trim() + ' (' + WORLD_LABEL[world] + ')';
    var stage = ov.querySelector('#driveStage');
    stage.querySelectorAll('canvas').forEach(function (c) { c.remove(); });

    var metaP = loadManifest().then(function (m) {
      var pin = currentPin(m);
      if (!pin) throw new Error('no terrain scan for this pin');
      return pin;
    });
    var libsP = window.THREE && THREE.GLTFLoader && THREE.DRACOLoader ? Promise.resolve()
      : loadScript('../vendor/three.min.js')
        .then(function () { return loadScript('../vendor/GLTFLoader.js'); })
        .then(function () { return loadScript('../vendor/DRACOLoader.js'); });

    Promise.all([metaP, libsP]).then(function (res) {
      var pin = res[0], meta = pin.meta;
      return Promise.all([loadText('../' + meta.file).then(decodeHeightmap), loadGroundTexture(meta)])
        .then(function (res) { startScene(pin, meta, res[0], stage, hud, res[1]); });
    }).catch(function (e) {
      hud.textContent = 'Drive failed: ' + (e && e.message || e);
    });
  }

  function startScene(pin, meta, delta, stage, hud, texImg) {
    var N = meta.grid, win = meta.window_km, exag = meta.exaggeration, scale = meta.scale_m;
    var heights = new Float32Array(N * N);
    for (var y = 0; y < N; y++) {
      var acc = 0;
      for (var x = 0; x < N; x++) { acc += delta[y * N + x]; heights[y * N + x] = acc * scale; }
    }
    var cellKm = win / (N - 1);
    var c0 = N / 2 - CROP_HALF, c1 = N / 2 + CROP_HALF, M = c1 - c0 + 1;
    var halfKm = CROP_HALF * cellKm;
    var cropKm = halfKm * 2;
    var roverLenKm = cropKm * ROVER_FRAC;
    var maxSpeed = cropKm * SPEED_FRAC;
    ov.querySelector('#driveFoot').textContent = meta.label +
      ' · centre ' + Math.round(cropKm) + ' km crop · NASA Perseverance model enlarged to ' +
      Math.round(roverLenKm * 1000) + ' m for visibility (same rover at every site) · model loads online' +
      ' · sky, rocks, tracks, ' + ((SURFACE[world] || {}).label || 'surface dust') +
      (WEATHER[world] ? ' and weather (' + WEATHER[world].label + ')' : '') +
      ' are visual dressing, not mission data';
    function heightAtKm(px, pz) { /* bilinear, metres relative to median */
      var gx = px / cellKm + N / 2, gz = pz / cellKm + N / 2;
      gx = Math.max(c0, Math.min(c1 - 0.001, gx));
      gz = Math.max(c0, Math.min(c1 - 0.001, gz));
      var x0 = Math.floor(gx), z0 = Math.floor(gz), fx = gx - x0, fz = gz - z0;
      var a = heights[z0 * N + x0], b = heights[z0 * N + x0 + 1];
      var c = heights[(z0 + 1) * N + x0], d = heights[(z0 + 1) * N + x0 + 1];
      return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
    }
    function groundY(px, pz) { return heightAtKm(px, pz) / 1000 * exag; }

    var atmo = ATMO[world] || ATMO.moon;
    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    var pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
    }
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    stage.insertBefore(renderer.domElement, stage.firstChild);
    renderer.domElement.style.cssText = 'position:absolute;inset:0';
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(atmo.horizon);
    scene.fog = new THREE.Fog(atmo.fog, cropKm * atmo.fogNear, cropKm * atmo.fogFar);
    var camera = new THREE.PerspectiveCamera(58, 1, roverLenKm * 0.02, cropKm * 6);
    var hemi = new THREE.HemisphereLight(atmo.hemiSky, atmo.hemiGround, atmo.hemiI);
    scene.add(hemi);
    var sunDir = new THREE.Vector3(
      Math.sin(atmo.sunAz) * Math.cos(atmo.sunElev), Math.sin(atmo.sunElev),
      -Math.cos(atmo.sunAz) * Math.cos(atmo.sunElev)).normalize();
    var sun = new THREE.DirectionalLight(atmo.sun, atmo.sunI);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    var shadowBox = roverLenKm * 7;
    sun.shadow.camera.left = -shadowBox; sun.shadow.camera.right = shadowBox;
    sun.shadow.camera.top = shadowBox; sun.shadow.camera.bottom = -shadowBox;
    sun.shadow.camera.near = roverLenKm * 0.1; sun.shadow.camera.far = cropKm * 1.6;
    sun.shadow.bias = -0.0006;
    scene.add(sun); scene.add(sun.target);

    /* Seeded scatter (same pin = same rocks/peaks every visit). */
    var seed = 2166136261;
    (world + '/' + pin.id).split('').forEach(function (ch) {
      seed ^= ch.charCodeAt(0); seed = Math.imul(seed, 16777619);
    });
    function rand() {
      seed = Math.imul(seed ^ (seed >>> 15), 2246822519);
      seed ^= seed >>> 13;
      return ((seed >>> 0) % 100000) / 100000;
    }

    /* Sky dome: gradient + sun disc/halo in one cheap shader. */
    var skyBaseTop = new THREE.Color(atmo.top), skyBaseHorizon = new THREE.Color(atmo.horizon);
    var skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: {
          topColor: { value: new THREE.Color(atmo.top) },
          horizonColor: { value: new THREE.Color(atmo.horizon) },
          sunDirection: { value: sunDir },
          sunColor: { value: new THREE.Color(atmo.sun) },
          sunStrength: { value: atmo.stars ? 1.0 : 0.55 }
        },
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position);' +
          ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 topColor; uniform vec3 horizonColor;' +
          ' uniform vec3 sunDirection; uniform vec3 sunColor; uniform float sunStrength;' +
          ' varying vec3 vDir; void main(){ float h = clamp(vDir.y, -1.0, 1.0);' +
          ' vec3 col = mix(horizonColor, topColor, smoothstep(0.0, 0.45, h));' +
          ' col = mix(col, horizonColor * 0.55, smoothstep(0.0, -0.25, h));' +
          ' float d = max(dot(normalize(vDir), normalize(sunDirection)), 0.0);' +
          ' col += sunColor * sunStrength * (pow(d, 600.0) * 1.6 + pow(d, 24.0) * 0.28 + pow(d, 4.0) * 0.10);' +
          ' gl_FragColor = vec4(pow(col, vec3(0.4545)), 1.0); }'
      });
    var sky = new THREE.Mesh(new THREE.SphereGeometry(cropKm * 2.4, 24, 12), skyMat);
    sky.renderOrder = -10;
    scene.add(sky);

    /* Stars on airless worlds. */
    var stars = null;
    if (atmo.stars) {
      var starPos = new Float32Array(atmo.stars * 3);
      for (var si = 0; si < atmo.stars; si++) {
        var th = rand() * Math.PI * 2, ph = Math.acos(rand() * 0.98);
        var sr = cropKm * 2.25;
        starPos[si * 3] = sr * Math.sin(ph) * Math.cos(th);
        starPos[si * 3 + 1] = sr * Math.cos(ph) + cropKm * 0.02;
        starPos[si * 3 + 2] = sr * Math.sin(ph) * Math.sin(th);
      }
      var starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
        color: 0xffffff, size: 1.6, sizeAttenuation: false,
        transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
      stars.renderOrder = -9;
      scene.add(stars);
    }

    /* Terrain mesh, vertex colours like the pin scan palette. */
    var pal = PALETTES[world] || PALETTES.moon;
    var lo = Infinity, hi = -Infinity, i, h;
    for (y = c0; y <= c1; y++) for (x = c0; x <= c1; x++) {
      h = heights[y * N + x]; if (h < lo) lo = h; if (h > hi) hi = h;
    }
    var pos = new Float32Array(M * M * 3), col = new Float32Array(M * M * 3), uvA = new Float32Array(M * M * 2), idx = [];
    /* Surface-dust cover per terrain vertex (0..1), kept for the
       wheel-dust/track interaction while driving. */
    var surf = SURFACE[world] || SURFACE.moon;
    var dustA = new Float32Array(M * M);
    var reliefM = Math.max(1, hi - lo);
    /* Deterministic value noise (same pin = same dust pattern). */
    function hash2(ix, iz) {
      var n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }
    function vnoise(fx, fz) {
      var ix = Math.floor(fx), iz = Math.floor(fz);
      var tx = fx - ix, tz = fz - iz;
      tx = tx * tx * (3 - 2 * tx); tz = tz * tz * (3 - 2 * tz);
      var a = hash2(ix, iz), b = hash2(ix + 1, iz);
      var c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
      return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
    }
    /* Prevailing wind for streaks (atmosphere worlds): fixed per pin,
       streaks stretch long along it and narrow across it. */
    var streakAng = (hash2(N, world.length * 31) - 0.5) * 1.2 + 0.6;
    var streakSin = Math.sin(streakAng), streakCos = Math.cos(streakAng);
    for (y = 0; y < M; y++) for (x = 0; x < M; x++) {
      var gx2 = c0 + x, gz2 = c0 + y;
      h = heights[gz2 * N + gx2]; i = y * M + x;
      pos[i * 3] = (gx2 - N / 2) * cellKm;
      pos[i * 3 + 1] = h / 1000 * exag;
      pos[i * 3 + 2] = (gz2 - N / 2) * cellKm;
      var hx = heights[gz2 * N + Math.min(gx2 + 1, N - 1)] - heights[gz2 * N + Math.max(gx2 - 1, 0)];
      var hy = heights[Math.min(gz2 + 1, N - 1) * N + gx2] - heights[Math.max(gz2 - 1, 0) * N + gx2];
      var shade = 1 - Math.max(-0.5, Math.min(0.5, (hx + hy) / 1000 * exag / (2 * cellKm) * 0.9));
      var t = hi > lo ? (h - lo) / (hi - lo) : 0.5;
      var seg = Math.min(3, Math.floor(t * 4)), f = t * 4 - seg;
      uvA[i * 2] = gx2 / (N - 1); uvA[i * 2 + 1] = gz2 / (N - 1);
      /* Surface dust: pools in lows and hollows, sheds off steep
         slopes, patchy at two scales; wind streaks on atmosphere
         worlds. Concavity = how far below the neighbour average
         this vertex sits, as a fraction of the crop relief. */
      var hAvg = (heights[gz2 * N + Math.min(gx2 + 1, N - 1)] +
                  heights[gz2 * N + Math.max(gx2 - 1, 0)] +
                  heights[Math.min(gz2 + 1, N - 1) * N + gx2] +
                  heights[Math.max(gz2 - 1, 0) * N + gx2]) / 4;
      var hollow = Math.max(0, Math.min(1, (hAvg - h) / reliefM * 14));
      var slopeMag = Math.hypot(hx, hy) / reliefM;
      var flatF = 1 / (1 + slopeMag * 26);
      var patch = 0.45 + 0.55 * vnoise(gx2 * 0.055, gz2 * 0.055) *
                  (0.6 + 0.4 * vnoise(gx2 * 0.22, gz2 * 0.22));
      var dustF = surf.amount * patch * flatF *
                  (0.22 + 0.5 * (1 - t) + 0.55 * hollow);
      if (surf.wind > 0) {
        var along = gx2 * streakSin - gz2 * streakCos;
        var across = gx2 * streakCos + gz2 * streakSin;
        var streakN = vnoise(along * 0.012, across * 0.16);
        var streakF = Math.max(0, (streakN - 0.52) / 0.48);
        dustF += surf.wind * 0.55 * streakF * streakF * flatF * (0.4 + 0.6 * (1 - t));
      }
      dustF = Math.max(0, Math.min(1, dustF));
      dustA[i] = dustF;
      /* Blend dust into the vertex colour over the map texture (or
         the palette fallback): dusty ground takes the dust tone,
         clean/steep ground keeps the real map colours. */
      var dustMix = dustF * 0.62;
      for (var cch = 0; cch < 3; cch++) {
        var base = texImg ? 255 : pal[seg][cch] + (pal[seg + 1][cch] - pal[seg][cch]) * f;
        var mixed = base * (1 - dustMix) + surf.color[cch] * dustMix;
        col[i * 3 + cch] = Math.max(0, Math.min(1, mixed * shade / 255));
      }
      if (x < M - 1 && y < M - 1) {
        var a2 = i, b2 = i + 1, c2 = i + M, d2 = c2 + 1;
        idx.push(a2, c2, b2, b2, c2, d2);
      }
    }
    var tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    tg.setAttribute('uv', new THREE.BufferAttribute(uvA, 2));
    tg.setIndex(idx); tg.computeVertexNormals();
    var groundMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    if (texImg) {
      var gtex = new THREE.Texture(texImg);
      gtex.flipY = false; /* v=0 is the north (top) row of the texture */
      gtex.wrapS = gtex.wrapT = THREE.ClampToEdgeWrapping;
      gtex.magFilter = THREE.LinearFilter;
      gtex.minFilter = THREE.LinearMipmapLinearFilter;
      gtex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      if (THREE.sRGBEncoding) gtex.encoding = THREE.sRGBEncoding;
      gtex.needsUpdate = true;
      groundMat.map = gtex;
    }
    var groundMesh = new THREE.Mesh(tg, groundMat);
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);
    /* Surface-dust thickness at a driving position (bilinear over the
       crop grid), for wheel dust + track visibility. */
    function dustAtKm(px, pz) {
      var gx = px / cellKm + CROP_HALF, gz = pz / cellKm + CROP_HALF;
      gx = Math.max(0, Math.min(M - 1.001, gx));
      gz = Math.max(0, Math.min(M - 1.001, gz));
      var x0 = Math.floor(gx), z0 = Math.floor(gz), fx = gx - x0, fz = gz - z0;
      var a = dustA[z0 * M + x0], b = dustA[z0 * M + x0 + 1];
      var c = dustA[(z0 + 1) * M + x0], d = dustA[(z0 + 1) * M + x0 + 1];
      return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
    }

    /* Horizon: fogged apron disc under the crop + distant peaks ring,
       so the terrain edge never shows a cliff into empty sky. */
    var palMid = pal[1];
    var edgeSum = 0, edgeN = 0;
    for (var ei = c0; ei <= c1; ei += 4) {
      edgeSum += heights[c0 * N + ei] + heights[c1 * N + ei] +
        heights[ei * N + c0] + heights[ei * N + c1];
      edgeN += 4;
    }
    var apronGeo = new THREE.RingGeometry(halfKm * 0.99, cropKm * 2.3, 48, 6);
    /* Radial vertex-colour fade: ground tone at the crop edge melting
       into the horizon/fog colour, so no hard disc edge shows. */
    var apronPos = apronGeo.attributes.position;
    var apronCol = new Float32Array(apronPos.count * 3);
    var apronNear = new THREE.Color(palMid[0] / 255, palMid[1] / 255, palMid[2] / 255);
    var apronFar = new THREE.Color(atmo.fog);
    var apronTmp = new THREE.Color();
    for (var api = 0; api < apronPos.count; api++) {
      var apr = Math.hypot(apronPos.getX(api), apronPos.getY(api));
      var apf = Math.max(0, Math.min(1, (apr - halfKm) / (cropKm * 1.15)));
      apronTmp.copy(apronNear).lerp(apronFar, apf * apf * (3 - 2 * apf));
      apronCol[api * 3] = apronTmp.r; apronCol[api * 3 + 1] = apronTmp.g; apronCol[api * 3 + 2] = apronTmp.b;
    }
    apronGeo.setAttribute('color', new THREE.BufferAttribute(apronCol, 3));
    var apron = new THREE.Mesh(apronGeo,
      new THREE.MeshLambertMaterial({ vertexColors: true }));
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = (edgeN ? edgeSum / edgeN : 0) / 1000 * exag - roverLenKm * 0.2;
    scene.add(apron);
    var peakCount = 72;
    /* Peaks fade into the horizon: shader blends each peak toward the
       fog colour with distance and fades its base out, so the ring
       reads as hazy distant mountains, never hard cones on the sky. */
    var peakMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        peakColor: { value: new THREE.Color(pal[0][0] / 255, pal[0][1] / 255, pal[0][2] / 255) },
        fogColor: { value: new THREE.Color(atmo.fog) },
        sunDirection: { value: sunDir },
        fogNear: { value: cropKm * atmo.fogNear },
        fogFar: { value: cropKm * atmo.fogFar },
        opacity: { value: atmo.stars ? 0.85 : 0.92 }
      },
      vertexShader: 'varying float vH; varying float vDist; varying vec3 vNorm;' +
        ' void main(){ vH = position.y + 0.5;' +
        ' vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);' +
        ' vNorm = normalize(mat3(instanceMatrix) * normal);' +
        ' vDist = distance(cameraPosition, wp.xyz);' +
        ' gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'uniform vec3 peakColor; uniform vec3 fogColor;' +
        ' uniform vec3 sunDirection; uniform float fogNear; uniform float fogFar;' +
        ' uniform float opacity; varying float vH; varying float vDist; varying vec3 vNorm;' +
        ' void main(){ float fogF = smoothstep(fogNear, fogFar * 1.25, vDist);' +
        ' float light = 0.62 + 0.38 * max(dot(normalize(vNorm), normalize(sunDirection)), 0.0);' +
        ' vec3 col = mix(peakColor * light, fogColor, fogF * 0.88);' +
        ' float alpha = opacity * (0.08 + 0.92 * smoothstep(0.0, 0.5, vH)) * (1.0 - fogF * 0.72);' +
        ' gl_FragColor = vec4(pow(col, vec3(0.4545)), alpha); }'
    });
    var peaks = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), peakMat, peakCount);
    peaks.renderOrder = 1;
    var dummy = new THREE.Object3D();
    for (var pk = 0; pk < peakCount; pk++) {
      var ang = pk / peakCount * Math.PI * 2 + rand() * 0.08;
      var prad = cropKm * (0.72 + Math.pow(rand(), 1.4) * 0.85);
      var phgt = cropKm * (0.03 + rand() * 0.085) * (0.75 + prad / cropKm * 0.35);
      dummy.position.set(Math.cos(ang) * prad, apron.position.y + phgt / 2, Math.sin(ang) * prad);
      dummy.scale.set(cropKm * (0.09 + rand() * 0.1), phgt, cropKm * (0.09 + rand() * 0.1));
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.updateMatrix();
      peaks.setMatrixAt(pk, dummy.matrix);
    }
    scene.add(peaks);

    /* Scattered rocks (instanced, decorative; small enough to drive
       over, kept clear of the spawn point). */
    var rockCount = 220;
    var rocks = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshPhongMaterial({ color: atmo.rock, flatShading: true, shininess: 0 }),
      rockCount);
    rocks.castShadow = true; rocks.receiveShadow = true;
    var rockCol = new THREE.Color();
    for (var rk = 0; rk < rockCount; rk++) {
      var rx = 0, rz = 0, tries = 0;
      do {
        rx = (rand() * 2 - 1) * (halfKm - roverLenKm * 2);
        rz = (rand() * 2 - 1) * (halfKm - roverLenKm * 2);
      } while (Math.hypot(rx, rz) < roverLenKm * 3.5 && ++tries < 8);
      var rs = roverLenKm * (0.05 + Math.pow(rand(), 2) * 0.2);
      dummy.position.set(rx, groundY(rx, rz) + rs * 0.35, rz);
      dummy.scale.set(rs * (0.7 + rand() * 0.7), rs * (0.55 + rand() * 0.6), rs * (0.7 + rand() * 0.7));
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      dummy.updateMatrix();
      rocks.setMatrixAt(rk, dummy.matrix);
      var tint = 0.72 + rand() * 0.55;
      rocks.setColorAt(rk, rockCol.setRGB(tint, tint, tint));
    }
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    scene.add(rocks);

    /* Wheel tracks: ring buffer of dark stamps behind the rover. */
    var trackMax = 700, trackIdx = 0, trackUsed = 0, lastTrackX = 0, lastTrackZ = 0;
    var tracks = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: 0x140d08, transparent: true, opacity: 0.3,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      trackMax);
    tracks.renderOrder = 1;
    dummy.scale.set(0, 0, 0); dummy.position.set(0, -cropKm, 0); dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    for (var ti2 = 0; ti2 < trackMax; ti2++) tracks.setMatrixAt(ti2, dummy.matrix);
    scene.add(tracks);
    var trackQ = new THREE.Quaternion(), trackQFlat = new THREE.Quaternion()
      .setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    function stampTracks(x, z, hdg) {
      /* Tracks read deeper where the surface dust is thick. */
      tracks.material.opacity = 0.16 + 0.38 * dustAtKm(x, z);
      var perpX = Math.cos(hdg), perpZ = Math.sin(hdg);
      trackQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -hdg).multiply(trackQFlat);
      [-1, 1].forEach(function (sd) {
        var tx = x + perpX * sd * roverLenKm * 0.36;
        var tz = z + perpZ * sd * roverLenKm * 0.36;
        dummy.position.set(tx, groundY(tx, tz) + roverLenKm * 0.015, tz);
        dummy.quaternion.copy(trackQ);
        dummy.scale.set(roverLenKm * 0.15, roverLenKm * 0.24, 1);
        dummy.updateMatrix();
        tracks.setMatrixAt(trackIdx, dummy.matrix);
        trackIdx = (trackIdx + 1) % trackMax;
        trackUsed = Math.min(trackMax, trackUsed + 1);
      });
      tracks.instanceMatrix.needsUpdate = true;
    }
    function clearTracks() {
      dummy.scale.set(0, 0, 0); dummy.position.set(0, -cropKm, 0);
      dummy.quaternion.identity(); dummy.updateMatrix();
      for (var ci2 = 0; ci2 < trackMax; ci2++) tracks.setMatrixAt(ci2, dummy.matrix);
      tracks.instanceMatrix.needsUpdate = true;
      trackIdx = 0; trackUsed = 0; lastTrackX = 0; lastTrackZ = 0;
    }

    /* Dust: kicked up behind the wheels + faint ambient drift on
       dusty worlds. One preallocated Points buffer, CPU-updated. */
    var dustMax = 260, dustIdx = 0;
    var dustPos = new Float32Array(dustMax * 3);
    var dustVel = new Float32Array(dustMax * 3);
    var dustLife = new Float32Array(dustMax);
    for (var di = 0; di < dustMax; di++) dustPos[di * 3 + 1] = -cropKm;
    var dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    var dustCanvas = document.createElement('canvas');
    dustCanvas.width = dustCanvas.height = 64;
    var dctx = dustCanvas.getContext('2d');
    var grad = dctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    dctx.fillStyle = grad; dctx.fillRect(0, 0, 64, 64);
    var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: atmo.dust, size: roverLenKm * 0.4, sizeAttenuation: true,
      map: new THREE.CanvasTexture(dustCanvas), alphaTest: 0.01,
      transparent: true, opacity: 0.26 * Math.min(1, atmo.dustAmt + 0.25),
      depthWrite: false }));
    dust.renderOrder = 2;
    dust.frustumCulled = false;
    scene.add(dust);
    function emitDust(x, y, z, vx, vy, vz, life) {
      var i3 = dustIdx * 3;
      dustPos[i3] = x; dustPos[i3 + 1] = y; dustPos[i3 + 2] = z;
      dustVel[i3] = vx; dustVel[i3 + 1] = vy; dustVel[i3 + 2] = vz;
      dustLife[dustIdx] = life;
      dustIdx = (dustIdx + 1) % dustMax;
    }


    /* ---- Dynamic weather (Mars/Venus/Titan only) ----
       One line-streak particle system + soft haze sprites around the
       rover. Intensity gusts/eases on layered sines (calm spells and
       storm peaks), driving particle speed/opacity, fog distance,
       sky colour and sun dimming together. Venus gets distant cloud
       lightning flashes (no surface acid rain — it evaporates aloft);
       Titan rain falls slowly in low gravity; Mars dust streams
       sideways on the wind. Visual dressing, not a forecast. */
    var wx = WEATHER[world] || null;
    var wxStormCol = wx ? new THREE.Color(wx.storm) : null;
    var wxFogBase = new THREE.Color(atmo.fog);
    var wxState = { t: rand() * 100, intensity: 0.35, windAng: rand() * Math.PI * 2,
                    flash: 0, nextFlash: 4 + rand() * 7, label: 'calm' };
    var wxLines = null, wxPos = null, wxPart = null, wxHaze = null, wxHazePos = null;
    var bolt = null, boltMat = null;
    var WX_N = 420, WX_HAZE = 160, wxRadius = roverLenKm * 16, wxHeight = roverLenKm * 7;
    if (wx) {
      wxPos = new Float32Array(WX_N * 6);
      wxPart = [];
      for (var wi = 0; wi < WX_N; wi++) {
        wxPart.push({ x: (Math.random() * 2 - 1) * wxRadius,
                      y: Math.random() * wxHeight,
                      z: (Math.random() * 2 - 1) * wxRadius,
                      seed: Math.random() });
      }
      var wxGeo = new THREE.BufferGeometry();
      wxGeo.setAttribute('position', new THREE.BufferAttribute(wxPos, 3));
      wxLines = new THREE.LineSegments(wxGeo, new THREE.LineBasicMaterial({
        color: wx.particle, transparent: true, opacity: 0.35, depthWrite: false }));
      wxLines.frustumCulled = false; wxLines.renderOrder = 2;
      scene.add(wxLines);
      wxHazePos = new Float32Array(WX_HAZE * 3);
      for (var wh = 0; wh < WX_HAZE; wh++) {
        wxHazePos[wh * 3] = (Math.random() * 2 - 1) * wxRadius;
        wxHazePos[wh * 3 + 1] = Math.random() * wxHeight * 0.7;
        wxHazePos[wh * 3 + 2] = (Math.random() * 2 - 1) * wxRadius;
      }
      var wxHazeGeo = new THREE.BufferGeometry();
      wxHazeGeo.setAttribute('position', new THREE.BufferAttribute(wxHazePos, 3));
      wxHaze = new THREE.Points(wxHazeGeo, new THREE.PointsMaterial({
        color: wx.haze, size: roverLenKm * 2.4, sizeAttenuation: true,
        map: new THREE.CanvasTexture(dustCanvas), alphaTest: 0.01,
        transparent: true, opacity: 0.1, depthWrite: false }));
      wxHaze.frustumCulled = false; wxHaze.renderOrder = 2;
      scene.add(wxHaze);
      if (wx.type === 'acid') {
        boltMat = new THREE.LineBasicMaterial({ color: 0xfff4cc, transparent: true, opacity: 0, fog: false });
        bolt = new THREE.Line(new THREE.BufferGeometry(), boltMat);
        bolt.frustumCulled = false; bolt.renderOrder = 3;
        scene.add(bolt);
      }
    }
    function updateWeather(dt, px2, pz2, gy2) {
      if (!wx) return;
      wxState.t += dt;
      var t = wxState.t;
      /* Layered sines: long calm/storm cycle + gust ripple, 0..1. */
      var raw = 0.5 + 0.30 * Math.sin(t * 0.045) + 0.22 * Math.sin(t * 0.13 + 1.7) +
                0.14 * Math.sin(t * 0.71 + 0.4);
      var target = Math.max(0.06, Math.min(1, raw));
      wxState.intensity += (target - wxState.intensity) * Math.min(1, dt * 0.5);
      var inten = wxState.intensity;
      wxState.windAng += dt * 0.02 * Math.sin(t * 0.03);
      wxState.label = inten < 0.3 ? 'calm' : (inten < 0.55 ? 'breezy' :
        (inten < 0.78 ? 'gusting' : 'storm'));
      var windX = Math.sin(wxState.windAng), windZ = -Math.cos(wxState.windAng);
      /* Fog thickens, sky darkens toward storm colour, sun dims. */
      var fogScale = 1 - 0.5 * inten;
      scene.fog.near = cropKm * atmo.fogNear * fogScale;
      scene.fog.far = cropKm * atmo.fogFar * fogScale;
      peakMat.uniforms.fogNear.value = scene.fog.near;
      peakMat.uniforms.fogFar.value = scene.fog.far;
      var stormCol = wxStormCol;
      scene.fog.color.copy(wxFogBase).lerp(stormCol, inten * 0.55);
      peakMat.uniforms.fogColor.value.copy(scene.fog.color);
      skyMat.uniforms.topColor.value.copy(skyBaseTop).lerp(stormCol, inten * 0.5);
      skyMat.uniforms.horizonColor.value.copy(skyBaseHorizon).lerp(stormCol, inten * 0.45);
      sun.intensity = atmo.sunI * (1 - 0.45 * inten) + wxState.flash * 0.7;
      hemi.intensity = atmo.hemiI * (1 - 0.25 * inten) + wxState.flash * 0.9;
      skyMat.uniforms.sunStrength.value = 0.55 * (1 - 0.6 * inten) + wxState.flash * 0.8;
      /* Particle motion per world. Speeds are in enlarged-rover scale. */
      var fall, drift, streak;
      if (wx.type === 'dust')        { fall = roverLenKm * 0.25; drift = roverLenKm * (2 + 9 * inten); streak = 0.16; }
      else if (wx.type === 'methane'){ fall = roverLenKm * (2.2 + 1.6 * inten); drift = roverLenKm * (0.4 + 1.8 * inten); streak = 0.09; }
      else                           { fall = roverLenKm * (0.5 + 0.9 * inten); drift = roverLenKm * (0.8 + 2.6 * inten); streak = 0.06; }
      wxLines.material.opacity = 0.12 + 0.5 * inten;
      wxHaze.material.opacity = 0.05 + 0.16 * inten;
      var active = Math.floor(WX_N * (0.25 + 0.75 * inten));
      wxLines.geometry.setDrawRange(0, active * 2);
      for (var i = 0; i < WX_N; i++) {
        var pt = wxPart[i];
        var sway = Math.sin(t * 2.1 + pt.seed * 17) * roverLenKm * 0.35;
        pt.x += (windX * drift + sway * windZ) * dt;
        pt.z += (windZ * drift - sway * windX) * dt;
        pt.y -= fall * (0.7 + pt.seed * 0.6) * dt;
        /* Wrap in a box that follows the rover; respawn at the top. */
        if (pt.x > wxRadius) pt.x -= wxRadius * 2; if (pt.x < -wxRadius) pt.x += wxRadius * 2;
        if (pt.z > wxRadius) pt.z -= wxRadius * 2; if (pt.z < -wxRadius) pt.z += wxRadius * 2;
        if (pt.y < 0) { pt.y = wxHeight * (0.75 + Math.random() * 0.25);
          pt.x = (Math.random() * 2 - 1) * wxRadius; pt.z = (Math.random() * 2 - 1) * wxRadius; }
        var wxp = px2 + pt.x, wzp = pz2 + pt.z;
        var wyp = Math.max(gy2 + roverLenKm * 0.04, groundY(wxp, wzp) + pt.y);
        var o = i * 6, sl = streak * (0.5 + inten);
        wxPos[o] = wxp; wxPos[o + 1] = wyp; wxPos[o + 2] = wzp;
        wxPos[o + 3] = wxp - windX * drift * sl;
        wxPos[o + 4] = wyp + fall * sl;
        wxPos[o + 5] = wzp - windZ * drift * sl;
      }
      wxLines.geometry.attributes.position.needsUpdate = true;
      for (var j = 0; j < WX_HAZE; j++) {
        var jo = j * 3;
        wxHazePos[jo] += windX * drift * 0.35 * dt;
        wxHazePos[jo + 2] += windZ * drift * 0.35 * dt;
        if (wxHazePos[jo] > wxRadius) wxHazePos[jo] -= wxRadius * 2;
        if (wxHazePos[jo] < -wxRadius) wxHazePos[jo] += wxRadius * 2;
        if (wxHazePos[jo + 2] > wxRadius) wxHazePos[jo + 2] -= wxRadius * 2;
        if (wxHazePos[jo + 2] < -wxRadius) wxHazePos[jo + 2] += wxRadius * 2;
      }
      wxHaze.position.set(px2, gy2 + roverLenKm * 0.3, pz2);
      wxHaze.geometry.attributes.position.needsUpdate = true;
      /* Venus distant lightning: brief sky flash + jagged bolt on the
         horizon, more often as intensity rises. */
      if (bolt) {
        wxState.flash = Math.max(0, wxState.flash - dt * 6);
        wxState.nextFlash -= dt * (0.4 + inten * 1.6);
        if (wxState.nextFlash <= 0) {
          wxState.nextFlash = 3 + Math.random() * 8;
          wxState.flash = 0.7 + Math.random() * 0.6;
          var bang = Math.random() * Math.PI * 2;
          var bx = px2 + Math.sin(bang) * cropKm * 0.55;
          var bz = pz2 - Math.cos(bang) * cropKm * 0.55;
          var bpts = [], by = gy2 + cropKm * 0.16, bxx = bx, bzz = bz;
          for (var bs = 0; bs <= 7; bs++) {
            bpts.push(new THREE.Vector3(bxx, by, bzz));
            by -= cropKm * 0.02;
            bxx += (Math.random() - 0.5) * cropKm * 0.012;
            bzz += (Math.random() - 0.5) * cropKm * 0.012;
          }
          bolt.geometry.dispose();
          bolt.geometry = new THREE.BufferGeometry().setFromPoints(bpts);
        }
        boltMat.opacity = Math.min(0.9, wxState.flash);
      }
    }

    /* Pin marker at spawn (centre). */
    var marker = new THREE.Mesh(
      new THREE.CylinderGeometry(roverLenKm * 0.08, roverLenKm * 0.08, roverLenKm * 3.2, 8),
      new THREE.MeshBasicMaterial({ color: 0x00d9ff }));
    marker.position.set(0, groundY(0, 0) + roverLenKm * 1.6, 0); scene.add(marker);

    var rover = new THREE.Group(); scene.add(rover);
    /* Headlights: twin spots + visible beams, strongest on dark
       airless worlds, subtle in bright haze. Local +Z is forward. */
    [-1, 1].forEach(function (sd) {
      var lamp = new THREE.SpotLight(0xfff2d8, 1.15 * atmo.head,
        roverLenKm * 10, 0.46, 0.65, 1.1);
      lamp.position.set(sd * roverLenKm * 0.2, roverLenKm * 0.38, roverLenKm * 0.42);
      lamp.target.position.set(sd * roverLenKm * 0.35, -roverLenKm * 0.25, roverLenKm * 5);
      rover.add(lamp); rover.add(lamp.target);
      var bulb = new THREE.Mesh(
        new THREE.SphereGeometry(roverLenKm * 0.045, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xfff6dd, fog: false }));
      bulb.position.copy(lamp.position);
      rover.add(bulb);
      var beamLen = roverLenKm * 4.6;
      var beam = new THREE.Mesh(
        new THREE.CylinderGeometry(roverLenKm * 0.05, roverLenKm * 1.05, beamLen, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffedb8, transparent: true,
          opacity: 0.07 * atmo.head + 0.015, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide, fog: false }));
      beam.rotation.x = -Math.PI / 2 + 0.07; /* small end at lamp, opening forward/down */
      beam.position.set(sd * roverLenKm * 0.2, roverLenKm * 0.34, roverLenKm * 0.42 + beamLen / 2);
      beam.renderOrder = 3;
      rover.add(beam);
    });
    var roverReady = false;
    var wheelPivots = [], wheelRadiusKm = roverLenKm * 0.09, steerVis = 0, wheelSpin = 0;
    var modelScale = 1;
    /* Suspension state: damped body heave/pitch/roll (spring velocities). */
    var susp = { y: 0, pitch: 0, roll: 0, vy: 0, vp: 0, vr: 0, init: false };
    /* The GLB wheels are one combined mesh (Wheels_objs), not rigged.
       Split its triangles into 6 clusters (left/right x front/mid/rear)
       and rebuild each as a pivot at its own centre so wheels can spin
       with ground speed and front/rear can steer. */
    function splitWheels(model) {
      var wheelNode = null;
      model.traverse(function (o) { if (/wheel/i.test(o.name || '')) wheelNode = o; });
      if (!wheelNode) return;
      var meshes = [];
      wheelNode.traverse(function (o) { if (o.isMesh && o.geometry && o.geometry.attributes.position) meshes.push(o); });
      if (!meshes.length) return;
      /* Cluster every primitive's triangles: left/right x rear/mid/front. */
      var perMesh = meshes.map(function (mesh) {
        var geo = mesh.geometry, posA = geo.attributes.position;
        var index = geo.index ? geo.index.array : null;
        var triCount = Math.floor((index ? index.length : posA.count) / 3);
        geo.computeBoundingBox();
        var bb = geo.boundingBox, zSpan = (bb.max.z - bb.min.z) || 1;
        var clusters = [[], [], [], [], [], []];
        var v = new THREE.Vector3(), cen = new THREE.Vector3();
        for (var t = 0; t < triCount; t++) {
          cen.set(0, 0, 0);
          for (var k = 0; k < 3; k++) {
            v.fromBufferAttribute(posA, index ? index[t * 3 + k] : t * 3 + k);
            cen.add(v);
          }
          cen.multiplyScalar(1 / 3);
          var side = cen.x < (bb.min.x + bb.max.x) / 2 ? 0 : 1;
          var row = Math.max(0, Math.min(2, Math.floor((cen.z - bb.min.z) / zSpan * 3)));
          clusters[side * 3 + row].push(t);
        }
        return { mesh: mesh, geo: geo, index: index, clusters: clusters };
      });
      if (perMesh.some(function (pm) {
        return pm.clusters.some(function (c) { return !c.length; });
      })) return; /* unexpected geometry: keep original wheels */
      var v2 = new THREE.Vector3();
      for (var ci = 0; ci < 6; ci++) {
        var cMin = new THREE.Vector3(Infinity, Infinity, Infinity);
        var cMax = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
        perMesh.forEach(function (pm) {
          var posA = pm.geo.attributes.position;
          pm.clusters[ci].forEach(function (t) {
            for (var k = 0; k < 3; k++) {
              v2.fromBufferAttribute(posA, pm.index ? pm.index[t * 3 + k] : t * 3 + k);
              cMin.min(v2); cMax.max(v2);
            }
          });
        });
        var center = cMin.clone().add(cMax).multiplyScalar(0.5);
        var pivot = new THREE.Group();
        pivot.rotation.order = 'YXZ'; /* steer (Y) then spin (X) */
        pivot.position.copy(wheelNode.position).add(center);
        pivot.userData.row = ci % 3; /* 0 rear, 1 mid, 2 front (+Z forward) */
        pivot.userData.side = ci < 3 ? 1 : 0; /* model -X = rover right (fwd +Z): 1 right, 0 left */
        pivot.userData.baseY = pivot.position.y;
        pivot.userData.offsetKm = 0; /* suspension travel, world km */
        pivot.userData.offsetVel = 0;
        pivot.userData.spin = 0;
        pivot.userData.radiusKm = Math.max(0.001, (cMax.y - cMin.y) / 2) * Math.abs(modelScale || 1);
        perMesh.forEach(function (pm) {
          var tris = pm.clusters[ci], g2 = new THREE.BufferGeometry();
          Object.keys(pm.geo.attributes).forEach(function (name) {
            var attr = pm.geo.attributes[name], itemSize = attr.itemSize;
            var arr = new Float32Array(tris.length * 3 * itemSize);
            tris.forEach(function (t, ti) {
              for (var k = 0; k < 3; k++) {
                var vi = pm.index ? pm.index[t * 3 + k] : t * 3 + k;
                for (var c = 0; c < itemSize; c++) {
                  var val = attr.array[vi * itemSize + c];
                  if (name === 'position') val -= center.getComponent(c);
                  arr[(ti * 3 + k) * itemSize + c] = val;
                }
              }
            });
            g2.setAttribute(name, new THREE.BufferAttribute(arr, itemSize));
          });
          pivot.add(new THREE.Mesh(g2, pm.mesh.material));
        });
        wheelNode.parent.add(pivot);
        wheelPivots.push(pivot);
        if (ci === 0) wheelRadiusKm = Math.max(0.001, (cMax.y - cMin.y) / 2) *
          Math.abs(model.scale.x || 1);
      }
      meshes.forEach(function (m) { m.visible = false; });
    }
    var gltfLoader = new THREE.GLTFLoader();
    var draco = new THREE.DRACOLoader();
    draco.setDecoderPath('../vendor/draco/');
    draco.setDecoderConfig({ type: 'js' }); /* JS decoder: no wasm binary to bundle */
    gltfLoader.setDRACOLoader(draco);
    gltfLoader.load(ROVER_URL, function (gltf) {
      var model = gltf.scene;
      var box = new THREE.Box3().setFromObject(model);
      var size = box.getSize(new THREE.Vector3());
      var s = roverLenKm / Math.max(size.x, size.z); modelScale = s;
      model.scale.setScalar(s);
      box.setFromObject(model);
      model.position.y = -box.min.y;
      model.position.x = -(box.min.x + box.max.x) / 2;
      model.position.z = -(box.min.z + box.max.z) / 2;
      try { splitWheels(model); } catch (e) { wheelPivots = []; }
      model.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      rover.add(model); roverReady = true;
    }, undefined, function (err) {
      hud.textContent = 'Rover model failed to load (needs internet): ' + (err && err.message || err);
    });

    /* Driving state. */
    var px = 0, pz = 0, heading = 0, speed = 0, camMode = 0, lookYaw = 0;
    var keys = {}, stick = { x: 0, y: 0 }, prevPad = [];
    /* PS Portal / native Android gamepad bridge (via controller.js guard). */
    var nativeAxes = { lx: 0, ly: 0 }, nativeQueue = [];
    window.__atlasDriveInput = {
      native: function (name) { nativeQueue.push(name); },
      axes: function (lx, ly) { nativeAxes.lx = lx || 0; nativeAxes.ly = ly || 0; }
    };
    cleanup.push(function () { delete window.__atlasDriveInput; });
    function reset() { px = 0; pz = 0; heading = 0; speed = 0; lookYaw = 0; steerVis = 0; susp.init = false; clearTracks(); wheelPivots.forEach(function (w) { w.userData.offsetKm = 0; w.userData.offsetVel = 0; }); }
    ov.querySelector('#driveReset').onclick = reset;
    ov.querySelector('#driveCam').onclick = function () { camMode = (camMode + 1) % 2; };

    function onKey(down) {
      return function (e) {
        if (!window.__atlasDriving) return;
        var k = e.key.toLowerCase();
        if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].indexOf(k) >= 0) {
          e.preventDefault(); e.stopPropagation(); keys[k] = down;
        } else if (down && k === 'escape') { e.preventDefault(); e.stopPropagation(); closeDrive(); }
        else if (down && k === 'c') { camMode = (camMode + 1) % 2; }
        else if (down && k === 'r') { reset(); }
      };
    }
    var kd = onKey(true), ku = onKey(false);
    document.addEventListener('keydown', kd, true);
    document.addEventListener('keyup', ku, true);
    cleanup.push(function () {
      document.removeEventListener('keydown', kd, true);
      document.removeEventListener('keyup', ku, true);
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.remove();
    });

    /* Touch joystick + drag look. */
    var stickEl = ov.querySelector('#driveStick'), knob = ov.querySelector('#driveKnob');
    var stickId = null, lookId = null, lookLastX = 0;
    function stickMove(e) {
      var r = stickEl.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      var len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
      stick.x = dx; stick.y = dy;
      knob.style.left = (39 + dx * 36) + 'px'; knob.style.top = (39 + dy * 36) + 'px';
    }
    function stickEnd() {
      stickId = null; stick.x = 0; stick.y = 0;
      knob.style.left = '39px'; knob.style.top = '39px';
    }
    stage.addEventListener('pointerdown', function (e) {
      if (e.target === stickEl || e.target === knob) { stickId = e.pointerId; stickMove(e); }
      else if (e.clientX > stage.clientWidth / 2) { lookId = e.pointerId; lookLastX = e.clientX; }
    });
    stage.addEventListener('pointermove', function (e) {
      if (e.pointerId === stickId) stickMove(e);
      else if (e.pointerId === lookId) { lookYaw -= (e.clientX - lookLastX) * 0.008; lookLastX = e.clientX; }
    });
    ['pointerup', 'pointercancel'].forEach(function (t) {
      stage.addEventListener(t, function (e) {
        if (e.pointerId === stickId) stickEnd();
        if (e.pointerId === lookId) lookId = null;
      });
    });

    function resize() {
      var w = stage.clientWidth, hgt = stage.clientHeight;
      if (!w || !hgt) return;
      renderer.setSize(w, hgt); camera.aspect = w / hgt; camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize); resize();
    cleanup.push(function () { window.removeEventListener('resize', resize); });

    var perfFrames = 0, perfTime = 0, perfStep = 0;
    var camPos = new THREE.Vector3(0, groundY(0, 0) + roverLenKm * 2, roverLenKm * 4.2);
    var last = performance.now();
    running = true;
    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;

      var throttle = 0, steer = 0;
      if (keys['arrowup'] || keys['w']) throttle += 1;
      if (keys['arrowdown'] || keys['s']) throttle -= 1;
      if (keys['arrowleft'] || keys['a']) steer -= 1;
      if (keys['arrowright'] || keys['d']) steer += 1;
      throttle += -stick.y; steer += stick.x;
      if (Math.abs(nativeAxes.lx) > 0.14) steer += nativeAxes.lx;
      if (Math.abs(nativeAxes.ly) > 0.14) throttle += -nativeAxes.ly;
      while (nativeQueue.length) {
        var nb = nativeQueue.shift();
        if (nb === 'circle') { closeDrive(); return; }
        else if (nb === 'triangle') camMode = (camMode + 1) % 2;
        else if (nb === 'square') reset();
        else if (nb === 'r2') throttle += 0.8;
        else if (nb === 'l2') throttle -= 0.8;
        else if (nb === 'up') throttle += 0.8;
        else if (nb === 'down') throttle -= 0.8;
        else if (nb === 'left') steer -= 0.8;
        else if (nb === 'right') steer += 0.8;
      }

      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var pi = 0; pi < pads.length; pi++) {
        var pad = pads[pi]; if (!pad || !pad.connected) continue;
        var ax = pad.axes || [];
        if (Math.abs(ax[0] || 0) > 0.14) steer += ax[0];
        if (Math.abs(ax[1] || 0) > 0.14) throttle += -ax[1];
        if (pad.buttons[7]) throttle += pad.buttons[7].value;
        if (pad.buttons[6]) throttle -= pad.buttons[6].value;
        var pressed = function (i2) { return pad.buttons[i2] && pad.buttons[i2].pressed; };
        if (pressed(1) && !prevPad[1]) { closeDrive(); return; }
        if (pressed(3) && !prevPad[3]) camMode = (camMode + 1) % 2;
        if (pressed(2) && !prevPad[2]) reset();
        prevPad = pad.buttons.map(function (b) { return b.pressed; });
        break;
      }
      throttle = Math.max(-1, Math.min(1, throttle));
      steer = Math.max(-1, Math.min(1, steer));

      var braking = keys[' '];
      var accel = throttle * maxSpeed * 0.85 - speed * 0.30 - (braking ? speed * 3.2 : 0);
      speed += accel * dt;
      speed = Math.max(-maxSpeed * 0.45, Math.min(maxSpeed, speed));
      if (Math.abs(speed) < maxSpeed * 0.004 && !throttle) speed = 0;
      heading += steer * dt * 1.35 * Math.min(1, Math.abs(speed) / (maxSpeed * 0.35) + 0.3) * (speed < 0 ? -1 : 1);
      steerVis += ((-steer * 0.45) - steerVis) /* model forward +Z: right steer is -Y */ * Math.min(1, dt * 7);
      px += Math.sin(heading) * speed * dt;
      pz += -Math.cos(heading) * speed * dt;
      var lim = halfKm - roverLenKm * 2.5;
      px = Math.max(-lim, Math.min(lim, px));
      pz = Math.max(-lim, Math.min(lim, pz));

      var gy = groundY(px, pz);
      var e = roverLenKm * 0.8;
      var gradX = (groundY(px + e, pz) - groundY(px - e, pz)) / (2 * e);
      var gradZ = (groundY(px, pz + e) - groundY(px, pz - e)) / (2 * e);

      /* ---- Rocker-bogie suspension ----
         Pass 1: place body from current damped state, sample the DEM
         under each wheel's own contact patch. Per side, the bogie
         (mid+rear) and rocker (front vs bogie) angles are averaged
         through the differential, exactly how the real linkage keeps
         all six wheels loaded while the body moves about half as much. */
      if (!susp.init) { susp.y = gy; susp.pitch = 0; susp.roll = 0; susp.vy = susp.vp = susp.vr = 0; susp.init = true; }
      rover.position.set(px, susp.y, pz);
      rover.rotation.set(susp.pitch, Math.PI - heading, susp.roll, 'YXZ');
      var contact = []; /* per wheel: ground km at its patch */
      if (wheelPivots.length === 6) {
        rover.updateMatrixWorld(true);
        var wp = new THREE.Vector3();
        wheelPivots.forEach(function (pivot) {
          pivot.getWorldPosition(wp);
          contact.push({ pivot: pivot, x: wp.x, z: wp.z, y: wp.y, ground: groundY(wp.x, wp.z) });
        });
      }
      var targetY = gy + roverLenKm * 0.02, targetPitch = 0, targetRoll = 0;
      if (contact.length === 6) {
        var sideG = [[], []];
        contact.forEach(function (c) { sideG[c.pivot.userData.side][c.pivot.userData.row] = c.ground; });
        var rockerPitch = [0, 1].map(function (sd) {
          var g = sideG[sd]; /* [rear, mid, front] */
          var bogie = (g[0] + g[1]) / 2;
          return Math.atan2(g[2] - bogie, roverLenKm * 0.62);
        });
        var sideHeight = [0, 1].map(function (sd) {
          var g = sideG[sd];
          return (g[2] + (g[0] + g[1]) / 2) / 2; /* rocker pivot height */
        });
        targetPitch = (rockerPitch[0] + rockerPitch[1]) / 2 * 0.9;
        targetRoll = -Math.atan2(sideHeight[1] - sideHeight[0], roverLenKm * 0.72) * 0.9;
        targetY = contact.reduce(function (a, c) { return a + c.ground; }, 0) / 6 + roverLenKm * 0.02;
        /* Gentle squat under throttle / lean in turns, on top of terrain. */
        targetPitch += -throttle * 0.02;
        targetRoll += steer * Math.min(1, Math.abs(speed) / maxSpeed) * 0.035;
      } else {
        var fwdSlope = gradX * Math.sin(heading) - gradZ * Math.cos(heading);
        var sideSlope = gradX * Math.cos(heading) + gradZ * Math.sin(heading);
        targetPitch = Math.atan(fwdSlope) * 0.8;
        targetRoll = -Math.atan(sideSlope) * 0.8;
      }
      targetPitch = Math.max(-0.5, Math.min(0.5, targetPitch));
      targetRoll = Math.max(-0.5, Math.min(0.5, targetRoll));
      /* Spring-damper body motion (slightly underdamped: visible settle). */
      function spring(cur, vel, target, k, c) {
        vel += ((target - cur) * k - vel * c) * dt;
        return [cur + vel * dt, vel];
      }
      var sy = spring(susp.y, susp.vy, targetY, 26, 7.5); susp.y = sy[0]; susp.vy = sy[1];
      var sp = spring(susp.pitch, susp.vp, targetPitch, 30, 8); susp.pitch = sp[0]; susp.vp = sp[1];
      var sr = spring(susp.roll, susp.vr, targetRoll, 30, 8); susp.roll = sr[0]; susp.vr = sr[1];
      rover.position.set(px, susp.y, pz);
      rover.rotation.set(susp.pitch, Math.PI - heading, susp.roll, 'YXZ');

      /* Pass 2: each wheel springs to its own ground point. Travel is
         generous (rocker-bogie range); a final partial contact snap
         keeps the tyre on the terrain — no floating, no clipping. */
      if (contact.length === 6) {
        rover.updateMatrixWorld(true);
        var wp2 = new THREE.Vector3();
        var travelKm = roverLenKm * 0.24;
        contact.forEach(function (c) {
          var pivot = c.pivot, u = pivot.userData;
          pivot.getWorldPosition(wp2);
          var ground = groundY(wp2.x, wp2.z);
          var desiredCentre = ground + u.radiusKm * 0.97; /* 3% sink: contact patch */
          var err = desiredCentre - wp2.y;
          var targetOffset = Math.max(-travelKm, Math.min(travelKm, u.offsetKm + err));
          var so = spring(u.offsetKm, u.offsetVel, targetOffset, 110, 15);
          u.offsetKm = so[0]; u.offsetVel = so[1];
          if (Math.abs(targetOffset - u.offsetKm) > u.radiusKm * 0.02) {
            u.offsetKm += (targetOffset - u.offsetKm) * 0.65; /* guarantee contact */
          }
          pivot.position.y = u.baseY + u.offsetKm / Math.max(1e-6, Math.abs(modelScale));
          /* Per-wheel spin: outer wheels travel further in a turn. */
          var sideSign = u.side === 1 ? 1 : -1;
          var wheelSpeed = speed * (1 + steerVis * sideSign * 0.55);
          u.spin += wheelSpeed * dt / Math.max(0.001, u.radiusKm);
          pivot.rotation.x = u.spin;
          pivot.rotation.y = u.row === 1 ? 0 : (u.row === 2 ? steerVis : -steerVis * 0.7);
        });
      }

      /* Sky/stars/sun follow the rover; shadow camera snapped to a
         grid so shadows do not shimmer while driving. */
      sky.position.set(px, 0, pz);
      if (stars) stars.position.set(px, 0, pz);
      var snap = roverLenKm * 0.5;
      var sunTx = Math.round(px / snap) * snap, sunTz = Math.round(pz / snap) * snap;
      sun.target.position.set(sunTx, gy, sunTz);
      sun.position.set(sunTx + sunDir.x * cropKm * 0.7,
        gy + sunDir.y * cropKm * 0.7, sunTz + sunDir.z * cropKm * 0.7);
      sun.target.updateMatrixWorld();

      /* Wheel tracks while moving. */
      if (Math.abs(speed) > maxSpeed * 0.03 &&
          Math.hypot(px - lastTrackX, pz - lastTrackZ) > roverLenKm * 0.2) {
        stampTracks(px - Math.sin(heading) * roverLenKm * 0.42,
          pz + Math.cos(heading) * roverLenKm * 0.42, heading);
        lastTrackX = px; lastTrackZ = pz;
      }

      /* Dust kicked up by the wheels, scaled by speed and by how
         thick the surface dust is under the rover: dusty hollows
         throw a plume, bare steep rock barely any. Airless worlds:
         ballistic arcs (higher throw, no drift). Atmosphere worlds:
         dust lingers and drifts downwind with the weather. */
      var speedFrac = Math.abs(speed) / maxSpeed;
      var localDust = dustAtKm(px, pz);
      dust.material.opacity = (0.1 + 0.3 * localDust) *
        Math.min(1, atmo.dustAmt + 0.35);
      if (speedFrac > 0.1 && localDust > 0.04) {
        var emitN = Math.min(6, Math.floor(0.6 + speedFrac * 5 * localDust *
          (0.4 + atmo.dustAmt)));
        var windDriftX = 0, windDriftZ = 0;
        if (surf.air) {
          var wAng = wx ? wxState.windAng : streakAng;
          var wSpd = roverLenKm * (0.3 + (wx ? wxState.intensity * 1.6 : 0.3));
          windDriftX = Math.sin(wAng) * wSpd; windDriftZ = -Math.cos(wAng) * wSpd;
        }
        for (var en = 0; en < emitN; en++) {
          var sideOff = (Math.random() * 2 - 1) * roverLenKm * 0.42;
          var backOff = roverLenKm * (0.15 + Math.random() * 0.45);
          var ex = px - Math.sin(heading) * backOff + Math.cos(heading) * sideOff;
          var ez = pz + Math.cos(heading) * backOff + Math.sin(heading) * sideOff;
          emitDust(ex, groundY(ex, ez) + roverLenKm * 0.07, ez,
            -Math.sin(heading) * speed * 0.28 + windDriftX +
              (Math.random() - 0.5) * roverLenKm * 0.35,
            roverLenKm * (surf.air ? 0.22 : 0.55) *
              (0.4 + Math.random()) * (0.35 + speedFrac) * (0.5 + localDust),
            Math.cos(heading) * speed * 0.28 + windDriftZ +
              (Math.random() - 0.5) * roverLenKm * 0.35,
            surf.air ? 1.4 + Math.random() * 2.2 : 0.8 + Math.random() * 1.1);
        }
      } else if (surf.air && atmo.dustAmt >= 0.5 && Math.random() < 0.3) {
        /* Ambient dust settling: spawn over the dustiest nearby spot
           so motes drift down into the hollows where dust pools. */
        var ax2 = px, az2 = pz, bestDust = -1;
        for (var cand = 0; cand < 4; cand++) {
          var cx2 = px + (Math.random() * 2 - 1) * roverLenKm * 7;
          var cz2 = pz + (Math.random() * 2 - 1) * roverLenKm * 7;
          var cd = dustAtKm(cx2, cz2);
          if (cd > bestDust) { bestDust = cd; ax2 = cx2; az2 = cz2; }
        }
        emitDust(ax2, groundY(ax2, az2) + roverLenKm * (0.3 + Math.random() * 1.2),
          az2, roverLenKm * 0.3, -roverLenKm * 0.06, roverLenKm * 0.1,
          3 + Math.random() * 2.5);
      }
      for (var du = 0; du < dustMax; du++) {
        if (dustLife[du] <= 0) continue;
        dustLife[du] -= dt;
        var d3 = du * 3;
        if (dustLife[du] <= 0) { dustPos[d3 + 1] = -cropKm; continue; }
        /* Airless: ballistic arc, no drag. Atmosphere: drag +
           gentle settle, dust hangs and drifts. */
        dustVel[d3 + 1] -= roverLenKm * (surf.air ? 0.16 : 0.55) * dt;
        if (surf.air) { dustVel[d3] *= (1 - dt * 0.7); dustVel[d3 + 2] *= (1 - dt * 0.7); }
        dustPos[d3] += dustVel[d3] * dt;
        dustPos[d3 + 1] += dustVel[d3 + 1] * dt;
        dustPos[d3 + 2] += dustVel[d3 + 2] * dt;
        /* Settle onto the terrain instead of sinking through it. */
        var dustGround = groundY(dustPos[d3], dustPos[d3 + 2]) + roverLenKm * 0.03;
        if (dustPos[d3 + 1] < dustGround) {
          dustPos[d3 + 1] = dustGround;
          dustVel[d3] *= 0.4; dustVel[d3 + 1] = 0; dustVel[d3 + 2] *= 0.4;
          dustLife[du] = Math.min(dustLife[du], 0.45);
        }
      }
      dustGeo.attributes.position.needsUpdate = true;
      updateWeather(dt, px, pz, gy);

      var dist = camMode === 0 ? roverLenKm * 4.2 : roverLenKm * 17;
      var camH = camMode === 0 ? roverLenKm * 2 : roverLenKm * 10;
      var camYaw = heading + lookYaw;
      var want = new THREE.Vector3(
        px - Math.sin(camYaw) * dist,
        Math.max(gy + camH, groundY(px - Math.sin(camYaw) * dist, pz + Math.cos(camYaw) * dist) + roverLenKm * 0.8),
        pz + Math.cos(camYaw) * dist);
      camPos.lerp(want, 1 - Math.pow(0.0015, dt));
      camera.position.copy(camPos);
      camera.lookAt(px + Math.sin(heading) * roverLenKm * 1.7, gy + roverLenKm * 0.5, pz - Math.cos(heading) * roverLenKm * 1.7);

      var elev = Math.round((meta.median_m || 0) + heightAtKm(px, pz));
      var slopeDeg = Math.round(Math.atan(Math.hypot(gradX, gradZ) / exag) * 180 / Math.PI);
      var compass = ['N','NE','E','SE','S','SW','W','NW'][Math.round(((heading * 180 / Math.PI) % 360 + 360) % 360 / 45) % 8];
      hud.innerHTML = (roverReady ? 'Perseverance · ' + pin.name : 'Loading Perseverance model…') +
        '<br>Speed ' + Math.abs(Math.round(speed * 3600)) + ' km/h (enlarged-rover scale)' +
        '<br>Heading ' + compass + ' · Elevation ' + elev + ' m · Slope ' + slopeDeg + '°' +
        (wx ? '<br>Weather (visual): ' + wx.label + ' · ' + wxState.label : '');
      renderer.render(scene, camera);

      /* Performance guard: if frame rate sags, step pixel ratio down,
         then drop shadows. Checked over ~90-frame windows. */
      perfFrames++; perfTime += dt;
      if (perfFrames >= 90) {
        var avgMs = perfTime / perfFrames * 1000;
        perfFrames = 0; perfTime = 0;
        if (avgMs > 27 && perfStep < 3) {
          perfStep++;
          if (perfStep === 1 && pixelRatio > 1.25) { pixelRatio = 1.25; renderer.setPixelRatio(pixelRatio); resize(); }
          else if (perfStep === 2 && pixelRatio > 1) { pixelRatio = 1; renderer.setPixelRatio(pixelRatio); resize(); }
          else { sun.castShadow = false; if (wxLines) wxLines.visible = false; if (wxHaze) wxHaze.visible = false; }
        }
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function ensureButton() {
    var btn = document.getElementById('driveBtn');
    if (btn) return btn;
    var anchor = document.getElementById('terrainBtn') || document.getElementById('modelBtn') ||
      document.querySelector('.card-actions');
    if (!anchor || !anchor.parentNode) return null;
    btn = document.createElement('button');
    btn.id = 'driveBtn'; btn.className = 'btn primary';
    btn.style.cssText = 'margin-top:10px;width:100%';
    btn.textContent = '🚗 Drive Perseverance here';
    anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    btn.addEventListener('click', openDrive);
    return btn;
  }
  function refresh() {
    var btn = ensureButton();
    if (!btn) return;
    loadManifest().then(function (m) {
      var pin = currentPin(m);
      btn.style.display = pin ? '' : 'none';
      if (pin) btn.textContent = '🚗 Drive Perseverance — ' + pin.name;
    }).catch(function () { btn.style.display = 'none'; });
  }
  function init() {
    refresh();
    var nameEl = document.getElementById('placeName');
    if (nameEl && window.MutationObserver) {
      new MutationObserver(refresh).observe(nameEl, { childList: true, characterData: true, subtree: true });
    }
    document.addEventListener('click', function () { setTimeout(refresh, 350); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
