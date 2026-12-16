/* Banner de "Mi Ayre Lab": el título se escribe a mano, de izquierda a derecha crecen plantas
   medicinales (menta, sábila, manzanilla, romero, caléndula, eucalipto) y al llegar al borde derecho
   aparece un vaso de precipitado con una ramita de menta.
   Uso: window.montarBanner(elemento). Click en el banner = repetir la animación. */
(function(){
  'use strict';

  /* ===== AJUSTES FÁCILES ===== */
  var TEXTO  = 'Mi Ayre Lab';                               /* ← el texto que se escribe */
  var FUENTE = '700 {s}px Fraunces, Georgia, serif';        /* ← tipografía del título */
  var COLOR_TEXTO = '#05270B';
  var ORDEN = ['menta', 'sabila', 'manzanilla', 'romero', 'calendula', 'eucalipto']; /* ← orden de las plantas */

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- utilidades ---------- */
  function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
  function outCubic(t){ var u = 1 - t; return 1 - u * u * u; }
  function outBack(t){ var c1 = 1.4, c3 = c1 + 1, u = t - 1; return 1 + c3 * u * u * u + c1 * u * u; }
  function lerp(a, b, t){ return a + (b - a) * t; }
  function rnd(seed, k){
    var t = (seed * 374761393 + k * 668265263) >>> 0;
    t = ((t ^ (t >>> 13)) * 1274126177) >>> 0;
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  }
  function bez(a, c, b, u){ var v = 1 - u; return v * v * a + 2 * v * u * c + u * u * b; }
  function dbez(a, c, b, u){ return 2 * ((1 - u) * (c - a) + u * (b - c)); }

  /* ---------- hojas (formas unitarias: largo 1, ancho ±0.5 · ratio) ---------- */
  function hojaPath(serrada, N){
    var p = new Path2D(), top = [], bot = [], k, t, hw;
    for (k = 0; k <= N; k++){
      t = k / N;
      hw = 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.9);
      if (serrada && k > 1 && k < N) hw *= (k % 2 ? 1.07 : 0.97);
      top.push([t, -hw]); bot.push([t, hw]);
    }
    p.moveTo(0, 0);
    for (k = 1; k <= N; k++) p.lineTo(top[k][0], top[k][1]);
    for (k = N; k >= 0; k--) p.lineTo(bot[k][0], bot[k][1]);
    p.closePath();
    return p;
  }
  function hojaMitad(N){
    var p = new Path2D(), k, t, hw;
    p.moveTo(0, 0);
    for (k = 0; k <= N; k++){ t = k / N; hw = 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.9); p.lineTo(t, hw); }
    p.lineTo(0, 0); p.closePath();
    return p;
  }
  var L_SERR = hojaPath(true, 18), L_LISA = hojaPath(false, 14), L_SOMBRA = hojaMitad(14);
  var L_VENAS = new Path2D();
  (function(){
    L_VENAS.moveTo(0.02, 0); L_VENAS.lineTo(0.9, 0);
    for (var k = 2; k <= 8; k += 2){
      var t = k / 10, a = 0.3 * Math.sin(Math.PI * t) * 0.9;
      L_VENAS.moveTo(t, 0); L_VENAS.lineTo(t + 0.13, -a); L_VENAS.moveTo(t, 0); L_VENAS.lineTo(t + 0.13, a);
    }
  })();

  var gradCache = {};
  function grad(ctx, c0, c1){
    var k = c0 + c1;
    if (!gradCache[k]){ var g = ctx.createLinearGradient(0, 0, 1, 0); g.addColorStop(0, c0); g.addColorStop(1, c1); gradCache[k] = g; }
    return gradCache[k];
  }
  /* una hoja con degradado base→punta, mitad en sombra y nervaduras */
  function hoja(ctx, x, y, ang, len, ratio, c0, c1, opt){
    if (len < 0.5) return;
    opt = opt || {};
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(len, len * ratio);
    ctx.fillStyle = grad(ctx, c0, c1); ctx.fill(opt.serrada ? L_SERR : L_LISA);
    ctx.fillStyle = 'rgba(5,39,11,.13)'; ctx.fill(L_SOMBRA);
    if (opt.venas !== false){
      ctx.lineWidth = 0.9 / (len * ratio); ctx.strokeStyle = 'rgba(5,39,11,.32)'; ctx.stroke(L_VENAS);
    }
    ctx.restore();
  }

  /* tallo con grosor que se afina, dibujado hasta p (0..1) */
  function tallo(ctx, a, cpt, b, p, w0, w1, col){
    var N = 16, i, u0, u1;
    ctx.lineCap = 'round'; ctx.strokeStyle = col;
    for (i = 0; i < N; i++){
      u0 = i / N * p; u1 = (i + 1) / N * p;
      ctx.lineWidth = lerp(w0, w1, i / N);
      ctx.beginPath();
      ctx.moveTo(bez(a[0], cpt[0], b[0], u0), bez(a[1], cpt[1], b[1], u0));
      ctx.lineTo(bez(a[0], cpt[0], b[0], u1), bez(a[1], cpt[1], b[1], u1));
      ctx.stroke();
    }
  }
  function pt(a, c, b, u){ return [bez(a[0], c[0], b[0], u), bez(a[1], c[1], b[1], u)]; }
  function tan(a, c, b, u){ return Math.atan2(dbez(a[1], c[1], b[1], u), dbez(a[0], c[0], b[0], u)); }

  /* ---------- plantas (origen en la base; la altura crece hacia -y) ---------- */
  var PLANTAS = {};

  PLANTAS.menta = function(ctx, h, p, u){
    var a = [0, 0], c = [-7 * u, -h * 0.5], b = [5 * u, -h];
    tallo(ctx, a, c, b, p, 3.2 * u, 1.6 * u, '#3f7a2e');
    var n = 7, j, f, lp, q, ang, len;
    for (j = 0; j < n; j++){
      f = 0.18 + j * 0.125; lp = outBack(clamp((p - f) / 0.22, 0, 1)); if (lp <= 0) continue;
      q = pt(a, c, b, f); ang = tan(a, c, b, f); len = h * (0.25 - j * 0.02) * lp;
      hoja(ctx, q[0], q[1], ang - 1.05, len, 0.62, '#3c7a2a', '#7db443', { serrada: true });
      hoja(ctx, q[0], q[1], ang + 1.05, len * 0.96, 0.62, '#3f802c', '#86bc4a', { serrada: true });
    }
    var tp = outBack(clamp((p - 0.9) / 0.1, 0, 1));
    if (tp > 0){
      q = pt(a, c, b, 1); ang = tan(a, c, b, 1);
      hoja(ctx, q[0], q[1], ang - 0.5, h * 0.12 * tp, 0.6, '#5a9a38', '#9ccb5c', { serrada: true, venas: false });
      hoja(ctx, q[0], q[1], ang + 0.5, h * 0.12 * tp, 0.6, '#5a9a38', '#9ccb5c', { serrada: true, venas: false });
      hoja(ctx, q[0], q[1], ang, h * 0.14 * tp, 0.5, '#6aa840', '#a9d368', { serrada: true, venas: false });
    }
  };

  PLANTAS.sabila = function(ctx, h, p, u){
    var n = 9, i, ang, lp, len, w, k, N = 18, t, cx, cy, tx, ty, nx, ny, dx, dy, d, hw, pts = [];
    var orden = [4, 3, 5, 2, 6, 1, 7, 0, 8];
    for (var oi = 0; oi < n; oi++){
      i = orden[oi];
      ang = -Math.PI / 2 + (i - 4) * 0.34 + (rnd(7, i) - 0.5) * 0.12;
      lp = outCubic(clamp((p - oi * 0.07) / 0.55, 0, 1)); if (lp <= 0) continue;
      len = h * (0.95 - Math.abs(i - 4) * 0.07) * lp; w = 11 * u * (1 - Math.abs(i - 4) * 0.06);
      tx = Math.cos(ang) * len; ty = Math.sin(ang) * len;
      cx = Math.cos(ang - Math.sign(i - 4 || 1) * 0.0) * len * 0.5 + (i - 4) * 4 * u; cy = Math.sin(ang) * len * 0.55;
      dx = tx; dy = ty;
      var top = [], bot = [];
      for (k = 0; k <= N; k++){
        t = k / N;
        var px = bez(0, cx, tx, t), py = bez(0, cy, ty, t);
        var tgx = dbez(0, cx, tx, t), tgy = dbez(0, cy, ty, t), tl = Math.sqrt(tgx * tgx + tgy * tgy) || 1;
        nx = -tgy / tl; ny = tgx / tl;
        hw = w * Math.pow(1 - t, 0.75) * Math.min(1, 0.35 + t * 5);
        top.push([px + nx * hw, py + ny * hw]); bot.push([px - nx * hw, py - ny * hw]);
      }
      var g = ctx.createLinearGradient(0, 0, tx, ty);
      g.addColorStop(0, '#4f8b5e'); g.addColorStop(1, '#93c49a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]);
      for (k = 1; k <= N; k++) ctx.lineTo(top[k][0], top[k][1]);
      for (k = N; k >= 0; k--) ctx.lineTo(bot[k][0], bot[k][1]);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(5,39,11,.14)'; ctx.beginPath(); ctx.moveTo(bot[0][0], bot[0][1]);
      for (k = 1; k <= N; k++) ctx.lineTo(bot[k][0], bot[k][1]);
      for (k = N; k >= 0; k--) ctx.lineTo(bez(0, cx, tx, k / N), bez(0, cy, ty, k / N));
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(245,250,235,.8)';
      for (k = 3; k < N - 1; k += 2){
        ctx.beginPath(); ctx.arc(top[k][0], top[k][1], 0.9 * u, 0, 6.283); ctx.fill();
        ctx.beginPath(); ctx.arc(bot[k][0], bot[k][1], 0.9 * u, 0, 6.283); ctx.fill();
      }
    }
  };

  function manzanillaFlor(ctx, x, y, r, open, seed){
    if (open <= 0) return;
    var i, n = 13, a, pl = r * open;
    for (i = 0; i < n; i++){
      a = i / n * 6.283 + rnd(seed, i) * 0.12;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      var g = ctx.createLinearGradient(r * 0.25, 0, pl * 1.15, 0);
      g.addColorStop(0, '#e9ebe0'); g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(pl * 0.72, 0, pl * 0.5, r * 0.2, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(5,39,11,.12)'; ctx.lineWidth = 0.7; ctx.stroke();
      ctx.restore();
    }
    var cg = ctx.createRadialGradient(x - r * 0.12, y - r * 0.14, 0, x, y, r * 0.42);
    cg.addColorStop(0, '#fbd75a'); cg.addColorStop(1, '#d9951c');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, y, r * 0.38 * open, 0, 6.283); ctx.fill();
  }

  PLANTAS.manzanilla = function(ctx, h, p, u){
    var cfg = [[-13, 0.78, -6], [0, 1, 2], [13, 0.66, 8]], s, f, j;
    for (s = 0; s < cfg.length; s++){
      var hh = h * cfg[s][1], sp = clamp(p * 1.15 - s * 0.08, 0, 1);
      var a = [cfg[s][0] * 0.4 * u, 0], c = [cfg[s][0] * u * 1.1, -hh * 0.5], b = [cfg[s][2] * u + cfg[s][0] * 0.3 * u, -hh];
      tallo(ctx, a, c, b, sp, 2.1 * u, 1.3 * u, '#4e8a3a');
      ctx.strokeStyle = '#5b9a45'; ctx.lineWidth = 1.1 * u; ctx.lineCap = 'round';
      for (j = 0; j < 6; j++){
        f = 0.18 + j * 0.11; var lp = clamp((sp - f) / 0.2, 0, 1); if (lp <= 0) continue;
        var q = pt(a, c, b, f), ang = tan(a, c, b, f), L = (13 - j * 1.3) * u * lp, k, d;
        for (k = -1; k <= 1; k += 2){
          for (d = 0; d < 3; d++){
            var aa = ang + k * (0.9 - d * 0.3);
            ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + Math.cos(aa) * L * (1 - d * 0.18), q[1] + Math.sin(aa) * L * (1 - d * 0.18)); ctx.stroke();
          }
        }
      }
      var tip = pt(a, c, b, 1), open = outBack(clamp((sp - 0.82) / 0.18, 0, 1));
      manzanillaFlor(ctx, tip[0], tip[1], (s === 1 ? 12 : 9.5) * u, open, 40 + s);
    }
  };

  PLANTAS.romero = function(ctx, h, p, u){
    var a = [0, 0], c = [4 * u, -h * 0.5], b = [-3 * u, -h];
    tallo(ctx, a, c, b, p, 3 * u, 1.3 * u, '#6b5a3a');
    function agujas(A, C, B, pp, L){
      var N = Math.max(4, Math.round(L / (5.5 * u))), i, f, q, ang, k, e;
      for (i = 1; i <= N; i++){
        f = i / N; if (f > pp) break;
        var gr = clamp((pp - f) * 5, 0, 1);
        q = pt(A, C, B, f); ang = tan(A, C, B, f);
        for (k = -1; k <= 1; k += 2){
          e = (9.5 - 3 * f) * u * gr;
          ctx.strokeStyle = (i % 3 === 0) ? '#6a9a5c' : '#3f6e3d';
          ctx.lineWidth = 1.7 * u;
          ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + Math.cos(ang + k * 0.95) * e, q[1] + Math.sin(ang + k * 0.95) * e); ctx.stroke();
        }
      }
    }
    ctx.lineCap = 'round';
    agujas(a, c, b, p, h);
    var j, side, f, lp, q, A2, C2, B2, L2;
    for (j = 0; j < 5; j++){
      for (side = -1; side <= 1; side += 2){
        f = 0.2 + j * 0.15 + (side > 0 ? 0.05 : 0); lp = clamp((p - f) / 0.35, 0, 1); if (lp <= 0) continue;
        q = pt(a, c, b, f); L2 = h * (0.34 - j * 0.04);
        A2 = q; B2 = [q[0] + side * L2 * 0.7, q[1] - L2 * 0.55]; C2 = [q[0] + side * L2 * 0.5, q[1] - L2 * 0.12];
        tallo(ctx, A2, C2, B2, lp, 1.6 * u, 0.9 * u, '#6b5a3a');
        agujas(A2, C2, B2, lp, L2);
      }
    }
  };

  PLANTAS.calendula = function(ctx, h, p, u){
    var a = [0, 0], c = [5 * u, -h * 0.45], b = [-2 * u, -h * 0.82];
    tallo(ctx, a, c, b, p, 3 * u, 2 * u, '#4b8636');
    var l, ang;
    for (l = 0; l < 4; l++){
      var lp = outCubic(clamp((p - 0.1 - l * 0.07) / 0.4, 0, 1)); if (lp <= 0) continue;
      var side = l % 2 ? 1 : -1, f = 0.1 + l * 0.13, q = pt(a, c, b, f);
      hoja(ctx, q[0], q[1], -Math.PI / 2 + side * (1.0 + l * 0.05), h * (0.42 - l * 0.05) * lp, 0.3, '#3f7a2e', '#79b042', { venas: true });
    }
    var tip = pt(a, c, b, 1), open = outBack(clamp((p - 0.78) / 0.22, 0, 1));
    if (open > 0){
      var r = 15 * u * open, layer, i, n, aa;
      for (layer = 0; layer < 2; layer++){
        n = 16; var rr = r * (layer ? 0.72 : 1);
        for (i = 0; i < n; i++){
          aa = i / n * 6.283 + layer * 0.2;
          ctx.save(); ctx.translate(tip[0], tip[1]); ctx.rotate(aa);
          var g = ctx.createLinearGradient(rr * 0.2, 0, rr, 0);
          g.addColorStop(0, layer ? '#e8791a' : '#f09a2a'); g.addColorStop(1, layer ? '#f2a63a' : '#f7b84a');
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(rr * 0.62, 0, rr * 0.42, rr * 0.13, 0, 0, 6.283); ctx.fill();
          ctx.restore();
        }
      }
      var cg = ctx.createRadialGradient(tip[0] - 1, tip[1] - 1, 0, tip[0], tip[1], r * 0.3);
      cg.addColorStop(0, '#8a5a1f'); cg.addColorStop(1, '#5b3a14');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(tip[0], tip[1], r * 0.24, 0, 6.283); ctx.fill();
    }
  };

  PLANTAS.eucalipto = function(ctx, h, p, u){
    var a = [0, 0], c = [-10 * u, -h * 0.6], b = [14 * u, -h];
    tallo(ctx, a, c, b, p, 2.8 * u, 1.4 * u, '#7a6a52');
    var n = 8, j, f, lp, q, ang, len;
    for (j = 0; j < n; j++){
      f = 0.14 + j * 0.11; lp = outBack(clamp((p - f) / 0.2, 0, 1)); if (lp <= 0) continue;
      q = pt(a, c, b, f); ang = tan(a, c, b, f); len = h * (0.15 - j * 0.01) * lp;
      hoja(ctx, q[0], q[1], ang - 1.25, len, 0.95, '#6f9f8e', '#a9ccbd', { venas: false });
      hoja(ctx, q[0], q[1], ang + 1.25, len, 0.95, '#6a9a89', '#a3c7b8', { venas: false });
    }
    var tp = outBack(clamp((p - 0.9) / 0.1, 0, 1));
    if (tp > 0){ q = pt(a, c, b, 1); ang = tan(a, c, b, 1); hoja(ctx, q[0], q[1], ang, h * 0.13 * tp, 0.9, '#78a897', '#b3d3c5', { venas: false }); }
  };

  /* ---------- vaso de precipitado ---------- */
  function vaso(ctx, x, base, bw, bh, p, tm){
    if (p <= 0) return;
    var x0 = x, x1 = x + bw, top = base - bh, r = bw * 0.1, rimOut = bw * 0.04;
    ctx.save(); ctx.globalAlpha = clamp(p * 1.6, 0, 1);
    /* sombra en el suelo */
    var sg = ctx.createRadialGradient(x + bw / 2, base + 2, 0, x + bw / 2, base + 2, bw * 0.7);
    sg.addColorStop(0, 'rgba(5,39,11,.22)'); sg.addColorStop(1, 'rgba(5,39,11,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(x + bw / 2, base + 2, bw * 0.62, bw * 0.09, 0, 0, 6.283); ctx.fill();

    function cuerpo(){
      ctx.beginPath(); ctx.moveTo(x0, top); ctx.lineTo(x0, base - r); ctx.quadraticCurveTo(x0, base, x0 + r, base);
      ctx.lineTo(x1 - r, base); ctx.quadraticCurveTo(x1, base, x1, base - r); ctx.lineTo(x1, top);
    }
    /* vidrio de fondo */
    var gl = ctx.createLinearGradient(x0, 0, x1, 0);
    gl.addColorStop(0, 'rgba(170,210,220,.40)'); gl.addColorStop(0.22, 'rgba(235,248,250,.16)');
    gl.addColorStop(0.7, 'rgba(225,244,247,.14)'); gl.addColorStop(1, 'rgba(150,195,208,.40)');
    cuerpo(); ctx.closePath(); ctx.fillStyle = gl; ctx.fill();

    /* ramita de menta dentro del vaso */
    var gr = outCubic(clamp((p - 0.25) / 0.75, 0, 1)), sc = bw / 120;
    ctx.save(); ctx.translate(x0 + bw * 0.5, base - 4);
    var h = bh * 1.12;
    PLANTAS.menta(ctx, h, gr, sc * 0.9);
    ctx.restore();

    /* líquido */
    var lvl = lerp(base - 4, base - bh * 0.56, outCubic(clamp(p / 0.8, 0, 1)));
    ctx.save(); cuerpo(); ctx.closePath(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(x0, lvl);
    var k, wv = reduce ? 0 : tm;
    for (k = 0; k <= 20; k++){ ctx.lineTo(x0 + bw * k / 20, lvl + Math.sin(k * 0.8 + wv * 1.5) * 1.1); }
    ctx.lineTo(x1, base + 2); ctx.lineTo(x0, base + 2); ctx.closePath();
    var lg = ctx.createLinearGradient(0, lvl, 0, base);
    lg.addColorStop(0, 'rgba(120,205,220,.52)'); lg.addColorStop(1, 'rgba(36,118,150,.72)');
    ctx.fillStyle = lg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); for (k = 0; k <= 20; k++){ var yy = lvl + Math.sin(k * 0.8 + wv * 1.5) * 1.1; if (k) ctx.lineTo(x0 + bw * k / 20, yy); else ctx.moveTo(x0, yy); } ctx.stroke();
    /* burbujas pequeñas */
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (k = 0; k < 6; k++){
      var ph = reduce ? k / 6 : ((wv * 0.12 + k * 0.17) % 1);
      ctx.beginPath(); ctx.arc(x0 + bw * (0.2 + 0.6 * rnd(11, k)), base - 6 - ph * (base - lvl - 8), 1.1 + (k % 3) * 0.6, 0, 6.283); ctx.fill();
    }
    ctx.restore();

    /* brillos */
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0 + bw * 0.13, top + bh * 0.1); ctx.lineTo(x0 + bw * 0.13, base - bh * 0.22); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x1 - bw * 0.1, top + bh * 0.2); ctx.lineTo(x1 - bw * 0.1, top + bh * 0.5); ctx.stroke();

    /* marcas de medida */
    ctx.strokeStyle = 'rgba(40,85,100,.6)'; ctx.lineWidth = 1.2;
    for (k = 0; k < 6; k++){
      var my = base - bh * (0.14 + k * 0.13), lg2 = k % 2 === 0 ? bw * 0.2 : bw * 0.12;
      ctx.beginPath(); ctx.moveTo(x1, my); ctx.lineTo(x1 - lg2, my); ctx.stroke();
    }

    /* contorno y borde con pico */
    ctx.strokeStyle = 'rgba(40,85,100,.75)'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
    cuerpo(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0 - rimOut - bw * 0.06, top - 2); ctx.quadraticCurveTo(x0 - rimOut, top - 2, x0, top); ctx.moveTo(x0 - rimOut, top - 1); ctx.lineTo(x1 + rimOut, top - 1); ctx.stroke();
    ctx.restore();
  }

  /* ---------- montaje ---------- */
  window.montarBanner = function(host){
    if (!host || host.__ayreBanner) return;
    host.__ayreBanner = true;
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    cv.style.cssText = 'display:block;width:100%;cursor:pointer;touch-action:manipulation';
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', TEXTO + ': plantas medicinales y un vaso de precipitado');
    host.appendChild(cv);

    var W = 0, H = 0, DPR = 1, u = 1, t0 = 0, raf = 0, visible = true, fin = false;
    var plan = null;

    function fuente(s){ return FUENTE.replace('{s}', s); }

    function calcular(){
      W = Math.max(280, Math.round(host.clientWidth)); H = clamp(Math.round(W * 0.28), 200, 290);
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.height = H + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      u = H / 280;
      var fs = clamp(H * 0.25, 38, 74); ctx.font = fuente(fs);
      var tw = ctx.measureText(TEXTO).width;
      var ground = H - 16 * u;
      var bw = clamp(H * 0.36, 70, 112), bh = bw * 1.28;
      var bx = W - bw - 10;
      var zona0 = 18, zona1 = bx - 14, nMax = Math.max(2, Math.floor((zona1 - zona0) / (68 * u)));
      var n = Math.min(ORDEN.length, nMax), paso = (zona1 - zona0) / n, plantas = [], i, nombre, cx, cap;
      var textoDer = 10 + tw, textoAbajo = fs * 1.02 + 6;
      for (i = 0; i < n; i++){
        nombre = ORDEN[i]; cx = zona0 + paso * (i + 0.5);
        var hFrac = { menta: 0.62, sabila: 0.4, manzanilla: 0.58, romero: 0.64, calendula: 0.5, eucalipto: 0.66 }[nombre];
        var h = (ground - 24 * u) * hFrac / 0.66 * 0.8;
        h *= 0.92 + 0.16 * rnd(3, i);
        /* bajo el texto las plantas no lo tapan */
        var cap = ground - textoAbajo - 22 * u; if (cx < textoDer + 20) h = Math.min(h, cap);
        if (nombre === 'sabila') h = Math.min(h, ground * 0.34 + 12);
        plantas.push({ n: nombre, x: cx, h: h, seed: i * 17 + 3 });
      }
      plan = { fs: fs, tw: tw, ground: ground, bx: bx, bw: bw, bh: bh, plantas: plantas, n: n, textY: fs * 0.95 + 4 };
    }

    /* tiempos (segundos) */
    var T_LET = 0.085, T_TYPE0 = 0.35;
    function tiempos(){
      var typeEnd = T_TYPE0 + TEXTO.length * T_LET, g0 = typeEnd - 0.1;
      return { typeEnd: typeEnd, g0: g0, paso: 0.55, dur: 1.9, vasoT: g0 + (plan.n - 1) * 0.55 + 1.3, vasoDur: 1.5 };
    }

    function dibujar(tm){
      ctx.clearRect(0, 0, W, H);
      var T = tiempos(), i, tt;
      /* suelo */
      var sg = ctx.createLinearGradient(0, 0, W, 0);
      sg.addColorStop(0, 'rgba(47,92,26,0)'); sg.addColorStop(0.06, 'rgba(47,92,26,.45)'); sg.addColorStop(0.94, 'rgba(47,92,26,.45)'); sg.addColorStop(1, 'rgba(47,92,26,0)');
      var gl = clamp((tm - T.g0 + 0.2) / (T.vasoT - T.g0 + 1.2), 0, 1);
      ctx.fillStyle = sg; ctx.globalAlpha = reduce ? 1 : outCubic(clamp((tm - T.typeEnd + 0.3) / 0.6, 0, 1));
      ctx.fillRect(0, plan.ground, W * (reduce ? 1 : Math.max(gl, 0.02)), 1.6); ctx.globalAlpha = 1;

      /* plantas */
      for (i = 0; i < plan.plantas.length; i++){
        var pl = plan.plantas[i];
        tt = reduce ? 1 : clamp((tm - T.g0 - i * T.paso) / T.dur, 0, 1);
        if (tt <= 0) continue;
        var p = outCubic(tt);
        var sw = reduce ? 0 : Math.sin(tm * 1.1 + pl.seed) * 0.014 * (tt > 0.95 ? 1 : tt);
        ctx.save(); ctx.translate(pl.x, plan.ground); ctx.transform(1, 0, sw, 1, 0, 0);
        /* sombrita de contacto */
        ctx.fillStyle = 'rgba(5,39,11,.10)'; ctx.beginPath(); ctx.ellipse(0, 1, 16 * u * Math.min(1, p * 2), 2.2 * u, 0, 0, 6.283); ctx.fill();
        PLANTAS[pl.n](ctx, pl.h, p, u);
        ctx.restore();
      }

      /* vaso */
      var vp = reduce ? 1 : clamp((tm - T.vasoT) / T.vasoDur, 0, 1);
      vaso(ctx, plan.bx, plan.ground, plan.bw, plan.bh, vp, tm);

      /* título escrito a mano */
      ctx.font = fuente(plan.fs); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = COLOR_TEXTO;
      var x = 10, ch, k, a, shown = reduce ? TEXTO.length : clamp(Math.floor((tm - T_TYPE0) / T_LET) + 1, 0, TEXTO.length), lastX = 10;
      for (k = 0; k < TEXTO.length; k++){
        ch = TEXTO.charAt(k);
        if (k < shown){
          a = reduce ? 1 : clamp((tm - T_TYPE0 - k * T_LET) / 0.16, 0, 1);
          ctx.globalAlpha = a; ctx.fillText(ch, x, plan.textY + (1 - a) * 8); ctx.globalAlpha = 1;
        }
        x += ctx.measureText(ch).width;
        if (k < shown) lastX = x;
      }
      /* cursor mientras escribe */
      if (!reduce && tm > 0.1 && tm < T.typeEnd + 0.9){
        if (Math.floor(tm * 2.4) % 2 === 0 || shown < TEXTO.length){
          ctx.fillStyle = '#8AB640'; ctx.fillRect(lastX + 3, plan.textY - plan.fs * 0.76, 3, plan.fs * 0.86);
        }
      }
      fin = reduce || tm > T.vasoT + T.vasoDur + 0.2;
    }

    function bucle(now){
      raf = 0;
      if (!visible || document.hidden){ return; }
      var tm = (now - t0) / 1000;
      dibujar(tm);
      raf = requestAnimationFrame(bucle);
    }
    function arrancar(reiniciar){
      if (reiniciar) t0 = performance.now();
      if (reduce){ dibujar(1e6); return; }
      if (!raf) raf = requestAnimationFrame(bucle);
    }

    function iniciar(){
      calcular(); t0 = performance.now(); arrancar(false);
      if ('ResizeObserver' in window){
        var last = host.clientWidth;
        new ResizeObserver(function(){ if (Math.abs(host.clientWidth - last) > 2){ last = host.clientWidth; calcular(); if (reduce) dibujar(1e6); } }).observe(host);
      }
      if ('IntersectionObserver' in window){
        new IntersectionObserver(function(es){ visible = es[0].isIntersecting; if (visible && !raf) arrancar(false); }).observe(host);
      }
      document.addEventListener('visibilitychange', function(){ if (!document.hidden && !raf) arrancar(false); });
      cv.addEventListener('click', function(){ fin = false; arrancar(true); });
    }

    var listo = (document.fonts && document.fonts.load) ? document.fonts.load(fuente(60), TEXTO).then(function(){ return document.fonts.ready; }) : Promise.resolve();
    listo.then(iniciar, iniciar);
  };
})();
