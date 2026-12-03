import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { chaveDia, diaDaPagina, rotuloDia } from '../lib/datas'
import { formatarNumero } from '../lib/formatos'
import { ORDEM_TIPOS, TIPOS_POST, tipoDaPagina } from '../lib/tipos'
import { CATEGORIAS_GASTOS, categoriaGasto } from '../lib/gastos'

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function diaAtras(hoje, deslocamento) {
  const [ano, mes, dia] = hoje.split('-').map(Number)
  return chaveDia(new Date(ano, mes - 1, dia - deslocamento).getTime())
}

function diasUltimosSete(ultimoDia) {
  return Array.from({ length: 7 }, (_, index) => {
    const dia = diaAtras(ultimoDia, 6 - index)
    return { dia, diaSemana: DIAS[new Date(`${dia}T12:00:00`).getDay()] }
  })
}

function diasProximosSete(primeiroDia) {
  return Array.from({ length: 7 }, (_, index) => {
    const dia = diaAtras(primeiroDia, -index)
    return { dia, diaSemana: DIAS[new Date(`${dia}T12:00:00`).getDay()] }
  })
}

function sequenciaAtual(diasAtivos, hoje) {
  let deslocamento = diasAtivos.has(hoje) ? 0 : 1
  if (!diasAtivos.has(diaAtras(hoje, deslocamento))) return 0

  let total = 0
  while (diasAtivos.has(diaAtras(hoje, deslocamento))) {
    total += 1
    deslocamento += 1
  }
  return total
}

export default function ProgressPage({ dia: diaSelecionado, onAbrirDia }) {
  const paginas = useLiveQuery(() => db.paginas.toArray(), [])

  // Contagem de atividades concluídas em cada tipo (para o gráfico de barras).
  const contagensPorTipo = useMemo(() => {
    const contagens = new Map(ORDEM_TIPOS.map((tipo) => [tipo, 0]))
    for (const pagina of paginas ?? []) {
      if (pagina.lixeira || !pagina.concluida) continue
      const tipo = tipoDaPagina(pagina)
      contagens.set(tipo, (contagens.get(tipo) ?? 0) + 1)
    }
    return ORDEM_TIPOS.map((tipo) => ({ tipo, total: contagens.get(tipo) ?? 0 }))
  }, [paginas])

  const totalConcluidas = contagensPorTipo.reduce((soma, tipo) => soma + tipo.total, 0)
  const maiorTipo = Math.max(1, ...contagensPorTipo.map((tipo) => tipo.total))
  const gastos = useMemo(() => {
    const pagosPorCategoria = new Map(CATEGORIAS_GASTOS.map((categoria) => [categoria.id, 0]))
    const previstosPorCategoria = new Map(CATEGORIAS_GASTOS.map((categoria) => [categoria.id, 0]))
    const diasPagos = new Set(diasUltimosSete(diaSelecionado).map(({ dia }) => dia))
    const diasPrevistos = new Set(diasProximosSete(diaSelecionado).map(({ dia }) => dia))

    for (const pagina of paginas ?? []) {
      if (pagina.lixeira || tipoDaPagina(pagina) !== 'valor' || pagina.valor?.modo !== 'gastos') continue
      for (const lancamento of pagina.valor.lancamentos ?? []) {
        const total = Number(lancamento.valor)
        if (!Number.isFinite(total) || total <= 0) continue
        const categoria = categoriaGasto(lancamento.categoria ?? pagina.valor.categoria).id
        const centavos = Math.round(total * 100)
        if (lancamento.pagoEm && diasPagos.has(lancamento.pagoEm)) {
          pagosPorCategoria.set(categoria, pagosPorCategoria.get(categoria) + centavos)
        } else if (lancamento.tipo === 'conta' && !lancamento.pagoEm && diasPrevistos.has(lancamento.data)) {
          previstosPorCategoria.set(categoria, previstosPorCategoria.get(categoria) + centavos)
        }
      }
    }

    const resumir = (totais) => CATEGORIAS_GASTOS.map((categoria) => ({
      ...categoria,
      centavos: totais.get(categoria.id) ?? 0,
    }))
    const pagos = resumir(pagosPorCategoria)
    const previstos = resumir(previstosPorCategoria)
    const totalPagoCentavos = pagos.reduce((soma, categoria) => soma + categoria.centavos, 0)
    const totalPrevistoCentavos = previstos.reduce((soma, categoria) => soma + categoria.centavos, 0)
    return {
      pagos,
      previstos,
      totalPago: totalPagoCentavos / 100,
      totalPrevisto: totalPrevistoCentavos / 100,
      totalPagoCentavos,
    }
  }, [paginas, diaSelecionado])

  const progresso = useMemo(() => {
    const ativas = (paginas ?? []).filter((pagina) => !pagina.lixeira)
    const porId = new Map(ativas.map((pagina) => [pagina.id, pagina]))
    const dias = new Map()
    const [anoSelecionado, mesSelecionado, diaDoMes] = diaSelecionado.split('-').map(Number)
    const inicioPeriodo = new Date(anoSelecionado, mesSelecionado - 1, diaDoMes - 6).getTime()
    const fimPeriodo = new Date(anoSelecionado, mesSelecionado - 1, diaDoMes + 1).getTime()
    const diasAtivos = new Set()
    const horarios = Array.from({ length: 12 }, (_, indice) => ({
      hora: indice * 2,
      total: 0,
    }))

    for (const pagina of ativas) {
      const diaDaNota = diaDaPagina(pagina, porId)
      if (!diaDaNota) continue
      diasAtivos.add(diaDaNota)
      const registro = dias.get(diaDaNota) ?? { notas: 0, tarefas: 0, concluidas: 0, paginas: [] }
      registro.notas += 1
      registro.paginas.push(pagina)
      for (const bloco of pagina.blocos ?? []) {
        if (bloco.tipo !== 'tarefa') continue
        registro.tarefas += 1
        if (bloco.checked) registro.concluidas += 1
      }
      // Itens de lista também contam como tarefas.
      for (const item of pagina.lista?.itens ?? []) {
        registro.tarefas += 1
        if (item.checked) registro.concluidas += 1
      }
      dias.set(diaDaNota, registro)

      const eventos = pagina.atualizadaEm === pagina.criadaEm
        ? [pagina.criadaEm]
        : [pagina.criadaEm, pagina.atualizadaEm]
      for (const timestamp of eventos) {
        if (timestamp < inicioPeriodo || timestamp >= fimPeriodo) continue
        const indice = Math.floor(new Date(timestamp).getHours() / 2)
        horarios[indice].total += 1
      }
    }

    const semana = Array.from({ length: 7 }, (_, index) => {
      const diaSemana = diaAtras(diaSelecionado, 6 - index)
      const registro = dias.get(diaSemana) ?? { notas: 0, tarefas: 0, concluidas: 0, paginas: [] }
      return {
        dia: diaSemana,
        notas: registro.notas,
        tarefas: registro.tarefas,
        concluidas: registro.concluidas,
        diaSemana: DIAS[new Date(`${diaSemana}T12:00:00`).getDay()],
      }
    })
    const atual = dias.get(diaSelecionado) ?? { notas: 0, tarefas: 0, concluidas: 0, paginas: [] }
    const maiorAtividade = Math.max(1, ...semana.map((dia) => dia.notas))
    return {
      semana,
      atual,
      maiorAtividade,
      horarios,
      maiorHorario: Math.max(1, ...horarios.map((horario) => horario.total)),
      sequencia: sequenciaAtual(diasAtivos, diaSelecionado),
    }
  }, [paginas, diaSelecionado])

  const percentualTarefas = progresso.atual.tarefas
    ? Math.round((progresso.atual.concluidas / progresso.atual.tarefas) * 100)
    : 0

  return (
    <section className="page progresso">
      <section className="progresso-resumo" aria-label={`Resumo de ${rotuloDia(diaSelecionado)}`}>
        <article className="progresso-cartao">
          <span className="progresso-cartao-rotulo">Posts</span>
          <strong>{progresso.atual.notas}</strong>
        </article>
        <article className="progresso-cartao">
          <span className="progresso-cartao-rotulo">Tarefas</span>
          <strong>{progresso.atual.concluidas}<small> / {progresso.atual.tarefas}</small></strong>
          {progresso.atual.tarefas > 0 && <span className="progresso-cartao-ajuda">{percentualTarefas}%</span>}
        </article>
        <article className="progresso-cartao">
          <span className="progresso-cartao-rotulo">Sequência</span>
          <strong>{progresso.sequencia}</strong>
          <span className="progresso-cartao-ajuda">dias</span>
        </article>
      </section>

      <section className="progresso-bloco">
        <div className="progresso-bloco-cabecalho">
          <div>
            <h2>Atividade da semana</h2>
            <p>Posts criados em cada dia</p>
          </div>
        </div>
        <div className="progresso-grafico" role="list" aria-label="Posts criados nos últimos sete dias">
          {progresso.semana.map((dia) => {
            const altura = dia.notas ? Math.max(8, (dia.notas / progresso.maiorAtividade) * 100) : 0
            return (
              <button
                type="button"
                className={`progresso-dia${dia.dia === diaSelecionado ? ' is-hoje' : ''}`}
                key={dia.dia}
                role="listitem"
                aria-label={`${rotuloDia(dia.dia)}: ${dia.notas} ${dia.notas === 1 ? 'post' : 'posts'}`}
                title={`${dia.notas} ${dia.notas === 1 ? 'post' : 'posts'} — ${rotuloDia(dia.dia)}`}
                onClick={() => onAbrirDia(dia.dia)}
              >
                <span className="progresso-barra-area">
                  <span className="progresso-barra" style={{ height: `${altura}%` }} />
                </span>
                <strong>{dia.notas}</strong>
                <span>{dia.diaSemana}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="progresso-bloco">
        <div className="progresso-bloco-cabecalho">
          <div>
            <h2>Atividade por horário</h2>
            <p>Criações e edições · últimos 7 dias</p>
          </div>
        </div>
        <div className="progresso-horarios" role="list" aria-label="Atividade por faixa de duas horas nos últimos sete dias">
          {progresso.horarios.map(({ hora, total }) => {
            const altura = total ? Math.max(8, (total / progresso.maiorHorario) * 100) : 0
            return (
              <div
                className="progresso-horario"
                key={hora}
                role="listitem"
                aria-label={`${String(hora).padStart(2, '0')} horas: ${total} ${total === 1 ? 'atividade' : 'atividades'}`}
                title={`${total} ${total === 1 ? 'atividade' : 'atividades'} entre ${String(hora).padStart(2, '0')}:00 e ${String(hora + 2).padStart(2, '0')}:00`}
              >
                <span className="progresso-horario-area">
                  <span className="progresso-horario-barra" style={{ height: `${altura}%` }} />
                </span>
                <strong>{total}</strong>
                <span>{String(hora).padStart(2, '0')}</span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="progresso-bloco" aria-label="Gastos por categoria">
        <div className="progresso-bloco-cabecalho">
          <div>
            <h2>Gastos</h2>
            <p>Distribuição dos gastos pagos nos últimos 7 dias</p>
          </div>
          <span className="progresso-gastos-totais">
            R$ {formatarNumero(gastos.totalPago, 2)}
          </span>
        </div>
        <div className="progresso-gastos-barra-segmentada" role="img" aria-label="Distribuição dos gastos pagos por categoria">
          {gastos.pagos.filter((categoria) => categoria.centavos > 0).map((categoria) => (
            <span
              key={categoria.id}
              style={{
                backgroundColor: categoria.cor,
                width: `${(categoria.centavos / gastos.totalPagoCentavos) * 100}%`,
              }}
              title={`${categoria.rotulo}: ${formatarNumero(categoria.centavos / 100, 2)} reais`}
            />
          ))}
        </div>
        <ul className="progresso-gastos-categorias">
          {gastos.pagos.map((categoria) => (
            <li key={categoria.id}>
              <span className="progresso-gastos-nome">
                <i style={{ backgroundColor: categoria.cor }} />
                {categoria.rotulo}
              </span>
              <strong>R$ {formatarNumero(categoria.centavos / 100, 2)}</strong>
              <span>
                {gastos.totalPagoCentavos
                  ? `${((categoria.centavos / gastos.totalPagoCentavos) * 100).toFixed(1).replace('.', ',')}%`
                  : '0,0%'}
              </span>
            </li>
          ))}
        </ul>
        <section className="progresso-contas-pendentes" aria-label="Contas pendentes">
          <div>
            <h3>Contas pendentes · próximos 7 dias</h3>
            <strong>R$ {formatarNumero(gastos.totalPrevisto, 2)}</strong>
          </div>
          <p>
            {gastos.previstos.some((categoria) => categoria.centavos > 0)
              ? gastos.previstos.filter((categoria) => categoria.centavos > 0)
                .map((categoria) => `${categoria.rotulo}: R$ ${formatarNumero(categoria.centavos / 100, 2)}`)
                .join(' · ')
              : 'Nenhuma conta prevista.'}
          </p>
        </section>
      </section>

      <section className="progresso-bloco" aria-label="Atividades concluídas por tipo">
        <div className="progresso-bloco-cabecalho">
          <div>
            <h2>Atividades concluídas</h2>
            <p>Registros por tipo</p>
          </div>
          <span className="count">
            {totalConcluidas} {totalConcluidas === 1 ? 'concluída' : 'concluídas'}
          </span>
        </div>

        <ul className="progresso-tipos">
          {contagensPorTipo.map(({ tipo, total }) => {
            const info = TIPOS_POST[tipo]
            const largura = total ? Math.max(4, (total / maiorTipo) * 100) : 0
            return (
              <li className="progresso-tipo-linha" key={tipo}>
                <span className="progresso-tipo-rotulo">
                  <span className="progresso-tipo-icone" aria-hidden="true">{info.icone}</span>
                  <span className="progresso-tipo-nome">{info.rotulo}</span>
                </span>
                <span className="progresso-tipo-barra-area">
                  <span
                    className="progresso-tipo-barra"
                    style={{ width: `${largura}%` }}
                    title={`${total} ${total === 1 ? 'concluída' : 'concluídas'}`}
                  />
                </span>
                <strong className={`progresso-tipo-total${total ? '' : ' is-vazio'}`}>{total}</strong>
              </li>
            )
          })}
        </ul>
      </section>
    </section>
  )
}
