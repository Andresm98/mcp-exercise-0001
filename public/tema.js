let preferenciaGuardada = null

try {
  preferenciaGuardada = JSON.parse(window.localStorage.getItem('tema') ?? 'null')
} catch (error) {
  window.console.error('No se pudo leer el tema guardado.', error)
}

const sistemaOscuro =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-color-scheme: dark)').matches
const tema =
  preferenciaGuardada === 'claro' || preferenciaGuardada === 'oscuro'
    ? preferenciaGuardada
    : sistemaOscuro
      ? 'oscuro'
      : 'claro'

window.document.documentElement.classList.toggle('dark', tema === 'oscuro')
window.document.documentElement.classList.remove('scheme-light', 'scheme-dark')
window.document.documentElement.classList.add(tema === 'oscuro' ? 'scheme-dark' : 'scheme-light')
window.document
  .querySelector('meta[name="theme-color"]')
  ?.setAttribute('content', tema === 'oscuro' ? '#020617' : '#f8fafc')
