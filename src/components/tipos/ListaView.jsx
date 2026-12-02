import { useRef, useState } from 'react'
import { marcarConcluida } from '../../data/repo'
import { listaConcluida } from '../../lib/tipos'
import { useDadosTipo } from '../../hooks/useDadosTipo'

export default function ListaView({ pagina, onAviso }) {
  const [lista, alterar] = useDadosTipo(pagina, 'lista', { itens: [] }, onAviso)
  const [novoTexto, setNovoTexto] = useState('')
  const concluidaRef = useRef(Boolean(pagina.concluida))

  const itens = lista.itens ?? []
  const total = itens.length
  const feitos = itens.filter((item) => item.checked).length
  const percentual = total ? Math.round((feitos / total) * 100) : 0

  // A lista é concluída sozinha quando todos os itens estão marcados — e
  // volta atrás se algum for desmarcado.
  function aplicarItens(novosItens, imediato = false) {
    alterar({ itens: novosItens }, imediato)
    const concluida = listaConcluida({ itens: novosItens })
    if (concluida === concluidaRef.current) return
    concluidaRef.current = concluida
    marcarConcluida(pagina.id, concluida).catch((error) => onAviso?.(error.message))
  }

  function adicionar(texto) {
    const limpo = texto.trim()
    if (!limpo) return
    aplicarItens([...itens, { id: crypto.randomUUID(), texto: limpo, checked: false }], true)
    setNovoTexto('')
  }

  function alternar(id) {
    aplicarItens(
      itens.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
      true
    )
  }

  function mudarTexto(id, texto) {
    alterar({ itens: itens.map((item) => (item.id === id ? { ...item, texto } : item)) })
  }

  function remover(id) {
    aplicarItens(itens.filter((item) => item.id !== id), true)
  }

  function aoTekdownItem(evento, id) {
    if (evento.key === 'Enter') {
      evento.preventDefault()
      adicionar(evento.currentTarget.value)
      return
    }
    // Backspace em item vazio o remove e foca o anterior.
    if (evento.key === 'Backspace' && !evento.currentTarget.value) {
      const indice = itens.findIndex((item) => item.id === id)
      if (indice < 0) return
      evento.preventDefault()
      remover(id)
      const anterior = itens[indice - 1]
      if (anterior) document.querySelector(`[data-item="${anterior.id}"]`)?.focus()
    }
  }

  return (
    <div className="tipo-view lista-view">
      {total > 0 && (
        <div className="lista-progresso">
          <div className="lista-barra" role="progressbar" aria-valuenow={feitos} aria-valuemin={0} aria-valuemax={total}>
            <span className="lista-barra-fill" style={{ width: `${percentual}%` }} />
          </div>
          <strong className="lista-contagem">
            {feitos}/{total}
          </strong>
        </div>
      )}

      <ul className="lista-itens">
        {itens.map((item) => (
          <li key={item.id} className={`lista-item ${item.checked ? 'is-concluido' : ''}`}>
            <button
              type="button"
              className={`check ${item.checked ? 'is-checked' : ''}`}
              aria-label={item.checked ? 'Desmarcar item' : 'Concluir item'}
              aria-pressed={Boolean(item.checked)}
              onClick={() => alternar(item.id)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m3.5 8.5 3 3 6-6.5" />
              </svg>
            </button>
            <input
              className="lista-item-campo"
              data-item={item.id}
              value={item.texto}
              placeholder="Item"
              aria-label="Texto do item"
              onChange={(evento) => mudarTexto(item.id, evento.target.value)}
              onKeyDown={(evento) => aoTekdownItem(evento, item.id)}
            />
            <button
              type="button"
              className="mini-btn lista-remover"
              title="Remover item"
              aria-label="Remover item"
              onClick={() => remover(item.id)}
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      <form
        className="lista-novo"
        onSubmit={(evento) => {
          evento.preventDefault()
          adicionar(novoTexto)
        }}
      >
        <span aria-hidden="true">+</span>
        <input
          value={novoTexto}
          placeholder={total ? 'Adicionar item' : 'Adicione o primeiro item e pressione Enter'}
          aria-label="Novo item"
          onChange={(evento) => setNovoTexto(evento.target.value)}
        />
      </form>
    </div>
  )
}
