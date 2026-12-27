import { describe, expect, it } from 'vitest'
import {
  agregar,
  alternar,
  completadas,
  eliminar,
  esTareas,
  filtrar,
  pendientes,
  TITULO_MAXIMO,
} from './modelo'

const pan = { id: '1', titulo: 'Comprar pan', hecha: false }
const leche = { id: '2', titulo: 'Comprar leche', hecha: true }

describe('tareas', () => {
  it('agrega con el título limpio y sin pasar del máximo', () => {
    expect(agregar([], '  Comprar pan ', '1')).toEqual([pan])
    expect(agregar([], 'a'.repeat(200), '1')[0]?.titulo).toHaveLength(TITULO_MAXIMO)
  })

  it('ignora un título vacío', () => {
    expect(agregar([pan], '   ', '2')).toEqual([pan])
  })

  it('alterna solo la indicada y cuenta las pendientes', () => {
    const tareas = alternar([pan, { ...pan, id: '2' }], '2')
    expect(tareas.map((tarea) => tarea.hecha)).toEqual([false, true])
    expect(pendientes(tareas)).toBe(1)
  })

  it('cuenta las tareas completadas', () => {
    expect(completadas([])).toBe(0)
    expect(completadas([pan, leche])).toBe(1)
    expect(completadas([leche])).toBe(1)
  })

  it('filtra todas, pendientes y hechas sin cambiar la lista original', () => {
    const tareas = [pan, leche]

    expect(filtrar(tareas, 'todas')).toEqual(tareas)
    expect(filtrar(tareas, 'pendientes')).toEqual([pan])
    expect(filtrar(tareas, 'hechas')).toEqual([leche])
    expect(tareas).toEqual([pan, leche])
  })

  it('elimina solo la tarea indicada sin modificar la lista original', () => {
    const tareas = [pan, { ...pan, id: '2' }]

    expect(eliminar(tareas, '1')).toEqual([{ ...pan, id: '2' }])
    expect(tareas).toHaveLength(2)
  })

  it('reconoce datos guardados válidos', () => {
    expect(esTareas([pan])).toBe(true)
    for (const valor of [null, {}, [null], [{ id: 1 }]]) expect(esTareas(valor)).toBe(false)
  })
})
