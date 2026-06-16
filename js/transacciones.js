/**
 * transacciones.js — Gestión de ingresos, gastos y reservados
 * Capital Joven | ESCOM — IPN
 *
 * Funciones:
 *   abrirModalTrans(t)    — Abre modal nueva/editar transacción
 *   toggleCatSelect()     — Muestra/oculta selector de categoría según tipo
 *   guardarTransaccion()  — Valida y guarda en localStorage
 *   borrarTransaccion(id) — Elimina una transacción
 *   renderTransacciones() — Dibuja la tabla con filtros activos
 */

function abrirModalTrans(t = null) {
  /* poblar select de categorías dinámicamente */
  const catList = DB.getData('categorias') || [];
  const sel = document.getElementById('t-cat');
  sel.innerHTML = catList.map(c => `<option value="${c.nombre}">${c.emoji} ${c.nombre}</option>`).join('');

  if (t) {
    document.getElementById('modal-trans-title').textContent = 'Editar Transacción';
    document.getElementById('t-tipo').value  = t.tipo === 'reservado' ? 'gasto' : t.tipo;
    document.getElementById('t-monto').value = t.monto;
    document.getElementById('t-fecha').value = t.fecha || today();
    document.getElementById('t-desc').value  = t.descripcion;
    if (t.categoria) sel.value = t.categoria;
    document.getElementById('t-tipo').dataset.editId = t.id;
  } else {
    document.getElementById('modal-trans-title').textContent = 'Nueva Transacción';
    document.getElementById('t-tipo').value  = '';
    document.getElementById('t-monto').value = '';
    document.getElementById('t-fecha').value = today();
    document.getElementById('t-desc').value  = '';
    delete document.getElementById('t-tipo').dataset.editId;
  }

  ['fg-t-tipo','fg-t-monto','fg-t-fecha','fg-t-desc'].forEach(clearFg);
  toggleCatSelect();
  openModal('modal-trans');
}

function toggleCatSelect() {
  const tipo = document.getElementById('t-tipo').value;
  document.getElementById('fg-t-cat').classList.toggle('hidden', tipo !== 'gasto');
}

function guardarTransaccion() {
  const tipo  = document.getElementById('t-tipo').value;
  const monto = parseFloat(document.getElementById('t-monto').value);
  const fecha = document.getElementById('t-fecha').value;
  const desc  = document.getElementById('t-desc').value.trim();
  let ok = true;

  ['fg-t-tipo','fg-t-monto','fg-t-fecha','fg-t-desc'].forEach(clearFg);
  if (!tipo)          { setFgError('fg-t-tipo');  ok = false; }
  if (!monto || monto <= 0) { setFgError('fg-t-monto'); ok = false; }
  if (!fecha)         { setFgError('fg-t-fecha'); ok = false; }
  if (!desc)          { setFgError('fg-t-desc');  ok = false; }
  if (!ok) return;

  const cat    = tipo === 'gasto' ? document.getElementById('t-cat').value : '';
  const editId = document.getElementById('t-tipo').dataset.editId;
  let trans    = DB.getData('transacciones') || [];

  if (editId) {
    const idx = trans.findIndex(t => t.id === editId);
    if (idx > -1) trans[idx] = { ...trans[idx], tipo, monto, fecha, descripcion: desc, categoria: cat };
  } else {
    trans.push({ id: uid(), tipo, monto, fecha, descripcion: desc, categoria: cat, creado: new Date().toISOString() });
  }

  DB.setData('transacciones', trans);
  closeModal('modal-trans');
  renderTransacciones();
  showToast(editId ? 'Transacción actualizada' : 'Transacción guardada', 'success');
}

function borrarTransaccion(id) {
  if (!confirm('¿Borrar esta transacción?')) return;
  let trans = DB.getData('transacciones') || [];
  DB.setData('transacciones', trans.filter(t => t.id !== id));
  renderTransacciones();
  showToast('Transacción eliminada', 'warning');
}

function renderTransacciones() {
  const mesFiltro = document.getElementById('filtro-mes').value;
  const busca     = (document.getElementById('filtro-buscar').value || '').toLowerCase();
  let trans       = DB.getData('transacciones') || [];

  if (mesFiltro) {
    trans = trans.filter(t => fechaMes(t.fecha) === mesFiltro);
  }
  if (busca) {
    trans = trans.filter(t =>
      t.descripcion.toLowerCase().includes(busca) ||
      (t.categoria || '').toLowerCase().includes(busca) ||
      t.tipo.toLowerCase().includes(busca)
    );
  }
  trans.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));

  const wrap = document.getElementById('tabla-trans-wrap');

  if (!trans.length) {
    wrap.innerHTML = '<div class="empty-state"><div class="icon">💸</div><p>Sin transacciones. Usa el <strong>+</strong> para agregar una.</p></div>';
    return;
  }

  let html = `<table class="tabla-trans">
    <caption>Registro de movimientos</caption>
    <thead>
      <tr>
        <th>Tipo</th><th>Fecha</th><th>Descripción</th>
        <th>Categoría</th><th>Monto</th><th>Acciones</th>
      </tr>
    </thead>
    <tbody>`;

  trans.forEach(t => {
    const esIn  = t.tipo === 'ingreso';
    const esRes = t.tipo === 'reservado';

    const flecha   = esIn  ? '<span class="flecha-in">↑</span>'
                   : esRes ? '<span class="flecha-res">◆</span>'
                   :         '<span class="flecha-out">↓</span>';
    const badge    = esIn  ? '<span class="badge badge-in">Ingreso</span>'
                   : esRes ? '<span class="badge badge-res">Reservado</span>'
                   :         '<span class="badge badge-out">Gasto</span>';
    const montoStr = esIn  ? `<span class="monto-pos">${fmt(t.monto)}</span>`
                   : esRes ? `<span class="monto-res">-${fmt(t.monto)}</span>`
                   :         `<span class="monto-neg">-${fmt(t.monto)}</span>`;

    html += `<tr>
      <td>${flecha} ${badge}</td>
      <td>${fechaDia(t.fecha)}</td>
      <td>${t.descripcion}</td>
      <td>${t.categoria || '—'}</td>
      <td>${montoStr}</td>
      <td style="white-space:nowrap">
        <button class="btn btn-sm btn-secondary"
          onclick='abrirModalTrans(${JSON.stringify(t)})'
          style="margin-right:4px">✏ Editar</button>
        <button class="btn btn-sm btn-danger"
          onclick="borrarTransaccion('${t.id}')">🗑</button>
      </td>
    </tr>`;
  });

  html += '</tbody></table>';
  wrap.innerHTML = html;
}
