import { useEffect, useRef } from 'react'
import { opcoesBusca } from '../lib/blocos'

export default function SlashMenu({ query, selecionado, onEscolher }) {
  const opcoes = opcoesBusca(query)
  const listaRef = useRef(null)

  useEffect(() => {
    const item = listaRef.current?.querySelector('[data-ativo="true"]')
    item?.scrollIntoView({ block: 'nearest' })
  }, [selecionado, query])

  return (
    <div className="slash-menu" role="listbox" aria-label="Blocos" ref={listaRef} onMouseDown={(e) => e.preventDefault()}>
      <p className="slash-titulo">Blocos</p>
      {opcoes.length === 0 && <p className="slash-vazio">Nenhum bloco encontrado.</p>}
      {opcoes.map((opcao, i) => (
        <button
          key={opcao.tipo}
          type="button"
          role="option"
          aria-selected={i === selecionado}
          data-ativo={i === selecionado}
          className="slash-item"
          onClick={() => onEscolher(opcao)}
        >
          <span className="slash-icone">{opcao.icone}</span>
          <span className="slash-texto">
            <strong>{opcao.rotulo}</strong>
            <small>{opcao.descricao}</small>
          </span>
        </button>
      ))}
    </div>
  )
}
