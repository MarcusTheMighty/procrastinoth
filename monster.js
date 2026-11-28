// Procrastinoth title animation — p5.js 1.9.0, instance mode.
// A procedural version of Marcus's own monster: a massive dark eldritch
// entity looming over the desk. Near-black dark teal mass with a smoky,
// fibrous, hair-like texture; two large prominent eyes close together
// near the center, staring straight at the viewer, their pupils tracking
// the cursor; dozens of smaller eyes scattered across the mass and along
// the tentacles, blinking at random intervals; long thin dark tentacles
// radiating outward in all directions, slowly waving with spiral curls
// at the tips; cold pale light from the upper left; drifting dust motes.
// It mounts in #monster-sketch on the title screen (intro1) only.
// If p5.js fails to load (for example offline), this file does nothing
// and the static title image already in the HTML stays visible.
(function () {
  var container = document.getElementById('monster-sketch');
  var fallback = document.getElementById('monster-fallback');
  if (!container) return;
  if (typeof p5 === 'undefined') return; // offline: keep the static image

  var sketch = function (p) {
    var W = 600;
    var H = 450;
    var CX = 0.5;
    var CY = 0.46;
    var BASE = 0.30; // mass radius as a fraction of width
    var mainEyes = [];
    var massEyes = [];
    var tentacles = [];
    var hairs = [];
    var wisps = [];
    var motes = [];
    var tentacleEyeSpots = [];

    function buildScene() {
      // Two large prominent eyes, close together near the center of the mass.
      mainEyes = [
        { x: 0.455, y: 0.44, r: 0.072, track: 0.10, nextBlink: 2.0, blink: 0 },
        { x: 0.555, y: 0.44, r: 0.068, track: 0.10, nextBlink: 3.5, blink: 0 }
      ];
      // Smaller eyes scattered across the mass, kept clear of the two large ones.
      massEyes = [];
      var tries = 0;
      while (massEyes.length < 22 && tries < 300) {
        tries++;
        var a = Math.random() * Math.PI * 2;
        var rf = 0.15 + Math.random() * 0.8;
        var ex = CX + Math.cos(a) * BASE * rf;
        var ey = CY + Math.sin(a) * BASE * rf * 0.92;
        var clear = true;
        for (var m = 0; m < mainEyes.length; m++) {
          var dx = ex - mainEyes[m].x;
          var dy = (ey - mainEyes[m].y) * (W / H);
          if (Math.sqrt(dx * dx + dy * dy) < 0.10) { clear = false; break; }
        }
        if (!clear) continue;
        massEyes.push({
          x: ex, y: ey,
          r: 0.012 + Math.random() * 0.018,
          track: 0.05,
          nextBlink: Math.random() * 5,
          blink: 0
        });
      }
      // Long thin tentacles radiating outward in all directions, with
      // spiral curls at the tips. Eight of them carry a small eye.
      tentacles = [];
      var eyeSlots = [1, 3, 4, 6, 8, 9, 11, 13];
      for (var i = 0; i < 14; i++) {
        var hasEye = eyeSlots.indexOf(i) !== -1;
        tentacles.push({
          angle: (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
          len: 0.30 + Math.random() * 0.25,
          speed: 0.5 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          curl: 0.6 + Math.random() * 0.8,
          curlDir: Math.random() < 0.5 ? -1 : 1,
          eyeU: hasEye ? 0.5 + Math.random() * 0.3 : null,
          eyeR: hasEye ? 0.014 + Math.random() * 0.012 : 0,
          nextBlink: Math.random() * 5,
          blink: 0
        });
      }
      // Fibrous hair texture over the mass: short strands radiating outward.
      hairs = [];
      for (var h = 0; h < 130; h++) {
        var ha = Math.random() * Math.PI * 2;
        var hrf = 0.5 + Math.random() * 0.52;
        hairs.push({
          a: ha, rf: hrf,
          len: 5 + Math.random() * 11,
          jit: (Math.random() - 0.5) * 0.6,
          phase: Math.random() * Math.PI * 2
        });
      }
      // Longer smoky wisps at the mass edge.
      wisps = [];
      for (var w = 0; w < 40; w++) {
        var wa = Math.random() * Math.PI * 2;
        wisps.push({
          a: wa, rf: 0.9 + Math.random() * 0.25,
          len: 20 + Math.random() * 25,
          jit: (Math.random() - 0.5) * 0.8,
          phase: Math.random() * Math.PI * 2
        });
      }
      motes = [];
      for (var i = 0; i < 50; i++) {
        motes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1 + Math.random() * 2,
          vy: 0.15 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    p.setup = function () {
      try {
        var w = container.clientWidth || 600;
        W = w;
        H = Math.round(w * 0.75);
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
      p.background(8, 12, 16);
      drawColdGlow(t);
      drawMotes(t);
      drawTentacles(t, dt);
      drawMass(t);
      drawHairs(t);
      drawEyes(t, dt);
    };

    p.windowResized = function () {
      var w = container.clientWidth || W;
      if (w === W) return;
      W = w;
      H = Math.round(w * 0.75);
      p.resizeCanvas(W, H);
      buildScene();
    };

    // Faint cold light from the upper left, slowly breathing.
    function drawColdGlow(t) {
      var pulse = 0.5 + 0.5 * Math.sin(t * 0.3);
      p.fill(170, 205, 210, 10 + pulse * 6);
      p.ellipse(W * 0.10, H * 0.08, W * 0.55, H * 0.55);
      p.fill(150, 190, 200, 8 + pulse * 4);
      p.ellipse(W * 0.16, H * 0.14, W * 0.35, H * 0.35);
    }

    function drawMotes(t) {
      p.fill(180, 200, 205, 55);
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.y -= m.vy;
        m.x += Math.sin(t * 0.4 + m.phase) * 0.15;
        if (m.y < -4) { m.y = H + 4; m.x = Math.random() * W; }
        p.ellipse(m.x, m.y, m.r * 2, m.r * 2);
      }
    }

    // Position of a point along a tentacle at fraction u (0 = root, 1 = tip).
    function tentaclePoint(tn, u, t) {
      var wob = Math.sin(t * tn.speed + tn.phase + u * 2.4) * W * 0.02 * u;
      var ang = tn.angle + Math.sin(t * 0.5 + tn.phase) * 0.08
        + tn.curl * u * u * tn.curlDir;
      var cx = W * CX;
      var cy = H * CY;
      return {
        x: cx + Math.cos(ang) * tn.len * W * u + Math.cos(ang + Math.PI / 2) * wob,
        y: cy + Math.sin(ang) * tn.len * W * u * 0.9 + Math.sin(ang + Math.PI / 2) * wob
      };
    }

    function drawTentacles(t, dt) {
      tentacleEyeSpots = [];
      for (var i = 0; i < tentacles.length; i++) {
        var tn = tentacles[i];
        var segs = 16;
        for (var j = 0; j <= segs; j++) {
          var u = j / segs;
          var pt = tentaclePoint(tn, u, t);
          var rad = Math.max(W * 0.010 * (1 - u * 0.8), 1.2);
          p.fill(18, 26, 34);
          p.ellipse(pt.x, pt.y, rad * 2, rad * 2);
        }
        if (tn.eyeU !== null) {
          var anchor = tentaclePoint(tn, tn.eyeU, t);
          tentacleEyeSpots.push({ x: anchor.x, y: anchor.y, r: tn.eyeR, tn: tn });
        }
      }
    }

    function drawMass(t) {
      var cx = W * CX;
      var cy = H * CY;
      var base = W * BASE;
      // Outer glow, dark teal.
      p.fill(46, 70, 78, 30);
      p.ellipse(cx, cy, base * 2.7, base * 2.3);
      // Wobbling near-black teal body.
      p.fill(13, 18, 24);
      p.beginShape();
      for (var a = 0; a < Math.PI * 2; a += 0.15) {
        var n = p.noise(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, t * 0.12);
        var r = base * (0.92 + n * 0.22);
        p.vertex(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.92);
      }
      p.endShape(p.CLOSE);
      // Inner shading.
      p.fill(28, 40, 48);
      p.ellipse(cx, cy + base * 0.08, base * 1.3, base * 1.1);
      // Cold rim light on the upper-left edge of the mass.
      p.fill(150, 185, 190, 26);
      p.ellipse(cx - base * 0.62, cy - base * 0.55, base * 0.7, base * 0.35);
      p.fill(150, 185, 190, 18);
      p.ellipse(cx - base * 0.75, cy - base * 0.30, base * 0.45, base * 0.3);
    }

    // Smoky, fibrous, hair-like texture over the mass.
    function drawHairs(t) {
      var cx = W * CX;
      var cy = H * CY;
      var base = W * BASE;
      for (var i = 0; i < hairs.length; i++) {
        var hr = hairs[i];
        var bx = cx + Math.cos(hr.a) * base * hr.rf;
        var by = cy + Math.sin(hr.a) * base * hr.rf * 0.92;
        var dir = hr.a + hr.jit + Math.sin(t * 0.8 + hr.phase) * 0.15;
        p.stroke(70, 95, 105, 70);
        p.strokeWeight(1);
        p.line(bx, by, bx + Math.cos(dir) * hr.len, by + Math.sin(dir) * hr.len);
      }
      for (var w = 0; w < wisps.length; w++) {
        var wp = wisps[w];
        var wx = cx + Math.cos(wp.a) * base * wp.rf;
        var wy = cy + Math.sin(wp.a) * base * wp.rf * 0.92;
        var wdir = wp.a + wp.jit + Math.sin(t * 0.5 + wp.phase) * 0.2;
        p.stroke(90, 120, 130, 30);
        p.strokeWeight(1);
        p.line(wx, wy, wx + Math.cos(wdir) * wp.len, wy + Math.sin(wdir) * wp.len);
      }
      p.noStroke();
    }

    function updateBlink(e, dt) {
      e.nextBlink -= dt;
      if (e.nextBlink <= 0) {
        e.blink = 0.0001;
        e.nextBlink = 2 + Math.random() * 4;
      }
      if (e.blink > 0) {
        e.blink += dt / 0.18;
        if (e.blink >= 1) e.blink = 0;
      }
    }

    function drawEyeAt(ex, ey, r, e, dt) {
      updateBlink(e, dt);
      var open = 1 - (e.blink > 0 ? Math.sin(Math.min(e.blink, 1) * Math.PI) : 0);
      var h = Math.max(r * 0.9 * open, 1);
      var mx = p.mouseX;
      var my = p.mouseY;
      var mouseIn = mx >= 0 && mx <= W && my >= 0 && my <= H;
      var ox = 0;
      var oy = 0;
      if (mouseIn) {
        var k = e.track || 0.05;
        ox = p.constrain((mx - ex) * k, -r * 0.28, r * 0.28);
        oy = p.constrain((my - ey) * k, -r * 0.28, r * 0.28);
      }
      p.fill(235, 228, 200); // pale yellow-white sclera
      p.ellipse(ex, ey, r * 2, h * 2);
      p.fill(178, 182, 120); // muted yellow iris
      p.ellipse(ex + ox, ey + oy, r * 1.05, Math.max(h * 1.05, 1));
      p.fill(8, 7, 10); // dark pupil
      p.ellipse(ex + ox * 1.4, ey + oy * 1.4, r * 0.55, Math.max(h * 0.55, 1));
    }

    function drawEyes(t, dt) {
      for (var i = 0; i < mainEyes.length; i++) {
        var me = mainEyes[i];
        drawEyeAt(me.x * W, me.y * H, me.r * W, me, dt);
      }
      for (var j = 0; j < massEyes.length; j++) {
        var se = massEyes[j];
        drawEyeAt(se.x * W, se.y * H, se.r * W, se, dt);
      }
      for (var k = 0; k < tentacleEyeSpots.length; k++) {
        var sp = tentacleEyeSpots[k];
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
