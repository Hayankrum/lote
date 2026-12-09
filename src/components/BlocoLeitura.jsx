import TextoComLinks from './TextoComLinks'

// Versão somente leitura de um bloco de nota, com links clicáveis.
export default function BlocoLeitura({ bloco, numero, onAlternarCheck, onEditar }) {
  if (bloco.tipo === 'divisor') {
    return <hr className="block-linha" />
  }

  const classe = `bloco-leitura block-${bloco.tipo}${
    bloco.tipo === 'tarefa' && bloco.checked ? ' is-concluida' : ''
  }`

  return (
    <div className={classe} onClick={onEditar}>
      {numero != null && <span className="block-numero">{numero}.</span>}

      {bloco.tipo === 'tarefa' && (
        <button
          type="button"
          className={`check ${bloco.checked ? 'is-checked' : ''}`}
          aria-label={bloco.checked ? 'Desmarcar tarefa' : 'Concluir tarefa'}
          aria-pressed={Boolean(bloco.checked)}
          onClick={(evento) => {
            evento.stopPropagation()
            onAlternarCheck()
          }}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3.5 8.5 3 3 6-6.5" />
          </svg>
        </button>
      )}

      <p className={`bloco-leitura-texto block-tipo-${bloco.tipo}`}>
        {bloco.texto ? <TextoComLinks texto={bloco.texto} /> : <br />}
      </p>
    </div>
  )
}
