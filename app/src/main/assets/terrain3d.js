/* Atlas Orbital pin 3D terrain: real DEM heightmaps (256x256, delta+gzip+b64)
   generated per pin from mission elevation data; GLB built at runtime.
   Ground texture: 1024x1024 JPEG per pin in assets/textures/<world>/
   (base64), cropped from the same geographic window of the world's
   bundled global orbital mosaic map tiles, upscaled/enhanced with a DEM
   hillshade overlay (native crop size + upscale factor labelled in the
   terrain manifest; upscaling adds no new imagery detail). Embedded in
   the GLB as baseColorTexture; palette vertex colours are the fallback
   if the texture cannot load.
   Self-injects a terrain button into the place card on every world page. */
(function () {
  'use strict';
  var parts = location.pathname.split('/').filter(Boolean);
  var world = parts[parts.length - 2] || '';
  var WORLDS = ['mars','moon','mercury','venus','titan','rhea','ceres','vesta','enceladus'];
  if (WORLDS.indexOf(world) < 0) return;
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
  var manifest = null, manifestLoading = null, cache = {};
  /* App runs from file:///android_asset/ where fetch() is blocked in
     Android WebView; XHR works (allowFileAccessFromFileURLs). */
  function loadText(url) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.onload = function () {
        if ((xhr.status === 0 || xhr.status === 200) && xhr.responseText) resolve(xhr.responseText);
        else reject(new Error('load ' + url + ' status ' + xhr.status));
      };
      xhr.onerror = function () {
        if (window.fetch) fetch(url).then(function (r) { return r.text(); }).then(resolve, reject);
        else reject(new Error('load failed ' + url));
      };
      xhr.send();
    });
  }
  function loadManifest() {
    if (manifest) return Promise.resolve(manifest);
    if (!manifestLoading) manifestLoading = loadText('../terrain/' + world + '.json')
      .then(function (t) { manifest = JSON.parse(t); return manifest; })
      .catch(function (e) { manifestLoading = null; throw e; });
    return manifestLoading;
  }
  function places() { return window.MARS_PLACES || window.RHEA_PLACES || []; }
  function currentPin() {
    var el = document.getElementById('placeName');
    if (!el) return null;
    var name = el.textContent.trim();
    var ps = places();
    for (var i = 0; i < ps.length; i++) if (ps[i].name === name) return ps[i];
    return null;
  }
  function ensureOverlay() {
    var ov = document.getElementById('terrainOverlay');
    if (ov) return ov;
    if (!document.querySelector('script[data-terrain-mv]') && !window.customElements.get('model-viewer')) {
      var s = document.createElement('script');
      s.type = 'module'; s.src = '../mars/vendor/model-viewer.min.js';
      s.setAttribute('data-terrain-mv', '1');
      document.head.appendChild(s);
    }
    ov = document.createElement('div');
    ov.id = 'terrainOverlay'; ov.className = 'lightbox'; ov.hidden = true;
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:#05080f';
    ov.innerHTML = '<div class="lightbox-bar" style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;color:#eaf4ff;font:600 15px system-ui">' +
      '<span id="terrainTitle"></span><button id="terrainClose" aria-label="Close 3D terrain" style="background:none;border:0;color:#fff;font-size:22px;cursor:pointer">✕</button></div>' +
      '<model-viewer id="terrainViewer" camera-controls auto-rotate shadow-intensity="0" exposure="1.15" style="flex:1;width:100%;background:radial-gradient(circle at 50% 65%, #16263c, #05080f 72%)"></model-viewer>';
    document.body.appendChild(ov);
    ov.querySelector('#terrainClose').addEventListener('click', function () {
      ov.hidden = true; ov.style.display = 'none';
      ov.querySelector('#terrainViewer').removeAttribute('src');
    });
    return ov;
  }
  function decodeHeightmap(b64) {
    var bin = atob(b64.trim());
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('gzip unsupported'));
    var src = (typeof Blob !== 'undefined' && Blob.prototype.stream) ? new Blob([bytes]).stream() : new Response(bytes).body;
    var stream = src.pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer().then(function (buf) {
      return new Int16Array(buf);
    });
  }
  function decodeB64Bytes(b64) {
    var bin = atob(b64.trim()), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function buildGlb(delta, meta, texBytes) {
    var N = meta.grid, win = meta.window_km, exag = meta.exaggeration, scale = meta.scale_m;
    var heights = new Float32Array(N * N);
    for (var y = 0; y < N; y++) {
      var acc = 0;
      for (var x = 0; x < N; x++) { acc += delta[y * N + x]; heights[y * N + x] = acc * scale; }
    }
    var lo = Infinity, hi = -Infinity, i, h;
    for (i = 0; i < heights.length; i++) { h = heights[i]; if (h < lo) lo = h; if (h > hi) hi = h; }
    var pos = new Float32Array(N * N * 3);
    var col = new Uint8Array(N * N * 3);
    var uv = new Float32Array(N * N * 2);
    var pal = PALETTES[world] || PALETTES.moon;
    var cellKm = win / (N - 1);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      i = y * N + x; h = heights[i];
      pos[i * 3] = (x / (N - 1) - 0.5) * win;
      pos[i * 3 + 1] = (h / 1000) * exag;
      pos[i * 3 + 2] = (y / (N - 1) - 0.5) * win;
      var hx = heights[y * N + Math.min(x + 1, N - 1)] - heights[y * N + Math.max(x - 1, 0)];
      var hy = heights[Math.min(y + 1, N - 1) * N + x] - heights[Math.max(y - 1, 0) * N + x];
      var shade = 1 - Math.max(-0.55, Math.min(0.55, (hx + hy) / 1000 * exag / (2 * cellKm) * 0.9));
      var t = hi > lo ? (h - lo) / (hi - lo) : 0.5;
      var seg = Math.min(3, Math.floor(t * 4)), f = t * 4 - seg;
      uv[i * 2] = x / (N - 1); uv[i * 2 + 1] = y / (N - 1);
      for (var c = 0; c < 3; c++) {
        /* With a map texture, vertex colour is shade-only so it does not
           tint the real map colours; without one, palette colours. */
        var v = texBytes ? 255 : pal[seg][c] + (pal[seg + 1][c] - pal[seg][c]) * f;
        col[i * 3 + c] = Math.max(0, Math.min(255, Math.round(v * shade)));
      }
    }
    var idx = new Uint16Array((N - 1) * (N - 1) * 6), k = 0;
    for (y = 0; y < N - 1; y++) for (x = 0; x < N - 1; x++) {
      var a = y * N + x, b = a + 1, cc = a + N, d = cc + 1;
      idx[k++] = a; idx[k++] = cc; idx[k++] = b; idx[k++] = b; idx[k++] = cc; idx[k++] = d;
    }
    var binParts = texBytes ? [pos, col, uv, idx, texBytes] : [pos, col, idx];
    var binLen = 0, offsets = [];
    binParts.forEach(function (p) { offsets.push(binLen); binLen += p.byteLength; if (binLen % 4) binLen += 4 - binLen % 4; });
    var minY = lo / 1000 * exag, maxY = hi / 1000 * exag;
    var attrs = { POSITION: 0, COLOR_0: 1 };
    if (texBytes) attrs.TEXCOORD_0 = 2;
    var gltf = {
      asset: { version: '2.0', generator: 'Atlas Orbital terrain3d', extras: { label: meta.label, coverage: meta.coverage, texture: meta.texture_label || null } },
      scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
      meshes: [{ primitives: [{ attributes: attrs, indices: texBytes ? 3 : 2, material: 0, mode: 4 }] }],
      materials: [{ pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 1 }, extensions: { KHR_materials_unlit: {} } }],
      extensionsUsed: ['KHR_materials_unlit'],
      accessors: [
        { bufferView: 0, componentType: 5126, count: N * N, type: 'VEC3', min: [-win / 2, minY, -win / 2], max: [win / 2, maxY, win / 2] },
        { bufferView: 1, componentType: 5121, count: N * N, type: 'VEC3', normalized: true }
      ],
      bufferViews: [
        { buffer: 0, byteOffset: offsets[0], byteLength: pos.byteLength, target: 34962 },
        { buffer: 0, byteOffset: offsets[1], byteLength: col.byteLength, target: 34962 }
      ],
      buffers: [{ byteLength: binLen }]
    };
    if (texBytes) {
      gltf.accessors.push(
        { bufferView: 2, componentType: 5126, count: N * N, type: 'VEC2' },
        { bufferView: 3, componentType: 5123, count: idx.length, type: 'SCALAR' });
      gltf.bufferViews.push(
        { buffer: 0, byteOffset: offsets[2], byteLength: uv.byteLength, target: 34962 },
        { buffer: 0, byteOffset: offsets[3], byteLength: idx.byteLength, target: 34963 },
        { buffer: 0, byteOffset: offsets[4], byteLength: texBytes.byteLength });
      gltf.images = [{ bufferView: 4, mimeType: 'image/jpeg', name: meta.name + ' ground texture' }];
      gltf.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }];
      gltf.textures = [{ sampler: 0, source: 0 }];
      gltf.materials[0].pbrMetallicRoughness.baseColorTexture = { index: 0, texCoord: 0 };
    } else {
      gltf.accessors.push({ bufferView: 2, componentType: 5123, count: idx.length, type: 'SCALAR' });
      gltf.bufferViews.push({ buffer: 0, byteOffset: offsets[2], byteLength: idx.byteLength, target: 34963 });
    }
    var json = new TextEncoder().encode(JSON.stringify(gltf));
    var jsonPad = (4 - json.length % 4) % 4;
    var total = 12 + 8 + json.length + jsonPad + 8 + binLen;
    var out = new ArrayBuffer(total), dv = new DataView(out), u8 = new Uint8Array(out);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, json.length + jsonPad, true); dv.setUint32(16, 0x4E4F534A, true);
    u8.set(json, 20);
    for (i = 0; i < jsonPad; i++) u8[20 + json.length + i] = 0x20;
    var binOff = 20 + json.length + jsonPad;
    dv.setUint32(binOff, binLen, true); dv.setUint32(binOff + 4, 0x004E4942, true);
    binParts.forEach(function (p, j) { u8.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), binOff + 8 + offsets[j]); });
    return new Blob([out], { type: 'model/gltf-binary' });
  }
  function openTerrain(pin, meta) {
    var ov = ensureOverlay();
    ov.hidden = false; ov.style.display = 'flex';
    ov.querySelector('#terrainTitle').textContent = meta.label;
    var viewer = ov.querySelector('#terrainViewer');
    viewer.setAttribute('alt', meta.label);
    if (cache[pin.id]) { viewer.setAttribute('src', cache[pin.id]); return; }
    var texP = meta.texture ? loadText('../' + meta.texture).then(decodeB64Bytes).catch(function () { return null; })
      : Promise.resolve(null);
    Promise.all([loadText('../' + meta.file).then(decodeHeightmap), texP])
      .then(function (res) {
        cache[pin.id] = URL.createObjectURL(buildGlb(res[0], meta, res[1]));
        if (res[1] && meta.texture_label) ov.querySelector('#terrainTitle').textContent = meta.label + ' · ' + meta.texture_label;
        viewer.setAttribute('src', cache[pin.id]);
      })
      .catch(function (e) { ov.querySelector('#terrainTitle').textContent = meta.label + ' (failed: ' + (e && e.message || e) + ')'; });
  }
  function ensureButton() {
    var btn = document.getElementById('terrainBtn');
    if (btn) return btn;
    var anchor = document.getElementById('modelBtn') || document.querySelector('.card-actions');
    if (!anchor || !anchor.parentNode) return null;
    btn = document.createElement('button');
    btn.id = 'terrainBtn'; btn.className = 'btn primary';
    btn.style.cssText = 'margin-top:10px;width:100%';
    btn.textContent = '🧊 View 3D terrain scan';
    anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    btn.addEventListener('click', function () {
      var pin = currentPin();
      var ov = ensureOverlay();
      ov.hidden = false; ov.style.display = 'flex';
      ov.querySelector('#terrainTitle').textContent = 'Loading 3D terrain…';
      if (!pin) { ov.querySelector('#terrainTitle').textContent = 'No pin selected'; return; }
      loadManifest().then(function (m) {
        if (m[pin.id]) openTerrain(pin, m[pin.id]);
        else ov.querySelector('#terrainTitle').textContent = 'No 3D terrain for ' + pin.name;
      }).catch(function (e) {
        ov.querySelector('#terrainTitle').textContent = '3D terrain failed: ' + (e && e.message || e);
      });
    });
    return btn;
  }
  function refresh() {
    var btn = ensureButton();
    if (!btn) return;
    var pin = currentPin();
    if (!pin) { btn.style.display = 'none'; return; }
    loadManifest().then(function (m) {
      var meta = m[pin.id];
      btn.style.display = meta ? '' : 'none';
      if (meta) btn.textContent = '🧊 View 3D terrain — ' + pin.name;
    }).catch(function () { btn.style.display = ''; });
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
