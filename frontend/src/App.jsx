import { useState, useEffect } from "react";
import { io } from "socket.io-client";
import logoIsis from "./assets/logo-isis.png";
import logoIsisLengua from "./assets/logo-isis-lengua.jpg";
import TimelineList from "./components/TimelineList";
import AddTaskModal from "./components/AddTaskModal";
import BottomNav from "./components/BottomNav";
import CalendarView from "./components/CalendarView";
import { suscribirNotificaciones } from "./utils/notificaciones";

const URL_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";
const socket = io(URL_BASE);

function App() {
  const [tareas, setTareas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarLengua, setMostrarLengua] = useState(false);
  const [vistaActiva, setVistaActiva] = useState("hoy");
  const [filtro, setFiltro] = useState("todas");
  const [modalAbierto, setModalAbierto] = useState(false);
  const [tareaEditando, setTareaEditando] = useState(null);
  const [avisosActivos, setAvisosActivos] = useState(
    typeof Notification !== "undefined" &&
      Notification.permission === "granted",
  );
  const [notificacion, setNotificacion] = useState({
    visible: false,
    texto: "",
    tipo: "agregar",
  });

  useEffect(() => {
    const cargarTareas = async () => {
      try {
        const esperaMinima = new Promise((resolve) =>
          setTimeout(resolve, 2500),
        );
        const [res] = await Promise.all([
          fetch(`${URL_BASE}/api/tareas`),
          esperaMinima,
        ]);
        const data = await res.json();
        setTareas(data);
      } catch (error) {
        console.error("Error al cargar tareas:", error);
      } finally {
        setCargando(false);
      }
    };

    cargarTareas();

    socket.on("tarea_agregada", (nuevaTarea) => {
      setTareas((prev) =>
        [...prev, nuevaTarea].sort((a, b) => a.hora.localeCompare(b.hora)),
      );
    });

    socket.on("tarea_actualizada", (tareaActualizada) => {
      setTareas((prev) =>
        prev.map((t) => (t.id === tareaActualizada.id ? tareaActualizada : t)),
      );
    });

    socket.on("tarea_editada", (tareaEditada) => {
      setTareas((prev) =>
        prev
          .map((t) => (t.id === tareaEditada.id ? tareaEditada : t))
          .sort((a, b) => a.hora.localeCompare(b.hora)),
      );
    });

    socket.on("tarea_eliminada", ({ id }) => {
      setTareas((prev) => prev.filter((t) => t.id !== id));
    });

    return () => {
      socket.off("tarea_agregada");
      socket.off("tarea_actualizada");
      socket.off("tarea_editada");
      socket.off("tarea_eliminada");
    };
  }, []);

  useEffect(() => {
    if (!cargando) return;

    const timer = setTimeout(() => {
      setMostrarLengua(true);
    }, 500);

    return () => clearTimeout(timer);
  }, [cargando]);

  useEffect(() => {
    if (!notificacion.visible) return;

    const timer = setTimeout(() => {
      setNotificacion((prev) => ({ ...prev, visible: false }));
    }, 2500);

    return () => clearTimeout(timer);
  }, [notificacion.visible, notificacion.texto]);

  useEffect(() => {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      suscribirNotificaciones(URL_BASE).catch((err) =>
        console.error("Error al sincronizar suscripción:", err),
      );
    }
  }, []);

  const mostrarConfirmacion = (texto, tipo) => {
    setNotificacion({ visible: true, texto, tipo });
  };

  const activarAvisos = async () => {
    try {
      await suscribirNotificaciones(URL_BASE);
      setAvisosActivos(true);
      mostrarConfirmacion("Avisos activados", "agregar");
    } catch (error) {
      alert(error.message);
    }
  };

  const toggleTarea = async (id) => {
    const tarea = tareas.find((t) => t.id === id);
    if (!tarea) return;

    const nuevoEstado = !tarea.completado;
    const horaActual = nuevoEstado
      ? new Date().toLocaleTimeString("es-AR", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      : null;

    try {
      await fetch(`${URL_BASE}/api/tareas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          completado: nuevoEstado,
          horaCompletado: horaActual,
        }),
      });
    } catch (error) {
      console.error("Error al actualizar tarea:", error);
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
        const res = await fetch(`${URL_BASE}/api/tareas/${tareaEditando.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(datosTarea),
        });
        if (!res.ok) throw new Error("Error al editar");
        mostrarConfirmacion("Tarea actualizada", "editar");
      } else {
        const res = await fetch(`${URL_BASE}/api/tareas`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(datosTarea),
        });
        if (!res.ok) throw new Error("Error al agregar");
        mostrarConfirmacion("Tarea agregada", "agregar");
      }
      cerrarModal();
    } catch (error) {
      console.error("Error al guardar tarea:", error);
    }
  };

  const eliminarTarea = async (id) => {
    if (!window.confirm("¿Seguro que querés eliminar esta tarea?")) return;

    try {
      const res = await fetch(`${URL_BASE}/api/tareas/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Error al eliminar");
      mostrarConfirmacion("Tarea eliminada", "eliminar");
    } catch (error) {
      console.error("Error al eliminar tarea:", error);
    }
  };

  const totalTareas = tareas.length;
  const tareasDadas = tareas.filter((t) => t.completado).length;
  const tareasFaltantes = totalTareas - tareasDadas;

  const porcentajeProgreso =
    totalTareas > 0 ? Math.round((tareasDadas / totalTareas) * 100) : 0;
  const circunferencia = 2 * Math.PI * 18;
  const offsetProgreso =
    circunferencia - (porcentajeProgreso / 100) * circunferencia;

  const tareasFiltradas = tareas.filter((t) => {
    if (filtro === "pendientes") return !t.completado;
    if (filtro === "completadas") return t.completado;
    return true;
  });

  const coloresNotificacion = {
    agregar: "bg-[#81B29A] text-white",
    editar: "bg-[#3D352E] text-[#FAF7F2]",
    eliminar: "bg-[#E07A5F] text-white",
  };

  if (cargando) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center p-6 text-center">
        <div
          className={`relative w-64 h-64 sm:w-72 sm:h-72 rounded-full shadow-xl overflow-hidden border-4 border-[#F2ECE1] transition-transform duration-1000 ease-out ${
            mostrarLengua ? "scale-[1.03]" : "scale-100"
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
              mostrarLengua ? "opacity-100" : "opacity-0"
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
        <header className="sticky top-0 z-20 bg-[#FAF7F2]/90 backdrop-blur-md px-5 pt-5 pb-3 flex items-center justify-between gap-2 border-b border-[#3D352E]/5">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={logoIsis}
              alt="Logo Isis"
              className="w-11 h-11 rounded-full object-cover border border-[#3D352E]/10 shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight truncate">
                Rutina de Isis
              </h1>
              <p className="text-[11px] text-[#3D352E]/65">
                Seguimiento diario
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!avisosActivos && (
              <button
                type="button"
                onClick={activarAvisos}
                className="px-2.5 py-1.5 rounded-full bg-[#E07A5F] text-white text-[11px] font-semibold shadow-sm active:scale-95 transition-transform"
              >
                Activar avisos
              </button>
            )}

            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="#F2ECE1"
                  strokeWidth="4"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="#81B29A"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circunferencia}
                  strokeDashoffset={offsetProgreso}
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <span className="absolute text-[11px] font-bold text-[#3D352E]">
                {tareasDadas}/{totalTareas}
              </span>
            </div>
          </div>
        </header>

        <div
          className={`fixed top-20 left-0 right-0 z-30 flex justify-center px-5 pointer-events-none transition-all duration-300 ease-out ${
            notificacion.visible
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-3"
          }`}
        >
          <div
            className={`px-4 py-2 rounded-full shadow-lg text-xs font-semibold tracking-wide ${
              coloresNotificacion[notificacion.tipo]
            }`}
          >
            {notificacion.texto}
          </div>
        </div>

        <main className="px-5 pt-4">
          {vistaActiva === "hoy" && (
            <>
              <div className="flex gap-2 mb-4 bg-[#F2ECE1] p-1 rounded-full">
                {[
                  { id: "todas", label: `Todas (${totalTareas})` },
                  { id: "pendientes", label: `Faltan (${tareasFaltantes})` },
                  { id: "completadas", label: `Dadas (${tareasDadas})` },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFiltro(item.id)}
                    className={`flex-1 py-1.5 px-2 rounded-full text-xs font-semibold transition-colors ${
                      filtro === item.id
                        ? "bg-[#3D352E] text-[#FAF7F2] shadow-sm"
                        : "text-[#3D352E]/70 hover:text-[#3D352E]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <TimelineList
                tareas={tareasFiltradas}
                onToggleTarea={toggleTarea}
                onAbrirModal={() => setModalAbierto(true)}
                onEditarTarea={abrirModalEditar}
                onEliminarTarea={eliminarTarea}
              />
            </>
          )}

          {vistaActiva === "historial" && (
            <div className="p-6 rounded-2xl bg-[#F2ECE1] text-center text-sm text-[#3D352E]/70">
              Historial próximamente.
            </div>
          )}

          {vistaActiva === "calendario" && <CalendarView />}
        </main>

        {vistaActiva === "hoy" && (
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
          key={
            tareaEditando
              ? tareaEditando.id
              : modalAbierto
                ? "nueva"
                : "cerrado"
          }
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
