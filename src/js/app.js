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
  return data;
}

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
  nav.innerHTML = '<a class="logo" href="index.html" aria-label="GYM TEC, ir al inicio"><img src="imgs/logogymtec.png" alt="GYM TEC"></a>' + PAGINAS.map(([href, txt]) =>
    `<a href="${href}"${href === actual ? ' aria-current="page"' : ''}>${txt}</a>`).join('');
}
document.addEventListener('DOMContentLoaded', pintarNav);

/* ---------- Helpers de formulario ---------- */
function mostrarError(msg) {
  const box = $('#formError');
  box.textContent = msg || '';
  box.classList.toggle('show', !!msg);
}
function marcarInvalidos(ids) {
  $$('.invalid').forEach((e) => e.classList.remove('invalid'));
  ids.forEach((id) => $('#' + id).classList.add('invalid'));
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
