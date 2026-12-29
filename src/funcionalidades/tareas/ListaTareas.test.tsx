import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { ListaTareas } from './ListaTareas'

beforeEach(() => {
  localStorage.clear()
})

it('muestra el progreso accesible y lo actualiza al agregar, completar y eliminar tareas', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  const progreso = screen.getByRole('progressbar', { name: 'Progreso' })
  expect(progreso).toHaveAttribute('aria-valuetext', '0 de 0 completadas')
  expect(screen.getByText('0 de 0 completadas')).toBeInTheDocument()

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  expect(progreso).toHaveAttribute('aria-valuetext', '0 de 1 completadas')

  await persona.click(screen.getByRole('checkbox', { name: 'Comprar pan' }))
  expect(progreso).toHaveAttribute('aria-valuetext', '1 de 1 completadas')
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 0')

  await persona.click(screen.getByRole('button', { name: 'Eliminar Comprar pan' }))
  expect(progreso).toHaveAttribute('aria-valuetext', '0 de 0 completadas')
})

it('tacha el título al completar una tarea y lo restaura al desmarcarla', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  const titulo = screen.getByText('Comprar pan')

  expect(titulo).not.toHaveClass('line-through')

  await persona.click(screen.getByRole('checkbox', { name: 'Comprar pan' }))
  expect(titulo).toHaveClass('line-through')

  await persona.click(screen.getByRole('checkbox', { name: 'Comprar pan' }))
  expect(titulo).not.toHaveClass('line-through')
})

it('usa utilidades Tailwind para la tarjeta y los filtros en forma de pestañas', () => {
  render(<ListaTareas />)

  const tarjeta = screen.getByRole('region', { name: 'Tu lista' })
  expect(tarjeta).toHaveClass(
    'rounded-3xl',
    'shadow-xl',
    'dark:bg-slate-900',
    'motion-reduce:transition-none',
  )
  const pestañas = screen.getByRole('group', { name: 'Pestañas de estado' })
  expect(pestañas).toHaveClass('flex-wrap')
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

it('muestra todas las tareas por defecto y filtra sin alterar el contador de pendientes', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar leche{Enter}')
  await persona.click(screen.getByRole('checkbox', { name: 'Comprar leche' }))

  const todas = screen.getByRole('button', { name: 'Todas' })
  const pendientes = screen.getByRole('button', { name: 'Pendientes' })
  const hechas = screen.getByRole('button', { name: 'Hechas' })

  expect(todas).toHaveAttribute('aria-pressed', 'true')
  expect(pendientes).toHaveAttribute('aria-pressed', 'false')
  expect(hechas).toHaveAttribute('aria-pressed', 'false')
  expect(screen.getByRole('checkbox', { name: 'Comprar pan' })).toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: 'Comprar leche' })).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 1')

  await persona.click(pendientes)

  expect(pendientes).toHaveAttribute('aria-pressed', 'true')
  expect(todas).toHaveAttribute('aria-pressed', 'false')
  expect(hechas).toHaveAttribute('aria-pressed', 'false')
  expect(screen.getByRole('checkbox', { name: 'Comprar pan' })).toBeInTheDocument()
  expect(screen.queryByRole('checkbox', { name: 'Comprar leche' })).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 1')

  await persona.click(hechas)

  expect(screen.queryByRole('checkbox', { name: 'Comprar pan' })).not.toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: 'Comprar leche' })).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 1')
})

it('muestra y oculta el mensaje de lista vacía según el filtro activo', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  expect(screen.getByText('No hay tareas para este filtro.')).toBeInTheDocument()

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')

  expect(screen.queryByText('No hay tareas para este filtro.')).not.toBeInTheDocument()

  await persona.click(screen.getByRole('checkbox', { name: 'Comprar pan' }))
  await persona.click(screen.getByRole('button', { name: 'Pendientes' }))

  expect(screen.queryByRole('checkbox', { name: 'Comprar pan' })).not.toBeInTheDocument()
  expect(screen.getByText('No hay tareas para este filtro.')).toBeInTheDocument()
})

it('abre la edición con un campo etiquetado y enfocado', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  await persona.click(screen.getByRole('button', { name: 'Editar Comprar pan' }))

  const campo = screen.getByRole('textbox', { name: 'Título de la tarea' })
  expect(campo).toHaveValue('Comprar pan')
  expect(campo).toHaveFocus()
  expect(screen.getByRole('button', { name: 'Guardar' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
})

it('guarda con Enter el título recortado y lo conserva al volver a montar la lista', async () => {
  const persona = userEvent.setup()
  const vista = render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  await persona.click(screen.getByRole('button', { name: 'Editar Comprar pan' }))
  const campo = screen.getByRole('textbox', { name: 'Título de la tarea' })
  await persona.clear(campo)
  await persona.type(campo, '  Pan integral  ')
  await persona.keyboard('{Enter}')

  expect(screen.getByRole('checkbox', { name: 'Pan integral' })).toBeInTheDocument()

  vista.unmount()
  render(<ListaTareas />)
  expect(screen.getByRole('checkbox', { name: 'Pan integral' })).toBeInTheDocument()
})

it('mantiene la edición abierta y anuncia el error para un título en blanco', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  await persona.click(screen.getByRole('button', { name: 'Editar Comprar pan' }))
  await persona.clear(screen.getByRole('textbox', { name: 'Título de la tarea' }))
  await persona.type(screen.getByRole('textbox', { name: 'Título de la tarea' }), '   ')
  await persona.click(screen.getByRole('button', { name: 'Guardar' }))

  expect(screen.getByRole('alert')).toHaveTextContent('Escribe un título')
  expect(screen.getByRole('textbox', { name: 'Título de la tarea' })).toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: 'Título de la tarea' })).toHaveAttribute('aria-invalid', 'true')
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 1')
})

it('cancela la edición sin guardar y devuelve el foco al botón Editar', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  const editar = screen.getByRole('button', { name: 'Editar Comprar pan' })
  await persona.click(editar)
  const campo = screen.getByRole('textbox', { name: 'Título de la tarea' })
  await persona.clear(campo)
  await persona.type(campo, 'Título descartado')
  await persona.click(screen.getByRole('button', { name: 'Cancelar' }))

  expect(screen.getByRole('checkbox', { name: 'Comprar pan' })).toBeInTheDocument()
  expect(screen.queryByRole('checkbox', { name: 'Título descartado' })).not.toBeInTheDocument()
  expect(editar).toHaveFocus()
})

it('cancela con Escape sin cambiar el título y devuelve el foco a Editar', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  const editar = screen.getByRole('button', { name: 'Editar Comprar pan' })
  await persona.click(editar)
  const campo = screen.getByRole('textbox', { name: 'Título de la tarea' })
  await persona.clear(campo)
  await persona.type(campo, 'Título descartado')
  await persona.keyboard('{Escape}')

  expect(screen.getByRole('checkbox', { name: 'Comprar pan' })).toBeInTheDocument()
  expect(screen.queryByRole('checkbox', { name: 'Título descartado' })).not.toBeInTheDocument()
  expect(editar).toHaveFocus()
})

it('al guardar una tarea hecha conserva su estado, los contadores, el progreso y devuelve el foco', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar leche{Enter}')
  await persona.click(screen.getByRole('checkbox', { name: 'Comprar leche' }))
  const progreso = screen.getByRole('progressbar', { name: 'Progreso' })
  const editar = screen.getByRole('button', { name: 'Editar Comprar leche' })
  const textoProgresoAntes = progreso.getAttribute('aria-valuetext')
  await persona.click(editar)

  const campo = screen.getByRole('textbox', { name: 'Título de la tarea' })
  await persona.clear(campo)
  await persona.type(campo, 'Leche comprada')
  await persona.click(screen.getByRole('button', { name: 'Guardar' }))

  expect(screen.getByRole('checkbox', { name: 'Leche comprada' })).toBeChecked()
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 1')
  expect(progreso).toHaveAttribute('aria-valuetext', textoProgresoAntes)
  expect(screen.getByText('1 de 2 completadas')).toBeInTheDocument()
  expect(editar).toHaveFocus()
})

it('permite recorrer los filtros con Tab y activarlos con Enter y Espacio', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar leche{Enter}')
  await persona.click(screen.getByRole('checkbox', { name: 'Comprar leche' }))

  const nuevaTarea = screen.getByLabelText('Nueva tarea')
  const agregar = screen.getByRole('button', { name: 'Agregar' })
  const botones = [
    screen.getByRole('button', { name: 'Todas' }),
    screen.getByRole('button', { name: 'Pendientes' }),
    screen.getByRole('button', { name: 'Hechas' }),
  ]
  const resultadosPorFiltro = [
    ['Comprar pan', 'Comprar leche'],
    ['Comprar pan'],
    ['Comprar leche'],
  ]

  function verificarResultados(resultadosEsperados: string[]) {
    for (const titulo of ['Comprar pan', 'Comprar leche']) {
      expect(screen.queryByRole('checkbox', { name: titulo }) !== null).toBe(
        resultadosEsperados.includes(titulo),
      )
    }
  }

  nuevaTarea.focus()
  expect(nuevaTarea).toHaveFocus()
  await persona.tab()
  expect(agregar).toHaveFocus()

  for (const boton of botones) {
    await persona.tab()
    expect(boton).toHaveFocus()
  }

  for (let indice = 0; indice < botones.length; indice += 1) {
    const boton = botones[indice]
    const otroBoton = botones[(indice + 1) % botones.length]
    const resultadosEsperados = resultadosPorFiltro[indice]
    if (!boton || !otroBoton || !resultadosEsperados) throw new Error('Falta un control de filtro')

    await persona.click(otroBoton)
    boton.focus()
    await persona.keyboard('{Enter}')
    expect(boton).toHaveAttribute('aria-pressed', 'true')
    verificarResultados(resultadosEsperados)

    await persona.click(otroBoton)
    boton.focus()
    await persona.keyboard(' ')
    expect(boton).toHaveAttribute('aria-pressed', 'true')
    verificarResultados(resultadosEsperados)
  }
})

it('mueve las tareas una posición y muestra botones con nombre, flecha y tamaño accesibles', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  for (const titulo of ['A', 'B', 'C']) {
    await persona.type(screen.getByLabelText('Nueva tarea'), `${titulo}{Enter}`)
  }

  const subirB = screen.getByRole('button', { name: 'Subir B' })
  expect(subirB).toHaveTextContent('↑')
  expect(subirB).toHaveClass('size-11', 'focus-visible:outline-2', 'dark:hover:bg-indigo-950')
  expect(screen.getByRole('button', { name: 'Bajar B' })).toHaveTextContent('↓')

  await persona.click(screen.getByRole('button', { name: 'Bajar A' }))
  expect(titulosVisibles()).toEqual(['B', 'A', 'C'])

  await persona.click(screen.getByRole('button', { name: 'Subir C' }))
  expect(titulosVisibles()).toEqual(['B', 'C', 'A'])

  const controles = screen.getByRole('button', { name: 'Subir C' }).parentElement
  expect(controles).toHaveClass('basis-full', 'sm:basis-auto')
  expect(screen.getAllByRole('listitem')[0]).toHaveClass('flex-wrap', 'sm:flex-nowrap')
})

it('desactiva los controles en los extremos y cuando solo hay una tarea', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Única{Enter}')
  expect(screen.getByRole('button', { name: 'Subir Única' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Bajar Única' })).toBeDisabled()

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Final{Enter}')
  expect(screen.getByRole('button', { name: 'Subir Única' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Bajar Única' })).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Subir Final' })).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Bajar Final' })).toBeDisabled()
})

it('conserva el orden al filtrar, editar y recargar la lista', async () => {
  const persona = userEvent.setup()
  const vista = render(<ListaTareas />)

  for (const titulo of ['A', 'B', 'C']) {
    await persona.type(screen.getByLabelText('Nueva tarea'), `${titulo}{Enter}`)
  }
  await persona.click(screen.getByRole('checkbox', { name: 'C' }))
  await persona.click(screen.getByRole('button', { name: 'Subir B' }))
  expect(titulosVisibles()).toEqual(['B', 'A', 'C'])

  await persona.click(screen.getByRole('button', { name: 'Pendientes' }))
  expect(titulosVisibles()).toEqual(['B', 'A'])
  expect(screen.queryByRole('button', { name: 'Subir B' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Bajar B' })).not.toBeInTheDocument()

  await persona.click(screen.getByRole('button', { name: 'Hechas' }))
  expect(titulosVisibles()).toEqual(['C'])
  await persona.click(screen.getByRole('button', { name: 'Todas' }))

  await persona.click(screen.getByRole('button', { name: 'Editar B' }))
  expect(screen.queryByRole('button', { name: 'Subir B' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Bajar A' })).not.toBeInTheDocument()
  await persona.click(screen.getByRole('button', { name: 'Cancelar' }))

  vista.unmount()
  render(<ListaTareas />)
  expect(titulosVisibles()).toEqual(['B', 'A', 'C'])
})

it('mantiene el foco al mover y lo cambia al botón alternativo si el pulsado se desactiva', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  for (const titulo of ['A', 'B', 'C']) {
    await persona.type(screen.getByLabelText('Nueva tarea'), `${titulo}{Enter}`)
  }

  await persona.click(screen.getByRole('button', { name: 'Bajar A' }))
  expect(screen.getByRole('button', { name: 'Bajar A' })).toHaveFocus()

  await persona.click(screen.getByRole('button', { name: 'Bajar A' }))
  expect(screen.getByRole('button', { name: 'Bajar A' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Subir A' })).toHaveFocus()
})

it('anuncia la posición sin alterar títulos, estado, pendientes ni progreso al reordenar', async () => {
  const persona = userEvent.setup()
  render(<ListaTareas />)

  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar pan{Enter}')
  await persona.type(screen.getByLabelText('Nueva tarea'), 'Comprar leche{Enter}')
  await persona.click(screen.getByRole('checkbox', { name: 'Comprar leche' }))

  await persona.click(screen.getByRole('button', { name: 'Subir Comprar leche' }))

  expect(screen.getByText('Comprar leche: posición 1 de 2')).toHaveAttribute('aria-live', 'polite')
  expect(screen.getAllByRole('status')).toHaveLength(1)
  expect(screen.getByRole('checkbox', { name: 'Comprar leche' })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'Comprar pan' })).not.toBeChecked()
  expect(screen.getByRole('status')).toHaveTextContent('Pendientes: 1')
  expect(screen.getByRole('progressbar', { name: 'Progreso' })).toHaveAttribute(
    'aria-valuetext',
    '1 de 2 completadas',
  )
  expect(titulosVisibles()).toEqual(['Comprar leche', 'Comprar pan'])
})

function titulosVisibles(): string[] {
  return screen.getAllByRole('listitem').flatMap((elemento) => {
    const etiqueta = within(elemento).queryByRole('checkbox')?.closest('label')
    return etiqueta ? [etiqueta.textContent.trim()] : []
  })
}
