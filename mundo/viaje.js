{
  const AQUI = new URL('.', document.currentScript.src), RAIZ = new URL(document.body.dataset.raiz || './', location.href);
  const $$ = s => [...document.querySelectorAll(s)];
  const EN = document.documentElement.lang === 'en';
  const FPS = 24, TOTAL = 648;
  // Cuadros del video donde vive cada mundo. Al terminar la nieve el video vuelve al mar.
  const TODOS = [
    {id: 'mar',      de: 0,   a: 140},
    {id: 'selva',    ini: 250, de: 196, a: 342},
    {id: 'nieve',    ini: 470, de: 400, a: 560},
    {id: 'contacto', de: 0,   a: 140},
  ];
  const MUNDOS = $$('.mundo').map(s => TODOS.find(m => m.id === s.dataset.mundo));
  const secciones = $$('.mundo');
  const enlaces = $$('nav a');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const archivo = new URL(matchMedia('(max-width: 760px) and (orientation: portrait)').matches ? 'viaje-celular.mp4' : 'viaje.mp4', AQUI).href;
  let [cerca, otro] = $$('#viaje video');
  let meta = 0, llego = true, ocupado = false, desde = 0, durmiendo = false, listo = false;

  const cuadro = () => cerca.currentTime * FPS;
  const dentro = (m, f) => f >= m.de && f <= m.a;
  const andar = v => { if (!quieto) v.play().catch(() => {}); };

  function mostrar() {
    llego = true; cerca.playbackRate = 1;
  }

  // Cambia de punto del video fundiendo una copia con la otra.
  function saltar(f) {
    if (ocupado) return;
    ocupado = true;
    const nuevo = otro, viejo = cerca;
    let hecho = false;
    const listo = () => {
      if (hecho) return; hecho = true;
      nuevo.playbackRate = 1; andar(nuevo);
      nuevo.classList.add('ve'); viejo.classList.remove('ve');
      cerca = nuevo; otro = viejo;
      setTimeout(() => { viejo.pause(); ocupado = false; }, 450);
    };
    const buscar = () => { nuevo.addEventListener('seeked', listo, {once: true}); nuevo.currentTime = f / FPS + .001; };
    if (!nuevo.src) nuevo.src = archivo;
    if (nuevo.readyState >= 1) buscar(); else { nuevo.addEventListener('loadedmetadata', buscar, {once: true}); nuevo.load(); }
    setTimeout(() => { if (!hecho) { hecho = true; ocupado = false; } }, 4000);
  }

  function ir(i) {
    if (i === meta) return;
    const baja = i > meta;
    meta = i; llego = false; desde = performance.now();
    document.body.dataset.ahora = secciones[i].dataset.mundo;
    secciones.forEach((s, n) => s.classList.toggle('ve', n === i));
    enlaces.forEach(a => a.hash === '#' + secciones[i].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    if (!listo) return;
    const m = MUNDOS[i], falta = (m.de - cuadro() + TOTAL) % TOTAL;
    if (dentro(m, cuadro())) return;
    if (quieto || !baja) saltar(m.de + 2);
    else if (falta > 52) saltar((m.de - 38 + TOTAL) % TOTAL);   // entra justo antes de la frontera
  }

  function latido() {
    if (!listo) return;
    // Si la escena ya no se ve, el video descansa.
    const tapado = MUNDOS.length === 1 && scrollY > secciones[0].offsetHeight + 60;
    if (tapado) { cerca.pause(); durmiendo = true; return; }
    if (durmiendo) andar(cerca);
    durmiendo = false;
    const m = MUNDOS[meta], en = dentro(m, cuadro());
    if (!llego) {
      if (en && !ocupado || performance.now() - desde > 1500) mostrar();
      else if (!ocupado) {
        // cruza caminando hasta el mundo nuevo
        if ((m.de - cuadro() + TOTAL) % TOTAL > 130) saltar(m.de + 2); else cerca.playbackRate = 3;
      }
    } else if (!en && !quieto) saltar(m.de);
  }

  cerca.src = archivo;
  if (MUNDOS[0].ini) cerca.addEventListener('loadedmetadata', () => { cerca.currentTime = MUNDOS[0].ini / FPS + .001; }, {once: true});
  cerca.addEventListener(MUNDOS[0].ini ? 'seeked' : 'loadeddata', () => { listo = true; cerca.style.transition = 'none'; cerca.classList.add('ve'); setTimeout(() => $$('#viaje video').forEach(v => v.style.transition = ''), 300); andar(cerca); }, {once: true});
  // La segunda copia queda lista antes de que haga falta.
  cerca.addEventListener('canplaythrough', () => { if (!otro.src) { otro.preload = 'auto'; otro.src = archivo; } }, {once: true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) andar(cerca); });
  addEventListener('pointerdown', () => { if (cerca.paused) andar(cerca); }, {passive: true});
  mostrar();
  setInterval(latido, 80);

  const ojo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) ir(secciones.indexOf(e.target)); }), {rootMargin: '-50% 0px -50% 0px'});
  secciones.forEach(s => ojo.observe(s));

  // Con mouse: al dejar de girar la rueda, la pagina sigue hacia donde ibas y termina en una seccion completa.
  // En pantallas tactiles eso ya lo hace el navegador.
  if (secciones.length > 1 && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.documentElement.style.scrollSnapType = 'none';
    const altos = () => secciones.map(s => Math.round(s.getBoundingClientRect().top + scrollY));
    let base = scrollY, espera;
    const asentar = () => {
      const y = scrollY, t = altos();
      const larga = secciones.some((s, i) => y > t[i] && y + innerHeight < t[i] + s.offsetHeight - 2);
      if (larga || t.some(v => Math.abs(v - y) < 3)) { base = y; return; }
      const va = y - base, cerca = t.reduce((a, b) => Math.abs(b - y) < Math.abs(a - y) ? b : a);
      const fin = Math.abs(va) < innerHeight * .05 ? cerca : va > 0 ? t.find(v => v > y) ?? t[t.length - 1] : [...t].reverse().find(v => v < y) ?? 0;
      scrollTo({top: fin, behavior: quieto ? 'auto' : 'smooth'});
    };
    addEventListener('scroll', () => { clearTimeout(espera); espera = setTimeout(asentar, 110); }, {passive: true});
    addEventListener('resize', () => { base = altos()[meta]; scrollTo({top: base, behavior: 'instant'}); });
  }
  // Ultimo video: el mismo archivo que el repositorio ya actualiza solo.
  if ($$('[data-video]').length) fetch(new URL('latest-video.json', RAIZ), {cache: 'no-cache'}).then(r => r.json()).then(v => {
    if (!/^[\w-]{11}$/.test(v.id) || typeof v.title !== 'string') return;
    $$('[data-video]').forEach(a => a.href = 'https://www.youtube.com/watch?v=' + v.id);
    $$('[data-video-titulo]').forEach(e => e.textContent = v.title);
    $$('[data-video-foto]').forEach(e => {
      const chica = 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg', gran = 'https://i.ytimg.com/vi/' + v.id + '/maxresdefault.jpg';
      e.onerror = () => { e.onerror = null; e.src = chica; };
      e.src = e.dataset.videoFoto === 'grande' ? gran : chica;
    });
  }).catch(() => {});

  // Idioma: recuerda el que se eligio y, en la portada, sigue en el mismo mundo
  const elegir = a => {
    try { localStorage.setItem('idioma', a.lang); } catch {}
    if (secciones[meta].id) a.hash = secciones[meta].id;
  };
  $$('.idiomas a').forEach(a => ['click', 'auxclick'].forEach(e => a.addEventListener(e, () => elegir(a))));

  // Fotos de cada trabajo
  $$('.tiras button').forEach(b => {
    b.addEventListener('click', () => {
      const obra = b.closest('.obra'), foto = b.querySelector('img'), gran = obra.querySelector('.grande');
      gran.src = foto.src; gran.alt = foto.alt;
      obra.querySelectorAll('.tiras button').forEach(o => o.setAttribute('aria-pressed', o === b));
    });
    b.querySelector('img').addEventListener('error', () => { b.hidden = true; });
  });

  // Filtros del catalogo
  $$('.filtros').forEach(f => {
    const obras = $$('.obra'), vacio = document.querySelector('.vacio');
    f.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      f.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b));
      obras.forEach(o => { o.hidden = b.value !== 'todo' && o.dataset.tipo !== b.value; });
      vacio.hidden = obras.some(o => !o.hidden);
      vacio.querySelector('p').textContent = b.dataset.vacio || '';
    });
  });

  $$('.copiar').forEach(b => b.addEventListener('click', async () => {
    const caja = b.closest('.contacto') || b.closest('.mundo'), aviso = caja.querySelector('.aviso');
    try { await navigator.clipboard.writeText('gunxelmc'); aviso.textContent = EN ? 'Copied, find me on Discord with this name' : 'Copiado, búscame así en Discord'; }
    catch { getSelection().selectAllChildren(caja.querySelector('.usuario')); aviso.textContent = EN ? 'It is selected now, copy it and find me on Discord' : 'Ya quedó seleccionado, cópialo y búscame en Discord'; }
  }));
}
