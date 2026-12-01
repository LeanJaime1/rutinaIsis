function FilterBar({ filtroActivo, onCambiarFiltro }) {
  const filtros = [
    { id: 'todas', label: 'Todas' },
    { id: 'pendientes', label: 'Pendientes' },
    { id: 'gotas', label: 'Gotas' },
    { id: 'medicacion', label: 'Medicación' },
    { id: 'comida', label: 'Comida' },
  ];

  return (
    <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
      {filtros.map((filtro) => {
        const activo = filtroActivo === filtro.id;
        return (
          <button
            key={filtro.id}
            onClick={() => onCambiarFiltro(filtro.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              activo
                ? 'bg-[#E07A5F] text-white shadow-sm'
                : 'bg-[#F2ECE1] text-[#3D352E]/80 hover:bg-[#E8DFD1]'
            }`}
          >
            {filtro.label}
          </button>
        );
      })}
    </div>
  );
}

export default FilterBar;