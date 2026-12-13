/* DELGADO.MEDIA, web 2027: the method's journey, the Delgado OS demo, the thesis effect.
   No libraries: IntersectionObserver + one scroll handler with requestAnimationFrame. */
(function () {
  'use strict';
  var d = document, html = d.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var preview = html.classList.contains('preview');
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var evento = function (n, p) { if (window.dgEvento) window.dgEvento(n, p || {}); };

  /* Visual version (A/B). In production it is fixed; in the preview it is chosen with the switcher. */
  var q = new URLSearchParams(location.search).get('v');
  var v = (q === 'a' || q === 'b') ? q : (preview && localStorage.getItem('dg-v')) || html.getAttribute('data-v') || 'a';
  html.setAttribute('data-v', v);
  if (preview && d.querySelector('.va')) {
    var sel = d.createElement('div');
    sel.className = 'selector-v'; sel.setAttribute('role', 'group'); sel.setAttribute('aria-label', 'Versión visual de la preview');
    sel.innerHTML = '<span>Preview</span><button type="button" data-v="a">A · Fotográfica</button><button type="button" data-v="b">B · Arte y arquitectura</button>';
    d.body.appendChild(sel);
    var marcar = function () { $$('button', sel).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === html.getAttribute('data-v'))); }); };
    sel.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      html.setAttribute('data-v', b.dataset.v); localStorage.setItem('dg-v', b.dataset.v); marcar(); requestAnimationFrame(medir);
    });
    marcar();
  }

  /* Progressive reveal */
  if (!reduce && 'IntersectionObserver' in window) {
    html.classList.add('anim');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    $$('[data-rev]').forEach(function (el) { io.observe(el); });
  } else {
    html.classList.add('no-anim');
    $$('[data-rev]').forEach(function (el) { el.classList.add('vis'); });
  }

  /* Elements that depend on scrolling */
  var top = $('#top'), heroArt = $('#hero-art'), hero = $('#portada');
  var etapas = $$('.etapa'), indicador = $('#indicador'), enlaces = $$('#indicador a');
  var recorrido = $('#recorrido'), hilo = { svg: $('#hilo-svg'), base: $('#hilo-base'), tinta: $('#hilo-tinta'), punto: $('#hilo-punto'), len: 0 };
  var esc = $('#sistema-esc'), lienzo = $('#lienzo'), caps = $$('#capacidades li'), e5 = $('#e5'), objetivos = $$('#objetivos li');
  if (reduce) objetivos.forEach(function (li) { li.classList.add('on'); });
  var vh = window.innerHeight, ancho = window.innerWidth, geo = {};
  /* The thesis of "¿Cómo funciona?" lights up word by word as it is read */
  var tesis = $('#tesis'), palabras = [];
  if (tesis) {
    var texto = tesis.textContent;
    tesis.innerHTML = '<span class="sr">' + texto + '</span>' + texto.split(' ').map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    palabras = $$('.w', tesis);
    if (reduce) palabras.forEach(function (w) { w.classList.add('on'); });
  }

  function medir() {
    vh = window.innerHeight; ancho = window.innerWidth;
    var y = window.scrollY;
    etapas.forEach(function (s) { var r = s.getBoundingClientRect(); s._top = r.top + y; s._h = r.height; });
    if (recorrido) { var r = recorrido.getBoundingClientRect(); geo.rTop = r.top + y; geo.rH = r.height; }
    if (esc) { var r2 = esc.getBoundingClientRect(); geo.eTop = r2.top + y; geo.eH = r2.height; }
    trazarHilo();
    actualizar();
  }

  /* The strategic thread: a fine line that runs through the gap between photo and text,
     changing side with each stage, born from the cover's road. */
  function trazarHilo() {
    if (!hilo.svg || ancho <= 900) return;
    var w = recorrido.clientWidth, h = recorrido.clientHeight;
    hilo.svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    var base = recorrido.getBoundingClientRect().left, cx = w / 2, pts = [[cx, 0]];
    $$('.etapa', recorrido).forEach(function (s) {
      var f = $('.foto', s).getBoundingClientRect(), t = $('.texto', s).getBoundingClientRect();
      var x = (f.left < t.left ? (f.right + t.left) / 2 : (t.right + f.left) / 2) - base;
      pts.push([x, s.offsetTop + s.offsetHeight * 0.5]);
    });
    pts.push([cx, h]);
    var dpath = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], m = (b[1] - a[1]) / 2;
      dpath += ' C' + a[0] + ' ' + (a[1] + m) + ' ' + b[0] + ' ' + (b[1] - m) + ' ' + b[0] + ' ' + b[1];
    }
    hilo.base.setAttribute('d', dpath); hilo.tinta.setAttribute('d', dpath);
    hilo.len = hilo.tinta.getTotalLength();
    hilo.tinta.style.strokeDasharray = hilo.len;
  }

  var pend = false;
  function onScroll() { if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; actualizar(); }); } }

  function actualizar() {
    var y = window.scrollY, mid = y + vh * 0.5;
    if (top) top.classList.toggle('solid', y > 40);

    if (!reduce && heroArt && hero) {
      var ph = clamp(y / hero.offsetHeight, 0, 1);
      heroArt.style.transform = 'scale(' + (1 + ph * 0.16) + ') translateY(' + (ph * 30) + 'px)';
    }

    var activa = 0;
    etapas.forEach(function (s) {
      var p = clamp((y + vh - s._top) / (s._h + vh), 0, 1);
      if (!reduce) s.style.setProperty('--p', p.toFixed(3));
      if (mid >= s._top && mid < s._top + s._h) activa = +s.dataset.e;
      if (s.dataset.cambio) {
        var paso = $('[data-paso="' + s.dataset.cambio + '"]', s);
        if (paso) s.classList.toggle('cambio', paso.getBoundingClientRect().top < vh * 0.6);
      }
    });
    var enSistema = geo.eH && mid >= geo.eTop && mid < geo.eTop + geo.eH;
    if (indicador) {
      var visible = activa > 0 && !enSistema;
      indicador.classList.toggle('on', visible);
      enlaces.forEach(function (a) {
        var n = +a.dataset.e, ahora = enSistema ? 4 : activa;
        a.classList.toggle('ahora', n === ahora);
        a.classList.toggle('ya', n < ahora);
      });
    }

    if (hilo.len && geo.rH && ancho > 900) {
      var pr = clamp((mid - geo.rTop) / geo.rH, 0, 1);
      hilo.tinta.style.strokeDashoffset = hilo.len * (1 - pr);
      var pt = hilo.tinta.getPointAtLength(hilo.len * pr);
      hilo.punto.setAttribute('cx', pt.x); hilo.punto.setAttribute('cy', pt.y);
      hilo.punto.style.opacity = pr > 0 && pr < 1 ? 1 : 0;
    }

    if (tesis && !reduce) {
      var rt = tesis.getBoundingClientRect();
      var pt2 = clamp((vh * 0.88 - rt.top) / (vh * 0.42), 0, 1);
      var nw = Math.round(pt2 * palabras.length);
      palabras.forEach(function (w, i) { w.classList.toggle('on', i < nw); });
    }

    if (objetivos.length && !reduce) {
      objetivos.forEach(function (li) { li.classList.toggle('on', li.getBoundingClientRect().top < vh * 0.72); });
    }

    if (e5 && caps.length) {
      var p5 = clamp((y + vh * 0.7 - e5._top) / (e5._h * 0.6), 0, 1);
      var n = reduce ? caps.length : Math.round(p5 * caps.length);
      caps.forEach(function (li, i) { li.classList.toggle('on', i < n); });
    }

    if (lienzo && geo.eH && ancho > 900 && !reduce) {
      var qv = clamp((y - geo.eTop + vh * 0.5) / (geo.eH - vh * 0.5) * 1.4, 0, 1);
      lienzo.style.setProperty('--q', qv.toFixed(3));
    } else if (lienzo) { lienzo.style.setProperty('--q', 1); }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { clearTimeout(medir._t); medir._t = setTimeout(medir, 120); });
  window.addEventListener('load', medir);
  medir();

  /* Case videos */
  $$('.caso .video').forEach(function (c) {
    var vd = $('video', c), b = $('button', c);
    b.addEventListener('click', function () { b.style.opacity = '0'; b.style.pointerEvents = 'none'; vd.controls = true; vd.play(); evento('ver_caso', { caso: vd.getAttribute('src') }); });
    vd.addEventListener('ended', function () { b.style.opacity = '1'; b.style.pointerEvents = 'auto'; vd.controls = false; });
  });

  /* Measurement of clicks marked with data-ev (only if consent was given: dgEvento handles it) */
  d.addEventListener('click', function (e) { var a = e.target.closest('[data-ev]'); if (a && a.dataset.ev !== 'video_caso') evento(a.dataset.ev); });
  var vistos = {};
  if ('IntersectionObserver' in window) {
    var ioEv = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting || vistos[en.target.id]) return;
        vistos[en.target.id] = true;
        evento(en.target.id === 'sistema' ? 'vista_delgado_os' : 'interaccion_metodo');
      });
    }, { threshold: .3 });
    ['e2', 'sistema'].forEach(function (id) { var el = d.getElementById(id); if (el) ioEv.observe(el); });
  }

  /* WhatsApp hides itself when you reach the contact section */
  var wa = $('#wa'), contacto = $('#contacto');
  if (wa && contacto && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { wa.classList.toggle('off', e.isIntersecting); wa.tabIndex = e.isIntersecting ? -1 : 0; }); }, { rootMargin: '-45% 0px -50% 0px' }).observe(contacto);

  /* Contact form (in the preview it sends nothing) */
  var toast = $('#toast'), tt;
  function aviso(tipo, titulo, msg) {
    toast.className = 'toast on ' + tipo; $('b', toast).textContent = titulo; $('span', toast).textContent = msg;
    clearTimeout(tt); tt = setTimeout(function () { toast.className = 'toast'; }, 6000);
  }
  var form = $('#form-contacto');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!$('#f-priv').checked) return aviso('err', 'Falta un paso', 'Acepte la política de privacidad para enviar la solicitud.');
    if (preview) return aviso('ok', 'Preview', 'En la preview el formulario no envía nada. En la web publicada llega a ale@delgado.media.');
    var data = Object.fromEntries(new FormData(form).entries());
    var btn = $('button[type=submit]', form); btn.disabled = true;
    fetch('https://formsubmit.co/ajax/ale@delgado.media', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.assign({}, data, { _subject: 'Solicitud de reunión estratégica — delgado.media', _template: 'table', _captcha: 'false' }))
    }).then(function (r) {
      if (!r.ok) throw new Error();
      form.reset(); evento('generate_lead', { formulario: 'contacto' });
      aviso('ok', 'Solicitud enviada', 'Gracias. Le contactaremos lo antes posible.');
    }).catch(function () {
      aviso('err', 'No se pudo enviar', 'Escríbanos a ale@delgado.media o llámenos al 655 053 911.');
    }).then(function () { btn.disabled = false; });
  });
})();
