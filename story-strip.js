// Live strip of the creature under the HUD, on story segments.
//
// Same pixel base as the title sketch (window.PROC_PIXEL_BASE, 288x288
// RGB grid, base64), cropped to the eyes band and drawn as crisp square
// pixels. The crop window drifts slowly up and down and the light
// breathes, so the creature feels alive behind the text without pulling
// focus from the choices. script.js shows and hides this container per
// segment; this file only draws into it. If p5 or the pixel data is
// missing, the strip stays hidden and the game plays on without it.
(function () {
  var container = document.getElementById('story-strip');
  if (!container) return;
  if (typeof p5 === 'undefined') { container.style.display = 'none'; return; }

  var GRID = 288;
  var W = 600;
  var SH = 56; // art rows in the strip: the eyes band
  var SY0 = 100; // first art row of the band
  var H = Math.round(W * SH / GRID); // 117: square art pixels

  var sketch = function (p) {
    var base = null;
    var baseReady = false;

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
      p.createCanvas(W, H);
      p.pixelDensity(1);
      p.noSmooth();
      p.frameRate(15); // slow drift: cheap on purpose
      p.noStroke();
      try {
        buildBase();
        baseReady = true;
      } catch (err) {
        container.style.display = 'none';
        p.noLoop();
      }
    };

    p.draw = function () {
      // Hidden (title screen, endings) or no base: rest.
      if (!baseReady) return;
      if (container.style.display === 'none') return;
      var t = p.millis() / 1000;
      // Slow vertical drift of the crop window, a few art pixels.
      var sy = SY0 + 5 * Math.sin(t * 0.11);
      sy = Math.max(0, Math.min(GRID - SH, sy));
      p.image(base, 0, 0, W, H, 0, sy, GRID, SH);
      // The light breathes: a slow, shallow dark wash over the strip.
      var breath = 0.5 + 0.5 * Math.sin(t * 0.45);
      p.fill(0, 0, 0, 6 + 10 * breath);
      p.rect(0, 0, W, H);
      drawFlare(sy);
    };

    // Beam flare: when the player just picked a choice that costs
    // Focus, the creature's eyes flash and twin cold beams lance down
    // from them for a little over a second, then fade. script.js
    // stamps window.PROC_FLARE_AT on any Focus-costing choice (and
    // on a failed loop escape). A flare, not a constant beam: the
    // creature's attention landing on the player, then letting go.
    // Eye positions: the two large painted eyes sit at grid row ~111
    // (y 0.385 of the still), x 0.435 and 0.505 of the width.
    function drawFlare(sy) {
      var flareAt = (typeof window !== 'undefined') ? window.PROC_FLARE_AT : 0;
      if (!flareAt) return;
      var age = (Date.now() - flareAt) / 1000;
      if (age < 0 || age >= 1.2) return;
      var fp = 1 - age / 1.2; // 1 at the pick, 0 at the end
      var fa = fp * fp;
      var ey = (111 - sy) / SH * H;
      if (ey < -10 || ey > H + 10) return; // eyes drifted out of the band
      var eyesX = [0.435 * W, 0.505 * W];
      for (var i = 0; i < eyesX.length; i++) {
        var ex = eyesX[i];
        // Beam: a wedge fanning down from the eye, cold teal-white.
        p.fill(150, 205, 215, Math.round(64 * fa));
        p.triangle(ex, ey, ex - 26, H, ex + 26, H);
        // Hot core at the eye itself.
        p.fill(190, 225, 230, Math.round(90 * fa));
        p.ellipse(ex, ey, 30, 20);
      }
    }
  };

  new p5(sketch, container);
})();
