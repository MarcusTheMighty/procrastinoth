// Procrastinoth title animation — p5.js 1.9.0, instance mode.
//
// The title screen is the Magnific still (a more detailed painterly
// version of the original image, same composition) pixelated in code:
// its pixels live as base64 RGB grid data in pixel-base.js, drawn here
// as crisp square pixels with smoothing off. The stills carry the
// detail, the code carries the pixels and the motion. Nothing is drawn
// from the static image at runtime; the webp stays only as the static
// fallback <img> in the HTML for when p5 fails to load.
//
// The living overlays are drawn on top of the pixel base, all at
// integer grid resolution in a small offscreen buffer that is blitted
// up once, so everything reads as one pixel image: the two large eyes
// and six prominent small ones redrawn as pixel clusters over the
// painted eyes, tracking the cursor in whole-pixel saccades, holding
// long unblinking stares, blinking slow and deliberate, glancing aside
// every 6-13 seconds, pupils dilating while the cursor lingers. The
// eyes are menacing, not googly: hooded heavy lids, slight asymmetry,
// a hard predatory stare, and the smaller eyes pulse faintly cold so
// the mass feels like it is watching from everywhere. Pixel books and
// pages drift and tumble, dust motes wander, the window light breathes,
// the lamp flickers almost imperceptibly, and the whole scene breathes
// slow and uneven. Calm and eerie, never frantic.
//
// It mounts in #monster-sketch on the title screen (intro1) only. If
// p5.js fails to load, or the pixel data is missing, this file does
// nothing and the static title image already in the HTML stays
// visible. No new binary assets.
(function () {
  var container = document.getElementById('monster-sketch');
  var fallback = document.getElementById('monster-fallback');
  if (!container) return;
  if (typeof p5 === 'undefined') return; // offline: keep the static image

  var GRID = 288; // pixel grid across: fine enough to keep the detail,
  // coarse enough that the square pixels still read as pixel art.
  var CX = 0.52; // mass center: slightly right, window light on the left
  var CY = 0.44;

  // Deterministic hash noise (stable layout frame to frame).
  function hash1(n) {
    var s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  }
  function hash2(a, b) {
    var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  // Seeded RNG for a stable scene layout.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var sketch = function (p) {
    var W = 600;
    var H = 600; // square, like the original image
    var px = W / GRID; // one art pixel's size in canvas px
    var base = null; // GRID x GRID buffer: the pixelated Magnific still
    var fg = null; // per-frame GRID x GRID buffer: base + living overlays
    var baseReady = false;
    var mainEyes = [];
    var mediumEyes = [];
    var books = [];
    var pages = [];
    var motes = [];
    var mouseLinger = 0; // seconds the cursor has hovered near the creature

    // Eye positions measured from the Magnific still (fractions of
    // width; the image is square, so the same fractions hold for
    // height). Two large eyes, close together near the center of the
    // face; six prominent small ones spread over the mass.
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

    function dist2(ax, ay, bx, by) {
      var dx = ax - bx;
      var dy = ay - by;
      return Math.sqrt(dx * dx + dy * dy);
    }
    function f2c(f) { return Math.round(f * GRID); } // fraction -> grid cells

    function buildScene() {
      var rnd = mulberry32(1337);
      mainEyes = MAIN_EYES.map(function (e, i) {
        return {
          x: e.x, y: e.y, r: e.r, track: 0.10,
          nextBlink: 3.0 + i * 2.0, blink: 0, isMain: true,
          nextGlance: 6 + i * 3, glanceT: 0, glance: i === 0 ? 1 : -1,
          lid: i === 0 ? 0.26 : 0.20, // hooded lids, heavier on the left eye
          lidY: i === 0 ? 0.012 : 0, // left eye sits a fraction lower
          pupilBase: i === 0 ? 1.0 : 1.08 // right pupil slightly larger
        };
      });
      // The six prominent small eyes, measured from the still, each
      // with its own blink rhythm and cold pulse.
      mediumEyes = MEDIUM_EYES.map(function (e) {
        return {
          x: e.x, y: e.y, r: e.r, track: 0.06,
          nextBlink: rnd() * 5, blink: 0, lid: 0.20, lidY: 0, pupilBase: 1,
          pulsePhase: rnd() * Math.PI * 2
        };
      });
      // Pixel books drifting through the air, kept clear of the two
      // large eyes so they never cover the stare.
      books = [];
      for (var b = 0; b < 16; b++) {
        var bx = rnd() * W;
        var by = rnd() * H * 0.75;
        for (var bt = 0; bt < 6; bt++) {
          if (dist2(bx / W, by / H, mainEyes[0].x, mainEyes[0].y) > 0.13 &&
              dist2(bx / W, by / H, mainEyes[1].x, mainEyes[1].y) > 0.13) break;
          bx = rnd() * W;
          by = rnd() * H * 0.75;
        }
        books.push({
          x: bx, y: by,
          w: 8 + Math.floor(rnd() * 8),   // cells
          h: 5 + Math.floor(rnd() * 4),   // cells
          drift: 0.1 + rnd() * 0.25,
          phase: rnd() * Math.PI * 2,
          open: rnd() < 0.4,
          tone: rnd(),
          depth: 0.55 + rnd() * 0.45
        });
      }
      // Loose pixel pages fluttering down.
      pages = [];
      for (var pg = 0; pg < 12; pg++) {
        var px0 = rnd() * W;
        var py0 = rnd() * H;
        for (var pt = 0; pt < 6; pt++) {
          if (dist2(px0 / W, py0 / H, mainEyes[0].x, mainEyes[0].y) > 0.13 &&
              dist2(px0 / W, py0 / H, mainEyes[1].x, mainEyes[1].y) > 0.13) break;
          px0 = rnd() * W;
          py0 = rnd() * H;
        }
        pages.push({
          x: px0, y: py0,
          w: 4, h: 6, // cells
          vy: 0.2 + rnd() * 0.3,
          phase: rnd() * Math.PI * 2,
          depth: 0.55 + rnd() * 0.45
        });
      }
      motes = [];
      for (var mo = 0; mo < 80; mo++) {
        motes.push({
          x: rnd() * W,
          y: rnd() * H,
          s: rnd() < 0.3 ? 2 : 1, // cells
          vy: 0.12 + rnd() * 0.25,
          phase: rnd() * Math.PI * 2
        });
      }
    }

    // Decode the embedded pixel grid into the static base buffer.
    // Throws if the data file did not load, so setup falls back to the
    // static image instead of drawing a blank canvas.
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

    p.setup = function () {
      try {
        var w = container.clientWidth || 600;
        W = w;
        H = w; // square, like the original image
        p.pixelDensity(Math.min(p.displayDensity(), 1.5));
        var canvas = p.createCanvas(W, H);
        canvas.parent(container);
        p.frameRate(30);
        p.noStroke();
        p.noSmooth();
        px = W / GRID;
        buildScene();
        buildBase();
        fg = p.createGraphics(GRID, GRID);
        fg.pixelDensity(1);
        fg.noStroke();
        baseReady = true;
        if (fallback) fallback.style.display = 'none';
      } catch (err) {
        var c = container.querySelector('canvas');
        if (c) c.remove();
        if (fallback) fallback.style.display = '';
        p.noLoop();
      }
    };

    p.draw = function () {
      var intro = document.getElementById('intro1');
      if (!intro || !intro.classList.contains('active')) return; // title hidden: rest
      if (!baseReady) return; // still building: leave the static image up
      var t = p.millis() / 1000;
      var dt = p.deltaTime / 1000;
      // The breath: slow and uneven, two incommensurate rhythms, like a
      // living thing inhaling and exhaling.
      var breath = 0.5 + 0.5 * (0.62 * Math.sin(t * 0.45) + 0.38 * Math.sin(t * 0.21 + 1.3));
      // Pupils dilate while the cursor lingers near the creature.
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
      composeFrame(t, dt, breath, {
        reach: 0, tempoMul: 1, droop: 0, shrink: 0, dissolveP: 0,
        saccadeMul: 1, glanceMul: 1, pupilScale: 1, coil: 0
      });
      p.background(9, 13, 17);
      // The composed pixel frame, breathing with a subtle scale pulse.
      var s = 1 + breath * 0.012;
      p.push();
      p.translate(W / 2, H / 2);
      p.scale(s);
      p.noSmooth();
      p.image(fg, -W / 2, -H / 2, W, H);
      p.pop();
      // Dim pulse: the whole scene darkens faintly between breaths.
      p.fill(0, 0, 0, Math.round((1 - breath) * 10));
      p.rect(0, 0, W, H);
      drawLightOverlays(t);
      drawVignette();
    };

    p.windowResized = function () {
      var w = container.clientWidth || W;
      if (w === W) return;
      W = w;
      H = w;
      px = W / GRID;
      p.resizeCanvas(W, H);
      buildScene();
    };

    // Compose one frame of pixel art into the fg buffer: the pixelated
    // still, plus the living overlays, all at integer grid resolution.
    function composeFrame(t, dt, breath, st) {
      fg.clear();
      fg.image(base, 0, 0);
      drawBackBooks(t);
      drawEyes(t, dt, st);
      drawFrontBooks(t);
      drawMotes(t);
    }

    // Fill a disc on the pixel grid, one row of whole square pixels at a
    // time. cx, cy, r are in grid cells; every rect lands on integer
    // cells, so the disc has clean stepped edges and no striping.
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

    function drawLightOverlays(t) {
      var pulse = 0.5 + 0.5 * (0.65 * Math.sin(t * 0.28) + 0.35 * Math.sin(t * 0.11 + 2.0));
      // Cold light spilling from the window, upper left, with a second
      // narrower beam cutting across the room.
      p.fill(190, 214, 219, Math.round(16 + pulse * 8));
      p.beginShape();
      p.vertex(W * 0.02, W * 0.10);
      p.vertex(W * 0.24, W * 0.10);
      p.vertex(W * 0.58, W * 0.88);
      p.vertex(W * 0.30, W * 0.88);
      p.endShape(p.CLOSE);
      p.fill(200, 222, 226, Math.round(8 + pulse * 4));
      p.beginShape();
      p.vertex(W * 0.10, W * 0.10);
      p.vertex(W * 0.16, W * 0.10);
      p.vertex(W * 0.44, W * 0.88);
      p.vertex(W * 0.36, W * 0.88);
      p.endShape(p.CLOSE);
      // Warm lamp glow, low left.
      var flick = (Math.random() - 0.5) * 4;
      p.fill(255, 196, 110, Math.round(14 + pulse * 5 + flick));
      p.ellipse(W * 0.07, W * 0.60, W * 0.20, W * 0.14);
    }

    // A subtle dark vignette closes in at the edges, so the room feels
    // like a place something is about to happen in.
    function drawVignette() {
      var ctx = p.drawingContext;
      var grad = ctx.createRadialGradient(W / 2, H / 2, W * 0.42, W / 2, H / 2, W * 0.78);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    function drawBook(bk, t) {
      bk.x += Math.sin(t * 0.3 + bk.phase) * bk.drift * 0.4;
      bk.y += Math.sin(t * 0.22 + bk.phase * 1.7) * 0.18;
      // Snap to whole grid cells so the book reads as pixel art.
      var gx = Math.round(bk.x / px);
      var gy = Math.round(bk.y / px);
      var d = bk.depth;
      var cover = bk.tone < 0.5 ? [80, 64, 48] : [58, 74, 80];
      fg.fill(cover[0], cover[1], cover[2], Math.round(215 * d));
      fg.rect(gx, gy, bk.w, bk.h);
      // Cream page edge on the right, wide enough to read as pages.
      fg.fill(206, 198, 172, Math.round(170 * d));
      fg.rect(gx + bk.w - 3, gy, 3, bk.h);
      // Dark spine on the left.
      fg.fill(20, 16, 12, Math.round(200 * d));
      fg.rect(gx, gy, 1, bk.h);
      if (bk.open) {
        // Open pages fanning above the cover.
        fg.fill(226, 220, 204, Math.round(190 * d));
        fg.rect(gx + 1, gy - 2, bk.w - 2, 2);
      }
    }

    function drawPage(pg, t) {
      pg.y += pg.vy;
      pg.x += Math.sin(t * 0.5 + pg.phase) * 0.3;
      if (pg.y > H + 12) { pg.y = -12; pg.x = Math.random() * W; }
      var gx = Math.round(pg.x / px);
      var gy = Math.round(pg.y / px);
      var d = pg.depth;
      fg.fill(206, 198, 172, Math.round(150 * d));
      fg.rect(gx, gy, pg.w, pg.h);
      fg.fill(90, 85, 70, Math.round(120 * d));
      fg.rect(gx, gy + 1, pg.w, 1);
      fg.rect(gx, gy + 3, pg.w, 1);
    }

    function drawBackBooks(t) {
      for (var i = 0; i < books.length; i++) {
        if (books[i].depth < 0.85) drawBook(books[i], t);
      }
      for (var j = 0; j < pages.length; j++) {
        if (pages[j].depth < 0.85) drawPage(pages[j], t);
      }
    }

    function drawFrontBooks(t) {
      for (var i = 0; i < books.length; i++) {
        if (books[i].depth >= 0.85) drawBook(books[i], t);
      }
      for (var j = 0; j < pages.length; j++) {
        if (pages[j].depth >= 0.85) drawPage(pages[j], t);
      }
    }

    function drawMotes(t) {
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.y -= m.vy;
        // Wander: drift sideways on a slow uneven rhythm, not a straight rise.
        m.x += (p.noise(m.phase * 7, t * 0.2) - 0.5) * 0.7;
        if (m.y < -4) { m.y = H + 4; m.x = Math.random() * W; }
        var gx = Math.round(m.x / px);
        var gy = Math.round(m.y / px);
        fg.fill(180, 200, 205, 55);
        fg.rect(gx, gy, m.s, m.s);
      }
    }

    // Blinks: long unblinking holds, then a slow deliberate blink.
    // Main eyes hold 4-9 seconds; a fifth of blinks are quick doubles.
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

    // Pupil motion: saccades, not smooth gliding. The pupil holds still,
    // then jumps quickly to a new spot near the cursor's direction. The
    // large eyes also glance aside briefly now and then, then return.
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
      // Fast ease toward the target: a quick jump, then stillness.
      var ease = Math.min(1, dt * 14);
      e.ox += (e.tx - e.ox) * ease;
      e.oy += (e.ty - e.oy) * ease;
    }

    // One menacing eye, drawn as pixel clusters over the painted eye:
    // a faint cold halo (small eyes only), a deep dark socket, cream
    // sclera shadowed by a permanent heavy hooded lid across the top,
    // a dark iris, a pupil that jumps in whole-pixel saccades and
    // dilates while the cursor lingers, and a dim glint. Blinking is a
    // lid of dark pixels closing from the top in whole rows, slow and
    // deliberate. The overlay disc is drawn slightly larger than the
    // painted eye so it covers the painted eye completely.
    function drawPixelEye(e, t, dt, st) {
      updateBlink(e, dt);
      updateEyeMotion(e, e.x * W, e.y * H, e.r * W, dt, st);
      var open = 1 - (e.blink > 0 ? Math.sin(Math.min(e.blink, 1) * Math.PI) : 0);
      var cx = e.x * GRID;
      var cy = e.y * GRID + (e.lidY || 0) * GRID;
      var r = e.r * GRID * 1.06;
      // Faint cold pulse around the smaller eyes: the mass watches
      // from everywhere.
      if (!e.isMain) {
        var pulse = 0.5 + 0.5 * Math.sin(t * 1.4 + (e.pulsePhase || 0));
        disc(cx, cy, r * 1.35, [140, 190, 205, Math.round(16 + pulse * 18)]);
      }
      // Deep dark socket, then cream sclera.
      disc(cx, cy, r * 1.22, [8, 11, 15]);
      disc(cx, cy, r, [216, 208, 172]);
      // Hooded lid: a permanent heavy shadow across the top of the eye.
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
      // Hard lid edge: one darker row under the hood.
      fg.fill(5, 8, 11);
      var edgeRow = top + lidRows;
      var edy = edgeRow + 0.5 - cy;
      if (Math.abs(edy) <= r) {
        var ehw = Math.sqrt(r * r - edy * edy);
        fg.rect(Math.ceil(cx - ehw - 0.5), edgeRow, Math.floor(cx + ehw - 0.5) - Math.ceil(cx - ehw - 0.5) + 1, 1);
      }
      // Pupil offset, quantized to whole pixels so it jumps, not glides.
      var oxC = Math.round((e.ox || 0) / px);
      var oyC = Math.round((e.oy || 0) / px);
      // Dark iris, then pupil. Pupils dilate while the cursor lingers.
      disc(cx + oxC, cy + oyC, r * 0.45, [150, 144, 120]);
      var linger = 1 + Math.min(mouseLinger / 3, 1) * 0.45;
      var pr = Math.max(r * 0.27 * (e.pupilBase || 1) * linger * st.pupilScale, 1);
      var pcx = cx + Math.round(oxC * 1.0);
      var pcy = cy + Math.round(oyC * 1.0);
      disc(pcx, pcy, pr, [5, 5, 8]);
      // Dim glint: one cell, barely there. A predator's eye barely shines.
      fg.fill(255, 255, 255, 140);
      fg.rect(Math.round(pcx - r * 0.18), Math.round(pcy - r * 0.2), 1, 1);
      // Blink lid: dark pixel rows closing from the top, slow.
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
        // Shut eye: a lid crease across the middle, so a closed eye
        // reads as a shut lid, not a black hole.
        if (open < 0.15) {
          fg.fill(64, 74, 82);
          fg.rect(Math.round(cx - r * 0.8), Math.round(cy), Math.round(r * 1.6), 1);
        }
      }
    }

    function drawEyes(t, dt, st) {
      for (var j = 0; j < mediumEyes.length; j++) {
        drawPixelEye(mediumEyes[j], t, dt, st);
      }
      for (var n = 0; n < mainEyes.length; n++) {
        drawPixelEye(mainEyes[n], t, dt, st);
      }
    }
  };

  try {
    new p5(sketch, container);
  } catch (err) {
    // Sketch failed to start: leave the static image visible.
    if (fallback) fallback.style.display = '';
  }
})();
