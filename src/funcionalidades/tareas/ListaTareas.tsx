import { useState, type SubmitEvent } from 'react'
import { filtrar, TITULO_MAXIMO, type FiltroTareas } from './modelo'
import { useTareas } from './useTareas'

const FILTROS: readonly { id: FiltroTareas; etiqueta: string }[] = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'pendientes', etiqueta: 'Pendientes' },
  { id: 'hechas', etiqueta: 'Hechas' },
]

export function ListaTareas() {
  const { tareas, pendientes, agregar, alternar, eliminar } = useTareas()
  const [titulo, setTitulo] = useState('')
  const [filtro, setFiltro] = useState<FiltroTareas>('todas')
  const tareasVisibles = filtrar(tareas, filtro)

  function enviar(evento: SubmitEvent) {
    evento.preventDefault()
    agregar(titulo)
    setTitulo('')
  }

  return (
    <section aria-labelledby="tareas">
      <h2 id="tareas">Tareas</h2>
      <form onSubmit={enviar}>
        <label>
          Nueva tarea
          <input
            value={titulo}
            onChange={(evento) => {
              setTitulo(evento.target.value)
            }}
            maxLength={TITULO_MAXIMO}
            required
          />
        </label>
        <button>Agregar</button>
      </form>
      <fieldset className="filtros">
        <legend>Filtrar tareas por estado</legend>
        {FILTROS.map((opcion) => (
          <button
            key={opcion.id}
            type="button"
            aria-pressed={filtro === opcion.id}
            onClick={() => {
              setFiltro(opcion.id)
            }}
          >
            {opcion.etiqueta}
          </button>
        ))}
      </fieldset>
      <ul>
        {tareasVisibles.length === 0 ? (
          <li>No hay tareas para este filtro.</li>
        ) : (
          tareasVisibles.map((tarea) => (
            <li key={tarea.id}>
              <label>
                <input
                  type="checkbox"
                  checked={tarea.hecha}
                  onChange={() => {
                    alternar(tarea.id)
                  }}
                />{' '}
                {tarea.titulo}
              </label>
              <button
                type="button"
                aria-label={`Eliminar ${tarea.titulo}`}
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
      <p role="status">Pendientes: {pendientes}</p>
    </section>
  )
}
