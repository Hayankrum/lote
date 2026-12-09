import { registerSW } from 'virtual:pwa-register'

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
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') verificar()
  })
}

export function registrarPwa() {
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registro) {
      monitorarAtualizacoes(registro)
    },
    // Com autoUpdate o novo service worker já assume o controle sozinho.
    // Avisamos o usuário para ele recarregar quando for conveniente.
    onNeedReload() {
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
  if (!atualizacaoDisponivel) return
  // O service worker novo já está ativo e servindo os arquivos atuais;
  // recarregar carrega a versão nova do app.
  window.location.reload()
}

// Verificação manual, usada pelo botão em Ajustes.
export async function verificarAtualizacao() {
  if (!navigator.onLine) {
    throw new Error('Você está offline. Conecte-se para verificar atualizações.')
  }

  let registro = registroMonitorado
  if (!registro && navigator.serviceWorker) {
    registro = await navigator.serviceWorker.getRegistration()
    if (registro) monitorarAtualizacoes(registro)
  }
  if (!registro) {
    throw new Error('Este navegador não oferece atualização do app.')
  }

  await registro.update()
  return Boolean(registro.installing || registro.waiting) || atualizacaoDisponivel
}
