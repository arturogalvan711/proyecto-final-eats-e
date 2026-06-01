const API = 'http://localhost:3000/api';

//  Helpers fetch 
const AL = {
  obtener: async k => {
    const r = await fetch(`${API}/${k}`);
    return r.ok ? r.json() : [];
  },
  agregar: async (k, item) => {
    await fetch(`${API}/${k}`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(item)
    });
  },
  actualizar: async (k, id, cambios) => {
    const lista = await fetch(`${API}/${k}`).then(r => r.json());
    const actual = lista.find(x => x.id === id) || {};
    await fetch(`${API}/${k}/${id}`, {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({...actual, ...cambios})
    });
  },
  eliminar: async (k, id) => {
    await fetch(`${API}/${k}/${id}`, { method: 'DELETE' });
  }
};

//  Utilidades 
function fechaActual() {
  return new Date().toLocaleString('es-MX', { year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
}
function estrellasHTML(n) {
  let s = '';
  for (let i = 1; i <= 5; i++) s += i <= n ? '★' : '☆';
  return `<span style="color:${n >= 4 ? 'var(--amarillo)' : 'var(--apagado)'}">${s}</span>`;
}
function etiquetaEstado(e) {
  const mapa = { pendiente:'naranja', preparando:'amarillo', 'en camino':'azul', entregado:'verde', cancelado:'rojo', abierta:'rojo', resuelta:'verde', activo:'verde', inactivo:'gris', cliente:'azul', admin:'naranja' };
  return `<span class="etiqueta etiqueta-${mapa[e]||'gris'}">${e}</span>`;
}
function notificacion(msg, tipo='info') {
  const el = document.createElement('div');
  el.className = `notificacion-item ${tipo}`;
  el.textContent = msg;
  document.getElementById('notificacion').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}
function confirmar(msg, cb) { if (window.confirm(msg)) cb(); }
function mostrarError(id, mostrar) {
  const el = document.getElementById(id); if (!el) return;
  el.classList.toggle('visible', mostrar);
  const campo = el.previousElementSibling;
  if (campo && (campo.tagName==='INPUT'||campo.tagName==='SELECT'||campo.tagName==='TEXTAREA'))
    campo.classList.toggle('invalido', mostrar);
}
function limpiarError(id) { mostrarError(id, false); }
function validarCampo(val, reglas) {
  if (reglas.requerido && !val.trim()) return false;
  if (reglas.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return false;
  if (reglas.min && val.trim().length < reglas.min) return false;
  if (reglas.telefono && !/^\d{10}$/.test(val)) return false;
  if (reglas.numero && (isNaN(val)||Number(val)<1)) return false;
  return true;
}
function imagenPlatillo(m) {
  return m.img
    ? `<div class="imagen-platillo-wrap"><img class="foto-platillo" src="${m.img}" alt="${m.nombre}" onerror="this.parentNode.innerHTML='<span class=\\'texto-sin-imagen\\'>Sin imagen</span>'"></div>`
    : `<div class="imagen-platillo-wrap"><span class="texto-sin-imagen">Sin imagen disponible</span></div>`;
}

//  Carrito (se queda en memoria) 
let carrito = [];
function actualizarContadorCarrito() {
  const total = carrito.reduce((s, i) => s + i.qty, 0);
  document.getElementById('contador-carrito').textContent = total;
}

//  Autenticación 
let usuarioActual = null;
let pestanaActiva = 'login';

function setPestanaInicio(t) {
  pestanaActiva = t;
  document.querySelectorAll('.pestana-inicio').forEach(p => p.classList.remove('activa'));
  document.querySelector(`.pestana-inicio[onclick*="${t}"]`).classList.add('activa');
  document.getElementById('formulario-login').style.display = t==='login' ? 'block' : 'none';
  document.getElementById('formulario-registro').style.display = t==='registro' ? 'block' : 'none';
  const tipo = document.getElementById('reg-tipo');
  if (tipo) {
    document.getElementById('reg-grupo-matricula').style.display = tipo.value==='repartidor' ? 'block' : 'none';
    tipo.onchange = () => {
      document.getElementById('reg-grupo-matricula').style.display = tipo.value==='repartidor' ? 'block' : 'none';
    };
  }
}

async function hacerLogin() {
  const correo = document.getElementById('login-correo').value.trim();
  const pass = document.getElementById('login-contrasena').value;
  const res = await fetch(`${API}/login`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({correo, pass})
  });
  const data = await res.json();
  if (!data.ok) { notificacion('Credenciales incorrectas', 'error'); return; }
  usuarioActual = data.user;
  sessionStorage.setItem('sesion', JSON.stringify(usuarioActual));
  document.getElementById('pantalla-inicio').classList.remove('activa');
  document.getElementById('aplicacion').style.display = 'grid';
  carrito = [];
  configurarInterfaz();
  notificacion(`¡Bienvenido, ${usuarioActual.nombre.split(' ')[0]}!`, 'exito');
}

function hacerLogout() {
  usuarioActual = null; carrito = [];
  sessionStorage.removeItem('sesion');
  document.getElementById('aplicacion').style.display = 'none';
  document.getElementById('pantalla-inicio').classList.add('activa');
  document.getElementById('login-correo').value = '';
  document.getElementById('login-contrasena').value = '';
}

async function hacerRegistro() {
  const nombre = document.getElementById('reg-nombre').value.trim();
  const correo = document.getElementById('reg-correo').value.trim();
  const tel = document.getElementById('reg-telefono').value.trim();
  const tipo = document.getElementById('reg-tipo').value;
  const matricula = document.getElementById('reg-matricula').value.trim();
  const pass = document.getElementById('reg-contrasena').value.trim();
  let ok = true;
  if (!validarCampo(nombre,{requerido:true})) { mostrarError('err-reg-nombre',true); ok=false; } else limpiarError('err-reg-nombre');
  if (!validarCampo(correo,{correo:true})) { mostrarError('err-reg-correo',true); ok=false; } else limpiarError('err-reg-correo');
  if (!validarCampo(tel,{telefono:true})) { mostrarError('err-reg-telefono',true); ok=false; } else limpiarError('err-reg-telefono');
  if (tipo==='repartidor'&&!matricula) { mostrarError('err-reg-matricula',true); ok=false; } else limpiarError('err-reg-matricula');
  if (!validarCampo(pass,{min:6})) { mostrarError('err-reg-contrasena',true); ok=false; } else limpiarError('err-reg-contrasena');
  if (!ok) return;

  // verificar correo duplicado
  const [usuarios, reps] = await Promise.all([AL.obtener('usuarios'), AL.obtener('repartidores')]);
  if (usuarios.find(u=>u.correo===correo)||reps.find(r=>r.correo===correo)) {
    mostrarError('err-reg-correo',true);
    document.getElementById('err-reg-correo').textContent='Correo ya registrado'; return;
  }
  if (tipo==='repartidor') {
    await AL.agregar('repartidores',{id:'r'+Date.now(),nombre,correo,telefono:tel,matricula,estado:'activo',calificacion:0,pass,fecha:fechaActual()});
    notificacion('Cuenta de repartidor creada. Inicia sesión.','exito');
  } else {
    await AL.agregar('usuarios',{id:'u'+Date.now(),nombre,correo,telefono:tel,tipo:'cliente',pass,fecha:fechaActual()});
    notificacion('Cuenta creada. Inicia sesión.','exito');
  }
  setPestanaInicio('login');
}

//  Navegación 
const MENUS_ROL = {
  admin: [{etiqueta:'Dashboard',pagina:'dashboard'},{etiqueta:'Usuarios',pagina:'usuarios'},{etiqueta:'Repartidores',pagina:'repartidores'},{etiqueta:'Menú',pagina:'menu-admin'},{etiqueta:'Pedidos',pagina:'pedidos-admin'},{etiqueta:'Incidencias',pagina:'incidencias'},{etiqueta:'Calificaciones',pagina:'calificaciones-admin'}],
  cliente: [{etiqueta:'Inicio',pagina:'cliente-inicio'},{etiqueta:'Ver Menú',pagina:'cliente-menu'},{etiqueta:'Mi Carrito',pagina:'cliente-carrito'},{etiqueta:'Mis Pedidos',pagina:'cliente-pedidos'},{etiqueta:'Mi Perfil',pagina:'cliente-perfil'}],
  repartidor: [{etiqueta:'Inicio',pagina:'rep-inicio'},{etiqueta:'Disponibles',pagina:'rep-disponibles'},{etiqueta:'En Curso',pagina:'rep-activos'},{etiqueta:'Historial',pagina:'rep-historial'},{etiqueta:'Mi Perfil',pagina:'rep-perfil'}]
};

function configurarInterfaz() {
  const rol = usuarioActual.tipo==='repartidor'?'repartidor':usuarioActual.tipo==='admin'?'admin':'cliente';
  const nav = document.getElementById('contenedor-menu');
  nav.innerHTML = '';
  MENUS_ROL[rol].forEach(item => {
    const el = document.createElement('div');
    el.className = 'elemento-menu';
    el.dataset.page = item.pagina;
    el.textContent = item.etiqueta;
    el.onclick = () => navegar(item.pagina);
    nav.appendChild(el);
  });
  const iniciales = usuarioActual.nombre.split(' ').map(w=>w[0]).join('').substring(0,2).toUpperCase();
  document.getElementById('avatar-usuario').textContent = iniciales;
  document.getElementById('mostrar-nombre-usuario').textContent = usuarioActual.nombre;
  document.getElementById('mostrar-rol-usuario').textContent = rol.charAt(0).toUpperCase()+rol.slice(1);
  navegar(MENUS_ROL[rol][0].pagina);
}

function navegar(pagina) {
  document.querySelectorAll('.pagina').forEach(p => p.classList.remove('activa'));
  document.querySelectorAll('.elemento-menu').forEach(n => n.classList.remove('activo'));
  const pg = document.getElementById('pagina-'+pagina);
  if (pg) pg.classList.add('activa');
  const ni = document.querySelector(`.elemento-menu[data-page="${pagina}"]`);
  if (ni) ni.classList.add('activo');
  renderizarPagina(pagina);
}

function renderizarPagina(pagina) {
  const mapa = {
    'dashboard': mostrarDashboard, 'usuarios': mostrarUsuarios, 'repartidores': mostrarRepartidores,
    'menu-admin': mostrarMenuAdmin, 'pedidos-admin': mostrarPedidosAdmin, 'incidencias': mostrarIncidencias,
    'calificaciones-admin': mostrarCalificacionesAdmin, 'cliente-inicio': mostrarInicioCliente,
    'cliente-menu': mostrarMenuCliente, 'cliente-carrito': mostrarCarrito, 'cliente-pedidos': mostrarPedidosCliente,
    'cliente-perfil': mostrarPerfilCliente, 'rep-inicio': mostrarInicioRepartidor,
    'rep-disponibles': mostrarDisponiblesRep, 'rep-activos': mostrarActivosRep,
    'rep-historial': mostrarHistorialRep, 'rep-perfil': mostrarPerfilRep,
  };
  if (mapa[pagina]) mapa[pagina]();
}

//  Modales 
function abrirModal(id) {
  document.getElementById(id).style.display = 'flex';
  if (id==='modal-asignar') llenarModalAsignar();
}
function cerrarModal(id) { document.getElementById(id).style.display = 'none'; }
function cerrarModalFondo(e, id) { if (e.target===document.getElementById(id)) cerrarModal(id); }

// ── Dashboard Admin ────────────────────────────────────────────
async function mostrarDashboard() {
  const [pedidos, reps] = await Promise.all([AL.obtener('pedidos'), AL.obtener('repartidores')]);
  const ingresos = pedidos.filter(p=>p.estado==='entregado').reduce((s,p)=>s+p.total,0);
  document.getElementById('fila-estadisticas-admin').innerHTML = `
    <div class="tarjeta-estadistica"><div class="icono-estadistica">P</div><div class="valor-estadistica">${pedidos.length}</div><div class="etiqueta-estadistica">Total Pedidos</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--naranja-cla);color:var(--naranja)">!</div><div class="valor-estadistica" style="color:var(--naranja)">${pedidos.filter(p=>p.estado==='pendiente').length}</div><div class="etiqueta-estadistica">Pendientes</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--azul-cla);color:var(--azul)">C</div><div class="valor-estadistica" style="color:var(--azul)">${pedidos.filter(p=>p.estado==='en camino').length}</div><div class="etiqueta-estadistica">En Camino</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--verde-cla);color:var(--verde)">E</div><div class="valor-estadistica" style="color:var(--verde)">${pedidos.filter(p=>p.estado==='entregado').length}</div><div class="etiqueta-estadistica">Entregados</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--verde-cla);color:var(--verde)">$</div><div class="valor-estadistica" style="color:var(--verde)">$${ingresos}</div><div class="etiqueta-estadistica">Ingresos</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica">R</div><div class="valor-estadistica">${reps.filter(r=>r.estado==='activo').length}</div><div class="etiqueta-estadistica">Repartidores</div></div>`;
  const recientes = [...pedidos].sort((a,b)=>b.id.localeCompare(a.id)).slice(0,5);
  document.getElementById('pedidos-recientes').innerHTML = recientes.length
    ? recientes.map(p=>`<div class="fila-detalle"><div><b>${p.id}</b> — ${p.clienteNombre}<br><span style="font-size:12px;color:var(--apagado)">${(typeof p.items==='string'?JSON.parse(p.items):p.items).map(i=>i.nombre).join(', ')}</span></div>${etiquetaEstado(p.estado)}</div>`).join('')
    : '<div class="estado-vacio"><div class="icono-vacio">0</div><p>Sin pedidos</p></div>';
  const topReps = [...reps].sort((a,b)=>b.calificacion-a.calificacion).slice(0,4);
  document.getElementById('top-repartidores').innerHTML = topReps.map(r=>`
    <div class="fila-detalle"><div><b>${r.nombre}</b><br><span style="font-size:12px;color:var(--apagado)">${r.matricula}</span></div>${estrellasHTML(Math.round(r.calificacion))}</div>`).join('');
}

//  Usuarios 
async function mostrarUsuarios() {
  const q = (document.getElementById('buscar-usuarios')||{}).value?.toLowerCase()||'';
  const f = (document.getElementById('filtro-usuarios')||{}).value||'';
  let datos = await AL.obtener('usuarios');
  if (q) datos = datos.filter(u=>u.nombre.toLowerCase().includes(q)||u.correo.toLowerCase().includes(q));
  if (f) datos = datos.filter(u=>u.tipo===f);
  document.getElementById('cuerpo-tabla-usuarios').innerHTML = datos.length
    ? datos.map(u=>`<tr><td><b>${u.nombre}</b></td><td>${u.correo}</td><td>${u.telefono}</td><td>${etiquetaEstado(u.tipo)}</td><td style="color:var(--apagado);font-size:12px">${u.fecha}</td><td><div class="acciones"><button class="boton boton-peligro boton-sm" onclick="eliminarUsuario('${u.id}')">Eliminar</button></div></td></tr>`).join('')
    : '<tr><td colspan="6"><div class="estado-vacio"><div class="icono-vacio">0</div><p>No hay usuarios</p></div></td></tr>';
}

async function guardarUsuario() {
  const nombre = document.getElementById('mu-nombre').value.trim();
  const correo = document.getElementById('mu-correo').value.trim();
  const tel = document.getElementById('mu-telefono').value.trim();
  const tipo = document.getElementById('mu-tipo').value;
  const pass = document.getElementById('mu-contrasena').value.trim();
  let ok = true;
  if (!nombre) { mostrarError('err-mu-nombre',true); ok=false; } else limpiarError('err-mu-nombre');
  if (!validarCampo(correo,{correo:true})) { mostrarError('err-mu-correo',true); ok=false; } else limpiarError('err-mu-correo');
  if (!validarCampo(tel,{telefono:true})) { mostrarError('err-mu-telefono',true); ok=false; } else limpiarError('err-mu-telefono');
  if (!validarCampo(pass,{min:6})) { mostrarError('err-mu-contrasena',true); ok=false; } else limpiarError('err-mu-contrasena');
  if (!ok) return;
  const usuarios = await AL.obtener('usuarios');
  if (usuarios.find(u=>u.correo===correo)) { mostrarError('err-mu-correo',true); document.getElementById('err-mu-correo').textContent='Correo ya registrado'; return; }
  await AL.agregar('usuarios',{id:'u'+Date.now(),nombre,correo,telefono:tel,tipo,pass,fecha:fechaActual()});
  cerrarModal('modal-usuario'); mostrarUsuarios(); notificacion('Usuario creado','exito');
}

function eliminarUsuario(id) {
  confirmar('¿Eliminar este usuario?', async () => { await AL.eliminar('usuarios',id); mostrarUsuarios(); notificacion('Usuario eliminado','exito'); });
}

//  Repartidores 
async function mostrarRepartidores() {
  const q = (document.getElementById('buscar-repartidores')||{}).value?.toLowerCase()||'';
  const f = (document.getElementById('filtro-repartidores')||{}).value||'';
  let datos = await AL.obtener('repartidores');
  if (q) datos = datos.filter(r=>r.nombre.toLowerCase().includes(q)||r.matricula.toLowerCase().includes(q));
  if (f) datos = datos.filter(r=>r.estado===f);
  const pedidos = await AL.obtener('pedidos');
  document.getElementById('cuerpo-tabla-repartidores').innerHTML = datos.length
    ? datos.map(r=>`<tr><td><b>${r.nombre}</b><br><span style="font-size:12px;color:var(--apagado)">${r.correo}</span></td><td><code style="background:var(--fondo);padding:2px 6px;border-radius:4px">${r.matricula}</code></td><td>${estrellasHTML(Math.round(r.calificacion))} <span style="font-size:12px;color:var(--apagado)">${r.calificacion||0}</span></td><td>${etiquetaEstado(r.estado)}</td><td>${pedidos.filter(p=>p.repartidorId===r.id&&p.estado==='entregado').length}</td><td><div class="acciones"><button class="boton boton-secundario boton-sm" onclick="toggleEstadoRep('${r.id}')">${r.estado==='activo'?'Desactivar':'Activar'}</button><button class="boton boton-peligro boton-sm" onclick="eliminarRepartidor('${r.id}')">Eliminar</button></div></td></tr>`).join('')
    : '<tr><td colspan="6"><div class="estado-vacio"><div class="icono-vacio">0</div><p>No hay repartidores</p></div></td></tr>';
}

async function guardarRepartidor() {
  const nombre = document.getElementById('mr-nombre').value.trim();
  const correo = document.getElementById('mr-correo').value.trim();
  const tel = document.getElementById('mr-telefono').value.trim();
  const mat = document.getElementById('mr-matricula').value.trim();
  const pass = document.getElementById('mr-contrasena').value.trim();
  let ok = true;
  if (!nombre) { mostrarError('err-mr-nombre',true); ok=false; } else limpiarError('err-mr-nombre');
  if (!validarCampo(correo,{correo:true})) { mostrarError('err-mr-correo',true); ok=false; } else limpiarError('err-mr-correo');
  if (!validarCampo(tel,{telefono:true})) { mostrarError('err-mr-telefono',true); ok=false; } else limpiarError('err-mr-telefono');
  if (!mat) { mostrarError('err-mr-matricula',true); ok=false; } else limpiarError('err-mr-matricula');
  if (!validarCampo(pass,{min:6})) { mostrarError('err-mr-contrasena',true); ok=false; } else limpiarError('err-mr-contrasena');
  if (!ok) return;
  const [reps, usuarios] = await Promise.all([AL.obtener('repartidores'), AL.obtener('usuarios')]);
  if (reps.find(r=>r.correo===correo)||usuarios.find(u=>u.correo===correo)) { mostrarError('err-mr-correo',true); document.getElementById('err-mr-correo').textContent='Correo ya registrado'; return; }
  await AL.agregar('repartidores',{id:'r'+Date.now(),nombre,correo,telefono:tel,matricula:mat,estado:'activo',calificacion:0,pass,fecha:fechaActual()});
  cerrarModal('modal-repartidor'); mostrarRepartidores(); notificacion('Repartidor registrado','exito');
}

function toggleEstadoRep(id) {
  confirmar('¿Cambiar estado?', async () => {
    const reps = await AL.obtener('repartidores');
    const r = reps.find(x=>x.id===id); if (!r) return;
    await AL.actualizar('repartidores',id,{estado: r.estado==='activo'?'inactivo':'activo'});
    mostrarRepartidores(); notificacion('Estado actualizado','exito');
  });
}

function eliminarRepartidor(id) {
  confirmar('¿Eliminar este repartidor?', async () => { await AL.eliminar('repartidores',id); mostrarRepartidores(); notificacion('Repartidor eliminado','exito'); });
}

//  Menú Admin 
async function mostrarMenuAdmin() {
  const q = (document.getElementById('buscar-menu-admin')||{}).value?.toLowerCase()||'';
  const f = (document.getElementById('filtro-menu-admin')||{}).value||'';
  let datos = await AL.obtener('menu');
  if (q) datos = datos.filter(m=>m.nombre.toLowerCase().includes(q)||m.categoria.toLowerCase().includes(q));
  if (f) datos = datos.filter(m=>m.categoria===f);
  document.getElementById('cuadricula-menu-admin').innerHTML = datos.length
    ? datos.map(m=>`<div class="tarjeta-platillo"><div class="imagen-platillo-emoji" style="${m.disponible?'':'opacity:.4'}">${imagenPlatillo(m)}</div><div class="cuerpo-platillo"><div class="nombre-platillo">${m.nombre} ${!m.disponible?'<span style="color:var(--rojo);font-size:11px">(Agotado)</span>':''}</div><div class="desc-platillo">${m.desc}</div><div style="font-size:12px;color:var(--apagado);margin-bottom:10px">${m.tiempo} min</div><div class="pie-platillo"><span class="precio-platillo">$${m.precio}</span><span class="categoria-platillo">${m.categoria}</span></div><div style="display:flex;gap:8px;margin-top:12px"><button class="boton boton-secundario boton-sm" onclick="toggleDisponiblePlatillo('${m.id}')">${m.disponible?'Agotar':'Activar'}</button><button class="boton boton-peligro boton-sm" onclick="eliminarPlatillo('${m.id}')">Eliminar</button></div></div></div>`).join('')
    : '<div class="estado-vacio"><div class="icono-vacio">0</div><p>No hay platillos en el menú</p></div>';
}

async function guardarPlatillo() {
  const nombre = document.getElementById('mp-nombre').value.trim();
  const desc = document.getElementById('mp-descripcion').value.trim();
  const categoria = document.getElementById('mp-categoria').value;
  const img = document.getElementById('mp-imagen').value.trim();
  const precio = Number(document.getElementById('mp-precio').value);
  const tiempo = Number(document.getElementById('mp-tiempo').value);
  const disponible = document.getElementById('mp-disponible').value==='true';
  let ok = true;
  if (!nombre) { mostrarError('err-mp-nombre',true); ok=false; } else limpiarError('err-mp-nombre');
  if (!desc) { mostrarError('err-mp-descripcion',true); ok=false; } else limpiarError('err-mp-descripcion');
  if (!precio||precio<1) { mostrarError('err-mp-precio',true); ok=false; } else limpiarError('err-mp-precio');
  if (!tiempo||tiempo<1) { mostrarError('err-mp-tiempo',true); ok=false; } else limpiarError('err-mp-tiempo');
  if (!ok) return;
  await AL.agregar('menu',{id:'m'+Date.now(),nombre,desc,categoria,img,precio,tiempo,disponible,fecha:fechaActual()});
  cerrarModal('modal-platillo'); mostrarMenuAdmin(); notificacion('Platillo agregado al menú','exito');
}

function toggleDisponiblePlatillo(id) {
  confirmar('¿Cambiar disponibilidad?', async () => {
    const menu = await AL.obtener('menu');
    const m = menu.find(x=>x.id===id); if (!m) return;
    await AL.actualizar('menu',id,{disponible: !m.disponible});
    mostrarMenuAdmin(); notificacion(m.disponible?'Platillo agotado':'Platillo disponible','info');
  });
}

function eliminarPlatillo(id) {
  confirmar('¿Eliminar este platillo del menú?', async () => { await AL.eliminar('menu',id); mostrarMenuAdmin(); notificacion('Platillo eliminado','exito'); });
}

//  Pedidos Admin 
async function mostrarPedidosAdmin() {
  const q = (document.getElementById('buscar-pedidos-admin')||{}).value?.toLowerCase()||'';
  const f = (document.getElementById('filtro-pedidos-admin')||{}).value||'';
  let datos = await AL.obtener('pedidos');
  datos = datos.map(p=>({...p, items: typeof p.items==='string'?JSON.parse(p.items):p.items}));
  if (q) datos = datos.filter(p=>p.id.toLowerCase().includes(q)||p.clienteNombre.toLowerCase().includes(q));
  if (f) datos = datos.filter(p=>p.estado===f);
  document.getElementById('cuerpo-tabla-pedidos-admin').innerHTML = datos.length
    ? datos.map(p=>`<tr><td><b>${p.id}</b></td><td>${p.clienteNombre}</td><td>${p.repartidorNombre||'<span style="color:var(--apagado)">Sin asignar</span>'}</td><td style="font-size:12px">${p.items.map(i=>`${i.nombre} x${i.qty}`).join('<br>')}</td><td>${etiquetaEstado(p.estado)}</td><td><b>$${p.total}</b></td><td><div class="acciones">${p.estado==='pendiente'?`<button class="boton boton-secundario boton-sm" onclick="abrirAsignar('${p.id}')">Asignar</button>`:''}${p.estado==='preparando'?`<button class="boton boton-primario boton-sm" onclick="marcarEnCamino('${p.id}')">En camino</button>`:''}${p.estado==='en camino'?`<button class="boton boton-exito boton-sm" onclick="completarPedidoAdmin('${p.id}')">Entregar</button>`:''}${['pendiente','preparando'].includes(p.estado)?`<button class="boton boton-peligro boton-sm" onclick="cancelarPedidoAdmin('${p.id}')">Cancelar</button>`:''}</div></td></tr>`).join('')
    : '<tr><td colspan="7"><div class="estado-vacio"><div class="icono-vacio">0</div><p>No hay pedidos</p></div></td></tr>';
}

function marcarEnCamino(id) {
  confirmar('¿Marcar en camino?', async () => { await AL.actualizar('pedidos',id,{estado:'en camino'}); mostrarPedidosAdmin(); notificacion('Pedido en camino','info'); });
}
function completarPedidoAdmin(id) {
  confirmar('¿Marcar como entregado?', async () => { await AL.actualizar('pedidos',id,{estado:'entregado'}); mostrarPedidosAdmin(); notificacion('Pedido entregado','exito'); });
}
function cancelarPedidoAdmin(id) {
  confirmar('¿Cancelar este pedido?', async () => { await AL.actualizar('pedidos',id,{estado:'cancelado'}); mostrarPedidosAdmin(); notificacion('Pedido cancelado','info'); });
}

//  Asignar repartidor 
function abrirAsignar(pedidoId) {
  document.getElementById('id-pedido-asignar').textContent = pedidoId;
  window._pedidoAsignar = pedidoId;
  abrirModal('modal-asignar');
}
async function llenarModalAsignar() {
  const reps = (await AL.obtener('repartidores')).filter(r=>r.estado==='activo');
  document.getElementById('ma-repartidor').innerHTML = reps.length
    ? reps.map(r=>`<option value="${r.id}">${r.nombre} (${r.matricula})</option>`).join('')
    : '<option value="">No hay repartidores activos</option>';
}
async function confirmarAsignacion() {
  const repId = document.getElementById('ma-repartidor').value;
  if (!repId) { mostrarError('err-ma-repartidor',true); return; } limpiarError('err-ma-repartidor');
  const reps = await AL.obtener('repartidores');
  const rep = reps.find(r=>r.id===repId);
  if (!rep) { notificacion('Repartidor no encontrado','error'); return; }
  await AL.actualizar('pedidos',window._pedidoAsignar,{repartidorId:repId,repartidorNombre:rep.nombre,estado:'preparando'});
  cerrarModal('modal-asignar'); mostrarPedidosAdmin(); notificacion(`Asignado a ${rep.nombre}`,'exito');
}

//  Incidencias 
async function mostrarIncidencias() {
  const datos = await AL.obtener('incidencias');
  document.getElementById('cuerpo-tabla-incidencias').innerHTML = datos.length
    ? datos.map(i=>`<tr><td><b>${i.pedidoId}</b></td><td>${i.reportadoPor}</td><td>${i.tipo}</td><td style="font-size:12px;max-width:200px">${i.desc}</td><td>${etiquetaEstado(i.estado)}</td><td style="font-size:12px;color:var(--apagado)">${i.fecha}</td><td>${i.estado==='abierta'?`<button class="boton boton-exito boton-sm" onclick="resolverIncidencia('${i.id}')">Resolver</button>`:''}</td></tr>`).join('')
    : '<tr><td colspan="7"><div class="estado-vacio"><div class="icono-vacio">0</div><p>Sin incidencias</p></div></td></tr>';
}
function resolverIncidencia(id) {
  confirmar('¿Marcar como resuelta?', async () => { await AL.actualizar('incidencias',id,{estado:'resuelta'}); mostrarIncidencias(); notificacion('Incidencia resuelta','exito'); });
}

//  Calificaciones Admin 
async function mostrarCalificacionesAdmin() {
  const datos = await AL.obtener('calificaciones');
  document.getElementById('cuerpo-tabla-calificaciones-admin').innerHTML = datos.length
    ? datos.map(c=>`<tr><td><b>${c.repartidorNombre}</b></td><td>${c.clienteNombre}</td><td>${c.pedidoId}</td><td>${estrellasHTML(c.puntaje)} ${c.puntaje}/5</td><td style="font-size:12px">${c.comentario||'—'}</td><td style="font-size:12px;color:var(--apagado)">${c.fecha}</td></tr>`).join('')
    : '<tr><td colspan="6"><div class="estado-vacio"><div class="icono-vacio">★</div><p>Sin calificaciones</p></div></td></tr>';
}

//  Cliente Inicio 
async function mostrarInicioCliente() {
  document.getElementById('bienvenida-cliente').textContent = 'Bienvenido a E-Eats';
  const pedidos = (await AL.obtener('pedidos')).filter(p=>p.clienteId===usuarioActual.id);
  const gasto = pedidos.filter(p=>p.estado==='entregado').reduce((s,p)=>s+p.total,0);
  document.getElementById('estadisticas-cliente').innerHTML = `
    <div class="tarjeta-estadistica"><div class="icono-estadistica">P</div><div class="valor-estadistica">${pedidos.length}</div><div class="etiqueta-estadistica">Total Pedidos</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--naranja-cla);color:var(--naranja)">A</div><div class="valor-estadistica" style="color:var(--naranja)">${pedidos.filter(p=>['pendiente','preparando','en camino'].includes(p.estado)).length}</div><div class="etiqueta-estadistica">Activos</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--verde-cla);color:var(--verde)">E</div><div class="valor-estadistica" style="color:var(--verde)">${pedidos.filter(p=>p.estado==='entregado').length}</div><div class="etiqueta-estadistica">Entregados</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--verde-cla);color:var(--verde)">$</div><div class="valor-estadistica">$${gasto}</div><div class="etiqueta-estadistica">Total Gastado</div></div>`;
  const recientes = [...pedidos].sort((a,b)=>b.id.localeCompare(a.id)).slice(0,4);
  document.getElementById('ultimos-pedidos-cliente').innerHTML = recientes.length
    ? recientes.map(p=>`<div class="fila-detalle"><div><b>${p.id}</b><br><span style="font-size:12px;color:var(--apagado)">${(typeof p.items==='string'?JSON.parse(p.items):p.items).map(i=>i.nombre).join(', ')}</span></div><div style="display:flex;align-items:center;gap:8px">${etiquetaEstado(p.estado)}<b>$${p.total}</b></div></div>`).join('')
    : '<div class="estado-vacio"><div class="icono-vacio">0</div><p>Aún no has hecho pedidos. ¡Revisa el menú!</p></div>';
}

//  Menú Cliente 
async function mostrarMenuCliente() {
  const q = (document.getElementById('buscar-menu-cliente')||{}).value?.toLowerCase()||'';
  const f = (document.getElementById('filtro-menu-cliente')||{}).value||'';
  let datos = (await AL.obtener('menu')).filter(m=>m.disponible||m.disponible===1);
  if (q) datos = datos.filter(m=>m.nombre.toLowerCase().includes(q)||m.categoria.toLowerCase().includes(q));
  if (f) datos = datos.filter(m=>m.categoria===f);
  document.getElementById('cuadricula-menu-cliente').innerHTML = datos.length ? datos.map(m => {
    const enCarrito = carrito.find(c=>c.platilloId===m.id);
    return `<div class="tarjeta-platillo">
      <div class="imagen-platillo-emoji">${imagenPlatillo(m)}</div>
      <div class="cuerpo-platillo">
        <div class="nombre-platillo">${m.nombre}</div>
        <div class="desc-platillo">${m.desc}</div>
        <div style="font-size:12px;color:var(--apagado);margin-bottom:10px">${m.tiempo} min preparación</div>
        <div class="pie-platillo"><span class="precio-platillo">$${m.precio}</span><span class="categoria-platillo">${m.categoria}</span></div>
        <div style="margin-top:12px">
          ${enCarrito
            ? `<div class="control-cantidad"><button class="boton-cantidad" onclick="cambiarCantidad('${m.id}',-1)">−</button><span style="font-weight:600;min-width:20px;text-align:center">${enCarrito.qty}</span><button class="boton-cantidad" onclick="cambiarCantidad('${m.id}',1)">+</button><span style="font-size:12px;color:var(--verde);margin-left:4px">En carrito</span></div>`
            : `<button class="boton boton-primario boton-full" onclick="agregarAlCarrito('${m.id}')">Agregar al carrito</button>`}
        </div>
      </div>
    </div>`;
  }).join('') : '<div class="estado-vacio"><div class="icono-vacio">0</div><p>No hay platillos disponibles en esta categoría</p></div>';
  actualizarContadorCarrito();
}

async function agregarAlCarrito(platilloId) {
  const menu = await AL.obtener('menu');
  const m = menu.find(x=>x.id===platilloId); if (!m) return;
  const idx = carrito.findIndex(c=>c.platilloId===platilloId);
  if (idx>=0) carrito[idx].qty++;
  else carrito.push({platilloId:m.id,nombre:m.nombre,precio:m.precio,qty:1});
  notificacion(`${m.nombre} agregado al carrito`,'exito');
  mostrarMenuCliente();
}

function cambiarCantidad(platilloId, delta) {
  const idx = carrito.findIndex(c=>c.platilloId===platilloId); if (idx<0) return;
  carrito[idx].qty += delta;
  if (carrito[idx].qty<=0) carrito.splice(idx,1);
  mostrarMenuCliente();
}

//  Carrito 
function mostrarCarrito() {
  actualizarContadorCarrito();
  if (!carrito.length) {
    document.getElementById('articulos-carrito').innerHTML = '<div class="estado-vacio"><div class="icono-vacio">0</div><p>Tu carrito está vacío.<br><a onclick="navegar(\'cliente-menu\')" style="color:var(--naranja);cursor:pointer">Ver el menú</a></p></div>';
    document.getElementById('resumen-carrito').innerHTML = '<p style="color:var(--apagado);font-size:14px">Agrega platillos para continuar</p>';
    return;
  }
  const total = carrito.reduce((s,i)=>s+i.precio*i.qty,0);
  document.getElementById('articulos-carrito').innerHTML = carrito.map(i=>`
    <div class="fila-articulo-pedido">
      <div style="display:flex;align-items:center;gap:10px"><div><div style="font-weight:500">${i.nombre}</div><div style="font-size:12px;color:var(--apagado)">$${i.precio} c/u</div></div></div>
      <div style="display:flex;align-items:center;gap:12px">
        <div class="control-cantidad">
          <button class="boton-cantidad" onclick="cambiarCantidadCarrito('${i.platilloId}',-1)">−</button>
          <span style="font-weight:600;min-width:20px;text-align:center">${i.qty}</span>
          <button class="boton-cantidad" onclick="cambiarCantidadCarrito('${i.platilloId}',1)">+</button>
        </div>
        <b style="min-width:50px;text-align:right">$${i.precio*i.qty}</b>
      </div>
    </div>`).join('');
  document.getElementById('resumen-carrito').innerHTML = `
    ${carrito.map(i=>`<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span>${i.nombre} x${i.qty}</span><span>$${i.precio*i.qty}</span></div>`).join('')}
    <div style="border-top:2px solid var(--borde);margin-top:12px;padding-top:12px;display:flex;justify-content:space-between;font-size:18px;font-weight:900"><span>Total</span><span style="color:var(--verde)">$${total}</span></div>`;
}

function cambiarCantidadCarrito(platilloId, delta) {
  const idx = carrito.findIndex(c=>c.platilloId===platilloId); if (idx<0) return;
  carrito[idx].qty += delta;
  if (carrito[idx].qty<=0) carrito.splice(idx,1);
  mostrarCarrito();
}

async function confirmarPedido() {
  if (!carrito.length) { notificacion('Tu carrito está vacío','error'); return; }
  const destino = document.getElementById('destino-pedido').value.trim();
  if (!destino) { mostrarError('err-destino-pedido',true); return; } else limpiarError('err-destino-pedido');
  const notas = document.getElementById('notas-pedido').value.trim();
  const total = carrito.reduce((s,i)=>s+i.precio*i.qty,0);
  const pedidos = await AL.obtener('pedidos');
  const nuevoId = 'P'+String(pedidos.length+1).padStart(3,'0');
  await AL.agregar('pedidos',{
    id:nuevoId, clienteId:usuarioActual.id, clienteNombre:usuarioActual.nombre,
    repartidorId:null, repartidorNombre:null,
    items:JSON.parse(JSON.stringify(carrito)),
    destino, notas, total, estado:'pendiente', fecha:fechaActual()
  });
  carrito = [];
  document.getElementById('destino-pedido').value = '';
  document.getElementById('notas-pedido').value = '';
  notificacion(`¡Pedido ${nuevoId} confirmado! Espera la confirmación.`,'exito');
  navegar('cliente-pedidos');
}

//  Pedidos Cliente 
async function mostrarPedidosCliente() {
  const f = (document.getElementById('filtro-pedidos-cliente')||{}).value||'';
  let datos = (await AL.obtener('pedidos')).filter(p=>p.clienteId===usuarioActual.id);
  datos = datos.map(p=>({...p,items:typeof p.items==='string'?JSON.parse(p.items):p.items}));
  if (f) datos = datos.filter(p=>p.estado===f);
  const cals = await AL.obtener('calificaciones');
  document.getElementById('cuadricula-pedidos-cliente').innerHTML = datos.length
    ? [...datos].sort((a,b)=>b.id.localeCompare(a.id)).map(p=>{
        const yaCalificado = cals.find(c=>c.pedidoId===p.id);
        return `<div class="tarjeta" style="${p.estado==='en camino'?'border-left:3px solid var(--azul)':''}${p.estado==='entregado'?'border-left:3px solid var(--verde)':''}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><code style="background:var(--fondo);padding:3px 8px;border-radius:4px;font-size:13px">${p.id}</code>${etiquetaEstado(p.estado)}</div>
          <div style="margin-bottom:10px">${p.items.map(i=>`<div style="font-size:13px;margin-bottom:4px">${i.nombre} x${i.qty} — <b>$${i.precio*i.qty}</b></div>`).join('')}</div>
          <div style="font-size:12px;color:var(--apagado);margin-bottom:4px">${p.destino}</div>
          ${p.notas?`<div style="font-size:12px;color:var(--apagado);margin-bottom:8px">${p.notas}</div>`:''}
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><span style="font-size:12px;color:var(--apagado)">${p.repartidorNombre||'Sin repartidor'}</span><b style="color:var(--verde)">$${p.total}</b></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${p.estado==='pendiente'?`<button class="boton boton-peligro boton-sm" onclick="cancelarPedidoCliente('${p.id}')">Cancelar</button>`:''}
            ${'en camino'===p.estado?`<button class="boton boton-secundario boton-sm" onclick="reportarIncidencia('${p.id}')">Reportar incidencia</button>`:''}
            ${p.estado==='entregado'&&!yaCalificado?`<button class="boton boton-primario boton-sm" onclick="abrirCalificar('${p.id}')">Calificar</button>`:''}
            ${yaCalificado?`<span style="font-size:12px;color:var(--apagado)">${estrellasHTML(yaCalificado.puntaje)} Calificado</span>`:''}
          </div>
        </div>`;
      }).join('')
    : '<div class="estado-vacio"><div class="icono-vacio">0</div><p>No tienes pedidos en este estado</p></div>';
}

function cancelarPedidoCliente(id) {
  confirmar('¿Cancelar este pedido?', async () => { await AL.actualizar('pedidos',id,{estado:'cancelado'}); mostrarPedidosCliente(); notificacion('Pedido cancelado','info'); });
}

function mostrarPerfilCliente() {
  document.getElementById('perfil-nombre').value = usuarioActual.nombre;
  document.getElementById('perfil-telefono').value = usuarioActual.telefono||'';
  document.getElementById('perfil-correo').value = usuarioActual.correo;
}

async function guardarPerfil() {
  const nombre = document.getElementById('perfil-nombre').value.trim();
  const tel = document.getElementById('perfil-telefono').value.trim();
  if (!nombre) { notificacion('El nombre no puede estar vacío','error'); return; }
  if (tel&&!/^\d{10}$/.test(tel)) { notificacion('Teléfono inválido (10 dígitos)','error'); return; }
  await AL.actualizar('usuarios',usuarioActual.id,{nombre,telefono:tel});
  Object.assign(usuarioActual,{nombre,telefono:tel});
  sessionStorage.setItem('sesion',JSON.stringify(usuarioActual));
  document.getElementById('mostrar-nombre-usuario').textContent = nombre;
  notificacion('Perfil actualizado','exito');
}

//  Repartidor pantallas 
async function mostrarInicioRepartidor() {
  document.getElementById('bienvenida-repartidor').textContent = `Hola, ${usuarioActual.nombre.split(' ')[0]}!`;
  const todos = await AL.obtener('pedidos');
  const mis = todos.filter(p=>p.repartidorId===usuarioActual.id);
  const cals = (await AL.obtener('calificaciones')).filter(c=>c.repartidorId===usuarioActual.id);
  const promedio = cals.length?(cals.reduce((s,c)=>s+c.puntaje,0)/cals.length).toFixed(1):0;
  const ganancias = mis.filter(p=>p.estado==='entregado').reduce((s,p)=>s+p.total*0.2,0).toFixed(0);
  document.getElementById('estadisticas-repartidor').innerHTML = `
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--verde-cla);color:var(--verde)">E</div><div class="valor-estadistica" style="color:var(--verde)">${mis.filter(p=>p.estado==='entregado').length}</div><div class="etiqueta-estadistica">Entregados</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--azul-cla);color:var(--azul)">C</div><div class="valor-estadistica" style="color:var(--azul)">${mis.filter(p=>p.estado==='en camino').length}</div><div class="etiqueta-estadistica">En Camino</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--naranja-cla);color:var(--amarillo)">★</div><div class="valor-estadistica" style="color:var(--amarillo)">${promedio}</div><div class="etiqueta-estadistica">Calificación</div></div>
    <div class="tarjeta-estadistica"><div class="icono-estadistica" style="background:var(--verde-cla);color:var(--verde)">$</div><div class="valor-estadistica">$${ganancias}</div><div class="etiqueta-estadistica">Ganancias (20%)</div></div>`;
  const disponibles = todos.filter(p=>p.estado==='pendiente');
  document.getElementById('vista-previa-pedidos-rep').innerHTML = disponibles.length
    ? disponibles.slice(0,3).map(p=>`<div class="fila-detalle"><div><b>${p.id}</b> — ${p.clienteNombre}<br><span style="font-size:12px;color:var(--apagado)">${(typeof p.items==='string'?JSON.parse(p.items):p.items).map(i=>i.nombre).join(', ')}</span><br><span style="font-size:11px;color:var(--apagado)">${p.destino}</span></div><div style="display:flex;align-items:center;gap:8px"><b style="color:var(--verde)">$${p.total}</b><button class="boton boton-primario boton-sm" onclick="aceptarPedido('${p.id}')">Aceptar</button></div></div>`).join('')+`<button class="boton boton-secundario" style="margin-top:12px" onclick="navegar('rep-disponibles')">Ver todos →</button>`
    : '<div class="estado-vacio"><div class="icono-vacio">0</div><p>No hay pedidos disponibles</p></div>';
}

async function mostrarDisponiblesRep() {
  const datos = (await AL.obtener('pedidos')).filter(p=>p.estado==='pendiente');
  document.getElementById('cuadricula-rep-disponibles').innerHTML = datos.length
    ? datos.map(p=>`<div class="tarjeta"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><code style="background:var(--fondo);padding:3px 8px;border-radius:4px">${p.id}</code><b style="color:var(--verde);font-size:20px;font-weight:900">$${p.total}</b></div><div style="margin-bottom:8px">${(typeof p.items==='string'?JSON.parse(p.items):p.items).map(i=>`<div style="font-size:13px;margin-bottom:3px">${i.nombre} x${i.qty}</div>`).join('')}</div><div style="font-size:12px;color:var(--apagado);margin-bottom:4px">Entregar en: ${p.destino}</div>${p.notas?`<div style="font-size:12px;color:var(--apagado);margin-bottom:8px">${p.notas}</div>`:''}<div style="font-size:12px;color:var(--apagado);margin-bottom:14px">Cliente: ${p.clienteNombre} | ${p.fecha}</div><button class="boton boton-primario boton-full" onclick="aceptarPedido('${p.id}')">Aceptar pedido</button></div>`).join('')
    : '<div class="estado-vacio"><div class="icono-vacio">0</div><p>No hay pedidos disponibles en este momento</p></div>';
}

async function mostrarActivosRep() {
  const datos = (await AL.obtener('pedidos')).filter(p=>p.repartidorId===usuarioActual.id&&p.estado==='en camino');
  document.getElementById('cuadricula-rep-activos').innerHTML = datos.length
    ? datos.map(p=>`<div class="tarjeta" style="border-left:3px solid var(--naranja)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><code style="background:var(--fondo);padding:3px 8px;border-radius:4px">${p.id}</code>${etiquetaEstado(p.estado)}</div><div style="margin-bottom:8px">${(typeof p.items==='string'?JSON.parse(p.items):p.items).map(i=>`<div style="font-size:13px;margin-bottom:3px">${i.nombre} x${i.qty}</div>`).join('')}</div>${p.notas?`<div style="font-size:12px;background:var(--naranja-cla);padding:6px 10px;border-radius:6px;margin-bottom:8px;color:var(--naranja-osc)">${p.notas}</div>`:''}<div style="font-size:12px;color:var(--apagado);margin-bottom:4px">Destino: <b style="color:var(--texto)">${p.destino}</b></div><div style="font-size:12px;color:var(--apagado);margin-bottom:14px">Cliente: ${p.clienteNombre} | <b style="color:var(--verde)">$${p.total}</b></div><div style="display:flex;gap:8px"><button class="boton boton-verde" onclick="confirmarEntrega('${p.id}')">Confirmar entrega</button><button class="boton boton-secundario boton-sm" onclick="reportarIncidencia('${p.id}')">Incidencia</button></div></div>`).join('')
    : '<div class="estado-vacio"><div class="icono-vacio">0</div><p>No tienes pedidos en curso</p></div>';
}

async function mostrarHistorialRep() {
  const [cals, pedidos] = await Promise.all([AL.obtener('calificaciones'), AL.obtener('pedidos')]);
  const datos = pedidos.filter(p=>p.repartidorId===usuarioActual.id&&p.estado==='entregado');
  document.getElementById('cuerpo-tabla-rep-historial').innerHTML = datos.length
    ? [...datos].sort((a,b)=>b.id.localeCompare(a.id)).map(p=>{
        const cal = cals.find(c=>c.pedidoId===p.id);
        const items = typeof p.items==='string'?JSON.parse(p.items):p.items;
        return `<tr><td><b>${p.id}</b></td><td>${p.clienteNombre}</td><td style="font-size:12px">${p.destino}</td><td style="font-size:12px">${items.map(i=>i.nombre).join(', ')}</td><td>${etiquetaEstado(p.estado)}</td><td><b style="color:var(--verde)">$${(p.total*0.2).toFixed(0)}</b></td><td style="font-size:12px;color:var(--apagado)">${p.fecha}</td><td>${cal?estrellasHTML(cal.puntaje):'—'}</td></tr>`;
      }).join('')
    : '<tr><td colspan="8"><div class="estado-vacio"><div class="icono-vacio">0</div><p>Sin historial</p></div></td></tr>';
}

function mostrarPerfilRep() {
  document.getElementById('rep-perfil-nombre').value = usuarioActual.nombre;
  document.getElementById('rep-perfil-telefono').value = usuarioActual.telefono||'';
  document.getElementById('rep-perfil-correo').value = usuarioActual.correo;
  document.getElementById('rep-perfil-estado').value = usuarioActual.estado||'activo';
}

async function guardarPerfilRep() {
  const nombre = document.getElementById('rep-perfil-nombre').value.trim();
  const tel = document.getElementById('rep-perfil-telefono').value.trim();
  const estado = document.getElementById('rep-perfil-estado').value;
  if (!nombre) { notificacion('El nombre no puede estar vacío','error'); return; }
  if (tel&&!/^\d{10}$/.test(tel)) { notificacion('Teléfono inválido (10 dígitos)','error'); return; }
  await AL.actualizar('repartidores',usuarioActual.id,{nombre,telefono:tel,estado});
  Object.assign(usuarioActual,{nombre,telefono:tel,estado});
  sessionStorage.setItem('sesion',JSON.stringify(usuarioActual));
  document.getElementById('mostrar-nombre-usuario').textContent = nombre;
  notificacion('Perfil actualizado','exito');
}

//  Calificaciones  
let estrellasSeleccionadas = 0;
function seleccionarEstrella(n) {
  estrellasSeleccionadas = n;
  document.querySelectorAll('.boton-estrella').forEach(s=>{
    s.textContent = Number(s.dataset.v)<=n?'★':'☆';
    s.style.color = Number(s.dataset.v)<=n?'var(--amarillo)':'var(--apagado)';
  });
}
function abrirCalificar(pedidoId) {
  estrellasSeleccionadas = 0;
  document.getElementById('id-pedido-calificar').textContent = pedidoId;
  window._pedidoCalificar = pedidoId;
  document.querySelectorAll('.boton-estrella').forEach(s=>{s.textContent='☆';s.style.color='var(--apagado)';});
  document.getElementById('comentario-calificacion').value = '';
  abrirModal('modal-calificar');
}
async function enviarCalificacion() {
  if (!estrellasSeleccionadas) { mostrarError('err-estrellas',true); return; } limpiarError('err-estrellas');
  const comentario = document.getElementById('comentario-calificacion').value.trim();
  const pedidos = await AL.obtener('pedidos');
  const pedido = pedidos.find(p=>p.id===window._pedidoCalificar);
  if (!pedido) { notificacion('Pedido no encontrado','error'); return; }
  await AL.agregar('calificaciones',{id:'c'+Date.now(),pedidoId:pedido.id,repartidorId:pedido.repartidorId,repartidorNombre:pedido.repartidorNombre,clienteId:usuarioActual.id,clienteNombre:usuarioActual.nombre,puntaje:estrellasSeleccionadas,comentario,fecha:fechaActual()});
  const cals = (await AL.obtener('calificaciones')).filter(c=>c.repartidorId===pedido.repartidorId);
  const promedio = cals.reduce((s,c)=>s+c.puntaje,0)/cals.length;
  await AL.actualizar('repartidores',pedido.repartidorId,{calificacion:parseFloat(promedio.toFixed(1))});
  cerrarModal('modal-calificar'); mostrarPedidosCliente(); notificacion('Calificación enviada','exito');
}

//  Incidencias 
function reportarIncidencia(pedidoId) {
  document.getElementById('id-pedido-incidencia').textContent = pedidoId;
  window._pedidoIncidencia = pedidoId;
  document.getElementById('descripcion-incidencia').value = '';
  abrirModal('modal-incidencia');
}
async function enviarIncidencia() {
  const desc = document.getElementById('descripcion-incidencia').value.trim();
  const tipo = document.getElementById('tipo-incidencia').value;
  if (!desc) { mostrarError('err-descripcion-incidencia',true); return; } limpiarError('err-descripcion-incidencia');
  await AL.agregar('incidencias',{id:'i'+Date.now(),pedidoId:window._pedidoIncidencia,reportadoPor:usuarioActual.nombre,tipo,desc,estado:'abierta',fecha:fechaActual()});
  cerrarModal('modal-incidencia'); notificacion('Incidencia reportada','exito');
}

//  Acciones Repartidor 
async function aceptarPedido(id) {
  const pedidos = await AL.obtener('pedidos');
  const p = pedidos.find(x=>x.id===id);
  if (!p||p.estado!=='pendiente') { notificacion('Este pedido ya no está disponible','error'); mostrarDisponiblesRep(); return; }
  const reps = await AL.obtener('repartidores');
  const rep = reps.find(r=>r.id===usuarioActual.id);
  if (rep&&rep.estado==='inactivo') { notificacion('Tu cuenta está inactiva. Actualiza tu estado en el perfil.','error'); return; }
  await AL.actualizar('pedidos',id,{repartidorId:usuarioActual.id,repartidorNombre:usuarioActual.nombre,estado:'en camino'});
  notificacion('¡Pedido aceptado! Ve a En Curso','exito');
  mostrarDisponiblesRep();
  navegar('rep-activos');
}

function confirmarEntrega(id) {
  confirmar('¿Confirmar que el pedido fue entregado?', async () => {
    await AL.actualizar('pedidos',id,{estado:'entregado'});
    mostrarActivosRep(); notificacion('¡Entrega confirmada!','exito');
  });
}

//  Inicio 
const sesionGuardada = sessionStorage.getItem('sesion');
if (sesionGuardada) {
  usuarioActual = JSON.parse(sesionGuardada);
  document.getElementById('pantalla-inicio').classList.remove('activa');
  document.getElementById('aplicacion').style.display = 'grid';
  configurarInterfaz();
}
