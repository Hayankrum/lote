import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { aoAlterarInicioSemana, inicioSemana } from '../services/calendario'
import { feriadosDoAno } from '../lib/feriados'
import { diasAgendados, statusAgendamento } from '../lib/datas'
import { iconeDaPagina } from '../lib/tipos'

const NOMES_MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]
const NOMES_DIAS = [
  'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira',
  'quinta-feira', 'sexta-feira', 'sábado',
]
const NOMES_DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

// Períodos que a agenda pode exibir.
const MODOS_AGENDA = [
  ['dia', 'Dia'],
  ['semana', 'Semana'],
  ['mes', 'Mês'],
]

function chaveDia(ts) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function nivelDe(total) {
  if (total <= 0) return 0
  if (total === 1) return 1
  if (total === 2) return 2
  if (total <= 5) return 3
  return 4
}

const ROTULOS_STATUS = {
  concluida: 'concluído',
  atrasada: 'atrasado',
  pendente: 'agendado',
}

const STATUS_AGENDA = [
  ['pendente', 'Agendado'],
  ['atrasada', 'Atrasado'],
  ['concluida', 'Concluído'],
]

const ALTURA_HORA = 64
const ALTURA_MINIMA_EVENTO = 42
const DURACAO_PADRAO = 30

function LinhaStatus({ contagem }) {
  const presentes = STATUS_AGENDA.filter(([status]) => contagem?.[status])
  if (!presentes.length) return null

  return (
    <span className="agenda-status-linha" aria-hidden="true">
      {presentes.map(([status]) => (
        <span
          key={status}
          className={`is-${status}`}
          style={{ flexGrow: contagem[status] }}
        />
      ))}
    </span>
  )
}

function resumoStatusDia(contagem) {
  return STATUS_AGENDA
    .filter(([status]) => contagem?.[status])
    .map(([status, rotulo]) => `${contagem[status]} ${rotulo.toLowerCase()}`)
    .join(' · ')
}

function minutosDoHorario(horario) {
  const resultado = /^(\d{2}):(\d{2})$/.exec(horario || '')
  if (!resultado) return null
  const hora = Number(resultado[1])
  const minuto = Number(resultado[2])
  return hora < 24 && minuto < 60 ? hora * 60 + minuto : null
}

function CartaoEvento({ evento, onAbrirPagina, className = '' }) {
  const status = statusAgendamento(evento.pagina, evento.prazo)

  return (
    <button
      type="button"
      className={`agenda-post agenda-post-mapa is-${status} ${className}`}
      onClick={() => onAbrirPagina(evento.pagina.id)}
      aria-label={`${evento.pagina.titulo || 'Sem título'}, ${evento.horario}, ${ROTULOS_STATUS[status]}`}
    >
      <span className="home-icone">{iconeDaPagina(evento.pagina)}</span>
      <span className="agenda-item-texto">
        <strong>{evento.pagina.titulo || 'Sem título'}</strong>
        <small>{evento.horario}</small>
      </span>
    </button>
  )
}

function distribuirColunas(eventos) {
  const duracaoMinima = (ALTURA_MINIMA_EVENTO / ALTURA_HORA) * 60
  const intervalos = eventos.map((evento) => {
    const inicio = minutosDoHorario(evento.horario)
    const fim = minutosDoHorario(evento.pagina.horaFim)
    const duracao = fim !== null && fim > inicio ? fim - inicio : DURACAO_PADRAO
    return {
      evento,
      inicio,
      duracao,
      fimVisual: inicio + Math.max(duracao, duracaoMinima),
    }
  }).sort((a, b) => a.inicio - b.inicio || a.fimVisual - b.fimVisual)

  const posicionados = []
  let grupo = []
  let fimGrupo = -Infinity

  function concluirGrupo() {
    if (!grupo.length) return
    const finsColunas = []
    const atribuidos = grupo.map((intervalo) => {
      let coluna = finsColunas.findIndex((fim) => fim <= intervalo.inicio)
      if (coluna === -1) coluna = finsColunas.length
      finsColunas[coluna] = intervalo.fimVisual
      return { intervalo, coluna }
    })
    for (const item of atribuidos) {
      posicionados.push({ ...item, colunas: finsColunas.length })
    }
    grupo = []
    fimGrupo = -Infinity
  }

  for (const intervalo of intervalos) {
    if (grupo.length && intervalo.inicio >= fimGrupo) concluirGrupo()
    grupo.push(intervalo)
    fimGrupo = Math.max(fimGrupo, intervalo.fimVisual)
  }
  concluirGrupo()
  return posicionados
}

function MapaHoras({ data, eventos, onAbrirPagina }) {
  const [agora, setAgora] = useState(() => new Date())
  const hoje = chaveDia(agora.getTime())
  const intervalos = distribuirColunas(eventos)

  let inicioHora = 24
  let fimHora = -1
  for (const evento of eventos) {
    const minuto = minutosDoHorario(evento.horario)
    if (minuto === null) continue
    inicioHora = Math.min(inicioHora, Math.floor(minuto / 60))
    fimHora = Math.max(fimHora, Math.floor(minuto / 60) + 1)
  }
  if (inicioHora > fimHora) {
    if (data === hoje) {
      inicioHora = Math.max(0, agora.getHours() - 1)
      fimHora = Math.min(24, agora.getHours() + 4)
    } else {
      inicioHora = 7
      fimHora = 20
    }
  }
  inicioHora = Math.max(0, inicioHora - 1)
  fimHora = Math.min(24, Math.max(fimHora, inicioHora + 3))
  const horas = Array.from({ length: fimHora - inicioHora + 1 }, (_, indice) => inicioHora + indice)
  const altura = horas.length * ALTURA_HORA
  const colunas = Math.max(1, ...intervalos.map((item) => item.colunas))
  const minutoAgora = agora.getHours() * 60 + agora.getMinutes()
  const posicaoAgora = data === hoje
    ? ((minutoAgora - inicioHora * 60) / 60) * ALTURA_HORA
    : null
  const viewportRef = useRef(null)
  const dataRoladaRef = useRef(null)

  useEffect(() => {
    if (data !== hoje) return undefined
    const intervalo = window.setInterval(() => setAgora(new Date()), 60_000)
    return () => window.clearInterval(intervalo)
  }, [data, hoje])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || dataRoladaRef.current === data) return
    dataRoladaRef.current = data
    const destino = posicaoAgora === null
      ? 0
      : posicaoAgora + 12 - viewport.clientHeight * 0.4
    viewport.scrollTop = Math.max(0, Math.min(destino, viewport.scrollHeight - viewport.clientHeight))
  }, [data, posicaoAgora])

  return (
    <div className="agenda-mapa-horas">
      <div className="agenda-mapa-viewport" ref={viewportRef}>
        <div
          className="agenda-mapa-trilho"
          style={{ height: altura + 24, '--agenda-colunas': String(colunas) }}
        >
          <div className="agenda-mapa-regua">
            {horas.map((hora, indice) => (
              <span
                key={hora}
                className="agenda-mapa-hora"
                style={{ top: indice * ALTURA_HORA + 12 }}
              >
                {`${String(hora % 24).padStart(2, '0')}:00`}
              </span>
            ))}
          </div>
          <div className="agenda-mapa-eventos">
            {posicaoAgora !== null && posicaoAgora >= 0 && posicaoAgora <= altura && (
              <span
                className="agenda-mapa-agora"
                style={{ top: posicaoAgora + 12 }}
                aria-label="Hora atual"
              />
            )}
            {intervalos.map(({ intervalo, coluna, colunas: totalColunas }) => {
              const inicio = minutosDoHorario(intervalo.evento.horario) ?? 0
              const topo = ((inicio - inicioHora * 60) / 60) * ALTURA_HORA + 12
              const alturaEvento = Math.max(
                (intervalo.duracao / 60) * ALTURA_HORA,
                ALTURA_MINIMA_EVENTO,
              )
              return (
                <div
                  key={`${intervalo.evento.pagina.id}-${intervalo.evento.dia}`}
                  className="agenda-mapa-evento"
                  style={{
                    top: topo,
                    height: alturaEvento,
                    '--agenda-coluna': String(coluna),
                    '--agenda-total-colunas': String(totalColunas),
                  }}
                >
                  <CartaoEvento
                    evento={intervalo.evento}
                    onAbrirPagina={onAbrirPagina}
                  />
                </div>
              )
            })}
            {eventos.length === 0 && (
              <p className="agenda-mapa-vazio">Nenhum agendamento neste dia.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AgendaPage({ diaSelecionado, onSelecionarDia, onAbrirPagina }) {
  const paginas = useLiveQuery(() => db.paginas.toArray(), [])
  const [ref, setRef] = useState(() => {
    const [ano, mes, dia] = diaSelecionado.split('-').map(Number)
    return new Date(ano, mes - 1, dia)
  })
  const [visaoAnual, setVisaoAnual] = useState(false)
  const [modo, setModo] = useState('mes')
  const [diaMesSelecionado, setDiaMesSelecionado] = useState(null)
  const [hoje] = useState(() => chaveDia(Date.now()))
  const [diaInicio, setDiaInicio] = useState(inicioSemana)

  useEffect(() => aoAlterarInicioSemana(() => setDiaInicio(inicioSemana())), [])

  // Ordem dos dias partindo do dia configurado (padrão: domingo → sábado).
  const ordemDias = useMemo(() => {
    const ordem = []
    for (let i = 0; i < 7; i++) ordem.push((diaInicio + i) % 7)
    return ordem
  }, [diaInicio])

  // Dias da semana que contém o dia selecionado (respeitando o início da semana).
  const diasDaSemana = useMemo(() => {
    const [anoDia, mesDia, numDia] = diaSelecionado.split('-').map(Number)
    const data = new Date(anoDia, mesDia - 1, numDia)
    const deslocamento = (data.getDay() - diaInicio + 7) % 7
    return Array.from({ length: 7 }, (_, indice) =>
      chaveDia(new Date(anoDia, mesDia - 1, numDia - deslocamento + indice).getTime())
    )
  }, [diaSelecionado, diaInicio])

  const ano = ref.getFullYear()
  const mes = ref.getMonth()

  // Cada ocorrência ganha status concluído, atrasado ou agendado.
  const eventos = useMemo(() => {
    const lista = []
    // Cobre o mês exibido e também a semana/dia atuais (visões Dia e Semana).
    const limites = [
      `${ano}-${String(mes + 1).padStart(2, '0')}-01`,
      chaveDia(new Date(ano, mes + 1, 0).getTime()),
      diasDaSemana[0],
      diasDaSemana[6],
      diaSelecionado,
    ].sort()
    const primeiroDia = limites[0]
    const ultimoDia = limites[limites.length - 1]
    for (const pagina of paginas ?? []) {
      if (pagina.lixeira) continue

      for (const dia of diasAgendados(pagina, primeiroDia, ultimoDia)) {
        const horarioConfigurado = pagina.repeticao || pagina.diasSelecionados
          ? pagina.horaInicio || pagina.horaFim || ''
          : dia === pagina.dataInicio
            ? pagina.horaInicio
            : dia === pagina.dataFim ? pagina.horaFim : ''
        const dataCriacao = new Date(pagina.criadaEm)
        const horarioMapa = horarioConfigurado || (
          Number.isNaN(dataCriacao.getTime())
            ? '00:00'
            : `${String(dataCriacao.getHours()).padStart(2, '0')}:${String(dataCriacao.getMinutes()).padStart(2, '0')}`
        )
        const ts = new Date(`${dia}T${horarioMapa}`).getTime()
        // Sem horário, o prazo só vence ao fim do dia.
        const prazo = horarioConfigurado ? ts : new Date(`${dia}T23:59:59.999`).getTime()
        lista.push({ pagina, dia, tipo: 'agendado', horario: horarioMapa, ts, prazo })
      }
    }
    return lista
  }, [paginas, ano, mes, diasDaSemana, diaSelecionado])

  // Agendamentos agrupados por dia, para a visão de semana.
  const eventosDaSemana = useMemo(() => {
    const mapa = new Map(diasDaSemana.map((dia) => [dia, []]))
    for (const evento of eventos) {
      if (mapa.has(evento.dia)) mapa.get(evento.dia).push(evento)
    }
    for (const listaDia of mapa.values()) listaDia.sort((a, b) => a.ts - b.ts)
    return mapa
  }, [eventos, diasDaSemana])

  const statusPorDia = useMemo(() => {
    const mapa = new Map()
    for (const evento of eventos) {
      const contagem = mapa.get(evento.dia) ?? {}
      const status = statusAgendamento(evento.pagina, evento.prazo)
      contagem[status] = (contagem[status] ?? 0) + 1
      mapa.set(evento.dia, contagem)
    }
    return mapa
  }, [eventos])

  const feriados = useMemo(() => feriadosDoAno(ano), [ano])
  const feriadoSelecionado = feriados.get(diaSelecionado)

  const porMes = useMemo(() => {
    const totais = Array(12).fill(0)
    for (const pagina of paginas ?? []) {
      if (pagina.lixeira) continue
      for (let mesAlvo = 0; mesAlvo < 12; mesAlvo++) {
        const primeiroMes = `${ano}-${String(mesAlvo + 1).padStart(2, '0')}-01`
        const ultimoMes = chaveDia(new Date(ano, mesAlvo + 1, 0).getTime())
        totais[mesAlvo] += diasAgendados(pagina, primeiroMes, ultimoMes).length
      }
    }
    return totais
  }, [paginas, ano])

  const doDia = useMemo(
    () => eventos.filter((ev) => ev.dia === diaSelecionado).sort((a, b) => b.ts - a.ts),
    [eventos, diaSelecionado]
  )

  const diasExibidos = useMemo(() => {
    if (modo === 'semana') return diasDaSemana
    if (modo === 'mes' && !diaMesSelecionado) {
      const total = new Date(ano, mes + 1, 0).getDate()
      return Array.from({ length: total }, (_, indice) =>
        `${ano}-${String(mes + 1).padStart(2, '0')}-${String(indice + 1).padStart(2, '0')}`
      )
    }
    return [modo === 'mes' ? diaMesSelecionado : diaSelecionado]
  }, [modo, diasDaSemana, diaMesSelecionado, ano, mes, diaSelecionado])

  const eventosPorDia = useMemo(() => {
    const mapa = new Map(diasExibidos.map((dia) => [dia, []]))
    for (const evento of eventos) {
      mapa.get(evento.dia)?.push(evento)
    }
    for (const lista of mapa.values()) lista.sort((a, b) => a.ts - b.ts)
    return mapa
  }, [eventos, diasExibidos])

  const diasComAgendamentos = diasExibidos.filter((dia) => eventosPorDia.get(dia)?.length)
  const rotuloPeriodoAgenda = modo === 'semana' ? 'da semana' : 'do mês'
  const celulas = useMemo(() => {
    const lista = []
    const offset = (new Date(ano, mes, 1).getDay() - diaInicio + 7) % 7
    const diasNoMes = new Date(ano, mes + 1, 0).getDate()
    for (let i = 0; i < offset; i++) {
      lista.push({ data: new Date(ano, mes, 1 - offset + i), fora: true })
    }
    for (let dia = 1; dia <= diasNoMes; dia++) {
      lista.push({ data: new Date(ano, mes, dia), fora: false })
    }
    const resto = lista.length % 7
    if (resto) {
      for (let i = 1; i <= 7 - resto; i++) {
        lista.push({ data: new Date(ano, mes, diasNoMes + i), fora: true })
      }
    }
    return lista
  }, [ano, mes, diaInicio])

  function mudarMes(delta) {
    setRef(new Date(ano, mes + (visaoAnual ? delta * 12 : delta), 1))
    setDiaMesSelecionado(null)
  }

  // ‹ › navegam conforme o período escolhido: dia, semana ou mês.
  function navegar(delta) {
    if (modo === 'mes') {
      mudarMes(delta)
      return
    }
    const [anoDia, mesDia, numDia] = diaSelecionado.split('-').map(Number)
    const passo = modo === 'dia' ? delta : delta * 7
    const nova = new Date(anoDia, mesDia - 1, numDia + passo)
    setRef(nova)
    onSelecionarDia(chaveDia(nova.getTime()))
  }

  function selecionarMes(mesEscolhido) {
    const [anoSelecionado, mesSelecionado, diaSelecionadoDoMes] = diaSelecionado.split('-').map(Number)
    const anoAlvo = ref.getFullYear()
    const diaAlvo = anoSelecionado === anoAlvo && mesSelecionado === mesEscolhido + 1
      ? diaSelecionadoDoMes
      : Math.min(diaSelecionadoDoMes, new Date(anoAlvo, mesEscolhido + 1, 0).getDate())
    const novaData = new Date(anoAlvo, mesEscolhido, diaAlvo)
    setRef(novaData)
    onSelecionarDia(chaveDia(novaData.getTime()))
    setDiaMesSelecionado(null)
    setVisaoAnual(false)
  }

  const [anoSel, mesSel, diaSel] = diaSelecionado.split('-').map(Number)
  const dataSel = new Date(anoSel, mesSel - 1, diaSel)
  const rotuloDia = `${NOMES_DIAS[dataSel.getDay()]}, ${diaSel} de ${NOMES_MESES[mesSel - 1].toLowerCase()}`

  const rotuloSeta = modo === 'dia'
    ? ['Dia anterior', 'Próximo dia']
    : modo === 'semana'
      ? ['Semana anterior', 'Próxima semana']
      : visaoAnual
        ? ['Ano anterior', 'Próximo ano']
        : ['Mês anterior', 'Próximo mês']

  const dataCurta = (chave) =>
    new Date(`${chave}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
  const rotuloIntervalo = modo === 'dia'
    ? new Date(`${diaSelecionado}T12:00:00`).toLocaleDateString('pt-BR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })
    : `${dataCurta(diasDaSemana[0])} – ${dataCurta(diasDaSemana[6])}`

  return (
    <section className="page agenda">
      <header className="page-header">
        <div className="agenda-cabecalho">
          <div className="agenda-nav">
            <button type="button" className="icon-btn" aria-label={rotuloSeta[0]} title={rotuloSeta[0]} onClick={() => navegar(-1)}>
              ‹
            </button>
            {modo === 'mes' ? (
              <button
                type="button"
                className="agenda-mes agenda-mes-botao"
                aria-expanded={visaoAnual}
                aria-label={visaoAnual ? `Escolher mês de ${ano}` : `Ver todos os meses de ${ano}`}
                onClick={() => setVisaoAnual((anterior) => !anterior)}
              >
                {visaoAnual ? ano : `${NOMES_MESES[mes]} ${ano}`}
              </button>
            ) : (
              <span className="agenda-mes agenda-periodo">{rotuloIntervalo}</span>
            )}
            <button type="button" className="icon-btn" aria-label={rotuloSeta[1]} title={rotuloSeta[1]} onClick={() => navegar(1)}>
              ›
            </button>
          </div>
          <div className="segmentado agenda-modos" role="group" aria-label="Período exibido na agenda">
            {MODOS_AGENDA.map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                className={modo === valor ? 'is-ativo' : ''}
                aria-pressed={modo === valor}
                onClick={() => {
                  if (valor === 'mes' && modo === 'mes') {
                    setDiaMesSelecionado(null)
                    setVisaoAnual(false)
                    return
                  }
                  setModo(valor)
                  setVisaoAnual(false)
                  if (valor === 'mes') {
                    const [anoDia, mesDia, numDia] = diaSelecionado.split('-').map(Number)
                    setRef(new Date(anoDia, mesDia - 1, numDia))
                    setDiaMesSelecionado(null)
                  }
                }}
              >
                {rotulo}
              </button>
            ))}
          </div>
        </div>
      </header>

      {modo === 'semana' && (
        <section className="agenda-bloco" aria-label="Semana">
          <div className="agenda-dias-semana" aria-hidden="true">
            {diasDaSemana.map((dia) => {
              const [anoDia, mesDia, numDia] = dia.split('-').map(Number)
              return <span key={dia}>{NOMES_DIAS_CURTOS[new Date(anoDia, mesDia - 1, numDia).getDay()]}</span>
            })}
          </div>

          <div className="agenda-grade">
            {diasDaSemana.map((dia) => {
              const [, , numDia] = dia.split('-').map(Number)
              const total = eventosDaSemana.get(dia)?.length ?? 0
              const statusDia = statusPorDia.get(dia)
              const feriado = feriados.get(dia)
              const classes = [
                'agenda-celula',
                dia === hoje ? 'is-hoje' : '',
                dia === diaSelecionado ? 'is-selecionada' : '',
                feriado ? `is-${feriado.tipo}` : '',
              ].filter(Boolean).join(' ')
              return (
                <button
                  key={dia}
                  type="button"
                  className={classes}
                  aria-pressed={dia === diaSelecionado}
                  title={[feriado?.nome, feriado?.tipo === 'facultativo' ? 'Ponto facultativo' : null, total ? `${total} ${total === 1 ? 'agendamento' : 'agendamentos'}` : 'Sem agendamento', resumoStatusDia(statusDia)].filter(Boolean).join(' · ')}
                  onClick={() => onSelecionarDia(dia)}
                >
                  <span className="agenda-dia-numero">{numDia}</span>
                  <LinhaStatus contagem={statusDia} />
                  {feriado && <span className="agenda-feriado-marcador" aria-hidden="true" />}
                </button>
              )
            })}
          </div>

          <div className="agenda-legenda agenda-legenda-status" role="group" aria-label="Status dos agendamentos">
            {STATUS_AGENDA.map(([status, rotulo]) => (
              <span className="agenda-legenda-status-item" key={status}>
                <span className={`agenda-status-cor is-${status}`} aria-hidden="true" />
                {rotulo}
              </span>
            ))}
          </div>
        </section>
      )}

      {modo === 'mes' && (visaoAnual ? (
        <section className="agenda-bloco" aria-label={`Meses de ${ano}`}>
          <div className="agenda-ano-grade">
            {NOMES_MESES.map((nomeMes, indice) => (
              <button
                type="button"
                key={nomeMes}
                className={`agenda-ano-mes nv${nivelDe(porMes[indice])}${indice === mes ? ' is-selecionado' : ''}${ano === new Date().getFullYear() && indice === new Date().getMonth() ? ' is-atual' : ''}${[...feriados.keys()].some((dia) => Number(dia.slice(5, 7)) === indice + 1) ? ' tem-feriado' : ''}`}
                aria-label={`${nomeMes} ${ano}, ${porMes[indice]} ${porMes[indice] === 1 ? 'atividade' : 'atividades'}`}
                onClick={() => selecionarMes(indice)}
              >
                <span>{nomeMes}</span>
                <small>{porMes[indice]}</small>
              </button>
            ))}
          </div>
          <div className="agenda-legenda" aria-hidden="true">
            <span>Menos</span>
            {[0, 1, 2, 3, 4].map((n) => (
              <span key={n} className={`agenda-amostra nv${n}`} />
            ))}
            <span>Mais</span>
          </div>
        </section>
      ) : (
      <section className="agenda-bloco" aria-label="Calendário do mês">
        <div className="agenda-dias-semana" aria-hidden="true">
          {ordemDias.map((dia) => (
            <span key={dia}>{NOMES_DIAS_CURTOS[dia]}</span>
          ))}
        </div>

        <div className="agenda-grade">
          {celulas.map((celula, i) => {
            const chave = chaveDia(celula.data.getTime())
            if (celula.fora) {
              return (
                <span key={i} className="agenda-celula is-fora" aria-hidden="true">
                  <span className="agenda-dia-numero">{celula.data.getDate()}</span>
                </span>
              )
            }
            const statusDia = statusPorDia.get(chave)
            const total = Object.values(statusDia ?? {}).reduce((soma, quantidade) => soma + quantidade, 0)
            const feriado = feriados.get(chave)
            const classe = [
              'agenda-celula',
              chave === hoje ? 'is-hoje' : '',
              chave === diaSelecionado ? 'is-selecionada' : '',
              feriado ? `is-${feriado.tipo}` : '',
            ].filter(Boolean).join(' ')
            return (
              <button
                key={i}
                type="button"
                className={classe}
                aria-pressed={chave === diaSelecionado}
                title={[feriado?.nome, feriado?.tipo === 'facultativo' ? 'Ponto facultativo' : null, total ? `${total} ${total === 1 ? 'atividade' : 'atividades'}` : 'Sem atividade', resumoStatusDia(statusDia)].filter(Boolean).join(' · ')}
                onClick={() => {
                  onSelecionarDia(chave)
                  setDiaMesSelecionado(chave)
                }}
              >
                <span className="agenda-dia-numero">{celula.data.getDate()}</span>
                <LinhaStatus contagem={statusDia} />
                {feriado && <span className="agenda-feriado-marcador" aria-hidden="true" />}
              </button>
            )
          })}
        </div>

        <div className="agenda-legenda agenda-legenda-status" role="group" aria-label="Status dos agendamentos">
          {STATUS_AGENDA.map(([status, rotulo]) => (
            <span className="agenda-legenda-status-item" key={status}>
              <span className={`agenda-status-cor is-${status}`} aria-hidden="true" />
              {rotulo}
            </span>
          ))}
        </div>
      </section>
      ))}

      {modo === 'dia' || (modo === 'mes' && diaMesSelecionado) ? (
      <section className="agenda-bloco agenda-dia" aria-label="Agendamentos do dia selecionado por horário">
        <div className="agenda-titulo-linha">
          <div className="agenda-dia-titulo">
            <h2>{rotuloDia}</h2>
            {feriadoSelecionado && (
              <span className={`agenda-feriado-legenda is-${feriadoSelecionado.tipo}`}>
                {feriadoSelecionado.nome}{feriadoSelecionado.tipo === 'facultativo' ? ' · ponto facultativo' : ''}
              </span>
            )}
          </div>
          <span className="count">
            {doDia.length} {doDia.length === 1 ? 'agendamento' : 'agendamentos'}
          </span>
        </div>

        <MapaHoras data={diaSelecionado} eventos={doDia} onAbrirPagina={onAbrirPagina} />
      </section>
      ) : (
        <section className="agenda-bloco agenda-dia-lista" aria-label={`Agendamentos ${rotuloPeriodoAgenda}`}>
          <h2>Agendamentos {rotuloPeriodoAgenda}</h2>
          {!diasComAgendamentos.length ? (
            <p className="empty">Nenhum agendamento neste período.</p>
          ) : diasComAgendamentos.map((dia) => {
            const eventosDia = eventosPorDia.get(dia)
            const feriado = feriados.get(dia)
            return (
              <section className="agenda-dia-lista-item" key={dia}>
                <div className="agenda-titulo-linha">
                  <div className="agenda-dia-titulo">
                    <h2>{new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}</h2>
                    {feriado && (
                      <span className={`agenda-feriado-legenda is-${feriado.tipo}`}>
                        {feriado.nome}{feriado.tipo === 'facultativo' ? ' · ponto facultativo' : ''}
                      </span>
                    )}
                  </div>
                  <span className="count">
                    {eventosDia.length} {eventosDia.length === 1 ? 'agendamento' : 'agendamentos'}
                  </span>
                </div>
                <MapaHoras data={dia} eventos={eventosDia} onAbrirPagina={onAbrirPagina} />
              </section>
            )
          })}
        </section>
      )}
    </section>
  )
}
