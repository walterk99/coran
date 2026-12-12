// La app abre sin conexión. El audio no pasa por aquí: lo guarda js/descargas.js.
// Al publicar, publicar.sh pone la versión: así los móviles saben que hay algo nuevo.
const VERSION = 'f6998a9c52'
const CACHE = 'coran-' + VERSION
const ARCHIVOS = ['./', 'catalogo.json', 'css/app.css', 'manifest.webmanifest', 'iconos/icono-192.png',
  ...['app', 'ajustes', 'audio', 'bienvenida', 'catalogo', 'descargas', 'iconos', 'letras', 'obrero', 'oidos', 'piezas', 'reproductor', 'temas', 'util'].map((n) => `js/${n}.js`),
  ...['alegreya-sans-regular', 'alegreya-sans-medium', 'alegreya-sans-bold'].map((n) => `fonts/${n}.woff2`),
  ...['afasy', 'ajmi', 'baleela', 'basit', 'dosari', 'ghamdi', 'idris', 'kurdi', 'luhaidan', 'maher', 'obaida', 'qatami', 'shatri', 'sobhi', 'sudais'].map((n) => `caras/${n}.jpg`)]

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('coran-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/voz/')) return
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)))
})
