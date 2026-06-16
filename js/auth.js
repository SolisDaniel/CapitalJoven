/**
 * auth.js — Autenticación y gestión de sesión
 * Capital Joven | ESCOM — IPN
 *
 * Funciones:
 *   doLogin()         — Valida credenciales e inicia sesión
 *   doRegistro()      — Valida y crea una cuenta nueva
 *   doLogout()        — Cierra la sesión actual
 *   abrirConfig()     — Abre el modal de configuración de perfil
 *   guardarConfig()   — Guarda cambios del perfil (nombre, correo, foto, contraseña)
 *   previewFoto()     — Vista previa de foto en el form de registro
 *   previewCfgFoto()  — Vista previa de foto en configuración
 */

/* ========== LANDING ========== */
function showLandingSection(s) {
  document.getElementById('landing-welcome').classList.toggle('hidden', s !== 'welcome');
  document.getElementById('landing-about').classList.toggle('hidden',   s !== 'about');
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  document.querySelectorAll('.nav-link')[s === 'welcome' ? 0 : 1].classList.add('active');
}

/* ========== LOGIN ========== */
function doLogin() {
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const pass  = document.getElementById('login-pass').value;
  let ok = true;

  document.getElementById('login-error').style.display = 'none';
  clearFg('fg-login-email');
  clearFg('fg-login-pass');

  if (!emailOk(email)) { setFgError('fg-login-email'); ok = false; }
  if (!pass)           { setFgError('fg-login-pass');  ok = false; }
  if (!ok) return;

  const user = DB.getUser(email);
  if (!user || user.password !== pass) {
    document.getElementById('login-error').textContent = 'Correo o contraseña incorrectos.';
    document.getElementById('login-error').style.display = 'block';
    return;
  }

  DB.setSession(email);
  closeModal('modal-login');
  iniciarApp(user);
}

/* ========== REGISTRO ========== */
let regFotoData = null;

function previewFoto(inp) {
  const file = inp.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = e => {
    const prev = document.getElementById('reg-avatar-preview');
    prev.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    regFotoData = e.target.result;
  };
  r.readAsDataURL(file);
}

function doRegistro() {
  const campos = [
    { id: 'fg-reg-nombre',     val: document.getElementById('reg-nombre').value.trim(),                          check: v => v.length > 0 },
    { id: 'fg-reg-apellidos',  val: document.getElementById('reg-apellidos').value.trim(),                       check: v => v.length > 0 },
    { id: 'fg-reg-nacimiento', val: document.getElementById('reg-nacimiento').value,                             check: v => v.length > 0 },
    { id: 'fg-reg-uni',        val: document.getElementById('reg-uni').value.trim(),                             check: v => v.length > 0 },
    { id: 'fg-reg-correo',     val: document.getElementById('reg-correo').value.trim().toLowerCase(),            check: v => emailOk(v) },
    { id: 'fg-reg-tel',        val: document.getElementById('reg-tel').value.trim(),                             check: v => /^\d{10}$/.test(v) },
    { id: 'fg-reg-pass',       val: document.getElementById('reg-pass').value,                                   check: v => v.length >= 6 },
  ];

  let ok = true;
  campos.forEach(c => { clearFg(c.id); if (!c.check(c.val)) { setFgError(c.id); ok = false; } });

  const pass  = document.getElementById('reg-pass').value;
  const pass2 = document.getElementById('reg-pass2').value;
  clearFg('fg-reg-pass2');
  if (pass !== pass2) {
    setFgError('fg-reg-pass2');
    document.getElementById('err-reg-pass2').textContent = 'Las contraseñas no coinciden';
    ok = false;
  }

  const email = document.getElementById('reg-correo').value.trim().toLowerCase();
  document.getElementById('reg-error').style.display = 'none';
  if (!ok) return;

  if (DB.getUser(email)) {
    document.getElementById('reg-error').textContent = 'Este correo ya está registrado.';
    document.getElementById('reg-error').style.display = 'block';
    return;
  }

  const user = {
    email,
    password:    pass,
    nombre:      document.getElementById('reg-nombre').value.trim(),
    apellidos:   document.getElementById('reg-apellidos').value.trim(),
    nacimiento:  document.getElementById('reg-nacimiento').value,
    universidad: document.getElementById('reg-uni').value.trim(),
    telefono:    document.getElementById('reg-tel').value.trim(),
    foto:        regFotoData || null,
    creado:      new Date().toISOString(),
  };

  DB.saveUser(user);
  DB.uSet(email, 'categorias',    categoriasDefault());
  DB.uSet(email, 'transacciones', []);
  DB.uSet(email, 'metas',         []);

  regFotoData = null;
  closeModal('modal-registro');
  showToast('¡Cuenta creada! Inicia sesión.', 'success');
  openModal('modal-login');
  document.getElementById('login-email').value = email;
}

function categoriasDefault() {
  return [
    { id: uid(), emoji: '🍔', nombre: 'Comida',          desc: '' },
    { id: uid(), emoji: '🚌', nombre: 'Transporte',      desc: '' },
    { id: uid(), emoji: '🎬', nombre: 'Entretenimiento', desc: '' },
    { id: uid(), emoji: '🐾', nombre: 'Mascotas',        desc: '' },
    { id: uid(), emoji: '📚', nombre: 'Escuela',         desc: '' },
  ];
}

/* ========== LOGOUT ========== */
function doLogout() {
  DB.clearSession();
  document.getElementById('page-app').style.display = 'none';
  document.getElementById('page-landing').style.display = 'block';
  showLandingSection('welcome');
  showToast('Sesión cerrada', 'success');
}

/* ========== CONFIGURACIÓN ========== */
let cfgFotoData = null;

function previewCfgFoto(inp) {
  const file = inp.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = e => {
    const prev = document.getElementById('cfg-avatar-preview');
    prev.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    cfgFotoData = e.target.result;
  };
  r.readAsDataURL(file);
}

function abrirConfig() {
  const user = DB.getUser(DB.cu());
  if (!user) return;
  cfgFotoData = null;

  document.getElementById('cfg-nombre').value    = user.nombre;
  document.getElementById('cfg-apellidos').value = user.apellidos;
  document.getElementById('cfg-correo').value    = user.email;
  document.getElementById('cfg-nombre-display').textContent = user.nombre + ' ' + user.apellidos;
  document.getElementById('cfg-pass-actual').value    = '';
  document.getElementById('cfg-pass-nueva').value     = '';
  document.getElementById('cfg-pass-confirmar').value = '';

  const prev = document.getElementById('cfg-avatar-preview');
  if (user.foto) {
    prev.innerHTML = `<img src="${user.foto}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
  } else {
    prev.textContent = (user.nombre || 'U')[0].toUpperCase();
  }

  ['fg-cfg-nombre','fg-cfg-apellidos','fg-cfg-correo',
   'fg-cfg-pass-actual','fg-cfg-pass-nueva','fg-cfg-pass-confirmar'].forEach(clearFg);

  openModal('modal-config');
}

function guardarConfig() {
  const nombre     = document.getElementById('cfg-nombre').value.trim();
  const apellidos  = document.getElementById('cfg-apellidos').value.trim();
  const correo     = document.getElementById('cfg-correo').value.trim().toLowerCase();
  const passActual = document.getElementById('cfg-pass-actual').value;
  const passNueva  = document.getElementById('cfg-pass-nueva').value;
  const passConf   = document.getElementById('cfg-pass-confirmar').value;

  ['fg-cfg-nombre','fg-cfg-apellidos','fg-cfg-correo',
   'fg-cfg-pass-actual','fg-cfg-pass-nueva','fg-cfg-pass-confirmar'].forEach(clearFg);

  let ok = true;
  if (!nombre)       { setFgError('fg-cfg-nombre');    ok = false; }
  if (!apellidos)    { setFgError('fg-cfg-apellidos'); ok = false; }
  if (!emailOk(correo)) { setFgError('fg-cfg-correo'); ok = false; }

  const user = DB.getUser(DB.cu());

  /* cambio de contraseña: solo si el usuario llenó alguno de los campos */
  if (passActual || passNueva || passConf) {
    if (passActual !== user.password) {
      setFgError('fg-cfg-pass-actual');
      document.getElementById('err-cfg-pass-actual').textContent = 'Contraseña actual incorrecta';
      ok = false;
    }
    if (passNueva.length < 6) { setFgError('fg-cfg-pass-nueva');     ok = false; }
    if (passNueva !== passConf) { setFgError('fg-cfg-pass-confirmar'); ok = false; }
  }
  if (!ok) return;

  user.nombre    = nombre;
  user.apellidos = apellidos;

  /* cambio de correo */
  if (correo !== user.email) {
    if (DB.getUser(correo)) { showToast('Ese correo ya está en uso', 'error'); return; }
    const allUsers = DB.getUsers();
    const oldEmail = user.email;
    ['categorias', 'transacciones', 'metas'].forEach(k => {
      DB.uSet(correo, k, DB.uGet(oldEmail, k));
    });
    delete allUsers[oldEmail];
    user.email = correo;
    allUsers[correo] = user;
    DB.saveUsers(allUsers);
    DB.setSession(correo);
  }

  if (passNueva) user.password = passNueva;
  if (cfgFotoData) user.foto   = cfgFotoData;

  DB.saveUser(user);
  closeModal('modal-config');
  actualizarUI(user);
  showToast('Perfil actualizado', 'success');
}
