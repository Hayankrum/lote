import { useEffect, useRef } from 'react'

// Modal de confirmação no estilo do projeto (substitui o window.confirm do navegador).
export default function ConfirmDialog({
  aberto,
  titulo,
  mensagem,
  rotuloConfirmar = 'Confirmar',
  rotuloCancelar = 'Cancelar',
  perigo = false,
  onConfirmar,
  onCancelar,
}) {
  const cancelarRef = useRef(null)

  useEffect(() => {
    if (!aberto) return undefined
    cancelarRef.current?.focus()
    function aoTeclar(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancelar?.()
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aberto, onCancelar])

  if (!aberto) return null

  return (
    <div className="modal-fundo confirm-fundo" onMouseDown={onCancelar}>
      <div
        className="modal confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-titulo"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="confirm-corpo">
          <h2 id="confirm-titulo">{titulo}</h2>
          <p>{mensagem}</p>
        </div>
        <div className="confirm-acoes">
          <button type="button" className="btn-secundario" ref={cancelarRef} onClick={onCancelar}>
            {rotuloCancelar}
          </button>
          <button type="button" className={`btn-primario ${perigo ? 'is-perigo' : ''}`} onClick={onConfirmar}>
            {rotuloConfirmar}
          </button>
        </div>
      </div>
    </div>
  )
}
