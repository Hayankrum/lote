const CHAVE = 'nova-tema'

export function temaAtual() {
  return localStorage.getItem(CHAVE) === 'escuro' ? 'escuro' : 'claro'
}

export function aplicarTema() {
  const tema = temaAtual()
  document.documentElement.dataset.tema = tema
  document.documentElement.style.colorScheme = tema === 'escuro' ? 'dark' : 'light'
}

export function definirTema(tema) {
  localStorage.setItem(CHAVE, tema)
  aplicarTema()
}
