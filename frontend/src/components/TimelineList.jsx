import TaskCard from './TaskCard';

function TimelineList({
  tareas,
  onToggleTarea,
  onAbrirModal,
  onEditarTarea,
  onEliminarTarea,
}) {
  if (tareas.length === 0) {
    return (
      <div className="py-12 px-4 text-center flex flex-col items-center">
        <p className="text-base font-semibold text-[#3D352E]">
          No hay tareas para mostrar
        </p>
        <p className="text-sm text-[#3D352E]/60 mt-1 max-w-xs">
          Agregá sus gotas, medicación o comidas para empezar el día con calma.
        </p>
        <button
          onClick={onAbrirModal}
          className="mt-5 px-5 py-2.5 rounded-full bg-[#E07A5F] text-white text-sm font-semibold shadow-sm active:scale-95 transition-transform"
        >
          Agregar tarea
        </button>
      </div>
    );
  }

  return (
    <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-3 before:bottom-3 before:w-[2px] before:bg-[#F2ECE1]">
      {tareas.map((tarea) => (
        <TaskCard
          key={tarea.id}
          tarea={tarea}
          onToggle={() => onToggleTarea(tarea.id)}
          onEditar={() => onEditarTarea(tarea)}
          onEliminar={() => onEliminarTarea(tarea.id)}
        />
      ))}
    </div>
  );
}

export default TimelineList;