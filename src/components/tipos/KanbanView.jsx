import { useRef, useState } from 'react'
import { marcarConcluida } from '../../data/repo'
import { useDadosTipo } from '../../hooks/useDadosTipo'
import { colunasPadrao, kanbanConcluido } from '../../lib/tipos'

export default function KanbanView({ pagina, onAviso }) {
  const [kanban, alterar] = useDadosTipo(pagina, 'kanban', { colunas: colunasPadrao() }, onAviso)
  const [rascunhoCard, setRascunhoCard] = useState(null) // { colunaId, texto }
  const [colunaNova, setColunaNova] = useState(false)
  const [nomeColuna, setNomeColuna] = useState('')
  const [arrastando, setArrastando] = useState(null) // { cardId, colunaId }
  const [sobre, setSobre] = useState(null) // { colunaId, indice }
  const concluidaRef = useRef(Boolean(pagina.concluida))

  const colunas = kanban.colunas ?? []

  function salvar(novo, imediato = false) {
    alterar({ colunas: novo }, imediato)
    // O post fica concluído quando todos os cards estão na coluna de conclusão.
    const concluida = kanbanConcluido({ colunas: novo })
    if (concluida === concluidaRef.current) return
    concluidaRef.current = concluida
    marcarConcluida(pagina.id, concluida).catch((error) => onAviso?.(error.message))
  }

  // ---------- Colunas ----------

  // Marca/desmarca a coluna de conclusão (só uma por vez).
  function alternarConclusao(colunaId) {
    const jaMarcada = colunas.find((coluna) => coluna.conclusao)?.id === colunaId
    const novo = colunas.map((coluna) => {
      const semMarca = { ...coluna }
      delete semMarca.conclusao
      if (!jaMarcada && coluna.id === colunaId) semMarca.conclusao = true
      return semMarca
    })
    salvar(novo, true)
  }

  function adicionarColuna() {
    const titulo = nomeColuna.trim() || 'Nova coluna'
    salvar([...colunas, { id: crypto.randomUUID(), titulo, cards: [] }], true)
    setNomeColuna('')
    setColunaNova(false)
  }

  function renomearColuna(colunaId, titulo) {
    salvar(colunas.map((coluna) => (coluna.id === colunaId ? { ...coluna, titulo } : coluna)))
  }

  function removerColuna(colunaId) {
    salvar(colunas.filter((coluna) => coluna.id !== colunaId), true)
  }

  // ---------- Cards ----------

  function adicionarCard(colunaId, texto) {
    const limpo = texto.trim()
    if (!limpo) return
    salvar(
      colunas.map((coluna) =>
        coluna.id === colunaId
          ? { ...coluna, cards: [...coluna.cards, { id: crypto.randomUUID(), texto: limpo }] }
          : coluna
      ),
      true
    )
    setRascunhoCard(null)
  }

  function mudarCard(colunaId, cardId, texto) {
    salvar(
      colunas.map((coluna) =>
        coluna.id === colunaId
          ? {
              ...coluna,
              cards: coluna.cards.map((card) => (card.id === cardId ? { ...card, texto } : card)),
            }
          : coluna
      )
    )
  }

  function removerCard(colunaId, cardId) {
    salvar(
      colunas.map((coluna) =>
        coluna.id === colunaId
          ? { ...coluna, cards: coluna.cards.filter((card) => card.id !== cardId) }
          : coluna
      ),
      true
    )
  }

  // ---------- Arrastar e soltar ----------

  function soltar(colunaDestino, indice) {
    if (!arrastando) return
    const origem = colunas.find((coluna) => coluna.id === arrastando.colunaId)
    const destino = colunas.find((coluna) => coluna.id === colunaDestino)
    setArrastando(null)
    setSobre(null)
    if (!origem || !destino) return

    const posicao = origem.cards.findIndex((card) => card.id === arrastando.cardId)
    if (posicao < 0) return

    const novo = colunas.map((coluna) => ({ ...coluna, cards: [...coluna.cards] }))
    const novaOrigem = novo.find((coluna) => coluna.id === arrastando.colunaId)
    const novoDestino = novo.find((coluna) => coluna.id === colunaDestino)
    const [card] = novaOrigem.cards.splice(posicao, 1)

    // Na mesma coluna, a remoção desloca o alvo quando ele vem depois.
    let alvo = indice
    if (arrastando.colunaId === colunaDestino && posicao < indice) alvo -= 1
    alvo = Math.max(0, Math.min(alvo, novoDestino.cards.length))
    novoDestino.cards.splice(alvo, 0, card)

    salvar(novo, true)
  }

  return (
    <div className="tipo-view kanban-view">
      <div className="kanban-colunas">
        {colunas.map((coluna) => (
          <section
            key={coluna.id}
            className={`kanban-coluna ${coluna.conclusao ? 'is-conclusao' : ''}${
              sobre?.colunaId === coluna.id ? ' is-alvo' : ''
            }`}
            onDragOver={(evento) => {
              if (!arrastando) return
              evento.preventDefault()
              evento.dataTransfer.dropEffect = 'move'
            }}
            onDrop={(evento) => {
              evento.preventDefault()
              soltar(coluna.id, sobre?.colunaId === coluna.id ? sobre.indice : coluna.cards.length)
            }}
          >
            <header className="kanban-coluna-topo">
              <input
                className="kanban-coluna-titulo"
                value={coluna.titulo}
                maxLength={80}
                placeholder="Nome da coluna"
                aria-label="Nome da coluna"
                onChange={(evento) => renomearColuna(coluna.id, evento.target.value)}
              />
              <span className="kanban-contagem">{coluna.cards.length}</span>
              <button
                type="button"
                className={`kanban-conclusao ${coluna.conclusao ? 'is-marcada' : ''}`}
                title={
                  coluna.conclusao
                    ? 'Coluna de conclusão — clique para remover a marca'
                    : 'Marcar esta coluna como conclusão'
                }
                aria-label={`Coluna de conclusão: ${coluna.titulo}`}
                aria-pressed={Boolean(coluna.conclusao)}
                onClick={() => alternarConclusao(coluna.id)}
              >
                ✓
              </button>
              <button
                type="button"
                className="mini-btn"
                title="Excluir coluna"
                aria-label={`Excluir coluna ${coluna.titulo}`}
                onClick={() => removerColuna(coluna.id)}
              >
                ×
              </button>
            </header>

            <ul className="kanban-cards">
              {coluna.cards.map((card, indice) => (
                <li
                  key={card.id}
                  className={`kanban-card ${arrastando?.cardId === card.id ? 'is-arrastando' : ''}${
                    sobre?.colunaId === coluna.id && sobre.indice === indice ? ' is-sobre' : ''
                  }`}
                  draggable
                  onDragStart={(evento) => {
                    evento.dataTransfer.effectAllowed = 'move'
                    evento.dataTransfer.setData('text/plain', card.id)
                    setArrastando({ cardId: card.id, colunaId: coluna.id })
                  }}
                  onDragEnd={() => {
                    setArrastando(null)
                    setSobre(null)
                  }}
                  onDragOver={(evento) => {
                    if (!arrastando) return
                    evento.preventDefault()
                    evento.stopPropagation()
                    const retangulo = evento.currentTarget.getBoundingClientRect()
                    const depois = evento.clientY > retangulo.top + retangulo.height / 2
                    setSobre({ colunaId: coluna.id, indice: indice + (depois ? 1 : 0) })
                  }}
                  onDrop={(evento) => {
                    evento.preventDefault()
                    evento.stopPropagation()
                    soltar(coluna.id, sobre?.colunaId === coluna.id ? sobre.indice : indice)
                  }}
                >
                  <textarea
                    className="kanban-card-campo"
                    rows={1}
                    value={card.texto}
                    placeholder="Cartão"
                    aria-label="Texto do cartão"
                    onChange={(evento) => mudarCard(coluna.id, card.id, evento.target.value)}
                    onKeyDown={(evento) => {
                      if (evento.key === 'Enter' && !evento.shiftKey) {
                        evento.preventDefault()
                        evento.currentTarget.blur()
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="mini-btn kanban-card-remover"
                    title="Excluir cartão"
                    aria-label="Excluir cartão"
                    onClick={() => removerCard(coluna.id, card.id)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>

            {rascunhoCard?.colunaId === coluna.id ? (
              <textarea
                className="kanban-card-campo kanban-card-novo"
                rows={2}
                autoFocus
                value={rascunhoCard.texto}
                placeholder="Texto do cartão"
                aria-label="Novo cartão"
                onChange={(evento) => setRascunhoCard({ colunaId: coluna.id, texto: evento.target.value })}
                onBlur={() => adicionarCard(coluna.id, rascunhoCard.texto)}
                onKeyDown={(evento) => {
                  if (evento.key === 'Enter' && !evento.shiftKey) {
                    evento.preventDefault()
                    adicionarCard(coluna.id, rascunhoCard.texto)
                  } else if (evento.key === 'Escape') {
                    evento.preventDefault()
                    setRascunhoCard(null)
                  }
                }}
              />
            ) : (
              <button
                type="button"
                className="kanban-add-card"
                onClick={() => setRascunhoCard({ colunaId: coluna.id, texto: '' })}
              >
                + Adicionar card
              </button>
            )}
          </section>
        ))}

        {colunaNova ? (
          <div className="kanban-coluna kanban-coluna-nova">
            <input
              autoFocus
              className="kanban-coluna-titulo"
              value={nomeColuna}
              maxLength={80}
              placeholder="Nome da coluna"
              aria-label="Nome da nova coluna"
              onChange={(evento) => setNomeColuna(evento.target.value)}
              onBlur={adicionarColuna}
              onKeyDown={(evento) => {
                if (evento.key === 'Enter') {
                  evento.preventDefault()
                  adicionarColuna()
                } else if (evento.key === 'Escape') {
                  evento.preventDefault()
                  setColunaNova(false)
                  setNomeColuna('')
                }
              }}
            />
          </div>
        ) : (
          <button type="button" className="kanban-add-coluna" onClick={() => setColunaNova(true)}>
            + Nova coluna
          </button>
        )}
      </div>
    </div>
  )
}
