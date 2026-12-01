import { useState, useEffect } from 'react';

const URL_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function CalendarView() {
  const hoy = new Date();
  const [mesActual, setMesActual] = useState(
    new Date(hoy.getFullYear(), hoy.getMonth(), 1)
  );
  const [fechaSeleccionada, setFechaSeleccionada] = useState(
    formatearFecha(hoy)
  );
  const [eventos, setEventos] = useState({});
  const [nuevoEvento, setNuevoEvento] = useState('');

  useEffect(() => {
    const cargarEventos = async () => {
      try {
        const res = await fetch(`${URL_BASE}/api/eventos`);
        if (!res.ok) throw new Error('Error al cargar eventos');
        const data = await res.json();

        const agrupados = data.reduce((acc, ev) => {
          if (!acc[ev.fecha]) acc[ev.fecha] = [];
          acc[ev.fecha].push({ id: ev.id, texto: ev.texto });
          return acc;
        }, {});

        setEventos(agrupados);
      } catch (error) {
        console.error('Error al cargar eventos:', error);
      }
    };

    cargarEventos();
  }, []);

  function formatearFecha(fecha) {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const anio = mesActual.getFullYear();
  const mes = mesActual.getMonth();

  const primerDiaMes = new Date(anio, mes, 1).getDay();
  const offsetInicio = primerDiaMes === 0 ? 6 : primerDiaMes - 1;
  const diasEnMes = new Date(anio, mes + 1, 0).getDate();

  const cambiarMes = (delta) => {
    setMesActual(new Date(anio, mes + delta, 1));
  };

  const agregarEvento = async (e) => {
    e.preventDefault();
    const texto = nuevoEvento.trim();
    if (!texto) return;

    try {
      const res = await fetch(`${URL_BASE}/api/eventos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha: fechaSeleccionada, texto }),
      });
      if (!res.ok) throw new Error('Error al guardar evento');

      const creado = await res.json();

      setEventos((prev) => {
        const listaActual = prev[fechaSeleccionada] || [];
        return {
          ...prev,
          [fechaSeleccionada]: [
            ...listaActual,
            { id: creado.id, texto: creado.texto },
          ],
        };
      });
      setNuevoEvento('');
    } catch (error) {
      console.error('Error al agregar evento:', error);
    }
  };

  const eliminarEvento = async (id) => {
    try {
      const res = await fetch(`${URL_BASE}/api/eventos/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Error al eliminar evento');

      setEventos((prev) => {
        const listaActual = prev[fechaSeleccionada] || [];
        const filtrados = listaActual.filter((ev) => ev.id !== id);
        const copia = { ...prev };
        if (filtrados.length === 0) {
          delete copia[fechaSeleccionada];
        } else {
          copia[fechaSeleccionada] = filtrados;
        }
        return copia;
      });
    } catch (error) {
      console.error('Error al eliminar evento:', error);
    }
  };

  const eventosDelDia = eventos[fechaSeleccionada] || [];
  const hoyStr = formatearFecha(hoy);

  const [, mesSel, diaSel] = fechaSeleccionada.split('-');
  const tituloFecha = `${Number(diaSel)} de ${MESES[Number(mesSel) - 1]}`;

  return (
    <div className="space-y-4">
      <div className="bg-[#F2ECE1] rounded-3xl p-4 border border-[#3D352E]/5">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => cambiarMes(-1)}
            className="w-8 h-8 rounded-full bg-[#FAF7F2] text-[#3D352E] font-bold flex items-center justify-center active:scale-95 transition-transform"
            aria-label="Mes anterior"
          >
            ‹
          </button>
          <h2 className="text-base font-bold text-[#3D352E]">
            {MESES[mes]} {anio}
          </h2>
          <button
            type="button"
            onClick={() => cambiarMes(1)}
            className="w-8 h-8 rounded-full bg-[#FAF7F2] text-[#3D352E] font-bold flex items-center justify-center active:scale-95 transition-transform"
            aria-label="Mes siguiente"
          >
            ›
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center mb-2">
          {DIAS_SEMANA.map((dia) => (
            <span
              key={dia}
              className="text-[11px] font-semibold text-[#3D352E]/55"
            >
              {dia}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: offsetInicio }).map((_, i) => (
            <div key={`vacio-${i}`} />
          ))}

          {Array.from({ length: diasEnMes }).map((_, i) => {
            const dia = i + 1;
            const fechaStr = `${anio}-${String(mes + 1).padStart(2, '0')}-${String(
              dia
            ).padStart(2, '0')}`;
            const esHoy = fechaStr === hoyStr;
            const estaSeleccionado = fechaStr === fechaSeleccionada;
            const tieneEventos = (eventos[fechaStr] || []).length > 0;

            return (
              <button
                key={fechaStr}
                type="button"
                onClick={() => setFechaSeleccionada(fechaStr)}
                className={`relative h-10 rounded-2xl text-xs font-semibold flex flex-col items-center justify-center transition-colors ${
                  estaSeleccionado
                    ? 'bg-[#3D352E] text-[#FAF7F2] shadow-sm'
                    : esHoy
                    ? 'bg-[#81B29A]/25 text-[#3D352E] border border-[#81B29A]'
                    : 'text-[#3D352E] hover:bg-[#FAF7F2]/70'
                }`}
              >
                <span>{dia}</span>
                {tieneEventos && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      estaSeleccionado ? 'bg-[#E07A5F]' : 'bg-[#E07A5F]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-[#F2ECE1] rounded-3xl p-4 border border-[#3D352E]/5">
        <h3 className="text-sm font-bold text-[#3D352E] mb-3">
          Recordatorios para el {tituloFecha}
        </h3>

        <form onSubmit={agregarEvento} className="flex gap-2 mb-3">
          <input
            type="text"
            value={nuevoEvento}
            onChange={(e) => setNuevoEvento(e.target.value)}
            placeholder="Ej: Veterinario 17hs, Comprar gotas..."
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-[#FAF7F2] text-xs text-[#3D352E] placeholder:text-[#3D352E]/40 focus:outline-none focus:ring-2 focus:ring-[#E07A5F]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-2xl bg-[#E07A5F] text-white text-xs font-semibold shadow-sm active:scale-95 transition-transform shrink-0"
          >
            Agregar
          </button>
        </form>

        {eventosDelDia.length === 0 ? (
          <p className="text-xs text-[#3D352E]/55 text-center py-3">
            No hay recordatorios para este día.
          </p>
        ) : (
          <ul className="space-y-2">
            {eventosDelDia.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between gap-2 bg-[#FAF7F2] px-3.5 py-2.5 rounded-2xl text-xs text-[#3D352E]"
              >
                <span className="font-medium">{ev.texto}</span>
                <button
                  type="button"
                  onClick={() => eliminarEvento(ev.id)}
                  className="text-[#E07A5F] font-semibold hover:underline shrink-0"
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default CalendarView;