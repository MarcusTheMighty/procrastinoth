// endings.js — procedural p5.js scenes for the four ending steps of
// Procrastinoth: failure, success, secret ending, and the procrastination
// loop. They replace the four broken <img> slots (the ending webp files
// were never in the Drive folder, so they 404 on the live site). Each scene
// carries the same room composition as the title sketch — window with blinds
// and cold light upper left, desk with chair, lamp and book stacks across
// the bottom, floating books and pages, dust motes — transformed by its
// ending, in the same dark teal and cream palette. All procedural p5 shapes
// and light, no photographs, no fake photographic detail.
//
// Moods and movement, calm and eerie, never frantic:
// - failure: the room darkens and the creature closes in, hungrily. The
//   mass grows toward the viewer, pupils dilate, tentacles reach, the
//   breathing quickens, the window light dies.
// - success: the creature weakens and dissolves. It fades, its eyes close
//   one by one, its tentacles droop and shrink, and warm light returns.
// - secret ending: still and gone. No creature at all, a clear bright room,
//   the last motes rising.
// - procrastination loop: restless circling. Books and eyes orbit the room,
//   the tentacles coil in a slow spiral, the mass gently turning.
//
// Each sketch mounts in a .ending-sketch div inside its story segment and
// pauses when that segment is not active, so only the visible scene runs.
// 30fps, pixel density capped at 1.5. If p5.js fails to load, this file
// does nothing and the segment text still shows.
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof window.p5 === 'undefined') return;

  var W = 600;
  var H = 510;
  var CX = 0.52; // mass center: slightly right, window light on the left
  var CY = 0.44;
  var BASE = 0.36;

  function dist2(x1, y1, x2, y2) {
    var dx = (x1 - x2) * W;
    var dy = (y1 - y2) * H;
    return Math.sqrt(dx * dx + dy * dy) / W;
  }

  // One p5 sketch per ending scene.
  function sketchFor(scene, segmentId) {
    return function (p) {
      var container = null;
      var sceneT = 0; // time since this scene became active
      var running = false;
      var books = [];
      var pages = [];
      var motes = [];
      var tentacles = [];
      var mainEyes = [];
      var mediumEyes = [];
      var massEyes = [];
      var hairs = [];
      var wisps = [];
      var strands = [];
      var eyeSpots = [];

      function buildScene() {
        mainEyes = [
          { x: 0.465, y: 0.42, r: 0.058, track: 0.10, nextBlink: 2.0, blink: 0, isMain: true, nextGlance: 5, glanceT: 0, glance: 1 },
          { x: 0.545, y: 0.42, r: 0.054, track: 0.10, nextBlink: 3.5, blink: 0, isMain: true, nextGlance: 8, glanceT: 0, glance: -1 }
        ];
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
          mediumEyes.push({ x: ex, y: ey, r: 0.016 + Math.random() * 0.006, track: 0.07, nextBlink: Math.random() * 5, blink: 0 });
        }
        massEyes = [];
        tries = 0;
        while (massEyes.length < 12 && tries < 600) {
          tries++;
          var sa = Math.random() * Math.PI * 2;
          var srf = 0.1 + Math.random() * 0.68;
          var sx = CX + Math.cos(sa) * BASE * srf;
          var sy = CY + Math.sin(sa) * BASE * srf * 1.02 - 0.02;
          if (dist2(sx, sy, mainEyes[0].x, mainEyes[0].y) < 0.1) continue;
          if (dist2(sx, sy, mainEyes[1].x, mainEyes[1].y) < 0.1) continue;
          var sok = true;
          for (var q = 0; q < massEyes.length; q++) {
            if (dist2(sx, sy, massEyes[q].x, massEyes[q].y) < 0.05) { sok = false; break; }
          }
          if (!sok) continue;
          massEyes.push({ x: sx, y: sy, r: 0.009 + Math.random() * 0.007, track: 0.05, nextBlink: Math.random() * 5, blink: 0 });
        }
        tentacles = [];
        var eyeSlots = [0, 3, 6, 9, 12, 15];
        for (var i = 0; i < 18; i++) {
          var baseAngle = (i / 18) * Math.PI * 2;
          var down = Math.sin(baseAngle) > 0.55;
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
        hairs = [];
        for (var h = 0; h < 160; h++) {
          hairs.push({
            a: Math.random() * Math.PI * 2,
            rf: 0.55 + Math.random() * 0.5,
            len: 6 + Math.random() * 22,
            jit: (Math.random() - 0.5) * 0.9,
            phase: Math.random() * Math.PI * 2
          });
        }
        wisps = [];
        for (var w = 0; w < 60; w++) {
          wisps.push({
            a: Math.random() * Math.PI * 2,
            rf: 0.7 + Math.random() * 0.55,
            len: 16 + Math.random() * 30,
            jit: (Math.random() - 0.5) * 0.7,
            phase: Math.random() * Math.PI * 2
          });
        }
        strands = [];
        for (var s = 0; s < 30; s++) {
          strands.push({
            a: Math.random() * Math.PI * 2,
            rf: 0.5 + Math.random() * 0.5,
            len: 18 + Math.random() * 30,
            bend: (Math.random() - 0.5) * 1.2,
            phase: Math.random() * Math.PI * 2
          });
        }
        books = [];
        for (var b = 0; b < 10; b++) {
          books.push({
            x: Math.random() * W,
            y: Math.random() * H * 0.8,
            w: 20 + Math.random() * 16,
            h: 13 + Math.random() * 10,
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
            w: 12 + Math.random() * 8,
            h: 15 + Math.random() * 9,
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
            r: 0.8 + Math.random() * 1.4,
            vy: 0.12 + Math.random() * 0.25,
            phase: Math.random() * Math.PI * 2
          });
        }
      }

      // Scene state for this frame, derived from sceneT.
      function stateFor(t) {
        var st = {
          light: 1, warm: 0, dark: 0,
          creatureAlpha: 1, massScale: 1, droop: 0, reach: 0,
          breathRate: 0.45, breathAmp: 1, tempoMul: 1, pupilScale: 1,
          saccadeMul: 1, closedCount: 0, orbit: 0, creature: true,
          fallMul: 1, moteMul: 1, bookDrift: 1
        };
        if (scene === 'failure') {
          var pf = Math.min(sceneT / 14, 1);
          st.dark = 0.55 * pf;
          st.light = 1 - 0.6 * pf;
          st.massScale = 1 + 0.3 * pf;
          st.reach = 0.15 * pf;
          st.pupilScale = 1 + 0.4 * pf;
          st.breathRate = 0.45 + 0.35 * pf;
          st.saccadeMul = 1 - 0.4 * pf;
          st.fallMul = 1 + 2 * pf;
        } else if (scene === 'success') {
          var ps = Math.min(sceneT / 12, 1);
          st.creatureAlpha = 1 - ps;
          st.warm = ps;
          st.droop = ps;
          st.breathAmp = 1 - 0.8 * ps;
          st.tempoMul = 1 - 0.7 * ps;
          st.closedCount = Math.floor(ps * (mainEyes.length + mediumEyes.length + massEyes.length + 6));
        } else if (scene === 'secret-ending') {
          st.creature = false;
          st.light = 1.5;
          st.warm = 0.5;
          st.moteMul = 2.2;
          st.bookDrift = 0.15;
        } else if (scene === 'procrastination-loop') {
          st.orbit = 0.05;
          st.saccadeMul = 0.6;
          st.breathRate = 0.55;
        }
        return st;
      }

      p.setup = function () {
        container = p.canvas.parentElement;
        var w = Math.max(container.clientWidth || W, 320);
        var c = p.createCanvas(w, Math.round(w * (H / W)));
        c.elt.style.width = '100%';
        c.elt.style.height = 'auto';
        p.pixelDensity(Math.min(window.devicePixelRatio || 1, 1.5));
        p.frameRate(30);
        p.noStroke();
        buildScene();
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
        var t = p.millis() / 1000;
        var dt = p.deltaTime / 1000;
        sceneT += dt;
        var st = stateFor(t);
        var breath = 0.5 + 0.5 * (0.62 * Math.sin(t * st.breathRate) + 0.38 * Math.sin(t * st.breathRate * 0.47 + 1.3));
        breath = 1 - (1 - breath) * st.breathAmp;
        drawRoomBack(t, st);
        drawBackBooks(t, dt, st);
        if (st.creature) {
          eyeSpots = [];
          p.drawingContext.globalAlpha = st.creatureAlpha;
          p.push();
          if (st.orbit) {
            p.translate(W * CX, H * CY);
            p.rotate(t * st.orbit);
            p.translate(-W * CX, -H * CY);
          }
          if (st.massScale !== 1) {
            p.translate(W * CX, H * CY);
            p.scale(st.massScale, st.massScale);
            p.translate(-W * CX, -H * CY);
          }
          drawTentacles(t, dt, false, st);
          drawMass(t, breath, st);
          drawHairs(t, breath, st);
          drawTentacles(t, dt, true, st);
          drawEyes(t, dt, st);
          p.pop();
          p.drawingContext.globalAlpha = 1;
        }
        drawDeskFront(t, st);
        drawFrontBooks(t, dt, st);
        drawMotes(t, st);
        if (st.warm > 0) {
          p.fill(255, 196, 110, Math.round(26 * st.warm));
          p.ellipse(W * 0.5, H * 0.5, W * 1.2, H * 1.1);
        }
        if (st.dark > 0) {
          p.fill(0, 0, 0, Math.round(110 * st.dark));
          p.rect(0, 0, W, H);
        }
      };

      function drawRoomBack(t, st) {
        p.background(9, 13, 17);
        var pulse = 0.5 + 0.5 * (0.65 * Math.sin(t * 0.28) + 0.35 * Math.sin(t * 0.11 + 2.0));
        var light = Math.min(st.light, 1.6);
        p.fill(178, 208, 212, Math.round((12 + pulse * 5) * light));
        p.ellipse(W * 0.10, H * 0.08, W * 0.62, H * 0.6);
        var wx = W * 0.02, wy = H * 0.02, ww = W * 0.20, wh = H * 0.44;
        p.fill(208, 228, 228, Math.round((62 + pulse * 14) * light));
        p.rect(wx, wy, ww, wh);
        p.fill(24, 36, 42, 70);
        p.rect(wx + ww / 2 - 1, wy, 2, wh);
        p.rect(wx, wy + wh / 2 - 1, ww, 2);
        p.fill(24, 36, 42, 90);
        p.rect(wx - 1, wy - 1, ww + 2, 2);
        p.rect(wx - 1, wy + wh - 1, ww + 2, 2);
        p.rect(wx - 1, wy - 1, 2, wh + 2);
        p.rect(wx + ww - 1, wy - 1, 2, wh + 2);
        for (var s = 0; s < 6; s++) {
          var sy = wy + 6 + s * ((wh * 0.5 - 8) / 6);
          p.fill(30, 44, 50, 120);
          p.rect(wx + 2, sy, ww - 4, 2.5);
        }
        p.fill(30, 44, 50, 100);
        p.rect(wx + ww * 0.72, wy + 4, 1.5, wh * 0.5);
        p.fill(190, 214, 219, Math.round((16 + pulse * 4) * light));
        p.beginShape();
        p.vertex(wx + ww * 0.15, wy + wh * 0.85);
        p.vertex(wx + ww * 0.9, wy + wh * 0.85);
        p.vertex(W * 0.58, H * 0.88);
        p.vertex(W * 0.30, H * 0.88);
        p.endShape(p.CLOSE);
      }

      function drawDeskFront(t, st) {
        var dy = H * 0.88;
        p.fill(38, 26, 18);
        p.rect(0, dy, W, H - dy);
        p.fill(52, 36, 25);
        p.rect(0, dy, W, 3);
        // Chair back, center left.
        var chx = W * 0.20, chw = W * 0.10;
        p.fill(52, 36, 25);
        p.rect(chx - chw / 2, H * 0.60, chw, H * 0.28);
        p.fill(62, 44, 30);
        p.rect(chx - chw / 2 + W * 0.012, H * 0.60, W * 0.010, H * 0.28);
        p.rect(chx + chw / 2 - W * 0.022, H * 0.60, W * 0.010, H * 0.28);
        // Book stacks on the desk.
        drawStack(W * 0.82, dy, 4, 0.10);
        drawStack(W * 0.065, dy, 3, 0.085);
        drawStack(W * 0.46, dy, 2, 0.07);
        drawLamp(t, st);
        drawPencilCup(dy);
        drawDeskPapers(dy);
      }

      function drawStack(x, dy, n, wFrac) {
        var w = W * wFrac;
        var h = H * 0.022;
        for (var i = 0; i < n; i++) {
          var y = dy - (i + 1) * h;
          var tones = [[72, 52, 36], [52, 62, 48], [56, 48, 66], [66, 58, 40]];
          var c = tones[i % 4];
          p.fill(c[0], c[1], c[2]);
          p.rect(x - w / 2 + (i % 2) * W * 0.006, y, w, h - 1);
          p.fill(222, 214, 196);
          p.rect(x - w / 2 + (i % 2) * W * 0.006, y, w * 0.06, h - 1);
        }
      }

      function drawLamp(t, st) {
        var pulse = 0.5 + 0.5 * Math.sin(t * 0.4);
        var flick = (Math.random() - 0.5) * 4;
        var bx = W * 0.035, by = H * 0.885;
        var warm = 1 + st.warm * 1.5;
        p.fill(255, 196, 110, Math.round((14 + pulse * 6 + flick) * warm));
        p.ellipse(bx + W * 0.07, by - H * 0.02, W * 0.22, H * 0.16);
        p.fill(16, 20, 24);
        p.rect(bx + W * 0.02, by - H * 0.11, W * 0.008, H * 0.11);
        p.fill(20, 26, 30);
        p.beginShape();
        p.vertex(bx + W * 0.005, by - H * 0.11);
        p.vertex(bx + W * 0.045, by - H * 0.11);
        p.vertex(bx + W * 0.055, by - H * 0.075);
        p.vertex(bx - W * 0.005, by - H * 0.075);
        p.endShape(p.CLOSE);
        p.fill(22, 28, 32);
        p.ellipse(bx + W * 0.024, by, W * 0.045, H * 0.012);
      }

      function drawPencilCup(dy) {
        var cx = W * 0.62;
        p.fill(32, 42, 48);
        p.rect(cx - W * 0.02, dy - H * 0.055, W * 0.04, H * 0.055);
        p.fill(48, 60, 66);
        p.rect(cx - W * 0.02, dy - H * 0.055, W * 0.04, H * 0.006);
        var cols = [[200, 70, 60], [60, 120, 200], [90, 180, 90], [220, 180, 60]];
        for (var i = 0; i < 4; i++) {
          var px = cx - W * 0.014 + i * W * 0.009;
          p.stroke(cols[i][0], cols[i][1], cols[i][2]);
          p.strokeWeight(1.5);
          p.line(px, dy - H * 0.055, px + (i - 1.5) * W * 0.004, dy - H * 0.085);
        }
        p.noStroke();
      }

      function drawDeskPapers(dy) {
        p.fill(226, 220, 204, 200);
        p.rect(W * 0.42, dy - H * 0.012, W * 0.11, H * 0.012);
        p.rect(W * 0.44, dy - H * 0.026, W * 0.09, H * 0.012);
        p.fill(210, 204, 188, 170);
        p.rect(W * 0.30, dy - H * 0.01, W * 0.07, H * 0.01);
      }

      function drawBookShape(bk, t, dt, st) {
        var w = bk.w * bk.depth;
        var h = bk.h * bk.depth;
        p.push();
        p.translate(bk.x, bk.y);
        p.rotate(bk.angle);
        var tone = bk.tone;
        var c1 = [72 + tone * 30, 52 + tone * 20, 36];
        var c2 = [52, 62 + tone * 20, 48];
        var cover = tone < 0.5 ? c1 : c2;
        p.fill(cover[0], cover[1], cover[2], Math.round(200 * bk.depth + 40));
        p.rect(-w / 2, -h / 2, w, h);
        p.fill(226, 220, 204, Math.round(200 * bk.depth + 40));
        p.rect(w / 2 - w * 0.12, -h / 2, w * 0.12, h);
        if (bk.open) {
          p.fill(226, 220, 204, Math.round(200 * bk.depth + 40));
          p.rect(-w / 2, -h / 2 - h * 0.22, w, h * 0.22);
          p.fill(72, 52, 36, Math.round(160 * bk.depth + 30));
          p.rect(-w * 0.04, -h / 2 - h * 0.22, w * 0.08, h * 0.22);
        }
        p.pop();
      }

      function drawBackBooks(t, dt, st) {
        for (var i = 0; i < books.length; i++) {
          var bk = books[i];
          if (bk.depth < 0.8) stepBook(bk, t, dt, st, i);
        }
        for (var j = 0; j < pages.length; j++) {
          var pg = pages[j];
          if (pg.depth < 0.8) stepPage(pg, t, dt, st);
        }
      }

      function drawFrontBooks(t, dt, st) {
        for (var i = 0; i < books.length; i++) {
          var bk = books[i];
          if (bk.depth >= 0.8) stepBook(bk, t, dt, st, i);
        }
        for (var j = 0; j < pages.length; j++) {
          var pg = pages[j];
          if (pg.depth >= 0.8) stepPage(pg, t, dt, st);
        }
      }

      function stepBook(bk, t, dt, st, idx) {
        if (scene === 'procrastination-loop') {
          bk.orbitA += bk.orbitSpeed * dt;
          bk.x = W * CX + Math.cos(bk.orbitA) * bk.orbitR;
          bk.y = H * CY + Math.sin(bk.orbitA) * bk.orbitR * 0.8;
          bk.angle += bk.spin * 2 * dt;
        } else {
          bk.x += Math.sin(t * 0.3 + bk.phase) * bk.drift * 0.4 * st.bookDrift;
          bk.y += Math.sin(t * 0.22 + bk.phase * 1.7) * 0.18 * st.bookDrift;
          bk.angle += bk.spin * (0.4 + p.noise(bk.phase * 10, t * 0.15)) * dt;
        }
        if (bk.x < -30) bk.x = W + 30; if (bk.x > W + 30) bk.x = -30;
        if (bk.y < -30) bk.y = H * 0.8; if (bk.y > H * 0.85) bk.y = 0;
        drawBookShape(bk, t, dt, st);
      }

      function stepPage(pg, t, dt, st) {
        if (scene === 'procrastination-loop') {
          pg.orbitA += pg.orbitSpeed * dt;
          pg.x = W * CX + Math.cos(pg.orbitA) * pg.orbitR;
          pg.y = H * CY + Math.sin(pg.orbitA) * pg.orbitR * 0.8;
          pg.angle += pg.spin * 2 * dt;
        } else {
          pg.y += pg.vy * st.fallMul;
          pg.x += Math.sin(t * 0.4 + pg.phase) * 0.3;
          pg.angle += pg.spin * dt;
          if (pg.y > H + 10) { pg.y = -10; pg.x = Math.random() * W; }
        }
        p.push();
        p.translate(pg.x, pg.y);
        p.rotate(pg.angle);
        p.fill(226, 220, 204, Math.round(190 * pg.depth + 40));
        p.rect(-pg.w * pg.depth / 2, -pg.h * pg.depth / 2, pg.w * pg.depth, pg.h * pg.depth);
        p.fill(90, 100, 105, Math.round(140 * pg.depth + 30));
        p.rect(-pg.w * pg.depth / 2 + 2, -pg.h * pg.depth / 2 + 3, pg.w * pg.depth - 4, 1.5);
        p.rect(-pg.w * pg.depth / 2 + 2, -pg.h * pg.depth / 2 + 6, pg.w * pg.depth - 4, 1.5);
        p.pop();
      }

      function drawMotes(t, st) {
        p.fill(180, 200, 205, 55);
        for (var i = 0; i < motes.length; i++) {
          var m = motes[i];
          m.y -= m.vy * st.moteMul;
          m.x += (p.noise(m.phase * 7, t * 0.2) - 0.5) * 0.7;
          if (m.y < -4) { m.y = H + 4; m.x = Math.random() * W; }
          p.ellipse(m.x, m.y, m.r * 2, m.r * 2);
        }
      }

      function tentaclePoint(tn, u, t, st) {
        var drift = (p.noise(tn.seed, t * tn.tempo * st.tempoMul * 0.12) - 0.5) * 0.35;
        var curlEase = 0.6 + 0.4 * p.noise(tn.seed + 50, t * tn.curlSpeed * st.tempoMul * 0.25);
        var wob = Math.sin(t * tn.tempo * st.tempoMul + tn.phase + u * 2.4) * W * 0.014 * u;
        var ang = tn.angle + drift + tn.curlBase * curlEase * u * u * tn.curlDir;
        if (st.droop > 0) ang += (Math.PI / 2 - ang) * st.droop * 0.25;
        var cx = W * CX;
        var cy = H * CY;
        var len = tn.len * (1 + st.reach - st.droop * 0.35);
        return {
          x: cx + Math.cos(ang) * len * W * u + Math.cos(ang + Math.PI / 2) * wob,
          y: cy + Math.sin(ang) * len * W * u * 0.9 + Math.sin(ang + Math.PI / 2) * wob
        };
      }

      function drawTentacles(t, dt, front, st) {
        for (var i = 0; i < tentacles.length; i++) {
          if ((i % 2 === 1) !== front) continue;
          var tn = tentacles[i];
          var segs = 36;
          var prev = null;
          for (var j = 0; j <= segs; j++) {
            var u = j / segs;
            var pt = tentaclePoint(tn, u, t, st);
            var rad = Math.max(W * 0.016 * tn.weight * (1 - u * 0.6), 1.8);
            if (j % 4 === 0) {
              p.fill(34, 56, 66, 26);
              p.ellipse(pt.x, pt.y, rad * 4, rad * 4);
            }
            p.fill(32, 48, 60);
            p.ellipse(pt.x, pt.y, rad * 2, rad * 2);
            if (prev && j % 2 === 0) {
              p.fill(84, 112, 122, 90);
              p.ellipse(pt.x - rad * 0.35, pt.y - rad * 0.35, rad * 0.9, rad * 0.9);
            }
            prev = pt;
          }
          if (tn.eyeU !== null) {
            var anchor = tentaclePoint(tn, tn.eyeU, t, st);
            eyeSpots.push({ x: anchor.x, y: anchor.y, r: tn.eyeR, tn: tn });
          }
        }
      }

      function drawMass(t, breath, st) {
        var cx = W * CX;
        var cy = H * CY + Math.sin(t * 0.45 + 0.6) * 2.5;
        var base = W * BASE * (1 + breath * 0.03);
        p.fill(44, 68, 76, Math.round(36 + breath * 10));
        p.ellipse(cx, cy - base * 0.1, base * 3.3 * (1 + breath * 0.04), base * 3.1 * (1 + breath * 0.04));
        p.fill(34, 54, 62, Math.round(30 + breath * 8));
        p.ellipse(cx + base * 0.15, cy + base * 0.2, base * 2.8, base * 2.6);
        p.fill(13, 18, 24);
        p.beginShape();
        for (var a = 0; a < Math.PI * 2; a += 0.12) {
          var n = p.noise(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, t * 0.12 + breath * 0.5);
          var r = base * (0.88 + n * 0.42);
          p.vertex(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.06);
        }
        p.endShape(p.CLOSE);
        p.fill(26, 38, 46);
        p.ellipse(cx, cy + base * 0.1, base * 1.35, base * 1.25);
        p.fill(38, 54, 62, 60);
        p.ellipse(cx - base * 0.1, cy - base * 0.42, base * 0.9, base * 0.55);
        p.fill(48, 66, 74, 42);
        p.ellipse(cx + base * 0.35, cy - base * 0.1, base * 0.55, base * 0.4);
        p.fill(20, 30, 38, 70);
        p.ellipse(cx - base * 0.3, cy + base * 0.45, base * 0.7, base * 0.45);
        p.fill(150, 185, 190, 24);
        p.ellipse(cx - base * 0.62, cy - base * 0.58, base * 0.7, base * 0.36);
        p.fill(150, 185, 190, 16);
        p.ellipse(cx - base * 0.76, cy - base * 0.3, base * 0.45, base * 0.3);
      }

      function drawHairs(t, breath, st) {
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
          var st2 = strands[s];
          var sx = cx + Math.cos(st2.a) * base * st2.rf;
          var sy = cy + Math.sin(st2.a) * base * st2.rf * 1.06;
          var sdir = st2.a + Math.sin(t * 0.4 + st2.phase) * 0.15;
          var ex = sx + Math.cos(sdir + st2.bend * 0.5) * st2.len;
          var ey = sy + Math.sin(sdir + st2.bend * 0.5) * st2.len;
          p.stroke(20, 30, 38, 110);
          p.strokeWeight(1.5);
          p.line(sx, sy, ex, ey);
        }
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

      function drawEyeAt(ex, ey, r, e, dt, st, forceClosed) {
        updateBlink(e, dt);
        updateEyeMotion(e, ex, ey, r, dt, st);
        var open = 1 - (e.blink > 0 ? Math.sin(Math.min(e.blink, 1) * Math.PI) : 0);
        if (forceClosed) open = 0;
        var h = Math.max(r * 0.92 * open, 1);
        var ox = e.ox || 0;
        var oy = e.oy || 0;
        p.fill(232, 226, 204);
        p.ellipse(ex, ey, r * 2, h * 2);
        p.fill(198, 192, 168);
        p.ellipse(ex + ox, ey + oy, r * 1.15, Math.max(h * 1.15, 1));
        p.fill(7, 6, 10);
        p.ellipse(ex + ox * 1.4, ey + oy * 1.4, r * 0.5 * st.pupilScale, Math.max(h * 0.5 * st.pupilScale, 1));
        p.fill(255, 255, 255, 200);
        p.ellipse(ex + ox * 1.4 - r * 0.16, ey + oy * 1.4 - r * 0.18, Math.max(r * 0.18, 1), Math.max(h * 0.18, 1));
      }

      function drawEyes(t, dt, st) {
        var order = 0;
        for (var i = 0; i < mainEyes.length; i++) {
          var me = mainEyes[i];
          drawEyeAt(me.x * W, me.y * H, me.r * W, me, dt, st, order++ < st.closedCount);
        }
        for (var j = 0; j < mediumEyes.length; j++) {
          var de = mediumEyes[j];
          drawEyeAt(de.x * W, de.y * H, de.r * W, de, dt, st, order++ < st.closedCount);
        }
        for (var k = 0; k < massEyes.length; k++) {
          var se = massEyes[k];
          drawEyeAt(se.x * W, se.y * H, se.r * W, se, dt, st, order++ < st.closedCount);
        }
        for (var m = 0; m < eyeSpots.length; m++) {
          var sp = eyeSpots[m];
          drawEyeAt(sp.x, sp.y, sp.r * W, sp.tn, dt, st, order++ < st.closedCount);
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
