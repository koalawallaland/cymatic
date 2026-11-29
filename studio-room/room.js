/* Studio room: a dependency-free, Hyper-style VTuber studio scene.
 * Usage: const room = mountStudioRoom(canvas, { theme: "bedroom", getLevel });
 *   room.setTheme("bedroom" | "sakura"), room.useMic() -> Promise, room.destroy()
 * getLevel() should return 0..1 (mouth openness); without it the avatar idles and "talks" softly.
 */
(function (root) {
  "use strict";

  var THEMES = { bedroom: "Purple bedroom studio", sakura: "Sakura train track" };

  function hex(ctx, x, y, r, fill, stroke, glow) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 3 * i + Math.PI / 6;
      var px = x + r * Math.cos(a), py = y + r * Math.sin(a);
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = r * 0.9; }
    ctx.fillStyle = fill; ctx.fill();
    ctx.shadowBlur = 0;
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }

  function poly(ctx, pts, fill) {
    ctx.beginPath();
    pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  function rrect(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  function grad(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }

  function mountStudioRoom(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d");
    var theme = opts.theme in THEMES ? opts.theme : "bedroom";
    var getLevel = opts.getLevel || null;
    var micLevel = 0, micCtx = null, micStream = null, analyser = null, buf = null;
    var W = 0, H = 0, raf = 0, t0 = performance.now(), smooth = 0;
    var reduce = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var petals = [];
    for (var i = 0; i < 42; i++) petals.push({ x: Math.random(), y: Math.random(), s: 3 + Math.random() * 5, v: 0.02 + Math.random() * 0.05, p: Math.random() * 6.28 });

    function resize() {
      var dpr = Math.min(root.devicePixelRatio || 1, 2);
      var r = canvas.getBoundingClientRect();
      W = Math.max(280, r.width); H = Math.max(220, r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function level(t) {
      var l = 0;
      if (getLevel) { try { l = +getLevel() || 0; } catch (e) { l = 0; } }
      else if (analyser) {
        analyser.getByteTimeDomainData(buf);
        var sum = 0;
        for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; sum += v * v; }
        l = Math.min(1, Math.sqrt(sum / buf.length) * 5);
      } else if (!reduce) {
        l = Math.max(0, Math.sin(t * 2.1) * Math.sin(t * 0.7)) * 0.35;
      }
      smooth += (l - smooth) * 0.35;
      return smooth;
    }

    /* ---------- shared pieces ---------- */
    function avatar(cx, baseY, s, t, lv) {
      var bob = reduce ? 0 : Math.sin(t * 1.6) * 3 * s;
      var sway = reduce ? 0 : Math.sin(t * 0.9) * 0.03;
      ctx.save();
      ctx.translate(cx, baseY + bob);
      ctx.scale(s, s);
      ctx.rotate(sway);
      // shadow (not bobbing)
      ctx.save(); ctx.rotate(-sway); ctx.translate(0, -bob / s);
      ctx.fillStyle = "rgba(20,8,40,.28)";
      ctx.beginPath(); ctx.ellipse(0, 4, 46, 9, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      // legs
      rrect(ctx, -22, -34, 16, 36, 7, "#efe4f7");
      rrect(ctx, 6, -34, 16, 36, 7, "#efe4f7");
      rrect(ctx, -26, -6, 24, 11, 5, "#ff9fcf");
      rrect(ctx, 2, -6, 24, 11, 5, "#ff9fcf");
      // body (hoodie)
      rrect(ctx, -34, -104, 68, 76, 26, "#ffc2e2");
      rrect(ctx, -34, -64, 68, 16, 8, "#ffffff55");
      ctx.fillStyle = "#ff7fbd"; // heart
      ctx.beginPath();
      ctx.moveTo(0, -62); ctx.bezierCurveTo(-18, -80, -8, -92, 0, -80); ctx.bezierCurveTo(8, -92, 18, -80, 0, -62); ctx.fill();
      // arms (wave a little)
      var wave = reduce ? 0 : Math.sin(t * 3) * 0.25;
      ctx.save(); ctx.translate(34, -92); ctx.rotate(-0.5 + wave);
      rrect(ctx, -6, 0, 14, 40, 7, "#ffc2e2"); ctx.restore();
      ctx.save(); ctx.translate(-34, -92); ctx.rotate(0.35);
      rrect(ctx, -8, 0, 14, 40, 7, "#ffc2e2"); ctx.restore();
      // ears
      ctx.fillStyle = "#cfc2e6";
      ctx.beginPath(); ctx.arc(-44, -150, 22, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(44, -150, 22, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#ffb3d9";
      ctx.beginPath(); ctx.arc(-44, -150, 12, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(44, -150, 12, 0, 6.29); ctx.fill();
      // head
      ctx.fillStyle = "#dcd0ee";
      ctx.beginPath(); ctx.ellipse(0, -138, 50, 44, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#4a3a63"; // nose
      ctx.beginPath(); ctx.ellipse(0, -140, 11, 8, 0, 0, 6.29); ctx.fill();
      // eyes with blink
      var blink = !reduce && (Math.sin(t * 0.8) > 0.985 || (t % 4 < 0.12));
      ctx.fillStyle = "#2b2140";
      if (blink) { ctx.fillRect(-27, -146, 14, 3); ctx.fillRect(13, -146, 14, 3); }
      else {
        ctx.beginPath(); ctx.ellipse(-20, -146, 6, 8, 0, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.ellipse(20, -146, 6, 8, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(-18, -149, 2.2, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.arc(22, -149, 2.2, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = "#ff9fc8aa"; // cheeks
      ctx.beginPath(); ctx.ellipse(-34, -130, 8, 5, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(34, -130, 8, 5, 0, 0, 6.29); ctx.fill();
      // mouth follows level
      var mo = 2 + lv * 12;
      ctx.fillStyle = "#6b2d57";
      ctx.beginPath(); ctx.ellipse(0, -124, 7 + lv * 3, mo, 0, 0, 6.29); ctx.fill();
      // headphones
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(0, -142, 52, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      rrect(ctx, -62, -150, 16, 30, 7, "#ffffff");
      rrect(ctx, 46, -150, 16, 30, 7, "#ffffff");
      rrect(ctx, -58, -146, 8, 22, 4, "#ff8fc8");
      rrect(ctx, 50, -146, 8, 22, 4, "#ff8fc8");
      ctx.restore();
    }

    function petalsLayer(t, color) {
      for (var i = 0; i < petals.length; i++) {
        var p = petals[i];
        if (!reduce) { p.y += p.v * 0.016; p.x += Math.sin(t + p.p) * 0.0004; }
        if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
        ctx.save();
        ctx.translate(p.x * W, p.y * H);
        ctx.rotate(t * 0.6 + p.p);
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, 6.29); ctx.fill();
        ctx.restore();
      }
    }

    /* ---------- theme: purple bedroom studio ---------- */
    function drawBedroom(t, lv) {
      var x0 = W * 0.2, x1 = W * 0.8, y0 = H * 0.14, y1 = H * 0.66;
      var bw = x1 - x0, bh = y1 - y0;
      // walls, floor, ceiling
      poly(ctx, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], grad(ctx, 0, y0, 0, y1, [[0, "#6b3fb8"], [1, "#4a2a8a"]]));
      poly(ctx, [[0, 0], [x0, y0], [x0, y1], [0, H]], grad(ctx, 0, 0, x0, 0, [[0, "#3a2070"], [1, "#573196"]]));
      poly(ctx, [[W, 0], [x1, y0], [x1, y1], [W, H]], grad(ctx, W, 0, x1, 0, [[0, "#3a2070"], [1, "#573196"]]));
      poly(ctx, [[0, 0], [W, 0], [x1, y0], [x0, y0]], "#2a1752");
      poly(ctx, [[0, H], [W, H], [x1, y1], [x0, y1]], grad(ctx, 0, y1, 0, H, [[0, "#c8a9ee"], [1, "#e6d4fa"]]));
      // floor boards
      ctx.strokeStyle = "#ffffff22"; ctx.lineWidth = 1;
      for (var i = 1; i < 8; i++) {
        var fx = x0 + bw * i / 8, bx = W * i / 8;
        ctx.beginPath(); ctx.moveTo(fx, y1); ctx.lineTo(bx - W * 0.0, H); ctx.stroke();
      }
      // ceiling neon strip
      var pulse = 0.75 + 0.25 * Math.sin(t * 2);
      ctx.save();
      ctx.shadowColor = "#ff2e9a"; ctx.shadowBlur = 22 * pulse;
      ctx.fillStyle = "#ff4fae"; ctx.fillRect(x0, y0 - 2, bw, 4);
      ctx.restore();
      ctx.strokeStyle = "#ff4fae88"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(0, 0); ctx.moveTo(x1, y0); ctx.lineTo(W, 0); ctx.stroke();
      // hex wall lights (cluster, cycle hue with voice level)
      var hr = bh * 0.07, hcx = x0 + bw * 0.74, hcy = y0 + bh * 0.3;
      var cells = [[0, 0], [1, 0], [-0.5, 0.87], [0.5, 0.87], [1.5, 0.87], [0, 1.74], [1, 1.74]];
      cells.forEach(function (c, k) {
        var hue = (t * 30 + k * 40 + lv * 120) % 360;
        var on = 0.55 + 0.45 * Math.sin(t * 1.4 + k) + lv * 0.4;
        hex(ctx, hcx + c[0] * hr * 1.82, hcy + c[1] * hr * 1.82, hr, "hsla(" + hue + ",90%," + (55 + on * 20) + "%,0.92)", "#fff4", "hsl(" + hue + ",95%,65%)");
      });
      // bookshelf
      var sx = x0 + bw * 0.06, sy = y0 + bh * 0.2, sw = bw * 0.36;
      rrect(ctx, sx, sy, sw, 5, 2, "#f4ecff");
      rrect(ctx, sx, sy + bh * 0.16, sw, 5, 2, "#f4ecff");
      var cols = ["#ff8fc8", "#81d8d0", "#ffd36e", "#c9a6ff", "#ff9a9a", "#a5d6ff"];
      for (var b = 0; b < 12; b++) {
        var bhh = bh * (0.09 + (b % 3) * 0.015);
        ctx.fillStyle = cols[b % cols.length];
        ctx.fillRect(sx + 6 + b * (sw - 12) / 12, sy - bhh, (sw - 12) / 12 - 2, bhh);
      }
      // globe
      ctx.fillStyle = "#4aa3d8"; ctx.beginPath(); ctx.arc(sx + sw * 0.82, sy + bh * 0.16 - 12, 11, 0, 6.29); ctx.fill();
      // desk + monitor
      var dy = y1 - bh * 0.22, dx = x0 + bw * 0.04, dw = bw * 0.5;
      rrect(ctx, dx, dy, dw, 7, 3, "#f4ecff");
      ctx.fillStyle = "#e5d8f6"; ctx.fillRect(dx + 8, dy + 7, 6, y1 - dy - 7); ctx.fillRect(dx + dw - 14, dy + 7, 6, y1 - dy - 7);
      var mw = dw * 0.5, mh = bh * 0.2, mx = dx + dw * 0.22, my = dy - mh - 8;
      rrect(ctx, mx, my, mw, mh, 5, "#1a1030");
      ctx.save(); ctx.beginPath(); ctx.rect(mx + 3, my + 3, mw - 6, mh - 6); ctx.clip();
      ctx.fillStyle = grad(ctx, mx, my, mx + mw, my + mh, [[0, "#ff8fc8"], [1, "#8f6bff"]]);
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeStyle = "#fff9"; ctx.lineWidth = 2; ctx.beginPath();
      for (var w = 0; w <= 40; w++) {
        var wx = mx + 6 + (mw - 12) * w / 40, wy = my + mh / 2 + Math.sin(w * 0.7 + t * 6) * (4 + lv * mh * 0.3);
        w ? ctx.lineTo(wx, wy) : ctx.moveTo(wx, wy);
      }
      ctx.stroke(); ctx.restore();
      rrect(ctx, mx + mw / 2 - 4, my + mh, 8, 8, 2, "#d9c8f2");
      rrect(ctx, mx + mw * 0.1, dy - 6, mw * 0.8, 6, 3, "#fff"); // keyboard
      // bed
      var bx0 = x0 + bw * 0.62, by0 = y1 - bh * 0.13;
      rrect(ctx, bx0, by0, bw * 0.36, bh * 0.13, 5, "#7b4fd1");
      rrect(ctx, bx0 + 6, by0 - 9, bw * 0.12, 14, 7, "#ffd6ec");
      rrect(ctx, bx0, by0 - 2, bw * 0.36, 8, 4, "#a67cf0");
      // avatar
      avatar(W / 2, y1 + (H - y1) * 0.55, Math.min(W, H) / 400 * 0.95, t, lv);
      // sparkles
      for (var s = 0; s < 6; s++) {
        var sa = t * 0.5 + s * 1.05;
        ctx.fillStyle = "rgba(255,255,255," + (0.35 + 0.35 * Math.sin(sa * 3)) + ")";
        ctx.beginPath(); ctx.arc(x0 + bw * ((s * 0.19 + 0.1) % 1), y0 + bh * (0.15 + 0.5 * ((s * 0.37) % 1)) + Math.sin(sa) * 6, 2, 0, 6.29); ctx.fill();
      }
    }

    /* ---------- theme: sakura train track ---------- */
    function drawSakura(t, lv) {
      var vpx = W / 2, vpy = H * 0.42;
      ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, "#f3c6e4"], [0.5, "#e9cdf3"], [1, "#b99ad3"]]);
      ctx.fillRect(0, 0, W, H);
      // haze at horizon
      ctx.fillStyle = grad(ctx, 0, vpy - 60, 0, vpy + 60, [[0, "#fff0"], [0.5, "#fff8"], [1, "#fff0"]]);
      ctx.fillRect(0, vpy - 60, W, 120);
      // far trees
      for (var i = 0; i < 14; i++) {
        var side = i % 2 ? 1 : -1, d = (i >> 1) / 7;
        var tx = vpx + side * (W * 0.08 + d * W * 0.5), ty = vpy + d * H * 0.05;
        var sc = 0.4 + d * 1.4;
        ctx.fillStyle = "rgba(120,80,110," + (0.35 + d * 0.5) + ")";
        ctx.fillRect(tx - 3 * sc, ty - 40 * sc, 6 * sc, 60 * sc);
        for (var k = 0; k < 5; k++) {
          ctx.fillStyle = "rgba(255," + (170 + k * 12) + ",215," + (0.6 + d * 0.3) + ")";
          ctx.beginPath(); ctx.arc(tx + (k - 2) * 18 * sc, ty - 56 * sc - Math.abs(k - 2) * -6 * sc, (30 - Math.abs(k - 2) * 4) * sc, 0, 6.29); ctx.fill();
        }
      }
      // ground / gravel
      poly(ctx, [[0, H], [W, H], [W, vpy + H * 0.04], [0, vpy + H * 0.04]], grad(ctx, 0, vpy, 0, H, [[0, "#b7a0c2"], [1, "#8c7399"]]));
      // rail bed
      var bedTop = W * 0.03, bedBot = W * 0.62;
      poly(ctx, [[vpx - bedTop, vpy + H * 0.04], [vpx + bedTop, vpy + H * 0.04], [vpx + bedBot / 2, H], [vpx - bedBot / 2, H]], "#6e5a79");
      // sleepers (perspective spacing)
      var yTop = vpy + H * 0.04;
      for (var n = 0; n < 22; n++) {
        var u = Math.pow((n + ((t * 0.0) % 1)) / 22, 2.1);
        var yy = yTop + u * (H - yTop), half = bedTop + u * (bedBot / 2 - bedTop);
        ctx.fillStyle = "#4e3d57";
        ctx.fillRect(vpx - half * 1.05, yy, half * 2.1, 2 + u * 9);
      }
      // rails
      ctx.strokeStyle = "#d9cfe4"; ctx.lineWidth = 3;
      [-0.28, 0.28].forEach(function (o) {
        ctx.beginPath(); ctx.moveTo(vpx + o * bedTop * 2, yTop); ctx.lineTo(vpx + o * bedBot, H); ctx.stroke();
      });
      // foreground trees framing the shot
      [-1, 1].forEach(function (side) {
        var fx = vpx + side * W * 0.46;
        ctx.fillStyle = "#4a3548"; ctx.fillRect(fx - 14, H * 0.1, 28, H);
        for (var k = 0; k < 7; k++) {
          ctx.fillStyle = "rgba(255," + (165 + k * 10) + ",210,.85)";
          ctx.beginPath(); ctx.arc(fx - side * (k % 3) * 38 - side * 20, H * 0.08 + k * 26, 58 - k * 3, 0, 6.29); ctx.fill();
        }
      });
      // station sign
      rrect(ctx, vpx - 44, H * 0.2, 88, 40, 6, "#ffffffcc");
      ctx.fillStyle = "#b0508a"; ctx.font = "700 " + Math.round(H * 0.035) + "px 'Zen Maru Gothic', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("こうら", vpx, H * 0.2 + 26);
      // avatar
      avatar(W / 2, H * 0.93, Math.min(W, H) / 400 * 1.0, t, lv);
      petalsLayer(t, "rgba(255,190,225,.85)");
    }

    /* ---------- loop ---------- */
    function frame(now) {
      var t = (now - t0) / 1000;
      var lv = level(t);
      ctx.clearRect(0, 0, W, H);
      if (theme === "sakura") drawSakura(t, lv); else drawBedroom(t, lv);
      raf = root.requestAnimationFrame(frame);
    }

    function useMic() {
      if (analyser) return Promise.resolve(true);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error("no mic API"));
      return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        micStream = stream;
        micCtx = new (root.AudioContext || root.webkitAudioContext)();
        var src = micCtx.createMediaStreamSource(stream);
        analyser = micCtx.createAnalyser(); analyser.fftSize = 512;
        buf = new Uint8Array(analyser.fftSize);
        src.connect(analyser);
        return true;
      });
    }

    function stopMic() {
      if (micStream) micStream.getTracks().forEach(function (tr) { tr.stop(); });
      if (micCtx) micCtx.close();
      micStream = micCtx = analyser = null;
    }

    var ro = root.ResizeObserver ? new root.ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas); else root.addEventListener("resize", resize);
    resize();
    raf = root.requestAnimationFrame(frame);

    return {
      themes: THEMES,
      setTheme: function (n) { if (n in THEMES) theme = n; },
      getTheme: function () { return theme; },
      useMic: useMic,
      stopMic: stopMic,
      destroy: function () { root.cancelAnimationFrame(raf); stopMic(); if (ro) ro.disconnect(); else root.removeEventListener("resize", resize); }
    };
  }

  root.mountStudioRoom = mountStudioRoom;
})(window);
