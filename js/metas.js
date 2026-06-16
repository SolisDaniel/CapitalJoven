/**
 * metas.js — Gestión de metas de ahorro
 * Capital Joven | ESCOM — IPN
 *
 * Funciones:
 *   abrirModalMeta(meta) — Abre modal crear/editar meta
 *   selectEmoji(el)      — Selecciona emoji del picker
 *   guardarMeta()        — Valida y guarda la meta
 *   borrarMeta(id)       — Elimina una meta
 *   toggleFav(id)        — Marca/desmarca como favorito
 *   abrirReservar(id)    — Abre modal de reservar dinero
 *   doReservar()         — Ejecuta la reserva: descuenta del saldo y crea transacción
 *   renderMetas()        — Dibuja la lista de metas
 */

function abrirModalMeta(meta = null) {
  ['fg-m-nombre', 'fg-m-total'].forEach(clearFg);

  if (meta) {
    document.getElementById('modal-meta-title').textContent = 'Editar Meta';
    document.getElementById('m-emoji').value  = meta.emoji || '🎯';
    document.getElementById('m-nombre').value = meta.nombre;
    document.getElementById('m-total').value  = meta.total;
    document.getElementById('m-id').value     = meta.id;
  } else {
    document.getElementById('modal-meta-title').textContent = 'Nueva Meta';
    document.getElementById('m-emoji').value  = '💰';
    document.getElementById('m-nombre').value = '';
    document.getElementById('m-total').value  = '';
    document.getElementById('m-id').value     = '';
  }

  openModal('modal-meta');
}

function selectEmoji(el) {
  document.getElementById('m-emoji').value = el.getAttribute('title') || el.textContent;
}

function guardarMeta() {
  const nombre = document.getElementById('m-nombre').value.trim();
  const total  = parseFloat(document.getElementById('m-total').value);
  let ok = true;

  ['fg-m-nombre', 'fg-m-total'].forEach(clearFg);
  if (!nombre)          { setFgError('fg-m-nombre'); ok = false; }
  if (!total || total <= 0) { setFgError('fg-m-total');  ok = false; }
  if (!ok) return;

  const emoji = document.getElementById('m-emoji').value || '🎯';
  const id    = document.getElementById('m-id').value;
  let metas   = DB.getData('metas') || [];

  if (id) {
    const idx = metas.findIndex(m => m.id === id);
    if (idx > -1) metas[idx] = { ...metas[idx], emoji, nombre, total };
  } else {
    metas.push({ id: uid(), emoji, nombre, total, acumulado: 0, fav: false, creado: new Date().toISOString() });
  }

  DB.setData('metas', metas);
  closeModal('modal-meta');
  renderMetas();
  showToast('Meta guardada', 'success');
}

function borrarMeta(id) {
  if (!confirm('¿Borrar esta meta?')) return;
  let metas = DB.getData('metas') || [];
  DB.setData('metas', metas.filter(m => m.id !== id));
  renderMetas();
  showToast('Meta eliminada', 'warning');
}

function toggleFav(id) {
  let metas = DB.getData('metas') || [];
  const idx = metas.findIndex(m => m.id === id);
  if (idx > -1) metas[idx].fav = !metas[idx].fav;
  DB.setData('metas', metas);
  renderMetas();
  showToast(metas[idx].fav ? 'Agregado a favoritos' : 'Quitado de favoritos', 'success');
}

/* ---- Reservar dinero ---- */
function abrirReservar(metaId) {
  const metas = DB.getData('metas') || [];
  const meta  = metas.find(m => m.id === metaId);
  if (!meta) return;

  document.getElementById('reservar-meta-label').textContent = 'Meta: ' + meta.emoji + ' ' + meta.nombre;
  document.getElementById('r-meta-id').value = metaId;
  document.getElementById('r-monto').value   = '';
  clearFg('fg-r-monto');
  openModal('modal-reservar');
}

function doReservar() {
  const metaId = document.getElementById('r-meta-id').value;
  const monto  = parseFloat(document.getElementById('r-monto').value);
  clearFg('fg-r-monto');

  if (!monto || monto <= 0) { setFgError('fg-r-monto'); return; }

  const { saldo } = calcResumen();
  if (monto > saldo) {
    showToast('Saldo insuficiente (' + fmt(saldo) + ' disponible)', 'error');
    return;
  }

  /* actualizar meta */
  let metas = DB.getData('metas') || [];
  const idx = metas.findIndex(m => m.id === metaId);
  if (idx > -1) metas[idx].acumulado = (metas[idx].acumulado || 0) + monto;
  DB.setData('metas', metas);

  /* registrar transacción tipo "reservado" */
  const meta  = metas[idx];
  let trans   = DB.getData('transacciones') || [];
  trans.push({
    id:          uid(),
    tipo:        'reservado',
    monto,
    fecha:       today(),
    descripcion: 'Reservado: ' + meta.nombre,
    categoria:   'Ahorro/Meta',
    creado:      new Date().toISOString(),
  });
  DB.setData('transacciones', trans);

  closeModal('modal-reservar');
  renderMetas();
  showToast(fmt(monto) + ' reservado para ' + meta.nombre, 'success');
}

/* ---- Render ---- */
function renderMetas() {
  const metas = DB.getData('metas') || [];
  const lista = document.getElementById('metas-lista');

  if (!metas.length) {
    lista.innerHTML = '<div class="empty-state"><div class="icon">🎯</div><p>Sin metas. Usa el <strong>+</strong> para crear tu primer objetivo de ahorro.</p></div>';
    document.getElementById('metas-total-res').textContent = '$0';
    document.getElementById('metas-n').textContent         = '0 metas activas';
    return;
  }

  lista.innerHTML = metas.map(m => {
    const pct = Math.min(100, ((m.acumulado || 0) / m.total * 100));
    return `<div class="meta-card">
      <div class="meta-emoji">${m.emoji || '🎯'}</div>
      <div class="meta-info">
        <div class="meta-nombre">${m.nombre}${m.fav ? ' ⭐' : ''}</div>
        <div class="progress-track">
          <div class="progress-fill${pct < 20 ? ' low' : ''}" style="width:${pct.toFixed(1)}%"></div>
        </div>
        <div class="meta-prog-txt">${pct.toFixed(1)}% — ${fmt(m.acumulado || 0)} de ${fmt(m.total)}</div>
      </div>
      <div class="meta-actions">
        <button class="btn btn-sm btn-yellow"    onclick="abrirReservar('${m.id}')">💰 Reservar</button>
        <button class="btn btn-sm btn-secondary" onclick="toggleFav('${m.id}')">${m.fav ? '★ Quitar fav' : '☆ Favorito'}</button>
        <button class="btn btn-sm btn-secondary" onclick='abrirModalMeta(${JSON.stringify(m)})'>✏ Editar</button>
        <button class="btn btn-sm btn-danger"    onclick="borrarMeta('${m.id}')">🗑</button>
      </div>
    </div>`;
  }).join('');

  const totalRes = metas.reduce((s, m) => s + (m.acumulado || 0), 0);
  document.getElementById('metas-total-res').textContent = fmt(totalRes);
  const n = metas.length;
  document.getElementById('metas-n').textContent = n + ' meta' + (n !== 1 ? 's' : '') + ' activa' + (n !== 1 ? 's' : '');
}
