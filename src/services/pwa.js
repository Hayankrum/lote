import { registerSW } from 'virtual:pwa-register'

let atualizarServiceWorker = null
let atualizacaoDisponivel = false
let registroMonitorado = null
const ouvintes = new Set()

function notificarOuvintes() {
  for (const ouvinte of ouvintes) ouvinte(atualizacaoDisponivel)
}

function monitorarAtualizacoes(registro) {
  if (!registro || registro === registroMonitorado) return
  registroMonitorado = registro

  const verificar = () => {
    if (!navigator.onLine) return
    registro.update().catch((error) => {
      console.warn('Não foi possível verificar atualizações do app:', error)
    })
  }

  verificar()
  window.setInterval(verificar, 60_000)
  window.addEventListener('focus', verificar)
  window.addEventListener('online', verificar)
}

export function registrarPwa() {
  atualizarServiceWorker = registerSW({
    immediate: true,
    onRegisteredSW(_url, registro) {
      monitorarAtualizacoes(registro)
    },
    onNeedRefresh() {
      atualizacaoDisponivel = true
      notificarOuvintes()
    },
    onRegisterError(error) {
      console.error('Não foi possível registrar o service worker:', error)
    },
  })
}

export function observarAtualizacao(ouvinte) {
  ouvintes.add(ouvinte)
  ouvinte(atualizacaoDisponivel)
  return () => ouvintes.delete(ouvinte)
}

export async function aplicarAtualizacao() {
  if (!atualizacaoDisponivel || !atualizarServiceWorker) return
  await atualizarServiceWorker(true)
}
