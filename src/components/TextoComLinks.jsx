import { analisarTexto } from '../lib/links'

// Renderiza texto de nota com links clicáveis.
export default function TextoComLinks({ texto }) {
  return analisarTexto(texto).map((parte, indice) =>
    parte.tipo === 'link' ? (
      <a
        key={`${indice}-${parte.url}`}
        className="texto-link"
        href={parte.url}
        target="_blank"
        rel="noopener noreferrer"
        title={parte.url}
        onClick={(evento) => evento.stopPropagation()}
      >
        {parte.rotulo}
      </a>
    ) : (
      <span key={indice}>{parte.texto}</span>
    )
  )
}
