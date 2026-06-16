/**
 * app.js — Inicialización de la app, router de vistas, vista Home
 * Capital Joven | ESCOM — IPN
 *
 * Funciones:
 *   iniciarApp(user)    — Muestra la app y carga la vista inicial
 *   actualizarUI(user)  — Actualiza avatar y nombre en sidebar/topbar
 *   showView(name)      — Navega a una vista y la renderiza
 *   renderHome()        — Renderiza el dashboard (Home)
 */

/* ========== INICIO DE APP ========== */
function iniciarApp(user) {
  document.getElementById('page-landing').style.display = 'none';
  document.getElementById('page-app').style.display     = 'block';
  actualizarUI(user);
  showView('home');
}

function actualizarUI(user) {
  const inicial = (user.nombre || 'U')[0].toUpperCase();

  ['sb-avatar', 'topbar-avatar'].forEach(id => {
    const el = document.getElementById(id);
    if (user.foto) { el.innerHTML = `<img src="${user.foto}">`; }
    else           { el.textContent = inicial; }
  });

  document.getElementById('sb-username').textContent       = user.nombre + ' ' + user.apellidos.split(' ')[0];
  document.getElementById('cfg-nombre-display').textContent = user.nombre + ' ' + user.apellidos;
}

/* ========== ROUTER DE VISTAS ========== */
const VIEW_TITLES = {
  home:         'HOME',
  transacciones:'TRANSACCIONES',
  categorias:   'CATEGORÍA',
  metas:        'METAS',
  analisis:     'ANÁLISIS & CONSEJOS',
  'about-app':  'ABOUT US',
};

function showView(name) {
  /* ocultar todas las vistas */
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));

  /* activar vista seleccionada */
  const v = document.getElementById('view-' + name);
  if (v) v.classList.add('active');

  /* título en topbar */
  document.getElementById('topbar-title').textContent = VIEW_TITLES[name] || name.toUpperCase();

  /* highlight en sidebar */
  const idx = { home: 0, transacciones: 1, categorias: 2, metas: 3, analisis: 4, 'about-app': 5 };
  const links = document.querySelectorAll('.sidebar-link');
  if (idx[name] !== undefined) links[idx[name]].classList.add('active');

  /* renderizar la vista correspondiente */
  if (name === 'home')          renderHome();
  if (name === 'transacciones') renderTransacciones();
  if (name === 'categorias')    renderCategorias();
  if (name === 'metas')         renderMetas();
  if (name === 'analisis')      renderAnalisis();
}

/* ========== HOME ========== */
function renderHome() {
  const { ingresos, gastos, reservado, saldo } = calcResumen();

  document.getElementById('home-saldo').textContent    = fmt(saldo);
  document.getElementById('home-ingresos').textContent = fmt(ingresos);
  document.getElementById('home-gastos').textContent   = fmt(gastos);
  document.getElementById('home-reservado').textContent = fmt(reservado);

  /* carita según porcentaje de ahorro */
  const total = ingresos || 1;
  const pct   = Math.max(0, Math.min(100, (saldo / total) * 100));
  const [cara, msg] =
    pct >= 60 ? ['😄', '¡Excelente! Estás ahorrando bien'] :
    pct >= 35 ? ['🙂', 'Bien, sigue cuidando tus gastos'] :
    pct >= 10 ? ['😐', 'Cuida tus gastos, el margen es ajustado'] :
                ['😟', '¡Atención! Tus gastos superan tus ingresos'];

  document.getElementById('home-cara').textContent     = cara;
  document.getElementById('home-cara-msg').textContent = msg;

  /* dona de gastos por categoría */
  const trans = DB.getData('transacciones') || [];
  const cats  = {};
  trans.filter(t => t.tipo === 'gasto').forEach(t => {
    cats[t.categoria || 'Otro'] = (cats[t.categoria || 'Otro'] || 0) + Number(t.monto);
  });

  const donaWrap  = document.getElementById('home-dona-wrap');
  const catKeys   = Object.keys(cats);
  const totalGasto = Object.values(cats).reduce((a, b) => a + b, 0) || 1;

  if (!catKeys.length) {
    donaWrap.innerHTML = '<div style="font-size:13px;color:var(--gris-texto)">Sin gastos registrados</div>';
  } else {
    const colors = ['#1a73e8','#e53935','#43a047','#fb8c00','#8e24aa','#00acc1'];
    let html = '<div class="dona" style="background:conic-gradient(';
    let prev = 0;
    catKeys.forEach((k, i) => {
      const p = (cats[k] / totalGasto * 100);
      html += `${colors[i % colors.length]} ${prev}% ${prev + p}%,`;
      prev += p;
    });
    html = html.slice(0, -1) + ')"><div class="dona-inner" style="width:56px;height:56px;border-radius:50%;background:#fff"></div></div>';
    html += '<ul class="dona-leyenda">';
    catKeys.forEach((k, i) => {
      const p = (cats[k] / totalGasto * 100).toFixed(1);
      html += `<li><span class="dot" style="background:${colors[i % colors.length]}"></span>${k} ${p}%</li>`;
    });
    html += '</ul>';
    donaWrap.innerHTML = html;
  }

  /* favoritos */
  const metas   = (DB.getData('metas') || []).filter(m => m.fav);
  const favWrap = document.getElementById('home-favoritos');

  if (!metas.length) {
    favWrap.innerHTML = '<div class="empty-state"><div class="icon">⭐</div><p>Marca una meta como favorita para verla aquí</p></div>';
  } else {
    favWrap.innerHTML = metas.map(m => {
      const p = Math.min(100, ((m.acumulado || 0) / m.total * 100));
      return `<div class="fav-item">
        <div class="fav-emoji">${m.emoji || '🎯'}</div>
        <div class="fav-info">
          <div class="fav-name">${m.nombre}</div>
          <div class="progress-track">
            <div class="progress-fill${p < 20 ? ' low' : ''}" style="width:${p}%"></div>
          </div>
          <div class="fav-pct">${p.toFixed(1)}% — ${fmt(m.acumulado || 0)} de ${fmt(m.total)}</div>
        </div>
      </div>`;
    }).join('');
  }

  /* porcentaje de ahorro en sidebar */
  const ahorPct = ingresos ? Math.max(0, Math.round((saldo / ingresos) * 100)) : 0;
  document.getElementById('sb-pct').textContent = ahorPct + '%';
}

/* ========== INICIALIZACIÓN AUTOMÁTICA ========== */
(function init() {
  const email = DB.currentEmail();
  if (email) {
    const user = DB.getUser(email);
    if (user) { iniciarApp(user); return; }
  }
  /* sin sesión → mostrar landing */
  document.getElementById('page-landing').style.display = 'block';
  document.getElementById('login-pass').addEventListener('keydown',  e => { if (e.key === 'Enter') doLogin(); });
  document.getElementById('login-email').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
})();
