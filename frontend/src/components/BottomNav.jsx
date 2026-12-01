import { IconoHoy, IconoHistorial, IconoCalendario } from './Icons';

function BottomNav({ vistaActiva, onCambiarVista }) {
  const tabs = [
    { id: 'hoy', label: 'Hoy', Icono: IconoHoy },
    { id: 'historial', label: 'Historial', Icono: IconoHistorial },
    { id: 'calendario', label: 'Calendario', Icono: IconoCalendario },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#F2ECE1]/95 backdrop-blur-sm border-t border-[#3D352E]/10 px-6 py-2 flex justify-around items-center z-10">
      {tabs.map(({ id, label, Icono }) => {
        const activa = vistaActiva === id;
        return (
          <button
            key={id}
            onClick={() => onCambiarVista(id)}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors ${
              activa ? 'text-[#E07A5F] font-semibold' : 'text-[#3D352E]/55'
            }`}
          >
            <Icono className="w-5 h-5" />
            <span className="text-[11px]">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default BottomNav;