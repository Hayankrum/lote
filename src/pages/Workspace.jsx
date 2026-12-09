import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { alternarFavorito, criarPagina, moverParaLixeira } from '../data/repo'
import { CAMINHOS, ROTAS_APP, caminhoDia, caminhoPagina, diaDaRota, idDaPaginaNaRota, useRota } from '../app/routes.jsx'
import { useBilling } from '../hooks/useBilling'
import { useSync } from '../hooks/useSync'
import { definirTema, temaAtual } from '../services/tema'
import { chaveDia, rotuloDia } from '../lib/datas'
import { iconeDaPagina, tipoDaPagina } from '../lib/tipos'
import {
  IconeAgenda,
  IconeBusca,
  IconeEstrela,
  IconeInicio,
  IconeLixeira,
  IconeMais,
  IconeMenu,
  IconeProgresso,
} from '../components/Icones'
import ConfirmDialog from '../components/ConfirmDialog'
import InformePopup from '../components/InformePopup'
import SearchModal from '../components/SearchModal'
import CreateNoteModal from '../components/CreateNoteModal'
import Sidebar from '../components/Sidebar'
import AgendaPage from './AgendaPage'
import EditorPage from './EditorPage'
import HomePage from './HomePage'
import PlansPage from './PlansPage'
import SettingsPage from './SettingsPage'
import TrashPage from './TrashPage'
import { observarAtualizacao, aplicarAtualizacao } from '../services/pwa'
import ConquistaOverlay from '../components/ConquistaOverlay'
import { diaDaPagina } from '../lib/datas'

const MARCOS_SEQUENCIA = [3, 7, 30, 100]

// Mantém a fila de informes sem repetir o mesmo aviso enquanto ele estiver aberto.
function adicionarInforme(atuais, novo) {
  return atuais.some((item) => item.chave === novo.chave) ? atuais : [...atuais, novo]
}

function sequenciaAtiva(paginas, hoje = chaveDia()) {
  const ativas = paginas.filter((pagina) => !pagina.lixeira)
  const porId = new Map(ativas.map((pagina) => [pagina.id, pagina]))
  const diasAtivos = new Set(ativas.map((pagina) => diaDaPagina(pagina, porId)).filter(Boolean))
  const [ano, mes, dia] = hoje.split('-').map(Number)
  let deslocamento = diasAtivos.has(hoje) ? 0 : 1
  let total = 0

  while (true) {
    const data = new Date(ano, mes - 1, dia - deslocamento)
    const chave = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
    if (!diasAtivos.has(chave)) return total
    total += 1
    deslocamento += 1
  }
}

export default function Workspace({ session, onLogout }) {
  const TITULOS = {
    [CAMINHOS.inicio]: 'Início',
    [CAMINHOS.dia]: 'Histórico',
    [CAMINHOS.agenda]: 'Agenda',
    [CAMINHOS.progresso]: 'Progresso',
    [CAMINHOS.lixeira]: 'Lixeira',
    [CAMINHOS.planos]: 'Planos',
    [CAMINHOS.configuracoes]: 'Ajustes',
  }
  const [rota, navegar] = useRota()
  const [sidebarAberta, setSidebarAberta] = useState(
    () => window.innerWidth > 860 && localStorage.getItem('nova-sidebar') !== 'fechada'
  )
  const [agendaReset, setAgendaReset] = useState(0)
  const [buscaAberta, setBuscaAberta] = useState(false)
  const [notaEmCriacao, setNotaEmCriacao] = useState(null)
  const [aviso, setAviso] = useState('')
  const [informes, setInformes] = useState([])
  const [movendoLixeira, setMovendoLixeira] = useState(false)
  const [tema, setTema] = useState(temaAtual)
  const [atualizacaoDisponivel, setAtualizacaoDisponivel] = useState(false)
  const [aplicandoAtualizacao, setAplicandoAtualizacao] = useState(false)
  const [conquistas, setConquistas] = useState([])
  const [previaConquista, setPreviaConquista] = useState(false)
  const [tecladoAberto, setTecladoAberto] = useState(false)
  const avisoTimer = useRef(null)
  const atividadeAnteriorRef = useRef(null)
  const marcosVerificadosRef = useRef(new Set())
  const informesVistosRef = useRef(new Set())

  const { billing, carregando, erro, atualizar } = useBilling()
  useSync()
  const atividadeLocal = useLiveQuery(
    () => db.transaction('r', db.paginas, db.outbox, async () => ({
      paginas: await db.paginas.toArray(),
      pendentes: await db.outbox.count(),
    })),
    []
  )

  useEffect(() => observarAtualizacao(setAtualizacaoDisponivel), [])

  // No celular, esconde a barra inferior enquanto o teclado está aberto.
  // A viewport visual confirma o teclado, mas o foco já esconde a barra na hora
  // para ela não piscar enquanto o teclado termina de abrir.
  useEffect(() => {
    let alturaBase = window.innerHeight
    let focoRecente = 0
    let confirmacao = null
    const viewportVisual = window.visualViewport

    function ehEditavel(elemento) {
      if (!elemento) return false
      const tag = elemento.tagName
      if (tag === 'INPUT') {
        const tipo = (elemento.type || 'text').toLowerCase()
        return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'color', 'range', 'image'].includes(tipo)
      }
      return tag === 'TEXTAREA' || tag === 'SELECT' || elemento.isContentEditable
    }

    function atualizar() {
      const alturaVisivel = viewportVisual ? viewportVisual.height : window.innerHeight
      const reducao = Math.max(
        alturaBase - alturaVisivel,
        alturaBase - window.innerHeight
      )

      if (!ehEditavel(document.activeElement)) {
        setTecladoAberto(false)
        // Sem campo ativo, a tela cheia indica teclado fechado: atualiza a base.
        if (reducao < 80) alturaBase = window.innerHeight
        return
      }

      if (reducao > 120) {
        setTecladoAberto(true)
      } else if (Date.now() - focoRecente > 600) {
        // Já passou tempo suficiente: se a tela não encolheu, não há teclado.
        setTecladoAberto(false)
      }
    }

    function aoFocar(evento) {
      if (!ehEditavel(evento.target)) return
      focoRecente = Date.now()
      setTecladoAberto(true)
      window.clearTimeout(confirmacao)
      confirmacao = window.setTimeout(atualizar, 600)
    }

    function aoDesfocar(evento) {
      if (!ehEditavel(evento.target)) return
      focoRecente = 0
      window.clearTimeout(confirmacao)
      // Espera o próximo campo receber o foco antes de decidir.
      confirmacao = window.setTimeout(atualizar, 0)
    }

    function aoRedimensionar() {
      atualizar()
    }

    document.addEventListener('focusin', aoFocar)
    document.addEventListener('focusout', aoDesfocar)
    window.addEventListener('resize', aoRedimensionar)
    window.addEventListener('orientationchange', aoRedimensionar)
    viewportVisual?.addEventListener('resize', aoRedimensionar)
    atualizar()

    return () => {
      window.clearTimeout(confirmacao)
      document.removeEventListener('focusin', aoFocar)
      document.removeEventListener('focusout', aoDesfocar)
      window.removeEventListener('resize', aoRedimensionar)
      window.removeEventListener('orientationchange', aoRedimensionar)
      viewportVisual?.removeEventListener('resize', aoRedimensionar)
    }
  }, [rota])

  // Informes da plataforma aparecem em fila, um pop-up por vez.
  useEffect(() => {
    if (!atualizacaoDisponivel || informesVistosRef.current.has('atualizacao')) return
    informesVistosRef.current.add('atualizacao')
    setInformes((atuais) => adicionarInforme(atuais, {
      chave: 'atualizacao',
      tipo: 'atualizacao',
      titulo: 'Atualização disponível',
      mensagem: 'Uma nova versão da plataforma está pronta. Atualize agora para usar os recursos mais recentes.',
    }))
  }, [atualizacaoDisponivel])

  useEffect(() => {
    if (!billing || billing.assinatura?.planoEfetivo !== 'free') return
    const chave = 'informe-plano-gratis-50'
    if (localStorage.getItem(chave)) return
    localStorage.setItem(chave, 'visto')
    // O aviso de novidade entra na fila fora do ciclo síncrono do efeito.
    queueMicrotask(() => {
      setInformes((atuais) => adicionarInforme(atuais, {
        chave,
        tipo: 'novidade',
        titulo: 'Plano Grátis com 50 páginas',
        mensagem: 'Agora o plano Grátis permite até 50 páginas ativas. Organize mais projetos sem pagar nada.',
      }))
    })
  }, [billing])

  useEffect(() => {
    if (!atividadeLocal) return
    const anterior = atividadeAnteriorRef.current
    atividadeAnteriorRef.current = atividadeLocal
    if (!anterior || atividadeLocal.pendentes <= anterior.pendentes) return

    const sequenciaAnterior = sequenciaAtiva(anterior.paginas)
    const sequenciaAtual = sequenciaAtiva(atividadeLocal.paginas)
    for (const marco of MARCOS_SEQUENCIA) {
      if (
        sequenciaAnterior >= marco ||
        sequenciaAtual < marco ||
        marcosVerificadosRef.current.has(marco)
      ) continue

      marcosVerificadosRef.current.add(marco)
      const chave = `conquista-sequencia-${marco}`
      db.meta.get(chave).then(async (conquista) => {
        if (conquista) return
        await db.meta.put({ chave, valor: Date.now() })
        setConquistas((atuais) => [...atuais, marco])
      }).catch((error) => {
        marcosVerificadosRef.current.delete(marco)
        console.error('Não foi possível registrar a conquista de sequência:', error)
      })
    }
  }, [atividadeLocal])

  async function atualizarApp() {
    setAplicandoAtualizacao(true)
    try {
      await aplicarAtualizacao()
    } catch (error) {
      console.error('Falha ao aplicar a atualização do app:', error)
      setAplicandoAtualizacao(false)
    }
  }

  const idPagina = idDaPaginaNaRota(rota)
  const idDoEditor = idPagina
  const diaNaRota = diaDaRota(rota)
  const diaHoje = chaveDia()
  const diaSelecionado = diaNaRota ?? diaHoje
  const rotaAtiva = idPagina
    ? CAMINHOS.pagina
    : diaNaRota
      ? CAMINHOS.dia
      : Object.hasOwn(ROTAS_APP, rota) ? rota : CAMINHOS.inicio
  const limite = billing?.limites?.paginas ?? null

  const trilha = useLiveQuery(async () => {
    if (!idPagina) return []
    const cadeia = []
    let atual = await db.paginas.get(idPagina)
    while (atual) {
      cadeia.unshift(atual)
      atual = atual.parentId ? await db.paginas.get(atual.parentId) : null
    }
    return cadeia
  }, [idPagina])

  // Ao voltar do checkout, abre Planos e atualiza o status após o webhook.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('checkout')) return undefined
    navegar(`${CAMINHOS.planos}${window.location.search}`)
    const timer = window.setTimeout(atualizar, 2500)
    return () => window.clearTimeout(timer)
  }, [navegar, atualizar])

  function avisar(mensagem) {
    setAviso(mensagem)
    window.clearTimeout(avisoTimer.current)
    avisoTimer.current = window.setTimeout(() => setAviso(''), 4000)
  }

  useEffect(() => () => window.clearTimeout(avisoTimer.current), [])

  function alternarSidebar() {
    setSidebarAberta((atual) => {
      const proximo = !atual
      localStorage.setItem('nova-sidebar', proximo ? 'aberta' : 'fechada')
      return proximo
    })
  }

  function fecharSidebarNaNavegacao() {
    if (window.matchMedia('(max-width: 860px)').matches) {
      setSidebarAberta(false)
      localStorage.setItem('nova-sidebar', 'fechada')
    }
  }

  function fecharSidebar() {
    setSidebarAberta(false)
    localStorage.setItem('nova-sidebar', 'fechada')
  }

  function abrirAgenda() {
    setAgendaReset((atual) => atual + 1)
    navegar(CAMINHOS.agenda)
  }

  function limiteAtingido() {
    if (limite == null) return false
    const ativas = atividadeLocal?.paginas?.filter((pagina) => !pagina.lixeira).length ?? 0
    return ativas >= limite
  }

  function informarLimiteDoPlano() {
    setNotaEmCriacao(null)
    setInformes((atuais) => adicionarInforme(atuais, {
      chave: `limite-${limite}`,
      tipo: 'limite',
      titulo: 'Limite do plano Grátis',
      mensagem: `Você chegou ao limite de ${limite} páginas ativas do plano Grátis. Assine o Pro para criar páginas ilimitadas.`,
    }))
  }

  async function novaPagina(parentId = '') {
    try {
      if (parentId && !(await db.paginas.get(parentId))) {
        throw new Error('A página onde esta nota seria criada não foi encontrada.')
      }
      if (limiteAtingido()) {
        informarLimiteDoPlano()
        return
      }
      setNotaEmCriacao({ parentId })
    } catch (error) {
      avisar(error.message)
    }
  }

  async function salvarNovaPagina(dados) {
    const { parentId } = notaEmCriacao
    try {
      const id = await criarPagina({
        ...dados,
        parentId,
        limite,
      })
      setNotaEmCriacao(null)
      fecharSidebarNaNavegacao()
      navegar(caminhoPagina(id))
    } catch (error) {
      if (error?.message?.includes('limite de páginas')) {
        informarLimiteDoPlano()
        return
      }
      throw error
    }
  }

  const propsPorPagina = {
    [HomePage]: {
      dia: diaHoje,
      onAbrirPagina: (id) => navegar(caminhoPagina(id)),
      onNovaPagina: () => novaPagina(),
    },
    [ROTAS_APP[CAMINHOS.dia].pagina]: {
      dia: diaSelecionado,
      onAbrirPagina: (id) => navegar(caminhoPagina(id)),
      onIrInicio: () => navegar(CAMINHOS.inicio),
    },
    [EditorPage]: {
      id: idDoEditor,
      onAviso: avisar,
    },
    [AgendaPage]: {
      onAbrirPagina: (id) => navegar(caminhoPagina(id)),
      onNovaPagina: () => novaPagina(),
    },
    [ROTAS_APP[CAMINHOS.progresso].pagina]: {
      dia: diaHoje,
      onAbrirDia: (dia) => {
        navegar(caminhoDia(dia))
      },
    },
    [TrashPage]: {},
    [PlansPage]: {
      billing,
      carregando,
      erro,
      onAtualizar: atualizar,
    },
    [SettingsPage]: {
      session,
      onLogout,
      tema,
      onTema: atualizarTema,
      atualizacaoDisponivel,
      onAtualizarApp: atualizarApp,
    },
  }

  useEffect(() => {
    function aoTeclar(evento) {
      const mod = evento.metaKey || evento.ctrlKey
      if (mod && evento.key.toLowerCase() === 'k') {
        evento.preventDefault()
        setBuscaAberta((v) => !v)
      } else if (mod && evento.key === '\\') {
        evento.preventDefault()
        alternarSidebar()
      } else if (evento.key === 'Escape') {
        setBuscaAberta(false)
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [])

  function atualizarTema(preferencia) {
    definirTema(preferencia)
    setTema(preferencia)
  }

  const paginaAtual = trilha?.[trilha.length - 1]
  const informe = informes[0] ?? null

  function fecharInforme() {
    setInformes((atuais) => atuais.slice(1))
  }

  const acaoDoInforme = informe?.tipo === 'atualizacao'
    ? {
        rotulo: aplicandoAtualizacao ? 'Atualizando...' : 'Atualizar agora',
        desabilitado: aplicandoAtualizacao,
        onClick: atualizarApp,
      }
    : informe?.tipo === 'limite'
      ? {
          rotulo: 'Ver planos',
          onClick: () => {
            fecharInforme()
            navegar(CAMINHOS.planos)
          },
        }
      : null

  return (
    <div className={`workspace ${sidebarAberta ? 'sidebar-aberta' : 'sidebar-fecha'}${tecladoAberto ? ' teclado-aberto' : ''}`}>
      <Sidebar
        rota={rota}
        navegar={navegar}
        session={session}
        onNovaPagina={novaPagina}
        onBusca={() => setBuscaAberta(true)}
        onFechar={fecharSidebarNaNavegacao}
        onAviso={avisar}
        onAbrirAgenda={abrirAgenda}
      />
      <div className="sidebar-backdrop" onClick={fecharSidebar} />

      <nav className="mobile-nav" aria-label="Navegação rápida">
        <button
          type="button"
          className="mobile-nav-destaque"
          aria-label="Alternar barra lateral"
          title="Alternar barra lateral"
          onClick={alternarSidebar}
        >
          <IconeMenu />
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${rotaAtiva === CAMINHOS.inicio ? 'is-ativo' : ''}`}
          aria-current={rotaAtiva === CAMINHOS.inicio ? 'page' : undefined}
          onClick={() => navegar(CAMINHOS.inicio)}
        >
          <IconeInicio />
          <span>Início</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${rotaAtiva === CAMINHOS.agenda ? 'is-ativo' : ''}`}
          aria-current={rotaAtiva === CAMINHOS.agenda ? 'page' : undefined}
          onClick={abrirAgenda}
        >
          <IconeAgenda />
          <span>Agenda</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${rotaAtiva === CAMINHOS.progresso ? 'is-ativo' : ''}`}
          aria-current={rotaAtiva === CAMINHOS.progresso ? 'page' : undefined}
          onClick={() => navegar(CAMINHOS.progresso)}
        >
          <IconeProgresso />
          <span>Progresso</span>
        </button>
        <button
          type="button"
          className="mobile-nav-destaque"
          aria-label="Criar nova página"
          title="Criar nova página"
          onClick={() => novaPagina()}
        >
          <IconeMais />
        </button>
      </nav>

      <div className="workspace-main">
        <header className="topbar">
          <button type="button" className="icon-btn" title="Alternar barra lateral (Ctrl+\)" aria-label="Alternar barra lateral" onClick={alternarSidebar}>
            <IconeMenu />
          </button>

          <nav className="breadcrumb" aria-label="Trilha de navegação">
            {rotaAtiva === CAMINHOS.pagina && trilha?.length ? (
              trilha.map((pagina, i) => (
                <span className="crumb" key={pagina.id}>
                  {i > 0 && <span className="crumb-sep" aria-hidden="true">/</span>}
                  <button type="button" className={`crumb-btn ${i === trilha.length - 1 ? 'is-atual' : ''}`} onClick={() => navegar(caminhoPagina(pagina.id))}>
                    {(pagina.icone || tipoDaPagina(pagina) !== 'nota') && (
                      <span className="crumb-icone">{iconeDaPagina(pagina)}</span>
                    )}
                    <span className="crumb-texto">{pagina.titulo || 'Sem título'}</span>
                  </button>
                </span>
              ))
            ) : rotaAtiva === CAMINHOS.dia ? (
              <span className="crumb">
                <button type="button" className="crumb-btn is-atual" onClick={() => navegar(caminhoDia(diaSelecionado))}>
                  {rotuloDia(diaSelecionado)}
                </button>
              </span>
            ) : (
              <span className="crumb">
                <button type="button" className="crumb-btn is-atual" onClick={() => navegar(CAMINHOS.inicio)}>
                  {TITULOS[rotaAtiva] ?? 'Início'}
                </button>
              </span>
            )}
          </nav>

          <div className="topbar-acoes">
            {rotaAtiva === CAMINHOS.pagina && paginaAtual && (
              <button
                type="button"
                className="icon-btn"
                title={paginaAtual.favorita ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                aria-pressed={Boolean(paginaAtual.favorita)}
                onClick={() => alternarFavorito(paginaAtual).catch((e) => avisar(e.message))}
              >
                <IconeEstrela preenchida={paginaAtual.favorita} />
              </button>
            )}
            {rotaAtiva === CAMINHOS.pagina && paginaAtual && (
              <button
                type="button"
                className="icon-btn"
                title="Mover para a lixeira"
                aria-label="Mover para a lixeira"
                onClick={() => setMovendoLixeira(true)}
              >
                <IconeLixeira />
              </button>
            )}
            <button type="button" className="icon-btn" title="Buscar (Ctrl+K)" aria-label="Buscar" onClick={() => setBuscaAberta(true)}>
              <IconeBusca />
            </button>
          </div>
        </header>

        <main className="conteudo">
          {(() => {
            const entradaAtual = Object.entries(ROTAS_APP).find(([caminho]) => rotaAtiva === caminho)
            if (!entradaAtual) return null
            const [, { pagina: Tela }] = entradaAtual
            const chaveTela = rotaAtiva === CAMINHOS.pagina
              ? idDoEditor
              : rotaAtiva === CAMINHOS.agenda
                ? `${rotaAtiva}:${agendaReset}`
                : rotaAtiva
            return <Tela key={chaveTela} {...propsPorPagina[Tela]} />
          })()}
        </main>
      </div>

      <SearchModal
        key={buscaAberta ? 'busca-aberta' : 'busca-fechada'}
        aberto={buscaAberta}
        onFechar={() => setBuscaAberta(false)}
        onAbrirPagina={(id) => {
          setBuscaAberta(false)
          navegar(caminhoPagina(id))
        }}
      />

      {notaEmCriacao && (
        <CreateNoteModal
          diaInicial={notaEmCriacao.dia}
          onFechar={() => setNotaEmCriacao(null)}
          onConfirmar={salvarNovaPagina}
        />
      )}

      <ConfirmDialog
        aberto={movendoLixeira}
        titulo="Mover para a lixeira?"
        mensagem={`"${paginaAtual?.titulo || 'Sem título'}" e suas subpáginas serão movidas para a lixeira. Você pode restaurar depois na página Lixeira.`}
        rotuloConfirmar="Mover para a lixeira"
        onConfirmar={() => {
          setMovendoLixeira(false)
          const alvo = paginaAtual
          if (!alvo) return
          moverParaLixeira(alvo.id)
            .then(() => navegar(CAMINHOS.inicio))
            .catch((e) => avisar(e.message))
        }}
        onCancelar={() => setMovendoLixeira(false)}
      />

      <InformePopup informe={informe} acao={acaoDoInforme} onFechar={fecharInforme} />

      {aviso && (
        <div className="toast" role="status">
          {aviso}
        </div>
      )}
      {(previaConquista || conquistas.length > 0) && (
        <ConquistaOverlay
          dias={previaConquista ? 7 : conquistas[0]}
          previa={previaConquista}
          onFechar={() => {
            if (previaConquista) {
              setPreviaConquista(false)
            } else {
              setConquistas((atuais) => atuais.slice(1))
            }
          }}
        />
      )}
    </div>
  )
}
