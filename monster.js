// Procrastinoth title animation — p5.js 1.9.0, instance mode.
//
// The WHOLE image is recreated in code as animated pixel art: the room
// and the creature, nothing drawn from the static image. The webp stays
// only as the static fallback <img> in the HTML for when p5 fails to
// load; this sketch never loads or draws it.
//
// The room is built procedurally on the same 288-px pixel grid as the
// creature, matching the original's composition, colors and detail: the
// window upper left with blinds and cold pale light, the desk across
// the bottom with chair back, book stacks with separate spines and page
// edges, the desk lamp with warm glow low left, pencil cup, papers,
// small objects, backpack on the floor, wooden floorboards. The room is
// pre-rendered once into a static buffer (it does not move; the light
// breathing is a live overlay), and the creature is drawn over it every
// frame.
//
// The creature is drawn ENTIRELY in code as pixel art: the massive dark
// smoky fibrous mass, 28 long thin curling tentacles, about 38 eyes of
// varying sizes, and hundreds of fibrous hair strands. Everything is
// composed at integer grid resolution in a small offscreen buffer and
// blitted up once with smoothing off, in one palette, so room and
// creature read as a single pixel image. All pixel art is drawn in the
// offscreen buffer; drawing pixel art directly on the main canvas at
// fractional positions striped badly, so nothing pixel is drawn on the
// main canvas itself.
//
// Movement, calm and eerie, never frantic: the mass breathes slow and
// uneven and its fibrous texture shifts with each breath; tentacles
// sway, curl, uncurl and reach with individual tempos and easing,
// never in lockstep; eyes track the cursor in whole-pixel saccades,
// hold long unblinking stares, blink slow and deliberate, glance aside
// every 6-13 seconds, and their pupils dilate when the cursor lingers
// near the creature. The eyes are menacing, not googly: hooded heavy
// upper lids, slight asymmetry, a hard predatory stare, and the smaller
// eyes pulse faintly cold so the mass feels like it is watching from
// everywhere. Books and pages drift and tumble, dust motes wander, the
// window light breathes, the lamp flickers almost imperceptibly.
//
// It mounts in #monster-sketch on the title screen (intro1) only. If
// p5.js fails to load, this file does nothing and the static title
// image already in the HTML stays visible. No new binary assets.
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
    var room = null; // static GRID x GRID buffer: the coded room
    var fg = null; // per-frame GRID x GRID buffer: room + coded creature
    var roomReady = false;
    var mainEyes = [];
    var mediumEyes = [];
    var massEyes = [];
    var tipEyes = [];
    var watcherEyes = [];
    var tentacles = [];
    var hairs = [];
    var wisps = [];
    var strands = [];
    var books = [];
    var pages = [];
    var motes = [];
    var mouseLinger = 0; // seconds the cursor has hovered near the creature

    // Eye positions measured from the actual webp (fractions of width;
    // the image is square, so the same fractions hold for height).
    // Two large eyes, close together near the center of the face.
    var MAIN_EYES = [
      { x: 0.449, y: 0.410, r: 0.039 },
      { x: 0.527, y: 0.410, r: 0.037 }
    ];

    function dist2(ax, ay, bx, by) {
      var dx = ax - bx;
      var dy = ay - by;
      return Math.sqrt(dx * dx + dy * dy);
    }
    function f2c(f) { return Math.round(f * GRID); } // fraction -> grid cells

    // --- Room drawing helpers (all into the static room buffer) -------
    function rfill(r, g, b, a) {
      if (a === undefined) room.fill(r, g, b);
      else room.fill(r, g, b, a);
    }
    function rrect(x, y, w, h) { room.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
    function rdisc(cx, cy, r, col) {
      rfill(col[0], col[1], col[2], col.length > 3 ? col[3] : 255);
      var top = Math.ceil(cy - r - 0.5);
      var bottom = Math.floor(cy + r - 0.5);
      for (var row = top; row <= bottom; row++) {
        var yc = row + 0.5;
        var dy = yc - cy;
        if (Math.abs(dy) > r) continue;
        var hw = Math.sqrt(r * r - dy * dy);
        var x0 = Math.ceil(cx - hw - 0.5);
        var x1 = Math.floor(cx + hw - 0.5);
        if (x1 >= x0) room.rect(x0, row, x1 - x0 + 1, 1);
      }
    }
    function rline(x1, y1, x2, y2, col, alpha) {
      room.stroke(col[0], col[1], col[2], alpha === undefined ? 255 : alpha);
      room.strokeWeight(1);
      room.line(Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2));
      room.noStroke();
    }
    // One book in a stack: spine tone, dark left edge, cream page edge.
    function rbook(x, y, w, h, tone) {
      rfill(tone[0], tone[1], tone[2]);
      rrect(x, y, w, h);
      rfill(20, 16, 12);
      rrect(x, y, 1, h);
      rfill(206, 198, 172);
      rrect(x + w - 2, y, 2, h);
      rfill(255, 255, 255, 40);
      rrect(x + 1, y, w - 3, 1); // faint top highlight
    }

    // --- The room, built once ----------------------------------------
    // Wall, window, floor, desk, chair, stacks, lamp, cup, papers,
    // backpack. Dense, layered, no flat pictograms: every object has
    // grain, edges, tones and shadow.
    function buildRoom() {
      var rnd = mulberry32(2026);
      var i, j;
      room = p.createGraphics(GRID, GRID);
      room.pixelDensity(1);
      room.noStroke();
      // Wall: vertical gradient, darker at the top, plus a soft pale
      // wash of window light on the left.
      for (var row = 0; row < GRID; row++) {
        var v = row / GRID;
        var wr = Math.round(20 + v * 8);
        var wg = Math.round(32 + v * 10);
        var wb = Math.round(38 + v * 10);
        rfill(wr, wg, wb);
        rrect(0, row, GRID, 1);
      }
      rdisc(f2c(0.14), f2c(0.26), f2c(0.34), [70, 95, 100, 26]);
      // Smoky patches drifting across the wall.
      var patches = [
        [0.62, 0.18, 0.20, [40, 60, 70, 26]], [0.80, 0.30, 0.16, [55, 75, 80, 30]],
        [0.45, 0.62, 0.18, [36, 54, 64, 24]], [0.88, 0.58, 0.14, [44, 62, 72, 32]],
        [0.30, 0.10, 0.14, [60, 82, 88, 20]], [0.70, 0.78, 0.16, [30, 46, 56, 26]]
      ];
      for (i = 0; i < patches.length; i++) {
        rdisc(f2c(patches[i][0]), f2c(patches[i][1]), f2c(patches[i][2]), patches[i][3]);
      }
      // Wall speckle: hundreds of faint dots, so the wall has texture.
      for (i = 0; i < 520; i++) {
        var sx = Math.floor(rnd() * GRID);
        var sy = Math.floor(rnd() * GRID * 0.88);
        var sv = rnd();
        if (sv < 0.5) rfill(10, 16, 20, 50 + Math.floor(rnd() * 70));
        else rfill(34, 50, 56, 40 + Math.floor(rnd() * 60));
        rrect(sx, sy, 1, 1);
      }
      // Faint cobweb threads near the top, center-right.
      var webX = f2c(0.78), webY = f2c(0.05);
      var webEnds = [[0.60, 0.02], [0.68, 0.16], [0.80, 0.18], [0.92, 0.10], [0.95, 0.02], [0.72, 0.02]];
      for (i = 0; i < webEnds.length; i++) {
        rline(webX, webY, f2c(webEnds[i][0]), f2c(webEnds[i][1]), [150, 170, 175], 22);
      }
      rline(f2c(0.66), f2c(0.10), f2c(0.86), f2c(0.12), [150, 170, 175], 16);
      rline(f2c(0.70), f2c(0.05), f2c(0.88), f2c(0.06), [150, 170, 175], 16);
      // Corkboard with pinned papers on the right wall.
      rfill(40, 30, 22);
      rrect(f2c(0.855), f2c(0.155), f2c(0.115), f2c(0.165));
      rfill(92, 76, 56);
      rrect(f2c(0.862), f2c(0.162), f2c(0.101), f2c(0.151));
      rfill(226, 220, 204);
      rrect(f2c(0.872), f2c(0.175), f2c(0.032), f2c(0.042));
      rrect(f2c(0.912), f2c(0.185), f2c(0.032), f2c(0.042));
      rrect(f2c(0.885), f2c(0.235), f2c(0.032), f2c(0.042));
      rfill(90, 85, 70);
      rrect(f2c(0.876), f2c(0.185), f2c(0.024), 1);
      rrect(f2c(0.876), f2c(0.192), f2c(0.024), 1);
      rrect(f2c(0.916), f2c(0.195), f2c(0.024), 1);
      rrect(f2c(0.889), f2c(0.245), f2c(0.024), 1);
      rfill(30, 34, 40);
      rrect(f2c(0.915), f2c(0.255), f2c(0.022), f2c(0.028));
      // Two pinned notes below the board.
      rfill(226, 220, 204);
      rrect(f2c(0.875), f2c(0.345), f2c(0.028), f2c(0.036));
      rrect(f2c(0.915), f2c(0.385), f2c(0.028), f2c(0.036));
      rfill(90, 85, 70);
      rrect(f2c(0.879), f2c(0.353), f2c(0.020), 1);
      rrect(f2c(0.919), f2c(0.393), f2c(0.020), 1);

      // Window, upper left: frame, pale panes, mullions, blinds as
      // individual slats with light between them, pull cord, sill.
      var wx0 = f2c(0.02), wy0 = f2c(0.02), wx1 = f2c(0.27), wy1 = f2c(0.48);
      rfill(22, 34, 40);
      rrect(wx0, wy0, wx1 - wx0, wy1 - wy0);
      // Panes: pale, brighter at the top.
      for (row = wy0 + 4; row < wy1 - 2; row++) {
        var pv = (row - wy0) / (wy1 - wy0);
        rfill(Math.round(225 - pv * 35), Math.round(238 - pv * 26), Math.round(236 - pv * 22));
        rrect(wx0 + 4, row, wx1 - wx0 - 8, 1);
      }
      // Mullions.
      rfill(24, 36, 42);
      rrect(f2c(0.143), wy0 + 2, 3, wy1 - wy0 - 4);
      rrect(wx0 + 2, f2c(0.25), wx1 - wx0 - 4, 3);
      // Blinds: slats 2 cells tall with 1 cell of light between them.
      var blindTop = wy0 + 4;
      var blindBottom = f2c(0.235);
      for (var by = blindTop; by < blindBottom; by += 3) {
        rfill(64, 84, 90);
        rrect(wx0 + 4, by, wx1 - wx0 - 8, 2);
        rfill(112, 132, 136);
        rrect(wx0 + 4, by, wx1 - wx0 - 8, 1);
      }
      // Blind cord with a small pull.
      rline(f2c(0.235), f2c(0.05), f2c(0.235), f2c(0.30), [140, 150, 150], 200);
      rfill(150, 158, 158);
      rrect(f2c(0.232), f2c(0.30), 2, 3);
      // Sill.
      rfill(40, 52, 58);
      rrect(f2c(0.015), wy1, f2c(0.26), 2);
      // Curtain edge, far left.
      rfill(10, 18, 24);
      rrect(0, wy0, 4, wy1 - wy0);
      rfill(20, 30, 36, 160);
      rrect(2, wy0, 1, wy1 - wy0);

      // Light shaft falling from the window across the scene, baked
      // faintly into the room (the live breathing shaft is an overlay).
      room.fill(200, 222, 226, 12);
      room.beginShape();
      room.vertex(f2c(0.05), wy1);
      room.vertex(f2c(0.27), wy1);
      room.vertex(f2c(0.58), f2c(0.88));
      room.vertex(f2c(0.30), f2c(0.88));
      room.endShape(room.CLOSE);

      // Wooden floor: planks with grain, knots, a warm light pool
      // near the window and shadow under the desk.
      var floorTop = f2c(0.88);
      var plankTones = [[100, 74, 50], [92, 68, 46], [106, 80, 54], [96, 70, 48], [102, 76, 52]];
      var plankH = Math.ceil((GRID - floorTop) / 5);
      for (var pi = 0; pi < 5; pi++) {
        var py0 = floorTop + pi * plankH;
        var py1 = Math.min(py0 + plankH, GRID);
        rfill(plankTones[pi][0], plankTones[pi][1], plankTones[pi][2]);
        rrect(0, py0, GRID, py1 - py0);
        // Grain lines, slightly wavy.
        for (var gl = 0; gl < 3; gl++) {
          var gy2 = py0 + 2 + gl * 2;
          if (gy2 >= py1) continue;
          for (var gx = 0; gx < GRID; gx += 6) {
            var wob2 = Math.floor(hash2(gx * 0.7, pi * 9 + gl) * 2);
            rfill(60, 42, 26, 120);
            rrect(gx, gy2 + wob2, 5, 1);
          }
        }
        rfill(30, 20, 12);
        rrect(0, py1 - 1, GRID, 1);
      }
      // Knots in the floorboards.
      rdisc(f2c(0.30), f2c(0.92), 2, [45, 30, 18]);
      rdisc(f2c(0.86), f2c(0.95), 2, [45, 30, 18]);
      rdisc(f2c(0.55), f2c(0.90), 1, [45, 30, 18]);
      // Warm light pool near the window, shadow under the desk.
      rdisc(f2c(0.16), f2c(0.94), f2c(0.16), [255, 200, 120, 16]);
      rfill(0, 0, 0, 46);
      rrect(f2c(0.13), floorTop, f2c(0.57), GRID - floorTop);

      // Desk: top with grain, right side panel, left leg, shadowed
      // space beneath.
      var deskX0 = f2c(0.10), deskX1 = f2c(0.80);
      var deskTopY = f2c(0.825), deskTopH = f2c(0.04);
      rfill(132, 98, 64);
      rrect(deskX0, deskTopY, deskX1 - deskX0, deskTopH);
      rfill(150, 112, 72);
      rrect(deskX0, deskTopY, deskX1 - deskX0, 1);
      for (var dg = 0; dg < 3; dg++) {
        rfill(88, 62, 38, 130);
        rrect(deskX0 + 4, deskTopY + 3 + dg * 3, deskX1 - deskX0 - 8, 1);
      }
      rfill(40, 26, 16);
      rrect(deskX0, deskTopY + deskTopH - 1, deskX1 - deskX0, 1);
      // Right side panel with vertical grain.
      rfill(110, 80, 52);
      rrect(f2c(0.70), deskTopY + deskTopH, f2c(0.10), f2c(0.16));
      for (var vg = 0; vg < 4; vg++) {
        rfill(70, 48, 30, 140);
        rrect(f2c(0.715) + vg * 6, deskTopY + deskTopH + 2, 1, f2c(0.145));
      }
      // Left leg.
      rfill(114, 84, 54);
      rrect(f2c(0.10), deskTopY + deskTopH, f2c(0.03), f2c(0.16));

      // Chair back, in front of the desk: top rail, two slats, middle
      // rail, seat.
      var chX0 = f2c(0.17), chX1 = f2c(0.30);
      // Solid chair back with vertical grooves, top rail and middle rail.
      rfill(110, 80, 52);
      rrect(chX0, f2c(0.58), chX1 - chX0, f2c(0.28));
      rfill(78, 54, 34, 160);
      rrect(f2c(0.205), f2c(0.60), 1, f2c(0.24));
      rrect(f2c(0.235), f2c(0.60), 1, f2c(0.24));
      rrect(f2c(0.265), f2c(0.60), 1, f2c(0.24));
      rfill(124, 92, 58);
      rrect(chX0, f2c(0.58), chX1 - chX0, f2c(0.02));
      rfill(140, 104, 66);
      rrect(chX0, f2c(0.58), chX1 - chX0, 1);
      rfill(114, 84, 54);
      rrect(chX0, f2c(0.70), chX1 - chX0, f2c(0.015));
      rfill(124, 92, 58);
      rrect(f2c(0.16), f2c(0.845), f2c(0.15), f2c(0.025));
      rfill(140, 104, 66);
      rrect(f2c(0.16), f2c(0.845), f2c(0.15), 1);

      // Book stacks: separate spines, page edges, tones, offsets.
      var stackTones = [[120, 60, 50], [50, 70, 55], [55, 60, 90], [140, 110, 60], [80, 55, 70], [60, 85, 95]];
      function stack(x, baseY, count, w, h, toneStart) {
        for (var si = 0; si < count; si++) {
          var off = (si % 2 === 0 ? -1 : 1) * (si % 3);
          rbook(x + off, baseY - (si + 1) * (h + 1), w, h, stackTones[(toneStart + si) % stackTones.length]);
        }
      }
      stack(f2c(0.115), deskTopY, 4, f2c(0.085), 4, 0); // desk left stack
      stack(f2c(0.005), GRID, 5, f2c(0.08), 5, 2); // floor left stack
      stack(f2c(0.885), GRID, 4, f2c(0.095), 5, 4); // floor right stack
      stack(f2c(0.81), deskTopY, 3, f2c(0.075), 4, 1); // desk right stack

      // Desk lamp, low left: base, arm, shade, warm pool on the desk.
      var lampBX = f2c(0.055), lampBY = deskTopY;
      rdisc(lampBX, lampBY - 1, f2c(0.018), [20, 24, 28]);
      rline(lampBX, lampBY - 2, f2c(0.075), f2c(0.76), [18, 22, 26], 255);
      // Shade: trapezoid, wider at the bottom, dark outside.
      for (var sy3 = 0; sy3 < 8; sy3++) {
        var sw = 6 + sy3; // cells wide, growing downward
        var sx3 = f2c(0.078) - Math.floor(sw / 2);
        rfill(16, 20, 24);
        rrect(sx3, f2c(0.72) + sy3, sw, 1);
      }
      rfill(255, 200, 120, 110);
      rrect(f2c(0.065), f2c(0.72) + 7, f2c(0.028), 1); // bulb edge
      rdisc(f2c(0.10), deskTopY - 1, f2c(0.055), [255, 196, 110, 20]);

      // Pencil cup with colored pencils.
      var cupX = f2c(0.60), cupY = deskTopY;
      var pencilCols = [[200, 70, 60], [60, 120, 200], [90, 180, 90], [220, 180, 60], [180, 80, 160], [80, 200, 180], [200, 120, 50]];
      for (var pc = 0; pc < pencilCols.length; pc++) {
        var pxx = cupX + 2 + pc * 2;
        var lean = (pc - 3) * 1.5;
        rline(pxx, cupY - 4, pxx + lean, cupY - 14 - (pc % 3), pencilCols[pc], 255);
        rfill(240, 220, 180);
        rrect(Math.round(pxx + lean) - 0, cupY - 15 - (pc % 3), 1, 1);
      }
      rfill(32, 42, 48);
      rrect(cupX, cupY - 10, f2c(0.065), 10);
      rfill(48, 60, 66);
      rrect(cupX, cupY - 10, f2c(0.065), 1);

      // Papers on the desk with text lines.
      var paperCols = [226, 220, 204];
      for (var pp = 0; pp < 3; pp++) {
        var ppx = f2c(0.40) + pp * 6;
        var ppy = deskTopY - 3 - pp * 2;
        rfill(paperCols[0], paperCols[1], paperCols[2]);
        rrect(ppx, ppy, f2c(0.09), 3);
        rfill(90, 85, 70);
        rrect(ppx + 2, ppy + 1, f2c(0.07), 1);
        rrect(ppx + 2, ppy + 2, f2c(0.05), 1);
      }
      // Mug and a small dark phone.
      rfill(40, 60, 66);
      rrect(f2c(0.345), deskTopY - 9, f2c(0.028), 9);
      rfill(60, 40, 25);
      rrect(f2c(0.345), deskTopY - 9, f2c(0.028), 2);
      rfill(40, 60, 66);
      rrect(f2c(0.373), deskTopY - 7, 2, 4);
      rfill(20, 22, 26);
      rrect(f2c(0.545), deskTopY - 5, f2c(0.035), 5);
      rfill(180, 190, 190);
      rrect(f2c(0.548), deskTopY - 4, f2c(0.029), 3);

      // Backpack on the floor, right of the desk: rounded dark shape,
      // front pocket, zipper, handle, cold rim light.
      var bpCX = f2c(0.68), bpCY = f2c(0.915), bpRX = f2c(0.055), bpRY = f2c(0.075);
      for (row = Math.ceil(bpCY - bpRY); row <= Math.floor(bpCY + bpRY); row++) {
        var bdy = (row + 0.5 - bpCY) / bpRY;
        if (Math.abs(bdy) > 1) continue;
        var bhw = bpRX * Math.sqrt(1 - bdy * bdy);
        rfill(32, 40, 52);
        rrect(Math.round(bpCX - bhw), row, Math.round(bhw * 2), 1);
      }
      rfill(44, 54, 66);
      rrect(f2c(0.652), f2c(0.93), f2c(0.056), f2c(0.04));
      rfill(70, 80, 88);
      rrect(f2c(0.652), f2c(0.93), f2c(0.056), 1);
      rfill(70, 84, 96, 150);
      rrect(Math.round(bpCX - bpRX), Math.round(bpCY - bpRY * 0.6), 2, 1);
      rrect(Math.round(bpCX - bpRX * 0.8), Math.round(bpCY - bpRY * 0.85), 3, 1);
      // Handle on top.
      rfill(14, 18, 24);
      rrect(f2c(0.668), f2c(0.832), f2c(0.024), 2);
    }

    function buildScene() {
      var rnd = mulberry32(1337);
      mainEyes = MAIN_EYES.map(function (e, i) {
        return {
          x: e.x, y: e.y, r: e.r, track: 0.10,
          nextBlink: 3.0 + i * 2.0, blink: 0, isMain: true,
          nextGlance: 6 + i * 3, glanceT: 0, glance: i === 0 ? 1 : -1,
          lid: i === 0 ? 0.32 : 0.25, // hooded lids, heavier on the left eye
          lidY: i === 0 ? 0.012 : 0, // left eye sits a fraction lower
          pupilBase: i === 0 ? 1.0 : 1.08 // right pupil slightly larger
        };
      });
      // Medium and small eyes scattered on the mass, kept clear of the
      // two large eyes and of each other. Seeded, so the layout is stable.
      mediumEyes = [];
      var tries = 0;
      while (mediumEyes.length < 8 && tries < 800) {
        tries++;
        var a = rnd() * Math.PI * 2;
        var rf = 0.20 + rnd() * 0.55;
        var ex = CX + Math.cos(a) * 0.30 * rf;
        var ey = CY + Math.sin(a) * 0.34 * rf - 0.02;
        if (dist2(ex, ey, mainEyes[0].x, mainEyes[0].y) < 0.11) continue;
        if (dist2(ex, ey, mainEyes[1].x, mainEyes[1].y) < 0.11) continue;
        var ok = true;
        for (var m = 0; m < mediumEyes.length; m++) {
          if (dist2(ex, ey, mediumEyes[m].x, mediumEyes[m].y) < 0.05) { ok = false; break; }
        }
        if (!ok) continue;
        mediumEyes.push({
          x: ex, y: ey, r: 0.014 + rnd() * 0.008, track: 0.06,
          nextBlink: rnd() * 5, blink: 0, lid: 0.20, lidY: 0, pupilBase: 1,
          pulsePhase: rnd() * Math.PI * 2
        });
      }
      massEyes = [];
      tries = 0;
      while (massEyes.length < 16 && tries < 1200) {
        tries++;
        var sa = rnd() * Math.PI * 2;
        var srf = 0.08 + rnd() * 0.78;
        var sx = CX + Math.cos(sa) * 0.30 * srf;
        var sy = CY + Math.sin(sa) * 0.34 * srf - 0.01;
        if (dist2(sx, sy, mainEyes[0].x, mainEyes[0].y) < 0.10) continue;
        if (dist2(sx, sy, mainEyes[1].x, mainEyes[1].y) < 0.10) continue;
        var sok = true;
        for (var q = 0; q < massEyes.length; q++) {
          if (dist2(sx, sy, massEyes[q].x, massEyes[q].y) < 0.038) { sok = false; break; }
        }
        if (!sok) continue;
        massEyes.push({
          x: sx, y: sy, r: 0.007 + rnd() * 0.006, track: 0.05,
          nextBlink: rnd() * 5, blink: 0, lid: 0.16, lidY: 0, pupilBase: 1,
          pulsePhase: rnd() * Math.PI * 2
        });
      }
      // Watcher eyes floating in the dark around the mass.
      watcherEyes = [];
      for (var w = 0; w < 6; w++) {
        var wa = rnd() * Math.PI * 2;
        var wrf = 1.05 + rnd() * 0.45;
        watcherEyes.push({
          x: CX + Math.cos(wa) * 0.30 * wrf,
          y: CY + Math.sin(wa) * 0.34 * wrf,
          r: 0.008 + rnd() * 0.006, track: 0.04,
          nextBlink: rnd() * 6, blink: 0, lid: 0.14, lidY: 0, pupilBase: 1,
          pulsePhase: rnd() * Math.PI * 2, watcher: true
        });
      }
      // 28 long thin tentacles: a fan over the top, sweeps to each side,
      // and a drape down toward the desk. Each has its own tempo, curl
      // and reach, so they never move in lockstep.
      tentacles = [];
      var zones = [];
      var zi;
      for (zi = 0; zi < 10; zi++) zones.push({ a: (-170 + zi * 17) * Math.PI / 180, len: 0.34 + rnd() * 0.18 }); // top fan
      for (zi = 0; zi < 6; zi++) zones.push({ a: (130 + zi * 20) * Math.PI / 180, len: 0.30 + rnd() * 0.15 }); // left sweep
      for (zi = 0; zi < 6; zi++) zones.push({ a: (-50 + zi * 20) * Math.PI / 180, len: 0.30 + rnd() * 0.15 }); // right sweep
      for (zi = 0; zi < 6; zi++) zones.push({ a: (40 + zi * 20) * Math.PI / 180, len: 0.34 + rnd() * 0.14 }); // bottom drape
      var tipSlots = [2, 9, 15, 22]; // tentacles that carry an eye at the tip
      for (var i = 0; i < zones.length; i++) {
        var quick = rnd() < 0.25;
        tentacles.push({
          angle: zones[i].a + (rnd() - 0.5) * 0.22,
          len: zones[i].len,
          tempo: quick ? 0.8 + rnd() * 0.35 : 0.18 + rnd() * 0.35,
          seed: rnd() * 100,
          phase: rnd() * Math.PI * 2,
          curlBase: 0.6 + rnd() * 1.0,
          curlSpeed: 0.15 + rnd() * 0.35,
          curlDir: rnd() < 0.5 ? -1 : 1,
          weight: 3.0 + rnd() * 2.0, // base radius in grid cells
          reach: rnd() < 0.25, // some tentacles drift toward the viewer
          tipEye: tipSlots.indexOf(i) !== -1
        });
      }
      tipEyes = [];
      for (var te = 0; te < tentacles.length; te++) {
        if (tentacles[te].tipEye) {
          tipEyes.push({
            tn: tentacles[te], x: 0.5, y: 0.5, r: 0.013, track: 0.05,
            nextBlink: rnd() * 5, blink: 0, lid: 0.18, lidY: 0, pupilBase: 1,
            pulsePhase: rnd() * Math.PI * 2
          });
        }
      }
      // Hundreds of fibrous hair strands on the mass, shifting with
      // each breath; wisps drifting further out; dark strands crossing
      // the mass for texture.
      hairs = [];
      for (var h = 0; h < 420; h++) {
        hairs.push({
          a: rnd() * Math.PI * 2,
          rf: 0.55 + rnd() * 0.75,
          len: 4 + Math.floor(rnd() * 9), // cells
          jit: (rnd() - 0.5) * 0.9,
          phase: rnd() * Math.PI * 2
        });
      }
      wisps = [];
      for (var wi = 0; wi < 120; wi++) {
        wisps.push({
          a: rnd() * Math.PI * 2,
          rf: 0.8 + rnd() * 0.65,
          len: 8 + Math.floor(rnd() * 18),
          jit: (rnd() - 0.5) * 0.7,
          phase: rnd() * Math.PI * 2
        });
      }
      strands = [];
      for (var sd = 0; sd < 60; sd++) {
        strands.push({
          a: rnd() * Math.PI * 2,
          rf: 0.5 + rnd() * 0.5,
          len: 10 + Math.floor(rnd() * 16),
          bend: (rnd() - 0.5) * 1.2,
          phase: rnd() * Math.PI * 2
        });
      }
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
        // The room is built entirely in code; nothing is loaded. Hide
        // the static fallback once the first frame can draw.
        buildRoom();
        fg = p.createGraphics(GRID, GRID);
        fg.pixelDensity(1);
        fg.noStroke();
        roomReady = true;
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
      if (!roomReady) return; // still building: leave the static image up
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

    // Compose one frame of pixel art into the fg buffer: the coded room
    // plus the fully coded creature, all at integer grid resolution.
    function composeFrame(t, dt, breath, st) {
      fg.clear();
      fg.image(room, 0, 0);
      drawBackBooks(t);
      drawTentacles(t, dt, st, false); // tentacles emerging from behind the mass
      drawMass(t, breath, st);
      drawHairs(t, breath, st);
      drawTentacles(t, dt, st, true); // tentacles draped in front of the mass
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

    // The mass: a huge dark smoky fibrous blob, drawn row by row with a
    // noise-wobbled edge. Each row shifts a cell or two on a slow rhythm
    // so the mass feels like it is writhing under its own skin.
    function drawMass(t, breath, st) {
      var cx = CX * GRID;
      var cy = CY * GRID + Math.sin(t * 0.45 + 0.6) * 1.2;
      var rx = 0.30 * GRID * (1 + breath * 0.03);
      var ry = 0.34 * GRID * (1 + breath * 0.03);
      var row, dy, hw, x0, x1;
      // Smoky halo, larger and faint, softening the edge.
      fg.fill(44, 68, 76, 44);
      for (row = Math.ceil(cy - ry * 1.14); row <= Math.floor(cy + ry * 1.14); row++) {
        dy = (row + 0.5 - cy) / (ry * 1.14);
        if (Math.abs(dy) > 1) continue;
        hw = rx * 1.14 * Math.sqrt(1 - dy * dy);
        x0 = Math.round(cx - hw);
        x1 = Math.round(cx + hw);
        fg.rect(x0, row, x1 - x0, 1);
      }
      // Body: noise-wobbled edge, per-row writhing shift.
      for (row = Math.ceil(cy - ry); row <= Math.floor(cy + ry); row++) {
        dy = (row + 0.5 - cy) / ry;
        if (Math.abs(dy) > 1) continue;
        if (st.dissolveP > 0 && hash1(row * 3.7) < st.dissolveP * 0.85) continue;
        var n = p.noise(row * 0.08, t * 0.10 + breath * 0.5);
        hw = rx * Math.sqrt(1 - dy * dy) * (0.86 + n * 0.30);
        var shift = Math.round((p.noise(row * 0.25, t * 0.07) - 0.5) * 2);
        x0 = Math.round(cx - hw) + shift;
        x1 = Math.round(cx + hw) + shift;
        fg.fill(22, 32, 40);
        fg.rect(x0, row, x1 - x0, 1);
      }
      // Darker core, lower and smaller, for depth.
      fg.fill(14, 19, 25);
      var crx = rx * 0.62, cry = ry * 0.58, ccy = cy + ry * 0.12;
      for (row = Math.ceil(ccy - cry); row <= Math.floor(ccy + cry); row++) {
        dy = (row + 0.5 - ccy) / cry;
        if (Math.abs(dy) > 1) continue;
        if (st.dissolveP > 0 && hash1(row * 5.3 + 11) < st.dissolveP * 0.85) continue;
        hw = crx * Math.sqrt(1 - dy * dy);
        x0 = Math.round(cx - hw);
        x1 = Math.round(cx + hw);
        fg.rect(x0, row, x1 - x0, 1);
      }
      // Smoky patches: faint lighter blobs inside the mass.
      disc(cx - rx * 0.35, cy - ry * 0.35, rx * 0.28, [38, 54, 62, 75]);
      disc(cx + rx * 0.40, cy + ry * 0.05, rx * 0.22, [48, 66, 74, 60]);
      disc(cx - rx * 0.10, cy + ry * 0.45, rx * 0.25, [24, 34, 42, 80]);
      // Fur speckle: fine fibrous texture across the mass.
      for (var fs = 0; fs < 400; fs++) {
        var fa = hash1(fs * 3.1) * Math.PI * 2;
        var fr = Math.sqrt(hash1(fs * 7.7)) * 0.95;
        var fx = Math.round(cx + Math.cos(fa) * rx * fr);
        var fy = Math.round(cy + Math.sin(fa) * ry * fr);
        if (st.dissolveP > 0 && hash1(fs * 1.3 + 5) < st.dissolveP * 0.8) continue;
        if (hash1(fs * 2.3) < 0.5) fg.fill(30, 44, 54, 90);
        else fg.fill(48, 64, 74, 80);
        fg.rect(fx, fy, 1, 1);
      }
      // Cold rim light on the upper-left edge of the mass.
      fg.fill(96, 128, 138, 85);
      for (row = Math.ceil(cy - ry * 0.9); row <= Math.floor(cy - ry * 0.1); row++) {
        dy = (row + 0.5 - cy) / ry;
        if (Math.abs(dy) > 1) continue;
        hw = rx * Math.sqrt(1 - dy * dy) * 0.95;
        x0 = Math.round(cx - hw);
        fg.rect(x0, row, 3, 1);
      }
    }

    // Fibrous hair over the mass: hundreds of short strands radiating
    // outward that lengthen and shift with each breath, plus drifting
    // wisps and dark strands crossing the mass for texture.
    function drawHairs(t, breath, st) {
      var cx = CX * GRID;
      var cy = CY * GRID + Math.sin(t * 0.45 + 0.6) * 1.2;
      var rx = 0.30 * GRID * (1 + breath * 0.03);
      var ry = 0.34 * GRID * (1 + breath * 0.03);
      var i, bx, by, dir, len, ex, ey;
      fg.strokeWeight(1);
      for (i = 0; i < hairs.length; i++) {
        if (st.dissolveP > 0 && hash1(i * 1.7 + 3) < st.dissolveP * 0.8) continue;
        var hr = hairs[i];
        bx = cx + Math.cos(hr.a) * rx * hr.rf;
        by = cy + Math.sin(hr.a) * ry * hr.rf;
        dir = hr.a + hr.jit + Math.sin(t * 0.8 + hr.phase) * 0.15;
        len = hr.len * (1 + breath * 0.15);
        ex = bx + Math.cos(dir) * len;
        ey = by + Math.sin(dir) * len;
        fg.stroke(96, 124, 134, 95);
        fg.line(Math.round(bx), Math.round(by), Math.round(ex), Math.round(ey));
      }
      for (i = 0; i < wisps.length; i++) {
        var wp = wisps[i];
        bx = cx + Math.cos(wp.a) * rx * wp.rf;
        by = cy + Math.sin(wp.a) * ry * wp.rf;
        dir = wp.a + wp.jit + Math.sin(t * 0.5 + wp.phase) * 0.2;
        ex = bx + Math.cos(dir) * wp.len;
        ey = by + Math.sin(dir) * wp.len;
        fg.stroke(95, 125, 135, 26);
        fg.line(Math.round(bx), Math.round(by), Math.round(ex), Math.round(ey));
      }
      for (i = 0; i < strands.length; i++) {
        var sd = strands[i];
        bx = cx + Math.cos(sd.a) * rx * sd.rf;
        by = cy + Math.sin(sd.a) * ry * sd.rf;
        dir = sd.a + Math.sin(t * 0.4 + sd.phase) * 0.15;
        ex = bx + Math.cos(dir + sd.bend * 0.5) * sd.len;
        ey = by + Math.sin(dir + sd.bend * 0.5) * sd.len;
        fg.stroke(20, 30, 38, 110);
        fg.line(Math.round(bx), Math.round(by), Math.round(ex), Math.round(ey));
      }
      fg.noStroke();
    }

    // One point on a tentacle's spine, u from 0 (base) to 1 (tip).
    function tentaclePoint(tn, u, t, st) {
      var drift = (p.noise(tn.seed, t * tn.tempo * st.tempoMul * 0.12) - 0.5) * 0.35;
      var curlEase = 0.6 + 0.4 * p.noise(tn.seed + 50, t * tn.curlSpeed * st.tempoMul * 0.25);
      var reachPulse = 0;
      if (tn.reach) {
        reachPulse = Math.max(0, Math.sin(t * tn.tempo * 0.5 + tn.phase)) * 0.14;
      }
      var wob = Math.sin(t * tn.tempo * st.tempoMul + tn.phase + u * 2.4) * 0.014 * GRID * u;
      var ang = tn.angle + st.coil + drift + tn.curlBase * curlEase * u * u * tn.curlDir;
      var len = tn.len * (1 + st.reach * 0.25 + reachPulse) * (1 - st.shrink * 0.35);
      var cx = CX * GRID;
      var cy = CY * GRID;
      var px0 = cx + Math.cos(ang) * len * GRID * u + Math.cos(ang + Math.PI / 2) * wob;
      var py0 = cy + Math.sin(ang) * len * GRID * u * 0.9 + Math.sin(ang + Math.PI / 2) * wob;
      // Droop: the tip sags downward as the creature weakens.
      if (st.droop > 0) {
        py0 += st.droop * len * GRID * 0.22 * u * u;
        px0 = cx + (px0 - cx) * (1 - st.droop * 0.15);
      }
      return { x: px0, y: py0 };
    }

    // Draw the tentacles as continuous tubes: a thick dark outline
    // line along the spine, a thinner dark teal body line on top, and
    // a thin cold rim on the upper-left side, drawn in three tapering
    // segments so the tips narrow. Front tentacles never cover the
    // two large eyes: a spine point too close to an eye is pushed
    // radially away from it.
    function drawTentacles(t, dt, st, front) {
      for (var i = 0; i < tentacles.length; i++) {
        if ((i % 2 === 1) !== front) continue;
        var tn = tentacles[i];
        var lenCells = tn.len * GRID;
        var step = 2.0 / Math.max(lenCells, 1);
        var pts = [];
        for (var u = 0; u <= 1.0001; u += step) {
          if (st.dissolveP > 0 && hash1(tn.seed * 7 + u * 91) < st.dissolveP * 0.8) continue;
          var pt = tentaclePoint(tn, Math.min(u, 1), t, st);
          // Keep the stare visible: repel spine points from the large eyes.
          for (var e = 0; e < mainEyes.length; e++) {
            var ex = mainEyes[e].x * GRID;
            var ey = mainEyes[e].y * GRID;
            var er = mainEyes[e].r * GRID + 3;
            var dx = pt.x - ex;
            var dy = pt.y - ey;
            var d = Math.sqrt(dx * dx + dy * dy);
            if (d < er && d > 0.01) {
              pt.x = ex + dx / d * er;
              pt.y = ey + dy / d * er;
            }
          }
          pts.push(pt);
        }
        if (pts.length < 2) continue;
        // Three tapering segments: full weight, 70%, 40%.
        var segBounds = [0, Math.floor(pts.length * 0.5), Math.floor(pts.length * 0.8), pts.length - 1];
        var segScale = [1, 0.7, 0.4];
        for (var sgi = 0; sgi < 3; sgi++) {
          var a = segBounds[sgi];
          var b = segBounds[sgi + 1];
          if (b <= a) continue;
          var wFull = Math.max(2 * tn.weight * segScale[sgi], 2);
          fg.stroke(16, 26, 34);
          fg.strokeWeight(wFull + 2);
          for (var j = a; j < b; j++) {
            fg.line(Math.round(pts[j].x), Math.round(pts[j].y), Math.round(pts[j + 1].x), Math.round(pts[j + 1].y));
          }
          fg.stroke(38, 58, 70);
          fg.strokeWeight(wFull);
          for (var k = a; k < b; k++) {
            fg.line(Math.round(pts[k].x), Math.round(pts[k].y), Math.round(pts[k + 1].x), Math.round(pts[k + 1].y));
          }
          if (sgi < 2) {
            fg.stroke(96, 124, 136, 160);
            fg.strokeWeight(1);
            var off = tn.weight * 0.55 * segScale[sgi];
            for (var m = a; m < b; m++) {
              fg.line(Math.round(pts[m].x - off), Math.round(pts[m].y - off), Math.round(pts[m + 1].x - off), Math.round(pts[m + 1].y - off));
            }
          }
        }
        fg.noStroke();
        var tip = pts[pts.length - 1];
        if (tn.tipEye) {
          for (var q = 0; q < tipEyes.length; q++) {
            if (tipEyes[q].tn === tn) {
              tipEyes[q].x = tip.x / GRID;
              tipEyes[q].y = tip.y / GRID;
            }
          }
        }
      }
    }

    // The window light breathes faintly and unevenly, stronger now so
    // the cold from the window fights the warm lamp glow; the lamp glow
    // flickers almost imperceptibly. Soft light over crisp pixels,
    // drawn on the main canvas after the pixel frame is blitted up.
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

    // One menacing eye, drawn as pixel clusters: a faint cold halo
    // (small eyes only), a deep dark socket, cream sclera shadowed by
    // a permanent heavy hooded lid across the top, a dark iris, a
    // pupil that jumps in whole-pixel saccades and dilates while the
    // cursor lingers, and a dim glint. Blinking is a lid of dark
    // pixels closing from the top in whole rows, slow and deliberate.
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
      disc(cx, cy, r, [224, 218, 196]);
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
      disc(cx + oxC, cy + oyC, r * 0.58, [150, 144, 120]);
      var linger = 1 + Math.min(mouseLinger / 3, 1) * 0.45;
      var pr = Math.max(r * 0.32 * (e.pupilBase || 1) * linger * st.pupilScale, 1);
      var pcx = cx + Math.round(oxC * 1.4);
      var pcy = cy + Math.round(oyC * 1.4);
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
            fg.fill(14, 20, 26);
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
      for (var i = 0; i < watcherEyes.length; i++) {
        drawPixelEye(watcherEyes[i], t, dt, st);
      }
      for (var j = 0; j < massEyes.length; j++) {
        drawPixelEye(massEyes[j], t, dt, st);
      }
      for (var k = 0; k < mediumEyes.length; k++) {
        drawPixelEye(mediumEyes[k], t, dt, st);
      }
      for (var m = 0; m < tipEyes.length; m++) {
        drawPixelEye(tipEyes[m], t, dt, st);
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
