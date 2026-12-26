import { useState, type SubmitEvent } from 'react'
import { TITULO_MAXIMO } from './modelo'
import { useTareas } from './useTareas'

export function ListaTareas() {
  const { tareas, pendientes, agregar, alternar } = useTareas()
  const [titulo, setTitulo] = useState('')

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
      <ul>
        {tareas.map((tarea) => (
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
          </li>
        ))}
      </ul>
      <p role="status">Pendientes: {pendientes}</p>
    </section>
  )
}
