/** Qué ajustar en cada modelo. Los nombres de los ajustes son los de las guías de los AirPods en support.apple.com/es-es. */
const tallo = ['Pausar y cambiar de sura', 'Aprieta el tallo: una vez pausa, dos pasa a la siguiente y tres vuelve atrás.']
const espacial = ['Sonido sin efectos', 'Abre el Centro de control, mantén pulsado el volumen, toca «Audio espacial» y déjalo en «Desactivado». Así oyes la grabación tal como es.']
export const oidos = [
  { id: 'pro3', nombre: 'AirPods Pro 3', nota: 'Con cancelación de ruido', consejos: [
    tallo,
    ['Si recitas a la vez', 'Apaga «Detección de conversación»: al oír tu voz, los AirPods bajan el volumen. Está en el Centro de control, manteniendo pulsado el volumen.'],
    espacial,
    ['Para dormir', 'Pueden pausar solos cuando te duermes: se activa en Ajustes, tocando el nombre de tus AirPods. Si prefieres una hora fija, usa la luna del reproductor.'],
  ] },
  { id: 'airpods3', nombre: 'AirPods 3', nota: 'Tercera generación, A2564 o A2565', consejos: [
    tallo,
    espacial,
    ['Que encajen bien', 'Corrigen el sonido según cómo te quedan en la oreja. Si notas la voz floja, gíralos un poco hasta que asienten.'],
    ['Para dormir', 'Toca la luna del reproductor: se para a los minutos que digas o al acabar la sura.'],
  ] },
  { id: 'otros', nombre: 'Otros auriculares', nota: 'O el altavoz del móvil', consejos: [
    ['Sonido sin efectos', 'Si tu móvil o tus auriculares tienen ecualizador o sonido espacial, apágalo. Así oyes la grabación tal como es.'],
    ['Para dormir', 'Toca la luna del reproductor: se para a los minutos que digas o al acabar la sura.'],
  ] },
]
