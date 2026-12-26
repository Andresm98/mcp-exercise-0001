/** Lee un dato guardado en el navegador. Si no existe o no es válido, devuelve `alternativa`. */
export function leer<T>(clave: string, esValido: (valor: unknown) => valor is T, alternativa: T): T {
  try {
    const valor: unknown = JSON.parse(localStorage.getItem(clave) ?? 'null')
    return esValido(valor) ? valor : alternativa
  } catch {
    return alternativa
  }
}

export function guardar(clave: string, valor: unknown): void {
  localStorage.setItem(clave, JSON.stringify(valor))
}
