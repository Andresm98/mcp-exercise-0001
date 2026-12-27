export interface Tarea {
  readonly id: string
  readonly titulo: string
  readonly hecha: boolean
}

export type Tareas = readonly Tarea[]
export type FiltroTareas = 'todas' | 'pendientes' | 'hechas'

export const TITULO_MAXIMO = 80

export function filtrar(tareas: Tareas, filtro: FiltroTareas): Tareas {
  if (filtro === 'todas') return tareas
  return tareas.filter((tarea) => (filtro === 'pendientes' ? !tarea.hecha : tarea.hecha))
}

/** Un título vacío no cambia la lista. */
export function agregar(tareas: Tareas, titulo: string, id: string): Tareas {
  const limpio = titulo.trim().slice(0, TITULO_MAXIMO)
  return limpio === '' ? tareas : [...tareas, { id, titulo: limpio, hecha: false }]
}

export function alternar(tareas: Tareas, id: string): Tareas {
  return tareas.map((tarea) => (tarea.id === id ? { ...tarea, hecha: !tarea.hecha } : tarea))
}

export function eliminar(tareas: Tareas, id: string): Tareas {
  return tareas.filter((tarea) => tarea.id !== id)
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
