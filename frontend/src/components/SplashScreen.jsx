import logoIsis from '../assets/logo-isis.png';

function SplashScreen() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center px-6">
      <div className="w-36 h-36 rounded-full overflow-hidden shadow-md border-4 border-[#F2ECE1] animate-pulse">
        <img
          src={logoIsis}
          alt="Logo de Isis"
          className="w-full h-full object-cover"
        />
      </div>
      <h1 className="mt-6 text-2xl font-bold text-[#3D352E] tracking-tight">
        Rutina de Isis
      </h1>
      <p className="mt-1 text-sm text-[#3D352E]/60">
        Cargando sus cuidados de hoy...
      </p>
    </div>
  );
}

export default SplashScreen;