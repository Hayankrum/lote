const CHAVE = 'nova-tema'
let observandoPreferenciaSistema = false

export function temaAtual() {
  const salvo = localStorage.getItem(CHAVE)
  return ['claro', 'escuro', 'sistema'].includes(salvo) ? salvo : 'claro'
}

function aplicarTemaResolvido() {
  const preferencia = temaAtual()
  const tema = preferencia === 'sistema'
    ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro')
    : preferencia
  document.documentElement.dataset.tema = tema
  document.documentElement.style.colorScheme = tema === 'escuro' ? 'dark' : 'light'
}

export function aplicarTema() {
  aplicarTemaResolvido()
  if (observandoPreferenciaSistema || !window.matchMedia) return

  const consulta = window.matchMedia('(prefers-color-scheme: dark)')
  const atualizarTemaSistema = () => {
    if (temaAtual() === 'sistema') aplicarTemaResolvido()
  }
  if (consulta.addEventListener) consulta.addEventListener('change', atualizarTemaSistema)
  else consulta.addListener(atualizarTemaSistema)
  observandoPreferenciaSistema = true
}

export function definirTema(tema) {
  if (!['claro', 'escuro', 'sistema'].includes(tema)) {
    throw new Error('Tema inválido.')
  }
  localStorage.setItem(CHAVE, tema)
  aplicarTema()
}
