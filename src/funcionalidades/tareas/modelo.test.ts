import { describe, expect, it } from 'vitest'
import { agregar, alternar, eliminar, esTareas, pendientes, TITULO_MAXIMO } from './modelo'

const pan = { id: '1', titulo: 'Comprar pan', hecha: false }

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
