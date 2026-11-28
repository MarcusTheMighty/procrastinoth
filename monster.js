// Procrastinoth title animation — p5.js 1.9.0, instance mode.
// An animated computer-generated composition of Marcus's original image:
// the whole study room, procedurally drawn. A window with panes and blinds
// upper left, cold pale light falling across the scene in a shaft; a desk
// across the bottom with a chair back, stacks of books with page edges, a
// desk lamp glowing warm low left, a pencil cup and loose papers; books and
// pages drifting through the air at different depths. Looming over the desk,
// a massive dark eldritch entity: near-black dark teal smoky mass with a
// dense fibrous, hair-like texture; two large prominent cream eyes close
// together near the center, staring straight at the viewer, their pupils
// tracking the cursor in quick saccades and glancing aside now and then;
// about forty eyes of many sizes scattered across the mass and along the
// tentacles, blinking at irregular intervals; thirty long thin dark
// tentacles radiating outward in all directions, each moving at its own
// rhythm with eased curls, several draping down toward the desk. The mass
// breathes, slow and uneven, its fibrous texture shifting with each breath;
// the room stays alive too, books tumbling, motes wandering, the window
// light breathing and the lamp glow flickering almost imperceptibly.
// It mounts in #monster-sketch on the title screen (intro1) only. If p5.js
// fails to load (for example offline), this file does nothing and the
// static title image already in the HTML stays visible.
(function () {
  var container = document.getElementById('monster-sketch');
  var fallback = document.getElementById('monster-fallback');
  if (!container) return;
  if (typeof p5 === 'undefined') return; // offline: keep the static image

  var sketch = function (p) {
    var W = 600;
    var H = 510;
    var CX = 0.52; // mass center: slightly right, window light on the left
    var CY = 0.44;
    var BASE = 0.36; // mass radius as a fraction of width
    var mainEyes = [];
    var mediumEyes = [];
    var massEyes = [];
    var tentacles = [];
    var hairs = [];
    var wisps = [];
    var strands = [];
    var motes = [];
    var books = [];
    var pages = [];
    var tentacleEyeSpots = [];

    function dist2(ax, ay, bx, by) {
      var dx = ax - bx;
      var dy = (ay - by) * (W / H);
      return Math.sqrt(dx * dx + dy * dy);
    }

    function buildScene() {
      // Two large prominent eyes, close together near the center of the mass.
      // They glance aside now and then, then return to the viewer.
      mainEyes = [
        { x: 0.465, y: 0.42, r: 0.058, track: 0.10, nextBlink: 2.0, blink: 0, isMain: true, nextGlance: 5, glanceT: 0, glance: 1 },
        { x: 0.545, y: 0.42, r: 0.054, track: 0.10, nextBlink: 3.5, blink: 0, isMain: true, nextGlance: 8, glanceT: 0, glance: -1 }
      ];
      // A few medium eyes, biased to the upper mass where the original
      // clusters them, kept clear of the two large ones.
      mediumEyes = [];
      var tries = 0;
      while (mediumEyes.length < 4 && tries < 400) {
        tries++;
        var a = Math.random() * Math.PI * 2;
        var rf = 0.25 + Math.random() * 0.6;
        var ex = CX + Math.cos(a) * BASE * rf;
        var ey = CY + Math.sin(a) * BASE * rf * 1.02 - 0.03;
        if (dist2(ex, ey, mainEyes[0].x, mainEyes[0].y) < 0.11) continue;
        if (dist2(ex, ey, mainEyes[1].x, mainEyes[1].y) < 0.11) continue;
        var ok = true;
        for (var m = 0; m < mediumEyes.length; m++) {
          if (dist2(ex, ey, mediumEyes[m].x, mediumEyes[m].y) < 0.05) { ok = false; break; }
        }
        if (!ok) continue;
        mediumEyes.push({
          x: ex, y: ey,
          r: 0.016 + Math.random() * 0.006,
          track: 0.07,
          nextBlink: Math.random() * 5,
          blink: 0
        });
      }
      // Many smaller eyes scattered across the mass.
      massEyes = [];
      tries = 0;
      while (massEyes.length < 22 && tries < 500) {
        tries++;
        var sa = Math.random() * Math.PI * 2;
        var srf = 0.1 + Math.random() * 0.68; // stay inside the mass silhouette
        var sx = CX + Math.cos(sa) * BASE * srf;
        var sy = CY + Math.sin(sa) * BASE * srf * 1.02;
        if (dist2(sx, sy, mainEyes[0].x, mainEyes[0].y) < 0.09) continue;
        if (dist2(sx, sy, mainEyes[1].x, mainEyes[1].y) < 0.09) continue;
        massEyes.push({
          x: sx, y: sy,
          r: 0.009 + Math.random() * 0.007,
          track: 0.05,
          nextBlink: Math.random() * 5,
          blink: 0
        });
      }
      // Dozens of long thin tentacles radiating outward, several draping
      // down toward the desk. Ten carry a small eye along their length.
      // Each has its own personality: slow heavy ones and quick curious
      // ones, each drifting on its own rhythm.
      tentacles = [];
      var eyeSlots = [0, 2, 5, 8, 11, 14, 17, 20, 24, 28];
      for (var i = 0; i < 30; i++) {
        var baseAngle = (i / 30) * Math.PI * 2;
        var down = Math.sin(baseAngle) > 0.55; // lower half: drape longer
        var hasEye = eyeSlots.indexOf(i) !== -1;
        var quick = Math.random() < 0.3;
        tentacles.push({
          angle: baseAngle + (Math.random() - 0.5) * 0.45,
          len: (down ? 0.42 : 0.32) + Math.random() * 0.22,
          tempo: quick ? 0.8 + Math.random() * 0.4 : 0.22 + Math.random() * 0.3,
          seed: Math.random() * 100,
          phase: Math.random() * Math.PI * 2,
          curlBase: 0.7 + Math.random() * 0.9,
          curlSpeed: 0.15 + Math.random() * 0.35,
          curlDir: Math.random() < 0.5 ? -1 : 1,
          weight: 0.8 + Math.random() * 0.5,
          eyeU: hasEye ? 0.55 + Math.random() * 0.35 : null,
          eyeR: hasEye ? 0.008 + Math.random() * 0.008 : 0,
          nextBlink: Math.random() * 5,
          blink: 0
        });
      }
      // Dense fibrous hair texture over the mass.
      hairs = [];
      for (var h = 0; h < 220; h++) {
        var ha = Math.random() * Math.PI * 2;
        hairs.push({
          a: ha, rf: 0.45 + Math.random() * 0.55,
          len: 4 + Math.random() * 12,
          jit: (Math.random() - 0.5) * 0.7,
          phase: Math.random() * Math.PI * 2
        });
      }
      // Longer smoky wisps at the mass edge.
      wisps = [];
      for (var w = 0; w < 90; w++) {
        var wa = Math.random() * Math.PI * 2;
        wisps.push({
          a: wa, rf: 0.88 + Math.random() * 0.28,
          len: 18 + Math.random() * 30,
          jit: (Math.random() - 0.5) * 0.9,
          phase: Math.random() * Math.PI * 2
        });
      }
      // Long dark strands streaming off the mass, like smoke and hair.
      strands = [];
      for (var s = 0; s < 42; s++) {
        var sta = Math.random() * Math.PI * 2;
        strands.push({
          a: sta, rf: 0.8 + Math.random() * 0.3,
          len: 26 + Math.random() * 42,
          bend: (Math.random() - 0.5) * 1.1,
          phase: Math.random() * Math.PI * 2
        });
      }
      motes = [];
      for (var i = 0; i < 55; i++) {
        motes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1 + Math.random() * 2,
          vy: 0.12 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2
        });
      }
      // Books drifting through the air at different depths: far books are
      // smaller and dimmer, near books larger and brighter. Some open.
      // Kept clear of the two large eyes so they never cover the stare.
      books = [];
      for (var b = 0; b < 12; b++) {
        var bx = Math.random() * W;
        var by = Math.random() * H * 0.8;
        for (var bt = 0; bt < 6; bt++) {
          if (dist2(bx / W, by / H, mainEyes[0].x, mainEyes[0].y) > 0.13 &&
              dist2(bx / W, by / H, mainEyes[1].x, mainEyes[1].y) > 0.13) break;
          bx = Math.random() * W;
          by = Math.random() * H * 0.8;
        }
        books.push({
          x: bx,
          y: by,
          w: 20 + Math.random() * 16,
          h: 13 + Math.random() * 10,
          angle: (Math.random() - 0.5) * 0.9,
          spin: (Math.random() - 0.5) * 0.12,
          drift: 0.1 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2,
          open: Math.random() < 0.4,
          tone: Math.random(),
          depth: 0.55 + Math.random() * 0.45
        });
      }
      // Loose pages fluttering down, at different depths.
      pages = [];
      for (var pg = 0; pg < 9; pg++) {
        var px = Math.random() * W;
        var py = Math.random() * H;
        for (var pt = 0; pt < 6; pt++) {
          if (dist2(px / W, py / H, mainEyes[0].x, mainEyes[0].y) > 0.13 &&
              dist2(px / W, py / H, mainEyes[1].x, mainEyes[1].y) > 0.13) break;
          px = Math.random() * W;
          py = Math.random() * H;
        }
        pages.push({
          x: px,
          y: py,
          w: 12 + Math.random() * 8,
          h: 15 + Math.random() * 9,
          angle: (Math.random() - 0.5) * 0.8,
          spin: (Math.random() - 0.5) * 0.3,
          vy: 0.2 + Math.random() * 0.3,
          phase: Math.random() * Math.PI * 2,
          depth: 0.55 + Math.random() * 0.45
        });
      }
    }

    p.setup = function () {
      try {
        var w = container.clientWidth || 600;
        W = w;
        H = Math.round(w * 0.85);
        p.pixelDensity(Math.min(p.displayDensity(), 1.5));
        var canvas = p.createCanvas(W, H);
        canvas.parent(container);
        p.frameRate(30);
        p.noStroke();
        buildScene();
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
      var t = p.millis() / 1000;
      var dt = p.deltaTime / 1000;
      // The breath: slow and uneven, two incommensurate rhythms, like a
      // living thing inhaling and exhaling.
      var breath = 0.5 + 0.5 * (0.62 * Math.sin(t * 0.45) + 0.38 * Math.sin(t * 0.21 + 1.3));
      drawRoomBack(t);
      drawBackBooks(t, dt);
      tentacleEyeSpots = [];
      drawTentacles(t, dt, false); // back half: behind the mass
      drawMass(t, breath);
      drawHairs(t, breath);
      drawTentacles(t, dt, true); // front half: crossing over the mass
      drawEyes(t, dt);
      drawDeskFront(t);
      drawFrontBooks(t, dt);
      drawMotes(t);
    };

    p.windowResized = function () {
      var w = container.clientWidth || W;
      if (w === W) return;
      W = w;
      H = Math.round(w * 0.85);
      p.resizeCanvas(W, H);
      buildScene();
    };

    // The room, back layer: dark teal shadow, the window with panes and
    // blinds upper left, cold light falling across the scene in a shaft.
    // The light breathes faintly and unevenly.
    function drawRoomBack(t) {
      p.background(9, 13, 17);
      var pulse = 0.5 + 0.5 * (0.65 * Math.sin(t * 0.28) + 0.35 * Math.sin(t * 0.11 + 2.0));
      // Cold light spilling from the window, upper left.
      p.fill(178, 208, 212, 12 + pulse * 5);
      p.ellipse(W * 0.10, H * 0.08, W * 0.62, H * 0.6);
      p.fill(160, 195, 200, 10 + pulse * 4);
      p.ellipse(W * 0.15, H * 0.13, W * 0.38, H * 0.38);
      // Window: bright pale panes behind a thin frame, blinds across the
      // top half.
      var wx = W * 0.02, wy = H * 0.02, ww = W * 0.20, wh = H * 0.44;
      p.fill(208, 228, 228, Math.round(62 + pulse * 14));
      p.rect(wx, wy, ww, wh);
      p.fill(24, 36, 42, 70);
      p.rect(wx + ww / 2 - 1, wy, 2, wh); // vertical mullion
      p.rect(wx, wy + wh / 2 - 1, ww, 2); // horizontal mullion
      p.fill(24, 36, 42, 90);
      p.rect(wx - 1, wy - 1, ww + 2, 2);
      p.rect(wx - 1, wy + wh - 1, ww + 2, 2);
      p.rect(wx - 1, wy - 1, 2, wh + 2);
      p.rect(wx + ww - 1, wy - 1, 2, wh + 2);
      // Blinds: slats across the top half of the window, slightly tilted.
      for (var s = 0; s < 6; s++) {
        var sy = wy + 6 + s * ((wh * 0.5 - 8) / 6);
        p.fill(30, 44, 50, 120);
        p.rect(wx + 2, sy, ww - 4, 2.5);
      }
      p.fill(30, 44, 50, 100);
      p.rect(wx + ww * 0.72, wy + 4, 1.5, wh * 0.5); // blind cord
      // Light shaft falling from the window across the scene to the desk.
      p.fill(190, 214, 219, 16 + pulse * 4);
      p.beginShape();
      p.vertex(wx + ww * 0.15, wy + wh * 0.85);
      p.vertex(wx + ww * 0.9, wy + wh * 0.85);
      p.vertex(W * 0.58, H * 0.88);
      p.vertex(W * 0.30, H * 0.88);
      p.endShape(p.CLOSE);
      p.fill(190, 214, 219, 12 + pulse * 3);
      p.beginShape();
      p.vertex(wx + ww * 0.4, wy + wh * 0.9);
      p.vertex(wx + ww * 0.75, wy + wh * 0.9);
      p.vertex(W * 0.52, H * 0.88);
      p.vertex(W * 0.38, H * 0.88);
      p.endShape(p.CLOSE);
    }

    // The desk and its furniture, drawn after the creature so the desk
    // occludes the draping tentacles, as in the original image.
    function drawDeskFront(t) {
      // Warm dark desk band along the bottom.
      p.fill(58, 46, 32, 200);
      p.rect(0, H * 0.88, W, H * 0.12);
      p.fill(107, 86, 54, 90);
      p.rect(0, H * 0.88, W, 2);
      // Book stacks with page edges, left and right.
      drawBookStack(W * 0.06, H * 0.88, 3, 0.9);
      drawBookStack(W * 0.86, H * 0.88, 4, 1.0);
      drawBookStack(W * 0.44, H * 0.88, 2, 0.8);
      drawLamp(t);
      drawPencilCup();
      drawDeskPapers();
      drawChairBack();
    }

    function drawBookStack(x, deskY, n, s) {
      var bw = 46 * s;
      for (var i = 0; i < n; i++) {
        var bh = 8 * s;
        var y = deskY - (i + 1) * bh;
        var ox = (i % 2) * 3;
        p.fill(38, 30, 24, 210);
        p.rect(x + ox, y, bw - ox * 2, bh - 1);
        // Page edges: cream fore-edge and thin page lines.
        p.fill(190, 180, 150, 80);
        p.rect(x + ox, y + 1, 4, bh - 3);
        p.fill(150, 140, 115, 60);
        p.rect(x + ox + 5, y + 2, bw - ox * 2 - 10, 1);
        p.rect(x + ox + 5, y + 5, bw - ox * 2 - 10, 1);
      }
    }

    // Desk lamp, low left: dark arm and shade, warm glow on the desk.
    // The glow flickers almost imperceptibly.
    function drawLamp(t) {
      var pulse = 0.5 + 0.5 * Math.sin(t * 0.4);
      var flick = (Math.random() - 0.5) * 4;
      var bx = W * 0.035, by = H * 0.885;
      p.fill(255, 196, 110, Math.round(14 + pulse * 6 + flick));
      p.ellipse(bx + W * 0.07, by - H * 0.02, W * 0.22, H * 0.16);
      p.fill(22, 24, 28, 220);
      p.ellipse(bx, by, 22, 7); // base
      p.stroke(22, 24, 28, 220);
      p.strokeWeight(3);
      p.line(bx, by - 3, bx + 12, by - 34); // arm
      p.line(bx + 12, by - 34, bx + 30, by - 40); // arm
      p.noStroke();
      p.fill(18, 20, 24, 230);
      p.beginShape(); // shade, tilted down toward the desk
      p.vertex(bx + 18, by - 46);
      p.vertex(bx + 44, by - 38);
      p.vertex(bx + 48, by - 26);
      p.vertex(bx + 24, by - 32);
      p.endShape(p.CLOSE);
      p.fill(255, 214, 140, 220);
      p.ellipse(bx + 38, by - 30, 7, 5); // bulb
    }

    // Pencil cup with pencils on the desk, right of center.
    function drawPencilCup() {
      var cx = W * 0.66, top = H * 0.845;
      p.stroke(120, 110, 90, 140);
      p.strokeWeight(1.5);
      var pencils = [[-8, -26, 200, 90, 60], [-2, -30, 60, 110, 190], [4, -24, 190, 60, 60], [9, -28, 60, 160, 90]];
      for (var i = 0; i < pencils.length; i++) {
        var pc = pencils[i];
        p.stroke(pc[2], pc[3], pc[4], 200);
        p.line(cx + pc[0], top, cx + pc[0] * 1.6, top + pc[1]);
      }
      p.noStroke();
      p.fill(52, 58, 62, 220);
      p.rect(cx - 13, top, 26, H * 0.88 - top);
      p.fill(90, 100, 104, 200);
      p.ellipse(cx, top, 26, 7);
    }

    // Loose papers scattered on the desk.
    function drawDeskPapers() {
      var papers = [
        { x: 0.52, y: 0.905, w: 52, h: 16, a: -0.08 },
        { x: 0.55, y: 0.93, w: 46, h: 14, a: 0.12 },
        { x: 0.24, y: 0.915, w: 40, h: 13, a: 0.2 }
      ];
      for (var i = 0; i < papers.length; i++) {
        var pp = papers[i];
        p.push();
        p.translate(pp.x * W, pp.y * H);
        p.rotate(pp.a);
        p.fill(206, 198, 172, 190);
        p.rect(-pp.w / 2, -pp.h / 2, pp.w, pp.h);
        p.fill(90, 85, 70, 140);
        p.rect(-pp.w / 2 + 4, -pp.h / 2 + 4, pp.w - 8, 1);
        p.rect(-pp.w / 2 + 4, -pp.h / 2 + 8, pp.w - 8, 1);
        p.pop();
      }
    }

    // Chair back, left of center in front of the desk: top rail, posts,
    // and slats in warm wood.
    function drawChairBack() {
      var cx = W * 0.30;
      var top = H * 0.66, bottom = H;
      var half = W * 0.075;
      p.fill(122, 90, 52, 230);
      p.rect(cx - half - 5, top, 10, bottom - top); // left post
      p.rect(cx + half - 5, top, 10, bottom - top); // right post
      p.rect(cx - half - 5, top, half * 2 + 10, 12); // top rail
      p.fill(96, 68, 38, 230);
      for (var i = -1; i <= 1; i++) {
        p.rect(cx + i * half * 0.55 - 3, top + 12, 6, bottom - top - 12);
      }
      p.fill(140, 106, 62, 160);
      p.rect(cx - half - 5, top, half * 2 + 10, 3);
    }

    function drawBook(bk, t, dt) {
      bk.x += Math.sin(t * 0.3 + bk.phase) * bk.drift * 0.4;
      bk.y += Math.sin(t * 0.22 + bk.phase * 1.7) * 0.18;
      // Tumble unevenly: the spin waxes and wanes instead of turning
      // at a constant rate.
      bk.angle += bk.spin * (0.4 + p.noise(bk.phase * 10, t * 0.15)) * dt;
      var d = bk.depth;
      var w = bk.w * (0.7 + d * 0.5);
      var h = bk.h * (0.7 + d * 0.5);
      p.push();
      p.translate(bk.x, bk.y);
      p.rotate(bk.angle);
      var cover = bk.tone < 0.5 ? [42, 34, 28] : [30, 40, 44];
      p.fill(cover[0], cover[1], cover[2], Math.round(215 * d));
      p.rect(-w / 2, -h / 2, w, h, 1);
      p.fill(206, 198, 172, Math.round(170 * d));
      if (bk.open) {
        p.rect(-w / 2 + 2, -h / 2 + 2, w / 2 - 3, h - 4);
        p.rect(1, -h / 2 + 2, w / 2 - 3, h - 4);
        p.fill(40, 32, 26, Math.round(200 * d));
        p.rect(-1, -h / 2 + 2, 2, h - 4);
      } else {
        p.rect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
      }
      p.pop();
    }

    function drawPage(pg, t, dt) {
      pg.y += pg.vy;
      pg.x += Math.sin(t * 0.5 + pg.phase) * 0.3;
      pg.angle += pg.spin * dt;
      if (pg.y > H + 12) { pg.y = -12; pg.x = Math.random() * W; }
      var d = pg.depth;
      p.push();
      p.translate(pg.x, pg.y);
      p.rotate(pg.angle);
      p.fill(206, 198, 172, Math.round(150 * d));
      p.rect(-pg.w / 2, -pg.h / 2, pg.w, pg.h);
      p.fill(90, 85, 70, Math.round(120 * d));
      p.rect(-pg.w / 2 + 2, -pg.h / 2 + 3, pg.w - 4, 1);
      p.rect(-pg.w / 2 + 2, -pg.h / 2 + 6, pg.w - 4, 1);
      p.pop();
    }

    function drawBackBooks(t, dt) {
      for (var i = 0; i < books.length; i++) {
        if (books[i].depth < 0.85) drawBook(books[i], t, dt);
      }
      for (var j = 0; j < pages.length; j++) {
        if (pages[j].depth < 0.85) drawPage(pages[j], t, dt);
      }
    }

    function drawFrontBooks(t, dt) {
      for (var i = 0; i < books.length; i++) {
        if (books[i].depth >= 0.85) drawBook(books[i], t, dt);
      }
      for (var j = 0; j < pages.length; j++) {
        if (pages[j].depth >= 0.85) drawPage(pages[j], t, dt);
      }
    }

    function drawMotes(t) {
      p.fill(180, 200, 205, 55);
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.y -= m.vy;
        // Wander: drift sideways on a slow uneven rhythm, not a straight rise.
        m.x += (p.noise(m.phase * 7, t * 0.2) - 0.5) * 0.7;
        if (m.y < -4) { m.y = H + 4; m.x = Math.random() * W; }
        p.ellipse(m.x, m.y, m.r * 2, m.r * 2);
      }
    }

    // Position of a point along a tentacle at fraction u (0 = root, 1 = tip).
    // Each tentacle drifts on its own slow noise rhythm and eases its curl
    // in and out, so no two move in lockstep.
    function tentaclePoint(tn, u, t) {
      var drift = (p.noise(tn.seed, t * tn.tempo * 0.12) - 0.5) * 0.35;
      var curlEase = 0.6 + 0.4 * p.noise(tn.seed + 50, t * tn.curlSpeed * 0.25);
      var wob = Math.sin(t * tn.tempo + tn.phase + u * 2.4) * W * 0.014 * u;
      var ang = tn.angle + drift + tn.curlBase * curlEase * u * u * tn.curlDir;
      var cx = W * CX;
      var cy = H * CY;
      return {
        x: cx + Math.cos(ang) * tn.len * W * u + Math.cos(ang + Math.PI / 2) * wob,
        y: cy + Math.sin(ang) * tn.len * W * u * 0.9 + Math.sin(ang + Math.PI / 2) * wob
      };
    }

    // Half the tentacles pass behind the mass, half cross in front of it,
    // as in the original where tentacles wind over the creature's body.
    function drawTentacles(t, dt, front) {
      for (var i = 0; i < tentacles.length; i++) {
        if ((i % 2 === 1) !== front) continue;
        var tn = tentacles[i];
        var segs = 36;
        var prev = null;
        for (var j = 0; j <= segs; j++) {
          var u = j / segs;
          var pt = tentaclePoint(tn, u, t);
          var rad = Math.max(W * 0.016 * tn.weight * (1 - u * 0.6), 1.8);
          // Soft outer haze so the tentacle reads against the dark room.
          if (j % 4 === 0) {
            p.fill(34, 56, 66, 26);
            p.ellipse(pt.x, pt.y, rad * 4, rad * 4);
          }
          p.fill(32, 48, 60);
          p.ellipse(pt.x, pt.y, rad * 2, rad * 2);
          // Faint cool rim light along the upper edge of the tentacle.
          if (prev && j % 2 === 0) {
            p.fill(84, 112, 122, 90);
            p.ellipse(pt.x - rad * 0.35, pt.y - rad * 0.35, rad * 0.9, rad * 0.9);
          }
          prev = pt;
        }
        if (tn.eyeU !== null) {
          var anchor = tentaclePoint(tn, tn.eyeU, t);
          tentacleEyeSpots.push({ x: anchor.x, y: anchor.y, r: tn.eyeR, tn: tn });
        }
      }
    }

    // The mass breathes: a slow uneven rise and fall, the fibrous texture
    // shifting with each breath.
    function drawMass(t, breath) {
      var cx = W * CX;
      var cy = H * CY + Math.sin(t * 0.45 + 0.6) * 2.5;
      var base = W * BASE * (1 + breath * 0.03);
      // Smoky halo around the mass, swelling faintly with each breath.
      p.fill(44, 68, 76, Math.round(36 + breath * 10));
      p.ellipse(cx, cy - base * 0.1, base * 3.3 * (1 + breath * 0.04), base * 3.1 * (1 + breath * 0.04));
      p.fill(34, 54, 62, Math.round(30 + breath * 8));
      p.ellipse(cx + base * 0.15, cy + base * 0.2, base * 2.8, base * 2.6);
      // Wobbling near-black teal body, taller than wide. The noise field
      // drifts with the breath, so the surface never sits still.
      p.fill(13, 18, 24);
      p.beginShape();
      for (var a = 0; a < Math.PI * 2; a += 0.12) {
        var n = p.noise(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, t * 0.12 + breath * 0.5);
        var r = base * (0.88 + n * 0.42);
        p.vertex(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.06);
      }
      p.endShape(p.CLOSE);
      // Inner shading: darker core, smoky patches breaking up the surface.
      p.fill(26, 38, 46);
      p.ellipse(cx, cy + base * 0.1, base * 1.35, base * 1.25);
      p.fill(38, 54, 62, 60);
      p.ellipse(cx - base * 0.1, cy - base * 0.42, base * 0.9, base * 0.55);
      p.fill(48, 66, 74, 42);
      p.ellipse(cx + base * 0.35, cy - base * 0.1, base * 0.55, base * 0.4);
      p.fill(20, 30, 38, 70);
      p.ellipse(cx - base * 0.3, cy + base * 0.45, base * 0.7, base * 0.45);
      // Cold rim light on the upper-left edge of the mass.
      p.fill(150, 185, 190, 24);
      p.ellipse(cx - base * 0.62, cy - base * 0.58, base * 0.7, base * 0.36);
      p.fill(150, 185, 190, 16);
      p.ellipse(cx - base * 0.76, cy - base * 0.3, base * 0.45, base * 0.3);
    }

    // Smoky, fibrous, hair-like texture over the mass, shifting with
    // each breath.
    function drawHairs(t, breath) {
      var cx = W * CX;
      var cy = H * CY + Math.sin(t * 0.45 + 0.6) * 2.5;
      var base = W * BASE * (1 + breath * 0.03);
      for (var i = 0; i < hairs.length; i++) {
        var hr = hairs[i];
        var bx = cx + Math.cos(hr.a) * base * hr.rf;
        var by = cy + Math.sin(hr.a) * base * hr.rf * 1.06;
        var dir = hr.a + hr.jit + Math.sin(t * 0.8 + hr.phase) * 0.15;
        var hlen = hr.len * (1 + breath * 0.12);
        p.stroke(82, 108, 118, 80);
        p.strokeWeight(1);
        p.line(bx, by, bx + Math.cos(dir) * hlen, by + Math.sin(dir) * hlen);
      }
      for (var w = 0; w < wisps.length; w++) {
        var wp = wisps[w];
        var wx = cx + Math.cos(wp.a) * base * wp.rf;
        var wy = cy + Math.sin(wp.a) * base * wp.rf * 1.06;
        var wdir = wp.a + wp.jit + Math.sin(t * 0.5 + wp.phase) * 0.2;
        p.stroke(95, 125, 135, 28);
        p.strokeWeight(1);
        p.line(wx, wy, wx + Math.cos(wdir) * wp.len, wy + Math.sin(wdir) * wp.len);
      }
      for (var s = 0; s < strands.length; s++) {
        var st = strands[s];
        var sx = cx + Math.cos(st.a) * base * st.rf;
        var sy = cy + Math.sin(st.a) * base * st.rf * 1.06;
        var sdir = st.a + Math.sin(t * 0.4 + st.phase) * 0.15;
        var ex = sx + Math.cos(sdir + st.bend * 0.5) * st.len;
        var ey = sy + Math.sin(sdir + st.bend * 0.5) * st.len;
        p.stroke(20, 30, 38, 110);
        p.strokeWeight(1.5);
        p.line(sx, sy, ex, ey);
      }
      // Interior fibrous streaks: short strokes inside the mass so the
      // surface reads as hair and smoke, not a flat disc.
      for (var k = 0; k < 42; k++) {
        var ka = (k / 42) * Math.PI * 2 + Math.sin(k * 12.9898) * 0.5;
        var krf = 0.2 + ((k * 37) % 10) / 10 * 0.6;
        var kx = cx + Math.cos(ka) * base * krf;
        var ky = cy + Math.sin(ka) * base * krf * 1.06;
        var kdir = ka + Math.PI / 2 + Math.sin(t * 0.6 + k) * 0.2;
        var klen = 10 + ((k * 53) % 16);
        if (k % 3 === 0) { p.stroke(62, 84, 96, 55); } else { p.stroke(8, 12, 16, 85); }
        p.strokeWeight(1);
        p.line(kx, ky, kx + Math.cos(kdir) * klen, ky + Math.sin(kdir) * klen);
      }
      p.noStroke();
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

    // Eyes as in the original: cream-white sclera, a faint warm-grey iris
    // ring, a small dark pupil, and a tiny glint.
    function drawEyeAt(ex, ey, r, e, dt) {
      updateBlink(e, dt);
      updateEyeMotion(e, ex, ey, r, dt);
      var open = 1 - (e.blink > 0 ? Math.sin(Math.min(e.blink, 1) * Math.PI) : 0);
      var h = Math.max(r * 0.92 * open, 1);
      var ox = e.ox || 0;
      var oy = e.oy || 0;
      p.fill(232, 226, 204); // cream sclera
      p.ellipse(ex, ey, r * 2, h * 2);
      p.fill(198, 192, 168); // faint warm-grey iris ring
      p.ellipse(ex + ox, ey + oy, r * 1.15, Math.max(h * 1.15, 1));
      p.fill(7, 6, 10); // dark pupil
      p.ellipse(ex + ox * 1.4, ey + oy * 1.4, r * 0.5, Math.max(h * 0.5, 1));
      p.fill(255, 255, 255, 200); // glint
      p.ellipse(ex + ox * 1.4 - r * 0.16, ey + oy * 1.4 - r * 0.18, Math.max(r * 0.18, 1), Math.max(h * 0.18, 1));
    }

    function drawEyes(t, dt) {
      for (var i = 0; i < mainEyes.length; i++) {
        var me = mainEyes[i];
        drawEyeAt(me.x * W, me.y * H, me.r * W, me, dt);
      }
      for (var j = 0; j < mediumEyes.length; j++) {
        var de = mediumEyes[j];
        drawEyeAt(de.x * W, de.y * H, de.r * W, de, dt);
      }
      for (var k = 0; k < massEyes.length; k++) {
        var se = massEyes[k];
        drawEyeAt(se.x * W, se.y * H, se.r * W, se, dt);
      }
      for (var m = 0; m < tentacleEyeSpots.length; m++) {
        var sp = tentacleEyeSpots[m];
        drawEyeAt(sp.x, sp.y, sp.r * W, sp.tn, dt);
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
