/**
 * analisis.js — Análisis financiero y consejos
 * Capital Joven | ESCOM — IPN
 *
 * Funciones:
 *   renderAnalisis() — Genera gráfica de barras, carita financiera y texto IA
 */

function renderAnalisis() {
  const trans      = DB.getData('transacciones') || [];
  const cats       = {};
  let totalGasto   = 0;

  trans.filter(t => t.tipo === 'gasto').forEach(t => {
    const c = t.categoria || 'Otro';
    cats[c]  = (cats[c] || 0) + Number(t.monto);
    totalGasto += Number(t.monto);
  });

  /* ---- Gráfica de barras por categoría ---- */
  const barsEl  = document.getElementById('analisis-bars');
  const catKeys = Object.keys(cats).sort((a, b) => cats[b] - cats[a]);
  const colors  = ['#1a73e8','#e53935','#43a047','#fb8c00','#8e24aa','#00acc1'];

  if (!catKeys.length) {
    barsEl.innerHTML = '<div class="empty-state"><div class="icon">📊</div><p>Registra gastos para ver el análisis</p></div>';
  } else {
    barsEl.innerHTML = catKeys.map((k, i) => {
      const p = totalGasto ? Math.round(cats[k] / totalGasto * 100) : 0;
      return `<div class="bar-row">
        <div class="bar-label">${k}</div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${p}%;background:${colors[i % colors.length]}"></div>
        </div>
        <div class="bar-val">${p}%</div>
      </div>`;
    }).join('');
  }

  /* ---- Carita de salud financiera ---- */
  const { ingresos, gastos, saldo } = calcResumen();
  const pct = ingresos ? Math.max(0, Math.min(100, (saldo / ingresos) * 100)) : 0;

  const [cara, msg, color] =
    pct >= 60 ? ['😄', 'Excelente estado financiero',           '#2e7d32'] :
    pct >= 40 ? ['🙂', 'Buen manejo de tus finanzas',           '#43a047'] :
    pct >= 20 ? ['😐', 'Margen ajustado, cuida tus gastos',     '#f57f17'] :
    pct >  0  ? ['😟', 'Situación crítica, reduce gastos',      '#c62828'] :
                ['😰', 'Sin ingresos registrados',              '#666'];

  document.getElementById('analisis-cara').textContent      = cara;
  document.getElementById('analisis-cara-msg').textContent  = msg;
  document.getElementById('analisis-cara-msg').style.color  = color;
  document.getElementById('analisis-pct-msg').textContent   = `Ahorrando el ${pct.toFixed(1)}% de tus ingresos`;

  /* ---- Texto de análisis "IA" ---- */
  const metas = DB.getData('metas') || [];
  let iaText  = '';

  if (!ingresos) {
    iaText = 'Registra tus ingresos y gastos para recibir un análisis personalizado.';
  } else {
    const catTop  = catKeys[0];
    const pctTop  = catTop && totalGasto ? Math.round(cats[catTop] / totalGasto * 100) : 0;

    iaText = `Con ${fmt(ingresos)} de ingresos y ${fmt(gastos)} en gastos, tu saldo disponible es ${fmt(saldo)}. `;

    if (pctTop > 40) {
      iaText += `Tu mayor gasto es en <strong>${catTop}</strong> (${pctTop}%), considera reducirlo. `;
    }

    const metaPend = metas.filter(m => (m.acumulado || 0) < m.total);
    if (metaPend.length) {
      const m        = metaPend[0];
      const falta    = m.total - (m.acumulado || 0);
      const mesesEst = saldo > 0 ? Math.ceil(falta / saldo) : '∞';
      iaText += `Para tu meta <em>${m.nombre}</em> te faltan ${fmt(falta)} — `
             +  `a este ritmo la alcanzarías en aproximadamente `
             +  `<strong>${mesesEst} mes${mesesEst !== 1 ? 'es' : ''}</strong>.`;
    }

    if (pct < 20) {
      iaText += ' ⚠ Tus gastos son muy elevados respecto a tus ingresos. Considera aplicar la regla 50/30/20.';
    }
  }

  document.getElementById('analisis-ia-text').innerHTML = iaText;
}
