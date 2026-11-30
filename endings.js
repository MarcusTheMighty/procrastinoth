// Ending scenes for Procrastinoth — p5.js 1.9.0, instance mode.
//
// Each ending shows its own pixelated Magnific image (its pixels live
// as base64 RGB grid data in pixel-base-*.js): failure uses the edited
// failure image, success its dissolving-creature image, secret its
// bright empty room, half-finished its own half-done image, and the
// loop reuses the title still from pixel-base.js. Nothing is drawn from the static
// image at runtime; the webp stays only as the title fallback <img>
// in the HTML. The ending images are shown at full strength — no
// fading the art to a wash — and the code-drawn eyes and tentacle
// warp run only on the title still (loop), where their
// positions were measured; on the ending images the painted art
// carries the scene and the code adds only light, dark, and motes.
//
// - failure: the man, his shadow, and the circled deadline. The room
//   darkens, the frame zooms slowly in, the window light dies.
// - success: the creature weakens and dissolves into smoke and
//   drifting pages. Warm light returns and the creature breaks apart
//   into rising pixel motes.
// - secret ending: still and gone. The bright empty room, a faint
//   ghost of smoke, the last motes rising.
// - half-finished: it compiles, barely. The man, his code on screen,
//   the creature receding into smoke at the edges of the room. The
//   light is halfway back toward morning.
// - procrastination loop: restless circling. The whole scene slowly
//   turns while pixel books and a ring of eyes orbit the room.
//
// The living eyes are rebuilt from the painted eye's own pixels,
// as on the title: the sclera is the painted sclera, the pupil is
// the painted pupil's dark cluster shifted in place, the lid is
// flesh sampled from the mass above. Books are patches sampled from
// real books in the still, pages from its paper, motes from its
// light. No flat disc is drawn anywhere, so nothing reads as a
// sticker on the painting. The tentacles sway: a slow sine warp of the
// base's own pixels in the creature's region, so the mass wriggles
// while the room, desk, window and eyes stay still (the sway fades as
// the creature dissolves in the success scene). Each sketch mounts in a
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
  // height). Same list as the title sketch. The large eyes sit at
  // y 0.385, measured from a face crop of the still.
  var MAIN_EYES = [
    { x: 0.435, y: 0.385, r: 0.018 },
    { x: 0.505, y: 0.385, r: 0.018 }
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
      var baseRGB = null; // Uint8Array GRID*GRID*3: decoded base pixels, for sampling
      var baseReady = false;
      var artFallback = null; // key of the missing scene base, when the title still was substituted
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
        // Each one is drawn from a real painted eye (the medium eye at
        // 0.393, 0.509, which has a clear dark pupil), transplanted to
        // its orbit position, so it reads as an eye and not a sticker.
        orbitEyes = [];
        for (var o = 0; o < 8; o++) {
          orbitEyes.push({
            x: 0.5, y: 0.5, r: 0.010 + rnd() * 0.005, track: 0.05,
            nextBlink: rnd() * 5, blink: 0, lid: 0.16, lidY: 0, pupilBase: 1,
            pulsePhase: rnd() * Math.PI * 2,
            srcX: 0.393, srcY: 0.509, srcLidY: 0,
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
      // The decoded RGB grid is also kept in baseRGB so the overlays
      // can sample the painted image directly.
      // Each scene draws its own image: failure, success, secret, and
      // half-finished use their Magnific images; only the loop reuses
      // the title still. A missing scene base falls back to the title
      // still rather than a blank canvas — but never silently: the
      // failure is logged and flagged on the scene (artFallback), so
      // a wrong picture can never pass unnoticed again.
      function buildBase() {
        var key = 'PROC_PIXEL_BASE';
        if (scene === 'failure') key = 'PROC_PIXEL_FAILURE';
        else if (scene === 'success') key = 'PROC_PIXEL_SUCCESS';
        else if (scene === 'secret-ending') key = 'PROC_PIXEL_SECRET';
        else if (scene === 'half-finished') key = 'PROC_PIXEL_HALF';
        var src = (typeof window !== 'undefined') ? window[key] : null;
        if ((!src || src.w !== GRID || src.h !== GRID || typeof src.data !== 'string') && key !== 'PROC_PIXEL_BASE') {
          if (typeof console !== 'undefined' && console.error) {
            console.error('Procrastinoth: ending art missing for scene "' + scene + '" (' + key + '); falling back to the title still.');
          }
          artFallback = key;
          src = (typeof window !== 'undefined') ? window.PROC_PIXEL_BASE : null;
        }
        if (!src || src.w !== GRID || src.h !== GRID || typeof src.data !== 'string') {
          throw new Error('pixel base data missing');
        }
        var bin = atob(src.data);
        if (bin.length < GRID * GRID * 3) throw new Error('pixel base data short');
        baseRGB = new Uint8Array(GRID * GRID * 3);
        for (var bi = 0; bi < GRID * GRID * 3; bi++) baseRGB[bi] = bin.charCodeAt(bi);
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

      // Tentacle sway: a slow sine warp of the base's own pixels in the
      // creature's region, so the tentacles wriggle while everything else
      // stays pixel-identical. The displacement is a low-frequency sine
      // field (about one cycle across the creature) with a 9-11 second
      // period and at most 2 cells of amplitude, so it reads as a living
      // creature, not a wobbling photo. A 1024-entry sine lookup table
      // keeps the per-frame cost to array indexing: per warp pixel the
      // frame only looks up two table entries and copies one pixel.
      // The mask is geometric, verified against the still: an ellipse
      // around the mass center with smooth falloff, minus the window,
      // desk and chair, bookshelf, and floor, and minus a margin around
      // every eye (the eyes are drawn after the warp from unwarped
      // samples, so they stay locked while the face shifts under them).
      // The warp is applied when the base is copied into the frame
      // buffer; the books, eyes, and motes draw on top, untouched.
      // In the success scene the sway fades as the creature dissolves.
      var SIN_LUT = null;
      var warpAmp = null; // Float32Array GRID*GRID: 0 outside the warp region
      var warpPhX = null; // Int32Array: sine-table index offset, x axis
      var warpPhY = null; // Int32Array: sine-table index offset, y axis
      var WARP_AMP = 2.0; // max displacement, in grid cells
      var WARP_WX = Math.PI * 2 / 9; // ~9s period, x axis
      var WARP_WY = Math.PI * 2 / 11; // ~11s period, y axis

      function frac1(v) { return v - Math.floor(v); }

      function buildWarp() {
        if (!baseRGB) return;
        SIN_LUT = new Float32Array(1024);
        for (var i = 0; i < 1024; i++) SIN_LUT[i] = Math.sin(i / 1024 * Math.PI * 2);
        warpAmp = new Float32Array(GRID * GRID);
        warpPhX = new Int32Array(GRID * GRID);
        warpPhY = new Int32Array(GRID * GRID);
        var eyes = MAIN_EYES.concat(MEDIUM_EYES);
        for (var y = 0; y < GRID; y++) {
          var fy = (y + 0.5) / GRID;
          for (var x = 0; x < GRID; x++) {
            var fx = (x + 0.5) / GRID;
            var ex = (fx - CX) / 0.48, ey = (fy - CY) / 0.40;
            var d = Math.sqrt(ex * ex + ey * ey);
            var m = d >= 1 ? 0 : (d < 0.55 ? 1 : 1 - (d - 0.55) / 0.45);
            m = m * m * (3 - 2 * m); // smoothstep falloff: no seam at the edge
            if (m <= 0) continue;
            if (fx < 0.31 && fy < 0.52) m = 0; // window and blinds
            else if (fy > 0.70 && fx < 0.68) m = 0; // desk and chair
            else if (fx > 0.88 && fy < 0.62) m = 0; // bookshelf
            else if (fy > 0.88) m = 0; // floor
            if (m > 0) {
              for (var e = 0; e < eyes.length; e++) {
                var edx = fx - eyes[e].x, edy = fy - eyes[e].y;
                var er = Math.sqrt(edx * edx + edy * edy) / eyes[e].r;
                if (er < 1.4) { m = 0; break; }
                if (er < 2.2) m *= (er - 1.4) / 0.8;
              }
            }
            if (m <= 0.02) continue;
            var idx = y * GRID + x;
            warpAmp[idx] = m * WARP_AMP;
            warpPhX[idx] = Math.floor(frac1(fy * 1.2 + fx * 0.7) * 1024) & 1023;
            warpPhY[idx] = Math.floor(frac1(fx * 0.9 - fy * 0.6) * 1024) & 1023;
          }
        }
      }

      // Copy the base into the frame buffer with the warp applied:
      // every pixel is copied from the base, and pixels inside the warp
      // region are sampled from a slowly shifting position. fade blends
      // the base with bgCol (the scene's ground colour) where the still
      // fades; warpMul scales the sway (the dissolving creature stills).
      function drawWarpedBase(t, fade, bgCol, warpMul) {
        var wm = (warpMul === undefined || warpMul === null) ? 1 : warpMul;
        var ampMod = (0.75 + 0.25 * Math.sin(t * 0.45)) * wm;
        var tix = Math.floor(t * WARP_WX / (Math.PI * 2) * 1024) & 1023;
        var tiy = Math.floor(t * WARP_WY / (Math.PI * 2) * 1024) & 1023;
        var a = (fade === undefined || fade === null) ? 1 : fade;
        var ia = 1 - a;
        fg.loadPixels();
        var fp = fg.pixels;
        var i = 0;
        for (var y = 0; y < GRID; y++) {
          for (var x = 0; x < GRID; x++, i++) {
            var w = warpAmp[i];
            var src = i;
            if (w > 0 && ampMod > 0.01) {
              var dx = Math.round(w * ampMod * SIN_LUT[(warpPhX[i] + tix) & 1023]);
              var dy = Math.round(w * ampMod * SIN_LUT[(warpPhY[i] + tiy) & 1023]);
              var sx = x + dx;
              if (sx < 0) sx = 0; else if (sx >= GRID) sx = GRID - 1;
              var sy = y + dy;
              if (sy < 0) sy = 0; else if (sy >= GRID) sy = GRID - 1;
              src = sy * GRID + sx;
            }
            var o = i * 4, s = src * 3;
            if (a >= 1 || !bgCol) {
              fp[o] = baseRGB[s]; fp[o + 1] = baseRGB[s + 1]; fp[o + 2] = baseRGB[s + 2];
            } else {
              fp[o] = Math.round(a * baseRGB[s] + ia * bgCol[0]);
              fp[o + 1] = Math.round(a * baseRGB[s + 1] + ia * bgCol[1]);
              fp[o + 2] = Math.round(a * baseRGB[s + 2] + ia * bgCol[2]);
            }
            fp[o + 3] = 255;
          }
        }
        fg.updatePixels();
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
          windowDark: 0, fade: 1, warp: 1
        };
        if (scene === 'failure') {
          var pf = Math.min(sceneT / 14, 1);
          st.creature = false; // the image has no creature: the man and his shadow are the art
          st.warp = 0; // nothing to wriggle: the man's head would wobble
          // Softened Nov 29: the old falloff (dark 0.42, light -0.6,
          // full window veil) swallowed the shadow's head and turned
          // the graduation cap into an unreadable black wedge by 16s.
          // The room still darkens and the window light still dies,
          // just not far enough to lose the cap.
          st.dark = 0.22 * pf;
          st.windowDark = 0.5 * pf;
          st.light = 1 - 0.3 * pf;
          st.zoom = 1 + 0.16 * pf;
          st.breathRate = 0.45 + 0.35 * pf;
          st.fallMul = 1 + 2 * pf;
          st.tempoMul = 1 + 0.6 * pf;
        } else if (scene === 'half-finished') {
          st.creature = false; // the painted smoke carries the scene; title-measured eyes would land on the man's face
          st.warp = 0; // the man's head sits inside the warp region and would wobble
          st.warm = 0.25; // halfway toward the success ending's warm light
          st.moteMul = 1.5;
          st.bookDrift = 0.5;
        } else if (scene === 'success') {
          var ps = Math.min(sceneT / 12, 1);
          st.creature = false; // the painted creature dissolves on its own; code eyes would double it
          st.warp = 0; // the man's head sits inside the warp region and would wobble
          st.warm = ps;
          st.dissolveP = ps;
          st.fade = 1; // the image stays at full strength; it fades only into its own warm light
          st.breathAmp = 1 - 0.8 * ps;
          st.tempoMul = 1 - 0.7 * ps;
          st.moteMul = 1 + ps;
        } else if (scene === 'secret-ending') {
          st.creature = false;
          st.warp = 0; // an empty room has nothing to wriggle
          st.light = 1.0;
          st.warm = 0.5;
          st.moteMul = 2.2;
          st.bookDrift = 0.15;
          st.bloom = 0; // the image is already bright; no wash over it
          st.fade = 1; // the room shows at full strength, not as a faint ghost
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
          buildWarp();
          fg = p.createGraphics(GRID, GRID);
          fg.pixelDensity(1);
          fg.noStroke();
          baseReady = true;
        } catch (err) {
          baseReady = false; // draw() stays quiet; the segment text shows
        }
        // Flag the fallback in the DOM too, so a test (or a glance at
        // the markup) can see the wrong picture was substituted.
        if (artFallback && container) container.setAttribute('data-art-fallback', artFallback);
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
        // Art fallback marker: if this scene's own art failed to load
        // and the title still was substituted, say so on the canvas
        // instead of silently showing the wrong picture.
        if (artFallback) {
          p.fill(178, 34, 34);
          p.rect(0, H - 22, W, 22);
          p.fill(255, 255, 255);
          p.textSize(13);
          p.textAlign(p.LEFT, p.CENTER);
          p.text('ART FAILED TO LOAD: ' + artFallback, 8, H - 11);
          p.textAlign(p.LEFT, p.BASELINE);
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
        // The warped base, at full strength: the ending images show
        // as themselves, not faded into the ground colour. The
        // background rects above are a safety net underneath the
        // copy. The sway fades as the creature dissolves, and is off
        // entirely on the failure, success, and secret scenes.
        var bgCol = null;
        if (scene === 'secret-ending') bgCol = [238, 240, 232];
        else if (st.dissolveP > 0) {
          var ps2 = st.dissolveP;
          bgCol = [Math.round(9 + 159 * ps2), Math.round(13 + 119 * ps2), Math.round(17 + 65 * ps2)];
        }
        var warpMul = st.warp === 0 ? 0 : (st.dissolveP > 0 ? 1 - 0.8 * st.dissolveP : 1);
        drawWarpedBase(t, st.fade, bgCol, warpMul);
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

      // Book patch sources: real book regions in the still (grid
      // coords). Same sources as the title sketch.
      var BOOK_SRCS = [
        { x: 264, y: 30 },
        { x: 260, y: 162 },
        { x: 244, y: 246 },
        { x: 58, y: 182 }
      ];
      // One patch per book, made once from the base and reused.
      function makePatch(bk, srcs) {
        var src = srcs[Math.floor(hash1(bk.phase * 91.7) * srcs.length) % srcs.length];
        var g = p.createGraphics(bk.w, bk.h);
        g.pixelDensity(1);
        g.loadPixels();
        for (var y = 0; y < bk.h; y++) {
          for (var x = 0; x < bk.w; x++) {
            var c = basePx(src.x + x, src.y + y);
            var o = (y * bk.w + x) * 4;
            g.pixels[o] = c[0]; g.pixels[o + 1] = c[1]; g.pixels[o + 2] = c[2]; g.pixels[o + 3] = 255;
          }
        }
        g.updatePixels();
        return g;
      }
      var moteCols = null;
      function motePalette() {
        if (moteCols) return moteCols;
        moteCols = [];
        for (var y = 10; y < 120 && moteCols.length < 10; y += 3) {
          for (var x = 8; x < 90 && moteCols.length < 10; x += 3) {
            var c = basePx(x, y);
            if (lumC(c) > 175) moteCols.push([c[0], c[1], c[2]]);
          }
        }
        if (!moteCols.length) moteCols = [[180, 200, 205]];
        return moteCols;
      }

      function drawBookShape(bk) {
        var gx = Math.round(bk.x / px);
        var gy = Math.round(bk.y / px);
        if (!baseRGB) return;
        if (!bk.patch) {
          bk.patch = makePatch(bk, bk.open ? [BOOK_SRCS[0], BOOK_SRCS[1]] : [BOOK_SRCS[2], BOOK_SRCS[3]]);
        }
        var d = bk.depth;
        fg.tint(255, Math.round(200 * d + 40));
        fg.image(bk.patch, gx, gy, bk.w, bk.h);
        fg.noTint();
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
        if (!baseRGB) return;
        if (!pg.patch) {
          var off = Math.floor(hash1(pg.phase * 53.3) * 4);
          pg.patch = makePatch(pg, [{ x: 268 + off, y: 33 }]);
        }
        fg.tint(255, Math.round(190 * pg.depth + 40));
        fg.image(pg.patch, gx, gy, pg.w, pg.h);
        fg.noTint();
      }

      function drawMotes(t, st) {
        for (var i = 0; i < motes.length; i++) {
          var m = motes[i];
          m.y -= m.vy * st.moteMul;
          m.x += (p.noise(m.phase * 7, t * 0.2) - 0.5) * 0.7;
          if (m.y < -4) { m.y = H + 4; m.x = Math.random() * W; }
          var gx = Math.round(m.x / px);
          var gy = Math.round(m.y / px);
          if (!baseRGB) continue;
          if (!m.col) {
            var pal = motePalette();
            m.col = pal[Math.floor(hash1(m.phase * 37.1) * pal.length) % pal.length];
          }
          fg.fill(m.col[0], m.col[1], m.col[2], 55);
          fg.rect(gx, gy, m.s, m.s);
        }
      }

      // Success: the creature breaks apart into rising pixel motes.
      // Each mote is a piece of the creature: its colour is sampled
      // from the still at the mote's birthplace, so the dissolving
      // creature carries its own colours as it breaks apart.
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
          if (!baseRGB) continue;
          if (!d.col) {
            d.col = basePx(Math.round(d.x / px), Math.round(d.y / px));
          }
          fg.fill(d.col[0], d.col[1], d.col[2], Math.round(220 * (1 - age * 0.5)));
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

      // Sample one pixel of the painted base (grid coords, clamped).
      function basePx(x, y) {
        x = Math.max(0, Math.min(GRID - 1, x | 0));
        y = Math.max(0, Math.min(GRID - 1, y | 0));
        var o = (y * GRID + x) * 3;
        return [baseRGB[o], baseRGB[o + 1], baseRGB[o + 2]];
      }
      function lumC(c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }

      // Sample one painted eye from the base: its cream, its dark
      // pupil colour, its lid flesh, and its highlight. The painted
      // pupil is centred in the eye; its radius is measured from the
      // still (about 0.42 of the eye radius). srcX/srcY are the
      // painted eye being sampled; for the in-place eyes they are the
      // eye's own position, for the orbiting eyes they are the medium
      // eye at 0.393, 0.509.
      function analyzeEye(e) {
        var sx = (e.srcX !== undefined ? e.srcX : e.x) * GRID;
        var sy = (e.srcY !== undefined ? e.srcY : e.y) * GRID + (e.srcLidY || 0) * GRID;
        var r = e.r * GRID * 1.06;
        var sr = 0, sg = 0, sb = 0, sn = 0;
        var dr = 0, dg = 0, db = 0, dn = 0;
        var lr = 0, lg = 0, lb = 0, ln = 0;
        var x, y, c, l;
        for (y = Math.floor(sy - r); y <= Math.ceil(sy + r); y++) {
          for (x = Math.floor(sx - r); x <= Math.ceil(sx + r); x++) {
            var dx = x + 0.5 - sx, dy = y + 0.5 - sy;
            if (dx * dx + dy * dy > r * r) continue;
            c = basePx(x, y); l = lumC(c);
            if (l > 165) { sr += c[0]; sg += c[1]; sb += c[2]; sn++; }
            if (l < 60) { dr += c[0]; dg += c[1]; db += c[2]; dn++; }
          }
        }
        var top = Math.floor(sy - r);
        for (y = top - 6; y < top; y++) {
          for (x = Math.floor(sx - r * 0.8); x <= Math.ceil(sx + r * 0.8); x++) {
            c = basePx(x, y);
            lr += c[0]; lg += c[1]; lb += c[2]; ln++;
          }
        }
        e.scx = sx; e.scy = sy; e.rGrid = r;
        e.scleraCol = sn > 0 ? [sr / sn, sg / sn, sb / sn] : [216, 208, 172];
        if (dn > 0) {
          e.darkCol = [dr / dn, dg / dn, db / dn];
        } else {
          var best = null, bestL = 1e9;
          for (y = Math.floor(sy - r); y <= Math.ceil(sy + r); y++) {
            for (x = Math.floor(sx - r); x <= Math.ceil(sx + r); x++) {
              var ddx = x + 0.5 - sx, ddy = y + 0.5 - sy;
              if (ddx * ddx + ddy * ddy > r * r) continue;
              c = basePx(x, y); l = lumC(c);
              if (l < bestL) { bestL = l; best = c; }
            }
          }
          e.darkCol = best || [40, 45, 55];
        }
        e.lidCol = ln > 0 ? [lr / ln, lg / ln, lb / ln] : [44, 52, 60];
        e.pupilR = r * 0.42;
        var hl = null, hlL = 170, pr = e.pupilR;
        for (y = Math.floor(sy - pr); y <= Math.ceil(sy + pr); y++) {
          for (x = Math.floor(sx - pr); x <= Math.ceil(sx + pr); x++) {
            var hdx = x + 0.5 - sx, hdy = y + 0.5 - sy;
            if (hdx * hdx + hdy * hdy > pr * pr) continue;
            c = basePx(x, y); l = lumC(c);
            if (l > hlL) { hlL = l; hl = [x, y, c]; }
          }
        }
        e.hl = hl;
      }

      // One menacing eye: faint cold halo (small eyes only), deep dark
      // socket, cream sclera shadowed by a permanent heavy hooded lid,
      // dark iris, a pupil that jumps in whole-pixel saccades and
      // dilates while the cursor lingers, and a dim glint.
      // One menacing eye, rebuilt from the painted eye's own pixels:
      // the sclera is the painted sclera with its shading intact, the
      // pupil is the painted pupil's dark cluster shifted in
      // whole-pixel saccades, the lid is flesh sampled from the mass
      // above the eye. No flat disc is drawn anywhere, so the eye
      // reads as part of the painting, not a sticker on it.
      function drawPixelEye(e, t, dt, st, forceClosed, pupilScale) {
        if (!baseRGB) return;
        if (!e.scleraCol) analyzeEye(e);
        updateBlink(e, dt);
        updateEyeMotion(e, e.x * W, e.y * H, e.r * W, dt, st);
        var open = 1 - (e.blink > 0 ? Math.sin(Math.min(e.blink, 1) * Math.PI) : 0);
        if (forceClosed) open = 0;
        // dst centre: where the eye is drawn. src centre: the painted
        // eye the pixels come from (the same eye for in-place eyes,
        // the medium eye at 0.393, 0.509 for the orbiting eyes).
        var dcx = e.x * GRID;
        var dcy = e.y * GRID + (e.lidY || 0) * GRID;
        var scx = e.scx, scy = e.scy;
        var r = e.rGrid;
        var r2 = r * r;
        if (!e.isMain) {
          var pulse = 0.5 + 0.5 * Math.sin(t * 1.4 + (e.pulsePhase || 0));
          disc(dcx, dcy, r * 1.35, [140, 190, 205, Math.round(16 + pulse * 18)]);
        }
        var lidDepth = e.lid || 0.16;
        var hoodRows = Math.ceil(lidDepth * 2 * r);
        var blinkRows = open < 1 ? Math.ceil((1 - open) * 2 * r) : 0;
        var coverRows = Math.max(hoodRows, blinkRows);
        var top = Math.floor(dcy - r);
        var oxC = Math.round((e.ox || 0) / px);
        var oyC = Math.round((e.oy || 0) / px);
        var linger = 1 + Math.min(mouseLinger / 3, 1) * 0.45;
        var pr = Math.max(e.pupilR * (e.pupilBase || 1) * linger * (pupilScale || 1), 1);
        pr = Math.min(pr, r * 0.72); // keep a cream rim even fully dilated
        var pcx = dcx + oxC, pcy = dcy + oyC;
        var pr2 = pr * pr;
        var scale = pr / e.pupilR;
        for (var row = top; row <= Math.floor(dcy + r); row++) {
          var yc = row + 0.5;
          var dy = yc - dcy;
          if (Math.abs(dy) > r) continue;
          var hw = Math.sqrt(r2 - dy * dy);
          var x0 = Math.ceil(dcx - hw - 0.5);
          var x1 = Math.floor(dcx + hw - 0.5);
          for (var x = x0; x <= x1; x++) {
            var col;
            if (row < top + coverRows) {
              var jx = Math.round((hash1(row * 3.7) - 0.5) * 2);
              col = basePx(scx + (x + 0.5 - dcx) + jx, scy + (row + 0.5 - dcy) - (coverRows + 3));
            } else {
              var pdx = x + 0.5 - pcx, pdy = row + 0.5 - pcy;
              if (pdx * pdx + pdy * pdy <= pr2) {
                var sox = pdx / scale, soy = pdy / scale;
                var sl = Math.sqrt(sox * sox + soy * soy);
                if (sl > e.pupilR * 0.95) { sox *= e.pupilR * 0.95 / sl; soy *= e.pupilR * 0.95 / sl; }
                col = basePx(Math.round(scx + sox), Math.round(scy + soy));
                if (lumC(col) > 140) {
                  var v2 = 0.85 + 0.3 * hash1(x * 11 + row * 17);
                  col = [e.darkCol[0] * v2, e.darkCol[1] * v2, e.darkCol[2] * v2];
                }
              } else {
                col = basePx(scx + (x + 0.5 - dcx), scy + (row + 0.5 - dcy));
                var odx = x + 0.5 - dcx, ody = row + 0.5 - dcy;
                if (lumC(col) <= 140 && (odx * odx + ody * ody) <= (e.pupilR + 0.5) * (e.pupilR + 0.5)) {
                  var od = Math.sqrt(odx * odx + ody * ody) || 1;
                  var rx = Math.round(scx + odx / od * r * 0.85);
                  var ry = Math.round(scy + ody / od * r * 0.85);
                  var rc = basePx(rx, ry);
                  if (lumC(rc) > 140) col = rc;
                  else {
                    var v = 0.94 + 0.12 * hash1(x * 7 + row * 13);
                    col = [e.scleraCol[0] * v, e.scleraCol[1] * v, e.scleraCol[2] * v];
                  }
                }
              }
            }
            fg.fill(col[0], col[1], col[2]);
            fg.rect(x, row, 1, 1);
          }
        }
        if (e.hl) {
          var hx = Math.round(pcx + (e.hl[0] + 0.5 - scx) * scale);
          var hy = Math.round(pcy + (e.hl[1] + 0.5 - scy) * scale);
          fg.fill(e.hl[2][0], e.hl[2][1], e.hl[2][2]);
          fg.rect(hx, hy, 1, 1);
        }
        if (open < 0.15) {
          fg.fill(e.lidCol[0], e.lidCol[1], e.lidCol[2]);
          fg.rect(Math.round(dcx - r * 0.8), Math.round(dcy), Math.round(r * 1.6), 1);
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
