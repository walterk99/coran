// Baja los archivos al disco del móvil (OPFS) sin pasar por la memoria: una sura en FLAC puede ocupar más de 1 GB.
// Si se corta, sigue por donde iba.
const vivas = new Map()
const carpeta = navigator.storage.getDirectory().then((r) => r.getDirectoryHandle('audios', { create: true }))
const espera = (ms) => new Promise((r) => setTimeout(r, ms))

onmessage = async ({ data: m }) => {
  if (m.que === 'lista') {
    const a = []
    for await (const [nombre, h] of (await carpeta).entries()) a.push([nombre, (await h.getFile()).size])
    postMessage({ que: 'lista', archivos: a })
  }
  if (m.que === 'parar') vivas.get(m.id)?.abort()
  if (m.que === 'borrar') {
    vivas.get(m.id)?.abort()
    for (let i = 0; i < 20; i++) {
      try { await (await carpeta).removeEntry(m.nombre); break } catch (e) { if (e.name === 'NotFoundError') break; await espera(100) }
    }
    postMessage({ que: 'borrada', id: m.id })
  }
  if (m.que === 'bajar') bajar(m)
}

async function bajar({ id, nombre, urls, bytes }) {
  if (vivas.has(id)) return
  const c = new AbortController(); vivas.set(id, c)
  let f, hay = 0, visto = 0
  try {
    f = await (await (await carpeta).getFileHandle(nombre, { create: true })).createSyncAccessHandle()
    hay = f.getSize()
    for (let n = 0; hay !== bytes; n++) {
      try {
        if (hay > bytes) { f.truncate(0); hay = 0 }
        const r = await fetch(urls[n % urls.length], { headers: hay ? { Range: `bytes=${hay}-` } : {}, signal: c.signal, cache: 'no-store' })
        if (!r.ok) throw new Error('http ' + r.status)
        if (hay && r.status !== 206) { f.truncate(0); hay = 0 }
        const l = r.body.getReader()
        for (;;) {
          const { done, value } = await l.read()
          if (done) break
          f.write(value, { at: hay }); hay += value.length
          if (Date.now() - visto > 400) { visto = Date.now(); postMessage({ que: 'avance', id, parte: hay / bytes }) }
        }
        if (hay !== bytes) throw new Error('incompleta')
      } catch (e) {
        if (c.signal.aborted || e.name === 'QuotaExceededError' || n >= 4) throw e
        await espera(800 * 2 ** n)
      }
    }
    f.flush(); f.close(); f = null
    postMessage({ que: 'hecha', id, nombre })
  } catch (e) {
    try { f?.flush(); f?.close() } catch {}
    postMessage({ que: c.signal.aborted ? 'parada' : 'fallo', id, lleno: e.name === 'QuotaExceededError' })
  } finally { vivas.delete(id) }
}
