import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { iconeDaPagina, textosDaPagina } from '../lib/tipos'

function caminhoDaPagina(pagina, porId) {
  const partes = []
  let atual = pagina.parentId ? porId.get(pagina.parentId) : null
  while (atual) {
    partes.unshift(atual.titulo || 'Sem título')
    atual = atual.parentId ? porId.get(atual.parentId) : null
  }
  return partes.join(' / ')
}

export default function SearchModal({ aberto, onFechar, onAbrirPagina }) {
  const [query, setQuery] = useState('')
  const [selecionado, setSelecionado] = useState(0)
  const paginas = useLiveQuery(() => (aberto ? db.paginas.toArray() : Promise.resolve([])), [aberto])

  const ativas = useMemo(() => (paginas ?? []).filter((p) => !p.lixeira), [paginas])

  const porId = useMemo(() => new Map(ativas.map((p) => [p.id, p])), [ativas])

  const resultados = useMemo(() => {
    const busca = query.trim().toLowerCase()
    const ordenadas = [...ativas].sort((a, b) => b.atualizadaEm - a.atualizadaEm)
    if (!busca) return ordenadas.slice(0, 8)
    return ordenadas
      .filter((p) => {
        const noTitulo = (p.titulo || '').toLowerCase().includes(busca)
        const noConteudo = textosDaPagina(p).some((texto) => texto.toLowerCase().includes(busca))
        return noTitulo || noConteudo
      })
      .sort((a, b) => {
        const aTitulo = (a.titulo || '').toLowerCase().includes(busca) ? 0 : 1
        const bTitulo = (b.titulo || '').toLowerCase().includes(busca) ? 0 : 1
        return aTitulo - bTitulo || b.atualizadaEm - a.atualizadaEm
      })
      .slice(0, 12)
  }, [ativas, query])

  if (!aberto) return null

  // Mantém a seleção válida mesmo quando a lista muda.
  const ativo = resultados.length ? Math.min(selecionado, resultados.length - 1) : 0

  function aoTekdown(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onFechar()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelecionado((s) => (resultados.length ? (s + 1) % resultados.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelecionado((s) => (resultados.length ? (s - 1 + resultados.length) % resultados.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const alvo = resultados[ativo]
      if (alvo) onAbrirPagina(alvo.id)
    }
  }

  return (
    <div className="modal-fundo" onMouseDown={onFechar}>
      <div className="modal busca-modal" role="dialog" aria-modal="true" aria-label="Buscar páginas" onMouseDown={(e) => e.stopPropagation()}>
        <div className="busca-campo">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.6-3.6" />
          </svg>
          <input
            autoFocus
            value={query}
            placeholder="Buscar páginas..."
            aria-label="Buscar páginas"
            onChange={(e) => {
              setQuery(e.target.value)
              setSelecionado(0)
            }}
            onKeyDown={aoTekdown}
          />
          <kbd>Esc</kbd>
        </div>

        <div className="busca-resultados" role="listbox">
          <p className="busca-rotulo">{query.trim() ? 'Resultados' : 'Páginas recentes'}</p>
          {resultados.length === 0 && <p className="busca-vazio">Nenhuma página encontrada.</p>}
          {resultados.map((pagina, i) => (
            <button
              key={pagina.id}
              type="button"
              role="option"
              aria-selected={i === ativo}
              data-ativo={i === ativo}
              className="busca-item"
              onMouseEnter={() => setSelecionado(i)}
              onClick={() => onAbrirPagina(pagina.id)}
            >
              <span className="busca-icone">{iconeDaPagina(pagina)}</span>
              <span className="busca-texto">
                <strong>{pagina.titulo || 'Sem título'}</strong>
                {caminhoDaPagina(pagina, porId) && <small>{caminhoDaPagina(pagina, porId)}</small>}
              </span>
            </button>
          ))}
        </div>

        <div className="busca-rodape">
          <span><kbd>↑</kbd><kbd>↓</kbd> navegar</span>
          <span><kbd>Enter</kbd> abrir</span>
          <span><kbd>Esc</kbd> fechar</span>
        </div>
      </div>
    </div>
  )
}
