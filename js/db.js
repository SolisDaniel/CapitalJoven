/**
 * db.js — Capa de acceso a datos (localStorage)
 * Capital Joven | ESCOM — IPN
 *
 * Simula una base de datos local. Todos los datos se guardan en
 * localStorage del navegador bajo el namespace "cj_".
 *
 * Estructura de datos:
 *   cj_users              → { [email]: UserObject }
 *   cj_session            → email del usuario en sesión
 *   cj_u_<email>_categorias    → Array<Categoria>
 *   cj_u_<email>_transacciones → Array<Transaccion>
 *   cj_u_<email>_metas         → Array<Meta>
 *
 * Tipos:
 *   UserObject    { email, password, nombre, apellidos, nacimiento,
 *                   universidad, telefono, foto(base64|null), creado }
 *   Categoria     { id, emoji, nombre, desc }
 *   Transaccion   { id, tipo('ingreso'|'gasto'|'reservado'),
 *                   monto, fecha, descripcion, categoria, creado }
 *   Meta          { id, emoji, nombre, total, acumulado, fav, creado }
 */

const DB = {

  /* ---- helpers internos ---- */
  _get(k)    { try { return JSON.parse(localStorage.getItem('cj_' + k)) || null; } catch { return null; } },
  _set(k, v) { localStorage.setItem('cj_' + k, JSON.stringify(v)); },

  /* ---- usuarios ---- */
  getUsers()        { return this._get('users') || {}; },
  saveUsers(u)      { this._set('users', u); },
  getUser(email)    { return this.getUsers()[email] || null; },
  saveUser(u)       { const all = this.getUsers(); all[u.email] = u; this.saveUsers(all); },

  /* ---- sesión ---- */
  currentEmail()    { return this._get('session'); },
  setSession(email) { this._set('session', email); },
  clearSession()    { localStorage.removeItem('cj_session'); },

  /* ---- datos por usuario (namespaced) ---- */
  uGet(email, k)    { return this._get('u_' + email + '_' + k); },
  uSet(email, k, v) { this._set('u_' + email + '_' + k, v); },

  /* ---- atajos para el usuario en sesión ---- */
  cu()              { return this.currentEmail(); },
  getData(k)        { return this.uGet(this.cu(), k); },
  setData(k, v)     { this.uSet(this.cu(), k, v); },
};
