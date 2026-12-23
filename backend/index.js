import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import pg from "pg";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const webpush = require("web-push");

const { Pool } = pg;

const allowedOrigins = [
  "https://frontend-six-tau-94.vercel.app",
  "http://localhost:5173",
];

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
  },
});

app.use(
  cors({
    origin: allowedOrigins,
  }),
);
app.use(express.json());

// Configuración de Web Push (VAPID)
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_EMAIL || "mailto:admin@rutinaisis.com",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY,
  );
}

// Conexión a PostgreSQL en Supabase
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

const obtenerFechaHoyArgentina = () => {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  }); // Devuelve "YYYY-MM-DD"
};

const reiniciarTareasSiCambioDia = async () => {
  const hoy = obtenerFechaHoyArgentina();
  await pool.query(
    `UPDATE tareas
     SET completado = false,
         hora_completado = NULL,
         fecha_completada = NULL
     WHERE completado = true
       AND (fecha_completada IS NULL OR fecha_completada < $1)`,
    [hoy],
  );
};

const inicializarTablas = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS suscripciones (
      id SERIAL PRIMARY KEY,
      endpoint TEXT UNIQUE NOT NULL,
      datos JSONB NOT NULL,
      creado_en TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS eventos_calendario (
      id SERIAL PRIMARY KEY,
      fecha VARCHAR(10) NOT NULL,
      texto TEXT NOT NULL,
      creado_en TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE tareas
    ADD COLUMN IF NOT EXISTS fecha_completada DATE;
  `);
};

const obtenerImagenPorCategoria = (categoria) => {
  if (!categoria) return "/pwa-192x192.png";
  const cat = categoria.toLowerCase();
  if (cat.includes("comida")) return "/isis-comida.jpg";
  if (cat.includes("gota")) return "/isis-gotas.jpg";
  if (cat.includes("medicamento")) return "/isis-medicamentos.jpg";
  if (cat.includes("suplemento")) return "/isis-suplementos.jpg";
  return "/pwa-192x192.png";
};

const enviarPushATodos = async (
  titulo,
  cuerpo,
  imagen = "/pwa-192x192.png",
) => {
  const { rows: suscripciones } = await pool.query(
    "SELECT * FROM suscripciones",
  );
  const payload = JSON.stringify({
    title: titulo,
    body: cuerpo,
    icon: imagen,
    image: imagen !== "/pwa-192x192.png" ? imagen : undefined,
    url: "/",
  });

  for (const sub of suscripciones) {
    try {
      const respuesta = await webpush.sendNotification(sub.datos, payload);
      console.log(
        "Push aceptado por Apple/navegador. Status:",
        respuesta.statusCode,
      );
    } catch (error) {
      console.error(
        "Error enviando push:",
        error.statusCode,
        error.body || error.message,
      );
      if (error.statusCode === 410 || error.statusCode === 404) {
        await pool.query("DELETE FROM suscripciones WHERE id = $1", [sub.id]);
      }
    }
  }
};

// --- RUTAS DE TAREAS ---

app.get("/api/tareas", async (req, res) => {
  try {
    await reiniciarTareasSiCambioDia();
    const result = await pool.query(`
      SELECT * FROM tareas
      ORDER BY
        CASE WHEN hora = '00:00' THEN 1 ELSE 0 END ASC,
        hora ASC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error("Error al consultar tareas:", error);
    res.status(500).json({ error: "Error al obtener las tareas" });
  }
});

app.post("/api/tareas", async (req, res) => {
  const { hora, titulo, categoria, detalle } = req.body;

  try {
    const result = await pool.query(
      "INSERT INTO tareas (hora, titulo, categoria, detalle) VALUES ($1, $2, $3, $4) RETURNING *",
      [hora, titulo, categoria, detalle || ""],
    );

    const nuevaTarea = result.rows[0];
    io.emit("tarea_agregada", nuevaTarea);

    res.status(201).json(nuevaTarea);
  } catch (error) {
    console.error("Error al crear tarea:", error);
    res.status(500).json({ error: "Error al crear la tarea" });
  }
});

app.patch("/api/tareas/:id", async (req, res) => {
  const { id } = req.params;
  const { completado, horaCompletado } = req.body;
  const fechaCompletada = completado ? obtenerFechaHoyArgentina() : null;

  try {
    const result = await pool.query(
      "UPDATE tareas SET completado = $1, hora_completado = $2, fecha_completada = $3 WHERE id = $4 RETURNING *",
      [completado, completado ? horaCompletado : null, fechaCompletada, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Tarea no encontrada" });
    }

    const tareaActualizada = result.rows[0];
    io.emit("tarea_actualizada", tareaActualizada);

    res.json(tareaActualizada);
  } catch (error) {
    console.error("Error al actualizar tarea:", error);
    res.status(500).json({ error: "Error al actualizar la tarea" });
  }
});

app.put("/api/tareas/:id", async (req, res) => {
  const { id } = req.params;
  const { hora, titulo, categoria, detalle } = req.body;

  try {
    const result = await pool.query(
      "UPDATE tareas SET hora = $1, titulo = $2, categoria = $3, detalle = $4 WHERE id = $5 RETURNING *",
      [hora, titulo, categoria, detalle || "", id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Tarea no encontrada" });
    }

    const tareaEditada = result.rows[0];
    io.emit("tarea_editada", tareaEditada);

    res.json(tareaEditada);
  } catch (error) {
    console.error("Error al editar tarea:", error);
    res.status(500).json({ error: "Error al editar la tarea" });
  }
});

app.delete("/api/tareas/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      "DELETE FROM tareas WHERE id = $1 RETURNING id",
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Tarea no encontrada" });
    }

    io.emit("tarea_eliminada", { id: Number(id) });

    res.json({ message: "Tarea eliminada", id: Number(id) });
  } catch (error) {
    console.error("Error al eliminar tarea:", error);
    res.status(500).json({ error: "Error al eliminar la tarea" });
  }
});

// --- RUTAS DE SUSCRIPCIONES PUSH ---

app.post("/api/suscripciones", async (req, res) => {
  const suscripcion = req.body;

  if (!suscripcion || !suscripcion.endpoint) {
    return res.status(400).json({ error: "Suscripción inválida" });
  }

  try {
    await pool.query(
      `INSERT INTO suscripciones (endpoint, datos)
       VALUES ($1, $2)
       ON CONFLICT (endpoint) DO UPDATE SET datos = EXCLUDED.datos`,
      [suscripcion.endpoint, JSON.stringify(suscripcion)],
    );

    res.status(201).json({ message: "Suscripción guardada" });
  } catch (error) {
    console.error("Error guardando suscripción:", error);
    res.status(500).json({ error: "Error al guardar suscripción" });
  }
});

// --- RUTAS DEL CALENDARIO (TURNOS MÉDICOS) ---

app.get("/api/eventos", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM eventos_calendario ORDER BY id ASC",
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Error al obtener eventos:", error);
    res.status(500).json({ error: "Error al obtener eventos" });
  }
});

app.post("/api/eventos", async (req, res) => {
  const { fecha, texto } = req.body;
  if (!fecha || !texto) {
    return res.status(400).json({ error: "Falta fecha o texto" });
  }

  try {
    const result = await pool.query(
      "INSERT INTO eventos_calendario (fecha, texto) VALUES ($1, $2) RETURNING *",
      [fecha, texto],
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error al guardar evento:", error);
    res.status(500).json({ error: "Error al guardar evento" });
  }
});

app.delete("/api/eventos/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM eventos_calendario WHERE id = $1", [id]);
    res.json({ message: "Evento eliminado" });
  } catch (error) {
    console.error("Error al eliminar evento:", error);
    res.status(500).json({ error: "Error al eliminar evento" });
  }
});

// --- RUTA DE CHEQUEO DE HORARIOS ---

app.get("/api/chequear-notificaciones", async (req, res) => {
  try {
    await reiniciarTareasSiCambioDia();

    const ahora = new Date(
      new Date().toLocaleString("en-US", {
        timeZone: "America/Argentina/Buenos_Aires",
      }),
    );

    const horaActual = `${String(ahora.getHours()).padStart(2, "0")}:${String(
      ahora.getMinutes(),
    ).padStart(2, "0")}`;

    const en10Min = new Date(ahora.getTime() + 10 * 60000);
    const horaEn10Min = `${String(en10Min.getHours()).padStart(2, "0")}:${String(
      en10Min.getMinutes(),
    ).padStart(2, "0")}`;

    const { rows: tareas } = await pool.query(
      "SELECT * FROM tareas WHERE completado = false",
    );

    let avisosEnviados = 0;

    for (const tarea of tareas) {
      const imagen = obtenerImagenPorCategoria(tarea.categoria);

      if (tarea.hora === horaEn10Min) {
        await enviarPushATodos(
          "Rutina de Isis",
          `En 10 minutos le toca ${tarea.titulo} a Isis`,
          imagen,
        );
        avisosEnviados++;
      } else if (tarea.hora === horaActual) {
        await enviarPushATodos(
          "Rutina de Isis",
          `Le toca ${tarea.titulo} a Isis`,
          imagen,
        );
        avisosEnviados++;
      }
    }

    if (horaActual === "09:00") {
      const manana = new Date(ahora);
      manana.setDate(manana.getDate() + 1);
      const fechaManana = `${manana.getFullYear()}-${String(
        manana.getMonth() + 1,
      ).padStart(2, "0")}-${String(manana.getDate()).padStart(2, "0")}`;

      const { rows: eventosManana } = await pool.query(
        "SELECT * FROM eventos_calendario WHERE fecha = $1",
        [fechaManana],
      );

      for (const ev of eventosManana) {
        await enviarPushATodos(
          "Recordatorio para mañana",
          `Mañana Isis tiene: ${ev.texto}`,
        );
        avisosEnviados++;
      }
    }

    res.json({ ok: true, horaActual, avisosEnviados });
  } catch (error) {
    console.error("Error chequeando notificaciones:", error);
    res.status(500).json({ error: "Error al chequear notificaciones" });
  }
});

// Canal de tiempo real con Socket.io
io.on("connection", (socket) => {
  console.log("Dispositivo conectado:", socket.id);

  socket.on("disconnect", () => {
    console.log("Dispositivo desconectado:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, async () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  try {
    await pool.query("SELECT 1");
    await inicializarTablas();
    console.log("Conectado a PostgreSQL en Supabase y tablas listas");
  } catch (error) {
    console.error("Error conectando a Supabase:", error.message);
  }
});
