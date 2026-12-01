import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import pg from 'pg';

const { Pool } = pg;

const allowedOrigins = [
  'https://frontend-six-tau-94.vercel.app',
  'http://localhost:5173',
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
  })
);
app.use(express.json());

// Conexión a PostgreSQL en Supabase
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

// Ruta GET para traer las tareas ordenadas por hora
app.get('/api/tareas', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM tareas ORDER BY hora ASC');
    res.json(result.rows);
  } catch (error) {
    console.error('Error al consultar tareas:', error);
    res.status(500).json({ error: 'Error al obtener las tareas' });
  }
});

// Ruta POST para crear una nueva tarea
app.post('/api/tareas', async (req, res) => {
  const { hora, titulo, categoria, detalle } = req.body;

  try {
    const result = await pool.query(
      'INSERT INTO tareas (hora, titulo, categoria, detalle) VALUES ($1, $2, $3, $4) RETURNING *',
      [hora, titulo, categoria, detalle || '']
    );

    const nuevaTarea = result.rows[0];

    // Avisamos a todos los dispositivos conectados
    io.emit('tarea_agregada', nuevaTarea);

    res.status(201).json(nuevaTarea);
  } catch (error) {
    console.error('Error al crear tarea:', error);
    res.status(500).json({ error: 'Error al crear la tarea' });
  }
});

// Ruta PATCH para tildar o destildar una tarea
app.patch('/api/tareas/:id', async (req, res) => {
  const { id } = req.params;
  const { completado, horaCompletado } = req.body;

  try {
    const result = await pool.query(
      'UPDATE tareas SET completado = $1, hora_completado = $2 WHERE id = $3 RETURNING *',
      [completado, horaCompletado, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }

    const tareaActualizada = result.rows[0];

    // Avisamos a todos los dispositivos conectados
    io.emit('tarea_actualizada', tareaActualizada);

    res.json(tareaActualizada);
  } catch (error) {
    console.error('Error al actualizar tarea:', error);
    res.status(500).json({ error: 'Error al actualizar la tarea' });
  }
});

// Ruta PUT para editar los datos de una tarea
app.put('/api/tareas/:id', async (req, res) => {
  const { id } = req.params;
  const { hora, titulo, categoria, detalle } = req.body;

  try {
    const result = await pool.query(
      'UPDATE tareas SET hora = $1, titulo = $2, categoria = $3, detalle = $4 WHERE id = $5 RETURNING *',
      [hora, titulo, categoria, detalle || '', id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }

    const tareaEditada = result.rows[0];
    io.emit('tarea_editada', tareaEditada);

    res.json(tareaEditada);
  } catch (error) {
    console.error('Error al editar tarea:', error);
    res.status(500).json({ error: 'Error al editar la tarea' });
  }
});

// Ruta DELETE para eliminar una tarea
app.delete('/api/tareas/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'DELETE FROM tareas WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }

    io.emit('tarea_eliminada', { id: Number(id) });

    res.json({ message: 'Tarea eliminada', id: Number(id) });
  } catch (error) {
    console.error('Error al eliminar tarea:', error);
    res.status(500).json({ error: 'Error al eliminar la tarea' });
  }
});

// Canal de tiempo real con Socket.io
io.on('connection', (socket) => {
  console.log('Dispositivo conectado:', socket.id);

  socket.on('disconnect', () => {
    console.log('Dispositivo desconectado:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, async () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  try {
    await pool.query('SELECT 1');
    console.log('Conectado a PostgreSQL en Supabase');
  } catch (error) {
    console.error('Error conectando a Supabase:', error.message);
  }
});