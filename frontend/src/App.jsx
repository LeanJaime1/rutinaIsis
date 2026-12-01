import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import SplashScreen from './components/SplashScreen';
import Header from './components/Header';
import FilterBar from './components/FilterBar';
import TimelineList from './components/TimelineList';
import AddTaskModal from './components/AddTaskModal';
import BottomNav from './components/BottomNav';
import HistoryView from './components/HistoryView';
import CalendarView from './components/CalendarView';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const socket = io(API_URL);

const normalizarTarea = (t) => ({
  ...t,
  horaCompletado: t.hora_completado ?? t.horaCompletado ?? null,
});

function App() {
  const [mostrarSplash, setMostrarSplash] = useState(true);
  const [tareas, setTareas] = useState([]);
  const [filtroActivo, setFiltroActivo] = useState('todas');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [vistaActiva, setVistaActiva] = useState('hoy');

  useEffect(() => {
    const timer = setTimeout(() => {
      setMostrarSplash(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  // Cargar tareas iniciales desde PostgreSQL y escuchar cambios en tiempo real
  useEffect(() => {
    fetch(`${API_URL}/api/tareas`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setTareas(data.map(normalizarTarea));
        }
      })
      .catch((err) => console.error('Error al cargar tareas:', err));

    const handleTareaAgregada = (nuevaTarea) => {
      const normalizada = normalizarTarea(nuevaTarea);
      setTareas((prev) => {
        if (prev.some((t) => t.id === normalizada.id)) return prev;
        return [...prev, normalizada].sort((a, b) =>
          a.hora.localeCompare(b.hora)
        );
      });
    };

    const handleTareaActualizada = (tareaActualizada) => {
      const normalizada = normalizarTarea(tareaActualizada);
      setTareas((prev) =>
        prev.map((t) => (t.id === normalizada.id ? normalizada : t))
      );
    };

    socket.on('tarea_agregada', handleTareaAgregada);
    socket.on('tarea_actualizada', handleTareaActualizada);

    return () => {
      socket.off('tarea_agregada', handleTareaAgregada);
      socket.off('tarea_actualizada', handleTareaActualizada);
    };
  }, []);

  const toggleTarea = async (id) => {
    const tareaActual = tareas.find((t) => t.id === id);
    if (!tareaActual) return;

    const nuevoEstado = !tareaActual.completado;
    const horaActual = new Date().toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const horaCompletado = nuevoEstado ? horaActual : null;

    try {
      await fetch(`${API_URL}/api/tareas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          completado: nuevoEstado,
          horaCompletado,
        }),
      });
    } catch (error) {
      console.error('Error al actualizar tarea:', error);
    }
  };

  const agregarTarea = async (nuevaTarea) => {
    try {
      const res = await fetch(`${API_URL}/api/tareas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevaTarea),
      });

      if (res.ok) {
        setModalAbierto(false);
      }
    } catch (error) {
      console.error('Error al agregar tarea:', error);
    }
  };

  const tareasCompletadas = tareas.filter((t) => t.completado).length;

  const tareasFiltradas = tareas.filter((tarea) => {
    if (filtroActivo === 'todas') return true;
    if (filtroActivo === 'pendientes') return !tarea.completado;
    return tarea.categoria === filtroActivo;
  });

  if (mostrarSplash) {
    return <SplashScreen />;
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D352E] pb-24 max-w-md mx-auto relative shadow-sm">
      <Header
        totalTareas={tareas.length}
        tareasCompletadas={tareasCompletadas}
      />

      {vistaActiva === 'hoy' && (
        <main className="px-4">
          <FilterBar
            filtroActivo={filtroActivo}
            onCambiarFiltro={setFiltroActivo}
          />
          <TimelineList
            tareas={tareasFiltradas}
            onToggleTarea={toggleTarea}
            onAbrirModal={() => setModalAbierto(true)}
          />
        </main>
      )}

      {vistaActiva === 'historial' && <HistoryView />}

      {vistaActiva === 'calendario' && <CalendarView />}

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
        estaAbierto={modalAbierto}
        onCerrar={() => setModalAbierto(false)}
        onAgregarTarea={agregarTarea}
      />

      <BottomNav
        vistaActiva={vistaActiva}
        onCambiarVista={setVistaActiva}
      />
    </div>
  );
}

export default App;