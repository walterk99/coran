import { $, reloj, limpio, coincide, peso } from './util.js'
import { icono } from './iconos.js'
import { ajustes } from './ajustes.js'
import { cargar, probarFlac, recitadores, personas, pista, copias, formato, favoritas, FAVORITAS } from './catalogo.js'
import * as D from './descargas.js'
import * as A from './audio.js'
import { temas, poner as ponerTema } from './temas.js'
import { oidos } from './oidos.js'
import { cara, opcion, avisar, abrirHoja, confirmar, hoja, nombreFila } from './piezas.js'
import { paso, muestra, eligeOidos, consejos, bienvenida, iOS, instalada } from './bienvenida.js'
import { reproductor, ponerRepro, abrirRepro, pieDescarga } from './reproductor.js'

const pantalla = $('#pantalla')
const FILTROS = { todas: 'Todas', descargadas: 'Descargadas', favoritas: 'Favoritas' }
let rec = null, filtro = 'todas', busca = '', altoPortada = 0

const pesoDe = (ps) => peso(ps.reduce((t, p) => t + copias(p)[0].bytes, 0))
const esFavorita = (id) => ajustes.favoritas.includes(id)
const disponible = (p) => navigator.onLine || D.hecha(p.id)
const aMedias = (p) => { const d = D.estado.get(p.id); return d && !d.hecha && !d.fallo }

// ---- Portada

function portada() {
  const suena = A.actual()?.rec.persona
  const t = temas.find((x) => x.id === ajustes.tema) ?? temas[0], o = oidos.find((x) => x.id === ajustes.oidos) ?? oidos[2]
  pantalla.className = ''
  pantalla.innerHTML = `
    <header class="titulo"><h1>Recitadores</h1><button class="pastilla" data-h="mezclar">${icono('aleatorio')}Mezclar voces</button></header>
    <div class="rejilla">
      <button class="caratula" data-h="favoritas">${cara(FAVORITAS)}<span>Favoritas</span></button>
      ${personas.map((v) => `<button class="caratula ${v[0].persona === suena ? 'suena' : ''}" data-h="abrir" data-v="${v[0].persona}">${cara(v[0].persona)}<span>${v[0].nombre.replace(/\S+-\S+/g, '<nobr>$&</nobr>')}</span></button>`).join('')}
    </div>
    <div class="ajustes">
      <button class="fila" data-h="color">${icono('paleta')}<div><div class="medio">Color</div><div class="fino plata">${t.nombre}</div></div><i class="punta"></i></button>
      <button class="fila" data-h="oidos">${icono('auriculares')}<div><div class="medio">Auriculares</div><div class="fino plata">${o.nombre}</div></div></button>
      <button class="fila" data-h="ligero" role="switch" aria-checked="${ajustes.ligero}">${icono('descargar')}<div><div class="medio">Gastar menos datos</div><div class="fino plata">${ajustes.ligero ? 'Los recitadores en FLAC suenan en MP3, unas cuatro veces más ligero.' : 'Suena siempre la mejor copia de cada recitador.'}</div></div><i class="palanca"></i></button>
    </div>`
}

// ---- Álbum

const listaAlbum = () => rec.pistas.filter((p) => filtro === 'todas' || (filtro === 'descargadas' ? D.hecha(p.id) : esFavorita(p.id)))

function album() {
  const v = personas.find((x) => x[0].persona === rec.persona) ?? [rec], deF = rec.id === FAVORITAS
  pantalla.className = busca ? 'buscando' : ''
  pantalla.innerHTML = `
    <div class="barra"><button data-h="volver" aria-label="Volver a los recitadores">${icono('volver')}</button><b class="una" aria-hidden="true">${rec.nombre}</b></div>
    <header class="cabecera">
      ${cara(rec.persona)}<h1>${v[0].nombre}</h1><div class="fino plata" id="dato"></div>
      ${v.length > 1 ? `<div class="versiones">${v.map((r) => `<button data-h="version" data-v="${r.id}" aria-pressed="${r === rec}">${r.version}</button>`).join('')}</div>` : ''}
      <div class="mandos"><button class="bajar" data-h="todo"></button><button class="redondo plata" data-h="azar" aria-label="Al azar">${icono('aleatorio')}</button><button class="redondo gordo" data-h="sonar"></button></div>
      <div class="buscador">${icono('buscar')}<input type="search" placeholder="Busca por nombre o número" aria-label="Buscar sura" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" value="${limpio(busca)}"><button data-h="nobusca" aria-label="Borrar la búsqueda" ${busca ? '' : 'hidden'}>${icono('cerrar')}</button></div>
      <div class="filtros">${Object.entries(FILTROS).filter(([k]) => !(deF && k === 'favoritas')).map(([k, t]) => `<button data-h="filtro" data-v="${k}" aria-pressed="${filtro === k}">${t}</button>`).join('')}</div>
    </header>
    <ul class="suras"></ul>`
  const i = $('input', pantalla)
  i.oninput = () => { busca = i.value; $('[data-h=nobusca]').hidden = !busca; plegarFoto(); suras() }
  i.onfocus = () => { pantalla.classList.add('buscando'); scrollTo(0, 0); alBajar() }
  i.onblur = plegarFoto
  i.onkeydown = (ev) => ev.key === 'Enter' && i.blur()
  suras(); mandos(); tono()
}
/** Al buscar, la foto se recoge: si no, el teclado tapa los resultados. */
function plegarFoto() { pantalla.classList.toggle('buscando', !!busca || document.activeElement === $('input', pantalla)); alBajar() }

/** El color medio de la foto tiñe la cabecera. */
function tono() {
  const im = $('.cabecera > img'); if (!im) return
  const pinta = () => {
    const c = document.createElement('canvas'); c.width = c.height = 1
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, 1, 1)
    $('.cabecera')?.style.setProperty('--tono', `rgb(${[...x.getImageData(0, 0, 1, 1).data].slice(0, 3).join(' ')})`)
  }
  if (im.complete && im.naturalWidth) pinta(); else im.onload = pinta
}

function fila(p) {
  const deF = rec.id === FAVORITAS
  return `<li class="sura ${p === A.actual() ? 'suena' : ''}" data-id="${p.id}">
    <button class="tocar" data-h="tocar">
      ${deF ? cara(p.rec.persona) : `<span class="num">${p.sura.n}</span>`}
      <div class="txt"><div><span class="medio una">${p.sura.nombre}</span>${!deF && esFavorita(p.id) ? icono('estrella_llena') : ''}</div><div class="fino"><span>${reloj(p.ms)}</span><span class="una">${deF ? p.rec.nombre : p.sura.es}</span></div></div>
      ${nombreFila(p.sura)}
    </button>${boton(p)}</li>`
}
function boton(p) {
  const d = D.estado.get(p.id)
  if (!D.sePuede) return '<span class="desc"></span>'
  if (!d) return `<button class="desc" data-h="una" aria-label="Descargar ${p.sura.nombre}, ${pesoDe([p])}">${icono('descargar')}</button>`
  if (d.hecha) return `<span class="desc hecha" role="img" aria-label="Descargada">${icono('hecho')}</span>`
  if (d.fallo) return `<button class="desc fallo" data-h="una" aria-label="Ha fallado. Reintentar la descarga">${icono('descargar')}</button>`
  return `<span class="desc" role="img" aria-label="Descargando"><i class="anillo" style="--p:${d.parte.toFixed(3)}"></i></span>`
}

function suras() {
  const l = listaAlbum().filter((p) => coincide(p.sura, busca)), deF = rec.id === FAVORITAS
  const vacia = () => busca ? `Ninguna sura coincide con «${limpio(busca)}».`
    : deF && !rec.pistas.length ? 'Mantén pulsada una sura, o toca la estrella del reproductor, y la tendrás aquí.'
    : deF ? 'Ninguna de tus favoritas está descargada.'
    : filtro === 'descargadas' ? `Aún no has descargado nada de ${rec.nombre}. Toca la flecha de una sura, o «Bajar todo».`
    : 'Mantén pulsada una sura para marcarla como favorita.'
  $('.suras').innerHTML = l.map(fila).join('') || `<li class="vacia">${vacia()}</li>`
}

function mandos() {
  if (!rec || !$('.mandos')) return
  const n = rec.pistas.length, hechas = rec.pistas.filter((p) => D.hecha(p.id)).length, bajando = rec.pistas.some(aMedias)
  $('#dato').textContent = rec.id === FAVORITAS ? `${n} ${n === 1 ? 'sura' : 'suras'}` : `${formato(rec)}. ${rec.detalle}`
  const b = $('.bajar'), texto = bajando ? 'Parar la descarga' : hechas === n ? 'Borrar descargas' : `Bajar todo, ${pesoDe(rec.pistas.filter((p) => !D.hecha(p.id)))}`
  b.style.visibility = n && D.sePuede ? '' : 'hidden'
  b.innerHTML = `${icono(bajando ? 'cerrar' : hechas === n ? 'hecho' : 'descargar')}<div><div class="una fuerte">${texto}</div>${hechas || bajando ? `<div class="fino plata">${hechas} de ${n} en el móvil</div>` : ''}</div>`
  const suena = A.estadoAudio.suena && rec.pistas.includes(A.actual()), g = $('.mandos .gordo')
  g.innerHTML = icono(suena ? 'pausa' : 'reproducir'); g.setAttribute('aria-label', suena ? 'Pausar' : 'Reproducir')
}

function alBajar() {
  if (rec) pantalla.style.setProperty('--plegado', pantalla.classList.contains('buscando') ? 1 : Math.min(1, Math.max(0, (scrollY - 190) / 60)))
}
addEventListener('scroll', alBajar, { passive: true })

// ---- Ir de una pantalla a otra

/** La foto crece desde la portada hasta su sitio en el álbum, y vuelve, si el navegador sabe hacerlo. */
let anterior = null
function pintar() {
  const quien = rec?.persona ?? anterior
  anterior = rec?.persona ?? null
  const foto = () => $('.cabecera > .cara') ?? $(quien === FAVORITAS ? '[data-h=favoritas] .cara' : `[data-v="${quien}"] .cara`)
  const ya = () => { if (rec) album(); else portada(); scrollTo(0, rec ? 0 : altoPortada); alBajar() }
  if (!document.startViewTransition || document.hidden || !quien) return ya()
  const vieja = foto(); if (vieja) vieja.style.viewTransitionName = 'foto'
  const t = document.startViewTransition(() => { ya(); const f = foto(); if (f) f.style.viewTransitionName = 'foto' })
  t.finished.finally(() => { const f = foto(); if (f) f.style.viewTransitionName = '' })
}
function abrirAlbum(r) {
  altoPortada = scrollY; busca = ''; filtro = 'todas'; rec = r
  history.pushState({ v: 'album', id: r.id }, ''); pintar()
}
const recDe = (id) => (id === FAVORITAS ? favoritas() : recitadores.find((r) => r.id === id) ?? null)
addEventListener('popstate', ({ state: s }) => {
  if (hoja.open) hoja.close()
  ponerRepro(s?.v === 'repro')
  if ((s?.id ?? null) !== (rec?.id ?? null)) { rec = recDe(s?.id); busca = ''; filtro = 'todas'; pintar() }
})

// ---- Hojas

function hojaVoces() {
  const p = A.actual(), v = recitadores.filter((r) => r.pistas.some((x) => x.sura === p.sura))
  abrirHoja(`<h2>Esta sura, con otra voz</h2>${v.map((r) => `<button class="opcion ${r === p.rec ? 'si' : ''}" data-h="voz" data-v="${r.id}">${cara(r.persona)}<div><div class="medio una">${r.nombre}</div><div class="fino una plata">${formato(r)}. ${r.detalle}</div></div></button>`).join('')}`)
}
function hojaSura(p) {
  const d = D.estado.get(p.id), f = esFavorita(p.id)
  const descarga = !D.sePuede ? '' : !d || d.fallo ? opcion('bajar1', 'descargar', `Descargar (${pesoDe([p])})`, p.id) : opcion('borrar1', 'borrar', d.hecha ? 'Borrar la descarga' : 'Cancelar la descarga', p.id)
  abrirHoja(`<h2>${p.sura.nombre}</h2><p>${p.rec.nombre}</p>${opcion('marcar', f ? 'estrella' : 'estrella_llena', f ? 'Quitar de favoritas' : 'Marcar como favorita', p.id)}${descarga}`)
}
function hojaLuna() {
  const a = A.estadoAudio.apagado
  const cuando = a && (a.alAcabar ? 'Se parará al acabar esta sura.' : `Se parará a las ${new Date(a.hora).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}.`)
  abrirHoja(`<h2>Apagado automático</h2>${a ? `<p>${cuando}</p>` : ''}${opcion('apagar', 'luna', 'Al acabar esta sura', 'fin')}${[15, 30, 45, 60].map((m) => opcion('apagar', 'luna', `En ${m} minutos`, m)).join('')}${a ? opcion('apagar', 'cerrar', 'Quitar el apagado', '') : ''}`)
}
function bajarTodo() {
  if (rec.pistas.some(aMedias)) return D.parar(rec.pistas)
  const este = rec, faltan = rec.pistas.filter((p) => !D.hecha(p.id)), bytes = faltan.reduce((t, p) => t + copias(p)[0].bytes, 0)
  if (!faltan.length) return confirmar(`¿Borrar las descargas de ${rec.nombre}?`, `Liberas ${pesoDe(rec.pistas)}. Podrás seguir escuchándolo con conexión.`, 'Borrar', () => D.borrar(este.pistas))
  if (bytes < 150e6) return D.bajar(faltan)
  confirmar(`Son ${peso(bytes)}`, `Hazlo con wifi y deja la app abierta${iOS ? ': el iPhone para las descargas cuando sales de ella' : ''}. Si se corta, sigue por donde iba al volver.${!ajustes.ligero && rec.ligeros ? ' Con «Gastar menos datos», al final de la portada, ocupa unas cuatro veces menos.' : ''}`, 'Descargar', () => D.bajar(faltan))
}

// ---- Lo que se toca

const SIN_NADA = 'Sin conexión y sin suras descargadas aquí.'
function sonar(lista, i, o) {
  const p = lista[i], l = lista.filter(disponible)
  if (l.length) A.lanzar(l, Math.max(0, l.indexOf(p)), o); else avisar(SIN_NADA)
}
function marcar(p) {
  ajustes.favoritas = esFavorita(p.id) ? ajustes.favoritas.filter((x) => x !== p.id) : [p.id, ...ajustes.favoritas]
  if (rec?.id === FAVORITAS) { rec = favoritas(); mandos() }
  if (rec) suras()
  reproductor()
}
const enSuSitio = (f) => { const y = scrollY; f(); scrollTo(0, y) }

const hacer = {
  mezclar() { // cada sura una vez, en orden al azar y con una voz al azar
    const m = new Map()
    recitadores.flatMap((r) => r.pistas).filter(disponible).forEach((p) => m.set(p.sura.n, [...(m.get(p.sura.n) ?? []), p]))
    const l = [...m.values()].map((ps) => ps[Math.floor(Math.random() * ps.length)])
    if (l.length) A.lanzar(l, Math.floor(Math.random() * l.length), { aleatorio: true }); else avisar(SIN_NADA)
  },
  favoritas: () => abrirAlbum(favoritas()),
  abrir: (v) => { const r = personas.find((x) => x[0].persona === v); abrirAlbum(r.find((x) => x.id === ajustes.recitador) ?? r[0]) },
  volver: () => history.back(),
  version: (v) => { rec = recDe(v); ajustes.recitador = v; history.replaceState({ v: 'album', id: v }, ''); enSuSitio(album) },
  filtro: (v) => { filtro = v; document.querySelectorAll('.filtros button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); suras() },
  nobusca: () => { busca = ''; $('input', pantalla).value = ''; $('[data-h=nobusca]').hidden = true; plegarFoto(); suras() },
  tocar: (_, b) => {
    const p = pista(b.closest('[data-id]').dataset.id), l = listaAlbum()
    document.activeElement?.blur?.()
    if (p === A.actual()) return A.play()
    if (!disponible(p)) return avisar('Sin conexión. Esta sura no está descargada.')
    sonar(l, l.indexOf(p), { aleatorio: A.estadoAudio.aleatorio })
  },
  sonar: () => (rec.pistas.includes(A.actual()) ? A.play() : sonar(listaAlbum(), 0)),
  azar: () => { const l = listaAlbum(); sonar(l, Math.floor(Math.random() * l.length), { aleatorio: true }) },
  una: (_, b) => D.bajar([pista(b.closest('[data-id]').dataset.id)]),
  todo: bajarTodo,
  ampliar: () => abrirRepro(rec?.id), plegar: () => history.back(),
  play: A.play, siguiente: A.siguiente, anterior: A.anterior, menos: () => A.saltar(-10000), mas: () => A.saltar(10000),
  aleatorio: A.alAzar, repetir: A.repetir, estrella: () => marcar(A.actual()), esta: () => D.bajar([A.actual()]),
  voces: hojaVoces, luna: hojaLuna,
  voz: (v) => {
    const r = recDe(v), p = r.pistas.find((x) => x.sura === A.actual().sura)
    hoja.close()
    if (!disponible(p)) return avisar(`Sin conexión. Esta sura no está descargada con ${r.nombre}.`)
    sonar(r.pistas, r.pistas.indexOf(p), { aleatorio: A.estadoAudio.aleatorio })
  },
  apagar: (v) => {
    A.apagar(v === 'fin' ? { alAcabar: true } : v ? { hora: Date.now() + v * 60000 } : null); hoja.close()
    if (v) avisar(v === 'fin' ? 'Se parará al acabar esta sura.' : `Se parará en ${v} minutos.`)
  },
  marcar: (v) => { hoja.close(); marcar(pista(v)) },
  bajar1: (v) => { hoja.close(); D.bajar([pista(v)]) },
  borrar1: (v) => { hoja.close(); D.borrar([pista(v)]) },
  si: () => { hoja.close(); confirmar.hacer() }, no: () => hoja.close(),
  color: () => abrirHoja(`<h2>Color</h2><div class="colores en-hoja" role="radiogroup" aria-label="Color">${temas.map(muestra).join('')}</div>`),
  tema: (v) => {
    ajustes.tema = v; ponerTema(v)
    document.querySelectorAll('.color').forEach((b) => b.setAttribute('aria-checked', b.dataset.v === v))
    const o = $('.paso .oro'); if (o) o.replaceWith(o.cloneNode(true)) // el nombre se vuelve a dorar con el color nuevo
    if (!rec) enSuSitio(portada)
  },
  oidos: () => { const o = oidos.find((x) => x.id === ajustes.oidos); abrirHoja(`<h2>Auriculares</h2><div class="en-hoja">${eligeOidos()}${o ? consejos(o) : ''}</div>`) },
  oido: (v) => { ajustes.oidos = v; if (bienvenida.hidden) { hacer.oidos(); if (!rec) enSuSitio(portada) } else paso('oidos') },
  ligero: () => { ajustes.ligero = !ajustes.ligero; enSuSitio(portada); reproductor() },
  paso, empezar: () => { ajustes.listo = true; bienvenida.hidden = true; bienvenida.innerHTML = ''; portada() },
}

// Un toque hace; mantener pulsada una sura abre sus opciones.
let fueLarga = false
document.addEventListener('click', (ev) => {
  if (fueLarga) { fueLarga = false; return }
  const b = ev.target.closest('[data-h]')
  if (b && !b.disabled) hacer[b.dataset.h](b.dataset.v, b)
})
document.addEventListener('pointerdown', () => { fueLarga = false }, true)
pantalla.addEventListener('pointerdown', (ev) => {
  const l = ev.target.closest('.sura .tocar'), { clientX: x, clientY: y } = ev
  if (!l || ev.button) return
  const larga = setTimeout(() => { fueLarga = true; soltar(); navigator.vibrate?.(12); hojaSura(pista(l.closest('[data-id]').dataset.id)) }, 480)
  const mira = (e2) => { if (e2.type !== 'pointermove' || Math.hypot(e2.clientX - x, e2.clientY - y) > 10) soltar() }
  const TRES = ['pointermove', 'pointerup', 'pointercancel']
  const soltar = () => { clearTimeout(larga); TRES.forEach((n) => removeEventListener(n, mira)) }
  TRES.forEach((n) => addEventListener(n, mira))
})
pantalla.addEventListener('contextmenu', (ev) => {
  const l = ev.target.closest('.sura'); if (!l) return
  ev.preventDefault(); if (!hoja.open) hojaSura(pista(l.dataset.id))
})

// ---- Al cambiar algo

let antes = null
A.audio.addEventListener('cambio', () => {
  reproductor(); mandos()
  const p = A.actual()
  if (p?.id === antes) return
  antes = p?.id
  document.querySelectorAll('.sura').forEach((l) => l.classList.toggle('suena', l.dataset.id === p?.id))
  document.querySelectorAll('[data-h=abrir]').forEach((b) => b.classList.toggle('suena', b.dataset.v === p?.rec.persona))
})
D.descargas.addEventListener('cambio', ({ detail: id }) => {
  for (const l of document.querySelectorAll(id ? `.sura[data-id="${CSS.escape(id)}"]` : '.sura')) {
    const p = pista(l.dataset.id), an = $('.anillo', l)
    if (an && aMedias(p)) an.style.setProperty('--p', D.estado.get(p.id).parte.toFixed(3)); else l.lastElementChild.outerHTML = boton(p)
  }
  mandos(); pieDescarga()
})
D.descargas.addEventListener('lleno', () => avisar('No queda sitio en el móvil. Borra descargas y vuelve a intentarlo.'))

// ---- Arranque

ponerTema(ajustes.tema)
history.replaceState(null, '')
history.scrollRestoration = 'manual'
try {
  await Promise.all([cargar(), probarFlac()])
  await D.abrir()
  A.recuperar()
  portada()
  if (!ajustes.listo) paso(iOS && !instalada ? 'instalar' : 'color')
} catch (e) {
  console.error(e)
  pantalla.innerHTML = '<p class="vacia">No se ha podido abrir. Comprueba la conexión y vuelve a entrar.</p>'
}
if ('serviceWorker' in navigator) {
  const habia = !!navigator.serviceWorker.controller
  navigator.serviceWorker.register('sw.js').catch(() => {})
  // Versión nueva: entra sola, salvo que esté sonando o bajando algo. Entonces, la próxima vez que se abra.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (habia && !A.estadoAudio.suena && !ajustes.pendientes.length && !rec && bienvenida.hidden) location.reload()
  })
}
