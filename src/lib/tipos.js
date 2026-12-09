// Catálogo dos tipos de post e utilitários compartilhados por eles.
import { formatarDuracao, formatarNumero } from './formatos'

export const TIPOS_POST = {
  nota: { rotulo: 'Nota', descricao: 'Texto com blocos, títulos e listas', icone: '📄' },
  valor: { rotulo: 'Valor', descricao: 'Registre um número por dia com histórico', icone: '📊' },
  tempo: { rotulo: 'Tempo', descricao: 'Cronômetro para acumular tempo', icone: '⏱️' },
  lista: { rotulo: 'Lista', descricao: 'Itens com checkbox e progresso', icone: '✅' },
  kanban: { rotulo: 'Kanban', descricao: 'Colunas com cartões arrastáveis', icone: '🗂️' },
}

// Ordem dos botões na tela de criação.
export const ORDEM_TIPOS = ['nota', 'valor', 'tempo', 'lista', 'kanban']

// Páginas antigas não têm `tipo` e valem como nota.
export function tipoDaPagina(pagina) {
  const tipo = pagina?.tipo
  return tipo && TIPOS_POST[tipo] ? tipo : 'nota'
}

export function iconeDaPagina(pagina) {
  const tipo = tipoDaPagina(pagina)
  return pagina?.icone || (tipo === 'nota' ? '📄' : TIPOS_POST[tipo].icone)
}

export function colunasPadrao() {
  return ['A fazer', 'Fazendo', 'Pronto'].map((titulo) => ({
    id: crypto.randomUUID(),
    titulo,
    cards: [],
    // A coluna "Pronto" já nasce marcada como conclusão do kanban.
    conclusao: titulo === 'Pronto',
  }))
}

// ---------- Tempo ----------

// Total acumulado: sessões encerradas + o que estiver em andamento.
export function totalTempoMs(tempo, agora = Date.now()) {
  if (!tempo) return 0
  const encerrado = (tempo.sessoes ?? []).reduce(
    (total, sessao) => total + Math.max(0, (sessao.fim ?? agora) - sessao.inicio),
    0
  )
  const rodando = tempo.rodandoDesde ? Math.max(0, agora - tempo.rodandoDesde) : 0
  return encerrado + rodando
}

// Total do dia atual: interseção das sessões com o dia de `agora`.
export function totalTempoHojeMs(tempo, agora = Date.now()) {
  if (!tempo) return 0
  const inicioDia = new Date(agora)
  inicioDia.setHours(0, 0, 0, 0)
  const inicio = inicioDia.getTime()
  const fim = inicio + 24 * 60 * 60 * 1000
  const intervalos = [...(tempo.sessoes ?? [])]
  if (tempo.rodandoDesde) intervalos.push({ inicio: tempo.rodandoDesde, fim: agora })
  return intervalos.reduce(
    (total, sessao) =>
      total + Math.max(0, Math.min(sessao.fim ?? agora, fim) - Math.max(sessao.inicio, inicio)),
    0
  )
}

// ---------- Conclusão ----------

// Coluna do kanban marcada como de conclusão (o usuário escolhe qual).
export function colunaConclusao(kanban) {
  return (kanban?.colunas ?? []).find((coluna) => coluna.conclusao) ?? null
}

// Lista é concluída quando tem item e todos estão marcados.
export function listaConcluida(lista) {
  const itens = lista?.itens ?? []
  return itens.length > 0 && itens.every((item) => item.checked)
}

// Kanban é concluído quando existe coluna de conclusão e todos os cards
// estão nela (e há ao menos um card).
export function kanbanConcluido(kanban) {
  const colunas = kanban?.colunas ?? []
  const destino = colunaConclusao(kanban)
  if (!destino) return false
  const total = colunas.reduce((soma, coluna) => soma + (coluna.cards?.length ?? 0), 0)
  return total > 0 && (destino.cards?.length ?? 0) === total
}

// ---------- Resumo nas listas ----------

export function resumoPagina(pagina) {
  switch (tipoDaPagina(pagina)) {
    case 'valor': {
      const entradas = entradasOrdenadas(pagina.valor)
      if (!entradas.length) return ''
      const ultimo = entradas[entradas.length - 1]
      const unidade = pagina.valor?.unidade
      return `${formatarNumero(ultimo.valor)}${unidade ? ` ${unidade}` : ''}`
    }
    case 'tempo': {
      const total = totalTempoMs(pagina.tempo)
      return total > 0 ? formatarDuracao(total) : ''
    }
    case 'lista': {
      const itens = pagina.lista?.itens ?? []
      if (!itens.length) return ''
      const feitos = itens.filter((item) => item.checked).length
      return `${feitos}/${itens.length}`
    }
    case 'kanban': {
      const total = (pagina.kanban?.colunas ?? []).reduce(
        (soma, coluna) => soma + (coluna.cards?.length ?? 0),
        0
      )
      if (!total) return ''
      return `${total} ${total === 1 ? 'card' : 'cards'}`
    }
    default:
      return ''
  }
}

export function entradasOrdenadas(valor) {
  return [...(valor?.entradas ?? [])].sort((a, b) => a.dia.localeCompare(b.dia))
}

// ---------- Busca ----------

// Todo o texto pesquisável de uma página, qualquer que seja o tipo.
export function textosDaPagina(pagina) {
  const textos = (pagina?.blocos ?? []).map((bloco) => bloco.texto ?? '')
  for (const item of pagina?.lista?.itens ?? []) textos.push(item.texto ?? '')
  for (const coluna of pagina?.kanban?.colunas ?? []) {
    for (const card of coluna.cards ?? []) textos.push(card.texto ?? '')
  }
  return textos
}
