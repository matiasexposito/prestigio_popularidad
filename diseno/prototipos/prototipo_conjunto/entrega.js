/* P&P — Entrega 1: pequeños ajustes de la capa que une las tres versiones. */
(function () {
  'use strict';
  const PP = window.PP;

  // La portada: si ya hay una canción analizada, "Ingresar" pasa a "Continuar" y vuelve al resultado
  PP.PINTAR.portada = () => {
    const b = document.getElementById('btn-ingresar');
    if (!b) return;
    const sigue = !!(PP.estado && PP.estado.analisis);
    const txt = sigue ? 'Continuar' : 'Ingresar';
    if (b.textContent !== txt) b.textContent = txt;
    b.setAttribute('href', sigue ? '#resultado' : '#bienvenida');
  };
  PP.PINTAR.portada();

  // Desde Historia, Cómo lo hicimos y Nosotros: si ya hay una canción analizada, el botón
  // vuelve al resultado en vez de mandar a subir otra.
  const volver = () => {
    const sigue = !!(PP.estado && PP.estado.analisis);
    document.querySelectorAll('.volver-app').forEach(a => {
      a.setAttribute('href', sigue ? '#resultado' : '#subir');
      a.textContent = sigue ? (a.classList.contains('boton') ? 'Volver a mi resultado' : 'Volver a mi resultado →')
                            : (a.classList.contains('boton') ? 'Probar la app' : 'Probar la app →');
    });
  };
  addEventListener('hashchange', volver);
  volver();
  // Las páginas largas (historia, cómo lo hicimos, nosotros) arrancan siempre arriba
  addEventListener('hashchange', () => {
    document.querySelectorAll('.cuerpo-scroll').forEach(c => { c.scrollTop = 0; });
  });
  // Los dos mundos: dos pilas de tarjetas (videos a la izquierda, texto a la derecha).
  // Tocar cualquier tarjeta, la de adelante o la de atrás, pasa al otro mundo en las dos pilas.
  // Además cambian solas cada 10 segundos (si la persona no pidió menos movimiento) y tocar reinicia la cuenta.
  const mundos = document.querySelector('.mundos-cuerpo');
  if (mundos) {
    const cartas = Array.from(mundos.querySelectorAll('.carta'));
    const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const CADA = 10000;
    const abierta = () => mundos.closest('.pantalla').classList.contains('activa');
    const otro = () => (mundos.dataset.mundo === 'prestigio' ? 'popularidad' : 'prestigio');
    let reloj = null;
    const arrancar = () => {
      clearInterval(reloj); reloj = null;
      if (QUIETO || document.hidden || !abierta()) return;
      reloj = setInterval(() => elegir(otro()), CADA);
    };
    const videos = () => {
      cartas.forEach(c => {
        const v = c.querySelector('video');
        if (!v) return;
        if (abierta() && !QUIETO && c.classList.contains('adelante')) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
        else v.pause();
      });
      arrancar();
    };
    const elegir = m => {
      mundos.dataset.mundo = m;
      const aviso = `Ver el mundo de${m === 'prestigio' ? ' la popularidad' : 'l prestigio'}`;
      cartas.forEach(c => {
        const adelante = c.dataset.mundo === m;
        c.classList.toggle('adelante', adelante);
        c.classList.toggle('atras', !adelante);
        c.setAttribute('aria-label', aviso);
        if (c.tagName !== 'BUTTON') { c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button'); }
      });
      videos();
    };
    cartas.forEach(c => {
      c.addEventListener('click', () => elegir(otro()));
      c.addEventListener('keydown', e => {
        if (c.tagName !== 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); elegir(otro()); }
      });
    });
    elegir(mundos.dataset.mundo || 'popularidad');
    PP.PINTAR.bienvenida = videos;
    addEventListener('hashchange', videos);
    document.addEventListener('visibilitychange', arrancar);
  }

  /* ---------- Menús desplegables (29/11/2026) ----------
     En las pantallas de la canción, el menú de arriba se divide en dos: "Menú" (la app) y
     "El origen" (Historia, Cómo lo hicimos, Nosotros). Solo puede estar abierto uno: abrir uno
     cierra el otro. Se cierran al elegir una opción, al tocar afuera, con Escape o al cambiar de pantalla. */
  const cerrarMenus = (salvo) => {
    document.querySelectorAll('.menu-desp.abierto').forEach(m => {
      if (m === salvo) return;
      m.classList.remove('abierto');
      m.querySelector('.menu-boton').setAttribute('aria-expanded', 'false');
    });
  };
  document.addEventListener('click', e => {
    const boton = e.target.closest('.menu-boton');
    if (boton) {
      const m = boton.closest('.menu-desp'), abrir = !m.classList.contains('abierto');
      cerrarMenus(m);
      m.classList.toggle('abierto', abrir);
      boton.setAttribute('aria-expanded', String(abrir));
      return;
    }
    if (!e.target.closest('.menu-lista') || e.target.closest('.menu-lista a')) cerrarMenus();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const abierto = document.querySelector('.menu-desp.abierto');
    if (abierto) { cerrarMenus(); abierto.querySelector('.menu-boton').focus(); }
  });
  addEventListener('hashchange', () => cerrarMenus());

  // Un solo audio de fondo a la vez: los videos van sin sonido, así que no hay nada más que cuidar.
  // Si el navegador pide "reducir movimiento", loco.js y videos.js ya no animan.
})();
