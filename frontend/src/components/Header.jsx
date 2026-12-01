import logoIsis from '../assets/logo-isis.png';

function Header({ totalTareas, tareasCompletadas }) {
  const fechaHoy = new Date().toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const porcentaje = totalTareas > 0 ? (tareasCompletadas / totalTareas) * 100 : 0;
  const radio = 22;
  const circunferencia = 2 * Math.PI * radio;
  const offset = circunferencia - (porcentaje / 100) * circunferencia;

  return (
    <header className="px-4 pt-6 pb-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#F2ECE1] shadow-sm shrink-0">
          <img
            src={logoIsis}
            alt="Isis"
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#3D352E] leading-tight">
            Rutina de Isis
          </h1>
          <p className="text-xs text-[#3D352E]/60 capitalize">{fechaHoy}</p>
        </div>
      </div>

      {/* Anillo de progreso */}
      <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 52 52">
          <circle
            cx="26"
            cy="26"
            r={radio}
            fill="none"
            stroke="#F2ECE1"
            strokeWidth="4"
          />
          <circle
            cx="26"
            cy="26"
            r={radio}
            fill="none"
            stroke="#81B29A"
            strokeWidth="4"
            strokeDasharray={circunferencia}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-xs font-bold text-[#3D352E] leading-none">
            {tareasCompletadas}/{totalTareas}
          </span>
          <span className="text-[9px] text-[#3D352E]/60 leading-none mt-0.5">
            listas
          </span>
        </div>
      </div>
    </header>
  );
}

export default Header;