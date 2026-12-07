/* Barra de navegación autónoma para páginas que no cargan css/app.css
   (p. ej. membresias.html). Se inyecta como primer elemento del <body>. */
(() => {
  const paginas = [
    ['index.html', 'Inicio'], ['socios.html', 'Socios'], ['entrenadores.html', 'Entrenadores'],
    ['clases.html', 'Clases'], ['membresias.html', 'Membresías'],
  ];
  const actual = location.pathname.split('/').pop() || 'index.html';

  const estilo = document.createElement('style');
  estilo.textContent = `
    .gnav{background:#17382f;padding:14px clamp(16px,4vw,48px) 0;font-family:"Barlow Condensed","Arial Narrow",Impact,sans-serif}
    .gnav-in{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .gnav a{font-weight:700;font-size:18px;letter-spacing:.05em;text-transform:uppercase;text-decoration:none;
      padding:4px 12px;border-bottom:3px solid transparent;color:#bfd0c8}
    .gnav a:hover{color:#f1f0ea}
    .gnav a[aria-current=page]{color:#f1f0ea;border-bottom-color:#f2c230}
    .gnav a.brand{margin-right:auto;padding-left:0;font-weight:800;font-size:24px;letter-spacing:.06em;color:#f2c230;border:0}`;
  document.head.append(estilo);

  const nav = document.createElement('nav');
  nav.className = 'gnav';
  nav.setAttribute('aria-label', 'Principal');
  nav.innerHTML = '<div class="gnav-in"><a class="brand" href="index.html">Gym · NoSQL</a>' +
    paginas.map(([href, txt]) => `<a href="${href}"${href === actual ? ' aria-current="page"' : ''}>${txt}</a>`).join('') +
    '</div>';
  document.body.prepend(nav);
})();
