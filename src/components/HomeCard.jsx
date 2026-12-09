import { formatarDuracao, formatarNumero, tempoRelativo } from '../lib/formatos'
import { rotuloPeriodo, statusPagina } from '../lib/datas'
import { TIPOS_POST, entradasOrdenadas, tipoDaPagina } from '../lib/tipos'

const ROTULOS_STATUS = {
  concluida: 'Concluída',
  atrasada: 'Atrasada',
  pendente: 'Pendente',
}

// Prévia usada no mosaico da Home: o conteúdo real define a altura do cartão.
function previaDaPagina(pagina, tipo) {
  if (tipo === 'nota') {
    return (pagina.blocos ?? [])
      .map((bloco) => (bloco.texto ?? '').trim())
      .filter(Boolean)
      .slice(0, 6)
      .map((texto) => ({ texto }))
  }

  if (tipo === 'lista') {
    return (pagina.lista?.itens ?? []).slice(0, 8).map((item) => ({
      texto: item.texto || 'Item sem texto',
      feito: Boolean(item.checked),
    }))
  }

  if (tipo === 'kanban') {
    return (pagina.kanban?.colunas ?? []).slice(0, 6).map((coluna) => {
      const total = (coluna.cards ?? []).length
      return {
        texto: coluna.titulo || 'Coluna',
        meta: `${total} ${total === 1 ? 'card' : 'cards'}`,
      }
    })
  }

  if (tipo === 'valor') {
    const unidade = pagina.valor?.unidade
    return entradasOrdenadas(pagina.valor)
      .slice(-4)
      .reverse()
      .map((entrada) => ({
        texto: new Date(`${entrada.dia}T12:00:00`).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'short',
        }),
        meta: `${formatarNumero(entrada.valor)}${unidade ? ` ${unidade}` : ''}`,
        destaque: true,
      }))
  }

  if (tipo === 'tempo') {
    return [...(pagina.tempo?.sessoes ?? [])]
      .slice(-4)
      .reverse()
      .map((sessao) => ({
        texto: new Date(sessao.inicio).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'short',
        }),
        meta: formatarDuracao(Math.max(0, (sessao.fim ?? Date.now()) - sessao.inicio)),
        destaque: true,
      }))
  }

  return []
}

export default function HomeCard({ pagina, onAbrir }) {
  const tipo = tipoDaPagina(pagina)
  const status = statusPagina(pagina)
  const periodo = rotuloPeriodo(pagina)
  const previa = previaDaPagina(pagina, tipo)

  return (
    <li className="home-mosaico-item">
      <button
        type="button"
        className={`home-card${status ? ` is-${status}` : ''}`}
        style={{ borderRadius: 0 }}
        onClick={() => onAbrir(pagina.id)}
      >
        <span className={`home-card-capa is-${tipo}`}>
          <span className="home-card-icone" aria-hidden="true">
            {pagina.icone || TIPOS_POST[tipo].icone}
          </span>
          <span className="home-card-tipo">{TIPOS_POST[tipo].rotulo}</span>
          {status && <span className={`home-status is-${status}`}>{ROTULOS_STATUS[status]}</span>}
        </span>

        <span className="home-card-corpo">
          <span className="home-card-titulo">{pagina.titulo || 'Sem título'}</span>

          {previa.length > 0 && (
            <span className="home-card-previa">
              {previa.map((linha, indice) => (
                <span
                  key={`${indice}-${linha.texto}`}
                  className={`home-card-previa-linha${linha.feito ? ' is-feito' : ''}${
                    linha.destaque ? ' is-destaque' : ''
                  }`}
                >
                  <span className="home-card-previa-texto">{linha.texto}</span>
                  {linha.meta && <span className="home-card-previa-meta">{linha.meta}</span>}
                </span>
              ))}
            </span>
          )}
        </span>

        <span className="home-card-rodape">
          <span>{periodo || tempoRelativo(pagina.atualizadaEm)}</span>
          {pagina.favorita && (
            <span className="home-card-favorita" role="img" aria-label="Favorita">
              ★
            </span>
          )}
        </span>
      </button>
    </li>
  )
}
