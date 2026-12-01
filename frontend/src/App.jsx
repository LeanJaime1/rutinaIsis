import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import TimelineList from './components/TimelineList';
import AddTaskModal from './components/AddTaskModal';
import BottomNav from './components/BottomNav';

const URL_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const socket = io(URL_BASE);

function App() {
  const [tareas, setTareas] = useState([]);
  const [vistaActiva, setVistaActiva] = useState('hoy');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [tareaEditando, setTareaEditando] = useState(null);

  useEffect(() => {
    const cargarTareas = async () => {
      try {
        const res = await fetch(`${URL_BASE}/api/tareas`);
        const data = await res.json();
        setTareas(data);
      } catch (error) {
        console.error('Error al cargar tareas:', error);
      }
    };

    cargarTareas();

    socket.on('tarea_agregada', (nuevaTarea) => {
      setTareas((prev) =>
        [...prev, nuevaTarea].sort((a, b) => a.hora.localeCompare(b.hora))
      );
    });

    socket.on('tarea_actualizada', (tareaActualizada) => {
      setTareas((prev) =>
        prev.map((t) => (t.id === tareaActualizada.id ? tareaActualizada : t))
      );
    });

    socket.on('tarea_editada', (tareaEditada) => {
      setTareas((prev) =>
        prev
          .map((t) => (t.id === tareaEditada.id ? tareaEditada : t))
          .sort((a, b) => a.hora.localeCompare(b.hora))
      );
    });

    socket.on('tarea_eliminada', ({ id }) => {
      setTareas((prev) => prev.filter((t) => t.id !== id));
    });

    return () => {
      socket.off('tarea_agregada');
      socket.off('tarea_actualizada');
      socket.off('tarea_editada');
      socket.off('tarea_eliminada');
    };
  }, []);

  const toggleTarea = async (id) => {
    const tarea = tareas.find((t) => t.id === id);
    if (!tarea) return;

    const nuevoEstado = !tarea.completado;
    const horaActual = nuevoEstado
      ? new Date().toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      : null;

    try {
      await fetch(`${URL_BASE}/api/tareas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          completado: nuevoEstado,
          horaCompletado: horaActual,
        }),
      });
    } catch (error) {
      console.error('Error al actualizar tarea:', error);
    }
  };

  const abrirModalEditar = (tarea) => {
    setTareaEditando(tarea);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setTareaEditando(null);
  };

  const guardarTarea = async (datosTarea) => {
    try {
      if (tareaEditando) {
        await fetch(`${URL_BASE}/api/tareas/${tareaEditando.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(datosTarea),
        });
      } else {
        await fetch(`${URL_BASE}/api/tareas`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(datosTarea),
        });
      }
      cerrarModal();
    } catch (error) {
      console.error('Error al guardar tarea:', error);
    }
  };

  const eliminarTarea = async (id) => {
    if (!window.confirm('¿Seguro que querés eliminar esta tarea?')) return;

    try {
      await fetch(`${URL_BASE}/api/tareas/${id}`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.error('Error al eliminar tarea:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D352E] pb-24">
      <header className="px-5 pt-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight">Rutina de Isis</h1>
        <p className="text-xs text-[#3D352E]/65 mt-0.5">
          Seguimiento diario en tiempo real
        </p>
      </header>

      <main className="px-5">
        {vistaActiva === 'hoy' && (
          <TimelineList
            tareas={tareas}
            onToggleTarea={toggleTarea}
            onEditarTarea={abrirModalEditar}
            onEliminarTarea={eliminarTarea}
          />
        )}

        {vistaActiva === 'historial' && (
          <div className="p-6 rounded-2xl bg-[#F2ECE1] text-center text-sm text-[#3D352E]/70">
            Historial próximamente.
          </div>
        )}

        {vistaActiva === 'calendario' && (
          <div className="p-6 rounded-2xl bg-[#F2ECE1] text-center text-sm text-[#3D352E]/70">
            Calendario próximamente.
          </div>
        )}
      </main>

      {vistaActiva === 'hoy' && (
        <button
          onClick={() => setModalAbierto(true)}
          aria-label="Agregar nueva tarea"
          className="fixed bottom-20 right-5 w-14 h-14 rounded-full bg-[#E07A5F] text-white text-3xl flex items-center justify-center shadow-lg active:scale-95 transition-transform z-20"
        >
          +
        </button>
      )}

      <AddTaskModal
        key={tareaEditando ? tareaEditando.id : modalAbierto ? 'nueva' : 'cerrado'}
        estaAbierto={modalAbierto}
        onCerrar={cerrarModal}
        onGuardarTarea={guardarTarea}
        tareaAEditar={tareaEditando}
      />

      <BottomNav vistaActiva={vistaActiva} onCambiarVista={setVistaActiva} />
    </div>
  );
}

export default App;