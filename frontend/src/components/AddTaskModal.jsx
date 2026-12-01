import { useState } from 'react';
import { IconoGotas, IconoMedicacion, IconoComida } from './Icons';

function AddTaskModal({ estaAbierto, onCerrar, onGuardarTarea, tareaAEditar }) {
  const [hora, setHora] = useState(tareaAEditar?.hora || '09:00');
  const [titulo, setTitulo] = useState(tareaAEditar?.titulo || '');
  const [categoria, setCategoria] = useState(tareaAEditar?.categoria || 'gotas');
  const [detalle, setDetalle] = useState(tareaAEditar?.detalle || '');

  if (!estaAbierto) return null;

  const categorias = [
    { id: 'gotas', label: 'Gotas', Icono: IconoGotas },
    { id: 'medicacion', label: 'Medicación', Icono: IconoMedicacion },
    { id: 'suplementos', label: 'Suplementos', Icono: IconoMedicacion },
    { id: 'comida', label: 'Comida', Icono: IconoComida },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!titulo.trim() || !hora) return;

    onGuardarTarea({
      hora,
      titulo: titulo.trim(),
      categoria,
      detalle: detalle.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 bg-[#3D352E]/50 backdrop-blur-[1px] flex items-end justify-center z-30"
      onClick={onCerrar}
    >
      <div
        className="w-full max-w-md bg-[#FAF7F2] rounded-t-3xl p-6 pb-8 shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[#3D352E]/20 rounded-full mx-auto mb-5" />

        <h2 className="text-xl font-bold text-[#3D352E]">
          {tareaAEditar ? 'Editar tarea' : 'Nueva tarea'}
        </h2>
        <p className="text-xs text-[#3D352E]/65 mt-0.5">
          Se repetirá todos los días en la rutina de Isis.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3D352E]/80 mb-1.5">
              Hora
            </label>
            <input
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-2xl bg-[#F2ECE1] text-[#3D352E] font-medium focus:outline-none focus:ring-2 focus:ring-[#E07A5F]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D352E]/80 mb-1.5">
              Nombre de la tarea
            </label>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Gotas lubricantes"
              required
              className="w-full px-4 py-3 rounded-2xl bg-[#F2ECE1] text-[#3D352E] placeholder:text-[#3D352E]/40 focus:outline-none focus:ring-2 focus:ring-[#E07A5F]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D352E]/80 mb-1.5">
              Categoría
            </label>
            <div className="grid grid-cols-2 gap-2">
              {categorias.map(({ id, label, Icono }) => {
                const seleccionada = categoria === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCategoria(id)}
                    className={`py-2.5 px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      seleccionada
                        ? 'bg-[#E07A5F] text-white shadow-sm'
                        : 'bg-[#F2ECE1] text-[#3D352E]/80'
                    }`}
                  >
                    <Icono className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D352E]/80 mb-1.5">
              Instrucciones de dosis (opcional)
            </label>
            <textarea
              rows={3}
              value={detalle}
              onChange={(e) => setDetalle(e.target.value)}
              placeholder="Ej: 2 gotas en ojo izquierdo"
              className="w-full px-4 py-3 rounded-2xl bg-[#F2ECE1] text-[#3D352E] placeholder:text-[#3D352E]/40 resize-none focus:outline-none focus:ring-2 focus:ring-[#E07A5F]"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onCerrar}
              className="flex-1 py-3 rounded-full bg-[#F2ECE1] text-[#3D352E]/80 text-sm font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-full bg-[#E07A5F] text-white text-sm font-semibold shadow-sm active:scale-95 transition-transform"
            >
              {tareaAEditar ? 'Guardar cambios' : 'Guardar tarea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddTaskModal;