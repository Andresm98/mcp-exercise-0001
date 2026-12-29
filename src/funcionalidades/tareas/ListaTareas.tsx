import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from 'react'
import {
  completadas as contarCompletadas,
  filtrar,
  normalizarTitulo,
  TITULO_MAXIMO,
  type DireccionTarea,
  type FiltroTareas,
} from './modelo'
import { useTareas } from './useTareas'

const FILTROS: readonly { id: FiltroTareas; etiqueta: string }[] = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'pendientes', etiqueta: 'Pendientes' },
  { id: 'hechas', etiqueta: 'Hechas' },
]

export function ListaTareas() {
  const { tareas, pendientes, agregar, alternar, eliminar, renombrar, reordenar } = useTareas()
  const [titulo, setTitulo] = useState('')
  const [filtro, setFiltro] = useState<FiltroTareas>('todas')
  const [tareaEnEdicion, setTareaEnEdicion] = useState<string | null>(null)
  const [tituloEditado, setTituloEditado] = useState('')
  const [errorEdicion, setErrorEdicion] = useState(false)
  const [avisoPosicion, setAvisoPosicion] = useState('')
  const campoEdicion = useRef<HTMLInputElement>(null)
  const botonesEditar = useRef(new Map<string, HTMLButtonElement>())
  const botonesReordenar = useRef(new Map<string, HTMLButtonElement>())
  const devolverFocoA = useRef<string | null>(null)
  const devolverFocoReordenarA = useRef<string | null>(null)
  const tareasVisibles = filtrar(tareas, filtro)
  const totalCompletadas = contarCompletadas(tareas)
  const resumenProgreso = `${totalCompletadas.toString()} de ${tareas.length.toString()} completadas`

  useEffect(() => {
    if (tareaEnEdicion !== null) {
      campoEdicion.current?.focus()
      return
    }

    const tareaId = devolverFocoA.current
    if (tareaId !== null) {
      botonesEditar.current.get(tareaId)?.focus()
      devolverFocoA.current = null
    }
  }, [tareaEnEdicion])

  useLayoutEffect(() => {
    const boton = devolverFocoReordenarA.current
    if (boton !== null) {
      botonesReordenar.current.get(boton)?.focus()
      devolverFocoReordenarA.current = null
    }
  }, [tareas])

  function enviar(evento: SubmitEvent) {
    evento.preventDefault()
    agregar(titulo)
    setTitulo('')
  }

  function iniciarEdicion(id: string, tituloActual: string) {
    setTituloEditado(tituloActual)
    setErrorEdicion(false)
    setTareaEnEdicion(id)
  }

  function cerrarEdicion(id: string) {
    devolverFocoA.current = id
    setTareaEnEdicion(null)
    setErrorEdicion(false)
  }

  function guardarEdicion(evento: SubmitEvent, id: string) {
    evento.preventDefault()
    const tituloLimpio = normalizarTitulo(tituloEditado)
    if (tituloLimpio === '') {
      setErrorEdicion(true)
      return
    }

    renombrar(id, tituloLimpio)
    cerrarEdicion(id)
  }

  function manejarTeclaEdicion(evento: KeyboardEvent<HTMLFormElement>, id: string) {
    if (evento.key === 'Escape') {
      evento.preventDefault()
      cerrarEdicion(id)
    }
  }

  function moverTarea(id: string, direccion: DireccionTarea) {
    const resultado = reordenar(id, direccion)
    if (resultado === null) return

    const indice = resultado.findIndex((tarea) => tarea.id === id)
    const tarea = resultado[indice]
    if (!tarea) throw new Error(`No se encontró la tarea reordenada: ${id}`)

    const direccionFoco =
      (direccion === 'subir' && indice === 0) ||
      (direccion === 'bajar' && indice === resultado.length - 1)
        ? direccion === 'subir'
          ? 'bajar'
          : 'subir'
        : direccion
    devolverFocoReordenarA.current = `${id}:${direccionFoco}`
    setAvisoPosicion(
      `${tarea.titulo}: posición ${(indice + 1).toString()} de ${resultado.length.toString()}`,
    )
  }

  return (
    <section
      aria-labelledby="tareas"
      className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-950 shadow-xl shadow-slate-900/5 transition-colors duration-150 motion-reduce:transition-none sm:p-8 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:shadow-black/20"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="tareas" className="text-xl font-semibold tracking-tight">
            Tu lista
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Un paso a la vez.
          </p>
        </div>
        <p
          role="status"
          className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200"
        >
          Pendientes: {pendientes}
        </p>
      </div>

      <div className="mt-7">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 id="progreso" className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Progreso
          </h3>
          <span
            id="resumen-progreso"
            aria-live="polite"
            className="text-sm font-medium text-slate-600 tabular-nums dark:text-slate-300"
          >
            {resumenProgreso}
          </span>
        </div>
        <progress
          aria-labelledby="progreso"
          aria-valuetext={resumenProgreso}
          className="h-2 w-full overflow-hidden rounded-full border-0 bg-slate-200 accent-indigo-700 dark:bg-slate-700 dark:accent-indigo-300"
          value={totalCompletadas}
          max={Math.max(tareas.length, 1)}
        />
      </div>

      <form onSubmit={enviar} className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex min-w-0 flex-1 flex-col gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
          Nueva tarea
          <input
          className="min-h-12 w-full rounded-xl border border-slate-500 bg-white px-4 text-base text-slate-950 shadow-sm outline-none transition-colors duration-150 placeholder:text-slate-600 hover:border-slate-600 focus-visible:border-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 motion-reduce:transition-none dark:border-slate-500 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-400 dark:hover:border-slate-400 dark:focus-visible:border-indigo-300 dark:focus-visible:ring-indigo-300/30"
            value={titulo}
            onChange={(evento) => {
              setTitulo(evento.target.value)
            }}
            maxLength={TITULO_MAXIMO}
            required
          />
        </label>
        <button
          className="min-h-12 shrink-0 rounded-xl bg-indigo-700 px-5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 motion-reduce:transition-none dark:bg-indigo-300 dark:text-slate-950 dark:hover:bg-indigo-200 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30"
          type="submit"
        >
          Agregar
        </button>
      </form>

      <fieldset className="mt-8 min-w-0 border-b border-slate-200 p-0 dark:border-slate-700">
        <legend className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
          Filtrar tareas por estado
        </legend>
        <div role="group" aria-label="Pestañas de estado" className="flex flex-wrap gap-1">
          {FILTROS.map((opcion) => (
            <button
              key={opcion.id}
              type="button"
              aria-pressed={filtro === opcion.id}
              className={`-mb-px min-h-11 shrink-0 border-b-2 px-3 text-sm font-medium transition-colors duration-150 hover:text-indigo-800 focus-visible:z-10 focus-visible:rounded-t-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 motion-reduce:transition-none sm:px-4 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30 ${
                filtro === opcion.id
                  ? 'border-indigo-700 text-indigo-800 dark:border-indigo-300 dark:text-indigo-200'
                  : 'border-transparent text-slate-600 dark:text-slate-300'
              }`}
              onClick={() => {
                setFiltro(opcion.id)
              }}
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>
      </fieldset>

      <ul className="mt-3 divide-y divide-slate-200 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
        {tareasVisibles.length === 0 ? (
          <li className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-600 dark:bg-slate-950 dark:text-slate-300">
            No hay tareas para este filtro.
          </li>
        ) : (
          tareasVisibles.map((tarea, indice) => (
            <li
              key={tarea.id}
              className="flex min-w-0 flex-wrap items-center gap-3 py-3 sm:flex-nowrap"
            >
              {tareaEnEdicion === tarea.id ? (
                <form
                  className="flex min-w-0 flex-1 flex-wrap items-end gap-2"
                  onSubmit={(evento) => {
                    guardarEdicion(evento, tarea.id)
                  }}
                  onKeyDown={(evento) => {
                    manejarTeclaEdicion(evento, tarea.id)
                  }}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <label
                      className="text-sm font-medium text-slate-800 dark:text-slate-200"
                      htmlFor={`titulo-tarea-${tarea.id}`}
                    >
                      Título de la tarea
                    </label>
                    <input
                      ref={campoEdicion}
                      id={`titulo-tarea-${tarea.id}`}
                      className="min-h-11 w-full rounded-xl border border-slate-500 bg-white px-4 text-base text-slate-950 shadow-sm outline-none transition-colors duration-150 focus-visible:border-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 motion-reduce:transition-none dark:border-slate-500 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:border-indigo-300 dark:focus-visible:ring-indigo-300/30"
                      value={tituloEditado}
                      maxLength={TITULO_MAXIMO}
                      aria-invalid={errorEdicion}
                      aria-describedby={errorEdicion ? `error-titulo-${tarea.id}` : undefined}
                      onChange={(evento) => {
                        setTituloEditado(evento.target.value)
                      }}
                    />
                    {errorEdicion ? (
                      <span
                        id={`error-titulo-${tarea.id}`}
                        className="text-sm font-medium text-red-700 dark:text-red-300"
                        role="alert"
                      >
                        Escribe un título
                      </span>
                    ) : null}
                  </div>
                  <button
                    className="min-h-11 rounded-xl bg-indigo-700 px-4 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 motion-reduce:transition-none dark:bg-indigo-300 dark:text-slate-950 dark:hover:bg-indigo-200 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30"
                    type="submit"
                  >
                    Guardar
                  </button>
                  <button
                    className="min-h-11 rounded-xl px-4 text-sm font-medium text-slate-600 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 motion-reduce:transition-none dark:text-slate-300 dark:hover:bg-indigo-950 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30"
                    type="button"
                    onClick={() => {
                      cerrarEdicion(tarea.id)
                    }}
                  >
                    Cancelar
                  </button>
                </form>
              ) : (
                <label className="flex min-h-11 min-w-0 flex-1 basis-full cursor-pointer items-center gap-3 rounded-lg text-base text-slate-800 focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-indigo-700 focus-within:ring-2 focus-within:ring-indigo-700/30 dark:text-slate-200 dark:focus-within:outline-indigo-300 dark:focus-within:ring-indigo-300/30 sm:basis-auto">
                  <input
                    className="size-5 shrink-0 cursor-pointer rounded accent-indigo-700 outline outline-1 outline-offset-1 outline-slate-500 focus-visible:outline-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 dark:accent-indigo-300 dark:outline-slate-400 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30"
                    type="checkbox"
                    checked={tarea.hecha}
                    onChange={() => {
                      alternar(tarea.id)
                    }}
                  />
                  <span
                    className={`min-w-0 [overflow-wrap:anywhere] ${
                      tarea.hecha
                        ? 'text-slate-500 line-through dark:text-slate-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {tarea.titulo}
                  </span>
                </label>
              )}
              {filtro === 'todas' && tareaEnEdicion === null ? (
                <div className="flex basis-full items-center gap-1 sm:basis-auto">
                  <button
                    ref={(elemento) => {
                      const clave = `${tarea.id}:subir`
                      if (elemento) botonesReordenar.current.set(clave, elemento)
                      else botonesReordenar.current.delete(clave)
                    }}
                    type="button"
                    aria-label={`Subir ${tarea.titulo}`}
                    disabled={indice === 0}
                    className="size-11 shrink-0 rounded-lg text-lg font-semibold text-slate-600 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none dark:text-slate-300 dark:hover:bg-indigo-950 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30"
                    onClick={() => {
                      moverTarea(tarea.id, 'subir')
                    }}
                  >
                    <span aria-hidden="true">↑</span>
                  </button>
                  <button
                    ref={(elemento) => {
                      const clave = `${tarea.id}:bajar`
                      if (elemento) botonesReordenar.current.set(clave, elemento)
                      else botonesReordenar.current.delete(clave)
                    }}
                    type="button"
                    aria-label={`Bajar ${tarea.titulo}`}
                    disabled={indice === tareasVisibles.length - 1}
                    className="size-11 shrink-0 rounded-lg text-lg font-semibold text-slate-600 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none dark:text-slate-300 dark:hover:bg-indigo-950 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30"
                    onClick={() => {
                      moverTarea(tarea.id, 'bajar')
                    }}
                  >
                    <span aria-hidden="true">↓</span>
                  </button>
                </div>
              ) : null}
              <button
                ref={(elemento) => {
                  if (elemento) botonesEditar.current.set(tarea.id, elemento)
                  else botonesEditar.current.delete(tarea.id)
                }}
                type="button"
                aria-label={`Editar ${tarea.titulo}`}
                className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 motion-reduce:transition-none dark:text-slate-300 dark:hover:bg-indigo-950 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30"
                hidden={tareaEnEdicion === tarea.id}
                onClick={() => {
                  iniciarEdicion(tarea.id, tarea.titulo)
                }}
              >
                Editar
              </button>
              <button
                type="button"
                aria-label={`Eliminar ${tarea.titulo}`}
                className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-700/30 motion-reduce:transition-none dark:text-slate-300 dark:hover:bg-indigo-950 dark:hover:text-indigo-200 dark:focus-visible:outline-indigo-300 dark:focus-visible:ring-indigo-300/30"
                onClick={() => {
                  eliminar(tarea.id)
                }}
              >
                Eliminar
              </button>
            </li>
          ))
        )}
      </ul>
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {avisoPosicion}
      </p>
    </section>
  )
}
