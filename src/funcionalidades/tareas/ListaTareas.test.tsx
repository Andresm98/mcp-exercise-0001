import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { ListaTareas } from './ListaTareas'

it('agrega, completa y recuerda las tareas', async () => {
  const persona = userEvent.setup()
  const vista = render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 1')
  await persona.click(screen.getByRole('checkbox', { name: 'Comprar pan' }))
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 0')

  vista.unmount()
  render(<ListaTareas />)
  expect(screen.getByRole('checkbox', { name: 'Comprar pan' })).toBeChecked()
})
