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
      Math.round(roverLenKm * 1000) + ' m for visibility (same rover at every site) · model loads online';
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

    var renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    stage.insertBefore(renderer.domElement, stage.firstChild);
    renderer.domElement.style.cssText = 'position:absolute;inset:0';
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(SKY[world]);
    scene.fog = new THREE.Fog(SKY[world], cropKm * 0.35, cropKm * 1.6);
    var camera = new THREE.PerspectiveCamera(58, 1, roverLenKm * 0.02, cropKm * 4);
    scene.add(new THREE.HemisphereLight(0xffe0bd, 0x5a3418, 0.95));
    var sun = new THREE.DirectionalLight(0xffffff, 1.15);
    sun.position.set(cropKm * 0.3, cropKm * 0.5, cropKm * 0.15); scene.add(sun);

    /* Terrain mesh, vertex colours like the pin scan palette. */
    var pal = PALETTES[world] || PALETTES.moon;
    var lo = Infinity, hi = -Infinity, i, h;
    for (y = c0; y <= c1; y++) for (x = c0; x <= c1; x++) {
      h = heights[y * N + x]; if (h < lo) lo = h; if (h > hi) hi = h;
    }
    var pos = new Float32Array(M * M * 3), col = new Float32Array(M * M * 3), uvA = new Float32Array(M * M * 2), idx = [];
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
      for (var cch = 0; cch < 3; cch++) {
        /* With the map texture, vertex colour is shade-only so the real
           map colours are not tinted; palette colours are the fallback. */
        var base = texImg ? 255 : pal[seg][cch] + (pal[seg + 1][cch] - pal[seg][cch]) * f;
        col[i * 3 + cch] = Math.max(0, Math.min(1, base * shade / 255));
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
      gtex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      gtex.needsUpdate = true;
      groundMat.map = gtex;
    }
    scene.add(new THREE.Mesh(tg, groundMat));

    /* Pin marker at spawn (centre). */
    var marker = new THREE.Mesh(
      new THREE.CylinderGeometry(roverLenKm * 0.08, roverLenKm * 0.08, roverLenKm * 3.2, 8),
      new THREE.MeshBasicMaterial({ color: 0x00d9ff }));
    marker.position.set(0, groundY(0, 0) + roverLenKm * 1.6, 0); scene.add(marker);

    var rover = new THREE.Group(); scene.add(rover);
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
    function reset() { px = 0; pz = 0; heading = 0; speed = 0; lookYaw = 0; steerVis = 0; susp.init = false; wheelPivots.forEach(function (w) { w.userData.offsetKm = 0; w.userData.offsetVel = 0; }); }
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
        '<br>Heading ' + compass + ' · Elevation ' + elev + ' m · Slope ' + slopeDeg + '°';
      renderer.render(scene, camera);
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
