// Procrastinoth title animation — p5.js 1.9.0, instance mode.
// A PIXELATED version of Marcus's original image, still fully animated.
// The original webp is drawn into a small offscreen buffer (288 px across)
// and scaled back up with smoothing off, so it renders as crisp square
// pixels: the creature, the window and blinds, the desk and chair, the
// book stacks, the lamp, the floating books all stay recognizable and
// detailed, just in pixels. Living pixel overlays sit on top of the baked
// image: the two large eyes (and a few prominent small ones) are redrawn
// as pixel clusters whose pupils track the cursor in quick saccades and
// glance aside now and then; pixel books and pages drift and tumble;
// dust motes wander; the window light breathes and the lamp glow flickers.
// The whole pixel scene breathes, slow and uneven, like a living thing.
//
// Rendering note: all pixel art is composed at integer grid resolution in
// a small offscreen buffer (one buffer pixel per art pixel) and blitted
// up once with smoothing off. Drawing the art directly on the main
// canvas at fractional positions striped badly (rows anti-aliased against
// each other), so nothing pixel is drawn on the main canvas itself.
// It mounts in #monster-sketch on the title screen (intro1) only. If p5.js
// fails to load, or the image fails to load, this file does nothing and
// the static title image already in the HTML stays visible.
// No new binary assets: the pixelation happens in code from the webp
// that is already on the site.
(function () {
  var container = document.getElementById('monster-sketch');
  var fallback = document.getElementById('monster-fallback');
  if (!container) return;
  if (typeof p5 === 'undefined') return; // offline: keep the static image

  var IMG = 'The Call of Procrastinoth.webp';
  var GRID = 288; // pixel grid across: fine enough to keep the detail,
  // coarse enough that the square pixels still read as pixel art.

  var sketch = function (p) {
    var W = 600;
    var H = 600; // square, like the original image
    var px = W / GRID; // one art pixel's size in canvas px
    var img = null;
    var bg = null; // static GRID x GRID buffer: the pixelated base
    var fg = null; // per-frame GRID x GRID buffer: base + living overlays
    var baseReady = false;
    var mainEyes = [];
    var smallEyes = [];
    var books = [];
    var pages = [];
    var motes = [];

    // Eye positions measured from the actual webp (fractions of width;
    // the image is square, so the same fractions hold for height).
    // Two large eyes, close together near the center of the face.
    var MAIN_EYES = [
      { x: 0.449, y: 0.410, r: 0.039 },
      { x: 0.527, y: 0.410, r: 0.037 }
    ];
    // Prominent small eyes elsewhere on the creature.
    var SMALL_EYES = [
      { x: 0.547, y: 0.054, r: 0.027 }, // top, largest small eye
      { x: 0.645, y: 0.098, r: 0.020 },
      { x: 0.640, y: 0.322, r: 0.021 },
      { x: 0.645, y: 0.469, r: 0.020 },
      { x: 0.650, y: 0.571, r: 0.024 },
      { x: 0.381, y: 0.293, r: 0.018 }
    ];

    function dist2(ax, ay, bx, by) {
      var dx = ax - bx;
      var dy = ay - by;
      return Math.sqrt(dx * dx + dy * dy);
    }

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
      // Pixel books drifting through the air, kept clear of the two
      // large eyes so they never cover the stare.
      books = [];
      for (var b = 0; b < 12; b++) {
        var bx = Math.random() * W;
        var by = Math.random() * H * 0.75;
        for (var bt = 0; bt < 6; bt++) {
          if (dist2(bx / W, by / H, mainEyes[0].x, mainEyes[0].y) > 0.13 &&
              dist2(bx / W, by / H, mainEyes[1].x, mainEyes[1].y) > 0.13) break;
          bx = Math.random() * W;
          by = Math.random() * H * 0.75;
        }
        books.push({
          x: bx, y: by,
          w: 8 + Math.floor(Math.random() * 8),   // cells
          h: 5 + Math.floor(Math.random() * 4),   // cells
          drift: 0.1 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2,
          open: Math.random() < 0.4,
          tone: Math.random(),
          depth: 0.55 + Math.random() * 0.45
        });
      }
      // Loose pixel pages fluttering down.
      pages = [];
      for (var pg = 0; pg < 9; pg++) {
        var px0 = Math.random() * W;
        var py0 = Math.random() * H;
        for (var pt = 0; pt < 6; pt++) {
          if (dist2(px0 / W, py0 / H, mainEyes[0].x, mainEyes[0].y) > 0.13 &&
              dist2(px0 / W, py0 / H, mainEyes[1].x, mainEyes[1].y) > 0.13) break;
          px0 = Math.random() * W;
          py0 = Math.random() * H;
        }
        pages.push({
          x: px0, y: py0,
          w: 4, h: 6, // cells
          vy: 0.2 + Math.random() * 0.3,
          phase: Math.random() * Math.PI * 2,
          depth: 0.55 + Math.random() * 0.45
        });
      }
      motes = [];
      for (var i = 0; i < 55; i++) {
        motes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          s: Math.random() < 0.3 ? 2 : 1, // cells
          vy: 0.12 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    // Downsample the loaded image into the small static base buffer.
    function buildBase() {
      bg = p.createGraphics(GRID, GRID);
      bg.pixelDensity(1);
      bg.image(img, 0, 0, GRID, GRID);
      fg = p.createGraphics(GRID, GRID);
      fg.pixelDensity(1);
      fg.noStroke();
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
        // Load the webp that is already on the site. Only hide the static
        // fallback once the pixelated base is ready to draw.
        img = p.loadImage(IMG,
          function () { buildBase(); baseReady = true; if (fallback) fallback.style.display = 'none'; },
          function () { if (fallback) fallback.style.display = ''; p.noLoop(); });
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
      if (!baseReady) return; // still loading: leave the static image up
      var t = p.millis() / 1000;
      var dt = p.deltaTime / 1000;
      // The breath: slow and uneven, two incommensurate rhythms, like a
      // living thing inhaling and exhaling.
      var breath = 0.5 + 0.5 * (0.62 * Math.sin(t * 0.45) + 0.38 * Math.sin(t * 0.21 + 1.3));
      composeFrame(t, dt);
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
      p.fill(0, 0, 0, Math.round((1 - breath) * 12));
      p.rect(0, 0, W, H);
      drawLightOverlays(t);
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

    // Compose one frame of pixel art into the fg buffer: the static base
    // plus the living overlays, all at integer grid resolution.
    function composeFrame(t, dt) {
      fg.clear();
      fg.image(bg, 0, 0);
      drawBackBooks(t);
      drawEyes(t, dt, 1);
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

    // The window light breathes faintly and unevenly; the lamp glow
    // flickers almost imperceptibly. Soft light over crisp pixels, drawn
    // on the main canvas after the pixel frame is blitted up.
    function drawLightOverlays(t) {
      var pulse = 0.5 + 0.5 * (0.65 * Math.sin(t * 0.28) + 0.35 * Math.sin(t * 0.11 + 2.0));
      // Cold light spilling from the window, upper left.
      p.fill(190, 214, 219, Math.round(10 + pulse * 6));
      p.beginShape();
      p.vertex(W * 0.02, W * 0.10);
      p.vertex(W * 0.24, W * 0.10);
      p.vertex(W * 0.58, W * 0.88);
      p.vertex(W * 0.30, W * 0.88);
      p.endShape(p.CLOSE);
      // Warm lamp glow, low left.
      var flick = (Math.random() - 0.5) * 4;
      p.fill(255, 196, 110, Math.round(12 + pulse * 5 + flick));
      p.ellipse(W * 0.07, W * 0.60, W * 0.20, W * 0.14);
    }

    function drawBook(bk, t) {
      bk.x += Math.sin(t * 0.3 + bk.phase) * bk.drift * 0.4;
      bk.y += Math.sin(t * 0.22 + bk.phase * 1.7) * 0.18;
      // Snap to whole grid cells so the book reads as pixel art.
      var gx = Math.round(bk.x / px);
      var gy = Math.round(bk.y / px);
      var d = bk.depth;
      var cover = bk.tone < 0.5 ? [64, 52, 40] : [46, 60, 66];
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

    function updateBlink(e, dt) {
      e.nextBlink -= dt;
      if (e.nextBlink <= 0) {
        e.blink = 0.0001;
        // Irregular intervals, sometimes a quick double blink.
        e.nextBlink = Math.random() < 0.25 ? 0.3 : 1.5 + Math.random() * 5.5;
      }
      if (e.blink > 0) {
        e.blink += dt / 0.18;
        if (e.blink >= 1) e.blink = 0;
      }
    }

    // Pupil motion: saccades, not smooth gliding. The pupil holds still,
    // then jumps quickly to a new spot near the cursor's direction. The
    // large eyes also glance aside briefly now and then, then return.
    function updateEyeMotion(e, ex, ey, r, dt) {
      if (e.nextSac === undefined) {
        e.nextSac = Math.random() * 1.5;
        e.ox = 0; e.oy = 0; e.tx = 0; e.ty = 0;
      }
      var mx = p.mouseX;
      var my = p.mouseY;
      var mouseIn = mx >= 0 && mx <= W && my >= 0 && my <= H;
      e.nextSac -= dt;
      if (e.nextSac <= 0) {
        e.nextSac = 0.4 + Math.random() * 1.4;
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
      // Fast ease toward the target: a quick jump, then stillness.
      var ease = Math.min(1, dt * 14);
      e.ox += (e.tx - e.ox) * ease;
      e.oy += (e.ty - e.oy) * ease;
    }

    // One eye redrawn as pixel clusters over the baked-in eye: a dark
    // socket ring masks the original, then cream sclera, a darker
    // warm-grey iris, a dark pupil that jumps in whole-pixel saccades,
    // and a glint. Blinking is a lid of dark pixels closing from the
    // top in whole rows.
    function drawPixelEye(e, dt, pupilScale) {
      updateBlink(e, dt);
      updateEyeMotion(e, e.x * W, e.y * H, e.r * W, dt);
      var open = 1 - (e.blink > 0 ? Math.sin(Math.min(e.blink, 1) * Math.PI) : 0);
      var cx = e.x * GRID;
      var cy = e.y * GRID;
      var r = e.r * GRID * 1.06; // slightly larger than the baked eye, to mask it
      // Dark socket ring, then cream sclera.
      disc(cx, cy, r * 1.12, [13, 18, 24]);
      disc(cx, cy, r, [232, 226, 204]);
      // Pupil offset, quantized to whole pixels so it jumps, not glides.
      var oxC = Math.round((e.ox || 0) / px);
      var oyC = Math.round((e.oy || 0) / px);
      // Warm-grey iris, then dark pupil.
      disc(cx + oxC, cy + oyC, r * 0.58, [172, 166, 142]);
      var pr = Math.max(r * 0.30 * (pupilScale || 1), 1);
      var pcx = cx + Math.round(oxC * 1.4);
      var pcy = cy + Math.round(oyC * 1.4);
      disc(pcx, pcy, pr, [7, 6, 10]);
      // Glint: one bright cell.
      fg.fill(255, 255, 255, 210);
      fg.rect(Math.round(pcx - r * 0.18), Math.round(pcy - r * 0.2), 1, 1);
      // Lid: dark pixel rows closing from the top.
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

    function drawEyes(t, dt, pupilScale) {
      for (var i = 0; i < mainEyes.length; i++) {
        drawPixelEye(mainEyes[i], dt, pupilScale);
      }
      for (var j = 0; j < smallEyes.length; j++) {
        drawPixelEye(smallEyes[j], dt, 1);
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
