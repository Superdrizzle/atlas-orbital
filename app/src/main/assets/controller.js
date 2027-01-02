/* Atlas Orbital controller support — PS Portal / DualSense / any gamepad + keyboard.
   Mapping: D-pad/left stick move focus (left stick pans map), ✕ select, ○ back,
   △ search, □ layers/audio, L1/R1 prev/next, L2/R2 zoom out/in, Options help/menu.
   Native Android gamepad events arrive via AtlasController.native()/nativeAxes()
   from MainActivity; the Gamepad API and keyboard work as fallbacks. */
(function () {
  'use strict';
  if (window.AtlasController) return;

  var style = document.createElement('style');
  style.textContent =
    '.ctl-focus{outline:3px solid #00D9FF!important;outline-offset:2px;box-shadow:0 0 0 5px rgba(0,217,255,.35),0 0 22px rgba(0,217,255,.55)!important;z-index:60}' +
    '#ctlHelp{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(3,8,24,.72)}' +
    '#ctlHelp.open{display:flex}' +
    '#ctlHelp .box{background:#071633;border:1.5px solid #00D9FF;border-radius:18px;padding:20px 26px;color:#fff;' +
    'font:15px/1.9 system-ui;max-width:min(92vw,460px);box-shadow:0 0 34px rgba(0,217,255,.4)}' +
    '#ctlHelp h2{margin:0 0 6px;font-size:17px;letter-spacing:.18em;color:#00D9FF}' +
    '#ctlHelp b{display:inline-block;min-width:86px;color:#9fd8ff}';
  document.head.appendChild(style);

  var help = document.createElement('div');
  help.id = 'ctlHelp';
  help.innerHTML = '<div class="box"><h2>🎮 CONTROLLER</h2>' +
    '<div><b>D-pad / Stick</b> move · pan map</div>' +
    '<div><b>✕ Cross</b> select</div>' +
    '<div><b>○ Circle</b> back / close</div>' +
    '<div><b>△ Triangle</b> search</div>' +
    '<div><b>□ Square</b> layers / audio</div>' +
    '<div><b>L1 / R1</b> previous / next</div>' +
    '<div><b>L2 / R2</b> zoom out / in</div>' +
    '<div><b>Right stick</b> scroll</div>' +
    '<div><b>Options</b> this menu</div></div>';
  document.body.appendChild(help);
  var helpTimer = null;
  function showHelp(autoHide) {
    help.classList.add('open');
    clearTimeout(helpTimer);
    if (autoHide) helpTimer = setTimeout(function () { help.classList.remove('open'); }, 6000);
  }
  function toggleHelp() {
    if (help.classList.contains('open')) { help.classList.remove('open'); clearTimeout(helpTimer); }
    else showHelp(false);
  }
  help.addEventListener('click', toggleHelp);

  function visible(el) {
    if (!el || el.disabled || el.hidden) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05;
  }
  function focusables() {
    var sel = 'button,a[href],input,select,textarea,[onclick],.card,.result,[tabindex]';
    return Array.prototype.filter.call(document.querySelectorAll(sel), function (el) {
      return visible(el) && el.getAttribute('tabindex') !== '-2' && !help.contains(el);
    });
  }
  var current = null;
  function setFocus(el) {
    if (current) current.classList.remove('ctl-focus');
    current = el || null;
    if (current) {
      current.classList.add('ctl-focus');
      try { current.focus({ preventScroll: true }); } catch (e) { try { current.focus(); } catch (e2) {} }
      current.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  function move(dir) {
    var items = focusables();
    if (!items.length) return;
    if (!current || items.indexOf(current) < 0) { setFocus(items[0]); return; }
    var r = current.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2, best = null, bestScore = 1e18;
    items.forEach(function (el) {
      if (el === current) return;
      var q = el.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
      var dx = x - cx, dy = y - cy, primary, cross;
      if (dir === 'left') { primary = -dx; cross = Math.abs(dy); }
      else if (dir === 'right') { primary = dx; cross = Math.abs(dy); }
      else if (dir === 'up') { primary = -dy; cross = Math.abs(dx); }
      else { primary = dy; cross = Math.abs(dx); }
      if (primary < 4) return;
      var score = primary + cross * 2.2;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (best) setFocus(best);
  }
  function step(n) { // L1/R1: prev/next in DOM order
    var items = focusables();
    if (!items.length) return;
    var i = items.indexOf(current);
    if (i < 0) { setFocus(n > 0 ? items[0] : items[items.length - 1]); return; }
    setFocus(items[(i + n + items.length) % items.length]);
  }
  function clickId(id) {
    var el = document.getElementById(id);
    if (el && visible(el)) { el.click(); return true; }
    return false;
  }
  function isOpen(id) {
    var el = document.getElementById(id);
    return !!el && visible(el) && !el.hidden &&
      (el.classList.contains('open') || el.classList.contains('visible') ||
       el.classList.contains('show') || getComputedStyle(el).display !== 'none');
  }
  function panelOpen() {
    return ['searchOverlay', 'layersPanel', 'audioPanel', 'aboutOverlay', 'placeCard',
      'lightbox', 'modelOverlay'].some(isOpen) ||
      !!document.querySelector('.viewer.open,#viewer.open');
  }

  function select() {
    if (help.classList.contains('open')) { toggleHelp(); return; }
    var items = focusables();
    if (!current || items.indexOf(current) < 0) { if (items.length) setFocus(items[0]); return; }
    if (current.tagName === 'INPUT') { current.focus(); return; }
    current.click();
    setTimeout(function () { // focus first control of whatever just opened
      var now = focusables();
      if (now.length && now.indexOf(current) < 0) setFocus(now[0]);
    }, 350);
  }
  function back() {
    if (help.classList.contains('open')) { toggleHelp(); return true; }
    // World pages already know how to close their topmost sheet.
    if (typeof window.aresHandleBack === 'function') {
      try { if (window.aresHandleBack()) return true; } catch (e) {}
    }
    var closers = ['lightboxClose', 'modelClose', 'searchClose', 'layersClose',
      'audioClose', 'aboutClose', 'cardClose'];
    for (var i = 0; i < closers.length; i++) if (clickId(closers[i])) return true;
    var viewer = document.querySelector('.viewer.open,#viewer.open');
    if (viewer) { viewer.classList.remove('open'); return true; }
    if (/\/[^/]+\/index\.html$/.test(location.pathname)) { location.href = '../index.html'; return true; }
    return false;
  }
  function triangle() { // search, else menu/help
    if (!clickId('searchTrigger')) toggleHelp();
    else setTimeout(function () {
      var inp = document.getElementById('searchInput');
      var first = document.querySelector('#searchResults .result, #filterChips .chip');
      if (first && visible(first)) setFocus(first); else if (inp) setFocus(inp);
    }, 350);
  }
  function square() { // layers, then audio if layers already open; selector: solar wind
    if (isOpen('layersPanel')) { clickId('layersClose'); clickId('audioBtn'); }
    else if (!clickId('layersBtn') && !clickId('audioBtn')) clickId('windBtn');
    setTimeout(function () {
      var items = focusables();
      if (items.length && items.indexOf(current) < 0) setFocus(items[0]);
    }, 350);
  }
  var lastZoom = 0;
  function zoom(dir) {
    var now = Date.now();
    if (now - lastZoom < 220) return;
    lastZoom = now;
    clickId(dir > 0 ? 'zoomIn' : 'zoomOut');
  }
  function panMap(dx, dy) { // synthetic drag on the Leaflet map
    var map = document.getElementById('map');
    if (!map || panelOpen()) return false;
    var r = map.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    function ev(type, px, py) {
      var e;
      try { e = new PointerEvent(type, { bubbles: true, clientX: px, clientY: py, pointerId: 7, isPrimary: true }); }
      catch (err) { e = new MouseEvent(type.replace('pointer', 'mouse'), { bubbles: true, clientX: px, clientY: py }); }
      map.dispatchEvent(e);
    }
    ev('pointerdown', x, y);
    ev('pointermove', x - dx, y - dy);
    ev('pointerup', x - dx, y - dy);
    return true;
  }
  function scrollByStick(dx, dy) {
    var el = current;
    while (el && el !== document.body) {
      if (el.scrollHeight > el.clientHeight + 4) { el.scrollTop += dy; el.scrollLeft += dx; return; }
      el = el.parentElement;
    }
    window.scrollBy(dx, dy);
  }

  var actions = {
    up: function () { move('up'); }, down: function () { move('down'); },
    left: function () { move('left'); }, right: function () { move('right'); },
    cross: select, circle: back, triangle: triangle, square: square,
    l1: function () { step(-1); }, r1: function () { step(1); },
    l2: function () { zoom(-1); }, r2: function () { zoom(1); },
    options: toggleHelp, share: toggleHelp,
    l3: function () { clickId('centerBtn') || clickId('brandBtn'); },
    r3: function () { clickId('roverBtn'); }
  };
  function act(name) {
    if (window.__atlasDriving && window.__atlasDriveInput) { window.__atlasDriveInput.native(name); return; }
    if (actions[name]) actions[name]();
  }

  /* Native Android bridge (MainActivity dispatchKeyEvent / joystick motion). */
  var axesState = { lx: 0, ly: 0, rx: 0, ry: 0 }, axesLoop = null, lastStickMove = 0;
  function axesTick() {
    var a = axesState, now = Date.now();
    if (Math.abs(a.lx) > 0.35 || Math.abs(a.ly) > 0.35) {
      if (!panMap(a.lx * 26, a.ly * 26) && now - lastStickMove > 240) {
        lastStickMove = now;
        move(Math.abs(a.lx) > Math.abs(a.ly) ? (a.lx > 0 ? 'right' : 'left') : (a.ly > 0 ? 'down' : 'up'));
      }
    }
    if (Math.abs(a.rx) > 0.2 || Math.abs(a.ry) > 0.2) scrollByStick(a.rx * 22, a.ry * 22);
    if (Math.abs(a.lx) > 0.12 || Math.abs(a.ly) > 0.12 ||
        Math.abs(a.rx) > 0.12 || Math.abs(a.ry) > 0.12) {
      axesLoop = requestAnimationFrame(axesTick);
    } else axesLoop = null;
  }
  window.AtlasController = {
    native: function (name) { act(name); },
    nativeAxes: function (lx, ly, rx, ry) {
      if (window.__atlasDriving && window.__atlasDriveInput) { window.__atlasDriveInput.axes(lx, ly, rx, ry); return; }
      axesState = { lx: lx || 0, ly: ly || 0, rx: rx || 0, ry: ry || 0 };
      if (!axesLoop) axesLoop = requestAnimationFrame(axesTick);
    },
    showHelp: showHelp
  };
  // Selector/rovers have no aresHandleBack; let Circle/Android back close help/viewer.
  if (typeof window.aresHandleBack !== 'function') {
    window.aresHandleBack = function () {
      if (help.classList.contains('open')) { toggleHelp(); return true; }
      var viewer = document.querySelector('.viewer.open,#viewer.open');
      if (viewer) { viewer.classList.remove('open'); return true; }
      return false;
    };
  }

  /* Keyboard / D-pad fallback (also what many Portal-style remotes send). */
  document.addEventListener('keydown', function (e) {
    if (window.__atlasDriving) return;
    var typing = /INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName || '');
    var k = e.key;
    if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') {
      if (typing && (k === 'ArrowLeft' || k === 'ArrowRight')) return;
      e.preventDefault(); move(k.slice(5).toLowerCase());
    } else if (k === 'Enter' || (k === ' ' && !typing)) { e.preventDefault(); select(); }
    else if (k === 'Escape' || k === 'Backspace') { if (!typing || k === 'Escape') { e.preventDefault(); back(); } }
    else if (typing) return;
    else if (k === 't' || k === 'T' || k === '/') triangle();
    else if (k === 's' || k === 'S') square();
    else if (k === 'q' || k === 'Q') step(-1);
    else if (k === 'e' || k === 'E') step(1);
    else if (k === '+' || k === '=') zoom(1);
    else if (k === '-' || k === '_') zoom(-1);
    else if (k === 'm' || k === 'M') toggleHelp();
  });

  /* Gamepad API (standard mapping: DualSense/DualShock/Xbox). */
  var BTN = ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2',
    'share', 'options', 'l3', 'r3', 'up', 'down', 'left', 'right'];
  var prev = [], padLoop = null;
  function pollPad() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    var pad = null;
    for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { pad = pads[i]; break; }
    if (!pad) { padLoop = null; return; }
    pad.buttons.forEach(function (b, idx) {
      var down = b.pressed || b.value > 0.5;
      if (down && !prev[idx] && BTN[idx]) act(BTN[idx]);
      prev[idx] = down;
    });
    var ax = pad.axes || [];
    window.AtlasController.nativeAxes(ax[0] || 0, ax[1] || 0, ax[2] || 0, ax[3] || 0);
    padLoop = requestAnimationFrame(pollPad);
  }
  window.addEventListener('gamepadconnected', function () {
    showHelp(true);
    if (!current) { var items = focusables(); if (items.length) setFocus(items[0]); }
    if (!padLoop) padLoop = requestAnimationFrame(pollPad);
  });
})();
