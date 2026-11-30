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
// The living overlays are rebuilt from the pixel base's own pixels,
// so the whole scene reads as one style: each eye is the painted
// eye's own cream and dark pupil rearranged in place (the pupil
// shifts, the lid is flesh sampled from the mass above), each book
// is a patch sampled from a real book in the still, each page a
// patch of the still's own paper, each dust mote a fleck of the
// room's own light. No flat disc is drawn anywhere, so nothing reads
// as a sticker on the painting. The two large eyes and six prominent
// small ones track the cursor in whole-pixel saccades, hold long
// unblinking stares, blink slow and deliberate, glance aside every
// 6-13 seconds, and dilate while the cursor lingers. The eyes are
// menacing, not googly: hooded heavy lids, slight asymmetry, a hard
// predatory stare, and the smaller eyes pulse faintly cold so the
// mass feels like it is watching from everywhere. Pixel books and
// pages drift and tumble, dust motes wander, the window light
// breathes, the lamp flickers almost imperceptibly, and the whole
// scene breathes slow and uneven. The tentacles sway too: a slow sine
// warp of the base's own pixels in the creature's region, so the mass
// wriggles while the room, desk, window and eyes stay still. Only the
// creature moves; everything else is pixel-identical. Calm and eerie,
// never frantic.
//
// The living creature is a flipbook: four Magnific stills of the same
// room and creature (pixel-base-flip1..4.js), cycled slowly in a
// ping-pong loop, one frame every two seconds, with the sine warp kept
// on top so the tentacles keep wriggling between frame changes. The
// painted eyes move between frames — their gaze shifts, and the third
// frame is a half-lidded blink — so the code-drawn eyes are off in
// flipbook mode: drawing them at fixed positions would double the
// painted eyes and undo the blink. The warp's eye-margin exclusions
// were measured on the title still, so a painted eye may shift a
// couple of cells under the warp; at game size it reads as living
// motion, not a glitch. The drifting books, pages, and dust are still
// sampled from the title still, whose book and light regions were
// measured; the flip frames' tentacle regions would give them eye and
// tentacle textures. If the flip frames fail to load, the sketch falls
// back to the single title still with its code-drawn eyes.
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
    var baseRGB = null; // Uint8Array GRID*GRID*3: decoded title pixels, for sampling
    var displayRGB = null; // Uint8Array: the pixels drawWarpedBase copies (title still, or the current flip frame)
    var flipRGBs = null; // Uint8Array[4]: the flipbook frames, when all four loaded
    var flipIdx = 0; // current flipbook frame
    var flipDir = 1; // ping-pong direction
    var flipAt = 2.0; // seconds: when the next frame change happens
    var FLIP_INTERVAL = 2.0; // seconds per flipbook frame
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
    // face; six prominent small ones spread over the mass. The large
    // eyes sit at y 0.385, measured from a face crop of the still
    // (the painted pupils are centred there).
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
    // static image instead of drawing a blank canvas. The decoded RGB
    // grid is also kept in baseRGB so the overlays can sample the
    // painted image directly.
    function buildBase() {
      var src = (typeof window !== 'undefined') ? window.PROC_PIXEL_BASE : null;
      if (!src || src.w !== GRID || src.h !== GRID || typeof src.data !== 'string') {
        throw new Error('pixel base data missing');
      }
      var bin = atob(src.data);
      if (bin.length < GRID * GRID * 3) throw new Error('pixel base data short');
      baseRGB = new Uint8Array(GRID * GRID * 3);
      for (var bi = 0; bi < GRID * GRID * 3; bi++) baseRGB[bi] = bin.charCodeAt(bi);
      displayRGB = baseRGB; // single still until the flipbook proves itself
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
      buildFlips();
    }

    // Decode the four flipbook frames. All four must load or the
    // sketch stays on the single title still: a half flipbook would
    // shimmer. The overlays keep sampling the title still (baseRGB);
    // only the displayed pixels (displayRGB) switch frames.
    function buildFlips() {
      var keys = ['PROC_PIXEL_FLIP1', 'PROC_PIXEL_FLIP2', 'PROC_PIXEL_FLIP3', 'PROC_PIXEL_FLIP4'];
      var frames = [];
      for (var k = 0; k < keys.length; k++) {
        var s = (typeof window !== 'undefined') ? window[keys[k]] : null;
        if (!s || s.w !== GRID || s.h !== GRID || typeof s.data !== 'string') return;
        var b = atob(s.data);
        if (b.length < GRID * GRID * 3) return;
        var arr = new Uint8Array(GRID * GRID * 3);
        for (var j = 0; j < GRID * GRID * 3; j++) arr[j] = b.charCodeAt(j);
        frames.push(arr);
      }
      flipRGBs = frames;
      displayRGB = flipRGBs[0];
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
            fp[o] = displayRGB[s]; fp[o + 1] = displayRGB[s + 1]; fp[o + 2] = displayRGB[s + 2];
          } else {
            fp[o] = Math.round(a * displayRGB[s] + ia * bgCol[0]);
            fp[o + 1] = Math.round(a * displayRGB[s + 1] + ia * bgCol[1]);
            fp[o + 2] = Math.round(a * displayRGB[s + 2] + ia * bgCol[2]);
          }
          fp[o + 3] = 255;
        }
      }
      fg.updatePixels();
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
        buildWarp();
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
      // Flipbook: step to the next frame every two seconds, ping-pong
      // so the sequence runs 1-2-3-4-3-2-1 and never jumps from 4 back
      // to 1. The warp keeps running underneath, so the tentacles move
      // between frame changes too.
      if (flipRGBs && t >= flipAt) {
        flipIdx += flipDir;
        if (flipIdx > 3) { flipIdx = 2; flipDir = -1; }
        else if (flipIdx < 0) { flipIdx = 1; flipDir = 1; }
        displayRGB = flipRGBs[flipIdx];
        flipAt = t + FLIP_INTERVAL;
      }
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
      drawWarpedBase(t, 1, null, 1); // the current flipbook frame, tentacles swaying
      drawBackBooks(t);
      // In flipbook mode the painted eyes move between frames, so the
      // code-drawn eyes stay off: fixed-position eyes would double the
      // painted ones and undo the third frame's blink.
      if (!flipRGBs) drawEyes(t, dt, st);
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

    // Book patch sources: real book regions in the still (grid
    // coords, top-left corner of the patch). An open book top right,
    // an open book on the right, a stack bottom right, books on the
    // desk. A drifting book is a patch sampled from one of these, so
    // it carries the still's own cream pages, brown covers, and
    // shading.
    var BOOK_SRCS = [
      { x: 264, y: 30 },
      { x: 260, y: 162 },
      { x: 244, y: 246 },
      { x: 58, y: 182 }
    ];
    // One patch per book, made once from the base and reused: a small
    // graphics buffer holding the sampled pixels at the book's own
    // size, so it draws 1:1 with no scaling.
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
    // Mote colours sampled from the base's own bright dust and light,
    // so the motes are flecks of the room's light, not flat grey dots.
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

    function drawBook(bk, t) {
      bk.x += Math.sin(t * 0.3 + bk.phase) * bk.drift * 0.4;
      bk.y += Math.sin(t * 0.22 + bk.phase * 1.7) * 0.18;
      // Snap to whole grid cells so the book reads as pixel art.
      var gx = Math.round(bk.x / px);
      var gy = Math.round(bk.y / px);
      if (!baseRGB) return;
      if (!bk.patch) {
        // Open books sample the open-book sources; closed books the
        // stack and desk sources.
        bk.patch = makePatch(bk, bk.open ? [BOOK_SRCS[0], BOOK_SRCS[1]] : [BOOK_SRCS[2], BOOK_SRCS[3]]);
      }
      var d = bk.depth;
      fg.tint(255, Math.round(200 * d + 55));
      fg.image(bk.patch, gx, gy, bk.w, bk.h);
      fg.noTint();
    }

    function drawPage(pg, t) {
      pg.y += pg.vy;
      pg.x += Math.sin(t * 0.5 + pg.phase) * 0.3;
      if (pg.y > H + 12) { pg.y = -12; pg.x = Math.random() * W; }
      var gx = Math.round(pg.x / px);
      var gy = Math.round(pg.y / px);
      if (!baseRGB) return;
      if (!pg.patch) {
        // A loose page: cream paper from inside the open book, top
        // right, with a small offset per page so they differ.
        var off = Math.floor(hash1(pg.phase * 53.3) * 4);
        pg.patch = makePatch(pg, [{ x: 268 + off, y: 33 }]);
      }
      var d = pg.depth;
      fg.tint(255, Math.round(190 * d + 55));
      fg.image(pg.patch, gx, gy, pg.w, pg.h);
      fg.noTint();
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
        if (!baseRGB) continue;
        if (!m.col) {
          var pal = motePalette();
          m.col = pal[Math.floor(hash1(m.phase * 37.1) * pal.length) % pal.length];
        }
        fg.fill(m.col[0], m.col[1], m.col[2], 55);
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

    // Sample one pixel of the painted base (grid coords, clamped).
    function basePx(x, y) {
      x = Math.max(0, Math.min(GRID - 1, x | 0));
      y = Math.max(0, Math.min(GRID - 1, y | 0));
      var o = (y * GRID + x) * 3;
      return [baseRGB[o], baseRGB[o + 1], baseRGB[o + 2]];
    }
    function lumC(c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }

    // Sample one painted eye from the base: its cream, its dark pupil
    // colour, its lid flesh, and its highlight. The painted pupil is
    // centred in the eye; its radius is measured from the still
    // (about 0.42 of the eye radius). Stored on the eye object so the
    // remap can rebuild the eye from its own pixels every frame.
    // srcX/srcY are the painted eye being sampled; for the title eyes
    // they are the eye's own position.
    function analyzeEye(e) {
      var sx = (e.srcX !== undefined ? e.srcX : e.x) * GRID;
      var sy = (e.srcY !== undefined ? e.srcY : e.y) * GRID + (e.srcLidY || 0) * GRID;
      var r = e.r * GRID * 1.06;
      var sr = 0, sg = 0, sb = 0, sn = 0; // bright: the cream sclera
      var dr = 0, dg = 0, db = 0, dn = 0; // dark: pupil and socket
      var lr = 0, lg = 0, lb = 0, ln = 0; // lid flesh above the eye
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
      // Lid flesh: the mass directly above the eye (the brow/hood).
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
        // A faint small eye has no very dark cells: take its darkest
        // cell as the pupil colour.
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
      // Highlight: the brightest cell near the pupil centre.
      var hl = null, hlL = 170, pr = e.pupilR;
      for (y = Math.floor(sy - pr); y <= Math.ceil(sy + pr); y++) {
        for (x = Math.floor(sx - pr); x <= Math.ceil(sx + pr); x++) {
          var hdx = x + 0.5 - sx, hdy = y + 0.5 - sy;
          if (hdx * hdx + hdy * hdy > pr * pr) continue;
          c = basePx(x, y); l = lumC(c);
          if (l > hlL) { hlL = l; hl = [x, y, c]; }
        }
      }
      e.hl = hl; // [gridX, gridY, [r,g,b]] or null
    }

    // One menacing eye, rebuilt from the painted eye's own pixels:
    // the sclera is the painted sclera with its shading intact, the
    // pupil is the painted pupil's dark cluster shifted in whole-pixel
    // saccades, the lid is flesh sampled from the mass above the eye.
    // No flat disc is drawn anywhere, so the eye reads as part of the
    // painting, not a sticker on it. Blinking is the lid sliding down
    // in whole rows, slow and deliberate.
    function drawPixelEye(e, t, dt, st) {
      if (!baseRGB) return;
      if (!e.scleraCol) analyzeEye(e);
      updateBlink(e, dt);
      updateEyeMotion(e, e.x * W, e.y * H, e.r * W, dt, st);
      var open = 1 - (e.blink > 0 ? Math.sin(Math.min(e.blink, 1) * Math.PI) : 0);
      // dst centre: where the eye is drawn. src centre: the painted
      // eye the pixels come from (the same eye, on the title screen).
      var dcx = e.x * GRID;
      var dcy = e.y * GRID + (e.lidY || 0) * GRID;
      var scx = e.scx, scy = e.scy;
      var r = e.rGrid;
      var r2 = r * r;
      // Faint cold pulse around the smaller eyes: light, not an
      // object, so it stays as a subtle overlay.
      if (!e.isMain) {
        var pulse = 0.5 + 0.5 * Math.sin(t * 1.4 + (e.pulsePhase || 0));
        disc(dcx, dcy, r * 1.35, [140, 190, 205, Math.round(16 + pulse * 18)]);
      }
      // Hooded lid rows (permanent) plus blink rows (while blinking).
      var lidDepth = e.lid || 0.16;
      var hoodRows = Math.ceil(lidDepth * 2 * r);
      var blinkRows = open < 1 ? Math.ceil((1 - open) * 2 * r) : 0;
      var coverRows = Math.max(hoodRows, blinkRows);
      var top = Math.floor(dcy - r);
      // Pupil offset, quantized to whole pixels so it jumps, not
      // glides. Pupils dilate while the cursor lingers.
      var oxC = Math.round((e.ox || 0) / px);
      var oyC = Math.round((e.oy || 0) / px);
      var linger = 1 + Math.min(mouseLinger / 3, 1) * 0.45;
      var pr = Math.max(e.pupilR * (e.pupilBase || 1) * linger * (st.pupilScale || 1), 1);
      pr = Math.min(pr, r * 0.72); // keep a cream rim even fully dilated
      var pcx = dcx + oxC, pcy = dcy + oyC; // shifted pupil centre (dst)
      var pr2 = pr * pr;
      var scale = pr / e.pupilR; // dilation factor for the pupil sample
      // Walk the disc cell by cell, rebuilding it from the base.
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
            // Lid: flesh from the mass above the painted eye,
            // jittered per row so it is not a flat band.
            var jx = Math.round((hash1(row * 3.7) - 0.5) * 2);
            col = basePx(scx + (x + 0.5 - dcx) + jx, scy + (row + 0.5 - dcy) - (coverRows + 3));
          } else {
            var pdx = x + 0.5 - pcx, pdy = row + 0.5 - pcy;
            if (pdx * pdx + pdy * pdy <= pr2) {
              // Pupil: the painted pupil's own dark pixels, shifted.
              // The source offset is clamped inside the pupil disc so
              // a dilated pupil is filled with pupil texture, not a
              // flat block.
              var sox = pdx / scale, soy = pdy / scale;
              var sl = Math.sqrt(sox * sox + soy * soy);
              if (sl > e.pupilR * 0.95) { sox *= e.pupilR * 0.95 / sl; soy *= e.pupilR * 0.95 / sl; }
              col = basePx(Math.round(scx + sox), Math.round(scy + soy));
              if (lumC(col) > 140) {
                // A faint eye's pupil has no dark pixels to sample:
                // use the eye's own dark colour, varied per cell.
                var v2 = 0.85 + 0.3 * hash1(x * 11 + row * 17);
                col = [e.darkCol[0] * v2, e.darkCol[1] * v2, e.darkCol[2] * v2];
              }
            } else {
              // Sclera: the painted pixel. A dark pixel inside the
              // original pupil disc is the old pupil, vacated by the
              // shift: fill it from the rim. Dark pixels outside it
              // are socket and shadow: keep them.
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
      // The painted highlight, riding with the pupil.
      if (e.hl) {
        var hx = Math.round(pcx + (e.hl[0] + 0.5 - scx) * scale);
        var hy = Math.round(pcy + (e.hl[1] + 0.5 - scy) * scale);
        fg.fill(e.hl[2][0], e.hl[2][1], e.hl[2][2]);
        fg.rect(hx, hy, 1, 1);
      }
      // Shut eye: a lid crease across the middle, in the lid's own
      // flesh, so a closed eye reads as a shut lid, not a black hole.
      if (open < 0.15) {
        fg.fill(e.lidCol[0], e.lidCol[1], e.lidCol[2]);
        fg.rect(Math.round(dcx - r * 0.8), Math.round(dcy), Math.round(r * 1.6), 1);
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
