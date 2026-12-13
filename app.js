/* EscalaPro · armador de web + interacciones de la página */
(() => {
  const WA = '5491149142079';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const money = (n) => '$' + Math.round(n).toLocaleString('es-AR');

  // ---------- Catálogo de la bandeja ----------
  // kind: sec = cuenta como sección · inc = incluido, no suma · neg = función del plan Negocio · med = A medida
  const ITEMS = [
    { id: 'portada', name: 'Portada', kind: 'sec', fixed: true, note: 'Tu logo, tu nombre y una frase que te defina.',
      html: '<span class="btag">Portada</span><div class="t">Tu <em>negocio</em></div><span class="pill">Escribinos</span>' },
    { id: 'nosotros', name: 'Quiénes somos', kind: 'sec', note: 'Tu historia en dos líneas. A la gente le gusta saber quién atiende.',
      html: '<span class="btag">Quiénes somos</span><div class="bl w85"></div><div class="bl w70"></div><div class="bl w50"></div>' },
    { id: 'galeria', name: 'Galería', kind: 'sec', note: 'Hasta 10 fotos de tu local, tus productos o tu trabajo.',
      html: '<span class="btag">Galería</span><div class="g"><i></i><i></i><i></i><i></i><i></i><i></i></div>' },
    { id: 'servicios', name: 'Servicios y precios', kind: 'sec', note: 'Lo que ofrecés, con precio claro.',
      html: '<span class="btag">Servicios</span><div class="row-s"><div class="bl w50"></div><b>$ —</b></div><div class="row-s"><div class="bl w40"></div><b>$ —</b></div>' },
    { id: 'mapa', name: 'Mapa y horarios', kind: 'sec', note: 'Dónde estás y cuándo abrís, con el mapa de Google.',
      html: '<span class="btag">Mapa y horarios</span><div class="m"></div>' },
    { id: 'opiniones', name: 'Opiniones', kind: 'sec', note: 'Lo que dicen tus clientes, para dar confianza.',
      html: '<span class="btag">Opiniones</span><div class="stars">★★★★★</div><div class="bl w85"></div><div class="bl w50"></div>' },
    { id: 'preguntas', name: 'Preguntas', kind: 'sec', note: 'Las dudas de siempre, respondidas antes de que te escriban.',
      html: '<span class="btag">Preguntas</span><div class="bl w70"></div><div class="bl w85"></div><div class="bl w40"></div>' },
    { id: 'whatsapp', name: 'Botón de WhatsApp', kind: 'inc', note: 'Un toque y te escriben directo. Viene en todos los planes.',
      html: '<span class="w">✆</span>Escribinos por WhatsApp' },
    { id: 'carta', name: 'Carta o catálogo', kind: 'neg', multi: 10, note: 'Cada toque suma 10 productos más a tu carta o catálogo.',
      html: '<span class="btag">Carta <span class="cnt">10</span></span><div class="row-s"><div class="bl w50"></div><b>$ —</b></div><div class="row-s"><div class="bl w40"></div><b>$ —</b></div>' },
    { id: 'form', name: 'Formulario', kind: 'neg', note: 'Te dejan sus datos y te llegan al mail.',
      html: '<span class="btag">Contacto</span><div class="f"></div><div class="f"></div><div class="fb"></div>' },
    { id: 'google', name: 'Aparecer en Google', kind: 'neg', note: 'La preparamos para que te encuentren cuando te buscan.',
      html: '<span class="btag">En Google</span><div class="gq">tu negocio cerca mío</div><div class="gr">Tu negocio · Sitio oficial</div>' },
    { id: 'turnos', name: 'Turnos o reservas', kind: 'med', note: 'Tus clientes reservan solos, sin llamarte.',
      html: '<span class="btag">Turnos</span><div class="cal">' + '<i></i>'.repeat(3) + '<i class="on"></i>' + '<i></i>'.repeat(5) + '<i class="on"></i>' + '<i></i>'.repeat(4) + '</div>' },
    { id: 'pedidos', name: 'Pedidos online', kind: 'med', note: 'Arman el pedido en la web y te llega listo.',
      html: '<span class="btag">Pedidos</span><div class="cart">Tu pedido · 3 <b>Pedir</b></div>' },
  ];
  const BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  const TAGS = { sec: ['Sección', ''], inc: ['Incluido', 'inc'], neg: ['Plan Negocio', 'neg'], med: ['A medida', 'med'] };

  const state = { qty: { portada: 1 }, mode: 'unico' };

  const stack = $('#stack');
  const tray = $('#tray');
  if (!stack || !tray) return initPage();

  // ---------- Bandeja ----------
  ITEMS.filter((i) => !i.fixed).forEach((it) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.id = it.id;
    const [tag, cls] = TAGS[it.kind];
    b.innerHTML = `<span class="chip-ico"><span class="blk blk-${it.id}">${it.html}</span></span>
      <span class="chip-name">${it.name}</span><span class="chip-tag ${cls}">${tag}</span><span class="chip-badge">1</span>`;
    b.setAttribute('aria-label', `Agregar ${it.name}`);
    b.addEventListener('click', () => add(it.id));
    tray.appendChild(b);
  });

  function add(id, quiet) {
    const it = BY_ID[id];
    const cur = state.qty[id] || 0;
    if (it.multi) {
      if (cur >= it.multi) return nudge(id);
      state.qty[id] = cur + 1;
    } else if (cur) {
      return remove(id); // un segundo toque la saca
    } else {
      state.qty[id] = 1;
    }
    render(id);
    if (!quiet) announce(it);
  }

  function remove(id) {
    const it = BY_ID[id];
    if (!it || it.fixed) return;
    const el = stack.querySelector(`[data-id="${id}"]`);
    const done = () => { delete state.qty[id]; render(); };
    if (el && !reduce) { el.classList.add('out'); setTimeout(done, 300); } else done();
  }

  function nudge(id) {
    const chip = tray.querySelector(`[data-id="${id}"]`);
    chip && (chip.classList.remove('ping'), void chip.offsetWidth, chip.classList.add('ping'));
  }

  function announce(it) {
    const box = $('#just');
    $('#just-name').textContent = it.name;
    $('#just-note').textContent = it.note;
    box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash');
  }

  // ---------- Precio ----------
  function quote() {
    const q = state.qty;
    const has = (k) => ITEMS.some((i) => i.kind === k && q[i.id]);
    const sections = ITEMS.filter((i) => i.kind === 'sec' && q[i.id]).length;
    const products = (q.carta || 0) * 10;
    const tier = has('med') ? 'medida' : has('neg') ? 'negocio' : 'vidriera';
    const lines = [];
    let total = 0, extra = 0, from = false, monthly = false;

    if (state.mode === 'mensual' && tier !== 'medida') {
      monthly = true;
      total = 17900;
      lines.push(['Siempre al día · por mes', money(17900), 'base']);
      lines.push(['1 modificación por mes', 'incluido', 'inc']);
      lines.push(['Hosting', 'incluido', 'inc']);
    } else if (tier === 'vidriera') {
      total = 35000;
      lines.push(['Plan Vidriera · pago único', money(35000), 'base']);
      if (sections > 5) { extra = (sections - 5) * 8000; lines.push([`${sections - 5} sección${sections - 5 > 1 ? 'es' : ''} extra`, '+' + money(extra)]); }
    } else if (tier === 'negocio') {
      total = 89000;
      lines.push(['Plan Negocio · pago único', money(89000), 'base']);
      if (products > 30) { extra = Math.ceil((products - 30) / 10) * 6000; lines.push([`${products - 30} productos más`, '+' + money(extra)]); }
    } else {
      total = 190000; from = true;
      lines.push(['A medida · pago único', 'desde ' + money(190000), 'base']);
    }
    total += monthly ? 0 : extra;

    ITEMS.forEach((i) => {
      if (!q[i.id] || i.fixed) return;
      const label = i.multi ? `${i.name} · ${q[i.id] * 10} productos` : i.name;
      lines.push([label, 'incluido', 'inc']);
    });

    const heavy = sections > 5 || products > 30;
    const plan = monthly ? 'Siempre al día (mensual)' : { vidriera: 'Vidriera', negocio: 'Negocio', medida: 'A medida' }[tier];
    let note;
    if (monthly) note = heavy ? 'Mínimo 6 meses. Con mucho contenido te confirmamos el precio antes de arrancar.' : 'Mínimo 6 meses, sin pago inicial. Te confirmamos el precio antes de arrancar.';
    else if (tier === 'medida') note = 'Se cotiza según lo que necesites. Te pasamos el precio final antes de arrancar.';
    else note = 'Pago único. Precio estimado: te confirmamos el final antes de arrancar.';
    return { tier, plan, lines, total, from, monthly, sections, products, note };
  }

  // ---------- Dibujar ----------
  let shown = 0;
  function render(justAdded) {
    // web armada
    const order = ITEMS.filter((i) => state.qty[i.id]);
    const keep = new Set(order.map((i) => i.id));
    [...stack.children].forEach((el) => keep.has(el.dataset.id) || el.remove());
    order.forEach((it, idx) => {
      let el = stack.querySelector(`[data-id="${it.id}"]`);
      if (!el) {
        el = document.createElement('div');
        el.className = `blk blk-${it.id}` + (it.fixed ? ' fixed' : '');
        el.dataset.id = it.id;
        el.innerHTML = it.html;
        if (!it.fixed) {
          el.setAttribute('role', 'button');
          el.tabIndex = 0;
          el.setAttribute('aria-label', `Quitar ${it.name}`);
          el.addEventListener('click', () => remove(it.id));
          el.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), remove(it.id)));
        }
        if (!reduce && it.id === justAdded) el.classList.add('drop');
      } else if (it.id === justAdded && !reduce) {
        el.classList.remove('drop'); void el.offsetWidth; el.classList.add('drop');
      }
      const cnt = el.querySelector('.cnt');
      if (cnt) cnt.textContent = state.qty[it.id] * 10;
      if (stack.children[idx] !== el) stack.insertBefore(el, stack.children[idx] || null);
    });
    fit();

    // bandeja
    tray.querySelectorAll('.chip').forEach((c) => {
      const n = state.qty[c.dataset.id] || 0;
      c.classList.toggle('on', n > 0);
      c.querySelector('.chip-badge').textContent = BY_ID[c.dataset.id].multi ? n * 10 : '✓';
      c.setAttribute('aria-pressed', n > 0 ? 'true' : 'false');
    });

    // regla
    const q = quote();
    const pct = Math.min(100, 8 + q.sections * 9 + (q.products / 10) * 3 + (order.length - q.sections) * 4);
    $('#ruler-fill').style.height = pct + '%';
    const lab = $('#ruler-label');
    lab.style.bottom = `calc(${pct}% - 6px)`;
    lab.textContent = `${q.sections} ${q.sections === 1 ? 'sección' : 'secciones'}`;

    // ticket
    const ul = $('#t-lines');
    ul.innerHTML = '';
    q.lines.forEach(([a, b, cls]) => {
      const li = document.createElement('li');
      if (cls) li.className = cls;
      li.innerHTML = '<span></span><span></span>';
      li.children[0].textContent = a;
      li.children[1].textContent = b;
      ul.appendChild(li);
    });
    $('#t-sum').innerHTML = `<span>${q.sections} secciones${q.products ? ' · ' + q.products + ' productos' : ''}</span><span>${q.plan}</span>`;
    $('#t-note').textContent = q.note;
    const mBtn = document.querySelector('.t-mode [data-mode="mensual"]');
    mBtn.disabled = q.tier === 'medida';
    mBtn.title = q.tier === 'medida' ? 'Las webs a medida se cotizan con pago único' : '';
    if (q.tier === 'medida' && state.mode === 'mensual') setMode('unico');
    countTo(q);

    // botones de pedido
    const names = order.filter((i) => !i.fixed).map((i) => (i.multi ? `${i.name} (${state.qty[i.id] * 10} productos)` : i.name));
    const totalTxt = (q.from ? 'desde ' : '') + money(q.total) + (q.monthly ? ' por mes' : '');
    const msg = `Hola EscalaPro, armé mi web en la página.\nPlan: ${q.plan}\nIncluye: Portada${names.length ? ', ' + names.join(', ') : ''}\nTotal estimado: ${totalTxt}\n¿Me pasan el precio final?`;
    $('#t-wa').href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
    $('#t-form').onclick = () => {
      const sel = $('#f-plan');
      if (sel) sel.value = q.plan;
      const ta = $('#f-msg');
      if (ta && !ta.value.trim()) ta.value = `Armé mi web en la página: Portada${names.length ? ', ' + names.join(', ') : ''}. Total estimado: ${totalTxt}.`;
    };
  }

  function countTo(q) {
    const el = $('#t-total');
    const box = el.parentElement;
    const target = q.total;
    const pre = q.from ? '<small>desde </small>' : '';
    const post = q.monthly ? '<small>/mes</small>' : '';
    if (target === shown || reduce) { shown = target; el.innerHTML = pre + money(target) + post; return; }
    box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump');
    const from = shown, t0 = performance.now(), dur = 520;
    shown = target;
    const final = () => { if (shown === target) el.innerHTML = pre + money(target) + post; };
    const step = () => {
      if (shown !== target) return;
      const k = Math.max(0, Math.min(1, (performance.now() - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
      el.innerHTML = pre + money(from + (target - from) * e) + post;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(final, dur + 120); // por si el navegador frena la animación
  }

  function fit() {
    const screen = stack.parentElement;
    stack.style.transform = 'none';
    const s = Math.min(1, (screen.clientHeight - 4) / stack.scrollHeight);
    stack.style.transform = s < 1 ? `scale(${s})` : 'none';
  }
  window.addEventListener('resize', fit);

  function setMode(m) {
    state.mode = m;
    document.querySelectorAll('.t-mode button').forEach((b) => {
      const on = b.dataset.mode === m;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  document.querySelectorAll('.t-mode button').forEach((b) => b.addEventListener('click', () => { setMode(b.dataset.mode); render(); }));

  $('#t-reset').addEventListener('click', () => {
    state.qty = { portada: 1 };
    setMode('unico');
    announce(BY_ID.portada);
    render();
  });

  $('#t-num').textContent = String(100 + Math.floor(Math.random() * 900)).padStart(3, '0');

  // arranque: se arma sola una web de ejemplo
  render();
  const preset = ['galeria', 'mapa', 'whatsapp'];
  if (reduce) { preset.forEach((id) => add(id, true)); announce(BY_ID.whatsapp); }
  else preset.forEach((id, i) => setTimeout(() => add(id), 700 + i * 650));

  initPage();

  // ---------- Resto de la página ----------
  function initPage() {
    const nav = $('#nav');
    if (nav) {
      const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    const els = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !reduce) {
      const io = new IntersectionObserver((ents) => ents.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      els.forEach((el) => io.observe(el));
    } else els.forEach((el) => el.classList.add('in'));

    const typed = $('#typed');
    if (typed && !reduce) {
      const words = ['tunegocio.com.ar', 'tucafeteria.com.ar', 'tugimnasio.com.ar', 'tuestudio.com.ar'];
      let w = 0, c = words[0].length, del = true;
      const tick = () => {
        const word = words[w];
        if (del) { c--; if (c <= 0) { del = false; w = (w + 1) % words.length; } }
        else { c++; if (c >= words[w].length) { del = true; typed.textContent = words[w]; return setTimeout(tick, 1800); } }
        typed.textContent = words[w].slice(0, Math.max(c, 0));
        setTimeout(tick, del ? 45 : 85);
      };
      setTimeout(tick, 2200);
    }

    const form = $('#contact-form');
    const status = $('#form-status');
    if (!form) return;
    const aceptaBox = $('#f-acepta');
    aceptaBox && aceptaBox.addEventListener('change', () => {
      if (aceptaBox.checked) {
        $('#consent').classList.remove('err');
        if (status.classList.contains('err')) { status.textContent = ''; status.className = 'form-status'; }
      }
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('.form-submit');
      const acepta = $('#f-acepta');
      const consent = $('#consent');
      if (!acepta || !acepta.checked) {
        status.textContent = 'Para enviar tenés que aceptar la política de privacidad.';
        status.className = 'form-status err';
        consent && consent.classList.add('err');
        acepta && acepta.focus();
        return;
      }
      const raw = Object.fromEntries(new FormData(form).entries());
      const plan = raw.plan ? 'Plan: ' + raw.plan + '\n' : '';
      const data = { nombre: raw.nombre, contacto: raw.contacto, rubro: raw.rubro, mensaje: plan + (raw.mensaje || ''), empresa: raw.empresa, acepta: true };
      status.textContent = '';
      status.className = 'form-status';
      btn.disabled = true;
      btn.querySelector('.btn-label').textContent = 'Enviando...';
      try {
        const res = await fetch('/api/contacto', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        const body = await res.json().catch(() => ({}));
        if (res.ok) {
          status.textContent = '¡Listo! Te escribimos a la brevedad.';
          status.className = 'form-status ok';
          form.reset();
        } else {
          status.textContent = (typeof body.detail === 'string' && body.detail) || 'Revisá los datos o escribinos por WhatsApp.';
          status.className = 'form-status err';
        }
      } catch (err) {
        status.textContent = 'No pudimos enviar tu mensaje. Probá por WhatsApp.';
        status.className = 'form-status err';
      } finally {
        btn.disabled = false;
        btn.querySelector('.btn-label').textContent = 'Enviar';
      }
    });
  }
})();
