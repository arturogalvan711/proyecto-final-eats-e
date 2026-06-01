const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // sirve tu index.html y archivos estáticos

//  Base de datos 
const db = new sqlite3.Database('./eeats.db', err => {
  if (err) console.error(err);
  else console.log('SQLite conectado');
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS usuarios (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    correo TEXT UNIQUE NOT NULL,
    telefono TEXT,
    tipo TEXT NOT NULL,
    pass TEXT NOT NULL,
    fecha TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS repartidores (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    correo TEXT UNIQUE NOT NULL,
    telefono TEXT,
    matricula TEXT,
    estado TEXT DEFAULT 'activo',
    calificacion REAL DEFAULT 0,
    pass TEXT NOT NULL,
    fecha TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS menu (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    desc TEXT,
    categoria TEXT,
    img TEXT,
    precio REAL NOT NULL,
    tiempo INTEGER,
    disponible INTEGER DEFAULT 1,
    fecha TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS pedidos (
    id TEXT PRIMARY KEY,
    clienteId TEXT,
    clienteNombre TEXT,
    repartidorId TEXT,
    repartidorNombre TEXT,
    items TEXT,
    total REAL,
    salon TEXT,
    estado TEXT DEFAULT 'pendiente',
    fecha TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS calificaciones (
    id TEXT PRIMARY KEY,
    pedidoId TEXT,
    repartidorId TEXT,
    repartidorNombre TEXT,
    clienteId TEXT,
    clienteNombre TEXT,
    puntaje INTEGER,
    comentario TEXT,
    fecha TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS incidencias (
    id TEXT PRIMARY KEY,
    pedidoId TEXT,
    reportadoPor TEXT,
    tipo TEXT,
    desc TEXT,
    estado TEXT DEFAULT 'abierta',
    fecha TEXT
  )`);

  // Datos iniciales solo si la tabla está vacía
  db.get('SELECT COUNT(*) as c FROM usuarios', (err, row) => {
    if (!err && row.c === 0) {
      const hoy = new Date().toLocaleDateString('es-MX');
      const stmt = db.prepare('INSERT INTO usuarios VALUES (?,?,?,?,?,?,?)');
      [
        ['u1','Administrador Sistema','admin@uni.mx','5500000001','admin','123456',hoy],
        ['u2','Administrador Sistema2','admin2@uni.mx','5500000002','admin','1234567',hoy],
        ['u3','María González','cliente@uni.mx','5511223344','cliente','123456',hoy],
        ['u4','Carlos Ramírez','carlos@uni.mx','5544332211','cliente','123456',hoy],
        ['u5','Sofía Martínez','sofia@uni.mx','5566778899','cliente','123456',hoy],
      ].forEach(u => stmt.run(u));
      stmt.finalize();

      const stmtR = db.prepare('INSERT INTO repartidores VALUES (?,?,?,?,?,?,?,?,?)');
      [
        ['r1','Pedro López','rep@uni.mx','5522334455','2021ISC001','activo',4.8,'123456',hoy],
        ['r2','Luisa Torres','luisa@uni.mx','5533445566','2022ISC045','activo',4.5,'123456',hoy],
        ['r3','Miguel Flores','miguel@uni.mx','5544556677','2020ISC012','inactivo',3.9,'123456',hoy],
      ].forEach(r => stmtR.run(r));
      stmtR.finalize();

      const stmtM = db.prepare('INSERT INTO menu VALUES (?,?,?,?,?,?,?,?,?)');
      [
        ['m1','Tacos de Guisado','3 tacos con guisado del día, salsa verde y roja','Antojitos','pork-carnitas-tacos-on-corn-tortillas-with-rice-and-beans-photo.webp',35,10,1,hoy],
        ['m2','Torta Cubana','Pan telera con milanesa, jamón, queso, aguacate','Antojitos','f960x540-767283_841358_5050.webp',45,12,1,hoy],
        ['m3','Comida Corrida','Sopa, arroz, frijoles, guisado del día y tortillas','Comidas','menu-comida-corrida-634x420.webp',65,15,1,hoy],
        ['m4','Chilaquiles','Chilaquiles verdes con crema, queso y pollo opcional','Desayunos','chilaquiles-process-10.webp',40,10,1,hoy],
        ['m5','Quesadillas','2 quesadillas de queso fundido con salsa roja','Antojitos','900X570_Two-Cheese-Quesadillas-900x570.webp',30,8,1,hoy],
        ['m6','Huevos a la Mexicana','Huevos revueltos con jitomate, cebolla y chile','Desayunos','Huevos-a-la-Mexicana-1200px-300x300.webp',35,10,1,hoy],
        ['m7','Flan Napolitano','Flan casero con cajeta y crema','Postres','flan-napolitano-1024x678.webp',25,5,1,hoy],
        ['m8','Agua de Jamaica','Vaso grande de agua fresca de Jamaica','Bebidas','agua-jamica.webp',15,2,1,hoy],
        ['m9','Café de Olla','Café de olla con canela y piloncillo','Bebidas','cafe-de-olla-mexico.webp',18,3,1,hoy],
        ['m10','Jugo de Mandarina','Jugo natural de mandarina','Bebidas','tangerines-juice-glass-bank-table-92502972.webp',20,3,1,hoy],
      ].forEach(m => stmtM.run(m));
      stmtM.finalize();
    }
  });
});

//  Helper 
const run = (sql, params=[]) => new Promise((res,rej) => db.run(sql,params,function(e){ e?rej(e):res(this) }));
const all = (sql, params=[]) => new Promise((res,rej) => db.all(sql,params,(e,r)=> e?rej(e):res(r)));
const get = (sql, params=[]) => new Promise((res,rej) => db.get(sql,params,(e,r)=> e?rej(e):res(r)));

//  USUARIOS 
app.get('/api/usuarios',    async (req,res) => res.json(await all('SELECT * FROM usuarios')));
app.get('/api/usuarios/:id',async (req,res) => res.json(await get('SELECT * FROM usuarios WHERE id=?',[req.params.id])));
app.post('/api/usuarios',   async (req,res) => {
  const {id,nombre,correo,telefono,tipo,pass,fecha} = req.body;
  await run('INSERT INTO usuarios VALUES (?,?,?,?,?,?,?)',[id,nombre,correo,telefono,tipo,pass,fecha]);
  res.json({ok:true});
});
app.put('/api/usuarios/:id', async (req,res) => {
  const {nombre,correo,telefono,tipo,pass,fecha} = req.body;
  await run('UPDATE usuarios SET nombre=?,correo=?,telefono=?,tipo=?,pass=?,fecha=? WHERE id=?',[nombre,correo,telefono,tipo,pass,fecha,req.params.id]);
  res.json({ok:true});
});
app.delete('/api/usuarios/:id', async (req,res) => {
  await run('DELETE FROM usuarios WHERE id=?',[req.params.id]);
  res.json({ok:true});
});

//  REPARTIDORES 
app.get('/api/repartidores',    async (req,res) => res.json(await all('SELECT * FROM repartidores')));
app.get('/api/repartidores/:id',async (req,res) => res.json(await get('SELECT * FROM repartidores WHERE id=?',[req.params.id])));
app.post('/api/repartidores',   async (req,res) => {
  const {id,nombre,correo,telefono,matricula,estado,calificacion,pass,fecha} = req.body;
  await run('INSERT INTO repartidores VALUES (?,?,?,?,?,?,?,?,?)',[id,nombre,correo,telefono,matricula,estado,calificacion,pass,fecha]);
  res.json({ok:true});
});
app.put('/api/repartidores/:id', async (req,res) => {
  const {nombre,correo,telefono,matricula,estado,calificacion,pass,fecha} = req.body;
  await run('UPDATE repartidores SET nombre=?,correo=?,telefono=?,matricula=?,estado=?,calificacion=?,pass=?,fecha=? WHERE id=?',
    [nombre,correo,telefono,matricula,estado,calificacion,pass,fecha,req.params.id]);
  res.json({ok:true});
});
app.delete('/api/repartidores/:id', async (req,res) => {
  await run('DELETE FROM repartidores WHERE id=?',[req.params.id]);
  res.json({ok:true});
});

//  MENÚ 
app.get('/api/menu',    async (req,res) => res.json(await all('SELECT * FROM menu')));
app.get('/api/menu/:id',async (req,res) => res.json(await get('SELECT * FROM menu WHERE id=?',[req.params.id])));
app.post('/api/menu',   async (req,res) => {
  const {id,nombre,desc,categoria,img,precio,tiempo,disponible,fecha} = req.body;
  await run('INSERT INTO menu VALUES (?,?,?,?,?,?,?,?,?)',[id,nombre,desc,categoria,img,precio,tiempo,disponible?1:0,fecha]);
  res.json({ok:true});
});
app.put('/api/menu/:id', async (req,res) => {
  const {nombre,desc,categoria,img,precio,tiempo,disponible,fecha} = req.body;
  await run('UPDATE menu SET nombre=?,desc=?,categoria=?,img=?,precio=?,tiempo=?,disponible=?,fecha=? WHERE id=?',
    [nombre,desc,categoria,img,precio,tiempo,disponible?1:0,fecha,req.params.id]);
  res.json({ok:true});
});
app.delete('/api/menu/:id', async (req,res) => {
  await run('DELETE FROM menu WHERE id=?',[req.params.id]);
  res.json({ok:true});
});

//  PEDIDOS 
app.get('/api/pedidos',    async (req,res) => {
  const rows = await all('SELECT * FROM pedidos');
  rows.forEach(r => r.items = JSON.parse(r.items || '[]'));
  res.json(rows);
});
app.get('/api/pedidos/:id',async (req,res) => {
  const r = await get('SELECT * FROM pedidos WHERE id=?',[req.params.id]);
  if(r) r.items = JSON.parse(r.items||'[]');
  res.json(r);
});
app.post('/api/pedidos',   async (req,res) => {
  const {id,clienteId,clienteNombre,repartidorId,repartidorNombre,items,total,salon,estado,fecha} = req.body;
  await run('INSERT INTO pedidos VALUES (?,?,?,?,?,?,?,?,?,?)',
    [id,clienteId,clienteNombre,repartidorId,repartidorNombre,JSON.stringify(items),total,salon,estado,fecha]);
  res.json({ok:true});
});
app.put('/api/pedidos/:id', async (req,res) => {
  const {clienteId,clienteNombre,repartidorId,repartidorNombre,items,total,salon,estado,fecha} = req.body;
  await run('UPDATE pedidos SET clienteId=?,clienteNombre=?,repartidorId=?,repartidorNombre=?,items=?,total=?,salon=?,estado=?,fecha=? WHERE id=?',
    [clienteId,clienteNombre,repartidorId,repartidorNombre,JSON.stringify(items),total,salon,estado,fecha,req.params.id]);
  res.json({ok:true});
});
app.delete('/api/pedidos/:id', async (req,res) => {
  await run('DELETE FROM pedidos WHERE id=?',[req.params.id]);
  res.json({ok:true});
});

//  CALIFICACIONES 
app.get('/api/calificaciones',    async (req,res) => res.json(await all('SELECT * FROM calificaciones')));
app.post('/api/calificaciones',   async (req,res) => {
  const {id,pedidoId,repartidorId,repartidorNombre,clienteId,clienteNombre,puntaje,comentario,fecha} = req.body;
  await run('INSERT INTO calificaciones VALUES (?,?,?,?,?,?,?,?,?)',
    [id,pedidoId,repartidorId,repartidorNombre,clienteId,clienteNombre,puntaje,comentario,fecha]);
  res.json({ok:true});
});
app.delete('/api/calificaciones/:id', async (req,res) => {
  await run('DELETE FROM calificaciones WHERE id=?',[req.params.id]);
  res.json({ok:true});
});

//  INCIDENCIAS 
app.get('/api/incidencias',    async (req,res) => res.json(await all('SELECT * FROM incidencias')));
app.post('/api/incidencias',   async (req,res) => {
  const {id,pedidoId,reportadoPor,tipo,desc,estado,fecha} = req.body;
  await run('INSERT INTO incidencias VALUES (?,?,?,?,?,?,?)',[id,pedidoId,reportadoPor,tipo,desc,estado,fecha]);
  res.json({ok:true});
});
app.put('/api/incidencias/:id', async (req,res) => {
  const {estado} = req.body;
  await run('UPDATE incidencias SET estado=? WHERE id=?',[estado,req.params.id]);
  res.json({ok:true});
});
app.delete('/api/incidencias/:id', async (req,res) => {
  await run('DELETE FROM incidencias WHERE id=?',[req.params.id]);
  res.json({ok:true});
});

//  LOGIN 
app.post('/api/login', async (req,res) => {
  const {correo,pass} = req.body;
  let user = await get('SELECT * FROM usuarios WHERE correo=? AND pass=?',[correo,pass]);
  if(user) return res.json({ok:true, user:{...user, rol:'usuario'}});
  let rep = await get('SELECT * FROM repartidores WHERE correo=? AND pass=?',[correo,pass]);
  if(rep) return res.json({ok:true, user:{...rep, tipo:'repartidor', rol:'repartidor'}});
  res.json({ok:false, msg:'Credenciales incorrectas'});
});

app.listen(3000, () => console.log('Servidor en http://localhost:3000'));