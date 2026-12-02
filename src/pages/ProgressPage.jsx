import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { chaveDia, diaDaPagina, rotuloDia } from '../lib/datas'
import { ORDEM_TIPOS, TIPOS_POST, tipoDaPagina } from '../lib/tipos'

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function diaAtras(hoje, deslocamento) {
  const [ano, mes, dia] = hoje.split('-').map(Number)
  return chaveDia(new Date(ano, mes - 1, dia - deslocamento).getTime())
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

  const progresso = useMemo(() => {
    const ativas = (paginas ?? []).filter((pagina) => !pagina.lixeira)
    const porId = new Map(ativas.map((pagina) => [pagina.id, pagina]))
    const dias = new Map()
    const [anoSelecionado, mesSelecionado, diaDoMes] = diaSelecionado.split('-').map(Number)
    const inicioPeriodo = new Date(anoSelecionado, mesSelecionado - 1, diaDoMes - 6).getTime()
    const fimPeriodo = new Date(anoSelecionado, mesSelecionado - 1, diaDoMes + 1).getTime()
    const horarios = Array.from({ length: 12 }, (_, indice) => ({
      hora: indice * 2,
      total: 0,
    }))

    for (const pagina of ativas) {
      const diaDaNota = diaDaPagina(pagina, porId)
      if (!diaDaNota) continue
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
    const diasAtivos = new Set(dias.keys())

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

        {totalConcluidas === 0 ? (
          <p className="empty">Nenhuma atividade concluída ainda.</p>
        ) : (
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
        )}
      </section>
    </section>
  )
}
