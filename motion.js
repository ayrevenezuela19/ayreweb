/* Movimiento de Productos Ayre — sin librerías.
   Se carga en <head>. Si el visitante prefiere menos movimiento, no hace nada. */
(function () {
  var root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('mo');

  // La intro (la página "crece" desde un fondo difuminado) solo en el inicio y una vez por visita.
  var playIntro = false;
  try {
    playIntro = !!document.querySelector('meta[name="ayre-intro"]') && !sessionStorage.getItem('ayreIntro');
    if (playIntro) sessionStorage.setItem('ayreIntro', '1');
  } catch (e) { playIntro = !!document.querySelector('meta[name="ayre-intro"]'); }
  if (playIntro) root.classList.add('intro-on');

  document.addEventListener('DOMContentLoaded', function () {
    try { start(); } catch (err) {
      root.classList.remove('mo', 'intro-on', 'intro-play');
      if (window.console) console.warn('motion.js desactivado:', err);
    }
  });

  function start() {
    var go = !playIntro;       // ¿ya se puede revelar contenido?
    var pending = [];

    /* ---------- 1. Titulares palabra por palabra ---------- */
    var splits = [];
    document.querySelectorAll('h1').forEach(function (h) {
      if (h.children.length || !h.textContent.trim() || h.hasAttribute('data-nosplit')) return;
      var words = h.textContent.trim().split(/\s+/);
      h.setAttribute('aria-label', words.join(' '));
      h.textContent = '';
      words.forEach(function (w, i) {
        var s = document.createElement('span');
        s.className = 'w';
        s.setAttribute('aria-hidden', 'true');
        s.style.setProperty('--i', i);
        s.textContent = w;
        h.appendChild(s);
        if (i < words.length - 1) h.appendChild(document.createTextNode(' '));
      });
      h.classList.add('split');
      splits.push(h);
    });

    /* ---------- 2. Elementos que aparecen al hacer scroll ---------- */
    var sel = [
      '.hero .eyebrow', '.hero .lede', '.hero .hero-actions', '.hero-media',
      '.page-hero .eyebrow', '.page-hero .lede', '.page-hero .subnav', '.intro-photos'
    ].join(',');
    var set = Array.prototype.slice.call(document.querySelectorAll(sel));
    // solo las hojas: si un elemento contiene a otro de la lista, se descarta el contenedor
    set = set.filter(function (el) {
      return !set.some(function (o) { return o !== el && el.contains(o); });
    });
    set.forEach(function (el) {
      var idx = 0, p = el.parentElement;
      if (p) {
        var sibs = Array.prototype.filter.call(p.children, function (c) { return set.indexOf(c) > -1 || splits.indexOf(c) > -1; });
        idx = Math.max(0, sibs.indexOf(el));
        if (idx < 0) idx = 0;
      }
      el.style.setProperty('--d', Math.min(idx, 6) * 70 + 'ms');
      el.classList.add('rv');
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        if (go) show(e.target); else pending.push(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    function show(el) {
      el.classList.add('in');
      if (el.classList.contains('rv')) {
        setTimeout(function () { el.classList.remove('rv', 'in'); el.style.removeProperty('--d'); }, 1700);
      }
    }
    set.concat(splits).forEach(function (el) { io.observe(el); });

    function release() {
      go = true;
      pending.forEach(show);
      pending = [];
    }

    /* ---------- 3. Intro en el inicio ---------- */
    if (playIntro && document.getElementById('app')) {
      setTimeout(function () {
        root.classList.remove('intro-on');
        root.classList.add('intro-play');
        setTimeout(release, 650);
        setTimeout(function () { root.classList.remove('intro-play'); }, 1700);
      }, 350);
    } else {
      root.classList.remove('intro-on');
      release();
    }

    /* ---------- 4. Cuadros de vidrio sobre la foto del inicio (guiño al laboratorio) ---------- */
    var hm = document.querySelector('.hero-media');
    if (hm) {
      var field = document.createElement('div');
      field.className = 'glass-field';
      field.setAttribute('aria-hidden', 'true');
      [[60, 10], [76, 18], [88, 12], [66, 62], [82, 56], [56, 80], [90, 78]].forEach(function (pos, i) {
        var g = document.createElement('i');
        g.className = 'glass' + (i % 2 ? ' odd' : '');
        g.style.left = pos[0] + '%';
        g.style.top = pos[1] + '%';
        g.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
        g.style.animationDuration = (3 + Math.random() * 3).toFixed(2) + 's';
        field.appendChild(g);
      });
      hm.appendChild(field);
    }

    /* ---------- 5. Moléculas flotando en las franjas finales ---------- */
    var NS = 'http://www.w3.org/2000/svg';
    var shapes = [
      { a: [[50,22,9,0],[76,37,9,1],[76,63,9,0],[50,78,9,1],[24,63,9,0],[24,37,9,1],[50,2,5,2],[95,70,5,2]],
        b: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[2,7]] },
      { a: [[50,38,12,1],[20,66,7,2],[80,66,7,2]], b: [[0,1],[0,2]] },
      { a: [[8,60,6,0],[30,36,8,1],[52,62,6,0],[74,36,8,1],[94,60,6,0]], b: [[0,1],[1,2],[2,3],[3,4]] },
      { a: [[50,50,11,0],[50,14,7,2],[18,70,7,1],[82,70,7,1],[90,30,5,2]], b: [[0,1],[0,2],[0,3],[3,4]] },
      { a: [[18,30,8,1],[50,50,10,0],[82,30,8,1],[50,88,7,2]], b: [[0,1],[1,2],[1,3]] }
    ];
    var colors = ['#8AB640', '#46C6E5', '#E7EEDB'];
    document.querySelectorAll('.cta-band, .mol-host').forEach(function (band) {
      var box = document.createElement('div');
      box.className = 'molecules';
      box.setAttribute('aria-hidden', 'true');
      band.insertBefore(box, band.firstChild);
      var n = 5;
      for (var i = 0; i < n; i++) {
        var t = shapes[i % shapes.length];
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.setAttribute('class', 'molecule');
        t.b.forEach(function (bd) {
          var l = document.createElementNS(NS, 'line');
          l.setAttribute('x1', t.a[bd[0]][0]); l.setAttribute('y1', t.a[bd[0]][1]);
          l.setAttribute('x2', t.a[bd[1]][0]); l.setAttribute('y2', t.a[bd[1]][1]);
          svg.appendChild(l);
        });
        t.a.forEach(function (at) {
          var c = document.createElementNS(NS, 'circle');
          c.setAttribute('cx', at[0]); c.setAttribute('cy', at[1]); c.setAttribute('r', at[2]);
          c.setAttribute('fill', colors[at[3]]);
          svg.appendChild(c);
        });
        var size = 70 + Math.random() * 60;
        svg.style.width = size.toFixed(0) + 'px';
        svg.style.left = (46 + (i + 0.1 + Math.random() * 0.5) / n * 46).toFixed(1) + '%';
        svg.style.top = (4 + Math.random() * 58).toFixed(1) + '%';
        svg.style.setProperty('--dx', Math.round(Math.random() * 60 - 30) + 'px');
        svg.style.setProperty('--dy', Math.round(Math.random() * 40 - 20) + 'px');
        svg.style.setProperty('--r', Math.round(Math.random() * 50 - 25) + 'deg');
        svg.style.animationDuration = (12 + Math.random() * 10).toFixed(1) + 's';
        svg.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
        box.appendChild(svg);
      }
    });

    /* ---------- 6. Paralaje suave en las fotos grandes ---------- */
    var imgs = Array.prototype.slice.call(document.querySelectorAll('.band-media img'));
    if (imgs.length) {
      var ticking = false;
      var update = function () {
        ticking = false;
        var vh = window.innerHeight;
        imgs.forEach(function (img) {
          var r = img.parentElement.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) return;
          var p = ((r.top + r.height / 2) - vh / 2) / vh;      // -1 … 1
          p = Math.max(-1, Math.min(1, p));
          img.style.transform = 'translateY(' + (p * -6).toFixed(2) + '%)';
        });
      };
      window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
      }, { passive: true });
      window.addEventListener('resize', update);
      update();
    }
  }
})();
