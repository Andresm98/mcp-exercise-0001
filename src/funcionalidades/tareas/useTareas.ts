import { useEffect, useState } from 'react'
import { guardar, leer } from '@/compartido/almacen'
import {
  agregar,
  alternar,
  eliminar,
  esTareas,
  pendientes,
  reordenar,
  renombrar,
  type DireccionTarea,
  type Tareas,
} from './modelo'

const CLAVE = 'tareas'

export function useTareas() {
  const [tareas, setTareas] = useState<Tareas>(() => leer<Tareas>(CLAVE, esTareas, []))

  useEffect(() => {
    guardar(CLAVE, tareas)
  }, [tareas])

  return {
    tareas,
    pendientes: pendientes(tareas),
    agregar: (titulo: string) => {
      const id = crypto.randomUUID()
      setTareas((actuales) => agregar(actuales, titulo, id))
    },
    alternar: (id: string) => {
      setTareas((actuales) => alternar(actuales, id))
    },
    eliminar: (id: string) => {
      setTareas((actuales) => eliminar(actuales, id))
    },
    renombrar: (id: string, titulo: string) => {
      setTareas((actuales) => renombrar(actuales, id, titulo))
    },
    reordenar: (id: string, direccion: DireccionTarea): Tareas | null => {
      const resultado = reordenar(tareas, id, direccion)
      if (resultado === tareas) return null
      setTareas(resultado)
      return resultado
    },
  }
}
