export interface Tarea {
  readonly id: string
  readonly titulo: string
  readonly hecha: boolean
}

export type Tareas = readonly Tarea[]
export type FiltroTareas = 'todas' | 'pendientes' | 'hechas'
export type DireccionTarea = 'subir' | 'bajar'

export const TITULO_MAXIMO = 80

export function filtrar(tareas: Tareas, filtro: FiltroTareas): Tareas {
  if (filtro === 'todas') return tareas
  return tareas.filter((tarea) => (filtro === 'pendientes' ? !tarea.hecha : tarea.hecha))
}

export function normalizarTitulo(titulo: string): string {
  return titulo.trim().slice(0, TITULO_MAXIMO)
}

/** Un título vacío no cambia la lista. */
export function agregar(tareas: Tareas, titulo: string, id: string): Tareas {
  const limpio = normalizarTitulo(titulo)
  return limpio === '' ? tareas : [...tareas, { id, titulo: limpio, hecha: false }]
}

export function renombrar(tareas: Tareas, id: string, titulo: string): Tareas {
  const limpio = normalizarTitulo(titulo)
  if (limpio === '') return tareas
  return tareas.map((tarea) => (tarea.id === id ? { ...tarea, titulo: limpio } : tarea))
}

export function alternar(tareas: Tareas, id: string): Tareas {
  return tareas.map((tarea) => (tarea.id === id ? { ...tarea, hecha: !tarea.hecha } : tarea))
}

export function eliminar(tareas: Tareas, id: string): Tareas {
  return tareas.filter((tarea) => tarea.id !== id)
}

export function reordenar(tareas: Tareas, id: string, direccion: DireccionTarea): Tareas {
  const indice = tareas.findIndex((tarea) => tarea.id === id)
  const destino = indice + (direccion === 'subir' ? -1 : 1)
  const tarea = tareas[indice]
  const tareaDestino = tareas[destino]

  if (indice < 0 || !tarea || !tareaDestino) return tareas

  const resultado = [...tareas]
  resultado[indice] = tareaDestino
  resultado[destino] = tarea
  return resultado
}

export function pendientes(tareas: Tareas): number {
  return tareas.filter((tarea) => !tarea.hecha).length
}

export function completadas(tareas: Tareas): number {
  return tareas.length - pendientes(tareas)
}

export function esTareas(valor: unknown): valor is Tareas {
  return Array.isArray(valor) && valor.every(esTarea)
}

function esTarea(valor: unknown): valor is Tarea {
  if (typeof valor !== 'object' || valor === null) return false
  const { id, titulo, hecha } = valor as Record<string, unknown>
  return typeof id === 'string' && typeof titulo === 'string' && typeof hecha === 'boolean'
}
