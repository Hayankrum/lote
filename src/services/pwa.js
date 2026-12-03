import { registerSW } from 'virtual:pwa-register'

let atualizarServiceWorker = null
let atualizacaoDisponivel = false
const ouvintes = new Set()

function notificarOuvintes() {
  for (const ouvinte of ouvintes) ouvinte(atualizacaoDisponivel)
}

export function registrarPwa() {
  atualizarServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      atualizacaoDisponivel = true
      notificarOuvintes()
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
