import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { ListaTareas } from './ListaTareas'

beforeEach(() => {
  localStorage.clear()
})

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

it('elimina una tarea con un botón accesible y actualiza el contador', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 1')

  await persona.click(screen.getByRole('button', { name: 'Eliminar Comprar pan' }))

  expect(screen.queryByText('Comprar pan')).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 0')
})

it('mantiene eliminada la tarea después de volver a montar la lista', async () => {
  const persona = userEvent.setup()
  const vista = render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  await persona.click(screen.getByRole('button', { name: 'Eliminar Comprar pan' }))

  vista.unmount()
  render(<ListaTareas />)

  expect(screen.queryByRole('checkbox', { name: 'Comprar pan' })).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 0')
})
