import { describe, expect, it } from 'vitest'
import { alternarTema, colorDeTema, resolverTema } from './modelo'

describe('tema', () => {
  it('usa la preferencia guardada antes que la del sistema', () => {
    expect(resolverTema('claro', true)).toBe('claro')
    expect(resolverTema('oscuro', false)).toBe('oscuro')
  })

  it('usa el tema del sistema o el claro cuando no hay preferencia', () => {
    expect(resolverTema(null, true)).toBe('oscuro')
    expect(resolverTema(null, false)).toBe('claro')
  })

  it('alterna el tema y devuelve el color de la barra del navegador', () => {
    expect(alternarTema('claro')).toBe('oscuro')
    expect(alternarTema('oscuro')).toBe('claro')
    expect(colorDeTema('claro')).toBe('#f8fafc')
    expect(colorDeTema('oscuro')).toBe('#020617')
  })
})
