export const $ = (s, en = document) => en.querySelector(s)
/** Para buscar sin acentos, guiones ni apóstrofos: "baqara", "vaca", "2" o البقرة. */
export const plano = (s) => s.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '')
export function coincide(sura, q) {
  const t = plano(q)
  return !t || String(sura.n) === t || [sura.nombre, sura.es, sura.ar].some((x) => plano(x).includes(t))
}
export function reloj(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), dos = (n) => String(n).padStart(2, '0')
  return s >= 3600 ? `${Math.floor(s / 3600)}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}` : `${Math.floor(s / 60)}:${dos(s % 60)}`
}
export const peso = (b) => b >= 1e9 ? `${(b / 1e9).toFixed(1).replace('.', ',')} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`
export const limpio = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export function barajar(a) {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}
