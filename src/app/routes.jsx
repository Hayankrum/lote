import { useEffect, useState } from 'react'
import AgendaPage from '../pages/AgendaPage'
import EditorPage from '../pages/EditorPage'
import HomePage from '../pages/HomePage'
import LoginPage from '../pages/LoginPage'
import PlansPage from '../pages/PlansPage'
import SettingsPage from '../pages/SettingsPage'
import TrashPage from '../pages/TrashPage'
import Workspace from '../pages/Workspace'
import DiaPage from '../pages/DiaPage'
import ProgressPage from '../pages/ProgressPage'
import { ehChaveDia } from '../lib/datas'

export const CAMINHOS = {
  entrar: '/entrar',
  inicio: '/',
  pagina: '/pagina',
  dia: '/dia',
  agenda: '/agenda',
  progresso: '/progresso',
  lixeira: '/lixeira',
  planos: '/planos',
  configuracoes: '/configuracoes',
}

export function caminhoPagina(id) {
  return `${CAMINHOS.pagina}/${encodeURIComponent(id)}`
}

export function caminhoDia(dia) {
  return `${CAMINHOS.dia}/${dia}`
}

export function diaDaRota(rota) {
  const resultado = rota.match(/^\/dia\/(\d{4}-\d{2}-\d{2})$/)
  return resultado && ehChaveDia(resultado[1]) ? resultado[1] : null
}

export function idDaPaginaNaRota(rota) {
  const resultado = rota.match(/^\/pagina\/([^/]+)$/)
  return resultado ? decodeURIComponent(resultado[1]) : null
}

export const ROTAS = {
  [CAMINHOS.entrar]: { pagina: LoginPage },
  [CAMINHOS.inicio]: { pagina: Workspace },
}

export const ROTAS_APP = {
  [CAMINHOS.inicio]: { pagina: HomePage },
  [CAMINHOS.pagina]: { pagina: EditorPage },
  [CAMINHOS.dia]: { pagina: DiaPage },
  [CAMINHOS.agenda]: { pagina: AgendaPage },
  [CAMINHOS.progresso]: { pagina: ProgressPage },
  [CAMINHOS.lixeira]: { pagina: TrashPage },
  [CAMINHOS.planos]: { pagina: PlansPage },
  [CAMINHOS.configuracoes]: { pagina: SettingsPage },
}

const EVENTO_ROTA = 'rota:alterada'

function normalizar(destino) {
  const [caminho, ...busca] = destino.split('?')
  const base = caminho.replace(/\/+$/, '') || '/'
  return `${base}${busca.length ? `?${busca.join('?')}` : ''}`
}

export function caminhoAtual() {
  const caminho = window.location.pathname.replace(/\/+$/, '') || '/'
  if (idDaPaginaNaRota(caminho)) return caminho
  if (diaDaRota(caminho)) return caminho
  return caminho !== CAMINHOS.dia && (Object.hasOwn(ROTAS_APP, caminho) || Object.hasOwn(ROTAS, caminho))
    ? caminho
    : CAMINHOS.inicio
}

// Router mínimo baseado na History API, sem dependências.
export function navegar(destino, { substituir = false } = {}) {
  const alvo = normalizar(destino)
  if (`${window.location.pathname}${window.location.search}` === alvo) return
  window.history[substituir ? 'replaceState' : 'pushState']({}, '', alvo)
  window.dispatchEvent(new Event(EVENTO_ROTA))
}

export function useRota() {
  const [rota, setRota] = useState(caminhoAtual)

  useEffect(() => {
    const atualizar = () => {
      setRota(caminhoAtual())
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      })
    }
    window.addEventListener('popstate', atualizar)
    window.addEventListener(EVENTO_ROTA, atualizar)
    return () => {
      window.removeEventListener('popstate', atualizar)
      window.removeEventListener(EVENTO_ROTA, atualizar)
    }
  }, [])

  return [rota, navegar]
}
