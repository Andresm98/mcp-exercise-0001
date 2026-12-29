import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { App } from './App'

it('presenta el título principal y una explicación de la página', () => {
  render(<App />)

  expect(screen.getByRole('heading', { level: 1, name: 'Mis tareas' })).toBeInTheDocument()
  expect(
    screen.getByText('Reúne tus pendientes en un solo lugar y avanza a tu propio ritmo.'),
  ).toBeInTheDocument()
  expect(screen.getByRole('main')).toHaveClass('dark:bg-slate-950', 'sm:px-6')
})

it('cambia la página y el color del navegador sin recargar', async () => {
  const persona = userEvent.setup()
  localStorage.clear()
  document.documentElement.classList.remove('dark', 'scheme-dark')
  document.documentElement.classList.add('scheme-light')
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = '#f8fafc'
  document.head.append(meta)

  render(<App />)
  const cambiarTema = screen.getByRole('button', { name: 'Cambiar a tema oscuro' })

  await persona.click(cambiarTema)

  expect(document.documentElement).toHaveClass('dark', 'scheme-dark')
  expect(screen.getByRole('main')).toHaveClass('dark:bg-slate-950')
  expect(screen.getByRole('button', { name: 'Cambiar a tema claro' })).toBeInTheDocument()
  expect(meta).toHaveAttribute('content', '#020617')
  expect(screen.getByRole('button', { name: 'Cambiar a tema claro' })).toHaveClass(
    'focus-visible:outline-2',
    'dark:hover:bg-indigo-950',
  )
  meta.remove()
  localStorage.clear()
})

it('aplica colores para ambos temas y foco visible a todos los controles interactivos', async () => {
  const persona = userEvent.setup()
  localStorage.clear()
  render(<App />)

  expect(screen.getByRole('main')).toHaveClass(
    'bg-slate-50',
    'text-slate-950',
    'dark:bg-slate-950',
    'dark:text-slate-100',
  )
  expect(screen.getByRole('region', { name: 'Tu lista' })).toHaveClass(
    'bg-white',
    'dark:bg-slate-900',
  )

  function verificarControles() {
    const controles = document.querySelectorAll<HTMLElement>('button, input')
    expect(controles.length).toBeGreaterThan(0)
    for (const control of controles) {
      expect(control.className).toMatch(/(?:^|\s)dark:[^\s]+/)
      expect(control.className).toMatch(/(?:^|\s)focus-visible:[^\s]+/)
      expect(control.className).toMatch(/(?:^|\s)focus-visible:ring-2(?:\s|$)/)
      expect(control.className).toMatch(/(?:^|\s)dark:focus-visible:ring-indigo-300\/30(?:\s|$)/)
      expect(control.className).toMatch(/(?:^|\s)(?:text|bg|border|accent|outline)-[^\s]+/)
    }
  }

  verificarControles()
  await persona.type(screen.getByLabelText('Nueva tarea'), 'Revisar controles{Enter}')
  verificarControles()
  await persona.click(screen.getByRole('button', { name: 'Editar Revisar controles' }))
  verificarControles()
})
