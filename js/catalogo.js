/** Todo lo que se puede escuchar. catalogo.json lo genera catalogo/generar.py, el mismo que el de la app de Android. */
import { ajustes } from './ajustes.js'
const porId = new Map()
export const pista = (id) => porId.get(id)
export const FAVORITAS = 'favoritas'
export let recitadores = [], personas = []

export async function cargar() {
  const j = await (await fetch('catalogo.json')).json()
  recitadores = j.recitadores.map((r) => {
    const rec = { ...r, persona: r.id.split('-')[0] }
    rec.pistas = r.archivos.map(([n, ruta, bytes, total, desde = 0, hasta = 0]) => {
      const p = { id: `${r.id}/${n}`, rec, sura: j.suras[n - 1], ruta, bytes, desde, hasta, ms: (hasta || total) - desde }
      porId.set(p.id, p)
      return p
    })
    return rec
  })
  personas = [...Map.groupBy ? Map.groupBy(recitadores, (r) => r.persona).values() : agrupar(recitadores)]
}
function agrupar(rs) { const m = new Map(); rs.forEach((r) => m.set(r.persona, [...(m.get(r.persona) ?? []), r])); return m.values() }

/** Las copias de una sura: la entera y, si la hay, la ligera. La de los ajustes va primero. */
export function copias(p) {
  const buena = { urls: /^(https:|\.\/)/.test(p.ruta) ? [p.ruta] : p.rec.bases.map((b) => b + p.ruta), bytes: p.bytes }
  const l = p.rec.ligeros?.[p.sura.n]
  if (!l) return [buena]
  const ligera = { urls: [l[0]], bytes: l[1], ligera: true }
  return ajustes.ligero || !leeFlac ? [ligera, buena] : [buena, ligera]
}
/** Una décima de silencio en FLAC: si el navegador no sabe leerlo, todo va en MP3 desde el principio. */
let leeFlac = true
const SILENCIO = 'ZkxhQ4AAACISABIAAAANAAANCsRA8AAAETrqd1mm6BHm3yxYfVK3laE2//h5CAAROYwAAADEDQ=='
export function probarFlac() {
  return new Promise((ok) => {
    const u = URL.createObjectURL(new Blob([Uint8Array.from(atob(SILENCIO), (x) => x.charCodeAt(0))], { type: 'audio/flac' })), a = new Audio()
    const fin = () => { a.onerror = a.onloadedmetadata = null; URL.revokeObjectURL(u); ok() }
    a.onerror = () => { leeFlac = false; fin() }; a.onloadedmetadata = fin; setTimeout(ok, 600)
    a.preload = 'metadata'; a.src = u; a.load()
  })
}
export const ext = (u) => u.split('.').pop()
export const tipo = (e) => ({ mp3: 'audio/mpeg', flac: 'audio/flac', m4a: 'audio/mp4' })[e]
export const formato = (rec) => (ajustes.ligero || !leeFlac) && rec.ligeros ? 'MP3' : rec.formato
export const favoritas = () => ({ id: FAVORITAS, persona: FAVORITAS, nombre: 'Favoritas', pistas: ajustes.favoritas.map(pista).filter(Boolean) })
