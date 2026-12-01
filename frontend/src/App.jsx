import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import logoIsis from './assets/logo-isis.png';
import logoIsisLengua from './assets/logo-isis-lengua.jpg';
import TimelineList from './components/TimelineList';
import AddTaskModal from './components/AddTaskModal';
import BottomNav from './components/BottomNav';

const URL_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const socket = io(URL_BASE);

function App() {
  const [tareas, setTareas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarLengua, setMostrarLengua] = useState(false);
  const [vistaActiva, setVistaActiva] = useState('hoy');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [tareaEditando, setTareaEditando] = useState(null);

  useEffect(() => {
    const cargarTareas = async () => {
      try {
        const esperaMinima = new Promise((resolve) => setTimeout(resolve, 2500));
        const [res] = await Promise.all([
          fetch(`${URL_BASE}/api/tareas`),
          esperaMinima,
        ]);
        const data = await res.json();
        setTareas(data);
      } catch (error) {
        console.error('Error al cargar tareas:', error);
      } finally {
        setCargando(false);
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

  useEffect(() => {
    if (!cargando) return;

    const timer = setTimeout(() => {
      setMostrarLengua(true);
    }, 500);

    return () => clearTimeout(timer);
  }, [cargando]);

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

  if (cargando) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center p-6 text-center">
        <div
          className={`relative w-64 h-64 sm:w-72 sm:h-72 rounded-full shadow-xl overflow-hidden border-4 border-[#F2ECE1] transition-transform duration-1000 ease-out ${
            mostrarLengua ? 'scale-[1.03]' : 'scale-100'
          }`}
        >
          <img
            src={logoIsis}
            alt="Logo Rutina de Isis"
            className="w-full h-full object-cover"
          />
          <img
            src={logoIsisLengua}
            alt="Isis sacando la lengua"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out ${
              mostrarLengua ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        <h2 className="mt-6 text-2xl font-bold text-[#3D352E] tracking-tight">
          Rutina de Isis
        </h2>

        <div className="mt-4 w-40 h-1.5 bg-[#F2ECE1] rounded-full overflow-hidden">
          <div className="h-full bg-[#E07A5F] rounded-full animate-pulse w-2/3 mx-auto" />
        </div>
        <p className="mt-2 text-xs text-[#3D352E]/60 font-medium">
          Cargando tareas...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D352E] pb-24">
      <div className="max-w-md mx-auto relative min-h-screen">
        <header className="px-5 pt-6 pb-4 flex items-center gap-3">
          <img
            src={logoIsis}
            alt="Logo Isis"
            className="w-11 h-11 rounded-full object-cover border border-[#3D352E]/10 shadow-sm"
          />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Rutina de Isis</h1>
            <p className="text-xs text-[#3D352E]/65 mt-0.5">
              Seguimiento diario en tiempo real
            </p>
          </div>
        </header>

        <main className="px-5">
          {vistaActiva === 'hoy' && (
            <TimelineList
              tareas={tareas}
              onToggleTarea={toggleTarea}
              onAbrirModal={() => setModalAbierto(true)}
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
          <div className="fixed bottom-20 left-0 right-0 max-w-md mx-auto pointer-events-none z-20 px-5 flex justify-end">
            <button
              onClick={() => setModalAbierto(true)}
              aria-label="Agregar nueva tarea"
              className="pointer-events-auto w-14 h-14 rounded-full bg-[#E07A5F] text-white text-3xl flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            >
              +
            </button>
          </div>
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
    </div>
  );
}

export default App;