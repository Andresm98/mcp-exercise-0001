import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { BotonTema } from './BotonTema'

const descriptorMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia')

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('dark', 'scheme-dark')
  document.documentElement.classList.add('scheme-light')
  document.querySelector('meta[name="theme-color"]')?.remove()
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = '#f8fafc'
  document.head.append(meta)
})

afterEach(() => {
  cleanup()
  document.querySelector('meta[name="theme-color"]')?.remove()
  if (descriptorMatchMedia) {
    Object.defineProperty(window, 'matchMedia', descriptorMatchMedia)
  } else {
    Reflect.deleteProperty(window, 'matchMedia')
  }
})

it('usa el tema claro si matchMedia no está disponible', () => {
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: undefined })
  render(<BotonTema />)

  expect(screen.getByRole('button', { name: 'Cambiar a tema oscuro' })).toBeInTheDocument()
  expect(document.documentElement).not.toHaveClass('dark')
})

it('cambia el tema inmediatamente y conserva la elección aunque cambie la preferencia del sistema', async () => {
  const persona = userEvent.setup()
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockReturnValue({ matches: true }),
  })

  const vista = render(<BotonTema />)
  expect(screen.getByRole('button', { name: 'Cambiar a tema claro' })).toBeInTheDocument()
  expect(document.documentElement).toHaveClass('dark', 'scheme-dark')

  await persona.click(screen.getByRole('button', { name: 'Cambiar a tema claro' }))
  expect(screen.getByRole('button', { name: 'Cambiar a tema oscuro' })).toBeInTheDocument()
  expect(document.documentElement).not.toHaveClass('dark')
  expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#f8fafc')
  expect(JSON.parse(localStorage.getItem('tema') ?? 'null')).toBe('claro')

  vista.unmount()
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockReturnValue({ matches: true }),
  })
  render(<BotonTema />)
  expect(screen.getByRole('button', { name: 'Cambiar a tema oscuro' })).toBeInTheDocument()
  expect(document.documentElement).not.toHaveClass('dark')
})
