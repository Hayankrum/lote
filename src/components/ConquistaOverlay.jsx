import { useEffect } from 'react'

export default function ConquistaOverlay({ dias, previa = false, onFechar }) {
  useEffect(() => {
    function aoTeclar(evento) {
      if (evento.key === 'Escape') onFechar()
    }

    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [onFechar])

  return (
    <div className="conquista-fundo">
      <section
        className="conquista-tela"
        role="dialog"
        aria-modal="true"
        aria-labelledby="conquista-titulo"
        aria-describedby="conquista-descricao"
      >
        <p className="conquista-selo">{previa ? 'Prévia da conquista' : 'Conquista desbloqueada'}</p>
        <div className="conquista-conteudo">
          <span className="conquista-icone" aria-hidden="true">🔥</span>
          <h2 id="conquista-titulo">{dias} dias ativos!</h2>
          <p id="conquista-descricao">
            {previa
              ? 'Este é um exemplo de comemoração. A prévia não altera seu progresso.'
              : 'Você segue registrando sua atividade. Continue assim!'}
          </p>
        </div>
        <footer className="conquista-acoes">
          <button type="button" className="btn-primario" autoFocus onClick={onFechar}>
            Continuar
          </button>
        </footer>
      </section>
    </div>
  )
}
