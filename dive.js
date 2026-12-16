/* Ayre Lab: viaje de la mesa de laboratorio hasta las moléculas, guiado por el scroll.
   Sin librerías. Si el visitante prefiere menos movimiento, se queda la portada estática. */
(function () {
  var dive = document.getElementById('dive');
  if (!dive) return;
  var track = dive.querySelector('.dive-track');
  var photo = dive.querySelector('.dive-photo');
  var img = photo.querySelector('img');
  var canvas = dive.querySelector('.dive-canvas');
  var shade = dive.querySelector('.dive-shade');
  var caps = dive.querySelectorAll('.cap');
  var dots = dive.querySelectorAll('.dive-dots i');
  var hint = dive.querySelector('.dive-hint');
  var header = document.getElementById('siteHeader');

  function onHeader() {
    if (header) header.classList.toggle('solid', window.scrollY > dive.offsetHeight - 140);
  }
  window.addEventListener('scroll', onHeader, { passive: true }); onHeader();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  dive.classList.add('live');

  var W = 0, H = 0, dpr = 1, unit = 600;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    W = r.width; H = r.height; unit = Math.min(W, H * 1.2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize(); window.addEventListener('resize', resize);

  /* ---------- moléculas ---------- */
  var COL = ['#8AB640', '#46C6E5', '#EAF3D8', '#F2C9D3', '#FFD27A'];
  var shapes = [
    { a: [[50,22,9,0],[76,37,9,1],[76,63,9,0],[50,78,9,1],[24,63,9,0],[24,37,9,1],[50,2,5,2],[95,70,5,2]], b: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[2,7]] },
    { a: [[50,38,12,1],[20,66,7,2],[80,66,7,2]], b: [[0,1],[0,2]] },
    { a: [[8,60,6,0],[30,36,8,1],[52,62,6,0],[74,36,8,1],[94,60,6,0]], b: [[0,1],[1,2],[2,3],[3,4]] },
    { a: [[50,50,11,0],[50,14,7,2],[18,70,7,1],[82,70,7,1],[90,30,5,4]], b: [[0,1],[0,2],[0,3],[3,4]] },
    { a: [[18,30,8,1],[50,50,10,0],[82,30,8,1],[50,88,7,4]], b: [[0,1],[1,2],[1,3]] }
  ];
  var ZMAX = 5;
  var clusters = [], k;
  for (k = 0; k < 46; k++) {
    clusters.push({
      s: shapes[k % shapes.length],
      z: 0.5 + Math.random() * ZMAX,
      x: (Math.random() * 2 - 1) * 1.7, y: (Math.random() * 2 - 1) * 1.1,
      sc: 0.22 + Math.random() * 0.22,
      rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.25,
      ph: Math.random() * 6.28
    });
  }
  clusters.sort(function (a, b) { return b.z - a.z; });   // lejos → cerca
  var bokeh = [];
  for (k = 0; k < 90; k++) bokeh.push({ x: (Math.random() * 2 - 1) * 2, y: (Math.random() * 2 - 1) * 1.3, z: 0.3 + Math.random() * ZMAX, r: 0.01 + Math.random() * 0.03, c: COL[(Math.random() * COL.length) | 0], ph: Math.random() * 6.28 });

  var mx = 0, my = 0;
  window.addEventListener('mousemove', function (e) { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });

  function glow(x, y, r, color, a) {
    if (r < 0.5 || a <= 0.01) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    g.addColorStop(0, color); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a * 0.55; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = a; ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }
  function fade(dz) {
    var a = Math.min(1, (ZMAX + 0.6 - dz) / 1.2);        // aparece de lejos
    if (dz < 0.55) a *= Math.max(0, (dz - 0.2) / 0.35);  // se disuelve al pasar la cámara
    return Math.max(0, a);
  }
  function draw(cam, t) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    var i, j, c, dz, s, a;
    for (i = 0; i < bokeh.length; i++) {
      c = bokeh[i]; dz = c.z - cam; if (dz < 0.25) continue; s = 1 / dz; a = fade(dz) * 0.5 * (0.6 + 0.4 * Math.sin(t * 0.0007 + c.ph));
      glow(W / 2 + (c.x + mx * 0.15 * dz) * s * unit * 0.5, H / 2 + (c.y + my * 0.15 * dz) * s * unit * 0.5, c.r * s * unit, c.c, a);
    }
    for (i = 0; i < clusters.length; i++) {
      c = clusters[i]; dz = c.z - cam; if (dz < 0.25) continue;
      s = 1 / dz; a = fade(dz); if (a <= 0.01) continue;
      var ang = c.rot + t * 0.0001 * c.spin * 10, ca = Math.cos(ang), sa = Math.sin(ang);
      var pts = c.s.a.map(function (at) {
        var lx = (at[0] - 50) / 100 * c.sc * 2, ly = (at[1] - 50) / 100 * c.sc * 2;
        var rx = lx * ca - ly * sa, ry = lx * sa + ly * ca;
        return [W / 2 + (c.x + rx + mx * 0.15 * dz) * s * unit * 0.5, H / 2 + (c.y + ry + my * 0.15 * dz) * s * unit * 0.5, at[2] / 100 * c.sc * s * unit * 1.0, COL[at[3]]];
      });
      ctx.globalAlpha = a * 0.55; ctx.strokeStyle = '#DDEBC8'; ctx.lineWidth = Math.max(1, 2.2 * s); ctx.lineCap = 'round';
      for (j = 0; j < c.s.b.length; j++) {
        var p1 = pts[c.s.b[j][0]], p2 = pts[c.s.b[j][1]];
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
      }
      for (j = 0; j < pts.length; j++) glow(pts[j][0], pts[j][1], pts[j][2], pts[j][3], a);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  /* ---------- guion del scroll ---------- */
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function win(p, a, b, c, d) { return sm((p - a) / (b - a)) * (1 - sm((p - c) / (d - c))); }   // sube a-b, baja c-d

  var cur = 0, target = 0, visible = true, raf = 0;
  function readTarget() {
    var r = track.getBoundingClientRect(), total = r.height - window.innerHeight;
    target = total > 0 ? clamp(-r.top / total) : 0;
  }
  function frame(t) {
    raf = 0;
    cur += (target - cur) * 0.1;
    if (Math.abs(target - cur) < 0.0004) cur = target;
    var p = cur;

    var zoom = sm(p / 0.5);
    img.style.transform = 'scale(' + (1 + 3.4 * zoom).toFixed(3) + ')';
    photo.style.opacity = (1 - sm((p - 0.34) / 0.24)).toFixed(3);
    photo.style.filter = 'blur(' + (sm((p - 0.2) / 0.3) * 9).toFixed(2) + 'px)';
    shade.style.opacity = (0.25 + 0.75 * sm((p - 0.12) / 0.4)).toFixed(3);
    var co = sm((p - 0.3) / 0.3);
    canvas.style.opacity = co.toFixed(3);
    if (co > 0.01) draw(clamp((p - 0.3) / 0.7) * (ZMAX - 0.3), t || 0);

    var o = [win(p, -1, 0, 0.14, 0.24), win(p, 0.22, 0.32, 0.42, 0.5), win(p, 0.5, 0.6, 0.7, 0.78), sm((p - 0.78) / 0.1)];
    for (var i = 0; i < caps.length; i++) {
      caps[i].style.opacity = o[i].toFixed(3);
      caps[i].style.transform = 'translateY(' + ((1 - o[i]) * 26).toFixed(1) + 'px)';
      caps[i].style.pointerEvents = o[i] > 0.6 ? 'auto' : 'none';
      caps[i].style.visibility = o[i] > 0.01 ? 'visible' : 'hidden';
    }
    var idx = p < 0.2 ? 0 : p < 0.46 ? 1 : p < 0.74 ? 2 : 3;
    for (i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i === idx);
    if (hint) hint.style.opacity = (1 - sm(p / 0.06)).toFixed(2);

    if (visible && (cur !== target || co > 0.01)) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  window.addEventListener('scroll', function () { readTarget(); kick(); }, { passive: true });
  window.addEventListener('resize', function () { readTarget(); kick(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { readTarget(); kick(); } }, { rootMargin: '100px' }).observe(dive);
  }
  readTarget(); cur = target; kick();

  /* ---------- pestañas: resaltar la sección visible ---------- */
  var links = document.querySelectorAll('.subnav a[href^="#"]');
  if (links.length && 'IntersectionObserver' in window) {
    var map = {};
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) map[s.id] = a; });
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && map[e.target.id]) {
          links.forEach(function (a) { a.classList.remove('active'); });
          map[e.target.id].classList.add('active');
        }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) { so.observe(document.getElementById(id)); });
  }
})();
