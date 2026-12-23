import { IconoGotas, IconoMedicacion, IconoComida } from './Icons';

function TaskCard({ tarea, onToggle, onEditar, onEliminar }) {
  const categoriasConfig = {
    gotas: {
      Icono: IconoGotas,
      label: 'Gotas',
      colorIcono: 'text-[#E07A5F]',
    },
    medicacion: {
      Icono: IconoMedicacion,
      label: 'Medicación',
      colorIcono: 'text-[#3D352E]/75',
    },
    suplementos: {
      Icono: IconoMedicacion,
      label: 'Suplementos',
      colorIcono: 'text-[#D4A373]',
    },
    comida: {
      Icono: IconoComida,
      label: 'Comida',
      colorIcono: 'text-[#81B29A]',
    },
  };

  const cat = categoriasConfig[tarea.categoria] || {
    Icono: IconoMedicacion,
    label: tarea.categoria,
    colorIcono: 'text-[#3D352E]/75',
  };
  const IconoCat = cat.Icono;

  return (
    <div className="relative">
      <span
        className={`absolute -left-[19px] top-6 w-3 h-3 rounded-full border-2 border-[#FAF7F2] transition-colors ${
          tarea.completado ? 'bg-[#81B29A]' : 'bg-[#E07A5F]'
        }`}
      />

      <div
        className={`p-4 rounded-2xl border transition-colors ${
          tarea.completado
            ? 'bg-[#81B29A]/15 border-[#81B29A]/30'
            : 'bg-[#F2ECE1] border-[#3D352E]/5'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-base font-bold ${
                  tarea.completado
                    ? 'text-[#3D352E]/50 line-through'
                    : 'text-[#3D352E]'
                }`}
              >
                {tarea.hora}
              </span>

              {tarea.completado && tarea.horaCompletado && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#81B29A] text-white">
                  ✓ Dado a las {tarea.horaCompletado}
                </span>
              )}
            </div>

            <h3 className="text-base font-semibold text-[#3D352E] mt-1">
              {tarea.titulo}
            </h3>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#FAF7F2] text-[#3D352E]/85 mt-1.5">
              <IconoCat className={`w-3.5 h-3.5 ${cat.colorIcono}`} />
              <span>{cat.label}</span>
            </span>

            {tarea.detalle && (
              <p className="text-xs text-[#3D352E]/75 mt-2 leading-relaxed">
                {tarea.detalle}
              </p>
            )}

            <div className="flex items-center gap-3 mt-3 pt-2 border-t border-[#3D352E]/10">
              <button
                type="button"
                onClick={onEditar}
                className="text-xs font-medium text-[#3D352E]/65 hover:text-[#3D352E] active:scale-95 transition-transform"
              >
                Editar
              </button>
              <span className="text-[#3D352E]/20">•</span>
              <button
                type="button"
                onClick={onEliminar}
                className="text-xs font-medium text-[#E07A5F]/85 hover:text-[#E07A5F] active:scale-95 transition-transform"
              >
                Eliminar
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center shrink-0">
            {tarea.completado ? (
              <button
                type="button"
                onClick={onToggle}
                className="flex flex-col items-center gap-1 group"
              >
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#81B29A] text-white text-sm font-semibold whitespace-nowrap shadow-sm group-active:scale-95 transition-transform">
                  <span>✓</span>
                  <span>Dado</span>
                </span>
                <span className="text-[11px] text-[#3D352E]/60 underline">
                  Desmarcar
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-red-500 text-white text-sm font-semibold whitespace-nowrap shadow-sm active:scale-95 transition-transform"
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                <span>Pendiente</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TaskCard;