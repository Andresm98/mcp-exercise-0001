import { ListaTareas } from '@/funcionalidades/tareas'
import { BotonTema } from '@/funcionalidades/tema'

export function App() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-950 transition-colors duration-150 motion-reduce:transition-none dark:bg-slate-950 dark:text-slate-100 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-xl text-slate-950 dark:text-slate-100">
        <header className="mb-8 text-slate-950 dark:text-slate-100">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold tracking-[0.18em] text-indigo-800 uppercase dark:text-indigo-200">
              Organiza tu día
            </p>
            <BotonTema />
          </div>
          <div className="space-y-3">
            <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-slate-100">
              Mis tareas
            </h1>
            <p className="max-w-prose text-base leading-7 text-slate-600 dark:text-slate-300">
              Reúne tus pendientes en un solo lugar y avanza a tu propio ritmo.
            </p>
          </div>
        </header>
        <ListaTareas />
      </div>
    </main>
  )
}
