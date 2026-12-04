import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { alternarFavorito, moverParaLixeira } from '../data/repo'
import { CAMINHOS, caminhoDia, caminhoPagina, diaDaRota, idDaPaginaNaRota } from '../app/routes.jsx'
import { diaDaPagina, rotuloDia } from '../lib/datas'
import { iconeDaPagina, tipoDaPagina } from '../lib/tipos'
import {
  IconeAjustes,
  IconeAgenda,
  IconeChevron,
  IconeInicio,
  IconeLixeira,
  IconeMais,
  IconePlano,
  IconeProgresso,
} from './Icones'

function ordenar(lista) {
  return [...lista].sort((a, b) => a.criadaEm - b.criadaEm)
}

function ItemArvore({ pagina, nivel, expandidas, alternar, rota, navegar, onNovaPagina, onAviso, onFechar }) {
  const filhas = useLiveQuery(() => db.paginas.where('parentId').equals(pagina.id).toArray(), [pagina.id])
  const [menuAberto, setMenuAberto] = useState(false)
  const [posicao, setPosicao] = useState(null)
  const menuRef = useRef(null)

  const ativa = rota === caminhoPagina(pagina.id)
  const filhasAtivas = ordenar((filhas ?? []).filter((f) => !f.lixeira))
  const temFilhas = filhasAtivas.length > 0
  const aberta = expandidas.has(pagina.id)

  useEffect(() => {
    if (!menuAberto) return undefined
    function fora(evento) {
      if (!menuRef.current?.contains(evento.target)) setMenuAberto(false)
    }
    document.addEventListener('mousedown', fora)
    return () => document.removeEventListener('mousedown', fora)
  }, [menuAberto])

  async function executar(acao) {
    setMenuAberto(false)
    try {
      await acao()
    } catch (error) {
      onAviso?.(error.message)
    }
  }

  // Abre o menu próximo ao botão, evitando sair da tela.
  function abrirMenu(evento) {
    const retangulo = evento.currentTarget.getBoundingClientRect()
    const abreCima = retangulo.bottom + 96 > window.innerHeight
    setPosicao({
      top: abreCima ? retangulo.top - 92 : retangulo.bottom + 4,
      left: Math.max(8, Math.min(retangulo.left, window.innerWidth - 224)),
    })
    setMenuAberto(true)
  }

  return (
    <div className="tree-grupo">
      <div className={`tree-item ${ativa ? 'is-ativa' : ''}`} style={{ paddingLeft: `${6 + nivel * 14}px` }}>
        <button
          type="button"
          className={`tree-chevron ${temFilhas ? '' : 'is-vazio'}`}
          aria-label={aberta ? 'Recolher' : 'Expandir'}
          aria-expanded={temFilhas ? aberta : undefined}
          onClick={() => temFilhas && alternar(pagina.id)}
        >
          {temFilhas && <IconeChevron aberto={aberta} />}
        </button>

        <button
          type="button"
          className="tree-rotulo"
          onClick={() => {
            navegar(caminhoPagina(pagina.id))
            onFechar?.()
          }}
        >
          {(pagina.icone || tipoDaPagina(pagina) !== 'nota') && (
            <span className="tree-icone">{iconeDaPagina(pagina)}</span>
          )}
          <span className="tree-titulo">{pagina.titulo || 'Sem título'}</span>
        </button>

        <span className="tree-acoes">
          <button
            type="button"
            className="mini-btn"
            title="Nova subpágina"
            onClick={() => {
              alternar(pagina.id)
              onNovaPagina(pagina.id)
            }}
          >
            <IconeMais />
          </button>
          <button type="button" className="mini-btn" title="Mais ações" aria-expanded={menuAberto} onClick={abrirMenu}>
            ⋯
          </button>
        </span>

        {menuAberto && posicao && (
          <div className="tree-menu" role="menu" ref={menuRef} style={{ top: posicao.top, left: posicao.left }}>
            <button
              type="button"
              role="menuitem"
              onClick={() => executar(() => alternarFavorito(pagina))}
            >
              {pagina.favorita ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            </button>
            <button
              type="button"
              role="menuitem"
              className="is-perigo"
              onClick={() => executar(() => moverParaLixeira(pagina.id))}
            >
              Mover para a lixeira
            </button>
          </div>
        )}
      </div>

      {aberta &&
        filhasAtivas.map((filha) => (
          <ItemArvore
            key={filha.id}
            pagina={filha}
            nivel={nivel + 1}
            expandidas={expandidas}
            alternar={alternar}
            rota={rota}
            navegar={navegar}
            onNovaPagina={onNovaPagina}
            onAviso={onAviso}
            onFechar={onFechar}
          />
        ))}
    </div>
  )
}

export default function Sidebar({ rota, navegar, session, onNovaPagina, onBusca, onFechar, onAviso, onAbrirAgenda }) {
  const paginas = useLiveQuery(() => db.paginas.toArray(), [])
  const [expandidas, setExpandidas] = useState(() => new Set())

  const idRota = idDaPaginaNaRota(rota)
  const diaRota = diaDaRota(rota)

  // Abre automaticamente os ancestrais da página aberta.
  useEffect(() => {
    if (!idRota) return undefined
    let ativo = true
    ;(async () => {
      const caminho = []
      let atual = await db.paginas.get(idRota)
      while (ativo && atual?.parentId) {
        caminho.push(atual.parentId)
        atual = await db.paginas.get(atual.parentId)
      }
      if (ativo && caminho.length) {
        setExpandidas((anterior) => new Set([...anterior, ...caminho]))
      }
    })()
    return () => {
      ativo = false
    }
  }, [idRota])

  function alternar(id) {
    setExpandidas((anterior) => {
      const novo = new Set(anterior)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })
  }

  const paginasAtivas = (paginas ?? []).filter((pagina) => !pagina.lixeira)
  const paginasPorId = new Map(paginasAtivas.map((pagina) => [pagina.id, pagina]))
  const favoritasAtivas = ordenar(paginasAtivas.filter((pagina) => pagina.favorita))
  const diasPorPagina = new Map(paginasAtivas.map((pagina) => [pagina.id, diaDaPagina(pagina, paginasPorId)]))
  const diasHistorico = [...new Set(diasPorPagina.values())].filter(Boolean).sort().reverse()

  const itensInfra = [
    { caminho: CAMINHOS.inicio, rotulo: 'Início', icone: <IconeInicio /> },
    { caminho: CAMINHOS.agenda, rotulo: 'Agenda', icone: <IconeAgenda /> },
    { caminho: CAMINHOS.progresso, rotulo: 'Progresso', icone: <IconeProgresso /> },
    { caminho: CAMINHOS.lixeira, rotulo: 'Lixeira', icone: <IconeLixeira /> },
    { caminho: CAMINHOS.planos, rotulo: 'Planos', icone: <IconePlano /> },
    { caminho: CAMINHOS.configuracoes, rotulo: 'Ajustes', icone: <IconeAjustes /> },
  ]

  return (
    <aside className="sidebar" aria-label="Navegação">
      <div className="sidebar-topo">
        <button type="button" className="workspace-btn" onClick={() => {
          navegar(CAMINHOS.inicio)
          onFechar?.()
        }}>
          <span className="workspace-logo" aria-hidden="true">N</span>
          <span className="workspace-nome">Nova</span>
        </button>
      </div>

      <div className="sidebar-acoes">
        <button type="button" className="sidebar-btn" onClick={onBusca}>
          <span className="sidebar-btn-icone" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.6-3.6" />
            </svg>
          </span>
          Buscar
          <kbd>Ctrl K</kbd>
        </button>
        <button type="button" className="sidebar-btn" onClick={() => onNovaPagina()}>
          <span className="sidebar-btn-icone" aria-hidden="true">
            <IconeMais />
          </span>
          Nova página
        </button>
      </div>

      <nav className="sidebar-scroll">
        <section className="sidebar-secao">
          <h2 className="sidebar-titulo">Histórico</h2>
          {diasHistorico.length === 0 && <p className="sidebar-vazio">Nenhum dia registrado ainda.</p>}
          {diasHistorico.map((dia) => {
            const idDia = `historico:${dia}`
            const paginasDoDia = paginasAtivas.filter((pagina) => diasPorPagina.get(pagina.id) === dia)
            const raizesDoDia = paginasDoDia.filter((pagina) => {
              const pai = paginasPorId.get(pagina.parentId)
              return !pagina.parentId || diasPorPagina.get(pai?.id) !== dia
            })
            const aberta = expandidas.has(idDia)
            return (
              <div className="tree-grupo" key={dia}>
                <div className={`tree-item ${diaRota === dia ? 'is-ativa' : ''}`}>
                  <button
                    type="button"
                    className="tree-chevron"
                    aria-label={aberta ? 'Recolher dia' : 'Expandir dia'}
                    aria-expanded={aberta}
                    onClick={() => alternar(idDia)}
                  >
                    <IconeChevron aberto={aberta} />
                  </button>
                  <button
                    type="button"
                    className="tree-rotulo"
                    onClick={() => {
                      setExpandidas((anterior) => new Set([...anterior, idDia]))
                      navegar(caminhoDia(dia))
                      onFechar?.()
                    }}
                  >
                    <span className="tree-titulo">{rotuloDia(dia, { month: 'short' })}</span>
                  </button>
                </div>
                {aberta && raizesDoDia.map((pagina) => (
                  <ItemArvore
                    key={pagina.id}
                    pagina={pagina}
                    nivel={1}
                    expandidas={expandidas}
                    alternar={alternar}
                    rota={rota}
                    navegar={navegar}
                    onNovaPagina={onNovaPagina}
                    onAviso={onAviso}
                    onFechar={onFechar}
                  />
                ))}
              </div>
            )
          })}
        </section>

        {favoritasAtivas.length > 0 && (
          <section className="sidebar-secao">
            <h2 className="sidebar-titulo">Favoritos</h2>
            {favoritasAtivas.map((pagina) => (
              <button
                key={pagina.id}
                type="button"
                className={`tree-item tree-item-direto ${rota === caminhoPagina(pagina.id) ? 'is-ativa' : ''}`}
                onClick={() => {
                  navegar(caminhoPagina(pagina.id))
                  onFechar?.()
                }}
              >
                {(pagina.icone || tipoDaPagina(pagina) !== 'nota') && (
                  <span className="tree-icone">{iconeDaPagina(pagina)}</span>
                )}
                <span className="tree-titulo">{pagina.titulo || 'Sem título'}</span>
              </button>
            ))}
          </section>
        )}

      </nav>

      <div className="sidebar-rodape">
        {itensInfra.map((item) => (
          <button
            key={item.caminho}
            type="button"
            className={`sidebar-link ${rota === item.caminho ? 'is-ativo' : ''}`}
            onClick={() => {
              if (item.caminho === CAMINHOS.agenda) onAbrirAgenda?.()
              else navegar(item.caminho)
              onFechar?.()
            }}
          >
            <span className="sidebar-link-icone" aria-hidden="true">
              {item.icone}
            </span>
            {item.rotulo}
          </button>
        ))}

        <button type="button" className="conta-linha" onClick={() => {
          navegar(CAMINHOS.configuracoes)
          onFechar?.()
        }}>
          <span className="conta-avatar" aria-hidden="true">
            {(session.usuario.email || '?').slice(0, 1).toUpperCase()}
          </span>
          <span className="conta-email" title={session.usuario.email}>
            {session.usuario.email}
          </span>
        </button>
      </div>
    </aside>
  )
}
