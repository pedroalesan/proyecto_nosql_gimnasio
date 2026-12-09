/* =====================================================
   Utilidades compartidas (vanilla ES6+)
   ===================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const iniciales = (nombre) => String(nombre || '?').trim().split(/\s+/).slice(0, 2)
  .map((p) => p[0]).join('').toUpperCase();

const debounce = (fn, ms = 300) => {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};

/** Traduce los errores de Mongo/Mongoose a algo legible. */
function mensajeError(data, status) {
  const detalle = data && data.error ? String(data.error) : '';
  if (detalle.includes('E11000')) return 'Ya existe un registro con ese valor (dato duplicado).';
  if (detalle.includes('validation failed')) {
    return detalle.replace(/^.*validation failed:\s*/, '').replace(/Path `(\w+)` is required\./g, 'El campo «$1» es obligatorio.');
  }
  return (data && data.mensaje) || `Error ${status}`;
}

/** fetch JSON con manejo de errores uniforme. */
async function api(url, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. ¿Está corriendo?');
  }
  let data = null;
  try { data = await res.json(); } catch { /* sin cuerpo */ }
  if (!res.ok) throw new Error(mensajeError(data, res.status));
  const id = url.split('?')[0].split('/').pop();
  if (method === 'DELETE') await animarSalida(id);
  if (method === 'POST') pendienteAnim = { tipo: 'nuevo' };
  if (method === 'PUT') pendienteAnim = { tipo: 'editado', id };
  return data;
}

/* ---------- Animaciones de lista (entrada / resaltado / salida) ---------- */
let pendienteAnim = null;
const reducirMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const filaDe = (id) => {
  const b = $$('#lista [data-id]').find((x) => x.dataset.id === id);
  return b ? b.closest('article, tr') : null;
};
/** Desvanece el elemento eliminado antes de que se recargue la lista. */
async function animarSalida(id) {
  const el = filaDe(id);
  if (!el || reducirMovimiento()) return;
  el.classList.add('anim-out');
  await new Promise((r) => setTimeout(r, 340));
}
function iniciarAnimacionesLista() {
  const lista = $('#lista');
  if (!lista) return;
  let previos = new Set();
  let cargaInicial = false;
  const alRenderizar = () => {
    const items = [...lista.children].filter((el) => el.querySelector('[data-id]'));
    const ids = new Set(items.map((el) => el.querySelector('[data-id]').dataset.id));
    if (!items.length && !lista.querySelector('.empty')) return;   // todavía cargando
    const pend = pendienteAnim; pendienteAnim = null;
    if (!reducirMovimiento()) {
      let n = 0;
      items.forEach((el) => {
        const id = el.querySelector('[data-id]').dataset.id;
        const nuevo = !previos.has(id);
        const editado = pend && pend.tipo === 'editado' && pend.id === id;
        if (!nuevo && !editado) return;
        if (nuevo) { el.style.setProperty('--i', Math.min(n++, 12)); el.classList.add('anim-in'); }
        if ((nuevo && cargaInicial && pend && pend.tipo === 'nuevo') || editado) el.classList.add('anim-flash');
      });
    }
    previos = ids;
    cargaInicial = true;
  };
  new MutationObserver(alRenderizar).observe(lista, { childList: true });
}
document.addEventListener('DOMContentLoaded', iniciarAnimacionesLista);

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, esError = false) {
  let el = $('#toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = msg;
  el.classList.toggle('err', esError);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), esError ? 5000 : 2800);
}

/* ---------- Diálogo de confirmación ---------- */
function confirmar(titulo, texto, botonSi = 'Eliminar') {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.innerHTML = `
      <div class="d-body"><h3>${esc(titulo)}</h3><p>${esc(texto)}</p></div>
      <div class="d-actions">
        <button class="btn" type="button" data-r="no">Cancelar</button>
        <button class="btn danger" type="button" data-r="si">${esc(botonSi)}</button>
      </div>`;
    document.body.append(dlg);
    dlg.addEventListener('click', (e) => {
      const r = e.target.dataset && e.target.dataset.r;
      if (r) dlg.close(r);
    });
    dlg.addEventListener('close', () => { resolve(dlg.returnValue === 'si'); dlg.remove(); });
    dlg.showModal();
  });
}

/* ---------- Navegación común ---------- */
const PAGINAS = [
  ['index.html', 'Inicio'], ['socios.html', 'Socios'], ['entrenadores.html', 'Entrenadores'],
  ['clases.html', 'Clases'], ['membresias.html', 'Membresías'],
];
function pintarNav() {
  const nav = $('#nav');
  if (!nav) return;
  const actual = location.pathname.split('/').pop() || 'index.html';
  const links = PAGINAS.map(([href, txt]) =>
    `<a href="${href}"${href === actual ? ' aria-current="page"' : ''}>${txt}</a>`).join('');

  // En escritorio .nav-menu es "transparente" (display: contents) y los links
  // quedan en fila; en móvil se vuelve un panel colapsable (ver app.css).
  nav.innerHTML = `
    <a class="logo" href="index.html" aria-label="GYM TEC, ir al inicio"><img src="imgs/logogymtec.png" alt="GYM TEC"></a>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="navMenu" aria-label="Abrir menú">
      <span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="nav-toggle-txt">Menú</span>
    </button>
    <div class="nav-menu" id="navMenu"><div class="nav-menu-in"><div class="nav-links">${links}</div></div></div>`;

  const btn = $('.nav-toggle', nav);
  const menu = $('#navMenu');
  const abrir = (si) => {
    menu.classList.toggle('open', si);
    btn.setAttribute('aria-expanded', si);
    btn.setAttribute('aria-label', si ? 'Cerrar menú' : 'Abrir menú');
  };
  btn.addEventListener('click', () => abrir(!menu.classList.contains('open')));
  // Cerrar con Escape, al tocar fuera o al volver a pantalla ancha
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { abrir(false); btn.focus(); }
  });
  document.addEventListener('click', (e) => { if (!nav.contains(e.target)) abrir(false); });
  matchMedia('(min-width: 821px)').addEventListener('change', (e) => { if (e.matches) abrir(false); });
}
document.addEventListener('DOMContentLoaded', pintarNav);

/* ---------- Tablas responsivas ----------
   Copia el texto de cada <th> al atributo data-label de sus celdas.
   En pantallas angostas app.css convierte cada fila en tarjeta y usa
   esas etiquetas. Se vuelve a aplicar sola cada vez que cambia el <tbody>,
   así que las páginas no tienen que hacer nada. */
function tablasResponsivas() {
  $$('.table-wrap table').forEach((tabla) => {
    const etiquetas = $$('thead th', tabla).map((th) => th.textContent.trim());
    const etiquetar = () => $$('tbody tr', tabla).forEach((tr) => {
      [...tr.cells].forEach((td, i) => {
        if (td.colSpan === 1 && etiquetas[i]) td.dataset.label = etiquetas[i];
      });
    });
    etiquetar();
    $$('tbody', tabla).forEach((tb) => new MutationObserver(etiquetar).observe(tb, { childList: true }));
  });
}
document.addEventListener('DOMContentLoaded', tablasResponsivas);

/* ---------- Skeletons de carga ----------
   skeleton(tipo, cantidad, columnas) devuelve HTML con bloques grises
   animados que imitan la forma del contenido real.
   Tipos: 'pass' (membresías), 'entrenador', 'clase', 'fila' (tabla),
          'rank' (lista con barra), 'lista' (nombre + subtítulo). */
const SK_AVISO = '<span class="sr-only" role="status">Cargando…</span>';
const sk = (clases) => `<span class="sk ${clases}"></span>`;
const SK_PIE = `<div class="sk-foot">${sk('sk-btn')}${sk('sk-btn')}</div>`;
const SK_PLANTILLAS = {
  pass: () => `
    <div class="sk-card" aria-hidden="true">
      <div class="sk-head">${sk('sk-title w60')}${sk('sk-pill')}</div>
      <div class="sk-body">
        ${sk('sk-price w45')}${sk('sk-line w35')}
        <div class="sk-gap"></div>
        ${sk('sk-line w80')}${sk('sk-line w65')}${sk('sk-line w70')}
      </div>${SK_PIE}
    </div>`,
  entrenador: () => `
    <div class="sk-card sk-bajo" aria-hidden="true">
      <div class="sk-head">${sk('sk-avatar')}
        <div class="sk-grow">${sk('sk-title w80')}${sk('sk-line w50')}</div>${sk('sk-pill')}</div>
      <div class="sk-body">
        <div class="sk-kv">${sk('sk-line w30')}${sk('sk-line w25')}</div>
        <div class="sk-kv">${sk('sk-line w30')}${sk('sk-line w35')}</div>
      </div>${SK_PIE}
    </div>`,
  clase: () => `
    <div class="sk-card" aria-hidden="true">
      <div class="sk-head"><div class="sk-grow">${sk('sk-title w70')}${sk('sk-line w80')}</div>${sk('sk-pill')}</div>
      <div class="sk-body">
        <div class="sk-kv">${sk('sk-line w30')}${sk('sk-line w40')}</div>
        <div class="sk-kv">${sk('sk-line w20')}${sk('sk-line w15')}</div>
        ${sk('sk-meter')}
        <div class="sk-kv sk-start">${sk('sk-pill')}${sk('sk-pill')}</div>
        ${sk('sk-input')}
      </div>${SK_PIE}
    </div>`,
  fila: (cols = 5) => `
    <tr class="sk-row">
      <td>${sk('sk-line w70')}${sk('sk-line sk-sub w90')}</td>
      ${Array.from({ length: Math.max(0, cols - 3) }, () => `<td>${sk('sk-line w80')}</td>`).join('')}
      <td>${sk('sk-pill')}</td>
      <td class="acts"><div class="sk-acts">${sk('sk-btn sk-btn-sm')}${sk('sk-btn sk-btn-sm')}</div></td>
    </tr>`,
  rank: () => `
    <li class="sk-li">
      <div class="top-line">${sk('sk-line w40')}${sk('sk-line w15')}</div>${sk('sk-meter')}
    </li>`,
  lista: () => `
    <li class="sk-li">
      <div class="top-line">${sk('sk-line w50')}${sk('sk-pill')}</div>${sk('sk-line w30')}
    </li>`,
};

function skeleton(tipo, cantidad = 3, columnas = 5) {
  const plantilla = SK_PLANTILLAS[tipo];
  if (!plantilla) return `<div class="loading">Cargando…</div>`;
  const items = Array.from({ length: cantidad }, () => plantilla(columnas)).join('');
  // En filas y listas el aviso para lectores de pantalla va dentro del primer elemento
  if (tipo === 'fila') return items.replace('<td>', `<td>${SK_AVISO}`);
  if (tipo === 'rank' || tipo === 'lista') return items.replace('<div class="top-line">', `${SK_AVISO}<div class="top-line">`);
  return SK_AVISO + items;
}

/* ---------- Helpers de formulario ---------- */
function mostrarError(msg) {
  const box = $('#formError');
  box.textContent = msg || '';
  box.classList.toggle('show', !!msg);
}
function marcarInvalidos(ids) {
  $$('.invalid').forEach((e) => pintarErrorCampo(e, ''));
  ids.forEach((id) => {
    const el = $('#' + id);
    pintarErrorCampo(el, mensajeCampo(el) || 'Revisa este campo.');
  });
  if (ids.length) $('#' + ids[0]).focus();
}

/* ---------- Footer común ---------- */
function pintarFooter() {
  if ($('.site-footer')) return;
  const f = document.createElement('footer');
  f.className = 'site-footer';
  f.innerHTML = `
    <div class="foot-grid">
      <div class="foot-brand">
        <a class="logo" href="index.html" aria-label="GYM TEC, ir al inicio"><img src="imgs/logogymtec.png" alt="GYM TEC"></a>
        <p>Sistema integral de gestión del gimnasio: socios, membresías, entrenadores y clases en un solo lugar.</p>
      </div>
      <p class="foot-lema" aria-label="Disciplina, salud y bienestar">
        <span>Disciplina</span><span>Salud</span><span>Bienestar</span>
      </p>
    </div>
    <div class="foot-bottom">
      <div class="foot-bottom-in">
        <span>© ${new Date().getFullYear()} GYM TEC<span class="sep">·</span>Todos los derechos reservados</span>
        <button type="button" class="foot-top" id="footTop">Volver arriba ↑</button>
      </div>
    </div>`;
  document.body.append(f);
  $('#footTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}
document.addEventListener('DOMContentLoaded', pintarFooter);

/* ---------- Contadores animados y barras que se llenan ---------- */
const SEL_NUM = '.stat b, .tile b';
const SEL_BARRA = '.meter i, .stack i';
const rafs = new WeakMap();

function animarNumero(el, destino) {
  const desde = Number(el.dataset.mostrado || 0);
  cancelAnimationFrame(rafs.get(el));
  if (desde === destino) { el.dataset.mostrado = String(destino); el.textContent = destino; return; }
  const dur = Math.min(1400, 700 + Math.abs(destino - desde) * 18);
  const t0 = performance.now();
  const paso = (t) => {
    const p = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - p, 4);                 // easeOutQuart
    const v = Math.round(desde + (destino - desde) * e);
    el.dataset.mostrado = String(v);
    el.textContent = v;
    if (p < 1) rafs.set(el, requestAnimationFrame(paso));
    else { el.classList.remove('contando'); }
  };
  el.classList.add('contando');
  rafs.set(el, requestAnimationFrame(paso));
}

function llenarBarra(el, indice) {
  if (el.dataset.llena || el.closest('.sk, .sk-li, [class*="sk-"]')) return;
  const ancho = el.style.width;
  if (!ancho) return;
  el.dataset.llena = '1';
  el.style.transition = 'none';
  el.style.width = '0%';
  void el.offsetWidth;                                 // fuerza el reflujo
  el.style.transition = `width .9s cubic-bezier(.2,.8,.2,1) ${120 + indice * 90}ms`;
  el.style.width = ancho;
}

function iniciarContadoresYBarras() {
  if (reducirMovimiento()) return;
  new MutationObserver((muts) => {
    for (const m of muts) {
      // 1) números: se cambió el texto de un contador
      const base = m.target.nodeType === 3 ? m.target.parentElement : m.target;
      const num = base && base.closest ? base.closest(SEL_NUM) : null;
      if (num) {
        const t = num.textContent.trim();
        if (t !== num.dataset.mostrado && /^\d+$/.test(t)) animarNumero(num, Number(t));
      }
      // 2) barras: se insertaron nuevas
      m.addedNodes.forEach((n) => {
        if (n.nodeType !== 1) return;
        const barras = n.matches(SEL_BARRA) ? [n] : [...n.querySelectorAll(SEL_BARRA)];
        barras.forEach((b) => llenarBarra(b, [...b.parentElement.children].indexOf(b)));
      });
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
document.addEventListener('DOMContentLoaded', iniciarContadoresYBarras);

/* =====================================================
   Pulido de formularios: errores por campo, contadores,
   máscara de teléfono y accesos directos (#nuevo, #estado=…)
   ===================================================== */
const TIPOS_SIN_VALIDAR = ['checkbox', 'radio', 'hidden', 'search', 'submit', 'button', 'file'];
const esCampo = (el) => el && el.matches && el.matches('input, select, textarea')
  && el.form && !TIPOS_SIN_VALIDAR.includes(el.type) && !el.disabled;
const contenedorCampo = (el) => el.closest('label.field') || el.parentElement;

function mensajeCampo(el) {
  const v = el.value.trim();
  if (el.required && !v) return el.tagName === 'SELECT' ? 'Selecciona una opción.' : 'Este campo es obligatorio.';
  if (!v) return '';
  if (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return 'Escribe un correo válido, por ejemplo nombre@correo.com.';
  if (el.type === 'tel' && v.replace(/\D/g, '').length !== 10) return 'El teléfono debe tener 10 dígitos.';
  if (el.type === 'number') {
    const n = Number(v);
    if (Number.isNaN(n)) return 'Escribe un número válido.';
    if (el.min !== '' && n < Number(el.min)) return `Debe ser mayor o igual a ${el.min}.`;
    if (el.max !== '' && n > Number(el.max)) return `Debe ser menor o igual a ${el.max}.`;
  }
  return '';
}

function pintarErrorCampo(el, msg) {
  const cont = contenedorCampo(el);
  let m = cont.querySelector('.err-campo');
  if (!msg) {
    if (m) m.remove();
    el.classList.remove('invalid');
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
    return;
  }
  if (!m) {
    m = document.createElement('small');
    m.className = 'err-campo';
    m.id = 'err-' + (el.id || Math.random().toString(36).slice(2, 8));
    m.setAttribute('role', 'alert');
    cont.append(m);
  }
  if (m.textContent !== msg) m.textContent = msg;
  if (!el.classList.contains('invalid')) {            // reinicia la vibración
    el.classList.add('invalid');
  }
  el.setAttribute('aria-invalid', 'true');
  el.setAttribute('aria-describedby', m.id);
}

/* --- Máscara de teléfono: 55 1234 5678 --- */
const formatoTel = (digitos) => {
  const d = digitos.slice(0, 10);
  return [d.slice(0, 2), d.slice(2, 6), d.slice(6, 10)].filter(Boolean).join(' ');
};
function aplicarMascara(el) {
  const antes = el.value;
  const pos = el.selectionStart ?? antes.length;
  const digitosAntes = antes.slice(0, pos).replace(/\D/g, '').length;
  const nuevo = formatoTel(antes.replace(/\D/g, ''));
  if (nuevo === antes) return;
  el.value = nuevo;
  if (document.activeElement === el) {                // conserva la posición del cursor
    let cuenta = 0, i = 0;
    for (; i < nuevo.length && cuenta < digitosAntes; i++) if (/\d/.test(nuevo[i])) cuenta++;
    el.setSelectionRange(i, i);
  }
}

/* --- Contador de caracteres --- */
function actualizarContador(el) {
  if (!el._contador) return;
  const n = el.value.length, max = el.maxLength;
  const txt = `${n}/${max}`;
  if (el._contador.textContent !== txt) el._contador.textContent = txt;
  el._contador.classList.toggle('lleno', n >= max * 0.9);
}

function iniciarPulidoFormularios() {
  $$('form input[type=tel]').forEach((el) => {
    el.maxLength = 12; el.inputMode = 'tel'; el.autocomplete = 'tel-national';
    el.placeholder = '55 1234 5678';
    aplicarMascara(el);
  });
  $$('form input[maxlength], form textarea[maxlength]').forEach((el) => {
    if (el.type === 'tel') return;
    const c = document.createElement('small');
    c.className = 'contador'; c.setAttribute('aria-hidden', 'true');
    contenedorCampo(el).append(c);
    el._contador = c;
    actualizarContador(el);
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.type === 'tel' && el.form) aplicarMascara(el);
    actualizarContador(el);
    if (esCampo(el)) {
      el.dataset.tocado = '1';
      if (el.classList.contains('invalid')) pintarErrorCampo(el, mensajeCampo(el));
    }
  });
  document.addEventListener('change', (e) => {
    if (esCampo(e.target) && e.target.classList.contains('invalid')) pintarErrorCampo(e.target, mensajeCampo(e.target));
  });
  document.addEventListener('focusin', (e) => {
    if (e.target.type === 'tel' && e.target.form) aplicarMascara(e.target);
    actualizarContador(e.target);
  });
  document.addEventListener('focusout', (e) => {
    const el = e.target;
    if (esCampo(el) && (el.value.trim() !== '' || el.dataset.tocado)) pintarErrorCampo(el, mensajeCampo(el));
  });
  document.addEventListener('submit', (e) => {          // marca todos los campos con problema
    const campos = [...e.target.elements].filter(esCampo);
    campos.forEach((el) => pintarErrorCampo(el, mensajeCampo(el)));
    const primero = campos.find((el) => el.classList.contains('invalid'));
    if (primero) primero.focus();
  }, true);
  document.addEventListener('reset', (e) => {
    setTimeout(() => {
      [...e.target.elements].filter(esCampo).forEach((el) => { pintarErrorCampo(el, ''); delete el.dataset.tocado; actualizarContador(el); });
    });
  });
  // El código de cada página rellena valores sin disparar eventos: se sincroniza.
  setInterval(() => {
    $$('form input[maxlength], form textarea[maxlength]').forEach(actualizarContador);
    $$('form input[type=tel]').forEach((el) => { if (document.activeElement !== el) aplicarMascara(el); });
  }, 300);
}
document.addEventListener('DOMContentLoaded', iniciarPulidoFormularios);

/* --- Accesos directos desde otras páginas --- */
function manejarHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return;
  if (h === 'nuevo') {
    const panel = $('#panel');
    if (!panel) return;
    panel.scrollIntoView({ behavior: reducirMovimiento() ? 'auto' : 'smooth', block: 'start' });
    panel.classList.add('destello');
    setTimeout(() => {
      const f = panel.querySelector('input:not([type=hidden]):not([type=checkbox]), select');
      if (f) f.focus({ preventScroll: true });
    }, 450);
    setTimeout(() => panel.classList.remove('destello'), 1800);
  } else if (h === 'inscribir') {
    const l = $('#lista');
    if (l) l.scrollIntoView({ behavior: reducirMovimiento() ? 'auto' : 'smooth', block: 'start' });
  } else if (h.startsWith('estado=')) {
    const v = h.slice(7);
    const b = $$('.seg button').find((x) => x.dataset.filtro === v);
    if (b) b.click();
  }
}
document.addEventListener('DOMContentLoaded', () => setTimeout(manejarHash, 60));
