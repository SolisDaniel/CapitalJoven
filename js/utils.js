/**
 * utils.js — Utilidades compartidas
 * Capital Joven | ESCOM — IPN
 */

/* ---- Formato de moneda ---- */
function fmt(n) {
  return '$' + Number(n).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/* ---- Generador de IDs únicos ---- */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* ---- Fecha helpers ---- */
function today() {
  return new Date().toISOString().slice(0, 10);
}

function fechaMes(f) {
  if (!f) return '';
  const d = new Date(f + 'T00:00:00');
  return ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
          'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'][d.getMonth()];
}

function fechaDia(f) {
  if (!f) return '';
  const d = new Date(f + 'T00:00:00');
  return d.getDate() + '/' + (d.getMonth() + 1) + '/' + (d.getFullYear() + '').slice(-2);
}

/* ---- Validación de email ---- */
function emailOk(e) {
  return e.includes('@') && e.includes('.') && e.length > 5;
}

/* ---- Toast (notificación emergente) ---- */
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast ' + type + ' show';
  setTimeout(() => { t.className = 'toast'; }, 3000);
}

/* ---- Validación de campos de formulario ---- */
function clearFg(id) {
  const e = document.getElementById(id);
  if (e) e.classList.remove('error');
}

function setFgError(id) {
  const e = document.getElementById(id);
  if (e) e.classList.add('error');
}

/* ---- Modales ---- */
function openModal(id)  { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

/* ---- Cálculo base del resumen financiero ---- */
function calcResumen() {
  const trans = DB.getData('transacciones') || [];
  let ingresos = 0, gastos = 0, reservado = 0;
  trans.forEach(t => {
    if      (t.tipo === 'ingreso')   ingresos  += Number(t.monto);
    else if (t.tipo === 'gasto')     gastos    += Number(t.monto);
    else if (t.tipo === 'reservado') reservado += Number(t.monto);
  });
  const saldo = ingresos - gastos - reservado;
  return { ingresos, gastos, reservado, saldo };
}
