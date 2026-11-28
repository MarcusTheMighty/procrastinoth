// endings.js — pixelated p5.js scenes for the four ending steps of
// Procrastinoth: failure, success, secret ending, and the procrastination
// loop. They replace the four broken <img> slots (the ending webp files
// were never in the Drive folder, so they 404 on the live site).
//
// Each scene uses the same pixelated base as the title: Marcus's original
// image drawn into a small offscreen buffer (288 px across) and scaled
// back up with smoothing off, so it renders as crisp square pixels. The
// same living pixel eyes are layered over the baked-in eyes, and the base
// is transformed by each ending. No new binary assets: the pixelation
// happens in code from the webp that is already on the site.
//
// Moods and movement, calm and eerie, never frantic:
// - failure: the room darkens and the creature closes in, hungrily. Slow
//   zoom in, pupils dilate, breathing quickens, the window light dies.
// - success: the creature weakens and dissolves. Its eyes close one by
//   one, warm light returns, and it breaks apart into rising pixel motes.
// - secret ending: still and gone. The creature dissolves into light, a
//   bright clear room, the last motes rising.
// - procrastination loop: restless circling. The pixel scene slowly
//   turns, books and a ring of eyes orbit the room.
//
// Each sketch mounts in a .ending-sketch div inside its story segment and
// pauses when that segment is not active, so only the visible scene runs.
// 30fps, pixel density capped at 1.5. If p5.js fails to load, or the
// image fails to load, this file does nothing and the segment text still
// shows.
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof window.p5 === 'undefined') return;

  var IMG = 'The Call of Procrastinoth.webp';
  var GRID = 288; // same pixel grid as the title sketch
  var CX = 0.52; // mass center: slightly right, window light on the left
  var CY = 0.44;

  // Eye positions measured from the actual webp (fractions of width;
  // the image is square, so the same fractions hold for height).
  var MAIN_EYES = [
    { x: 0.449, y: 0.410, r: 0.039 },
    { x: 0.527, y: 0.410, r: 0.037 }
  ];
  var SMALL_EYES = [
    { x: 0.547, y: 0.054, r: 0.027 },
    { x: 0.645, y: 0.098, r: 0.020 },
    { x: 0.640, y: 0.322, r: 0.021 },
    { x: 0.645, y: 0.469, r: 0.020 },
    { x: 0.650, y: 0.571, r: 0.024 },
    { x: 0.381, y: 0.293, r: 0.018 }
  ];

  function dist2(x1, y1, x2, y2) {
    var dx = x1 - x2;
    var dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
  }

  // One p5 sketch per ending scene.
  function sketchFor(scene, segmentId) {
    return function (p) {
      var W = 600;
      var H = 600; // square, like the original image
      var px = W / GRID;
      var img = null;
      var bg = null; // static GRID x GRID buffer: the pixelated base
      var fg = null; // per-frame GRID x GRID buffer: base + living overlays
      var baseReady = false;
      var container = null;
      var sceneT = 0; // time since this scene became active
      var running = false;
      var books = [];
      var pages = [];
      var motes = [];
      var dissolve = [];
      var mainEyes = [];
      var smallEyes = [];
      var orbitEyes = [];

      function buildScene() {
        mainEyes = MAIN_EYES.map(function (e, i) {
          return {
            x: e.x, y: e.y, r: e.r, track: 0.10,
            nextBlink: 2.0 + i * 1.5, blink: 0, isMain: true,
            nextGlance: 5 + i * 3, glanceT: 0, glance: i === 0 ? 1 : -1
          };
        });
        smallEyes = SMALL_EYES.map(function (e) {
          return {
            x: e.x, y: e.y, r: e.r, track: 0.05,
            nextBlink: Math.random() * 5, blink: 0
          };
        });
        // A ring of small eyes that orbits the room in the loop scene.
        orbitEyes = [];
        for (var o = 0; o < 10; o++) {
          orbitEyes.push({
            x: 0.5, y: 0.5, r: 0.014 + Math.random() * 0.006, track: 0.05,
            nextBlink: Math.random() * 5, blink: 0,
            orbitR: W * (0.14 + Math.random() * 0.24),
            orbitA: (o / 10) * Math.PI * 2,
            orbitSpeed: (0.10 + Math.random() * 0.12) * (Math.random() < 0.5 ? -1 : 1)
          });
        }
        books = [];
        for (var b = 0; b < 10; b++) {
          books.push({
            x: Math.random() * W,
            y: Math.random() * H * 0.8,
            w: 8 + Math.floor(Math.random() * 8),
            h: 5 + Math.floor(Math.random() * 4),
            angle: (Math.random() - 0.5) * 0.9,
            spin: (Math.random() - 0.5) * 0.12,
            drift: 0.1 + Math.random() * 0.25,
            phase: Math.random() * Math.PI * 2,
            open: Math.random() < 0.4,
            tone: Math.random(),
            depth: 0.55 + Math.random() * 0.45,
            orbitR: W * (0.12 + Math.random() * 0.22),
            orbitA: Math.random() * Math.PI * 2,
            orbitSpeed: (0.08 + Math.random() * 0.14) * (Math.random() < 0.5 ? -1 : 1)
          });
        }
        pages = [];
        for (var pg = 0; pg < 8; pg++) {
          pages.push({
            x: Math.random() * W,
            y: Math.random() * H,
            w: 4, h: 6,
            angle: (Math.random() - 0.5) * 0.8,
            spin: (Math.random() - 0.5) * 0.3,
            vy: 0.2 + Math.random() * 0.3,
            phase: Math.random() * Math.PI * 2,
            depth: 0.55 + Math.random() * 0.45,
            orbitR: W * (0.15 + Math.random() * 0.25),
            orbitA: Math.random() * Math.PI * 2,
            orbitSpeed: (0.1 + Math.random() * 0.16) * (Math.random() < 0.5 ? -1 : 1)
          });
        }
        motes = [];
        for (var mo = 0; mo < 26; mo++) {
          motes.push({
            x: Math.random() * W,
            y: Math.random() * H,
            s: Math.random() < 0.3 ? 2 : 1,
            vy: 0.12 + Math.random() * 0.25,
            phase: Math.random() * Math.PI * 2
          });
        }
        // Dissolve motes for the success scene: pixel squares that break
        // off the creature and rise as it dissolves.
        dissolve = [];
        for (var d = 0; d < 90; d++) {
          var a = Math.random() * Math.PI * 2;
          var rf = Math.random() * 0.8;
          dissolve.push({
            x: W * (CX + Math.cos(a) * 0.36 * rf),
            y: H * (CY + Math.sin(a) * 0.36 * rf),
            s: 2 + Math.floor(Math.random() * 2),
            vy: 0.3 + Math.random() * 0.7,
            drift: (Math.random() - 0.5) * 0.4,
            born: Math.random() // staggers when each mote appears
          });
        }
      }

      // Scene state for this frame, derived from sceneT.
      function stateFor() {
        var st = {
          light: 1, warm: 0, dark: 0,
          zoom: 1, pupilScale: 1,
          breathRate: 0.45, breathAmp: 1, tempoMul: 1,
          saccadeMul: 1, closedCount: 0, orbit: false,
          creature: true, fallMul: 1, moteMul: 1, bookDrift: 1,
          bloom: 0, dissolveP: 0, rotateAmp: 0
        };
        if (scene === 'failure') {
          var pf = Math.min(sceneT / 14, 1);
          st.dark = 0.55 * pf;
          st.windowDark = pf;
          st.light = 1 - 0.6 * pf;
          st.zoom = 1 + 0.16 * pf;
          st.pupilScale = 1 + 0.45 * pf;
          st.breathRate = 0.45 + 0.35 * pf;
          st.saccadeMul = 1 - 0.4 * pf;
          st.fallMul = 1 + 2 * pf;
        } else if (scene === 'success') {
          var ps = Math.min(sceneT / 12, 1);
          st.warm = ps;
          st.dissolveP = ps;
          st.breathAmp = 1 - 0.8 * ps;
          st.tempoMul = 1 - 0.7 * ps;
          st.closedCount = Math.floor(ps * (mainEyes.length + smallEyes.length));
          st.moteMul = 1 + ps;
        } else if (scene === 'secret-ending') {
          st.creature = false;
          st.light = 1.5;
          st.warm = 0.5;
          st.moteMul = 2.2;
          st.bookDrift = 0.15;
          st.bloom = 1;
        } else if (scene === 'procrastination-loop') {
          st.orbit = true;
          st.saccadeMul = 0.6;
          st.breathRate = 0.55;
          st.rotateAmp = 0.05;
        }
        return st;
      }

      function buildBase() {
        bg = p.createGraphics(GRID, GRID);
        bg.pixelDensity(1);
        bg.image(img, 0, 0, GRID, GRID);
        fg = p.createGraphics(GRID, GRID);
        fg.pixelDensity(1);
        fg.noStroke();
      }

      p.setup = function () {
        container = p.canvas.parentElement;
        var w = Math.max(container.clientWidth || W, 320);
        W = w;
        H = w; // square, like the original image
        px = W / GRID;
        var c = p.createCanvas(W, H);
        c.elt.style.width = '100%';
        c.elt.style.height = 'auto';
        p.pixelDensity(Math.min(window.devicePixelRatio || 1, 1.5));
        p.frameRate(30);
        p.noStroke();
        p.noSmooth();
        buildScene();
        // Load the webp that is already on the site.
        img = p.loadImage(IMG,
          function () { buildBase(); baseReady = true; },
          function () { p.noLoop(); });
        // Start/stop the loop as the segment activates and deactivates.
        // draw() only fires while looping, so it cannot wake itself up
        // when the segment becomes active later.
        var segEl = document.getElementById(segmentId);
        if (segEl && typeof MutationObserver !== 'undefined') {
          var obs = new MutationObserver(function () {
            if (segmentActive()) { running = true; p.loop(); }
            else { running = false; p.noLoop(); }
          });
          obs.observe(segEl, { attributes: true, attributeFilter: ['class'] });
        }
        if (segmentActive()) { running = true; p.loop(); } else { p.noLoop(); }
      };

      function segmentActive() {
        var el = document.getElementById(segmentId);
        return el && el.classList.contains('active');
      }

      p.draw = function () {
        if (!segmentActive()) {
          if (running) { running = false; p.noLoop(); }
          return;
        }
        if (!running) { running = true; p.loop(); }
        if (!baseReady) return; // still loading the image
        var t = p.millis() / 1000;
        var dt = p.deltaTime / 1000;
        sceneT += dt;
        var st = stateFor();
        var breath = 0.5 + 0.5 * (0.62 * Math.sin(t * st.breathRate) + 0.38 * Math.sin(t * st.breathRate * 0.47 + 1.3));
        breath = 1 - (1 - breath) * st.breathAmp;
        composeFrame(t, dt, st);
        p.background(9, 13, 17);
        // The composed pixel frame: breathing scale, scene zoom, and a
        // slow turn in the loop scene.
        var s = (1 + breath * 0.012) * st.zoom;
        p.push();
        p.translate(W / 2, H / 2);
        if (st.rotateAmp) p.rotate(Math.sin(t * 0.06) * st.rotateAmp);
        p.scale(s);
        p.noSmooth();
        p.image(fg, -W / 2, -H / 2, W, H);
        p.pop();
        // Dim pulse between breaths.
        p.fill(0, 0, 0, Math.round((1 - breath) * 12));
        p.rect(0, 0, W, H);
        drawLightOverlays(t, st);
        // Warm light returning (success, secret).
        if (st.warm > 0) {
          p.fill(255, 196, 110, Math.round(55 * st.warm));
          p.ellipse(W * 0.5, H * 0.5, W * 1.2, H * 1.1);
        }
        // Bright bloom where the creature was (secret): a smooth radial
        // gradient, so the light fades outward with no visible edge, plus
        // an overall wash. The creature dissolves into light and the room
        // is left clear and bright.
        if (st.bloom > 0) {
          var ctx = p.drawingContext;
          var gx = W * CX, gy = H * CY, gr = W * 0.75;
          var grad = ctx.createRadialGradient(gx, gy, gr * 0.1, gx, gy, gr);
          grad.addColorStop(0, 'rgba(250,250,240,' + (0.55 * st.bloom).toFixed(3) + ')');
          grad.addColorStop(0.6, 'rgba(245,248,242,' + (0.30 * st.bloom).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(245,248,242,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, W, H);
          p.fill(255, 250, 235, Math.round(95 * st.bloom));
          p.rect(0, 0, W, H);
        }
        // Darkness closing in (failure).
        if (st.dark > 0) {
          p.fill(0, 0, 0, Math.round(200 * st.dark));
          p.rect(0, 0, W, H);
        }
        // The window light dies (failure): a dark veil over the window.
        if (st.windowDark > 0) {
          p.fill(4, 8, 10, Math.round(150 * st.windowDark));
          p.rect(0, 0, W * 0.27, H * 0.48);
        }
      };

      // Compose one frame of pixel art into the fg buffer.
      function composeFrame(t, dt, st) {
        fg.clear();
        fg.image(bg, 0, 0);
        drawBackBooks(t, dt, st);
        if (st.creature) drawEyes(t, dt, st);
        if (st.orbit) drawOrbitEyes(t, dt, st);
        if (st.dissolveP > 0) drawDissolve(t, st);
        drawFrontBooks(t, dt, st);
        drawMotes(t, st);
      }

      // Fill a disc on the pixel grid, one row of whole square pixels at
      // a time. cx, cy, r are in grid cells.
      function disc(cx, cy, r, col) {
        fg.fill(col[0], col[1], col[2], col.length > 3 ? col[3] : 255);
        var top = Math.ceil(cy - r - 0.5);
        var bottom = Math.floor(cy + r - 0.5);
        for (var row = top; row <= bottom; row++) {
          var yc = row + 0.5;
          var dy = yc - cy;
          if (Math.abs(dy) > r) continue;
          var hw = Math.sqrt(r * r - dy * dy);
          var x0 = Math.ceil(cx - hw - 0.5);
          var x1 = Math.floor(cx + hw - 0.5);
          if (x1 >= x0) fg.rect(x0, row, x1 - x0 + 1, 1);
        }
      }

      // Soft light over crisp pixels, drawn on the main canvas after the
      // pixel frame is blitted up. The window light follows the scene.
      function drawLightOverlays(t, st) {
        var pulse = 0.5 + 0.5 * (0.65 * Math.sin(t * 0.28) + 0.35 * Math.sin(t * 0.11 + 2.0));
        var light = Math.min(st.light, 1.6);
        p.fill(190, 214, 219, Math.round((10 + pulse * 6) * light));
        p.beginShape();
        p.vertex(W * 0.02, W * 0.10);
        p.vertex(W * 0.24, W * 0.10);
        p.vertex(W * 0.58, W * 0.88);
        p.vertex(W * 0.30, W * 0.88);
        p.endShape(p.CLOSE);
        var flick = (Math.random() - 0.5) * 4;
        var warm = 1 + st.warm * 1.5;
        p.fill(255, 196, 110, Math.round((12 + pulse * 5 + flick) * warm));
        p.ellipse(W * 0.07, W * 0.60, W * 0.20, W * 0.14);
      }

      function drawBookShape(bk) {
        var gx = Math.round(bk.x / px);
        var gy = Math.round(bk.y / px);
        var d = bk.depth;
        var cover = bk.tone < 0.5 ? [86, 64, 46] : [64, 76, 60];
        fg.fill(cover[0], cover[1], cover[2], Math.round(200 * d + 40));
        fg.rect(gx, gy, bk.w, bk.h);
        fg.fill(226, 220, 204, Math.round(200 * d + 40));
        fg.rect(gx + bk.w - 3, gy, 3, bk.h);
        if (bk.open) {
          fg.fill(226, 220, 204, Math.round(200 * d + 40));
          fg.rect(gx + 1, gy - 2, bk.w - 2, 2);
        }
      }

      function drawBackBooks(t, dt, st) {
        for (var i = 0; i < books.length; i++) {
          var bk = books[i];
          if (bk.depth < 0.8) stepBook(bk, t, dt, st);
        }
        for (var j = 0; j < pages.length; j++) {
          var pg = pages[j];
          if (pg.depth < 0.8) stepPage(pg, t, dt, st);
        }
      }

      function drawFrontBooks(t, dt, st) {
        for (var i = 0; i < books.length; i++) {
          var bk = books[i];
          if (bk.depth >= 0.8) stepBook(bk, t, dt, st);
        }
        for (var j = 0; j < pages.length; j++) {
          var pg = pages[j];
          if (pg.depth >= 0.8) stepPage(pg, t, dt, st);
        }
      }

      function stepBook(bk, t, dt, st) {
        if (scene === 'procrastination-loop') {
          bk.orbitA += bk.orbitSpeed * dt;
          bk.x = W * CX + Math.cos(bk.orbitA) * bk.orbitR;
          bk.y = H * CY + Math.sin(bk.orbitA) * bk.orbitR * 0.8;
        } else {
          bk.x += Math.sin(t * 0.3 + bk.phase) * bk.drift * 0.4 * st.bookDrift;
          bk.y += Math.sin(t * 0.22 + bk.phase * 1.7) * 0.18 * st.bookDrift;
        }
        if (bk.x < -30) bk.x = W + 30; if (bk.x > W + 30) bk.x = -30;
        if (bk.y < -30) bk.y = H * 0.8; if (bk.y > H * 0.85) bk.y = 0;
        drawBookShape(bk);
      }

      function stepPage(pg, t, dt, st) {
        if (scene === 'procrastination-loop') {
          pg.orbitA += pg.orbitSpeed * dt;
          pg.x = W * CX + Math.cos(pg.orbitA) * pg.orbitR;
          pg.y = H * CY + Math.sin(pg.orbitA) * pg.orbitR * 0.8;
        } else {
          pg.y += pg.vy * st.fallMul;
          pg.x += Math.sin(t * 0.4 + pg.phase) * 0.3;
          if (pg.y > H + 10) { pg.y = -10; pg.x = Math.random() * W; }
        }
        var gx = Math.round(pg.x / px);
        var gy = Math.round(pg.y / px);
        fg.fill(226, 220, 204, Math.round(190 * pg.depth + 40));
        fg.rect(gx, gy, pg.w, pg.h);
        fg.fill(90, 100, 105, Math.round(140 * pg.depth + 30));
        fg.rect(gx, gy + 1, pg.w, 1);
        fg.rect(gx, gy + 3, pg.w, 1);
      }

      function drawMotes(t, st) {
        for (var i = 0; i < motes.length; i++) {
          var m = motes[i];
          m.y -= m.vy * st.moteMul;
          m.x += (p.noise(m.phase * 7, t * 0.2) - 0.5) * 0.7;
          if (m.y < -4) { m.y = H + 4; m.x = Math.random() * W; }
          var gx = Math.round(m.x / px);
          var gy = Math.round(m.y / px);
          fg.fill(180, 200, 205, 55);
          fg.rect(gx, gy, m.s, m.s);
        }
      }

      // Success: the creature breaks apart into rising pixel motes.
      function drawDissolve(t, st) {
        var ps = st.dissolveP;
        for (var i = 0; i < dissolve.length; i++) {
          var d = dissolve[i];
          if (ps < d.born) continue; // staggered: motes appear over time
          var age = (ps - d.born) / Math.max(1 - d.born, 0.05);
          var x = d.x + d.drift * age * 30;
          var y = d.y - age * 160;
          if (y < -10) continue;
          var gx = Math.round(x / px);
          var gy = Math.round(y / px);
          var tone = 225 + Math.floor(25 * Math.sin(i * 12.9898));
          fg.fill(tone, tone - 6, tone - 20, Math.round(220 * (1 - age * 0.5)));
          fg.rect(gx, gy, d.s, d.s);
        }
      }

      function updateBlink(e, dt) {
        e.nextBlink -= dt;
        if (e.nextBlink <= 0) {
          e.blink = 0.0001;
          e.nextBlink = Math.random() < 0.25 ? 0.3 : 1.5 + Math.random() * 5.5;
        }
        if (e.blink > 0) {
          e.blink += dt / 0.18;
          if (e.blink >= 1) e.blink = 0;
        }
      }

      function updateEyeMotion(e, ex, ey, r, dt, st) {
        if (e.nextSac === undefined) {
          e.nextSac = Math.random() * 1.5;
          e.ox = 0; e.oy = 0; e.tx = 0; e.ty = 0;
        }
        var mx = p.mouseX;
        var my = p.mouseY;
        var mouseIn = mx >= 0 && mx <= W && my >= 0 && my <= H;
        e.nextSac -= dt;
        if (e.nextSac <= 0) {
          e.nextSac = (0.4 + Math.random() * 1.4) * st.saccadeMul;
          var k = e.track || 0.05;
          if (mouseIn) {
            e.tx = p.constrain((mx - ex) * k, -r * 0.3, r * 0.3);
            e.ty = p.constrain((my - ey) * k, -r * 0.3, r * 0.3);
          } else {
            e.tx = (Math.random() - 0.5) * r * 0.3;
            e.ty = (Math.random() - 0.5) * r * 0.3;
          }
        }
        if (e.isMain) {
          if (e.glanceT > 0) {
            e.glanceT -= dt;
            e.tx = e.glance * r * 0.3;
            e.ty = 0;
            if (e.glanceT <= 0) e.nextSac = 0;
          } else {
            e.nextGlance -= dt;
            if (e.nextGlance <= 0) {
              e.nextGlance = 6 + Math.random() * 7;
              e.glanceT = 0.5 + Math.random() * 0.5;
              e.glance = Math.random() < 0.5 ? -1 : 1;
            }
          }
        }
        var ease = Math.min(1, dt * 14);
        e.ox += (e.tx - e.ox) * ease;
        e.oy += (e.ty - e.oy) * ease;
      }

      function drawPixelEye(e, dt, st, forceClosed, pupilScale) {
        updateBlink(e, dt);
        updateEyeMotion(e, e.x * W, e.y * H, e.r * W, dt, st);
        var open = 1 - (e.blink > 0 ? Math.sin(Math.min(e.blink, 1) * Math.PI) : 0);
        if (forceClosed) open = 0;
        var cx = e.x * GRID;
        var cy = e.y * GRID;
        var r = e.r * GRID * 1.06;
        disc(cx, cy, r * 1.12, [13, 18, 24]);
        disc(cx, cy, r, [232, 226, 204]);
        var oxC = Math.round((e.ox || 0) / px);
        var oyC = Math.round((e.oy || 0) / px);
        disc(cx + oxC, cy + oyC, r * 0.58, [172, 166, 142]);
        var pr = Math.max(r * 0.30 * (pupilScale || 1), 1);
        var pcx = cx + Math.round(oxC * 1.4);
        var pcy = cy + Math.round(oyC * 1.4);
        disc(pcx, pcy, pr, [7, 6, 10]);
        fg.fill(255, 255, 255, 210);
        fg.rect(Math.round(pcx - r * 0.18), Math.round(pcy - r * 0.2), 1, 1);
        if (open < 1) {
          var lidRows = Math.ceil((1 - open) * 2 * r);
          var top = Math.floor(cy - r);
          for (var j = 0; j < lidRows; j++) {
            var row = top + j;
            var yc = row + 0.5;
            var dy = yc - cy;
            if (Math.abs(dy) > r) continue;
            var hw = Math.sqrt(r * r - dy * dy);
            var x0 = Math.ceil(cx - hw - 0.5);
            var x1 = Math.floor(cx + hw - 0.5);
            if (x1 >= x0) {
              fg.fill(14, 20, 26);
              fg.rect(x0, row, x1 - x0 + 1, 1);
            }
          }
          // Shut eye: a lid crease across the middle, so a closed eye
          // reads as a shut lid, not a black hole.
          if (open < 0.15) {
            fg.fill(64, 74, 82);
            fg.rect(Math.round(cx - r * 0.8), Math.round(cy), Math.round(r * 1.6), 1);
          }
        }
      }

      function drawEyes(t, dt, st) {
        var order = 0;
        for (var i = 0; i < mainEyes.length; i++) {
          drawPixelEye(mainEyes[i], dt, st, order++ < st.closedCount, st.pupilScale);
        }
        for (var j = 0; j < smallEyes.length; j++) {
          // Small eyes dilate less than the large ones, or the pupil
          // swallows the whole eye.
          drawPixelEye(smallEyes[j], dt, st, order++ < st.closedCount, Math.min(st.pupilScale, 1.15));
        }
      }

      // Loop scene: a ring of small pixel eyes orbiting the room.
      function drawOrbitEyes(t, dt, st) {
        for (var i = 0; i < orbitEyes.length; i++) {
          var oe = orbitEyes[i];
          oe.orbitA += oe.orbitSpeed * dt;
          oe.x = CX + Math.cos(oe.orbitA) * oe.orbitR / W;
          oe.y = CY + Math.sin(oe.orbitA) * oe.orbitR / H * 0.8;
          drawPixelEye(oe, dt, st, false);
        }
      }
    };
  }

  // Mount one sketch per .ending-sketch div, from its data attributes.
  var divs = document.querySelectorAll('.ending-sketch');
  for (var i = 0; i < divs.length; i++) {
    var el = divs[i];
    var scene = el.getAttribute('data-scene');
    var segment = el.getAttribute('data-segment') || scene;
    if (!scene) continue;
    new p5(sketchFor(scene, segment), el);
  }
})();
