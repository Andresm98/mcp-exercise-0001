export type Tema = 'claro' | 'oscuro'

export function resolverTema(preferencia: Tema | null, sistemaOscuro: boolean): Tema {
  return preferencia ?? (sistemaOscuro ? 'oscuro' : 'claro')
}

export function alternarTema(tema: Tema): Tema {
  return tema === 'claro' ? 'oscuro' : 'claro'
}

export function colorDeTema(tema: Tema): string {
  return tema === 'oscuro' ? '#020617' : '#f8fafc'
}
