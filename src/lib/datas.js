export function chaveDia(timestamp = Date.now()) {
  const data = new Date(timestamp)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
}

export function ehChaveDia(chave) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(chave)) return false
  const [ano, mes, dia] = chave.split('-').map(Number)
  const data = new Date(ano, mes - 1, dia)
  return data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia
}

export function rotuloDia(chave, opcoes = {}) {
  const [ano, mes, dia] = chave.split('-').map(Number)
  return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...opcoes,
  })
}

function ehOcorrenciaRepetida(pagina, dia) {
  const repeticao = pagina?.repeticao
  const inicio = ehChaveDia(pagina?.dataInicio) ? pagina.dataInicio : chaveDia(pagina?.criadaEm)
  if (!repeticao || dia < inicio || (repeticao.ate && dia > repeticao.ate)) return false

  const [anoInicio, mesInicio, diaInicio] = inicio.split('-').map(Number)
  const [ano, mes, diaDoMes] = dia.split('-').map(Number)
  const dataInicio = new Date(anoInicio, mesInicio - 1, diaInicio)
  const dataAlvo = new Date(ano, mes - 1, diaDoMes)
  const intervalo = Math.max(1, Number(repeticao.intervalo) || 1)

  if (repeticao.frequencia === 'diaria') {
    const diferenca = Math.round((dataAlvo - dataInicio) / 86400000)
    return diferenca % intervalo === 0
  }
  if (repeticao.frequencia === 'semanal') {
    const diasSemana = Array.isArray(repeticao.diasSemana) && repeticao.diasSemana.length
      ? repeticao.diasSemana
      : [dataInicio.getDay()]
    if (!diasSemana.includes(dataAlvo.getDay())) return false
    const inicioSemana = new Date(anoInicio, mesInicio - 1, diaInicio - dataInicio.getDay())
    const alvoSemana = new Date(ano, mes - 1, diaDoMes - dataAlvo.getDay())
    const semanas = Math.round((alvoSemana - inicioSemana) / (7 * 86400000))
    return semanas >= 0 && semanas % intervalo === 0
  }
  if (repeticao.frequencia === 'mensal') {
    const meses = (ano - anoInicio) * 12 + mes - mesInicio
    return meses >= 0 && meses % intervalo === 0 && diaDoMes === diaInicio
  }
  if (repeticao.frequencia === 'anual') {
    return (ano - anoInicio) % intervalo === 0 && mes === mesInicio && diaDoMes === diaInicio
  }
  return false
}

export function diasAgendados(pagina, inicio, fim) {
  if (!pagina || !ehChaveDia(inicio) || !ehChaveDia(fim) || inicio > fim) return []
  if (Array.isArray(pagina.diasSelecionados)) {
    return pagina.diasSelecionados.filter((dia) => ehChaveDia(dia) && dia >= inicio && dia <= fim)
  }
  if (pagina.repeticao) {
    const dias = []
    const cursor = new Date(`${inicio}T12:00:00`)
    const limite = new Date(`${fim}T12:00:00`)
    while (cursor <= limite) {
      const dia = chaveDia(cursor.getTime())
      if (ehOcorrenciaRepetida(pagina, dia)) dias.push(dia)
      cursor.setDate(cursor.getDate() + 1)
    }
    return dias
  }
  // Posts sem data explícita entram na Agenda no dia em que foram criados.
  const dataCriacao = Number.isFinite(pagina.criadaEm) ? chaveDia(pagina.criadaEm) : null
  const dataInicio = pagina.dataInicio ?? pagina.dia ?? dataCriacao
  if (!ehChaveDia(dataInicio)) return []
  const dataFim = ehChaveDia(pagina.dataFim) ? pagina.dataFim : dataInicio
  const primeiro = dataInicio > inicio ? dataInicio : inicio
  const ultimo = dataFim < fim ? dataFim : fim
  if (primeiro > ultimo) return []
  const dias = []
  const cursor = new Date(`${primeiro}T12:00:00`)
  const limite = new Date(`${ultimo}T12:00:00`)
  while (cursor <= limite) {
    dias.push(chaveDia(cursor.getTime()))
    cursor.setDate(cursor.getDate() + 1)
  }
  return dias
}

export function paginaOcupaDia(pagina, dia, paginasPorId) {
  if (!pagina) return false
  if (Array.isArray(pagina.diasSelecionados)) return pagina.diasSelecionados.includes(dia)
  if (pagina.repeticao) return ehOcorrenciaRepetida(pagina, dia)
  const inicio = pagina.dataInicio ?? pagina.dia
  if (ehChaveDia(inicio)) return diasAgendados(pagina, dia, dia).length > 0
  return diaDaPagina(pagina, paginasPorId) === dia
}

const NOMES_DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export function rotuloPeriodo(pagina) {
  if (Array.isArray(pagina?.diasSelecionados)) {
    const datas = [...pagina.diasSelecionados].sort()
    if (!datas.length) return ''
    return datas.length === 1
      ? rotuloDia(datas[0], { day: 'numeric', month: 'short', year: 'numeric' })
      : `${datas.length} dias selecionados`
  }
  if (pagina?.repeticao) {
    const unidades = {
      diaria: { singular: 'dia', plural: 'dias', frase: 'Todo dia' },
      semanal: { singular: 'semana', plural: 'semanas', frase: 'Toda semana' },
      mensal: { singular: 'mês', plural: 'meses', frase: 'Todo mês' },
      anual: { singular: 'ano', plural: 'anos', frase: 'Todo ano' },
    }
    const unidade = unidades[pagina.repeticao.frequencia]
    if (!unidade) return ''
    const repeticao = Number(pagina.repeticao.intervalo) > 1
      ? `A cada ${pagina.repeticao.intervalo} ${unidade.plural}`
      : unidade.frase
    const diasSemana = Array.isArray(pagina.repeticao.diasSemana) && pagina.repeticao.diasSemana.length
      ? ` · ${pagina.repeticao.diasSemana.map((dia) => NOMES_DIAS_CURTOS[dia] ?? '').filter(Boolean).join(', ')}`
      : ''
    const base = `${repeticao}${diasSemana}`
    return pagina.repeticao.ate ? `${base} até ${rotuloDia(pagina.repeticao.ate)}` : base
  }
  const inicio = pagina?.dataInicio ?? pagina?.dia
  if (!ehChaveDia(inicio)) return ''
  const fim = ehChaveDia(pagina.dataFim) ? pagina.dataFim : inicio
  const data = (chave) => rotuloDia(chave, { day: 'numeric', month: 'short', year: 'numeric' })
  const intervalo = inicio === fim ? data(inicio) : `${data(inicio)} – ${data(fim)}`
  const horarios = [pagina.horaInicio, pagina.horaFim].filter(Boolean)
  return horarios.length ? `${intervalo} · ${horarios.join('–')}` : intervalo
}

// Prazo final de uma página agendada (timestamp) ou null quando não há
// agendamento. Usa o último dia do intervalo, a última data marcada ou a
// última ocorrência de uma repetição, sempre com o horário configurado.
export function prazoPagina(pagina, agora = Date.now()) {
  if (!pagina) return null
  let ultimoDia = null

  if (Array.isArray(pagina.diasSelecionados)) {
    const datas = pagina.diasSelecionados.filter(ehChaveDia).sort()
    ultimoDia = datas[datas.length - 1] ?? null
  } else if (pagina.repeticao) {
    const inicio = ehChaveDia(pagina.dataInicio) ? pagina.dataInicio : chaveDia(pagina.criadaEm)
    if (inicio > chaveDia(agora)) return null
    const ocorrencias = diasAgendados(pagina, inicio, chaveDia(agora))
    ultimoDia = ocorrencias[ocorrencias.length - 1] ?? null
  } else {
    const inicio = pagina.dataInicio ?? pagina.dia
    if (ehChaveDia(inicio)) ultimoDia = ehChaveDia(pagina.dataFim) ? pagina.dataFim : inicio
  }
  if (!ultimoDia) return null

  // Mesmo horário que a agenda usa no último dia do agendamento.
  const horario = pagina.repeticao || Array.isArray(pagina.diasSelecionados)
    ? pagina.horaInicio || pagina.horaFim || ''
    : ultimoDia === (pagina.dataInicio ?? pagina.dia)
      ? pagina.horaInicio || ''
      : pagina.horaFim || pagina.horaInicio || ''
  const prazo = new Date(horario ? `${ultimoDia}T${horario}` : `${ultimoDia}T23:59:59.999`).getTime()
  return Number.isNaN(prazo) ? null : prazo
}

// Status de uma página nas listas: 'concluida', 'atrasada', 'pendente' ou
// null quando não há agendamento (nota comum sem conclusão).
export function statusPagina(pagina, agora = Date.now()) {
  if (!pagina) return null
  if (pagina.concluida) return 'concluida'
  const prazo = prazoPagina(pagina, agora)
  if (prazo === null) return null
  return prazo < agora ? 'atrasada' : 'pendente'
}

// Status de uma ocorrência já agendada (dia + horário na agenda).
export function statusAgendamento(pagina, prazo, agora = Date.now()) {
  if (pagina?.concluida) return 'concluida'
  return prazo < agora ? 'atrasada' : 'pendente'
}

export function diaDaPagina(pagina, paginasPorId, visitadas = new Set()) {
  if (!pagina || visitadas.has(pagina.id)) return null
  if (pagina.dia && ehChaveDia(pagina.dia)) return pagina.dia
  visitadas.add(pagina.id)
  const pai = pagina.parentId ? paginasPorId.get(pagina.parentId) : null
  return pai ? diaDaPagina(pai, paginasPorId, visitadas) : chaveDia(pagina.criadaEm)
}
