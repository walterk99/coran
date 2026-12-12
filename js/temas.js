/** Los mismos colores que Tema.kt en la app de Android. «oro» es el color de lo que suena; «hoja», el pan de oro del nombre de la sura. */
export const temas = [
  { id: 'anil', nombre: 'Añil', fondo: '#0A1735', alto: '#13244C', vivo: '#2A3F75', oro: '#E3BE62', plata: '#A9B6D6', tinta: '#F4ECD8', aviso: '#F0A08C', hoja: ['#F3DB97', '#D9AF4E', '#EBCB79', '#C4953A'] },
  { id: 'esmeralda', nombre: 'Esmeralda', fondo: '#07221C', alto: '#0E342B', vivo: '#215748', oro: '#E5C56B', plata: '#A5C6B8', tinta: '#F1F0DC', aviso: '#F2A48F', hoja: ['#F5E09C', '#DDB653', '#EFD180', '#C79C3E'] },
  { id: 'granate', nombre: 'Granate', fondo: '#270A13', alto: '#3C1420', vivo: '#68293B', oro: '#EBC078', plata: '#D6AFB6', tinta: '#F8EBDD', aviso: '#FFB199', hoja: ['#F7DDA6', '#DFB15C', '#F0CD88', '#C99645'] },
  { id: 'rosa', nombre: 'Rosa', fondo: '#1C0F17', alto: '#2E1B27', vivo: '#5E3149', oro: '#FF9EBF', plata: '#CDABBB', tinta: '#FCEFF4', aviso: '#FFB38A', hoja: ['#FFD3E0', '#F08DB0', '#FFBBD0', '#D97294'] },
  { id: 'noche', nombre: 'Noche', fondo: '#000000', alto: '#151517', vivo: '#313136', oro: '#E8D9B0', plata: '#A7A7AE', tinta: '#F5F4F1', aviso: '#F0A08C', hoja: ['#FFF6DC', '#CFC09A', '#F0E4C2', '#B3A37C'] },
  { id: 'pergamino', nombre: 'Pergamino', claro: true, fondo: '#F2E8D2', alto: '#FBF4E4', vivo: '#DBC9A3', oro: '#82500C', plata: '#665538', tinta: '#23190B', aviso: '#A3321B', hoja: ['#B67C1E', '#875408', '#A66D14', '#6A4205'] },
]
export const tema = (id) => temas.find((t) => t.id === id) ?? temas[0]
export function poner(id) {
  const t = tema(id), s = document.documentElement.style
  for (const k of ['fondo', 'alto', 'vivo', 'oro', 'plata', 'tinta', 'aviso']) s.setProperty('--' + k, t[k])
  t.hoja.forEach((c, i) => s.setProperty('--hoja' + (i + 1), c))
  document.documentElement.dataset.tema = t.id
  s.colorScheme = t.claro ? 'light' : 'dark'
  document.querySelector('meta[name=theme-color]').content = t.fondo
}
