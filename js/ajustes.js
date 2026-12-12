/** Lo que la app recuerda entre una vez y la siguiente. Se queda en el móvil de cada uno: no se envía a ningún sitio. */
const leer = (k, si) => { try { return JSON.parse(localStorage.getItem('coran.' + k)) ?? si } catch { return si } }
const campo = (k, si) => ({ get: () => leer(k, si), set: (v) => { try { localStorage.setItem('coran.' + k, JSON.stringify(v)) } catch {} } })
export const ajustes = Object.defineProperties({}, {
  listo: campo('listo', false), // ya eligió color y auriculares
  tema: campo('tema', 'anil'),
  oidos: campo('oidos', ''), // pro3 | airpods3 | otros
  ligero: campo('ligero', false),
  recitador: campo('recitador', ''),
  favoritas: campo('favoritas', ['obaida-mezquita/40', 'idris/25', 'dosari/23', 'dosari/31', 'dosari/19', 'qatami/69', 'maher/43', 'luhaidan/25', 'sobhi/33']),
  punto: campo('punto', null),
  pendientes: campo('pendientes', []), // descargas a medias
})
