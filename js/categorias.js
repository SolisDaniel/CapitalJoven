/**
 * categorias.js — CRUD de categorías de gasto
 * Capital Joven | ESCOM — IPN
 *
 * Funciones:
 *   abrirModalCat(cat)  — Abre modal crear/editar categoría
 *   selectEmojiCat(el)  — Selecciona emoji del picker
 *   guardarCategoria()  — Valida y guarda categoría
 *   borrarCategoria(id) — Elimina una categoría
 *   renderCategorias()  — Dibuja el grid de categorías
 */

function abrirModalCat(cat = null) {
  clearFg('fg-cat-nombre');

  if (cat) {
    document.getElementById('modal-cat-title').textContent = 'Editar Categoría';
    document.getElementById('cat-emoji').value  = cat.emoji || '📦';
    document.getElementById('cat-nombre').value = cat.nombre;
    document.getElementById('cat-desc').value   = cat.desc || '';
    document.getElementById('cat-id').value     = cat.id;
  } else {
    document.getElementById('modal-cat-title').textContent = 'Nueva Categoría';
    document.getElementById('cat-emoji').value  = '📦';
    document.getElementById('cat-nombre').value = '';
    document.getElementById('cat-desc').value   = '';
    document.getElementById('cat-id').value     = '';
  }

  openModal('modal-cat');
}

function selectEmojiCat(el) {
  document.getElementById('cat-emoji').value = el.textContent;
}

function guardarCategoria() {
  const nombre = document.getElementById('cat-nombre').value.trim();
  clearFg('fg-cat-nombre');
  if (!nombre) { setFgError('fg-cat-nombre'); return; }

  const emoji = document.getElementById('cat-emoji').value || '📦';
  const desc  = document.getElementById('cat-desc').value.trim();
  const id    = document.getElementById('cat-id').value;

  let cats = DB.getData('categorias') || [];

  if (id) {
    const idx = cats.findIndex(c => c.id === id);
    if (idx > -1) cats[idx] = { ...cats[idx], emoji, nombre, desc };
  } else {
    cats.push({ id: uid(), emoji, nombre, desc });
  }

  DB.setData('categorias', cats);
  closeModal('modal-cat');
  renderCategorias();
  showToast('Categoría guardada', 'success');
}

function borrarCategoria(id) {
  if (!confirm('¿Borrar esta categoría?')) return;
  let cats = DB.getData('categorias') || [];
  DB.setData('categorias', cats.filter(c => c.id !== id));
  renderCategorias();
  showToast('Categoría eliminada', 'warning');
}

function renderCategorias() {
  const cats = DB.getData('categorias') || [];
  const grid = document.getElementById('cat-grid');

  if (!cats.length) {
    grid.innerHTML = '<div class="empty-state"><div class="icon">🗂</div><p>Sin categorías. Usa el <strong>+</strong> para crear una.</p></div>';
    return;
  }

  grid.innerHTML = cats.map(c => `
    <div class="cat-card">
      <div class="cat-emoji">${c.emoji}</div>
      <div class="cat-nombre">${c.nombre}</div>
      ${c.desc ? `<div style="font-size:11px;color:var(--gris-texto);margin-bottom:8px">${c.desc}</div>` : ''}
      <div class="cat-actions">
        <button class="btn btn-sm btn-secondary" onclick='abrirModalCat(${JSON.stringify(c)})'>✏</button>
        <button class="btn btn-sm btn-danger"    onclick="borrarCategoria('${c.id}')">🗑</button>
      </div>
    </div>
  `).join('');
}
