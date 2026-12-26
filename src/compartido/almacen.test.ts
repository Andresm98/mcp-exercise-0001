import { expect, it } from 'vitest'
import { guardar, leer } from './almacen'

const esNumero = (valor: unknown): valor is number => typeof valor === 'number'

it('recupera lo guardado', () => {
  guardar('n', 7)
  expect(leer('n', esNumero, 0)).toBe(7)
})

it('usa la alternativa si falta, está dañado o es de otro tipo', () => {
  expect(leer('n', esNumero, 0)).toBe(0)
  for (const texto of ['{', '"texto"']) {
    localStorage.setItem('n', texto)
    expect(leer('n', esNumero, 0)).toBe(0)
  }
})
