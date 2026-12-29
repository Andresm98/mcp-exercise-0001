import { useTema } from './useTema'

export function BotonTema() {
  const { tema, cambiarTema } = useTema()
  const siguienteTema = tema === 'claro' ? 'oscuro' : 'claro'

  return (
    <button
      type="button"
      aria-label={`Cambiar a tema ${siguienteTema}`}
      className="min-h-11 shrink-0 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 motion-reduce:transition-none dark:border-slate-700 dark:text-slate-200 dark:hover:bg-indigo-950 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30"
      onClick={cambiarTema}
    >
      Tema {siguienteTema}
    </button>
  )
}
