import { useLayoutEffect, useState } from 'react'
import { guardar, leer } from '@/compartido/almacen'
import { alternarTema, colorDeTema, resolverTema, type Tema } from './modelo'

const CLAVE_TEMA = 'tema'
const CONSULTA_TEMA_OSCURO = '(prefers-color-scheme: dark)'

function esPreferenciaTema(valor: unknown): valor is Tema | null {
  return valor === null || valor === 'claro' || valor === 'oscuro'
}

function preferenciaDelSistema(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(CONSULTA_TEMA_OSCURO).matches
}

function leerTemaInicial(): Tema {
  const preferencia = leer<Tema | null>(CLAVE_TEMA, esPreferenciaTema, null)
  return resolverTema(preferencia, preferenciaDelSistema())
}

export function useTema() {
  const [tema, setTema] = useState<Tema>(leerTemaInicial)

  useLayoutEffect(() => {
    const raiz = document.documentElement
    raiz.classList.toggle('dark', tema === 'oscuro')
    raiz.classList.remove('scheme-light', 'scheme-dark')
    raiz.classList.add(tema === 'oscuro' ? 'scheme-dark' : 'scheme-light')
    document
      .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute('content', colorDeTema(tema))
  }, [tema])

  function cambiarTema() {
    const nuevoTema = alternarTema(tema)
    guardar(CLAVE_TEMA, nuevoTema)
    setTema(nuevoTema)
  }

  return { tema, cambiarTema }
}
