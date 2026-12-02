import { tempoRelativo } from '../lib/formatos'
import { rotuloPeriodo, statusPagina } from '../lib/datas'
import { TIPOS_POST, resumoPagina, tipoDaPagina } from '../lib/tipos'

const ROTULOS_STATUS = {
  concluida: 'Concluída',
  atrasada: 'Atrasada',
  pendente: 'Pendente',
}

export default function PageListItem({ pagina, onAbrir, somenteTipo = false }) {
  const periodo = rotuloPeriodo(pagina)
  const tipo = tipoDaPagina(pagina)
  const resumo = resumoPagina(pagina)
  const detalhes = [resumo, somenteTipo ? '' : periodo].filter(Boolean).join(' · ')
  const status = statusPagina(pagina)

  return (
    <li>
      <button
        type="button"
        className={`home-linha${status ? ` is-${status}` : ''}`}
        onClick={() => onAbrir(pagina.id)}
      >
        <span className="home-icone">{pagina.icone || TIPOS_POST[tipo].icone}</span>
        <span className="home-item-texto">
          <span className="home-titulo">{pagina.titulo || 'Sem título'}</span>
          {detalhes && <small>{detalhes}</small>}
        </span>
        {(somenteTipo || tipo !== 'nota') && <span className="home-tipo">{TIPOS_POST[tipo].rotulo}</span>}
        {!somenteTipo && status && <span className={`home-status is-${status}`}>{ROTULOS_STATUS[status]}</span>}
        {!somenteTipo && !detalhes && <span className="home-tempo">{tempoRelativo(pagina.atualizadaEm)}</span>}
      </button>
    </li>
  )
}
