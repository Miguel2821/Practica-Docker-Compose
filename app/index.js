import express from "express";
import bodyParser from "body-parser";
import pkg from "pg";

const { Pool } = pkg;

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT
});

// Crear tabla si no existe
pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50),
    apellido VARCHAR(50)
  );
`);

// Página principal (listar y formulario crear)
app.get("/", async (req, res) => {
  const result = await pool.query("SELECT * FROM users ORDER BY id ASC");
  const users = result.rows;

  let html = `
    <html>
      <head>
        <title>Gestión de Usuarios</title>
      </head>
      <body>
        <h1>Gestión de Usuarios</h1>
        <form method="POST" action="/add">
          <input type="text" name="nombre" placeholder="Nombre" required />
          <input type="text" name="apellido" placeholder="Apellido" required />
          <button type="submit">Agregar</button>
        </form>
        <h2>Lista de usuarios</h2>
        <table border="1" cellpadding="5">
          <tr><th>ID</th><th>Nombre</th><th>Apellido</th><th>Acción</th></tr>
  `;

  users.forEach(u => {
    html += `
      <tr>
        <td>${u.id}</td>
        <td>${u.nombre}</td>
        <td>${u.apellido}</td>
        <td>
          <form method="GET" action="/edit/${u.id}" style="display:inline;">
            <button type="submit">Editar</button>
          </form>
          <form method="POST" action="/delete/${u.id}" style="display:inline;">
            <button type="submit">Eliminar</button>
          </form>
        </td>
      </tr>
    `;
  });

  html += `
        </table>
      </body>
    </html>
  `;

  res.send(html);
});

// Crear usuario
app.post("/add", async (req, res) => {
  const { nombre, apellido } = req.body;
  await pool.query("INSERT INTO users (nombre, apellido) VALUES ($1, $2)", [
    nombre,
    apellido
  ]);
  res.redirect("/");
});

// Formulario de edición
app.get("/edit/:id", async (req, res) => {
  const { id } = req.params;
  const result = await pool.query("SELECT * FROM users WHERE id=$1", [id]);
  const user = result.rows[0];

  if (!user) {
    return res.send("<h1>Usuario no encontrado</h1>");
  }

  let html = `
    <html>
      <head>
        <title>Editar Usuario</title>
      </head>
      <body>
        <h1>Editar Usuario</h1>
        <form method="POST" action="/update/${user.id}">
          <input type="text" name="nombre" value="${user.nombre}" required />
          <input type="text" name="apellido" value="${user.apellido}" required />
          <button type="submit">Actualizar</button>
        </form>
        <br>
        <a href="/">Volver</a>
      </body>
    </html>
  `;

  res.send(html);
});

// Actualizar usuario
app.post("/update/:id", async (req, res) => {
  const { id } = req.params;
  const { nombre, apellido } = req.body;
  await pool.query(
    "UPDATE users SET nombre=$1, apellido=$2 WHERE id=$3",
    [nombre, apellido, id]
  );
  res.redirect("/");
});

// Eliminar usuario
app.post("/delete/:id", async (req, res) => {
  const { id } = req.params;
  await pool.query("DELETE FROM users WHERE id=$1", [id]);
  res.redirect("/");
});

app.listen(3000, () => {
  console.log("Servidor corriendo en http://localhost:3000");
});
