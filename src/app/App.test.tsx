import { render, screen } from '@testing-library/react'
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
