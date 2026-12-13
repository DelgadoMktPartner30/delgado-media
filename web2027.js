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
  var esc = $('#sistema-esc'), lienzo = $('#lienzo'), caps = $$('#capacidades li'), e5 = $('#e5');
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
      var visible = activa > 0 || enSistema;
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

    if (e5 && caps.length) {
      var p5 = clamp((y + vh * 0.7 - e5._top) / (e5._h * 0.6), 0, 1);
      var n = reduce ? caps.length : Math.round(p5 * caps.length);
      caps.forEach(function (li, i) { li.classList.toggle('on', i < n); });
    }

    if (lienzo && geo.eH && ancho > 900 && !reduce) {
      var qv = clamp((y - geo.eTop) / (geo.eH - vh) * 1.5, 0, 1);
      lienzo.style.setProperty('--q', qv.toFixed(3));
    } else if (lienzo) { lienzo.style.setProperty('--q', 1); }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { clearTimeout(medir._t); medir._t = setTimeout(medir, 120); });
  window.addEventListener('load', medir);
  medir();

  /* Delgado OS demo: fictitious data, real system screens */
  var panel = $('#os-panel');
  var PANELES = {
    resumen: '<div class="os-cab"><b>Cuadro de mando · Empresa demostración S.L.</b><span class="demo-tag">Datos de demostración</span></div>' +
      '<div class="kpis"><div class="kpi"><small>Facturación vs objetivo</small><b>78 %</b><em>+6 pts</em></div><div class="kpi"><small>Clientes nuevos · trimestre</small><b>14 / 20</b></div><div class="kpi"><small>Oportunidades abiertas</small><b>31</b></div><div class="kpi"><small>Avance del plan</small><b>64 %</b></div></div>' +
      '<div class="dos-col"><div class="panel"><h4>Origen de las ventas del trimestre</h4><div class="barra"><span>Equipo comercial</span><span class="b"><i style="--v:38%"></i></span><span class="v">38 %</span></div><div class="barra" style="margin-top:7px"><span>Recomendación</span><span class="b"><i style="--v:24%"></i></span><span class="v">24 %</span></div><div class="barra" style="margin-top:7px"><span>Web y buscadores</span><span class="b"><i style="--v:18%"></i></span><span class="v">18 %</span></div><div class="barra" style="margin-top:7px"><span>Ferias y eventos</span><span class="b"><i style="--v:12%"></i></span><span class="v">12 %</span></div><div class="barra" style="margin-top:7px"><span>Campañas</span><span class="b"><i style="--v:8%"></i></span><span class="v">8 %</span></div><table style="margin-top:12px"><tr><th>Ventas cerradas</th><th>Ticket medio</th><th>Margen</th></tr><tr><td>62</td><td>3.200 €</td><td>31 %</td></tr></table></div>' +
      '<div class="panel"><h4>Delgado OS ha detectado</h4><ul class="aprende"><li><span>Las ventas por recomendación cierran el doble de rápido.</span><em>Propuesta: programa de prescriptores</em><span class="chip w">Por aprobar</span></li><li><span>La feria de abril trajo 9 oportunidades a menor coste que las campañas.</span><em>Ajuste: repetir en la próxima edición</em><span class="chip ok">Aprobado</span></li><li><span>Los contactos de redes sociales apenas llegan a reunión.</span><em>Ajuste: reducir inversión y reforzar búsqueda local</em><span class="chip">En revisión</span></li></ul></div></div>',
    mapa: '<div class="os-cab"><b>Mapa estratégico</b><span class="demo-tag">Datos de demostración</span></div>' +
      '<div class="mapa"><div><b>Causa</b><span>Por qué existe la empresa y qué cambia en sus clientes.</span></div><div><b>Concepto</b><span>La idea que acompaña cada acción de comunicación.</span></div><div><b>Público</b><span>Gerentes de pymes industriales de la Comunidad Valenciana.</span></div><div><b>Objetivo</b><span>40 oportunidades cualificadas al trimestre.</span></div><div><b>Canales</b><span>Búsqueda, LinkedIn, ferias y red de prescriptores.</span></div><div><b>Mensajes</b><span>Tres mensajes clave por segmento.</span></div><div><b>Prioridades</b><span>1. Web y SEO · 2. Prospección · 3. Campañas.</span></div><div><b>Indicadores</b><span>Leads, reuniones, propuestas y ventas.</span></div></div>',
    plan: '<div class="os-cab"><b>Plan de acción · responsables y tareas</b><span class="demo-tag">Datos de demostración</span></div>' +
      '<div class="panel"><table><tr><th>Acción</th><th>Responsable</th><th>Fecha</th><th>Estado</th></tr><tr><td>Nueva web orientada a captar</td><td>Equipo web</td><td>15 mar</td><td><span class="chip ok">Hecha</span></td></tr><tr><td>Campaña de búsqueda local</td><td>Publicidad</td><td>22 mar</td><td><span class="chip ok">Activa</span></td></tr><tr><td>Prospección LinkedIn a 120 gerentes</td><td>Inteligencia comercial</td><td>30 mar</td><td><span class="chip w">En curso</span></td></tr><tr><td>Presencia en feria del sector</td><td>Dirección</td><td>12 abr</td><td><span class="chip">Preparando</span></td></tr><tr><td>Newsletter a clientes actuales</td><td>Contenidos</td><td>18 abr</td><td><span class="chip">Planificada</span></td></tr></table></div>',
    campanas: '<div class="os-cab"><b>Campañas · inversión y resultados</b><span class="demo-tag">Datos de demostración</span></div>' +
      '<div class="kpis"><div class="kpi"><small>Inversión del mes</small><b>1.850 €</b></div><div class="kpi"><small>Contactos</small><b>88</b></div><div class="kpi"><small>Cualificados</small><b>38</b></div><div class="kpi"><small>Coste por cualificado</small><b>49 €</b></div></div>' +
      '<div class="panel"><h4>Por plataforma</h4><div class="barra"><span>Google Ads</span><span class="b"><i style="--v:72%"></i></span><span class="v">52</span></div><div class="barra" style="margin-top:8px"><span>Meta Ads</span><span class="b"><i style="--v:38%"></i></span><span class="v">27</span></div><div class="barra" style="margin-top:8px"><span>LinkedIn Ads</span><span class="b"><i style="--v:14%"></i></span><span class="v">9</span></div></div>',
    seo: '<div class="os-cab"><b>SEO y visibilidad</b><span class="demo-tag">Datos de demostración</span></div>' +
      '<div class="kpis"><div class="kpi"><small>Clics orgánicos · 4 sem.</small><b>1.240</b><em>+18 %</em></div><div class="kpi"><small>Búsquedas en top 10</small><b>46</b></div><div class="kpi"><small>Citas en respuestas de IA</small><b>7</b></div><div class="kpi"><small>Valoración Google</small><b>4,8 ★</b></div></div>' +
      '<div class="panel"><h4>Búsquedas que más crecen</h4><table><tr><th>Búsqueda</th><th>Posición</th><th>Clics</th></tr><tr><td>servicio + ciudad</td><td>3</td><td>212</td></tr><tr><td>empresa de servicio industrial</td><td>5</td><td>96</td></tr><tr><td>precio servicio</td><td>8</td><td>41</td></tr></table></div>',
    comercial: '<div class="os-cab"><b>Prospección y CRM</b><span class="demo-tag">Datos de demostración</span></div>' +
      '<div class="kpis"><div class="kpi"><small>Contactos preparados</small><b>120</b></div><div class="kpi"><small>Respondieron</small><b>23</b></div><div class="kpi"><small>Reuniones</small><b>6</b></div><div class="kpi"><small>Propuestas</small><b>3</b></div></div>' +
      '<div class="panel"><h4>Oportunidades (sincronizadas con el CRM)</h4><table><tr><th>Empresa</th><th>Etapa</th><th>Próximo paso</th></tr><tr><td>Industrias Ejemplo</td><td><span class="chip ok">Propuesta</span></td><td>Llamada el jueves</td></tr><tr><td>Grupo Demostración</td><td><span class="chip w">Reunión</span></td><td>Preparar diagnóstico</td></tr><tr><td>Talleres Muestra</td><td><span class="chip">Contactado</span></td><td>Seguimiento en 7 días</td></tr></table></div>',
    indicadores: '<div class="os-cab"><b>Indicadores · de resultados a decisiones</b><span class="demo-tag">Datos de demostración</span></div>' +
      '<div class="panel"><h4>Embudo del trimestre</h4><div class="barra"><span>Visitas</span><span class="b"><i style="--v:100%"></i></span><span class="v">6.420</span></div><div class="barra" style="margin-top:8px"><span>Contactos</span><span class="b"><i style="--v:42%"></i></span><span class="v">264</span></div><div class="barra" style="margin-top:8px"><span>Cualificados</span><span class="b"><i style="--v:24%"></i></span><span class="v">112</span></div><div class="barra" style="margin-top:8px"><span>Reuniones</span><span class="b"><i style="--v:10%"></i></span><span class="v">31</span></div><div class="barra" style="margin-top:8px"><span>Ventas</span><span class="b"><i style="--v:5%"></i></span><span class="v">9</span></div><p style="margin:12px 0 0;color:var(--ink-500)">Decisión propuesta: reforzar búsqueda local y pausar el anuncio con menor conversión. La aprueba una persona.</p></div>'
  };
  function pintar(k) { if (panel) panel.innerHTML = PANELES[k] || ''; }
  pintar('resumen');
  $$('#os [role=tab]').forEach(function (b, i, todos) {
    b.addEventListener('click', function () {
      todos.forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); x.tabIndex = x === b ? 0 : -1; });
      pintar(b.dataset.p); evento('interaccion_os', { seccion: b.dataset.p });
    });
    b.tabIndex = i === 0 ? 0 : -1;
    b.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return; e.preventDefault();
      var n = todos[(i + k + todos.length) % todos.length]; n.focus(); n.click();
    });
  });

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
