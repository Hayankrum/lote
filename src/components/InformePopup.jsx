import { useEffect, useRef } from 'react'
import { IconeAtualizar, IconeNovidade, IconePlano } from './Icones'

const TIPOS = {
  atualizacao: { rotulo: 'Atualização', Icone: IconeAtualizar },
  limite: { rotulo: 'Limite do plano', Icone: IconePlano },
  novidade: { rotulo: 'Novidade', Icone: IconeNovidade },
}

const ROTULOS_FECHAR = {
  atualizacao: 'Depois',
  limite: 'Agora não',
  novidade: 'Entendi',
}

// Pop-up quadrado usado para os informes da plataforma (atualização,
// limite de plano e novidades). Sempre traz um ícone e uma ação principal.
export default function InformePopup({ informe, acao, onFechar }) {
  const acaoRef = useRef(null)

  useEffect(() => {
    if (!informe) return undefined
    acaoRef.current?.focus()
    function aoTeclar(evento) {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        onFechar()
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [informe, onFechar])

  if (!informe) return null

  const config = TIPOS[informe.tipo] ?? TIPOS.novidade
  const Icone = config.Icone

  return (
    <div className="modal-fundo informe-fundo" onMouseDown={onFechar}>
      <section
        className={`informe-popup informe-${informe.tipo}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="informe-titulo"
        aria-describedby="informe-mensagem"
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <div className="informe-conteudo">
          <span className={`informe-icone informe-icone-${informe.tipo}`} aria-hidden="true">
            <Icone />
          </span>
          <span className="informe-rotulo">{config.rotulo}</span>
          <h2 id="informe-titulo">{informe.titulo}</h2>
          <p id="informe-mensagem" className="informe-mensagem">{informe.mensagem}</p>
        </div>

        <div className="informe-acoes">
          {acao && (
            <button
              type="button"
              className="btn-primario"
              ref={acaoRef}
              disabled={acao.desabilitado}
              onClick={acao.onClick}
            >
              {acao.rotulo}
            </button>
          )}
          <button
            type="button"
            className="btn-secundario"
            ref={acao ? undefined : acaoRef}
            onClick={onFechar}
          >
            {ROTULOS_FECHAR[informe.tipo] ?? 'Entendi'}
          </button>
        </div>
      </section>
    </div>
  )
}
