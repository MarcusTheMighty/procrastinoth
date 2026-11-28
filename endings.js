// Ending scenes for Procrastinoth — p5.js 1.9.0, instance mode.
//
// Each ending is the same pixelated Magnific still as the title (its
// pixels live as base64 RGB grid data in pixel-base.js), transformed
// by its ending. Nothing is drawn from the static image at runtime;
// the webp stays only as the title fallback <img> in the HTML.
//
// - failure: the room darkens and the creature closes in. The frame
//   zooms toward the viewer, pupils dilate, the eyes lock on, the
//   window light dies.
// - success: the creature weakens and dissolves. Its eyes close one
//   by one, the pixel base fades into warm light, and it breaks apart
//   into rising pixel motes.
// - secret ending: still and gone. The base fades to a faint ghost
//   over a bright clear background, the last motes rising.
// - procrastination loop: restless circling. The whole scene slowly
//   turns while pixel books and a ring of eyes orbit the room.
//
// The living eyes are the same pixel-cluster overlays as the title:
// hooded, saccading, glancing, dilating. Each sketch mounts in a
// .ending-sketch div inside its story segment and pauses when that
// segment is not active, so only the visible scene runs. 30fps, pixel
// density capped at 1.5. If p5.js fails to load, this file does
// nothing and the segment text still shows.
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof window.p5 === 'undefined') return;

  var GRID = 288; // pixel grid across, same as the title sketch
  var W = 600;
  var H = 600; // square, like the original image
  var CX = 0.52; // mass center: slightly right, window light on the left
  var CY = 0.44;

  function hash1(n) {
    var s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  }
  function hash2(a, b) {
    var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dist2(x1, y1, x2, y2) {
    var dx = (x1 - x2) * W;
    var dy = (y1 - y2) * H;
    return Math.sqrt(dx * dx + dy * dy) / W;
  }

  // Eye positions measured from the Magnific still (fractions of
  // width; the image is square, so the same fractions hold for
  // height). Same list as the title sketch.
  var MAIN_EYES = [
    { x: 0.439, y: 0.397, r: 0.018 },
    { x: 0.506, y: 0.395, r: 0.018 }
  ];
  var MEDIUM_EYES = [
    { x: 0.456, y: 0.272, r: 0.011 },
    { x: 0.606, y: 0.290, r: 0.010 },
    { x: 0.720, y: 0.294, r: 0.009 },
    { x: 0.652, y: 0.509, r: 0.010 },
    { x: 0.393, y: 0.509, r: 0.013 },
    { x: 0.608, y: 0.454, r: 0.008 }
  ];

  // One p5 sketch per ending scene.
  function sketchFor(scene, segmentId) {
    return function (p) {
      var container = null;
      var sceneT = 0; // time since this scene became active
      var running = false;
      var base = null; // GRID x GRID buffer: the pixelated still
      var fg = null; // per-frame GRID x GRID buffer
      var baseReady = false;
      var px = W / GRID;
      var mainEyes = [];
      var mediumEyes = [];
      var orbitEyes = [];
      var books = [];
      var pages = [];
      var motes = [];
      var dissolve = [];
      var mouseLinger = 0;

      function f2c(f) { return Math.round(f * GRID); } // fraction -> grid cells

      function buildScene() {
        var rnd = mulberry32(1337);
        mainEyes = MAIN_EYES.map(function (e, i) {
          return {
            x: e.x, y: e.y, r: e.r, track: 0.10,
            nextBlink: 3.0 + i * 2.0, blink: 0, isMain: true,
            nextGlance: 6 + i * 3, glanceT: 0, glance: i === 0 ? 1 : -1,
            lid: i === 0 ? 0.26 : 0.20,
            lidY: i === 0 ? 0.012 : 0,
            pupilBase: i === 0 ? 1.0 : 1.08
          };
        });
        mediumEyes = MEDIUM_EYES.map(function (e) {
          return {
            x: e.x, y: e.y, r: e.r, track: 0.06,
            nextBlink: rnd() * 5, blink: 0, lid: 0.20, lidY: 0, pupilBase: 1,
            pulsePhase: rnd() * Math.PI * 2
          };
        });
        // A ring of small eyes that orbits the room in the loop scene.
        orbitEyes = [];
        for (var o = 0; o < 8; o++) {
          orbitEyes.push({
            x: 0.5, y: 0.5, r: 0.010 + rnd() * 0.005, track: 0.05,
            nextBlink: rnd() * 5, blink: 0, lid: 0.16, lidY: 0, pupilBase: 1,
            pulsePhase: rnd() * Math.PI * 2,
            orbitR: W * (0.14 + rnd() * 0.24),
            orbitA: (o / 10) * Math.PI * 2,
            orbitSpeed: (0.10 + rnd() * 0.12) * (rnd() < 0.5 ? -1 : 1)
          });
        }
        books = [];
        for (var b = 0; b < 12; b++) {
          books.push({
            x: rnd() * W,
            y: rnd() * H * 0.8,
            w: 8 + Math.floor(rnd() * 8),
            h: 5 + Math.floor(rnd() * 4),
            angle: (rnd() - 0.5) * 0.9,
            spin: (rnd() - 0.5) * 0.12,
            drift: 0.1 + rnd() * 0.25,
            phase: rnd() * Math.PI * 2,
            open: rnd() < 0.4,
            tone: rnd(),
            depth: 0.55 + rnd() * 0.45,
            orbitR: W * (0.12 + rnd() * 0.22),
            orbitA: rnd() * Math.PI * 2,
            orbitSpeed: (0.08 + rnd() * 0.14) * (rnd() < 0.5 ? -1 : 1)
          });
        }
        pages = [];
        for (var pg = 0; pg < 10; pg++) {
          pages.push({
            x: rnd() * W,
            y: rnd() * H,
            w: 4, h: 6,
            angle: (rnd() - 0.5) * 0.8,
            spin: (rnd() - 0.5) * 0.3,
            vy: 0.2 + rnd() * 0.3,
            phase: rnd() * Math.PI * 2,
            depth: 0.55 + rnd() * 0.45,
            orbitR: W * (0.15 + rnd() * 0.25),
            orbitA: rnd() * Math.PI * 2,
            orbitSpeed: (0.1 + rnd() * 0.16) * (rnd() < 0.5 ? -1 : 1)
          });
        }
        motes = [];
        for (var mo = 0; mo < 40; mo++) {
          motes.push({
            x: rnd() * W,
            y: rnd() * H,
            s: rnd() < 0.3 ? 2 : 1,
            vy: 0.12 + rnd() * 0.25,
            phase: rnd() * Math.PI * 2
          });
        }
        // Dissolve motes for the success scene: pixel squares that break
        // off the creature and rise as it dissolves.
        dissolve = [];
        for (var d = 0; d < 90; d++) {
          var a = rnd() * Math.PI * 2;
          var rf = rnd() * 0.8;
          dissolve.push({
            x: W * (CX + Math.cos(a) * 0.36 * rf),
            y: H * (CY + Math.sin(a) * 0.36 * rf),
            s: 2 + Math.floor(rnd() * 2),
            vy: 0.3 + rnd() * 0.7,
            drift: (rnd() - 0.5) * 0.4,
            born: rnd() // staggers when each mote appears
          });
        }
      }

      // Decode the embedded pixel grid into the static base buffer.
      function buildBase() {
        var src = (typeof window !== 'undefined') ? window.PROC_PIXEL_BASE : null;
        if (!src || src.w !== GRID || src.h !== GRID || typeof src.data !== 'string') {
          throw new Error('pixel base data missing');
        }
        var bin = atob(src.data);
        if (bin.length < GRID * GRID * 3) throw new Error('pixel base data short');
        base = p.createGraphics(GRID, GRID);
        base.pixelDensity(1);
        base.loadPixels();
        var i, o;
        for (i = 0; i < GRID * GRID; i++) {
          o = i * 4;
          base.pixels[o] = bin.charCodeAt(i * 3);
          base.pixels[o + 1] = bin.charCodeAt(i * 3 + 1);
          base.pixels[o + 2] = bin.charCodeAt(i * 3 + 2);
          base.pixels[o + 3] = 255;
        }
        base.updatePixels();
      }

      // Scene state for this frame, derived from sceneT.
      function stateFor(t) {
        var st = {
          light: 1, warm: 0, dark: 0,
          zoom: 1, pupilScale: 1,
          breathRate: 0.45, breathAmp: 1, tempoMul: 1,
          saccadeMul: 1, glanceMul: 1, closedCount: 0, orbit: false,
          creature: true, fallMul: 1, moteMul: 1, bookDrift: 1,
          bloom: 0, dissolveP: 0, rotateAmp: 0,
          windowDark: 0, fade: 1
        };
        if (scene === 'failure') {
          var pf = Math.min(sceneT / 14, 1);
          st.dark = 0.42 * pf;
          st.windowDark = pf;
          st.light = 1 - 0.6 * pf;
          st.zoom = 1 + 0.16 * pf;
          st.pupilScale = 1 + 0.45 * pf;
          st.breathRate = 0.45 + 0.35 * pf;
          st.saccadeMul = 1 - 0.8 * pf; // the eyes lock on
          st.glanceMul = 1 - pf; // no more glancing aside
          st.fallMul = 1 + 2 * pf;
          st.tempoMul = 1 + 0.6 * pf;
        } else if (scene === 'success') {
          var ps = Math.min(sceneT / 12, 1);
          st.warm = ps;
          st.dissolveP = ps;
          st.fade = 1 - 0.85 * ps; // the still fades into warm light
          st.breathAmp = 1 - 0.8 * ps;
          st.tempoMul = 1 - 0.7 * ps;
          st.closedCount = Math.floor(ps * (mainEyes.length + mediumEyes.length));
          st.moteMul = 1 + ps;
        } else if (scene === 'secret-ending') {
          st.creature = false;
          st.light = 1.7;
          st.warm = 0.5;
          st.moteMul = 2.2;
          st.bookDrift = 0.15;
          st.bloom = 1;
          st.fade = 0.18; // the still is a faint ghost in the bright room
        } else if (scene === 'procrastination-loop') {
          st.orbit = true;
          st.saccadeMul = 0.6;
          st.breathRate = 0.55;
          st.rotateAmp = 0.05;
          st.tempoMul = 1.1;
        }
        return st;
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
        try {
          buildBase();
          fg = p.createGraphics(GRID, GRID);
          fg.pixelDensity(1);
          fg.noStroke();
          baseReady = true;
        } catch (err) {
          baseReady = false; // draw() stays quiet; the segment text shows
        }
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
        if (!baseReady) return;
        var t = p.millis() / 1000;
        var dt = p.deltaTime / 1000;
        sceneT += dt;
        var st = stateFor(t);
        var breath = 0.5 + 0.5 * (0.62 * Math.sin(t * st.breathRate) + 0.38 * Math.sin(t * st.breathRate * 0.47 + 1.3));
        breath = 1 - (1 - breath) * st.breathAmp;
        var mx = p.mouseX;
        var my = p.mouseY;
        var mouseIn = mx >= 0 && mx <= W && my >= 0 && my <= H;
        var mdx = mx - CX * W;
        var mdy = my - CY * H;
        if (mouseIn && mdx * mdx + mdy * mdy < (0.38 * W) * (0.38 * W)) {
          mouseLinger += dt;
        } else {
          mouseLinger = Math.max(0, mouseLinger - dt * 2);
        }
        composeFrame(t, dt, breath, st);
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
        p.fill(0, 0, 0, Math.round((1 - breath) * 10));
        p.rect(0, 0, W, H);
        drawLightOverlays(t, st);
        drawVignette(st);
        // Warm light returning (success, secret).
        if (st.warm > 0) {
          p.fill(255, 196, 110, Math.round(32 * st.warm));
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
          grad.addColorStop(0, 'rgba(250,250,240,' + (0.22 * st.bloom).toFixed(3) + ')');
          grad.addColorStop(0.6, 'rgba(245,248,242,' + (0.12 * st.bloom).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(245,248,242,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, W, H);
          p.fill(255, 250, 235, Math.round(20 * st.bloom));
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

      // Compose one frame of pixel art into the fg buffer: the pixelated
      // still (faded per scene), plus the living overlays.
      function composeFrame(t, dt, breath, st) {
        fg.clear();
        if (scene === 'secret-ending') {
          // Bright clear background the faint still ghosts over.
          fg.fill(238, 240, 232);
          fg.rect(0, 0, GRID, GRID);
        } else if (st.dissolveP > 0) {
          // Warm ground the still fades into as it dissolves.
          var ps = st.dissolveP;
          fg.fill(Math.round(9 + 159 * ps), Math.round(13 + 119 * ps), Math.round(17 + 65 * ps));
          fg.rect(0, 0, GRID, GRID);
        }
        fg.tint(255, Math.round(255 * st.fade));
        fg.image(base, 0, 0);
        fg.noTint();
        drawBackBooks(t, dt, st);
        if (st.creature) {
          drawEyes(t, dt, st);
        }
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

      function drawLightOverlays(t, st) {
        var pulse = 0.5 + 0.5 * (0.65 * Math.sin(t * 0.28) + 0.35 * Math.sin(t * 0.11 + 2.0));
        var light = Math.min(st.light, 1.6);
        p.fill(190, 214, 219, Math.round((16 + pulse * 8) * light));
        p.beginShape();
        p.vertex(W * 0.02, W * 0.10);
        p.vertex(W * 0.24, W * 0.10);
        p.vertex(W * 0.58, W * 0.88);
        p.vertex(W * 0.30, W * 0.88);
        p.endShape(p.CLOSE);
        p.fill(200, 222, 226, Math.round((8 + pulse * 4) * light));
        p.beginShape();
        p.vertex(W * 0.10, W * 0.10);
        p.vertex(W * 0.16, W * 0.10);
        p.vertex(W * 0.44, W * 0.88);
        p.vertex(W * 0.36, W * 0.88);
        p.endShape(p.CLOSE);
        var flick = (Math.random() - 0.5) * 4;
        var warm = 1 + st.warm * 1.5;
        p.fill(255, 196, 110, Math.round((14 + pulse * 5 + flick) * warm));
        p.ellipse(W * 0.07, W * 0.60, W * 0.20, W * 0.14);
      }

      // A subtle dark vignette closes in at the edges; deeper in failure.
      function drawVignette(st) {
        var ctx = p.drawingContext;
        var alpha = 0.22 + st.dark * 0.2;
        var grad = ctx.createRadialGradient(W / 2, H / 2, W * 0.42, W / 2, H / 2, W * 0.78);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,' + alpha.toFixed(3) + ')');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      function drawBookShape(bk) {
        var gx = Math.round(bk.x / px);
        var gy = Math.round(bk.y / px);
        var d = bk.depth;
        var cover = bk.tone < 0.5 ? [100, 76, 54] : [76, 88, 72];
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

      // Blinks: long unblinking holds, then a slow deliberate blink.
      function updateBlink(e, dt) {
        e.nextBlink -= dt;
        if (e.nextBlink <= 0) {
          e.blink = 0.0001;
          if (e.isMain) {
            e.nextBlink = Math.random() < 0.2 ? 0.35 : 4 + Math.random() * 5;
          } else {
            e.nextBlink = Math.random() < 0.25 ? 0.3 : 2 + Math.random() * 4;
          }
        }
        if (e.blink > 0) {
          e.blink += dt / 0.45; // slow, deliberate: almost half a second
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
        if (e.isMain && st.glanceMul > 0) {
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

      // One menacing eye: faint cold halo (small eyes only), deep dark
      // socket, cream sclera shadowed by a permanent heavy hooded lid,
      // dark iris, a pupil that jumps in whole-pixel saccades and
      // dilates while the cursor lingers, and a dim glint.
      function drawPixelEye(e, t, dt, st, forceClosed, pupilScale) {
        updateBlink(e, dt);
        updateEyeMotion(e, e.x * W, e.y * H, e.r * W, dt, st);
        var open = 1 - (e.blink > 0 ? Math.sin(Math.min(e.blink, 1) * Math.PI) : 0);
        if (forceClosed) open = 0;
        var cx = e.x * GRID;
        var cy = e.y * GRID + (e.lidY || 0) * GRID;
        var r = e.r * GRID * 1.06;
        if (!e.isMain) {
          var pulse = 0.5 + 0.5 * Math.sin(t * 1.4 + (e.pulsePhase || 0));
          disc(cx, cy, r * 1.35, [140, 190, 205, Math.round(16 + pulse * 18)]);
        }
        disc(cx, cy, r * 1.22, [8, 11, 15]);
        disc(cx, cy, r, [216, 208, 172]);
        var lidDepth = e.lid || 0.16;
        var lidRows = Math.ceil(lidDepth * 2 * r);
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
            fg.fill(10, 14, 19);
            fg.rect(x0, row, x1 - x0 + 1, 1);
          }
        }
        fg.fill(5, 8, 11);
        var edgeRow = top + lidRows;
        var edy = edgeRow + 0.5 - cy;
        if (Math.abs(edy) <= r) {
          var ehw = Math.sqrt(r * r - edy * edy);
          fg.rect(Math.ceil(cx - ehw - 0.5), edgeRow, Math.floor(cx + ehw - 0.5) - Math.ceil(cx - ehw - 0.5) + 1, 1);
        }
        var oxC = Math.round((e.ox || 0) / px);
        var oyC = Math.round((e.oy || 0) / px);
        disc(cx + oxC, cy + oyC, r * 0.45, [150, 144, 120]);
        var linger = 1 + Math.min(mouseLinger / 3, 1) * 0.45;
        var pr = Math.max(r * 0.27 * (e.pupilBase || 1) * linger * (pupilScale || 1), 1);
        var pcx = cx + Math.round(oxC * 1.0);
        var pcy = cy + Math.round(oyC * 1.0);
        disc(pcx, pcy, pr, [5, 5, 8]);
        fg.fill(255, 255, 255, 140);
        fg.rect(Math.round(pcx - r * 0.18), Math.round(pcy - r * 0.2), 1, 1);
        if (open < 1) {
          var blinkRows = Math.ceil((1 - open) * 2 * r);
          for (var k = 0; k < blinkRows; k++) {
            var brow = top + k;
            var byc = brow + 0.5;
            var bdy = byc - cy;
            if (Math.abs(bdy) > r) continue;
            var bhw = Math.sqrt(r * r - bdy * bdy);
            var bx0 = Math.ceil(cx - bhw - 0.5);
            var bx1 = Math.floor(cx + bhw - 0.5);
            if (bx1 >= bx0) {
              fg.fill(44, 52, 60);
              fg.rect(bx0, brow, bx1 - bx0 + 1, 1);
            }
          }
          if (open < 0.15) {
            fg.fill(64, 74, 82);
            fg.rect(Math.round(cx - r * 0.8), Math.round(cy), Math.round(r * 1.6), 1);
          }
        }
      }

      function drawEyes(t, dt, st) {
        var order = 0;
        for (var k = 0; k < mediumEyes.length; k++) {
          drawPixelEye(mediumEyes[k], t, dt, st, order++ < st.closedCount, 1);
        }
        for (var n = 0; n < mainEyes.length; n++) {
          drawPixelEye(mainEyes[n], t, dt, st, order++ < st.closedCount, st.pupilScale);
        }
      }

      // Loop scene: a ring of small pixel eyes orbiting the room.
      function drawOrbitEyes(t, dt, st) {
        for (var i = 0; i < orbitEyes.length; i++) {
          var oe = orbitEyes[i];
          oe.orbitA += oe.orbitSpeed * dt;
          oe.x = CX + Math.cos(oe.orbitA) * oe.orbitR / W;
          oe.y = CY + Math.sin(oe.orbitA) * oe.orbitR / H * 0.8;
          drawPixelEye(oe, t, dt, st, false, 1);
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
