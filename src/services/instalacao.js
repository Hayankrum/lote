let eventoInstalacao = null
let instalado = detectarInstalado()
const ouvintes = new Set()

function detectarInstalado() {
  if (typeof window === 'undefined') return false
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true,
  )
}

function estadoAtual() {
  return {
    instalado,
    podeInstalar: Boolean(eventoInstalacao),
    semSuporte: !('onbeforeinstallprompt' in window) && !detectarIos(),
    ios: detectarIos(),
  }
}

function detectarIos() {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream
}

function notificarOuvintes() {
  for (const ouvinte of ouvintes) ouvinte(estadoAtual())
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault()
    eventoInstalacao = evento
    notificarOuvintes()
  })

  window.addEventListener('appinstalled', () => {
    instalado = true
    eventoInstalacao = null
    notificarOuvintes()
  })

  const consultaModoExibicao = window.matchMedia?.('(display-mode: standalone)')
  consultaModoExibicao?.addEventListener?.('change', (evento) => {
    if (!evento.matches) return
    instalado = true
    eventoInstalacao = null
    notificarOuvintes()
  })
}

export function observarInstalacao(ouvinte) {
  ouvintes.add(ouvinte)
  ouvinte(estadoAtual())
  return () => ouvintes.delete(ouvinte)
}

export async function instalarAplicativo() {
  if (!eventoInstalacao) return null
  const evento = eventoInstalacao
  await evento.prompt()
  const escolha = await evento.userChoice
  eventoInstalacao = null
  if (escolha.outcome === 'accepted') instalado = true
  notificarOuvintes()
  return escolha.outcome
}
