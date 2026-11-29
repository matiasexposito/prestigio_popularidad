/* =========================================================
   P&P — capa de vista
   Las cuentas viven en logica.js y el mapa en mapa.js, los dos
   tomados del prototipo de Diogenes. Este archivo solo decide
   que se muestra y como, siguiendo el diseno que armamos.
   ========================================================= */
(function () {
  'use strict';

  const PP = window.PP;
  const { M, R, INFO, SLIDERS, la, La,
          valorCorto, valorLargo, puntajes, aportes, conflicto, zona, mapa } = PP;

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const signo = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n));
  const MOVIMIENTO = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Chrome en Windows no tiene guionado en espanol, asi que el unico nombre
  // que no entra en una columna lleva su corte puesto a mano (guion blando).
  const CORTES = { instrumentalidad: 'instrumen­talidad' };
  const nombreRasgo = k => CORTES[INFO[k].nombre] || INFO[k].nombre;

  /* ================= Estado ================= */

  function leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } }

  /* Las cuentas se guardan en este navegador (decisión del 24/11: no hay servidor de cuentas).
     pp_cuentas = { "mail@dominio": { nombre, email, creada, ultimoIngreso, ingresoAnterior, ingresos, historial: [...] } }
     pp_sesion  = el email de la cuenta abierta */
  const CUENTAS = leer('pp_cuentas') || {};
  (function migrar() {
    // La versión anterior guardaba un solo usuario en pp_usuario. Si tenía un email válido, pasa a ser una cuenta.
    const viejo = leer('pp_usuario');
    if (!viejo) return;
    const mail = String(viejo.email || '').trim().toLowerCase();
    if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(mail) && !CUENTAS[mail]) {
      const ahora = new Date().toISOString();
      CUENTAS[mail] = { nombre: viejo.nombre || 'vos', email: mail, creada: ahora, ultimoIngreso: ahora, ingresoAnterior: null, ingresos: 1, historial: [] };
      guardar('pp_cuentas', CUENTAS);
      if (!leer('pp_sesion')) guardar('pp_sesion', mail);
    }
    try { localStorage.removeItem('pp_usuario'); } catch { /* nada */ }
  })();
  const guardarCuentas = () => guardar('pp_cuentas', CUENTAS);

  const S = {
    usuario: CUENTAS[leer('pp_sesion')] || null,   // la cuenta abierta
    analisis: null,     // { id, titulo, artista, rasgos, fuente, ... } — la canción que se está mirando
    sim: null,          // rasgos modificados en el simulador
    eje: 'prestigio',   // cual se muestra en el desglose
  };

  /* ================= Navegacion ================= */

  const CON_ANALISIS = ['resultado', 'desglose', 'simulador', 'asistente'];
  const PINTAR = {};

  function ruta() {
    const r = (location.hash || '#portada').slice(1);
    if (!$(`[data-ruta="${r}"]`)) return 'portada';
    if (CON_ANALISIS.includes(r) && !S.analisis) return S.usuario ? 'subir' : 'cuenta';
    if ((r === 'subir' || r === 'historial') && !S.usuario) return 'cuenta';
    if (r === 'cuenta' && S.usuario) return 'subir';      // ya entró: no le volvemos a pedir los datos
    return r;
  }

  function render() {
    const r = ruta();
    if (location.hash.slice(1) !== r) { location.replace('#' + r); return; }
    $$('.pantalla').forEach(p => p.classList.toggle('activa', p.dataset.ruta === r));
    document.body.scrollTop = 0;
    // "Historial" aparece en el menú solo cuando hay una cuenta abierta
    $$('.enlace-historial').forEach(a => { a.hidden = !S.usuario; });
    if (PINTAR[r]) PINTAR[r]();
  }

  // Ir a una pantalla aunque ya estemos en ella (por ejemplo, saltar de canción desde el mini historial)
  function ir(r) {
    if (location.hash.slice(1) === r) render();
    else location.hash = '#' + r;
  }

  addEventListener('hashchange', render);

  // Lo que usan los módulos que se suman después (The Engineer, la capa de la entrega)
  PP.estado = S; PP.PINTAR = PINTAR; PP.render = render;

  /* (1 · La portada la dibuja galaxia.js) */

  /* ================= 3 · Crear cuenta ================= */

  // Validación del email: que tenga forma de email y, si el dominio parece mal tipeado, sugerir el correcto.
  const DOMINIOS = ['gmail.com', 'hotmail.com', 'hotmail.com.ar', 'outlook.com', 'yahoo.com', 'yahoo.com.ar',
                    'icloud.com', 'live.com', 'live.com.ar', 'udesa.edu.ar'];
  function distancia(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function revisarEmail(valor) {
    const v = valor.trim().toLowerCase();
    if (!v) return { error: 'Escribí tu email.' };
    if (/\s/.test(v)) return { error: 'El email no puede tener espacios.' };
    if (!/^[^@]+@[^@]+$/.test(v)) return { error: 'Al email le falta la @, o tiene más de una. Por ejemplo: nombre@gmail.com.' };
    if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(v)) return { error: 'Ese email no está completo. Revisá lo que va después de la @, por ejemplo: gmail.com.' };
    const [usuario, dominio] = v.split('@');
    if (!DOMINIOS.includes(dominio)) {
      const cerca = DOMINIOS.find(d => distancia(d, dominio) <= 2);
      if (cerca) return { email: v, sugerencia: `${usuario}@${cerca}` };
    }
    return { email: v };
  }

  const formCuenta = $('#form-cuenta'), pantallaCuenta = $('[data-ruta="cuenta"]');
  let sugerenciaVista = '';   // si ya le sugerimos un cambio y lo deja igual, respetamos lo que escribió

  function mostrarError(campo, texto, html) {
    const p = $(`#error-${campo}`), inp = formCuenta[campo];
    if (!texto && !html) { p.hidden = true; p.innerHTML = ''; inp.removeAttribute('aria-invalid'); return; }
    if (html) p.innerHTML = html; else p.textContent = texto;
    p.hidden = false;
    inp.setAttribute('aria-invalid', 'true');
  }
  ['nombre', 'email', 'codigo'].forEach(c => formCuenta[c].addEventListener('input', () => mostrarError(c)));
  $('#error-email').addEventListener('click', e => {
    const b = e.target.closest('[data-usar]');
    if (!b) return;
    formCuenta.email.value = b.dataset.usar;
    mostrarError('email');
    formCuenta.email.focus();
  });

  const entrando = () => pantallaCuenta.classList.contains('entrando');
  function modoCuenta(entrar) {
    pantallaCuenta.classList.toggle('entrando', entrar);
    pantallaCuenta.classList.remove('verificando');
    pendiente = null;
    mostrarError('nombre'); mostrarError('email'); mostrarError('codigo');
    formCuenta.nombre.required = !entrar;
    (entrar ? formCuenta.email : formCuenta.nombre).focus({ preventScroll: true });
  }
  $('#ir-entrar').addEventListener('click', () => modoCuenta(true));
  $('#ir-crear').addEventListener('click', () => modoCuenta(false));

  function abrirSesion(cuenta, nueva) {
    const ahora = new Date().toISOString();
    if (nueva) { cuenta.creada = ahora; cuenta.ingresos = 0; cuenta.historial = []; }
    cuenta.ingresoAnterior = cuenta.ultimoIngreso || null;
    cuenta.ultimoIngreso = ahora;
    cuenta.ingresos = (cuenta.ingresos || 0) + 1;
    CUENTAS[cuenta.email] = cuenta;
    guardarCuentas();
    guardar('pp_sesion', cuenta.email);
    S.usuario = cuenta;
    S.analisis = null; S.sim = null;
    retomarUltima();
    location.hash = '#subir';
  }

  /* ----- Código por mail al crear la cuenta (29/11/2026) -----
     api/codigo.js manda un código de 6 números con Resend y después lo comprueba.
     Si el servidor todavía no tiene Resend configurado, la cuenta se crea sin código. */
  let pendiente = null, esperaReenvio = 0;
  const pedirAlServidor = async datos => {
    try {
      const r = await fetch('/api/codigo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
      const j = await r.json().catch(() => ({}));
      return r.status === 429 ? { ok: false, motivo: 'limite' } : j;
    } catch { return { ok: false, motivo: 'red' }; }
  };
  const ocupado = (boton, texto) => { boton.dataset.texto ??= boton.textContent; boton.disabled = !!texto; boton.textContent = texto || boton.dataset.texto; };

  async function enviarCodigo(nombre, email, reenvio) {
    const boton = reenvio ? $('#reenviar-codigo') : $('#boton-crear');
    ocupado(boton, reenvio ? 'Reenviando…' : 'Mandando el código…');
    const r = await pedirAlServidor({ accion: 'enviar', email, nombre });
    ocupado(boton);
    if (r.disponible === false) {          // sin Resend configurado: como antes
      console.warn('[P&P] verificación por mail no configurada: la cuenta se crea sin código');
      abrirSesion({ nombre, email }, true); formCuenta.reset(); sugerenciaVista = ''; return;
    }
    if (!r.ok) {
      const t = r.motivo === 'limite' ? 'Pediste muchos códigos seguidos. Esperá unos minutos y probá de nuevo.'
        : 'No pudimos mandarte el mail. Revisá que el email esté bien escrito o probá de nuevo en un rato.';
      mostrarError(reenvio ? 'codigo' : 'email', t);
      return;
    }
    pendiente = { nombre, email, token: r.token };
    esperaReenvio = Date.now() + 30000;
    $('#codigo-aviso').innerHTML = `Te mandamos un código ${reenvio ? 'nuevo ' : ''}de 6 números a <b>${esc(email)}</b>. Si no lo ves, fijate en el correo no deseado.`;
    pantallaCuenta.classList.add('verificando');
    formCuenta.codigo.value = '';
    mostrarError('codigo');
    formCuenta.codigo.focus({ preventScroll: true });
  }

  async function verificarCodigo() {
    const codigo = formCuenta.codigo.value.replace(/[^0-9]/g, '');
    if (codigo.length !== 6) { mostrarError('codigo', 'El código tiene 6 números.'); formCuenta.codigo.focus({ preventScroll: true }); return; }
    const boton = $('#boton-verificar');
    ocupado(boton, 'Verificando…');
    const r = await pedirAlServidor({ accion: 'verificar', email: pendiente.email, codigo, token: pendiente.token });
    ocupado(boton);
    if (r.ok) { const { nombre, email } = pendiente; abrirSesion({ nombre, email }, true); formCuenta.reset(); sugerenciaVista = ''; return; }
    mostrarError('codigo', r.motivo === 'vencido' ? 'El código venció. Tocá "Reenviar el código" y te mandamos otro.'
      : r.motivo === 'limite' ? 'Probaste muchas veces. Esperá unos minutos.'
      : r.motivo === 'red' ? 'No hay conexión. Probá de nuevo.'
      : 'Ese código no es el que te mandamos. Revisalo y probá de nuevo.');
    formCuenta.codigo.focus({ preventScroll: true });
  }

  $('#reenviar-codigo').addEventListener('click', () => {
    if (!pendiente) return;
    const falta = Math.ceil((esperaReenvio - Date.now()) / 1000);
    if (falta > 0) { mostrarError('codigo', `Podés pedir otro código en ${falta} segundos.`); return; }
    enviarCodigo(pendiente.nombre, pendiente.email, true);
  });
  $('#cambiar-mail').addEventListener('click', () => { modoCuenta(false); formCuenta.email.focus({ preventScroll: true }); });

  formCuenta.addEventListener('submit', e => {
    e.preventDefault();
    if (pantallaCuenta.classList.contains('verificando') && pendiente) { verificarCodigo(); return; }
    mostrarError('nombre'); mostrarError('email');
    const nombre = formCuenta.nombre.value.trim();
    const r = revisarEmail(formCuenta.email.value);
    let mal = false;
    if (!entrando() && !nombre) { mostrarError('nombre', 'Escribí cómo querés que te llamemos.'); mal = true; }
    if (r.error) { mostrarError('email', r.error); mal = true; }
    else if (r.sugerencia && sugerenciaVista !== r.email) {
      sugerenciaVista = r.email;
      mostrarError('email', null, `¿Quisiste decir <b>${esc(r.sugerencia)}</b>? <button type="button" data-usar="${esc(r.sugerencia)}">Usar este</button>. Si el tuyo está bien, tocá el botón de nuevo.`);
      mal = true;
    }
    if (mal) { formCuenta.querySelector('[aria-invalid="true"]')?.focus({ preventScroll: true }); return; }

    const existe = CUENTAS[r.email];
    if (entrando()) {
      if (!existe) {
        mostrarError('email', null, `No hay ninguna cuenta con ese email en este navegador. <button type="button" id="crear-con-este">Crear una con este email</button>.`);
        $('#crear-con-este').addEventListener('click', () => { modoCuenta(false); });
        return;
      }
      abrirSesion(existe, false);
    } else {
      if (existe) {
        mostrarError('email', null, `Ya hay una cuenta con ese email. <button type="button" id="entrar-con-este">Entrar con esa cuenta</button>.`);
        $('#entrar-con-este').addEventListener('click', () => { modoCuenta(true); });
        return;
      }
      enviarCodigo(nombre, r.email, false);
      return;
    }
    formCuenta.reset();
    sugerenciaVista = '';
  });

  PINTAR.cuenta = () => { modoCuenta(entrando()); };

  /* ================= Historial de canciones ================= */
  // Cada análisis queda guardado en la cuenta: los rasgos medidos (no el audio) y los cambios del simulador.
  // Así se puede volver a cualquier canción, o saltar entre versiones de la misma, y seguir donde quedó.

  const MAX_HISTORIAL = 200;
  const historial = () => (S.usuario && S.usuario.historial) || [];
  const mismaCancion = (x, a) => x.titulo === a.titulo && x.artista === a.artista;

  function agregarAlHistorial(a) {
    if (!S.usuario) return;
    const p = PP.puntajesDe(a);
    const h = S.usuario.historial || (S.usuario.historial = []);
    // Una canción de la base buscada dos veces no es otra versión: sube al principio en vez de repetirse
    const repetida = a.fuente === 'dataset' ? h.findIndex(x => x.fuente === 'dataset' && mismaCancion(x, a)) : -1;
    if (repetida >= 0) {
      const [x] = h.splice(repetida, 1);
      x.fecha = new Date().toISOString();
      h.unshift(x);
      a.id = x.id;
      S.sim = x.sim ? { ...x.sim } : null;
    } else {
      a.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      h.unshift({ ...a, fecha: new Date().toISOString(), sim: null, pres: Math.round(p.pres.v), pop: Math.round(p.pop.v) });
      h.length = Math.min(h.length, MAX_HISTORIAL);
    }
    S.usuario.actual = a.id;
    guardarCuentas();
  }

  function abrirDelHistorial(id) {
    const x = historial().find(e => e.id === id);
    if (!x) return;
    const { fecha, sim, pres, pop, ...a } = x;
    S.analisis = a;              // un objeto nuevo: The Engineer arranca una charla nueva para esta canción
    S.sim = sim ? { ...sim } : null;
    S.usuario.actual = id;
    guardarCuentas();
    ir('resultado');
  }

  // Los cambios del simulador se guardan en la canción que se está mirando
  let esperaGuardar = null;
  function guardarSim() {
    if (!S.usuario || !S.analisis) return;
    const x = historial().find(e => e.id === S.analisis.id);
    if (!x) return;
    x.sim = S.sim ? { ...S.sim } : null;
    clearTimeout(esperaGuardar);
    esperaGuardar = setTimeout(guardarCuentas, 300);
  }

  // Al recargar la página o al entrar, se retoma la última canción que estaba mirando
  function retomarUltima() {
    const h = historial();
    const x = h.find(e => e.id === S.usuario?.actual) || h[0];
    if (!x) return;
    const { fecha, sim, pres, pop, ...a } = x;
    S.analisis = a;
    S.sim = sim ? { ...sim } : null;
  }
  if (S.usuario) retomarUltima();

  const fechaCorta = iso => {
    const d = new Date(iso), hoy = new Date();
    const hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === hoy.toDateString()) return `hoy, ${hora}`;
    const ayer = new Date(hoy); ayer.setDate(hoy.getDate() - 1);
    if (d.toDateString() === ayer.toDateString()) return `ayer, ${hora}`;
    return `${d.toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric', year: 'numeric' })}, ${hora}`;
  };
  const fechaLarga = iso => iso ? new Date(iso).toLocaleString('es-AR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  // Número de versión: cuántas veces se analizó esa misma canción hasta ese momento
  function versiones() {
    const h = historial(), n = new Map(), total = new Map();
    h.forEach(x => { const k = x.titulo + '\u0000' + x.artista; total.set(k, (total.get(k) || 0) + 1); });
    const v = new Map();
    h.slice().reverse().forEach(x => { const k = x.titulo + '\u0000' + x.artista; n.set(k, (n.get(k) || 0) + 1); v.set(x.id, total.get(k) > 1 ? n.get(k) : 0); });
    return v;
  }

  function itemsHistorial(completo) {
    const h = historial(), v = versiones(), actual = S.analisis && S.analisis.id;
    if (!h.length) return `<li class="historial-vacio">Todavía no analizaste ninguna canción. <a href="#subir">Subí una</a> y aparece acá.</li>`;
    const cabecera = `<li class="historial-titulos" aria-hidden="true"><span>Canción</span><span class="item-historial-cifras"><span class="t-azul">Prestigio</span><span class="t-ambar">Popularidad</span></span>${completo ? '<span></span>' : ''}</li>`;
    return cabecera + h.map(x => {
      const ver = v.get(x.id);
      const quien = x.fuente === 'medido' ? 'tu archivo' : x.artista;
      return `<li class="item-historial${x.id === actual ? ' actual' : ''}" data-id="${x.id}" tabindex="0" role="button" aria-label="Abrir ${esc(x.titulo)}${ver ? `, versión ${ver}` : ''}">
        <span class="item-historial-nombre">${esc(x.titulo)}${ver ? `<small>v${ver}</small>` : ''}</span>
        <span class="item-historial-fecha">${completo ? esc(quien) + ' · ' : ''}${fechaCorta(x.fecha)}${x.sim ? ' · con cambios' : ''}</span>
        <span class="item-historial-cifras" title="Prestigio y popularidad"><span class="t-azul">${x.pres}</span><span class="t-ambar">${x.pop}</span></span>
        ${completo ? `<span class="item-historial-ver">${x.id === actual ? 'Abierta' : 'Abrir →'}</span>` : ''}
      </li>`;
    }).join('');
  }

  function escucharLista(ul) {
    const abrir = li => { if (li && !li.classList.contains('actual')) abrirDelHistorial(li.dataset.id); else if (li) ir('resultado'); };
    ul.addEventListener('click', e => { if (e.target.closest('a')) return; abrir(e.target.closest('.item-historial')); });
    ul.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const li = e.target.closest('.item-historial'); if (li) { e.preventDefault(); abrir(li); } } });
  }
  escucharLista($('#mini-historial'));
  escucharLista($('#lista-historial'));

  PINTAR.historial = () => {
    const u = S.usuario, h = historial();
    $('#historial-cuenta').innerHTML =
      `<p><b>${esc(u.nombre)}</b> · ${esc(u.email)}</p>
       <p>Cuenta creada el ${fechaLarga(u.creada)}</p>
       <p>${h.length} ${h.length === 1 ? 'canción analizada' : 'canciones analizadas'}</p>`;
    $('#lista-historial').innerHTML = itemsHistorial(true);
  };

  $('#salir-cuenta').addEventListener('click', () => {
    guardarCuentas();
    try { localStorage.removeItem('pp_sesion'); } catch { /* nada */ }
    S.usuario = null; S.analisis = null; S.sim = null;
    pantallaCuenta.classList.add('entrando');   // al volver, lo primero es "Entrar", no "Crear cuenta"
    location.hash = '#cuenta';
  });

  /* ================= 4 · Subir o buscar ================= */

  PINTAR.subir = () => {
    $('#saludo').textContent = S.usuario ? `Hola, ${S.usuario.nombre.split(' ')[0]}` : 'Hola';
    // Si ya analizó algo, un atajo para volver a la última canción
    const h = historial(), u = $('#ultima-cancion');
    const x = h.find(e => e.id === S.usuario?.actual) || h[0];
    u.hidden = !x;
    if (x) u.innerHTML = `Seguir con la última que miraste: <a href="#resultado" data-id="${x.id}">${esc(x.titulo)}</a> · <a href="#historial">ver tu historial</a>`;
  };
  $('#ultima-cancion').addEventListener('click', e => {
    const a = e.target.closest('a[data-id]');
    if (a) { e.preventDefault(); abrirDelHistorial(a.dataset.id); }
  });

  // Las buscables vienen del modelo: [titulo, artista, anio, gano, nominada, ...rasgos]
  function desdeFila(f) {
    const rasgos = {};
    R.forEach((k, i) => { rasgos[k] = f[5 + i]; });
    return { titulo: f[0], artista: f[1], anio: f[2], gano: f[3], nominada: f[4], rasgos, fuente: 'dataset' };
  }

  const campoBuscar = $('#buscar'), listaRes = $('#resultados');

  campoBuscar.addEventListener('input', () => {
    const q = campoBuscar.value.trim().toLowerCase();
    if (q.length < 2) { listaRes.hidden = true; return; }
    const hits = M.buscables
      .filter(f => (f[0] + ' ' + f[1]).toLowerCase().includes(q))
      // primero las que EMPIEZAN con lo que escribiste
      .sort((a, b) => b[0].toLowerCase().startsWith(q) - a[0].toLowerCase().startsWith(q))
      .slice(0, 5);
    if (!hits.length) {
      // Que el silencio no parezca un error: la herramienta arranca en el 2000.
      listaRes.innerHTML = `<li class="sin-resultados">No encontramos esa canción entre las ${M.buscables.length} que tenemos a mano. Son todas del 2000 en adelante.</li>`;
      listaRes.hidden = false;
      return;
    }
    listaRes.innerHTML = hits.map(f =>
      `<li data-i="${M.buscables.indexOf(f)}">${esc(f[0])} <span class="tenue">— ${esc(f[1])}</span></li>`).join('');
    listaRes.hidden = false;
  });

  listaRes.addEventListener('click', e => {
    const li = e.target.closest('li[data-i]');
    if (!li) return;
    analizar(desdeFila(M.buscables[+li.dataset.i]));
  });

  // Subida de archivo
  const zona_ = $('#zona-carga'), campoArchivo = $('#archivo');
  $('#btn-archivo').addEventListener('click', () => campoArchivo.click());
  zona_.addEventListener('click', () => campoArchivo.click());
  ['dragenter', 'dragover'].forEach(ev => zona_.addEventListener(ev, e => { e.preventDefault(); zona_.classList.add('encima'); }));
  ['dragleave', 'drop'].forEach(ev => zona_.addEventListener(ev, e => { e.preventDefault(); zona_.classList.remove('encima'); }));
  zona_.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) medirArchivo(f); });
  campoArchivo.addEventListener('change', () => { const f = campoArchivo.files[0]; if (f) medirArchivo(f); });

  async function medirArchivo(file) {
    const panel = $('#cargando'), texto = $('#cargando-texto');
    panel.hidden = false;
    texto.textContent = 'Decodificando el archivo…';
    try {
      // medirAudio corre Essentia y ReccoBeats en paralelo y devuelve
      // { rasgos, fuentes, essentia, reccobeats, aviso }
      texto.textContent = 'Midiendo tu canción. Esto puede tardar medio minuto…';
      const m = await PP.medirAudio(file);
      if (m.aviso) console.warn('[P&P]', m.aviso);
      analizar({
        titulo: file.name.replace(/\.[^.]+$/, ''),
        artista: 'tu archivo',
        rasgos: m.rasgos,
        fuentes: m.fuentes,
        tonalidad: m.essentia ? PP.tonalidad(m.essentia) : null,
        aviso: m.aviso,
        fuente: 'medido',
      });
    } catch (err) {
      console.warn('[P&P] no se pudo medir:', err);
      texto.textContent = 'No pudimos medir ese archivo. Probá con un mp3 o wav, o buscá una canción conocida.';
      setTimeout(() => { panel.hidden = true; }, 3200);
      return;
    }
    panel.hidden = true;
  }

  function analizar(a) {
    S.analisis = a;
    S.sim = null;
    agregarAlHistorial(a);       // queda guardada en la cuenta (y le pone su id)
    ir('resultado');
  }

  /* ================= 5 · Resultado ================= */

  // Cómo se calcula cada número, explicado en la misma tarjeta (pedido de los docentes, 10/11).
  // Todas las cifras salen del modelo (modelo.js), así cambian solas si se vuelve a entrenar.
  const miles = n => Number(n).toLocaleString('es-AR');
  function comoSeCalcula(nombre, e) {
    // Corto y a la vista: una palabra que resume el número y una frase que dice contra qué
    // se compara. "De cada 100" se entiende más rápido que un porcentaje de 23.279.
    const v = Math.round(e.v);
    const palabra = v >= 75 ? 'Muy parecida' : v >= 50 ? 'Parecida' : v >= 25 ? 'Poco parecida' : 'Muy poco parecida';
    const aQue = nombre === 'Prestigio' ? 'al sonido de las nominadas al Grammy' : 'al sonido de las que entran al Hot 100';
    return `<p class="que-significa"><b>${palabra}</b> ${aQue}. Le gana a ${v} de cada 100 canciones.</p>`;
  }

  // "Instrumentalidad +20" en una canción cantada no le dice nada a nadie: quiere decir
  // "tiene voz", que es obvio. No se muestra entre lo que más pesa, salvo que sea alta.
  const sinInteres = (k, r) => k === 'instrumentalness' && r[k] < 0.1;

  function tarjetaPuntaje(nombre, e) {
    return `<div class="tarjeta-puntaje ${nombre === 'Prestigio' ? 'tp-azul' : 'tp-ambar'}">
      <div class="puntaje-cabeza"><b>${nombre}</b><span class="puntaje-margen" title="Margen de error: tu número real está casi seguro entre estos dos">margen: ${Math.round(e.lo)} a ${Math.round(e.hi)}</span></div>
      <div class="puntaje-fila">
        <div class="puntaje-cifra"><span>${Math.round(e.v)}</span><span>%</span></div>
        ${comoSeCalcula(nombre, e)}
      </div>
      <div class="riel"><i style="width:${e.v}%"></i><u style="left:${e.lo}%;width:${Math.max(2, e.hi - e.lo)}%"></u></div>
    </div>`;
  }

  PINTAR.resultado = () => {
    const a = S.analisis, p = PP.puntajesDe(a), z = zona(p), c = conflicto(a.rasgos);
    $('#titulo-cancion').textContent = `${a.titulo} — ${a.artista}`;
    $('#nombre-cancion').textContent = a.titulo;
    $('#artista-cancion').textContent = a.fuente === 'medido'
      ? 'Medida desde tu archivo con ReccoBeats y Essentia. Por eso el margen es más ancho.'
      : `${a.artista} · ${a.anio}`;
    // Si la medición quedó incompleta, se dice en la pantalla (antes solo iba a la consola)
    const aviso = $('#aviso-medicion');
    aviso.textContent = a.aviso || '';
    aviso.hidden = !a.aviso;

    $('#tarjetas-puntaje').innerHTML =
      tarjetaPuntaje('Prestigio', p.pres) + tarjetaPuntaje('Popularidad', p.pop);

    mapa($('#mapa-resultado'), { tu: { pop: p.pop.v, pres: p.pres.v }, etiquetas: 'cercanas', animar: MOVIMIENTO });

    // Mini historial: la canción abierta marcada, y la lista se acomoda para que se vea
    const mini = $('#mini-historial');
    mini.innerHTML = itemsHistorial(false);
    // Solo se mueve la lista (no la página): la canción abierta queda arriba, debajo de los títulos
    const act = mini.querySelector('.actual'), tit = mini.querySelector('.historial-titulos');
    mini.scrollTop = act ? Math.max(0, act.offsetTop - (tit ? tit.offsetHeight : 0)) : 0;
  };

  /* ================= 6 · Desglose: la consola ================= */

  $$('.selector button').forEach(b => b.addEventListener('click', () => {
    S.eje = b.dataset.eje;
    $$('.selector button').forEach(x => x.classList.toggle('activo', x === b));
    b.closest('.selector').dataset.eje = S.eje;
    PINTAR.desglose();
  }));

  // La lectura va en "Qué suma y qué resta" (29/11/2026): el resultado queda solo con los puntajes.
  // Se pide una vez por canción: cambiar de eje vuelve a pintar la pantalla, pero no la lectura.
  let lecturaDe = null;
  function pintarLectura(a) {
    if (lecturaDe === a) return;
    lecturaDe = a;
    const pd = PP.puntajesDe(a), z = zona(pd), c = conflicto(a.rasgos);
    $('#lectura').innerHTML = `Estás en zona de <strong>${z.nombre.toLowerCase()}</strong>. ${z.txt}`;
    // La IA pone en palabras los mismos números; si no está, queda la lectura fija de arriba
    const caja = $('#lectura').closest('.caja');
    caja.classList.remove('con-ia');
    $('#lectura-pie').textContent = '';
    PP.lecturaIA?.(a, pd, z, c, { caja, parrafo: $('#lectura'), pie: $('#lectura-pie') });
  }

  PINTAR.desglose = () => {
    const a = S.analisis, r = a.rasgos, p = puntajes(r), c = conflicto(r);
    pintarLectura(a);
    $('#titulo-desglose').textContent = `${a.titulo} — ${a.artista}`;
    $('#selector-valor').textContent = `${Math.round(p[S.eje === 'prestigio' ? 'pres' : 'pop'].v)}%`;

    const lista = aportes(S.eje, r)
      .filter(x => Math.abs(x.pts) >= 0.5)
      .sort((x, y) => y.pts - x.pts);
    const maximo = Math.max(...lista.map(x => Math.abs(x.pts)), 1);

    const cons = $('#consola');
    cons.dataset.eje = S.eje;                 // las barras toman el color del eje que se mira
    cons.classList.remove('anim'); void cons.getBoundingClientRect();
    if (MOVIMIENTO) cons.classList.add('anim');

    cons.innerHTML = lista.map(({ k, pts }, i) => {
      const cual = pts > 0 ? 'suma' : pts < 0 ? 'resta' : 'cero';
      const alto = Math.abs(pts) / maximo * 46;
      return `<div class="col-rasgo" style="--i:${i}">
        <div class="rasgo-cabeza">
          <div class="rasgo-nombre">${nombreRasgo(k)}</div>
          <div class="rasgo-valor">${valorCorto(k, r[k])}</div>
        </div>
        <div class="fader">
          <div class="fader-eje"></div>
          ${cual !== 'cero' ? `<div class="fader-relleno ${cual}" style="height:${alto}%"></div>` : ''}
        </div>
        <div class="efecto ${cual}">${signo(pts)}</div>
      </div>`;
    }).join('');

    if (c) {
      $('#conflicto-titulo').textContent = `${La(c.k)} tira para los dos lados`;
      $('#conflicto-texto').innerHTML = `En tu canción ${la(c.k)} es ${valorLargo(c.k, r[c.k])}. Eso es justo lo que te acerca a un mundo y lo que te aleja del otro.`;
      $('#conflicto-cifras').innerHTML =
        `<div class="cifra-conflicto cc-azul"><span>Prestigio</span><b>${signo(c.ap)}</b></div>
         <div class="cifra-conflicto cc-ambar"><span>Popularidad</span><b>${signo(c.aq)}</b></div>`;
      $('#conflicto-nota').textContent = 'No hay una sola dirección que te mejore los dos puntajes. Es la decisión que tenés que tomar.';
    } else {
      // Sin conflicto: se nombra el rasgo que más pesa en el puntaje que se está mirando
      const fuerte = aportes(S.eje, r).slice().sort((x, y) => Math.abs(y.pts) - Math.abs(x.pts))[0];
      $('#conflicto-titulo').textContent = 'No tenés un conflicto marcado';
      $('#conflicto-texto').innerHTML = `Ningún rasgo te suma mucho en un puntaje y te resta mucho en el otro. Lo que más pesa acá es <strong>${la(fuerte.k)}</strong> (${valorCorto(fuerte.k, r[fuerte.k])}): ${fuerte.pts > 0 ? 'suma' : 'resta'} ${Math.abs(Math.round(fuerte.pts))} puntos.`;
      $('#conflicto-cifras').innerHTML = '';
      $('#conflicto-nota').textContent = 'Probá en el simulador: vas a ver que los dos puntajes se mueven bastante juntos.';
    }

    $('#conflicto-lectura').innerHTML = explicarPuntos(S.eje, r, p);
  };

  /* Cómo se arman los puntos, explicado con los rasgos de ESTA canción.
     Para cada rasgo se compara el valor de la canción con el promedio de la base y se dice,
     en palabras, por qué eso la acerca o la aleja del perfil que se está mirando. */
  // Para cada rasgo: cómo se dice "tener más" y "tener menos" de eso
  const COMPARA = {
    energy:           ['Tener más energía', 'Tener menos energía'],
    valence:          ['Sonar más alegre', 'Sonar más triste'],
    acousticness:     ['Ser más acústica', 'Ser menos acústica'],
    duration_ms:      ['Durar más', 'Durar menos'],
    danceability:     ['Ser más bailable', 'Ser menos bailable'],
    loudness:         ['Sonar más fuerte', 'Sonar más suave'],
    speechiness:      ['Tener más palabra hablada', 'Tener menos palabra hablada'],
    tempo:            ['Ser más rápida', 'Ser más lenta'],
    mode:             ['Estar en modo mayor', 'Estar en modo menor'],
    instrumentalness: ['Tener menos voz', 'Tener voz'],
  };
  function explicarPuntos(eje, r, p) {
    const esPres = eje === 'prestigio';
    const grupo = esPres ? 'las nominadas al Grammy' : 'las canciones que entran al Hot 100';
    const total = Math.round((esPres ? p.pres : p.pop).v);
    const lista = aportes(eje, r)
      .filter(x => Math.abs(x.pts) >= 1 && !sinInteres(x.k, r))
      .sort((x, y) => Math.abs(y.pts) - Math.abs(x.pts)).slice(0, 3);
    const renglones = lista.map(({ k, pts }) => {
      const i = R.indexOf(k), prom = M.media[i], mas = r[k] > prom;
      const comparado = k === 'mode'
        ? `está en modo ${r[k] >= 0.5 ? 'mayor' : 'menor'}`
        : `es ${valorCorto(k, r[k])}, ${mas ? 'más' : 'menos'} que el promedio (${valorCorto(k, prom)})`;
      const lado = COMPARA[k][(k === 'mode' ? r[k] >= 0.5 : mas) ? 0 : 1];
      const n = Math.abs(Math.round(pts));
      // Lo que se dice sale del modelo: este rasgo, en esta canción, la acerca o la aleja del perfil
      return `<li><b>${signo(pts)}</b><span><strong>${La(k)}</strong> ${comparado}. ${lado} te ${pts > 0 ? 'acerca a' : 'aleja de'} ${grupo}: te ${pts > 0 ? 'suma' : 'resta'} ${n} ${n === 1 ? 'punto' : 'puntos'}.</span></li>`;
    }).join('');
    return `<p>Tu ${eje} es <strong>${total}</strong>. Cada rasgo de tu canción se compara con el de una canción promedio: si te acerca a ${grupo}, suma puntos; si te aleja, resta.</p>
      ${renglones ? `<ul class="porques">${renglones}</ul>` : '<p>Ningún rasgo mueve más de un punto: tu canción está cerca del promedio en casi todo.</p>'}`;
  }

  /* ================= 7 · Simulador ================= */

  function rasgosSim() { return S.sim || { ...S.analisis.rasgos }; }

  PINTAR.simulador = () => {
    const base = S.analisis.rasgos, act = rasgosSim();

    $('#controles').innerHTML = SLIDERS.map(k => {
      const I = INFO[k], v = act[k];
      const pct = (v - I.min) / (I.max - I.min) * 100;
      const movido = Math.abs(v - base[k]) > (I.paso || 0.01) / 2;
      return `<div class="control" data-k="${k}">
        <div class="control-cabeza">
          <b>${La(k)}</b>
          <span><span class="control-valor">${valorCorto(k, v)}</span><span class="control-delta">${movido ? 'cambiado' : 'original'}</span></span>
        </div>
        <input type="range" min="0" max="100" value="${pct}" aria-label="${La(k)}">
        <div class="control-escala"><span>${valorCorto(k, I.min)}</span><span>original: ${valorCorto(k, base[k])}</span><span>${valorCorto(k, I.max)}</span></div>
      </div>`;
    }).join('');

    $$('#controles input[type="range"]').forEach(inp => {
      inp.addEventListener('input', () => {
        const k = inp.closest('.control').dataset.k, I = INFO[k];
        const v = I.min + (I.max - I.min) * (+inp.value / 100);
        S.sim = { ...rasgosSim(), [k]: k === 'mode' ? Math.round(v) : v };
        pintarSim(false);
      });
    });

    pintarSim(true);
  };

  function pintarSim(primeraVez) {
    const base = S.analisis.rasgos, act = rasgosSim();
    const p0 = puntajes(base), p = puntajes(act);

    // Los valores y el "cambiado/original" de cada control
    $$('#controles .control').forEach(ctl => {
      const k = ctl.dataset.k, I = INFO[k];
      const movido = Math.abs(act[k] - base[k]) > (I.paso || 0.01) / 2;
      ctl.querySelector('.control-valor').textContent = valorCorto(k, act[k]);
      ctl.querySelector('.control-delta').textContent = movido ? 'cambiado' : 'original';
    });

    guardarSim();   // los cambios quedan guardados en esta canción del historial

    const dp = Math.round(p.pres.v) - Math.round(p0.pres.v);
    const dq = Math.round(p.pop.v) - Math.round(p0.pop.v);

    $('#sim-puntajes').innerHTML = [
      ['Prestigio', p.pres, p0.pres, dp],
      ['Popularidad', p.pop, p0.pop, dq],
    ].map(([n, e, e0, d]) => `<div class="tarjeta-puntaje ${n === 'Prestigio' ? 'tp-azul' : 'tp-ambar'}">
      <div class="puntaje-cabeza"><b>${n}</b><span class="puntaje-margen ${d ? 'movido' : ''}">${d === 0 ? 'sin cambios' : signo(d)}</span></div>
      <div class="puntaje-cifra"><span>${Math.round(e.v)}</span><span class="chico tenue">antes ${Math.round(e0.v)}</span></div>
      <div class="riel"><i style="width:${e.v}%"></i><u style="left:${e0.v}%;width:2px;border-color:var(--tenue-2)"></u></div>
    </div>`).join('');

    let lectura;
    if (!dp && !dq) lectura = 'Mové un control y mirá cómo se desplaza el punto en el mapa. Vas a ver que no hay una dirección que mejore los dos.';
    else if (dp > 0 && dq < 0) lectura = `Ahí está el conflicto: ganaste ${Math.abs(dp)} de prestigio y perdiste ${Math.abs(dq)} de popularidad.`;
    else if (dp < 0 && dq > 0) lectura = `Te fuiste hacia el chart: ganaste ${Math.abs(dq)} de popularidad a cambio de ${Math.abs(dp)} de prestigio.`;
    else if (dp >= 0 && dq >= 0) lectura = 'Acá no hay conflicto: ninguno de los dos baja. Es poco común.';
    else lectura = 'Este cambio te baja en los dos ejes, así que no parece buena idea.';
    $('#sim-lectura').textContent = lectura;

    mapa($('#mapa-simulador'), {
      tu: { pop: p.pop.v, pres: p.pres.v },
      antes: { pop: p0.pop.v, pres: p0.pres.v },
      etiquetas: 'cercanas',
      animar: primeraVez && MOVIMIENTO,
    });
  }

  $('#reiniciar').addEventListener('click', () => { S.sim = null; PINTAR.simulador(); });

  /* ================= Arranque ================= */
  render();
})();
