import { useEffect, useMemo, useState } from 'react'
import EmojiPicker from './EmojiPicker'
import { chaveDia, diasAgendados } from '../lib/datas'
import { aoAlterarInicioSemana, inicioSemana } from '../services/calendario'
import { ORDEM_TIPOS, TIPOS_POST, tipoDaPagina } from '../lib/tipos'
import { CATEGORIAS_GASTOS } from '../lib/gastos'

const NOMES_DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const PLACEHOLDER_TIPO = {
  nota: 'O que vai acontecer?',
  valor: 'Ex.: Gastos mensais, orçamento...',
  tempo: 'Ex.: Horas de estudo',
  lista: 'Ex.: Compras da semana',
  kanban: 'Ex.: Projeto X',
}

function dataDoMes(data, deslocamento) {
  const [ano, mes] = data.split('-').map(Number)
  return new Date(ano, mes - 1 + deslocamento, 1)
}

function chaveData(data) {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
}

function rotuloData(data) {
  return new Date(`${data}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
}

function diasSemanaDeSelecao(dias) {
  return [...new Set(dias.map((dia) => new Date(`${dia}T12:00:00`).getDay()))].sort((a, b) => a - b)
}

function datasBaseRepeticao(paginaInicial, dataInicial) {
  if (Array.isArray(paginaInicial?.diasSelecionados)) return paginaInicial.diasSelecionados
  const repeticao = paginaInicial?.repeticao
  if (!repeticao) return []
  const inicio = dataInicial
  if (repeticao.frequencia === 'semanal' && Array.isArray(repeticao.diasSemana) && repeticao.diasSemana.length) {
    const [ano, mes, dia] = inicio.split('-').map(Number)
    const base = new Date(ano, mes - 1, dia)
    const domingo = new Date(ano, mes - 1, dia - base.getDay())
    return repeticao.diasSemana
      .map((diaSemana) => chaveData(new Date(domingo.getFullYear(), domingo.getMonth(), domingo.getDate() + diaSemana)))
      .sort()
  }
  return [inicio]
}

export default function CreateNoteModal({ onFechar, onConfirmar, paginaInicial }) {
  const hoje = chaveDia()
  const dataInicial = paginaInicial?.dataInicio
    ?? paginaInicial?.dia
    ?? (paginaInicial ? chaveDia(paginaInicial.criadaEm) : hoje)
  const [tipo, setTipo] = useState(paginaInicial ? tipoDaPagina(paginaInicial) : null)
  const [titulo, setTitulo] = useState(paginaInicial?.titulo ?? '')
  const [icone, setIcone] = useState(paginaInicial?.icone ?? '')
  const [categoria, setCategoria] = useState('outros')
  const [quando, setQuando] = useState(
    paginaInicial?.repeticao ? 'repetir' : Array.isArray(paginaInicial?.diasSelecionados) ? 'dias' : paginaInicial ? 'data' : 'hoje'
  )
  const [diasSelecionados, setDiasSelecionados] = useState(() => datasBaseRepeticao(paginaInicial, dataInicial))
  const [mesCalendario, setMesCalendario] = useState(() => (datasBaseRepeticao(paginaInicial, dataInicial)[0] ?? dataInicial))
  const [diaInicioSemana, setDiaInicioSemana] = useState(inicioSemana)
  const [frequencia, setFrequencia] = useState(paginaInicial?.repeticao?.frequencia ?? 'semanal')
  const [intervalo, setIntervalo] = useState(paginaInicial?.repeticao?.intervalo ?? 1)
  const intervaloNum = Math.max(1, Math.min(99, Math.floor(Number(intervalo) || 1)))
  const [dataFimRepeticao, setDataFimRepeticao] = useState(paginaInicial?.repeticao?.ate ?? '')
  const [dataPersonalizada, setDataPersonalizada] = useState(paginaInicial ? dataInicial : '')
  const [dataFimPeriodo, setDataFimPeriodo] = useState(paginaInicial?.dataFim ?? '')
  const [horaInicio, setHoraInicio] = useState(paginaInicial?.horaInicio ?? '')
  const [horaFim, setHoraFim] = useState(paginaInicial?.horaFim ?? '')
  const [pickerAberto, setPickerAberto] = useState(false)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const celulasCalendario = useMemo(() => {
    const [ano, mes] = mesCalendario.split('-').map(Number)
    const offset = (new Date(ano, mes - 1, 1).getDay() - diaInicioSemana + 7) % 7
    const total = new Date(ano, mes, 0).getDate()
    const celulas = Array.from({ length: offset }, (_, indice) => ({
      data: new Date(ano, mes - 1, 1 - offset + indice),
      fora: true,
    }))
    for (let dia = 1; dia <= total; dia++) {
      celulas.push({ data: new Date(ano, mes - 1, dia), fora: false })
    }
    const resto = celulas.length % 7
    if (resto) {
      for (let indice = 1; indice <= 7 - resto; indice++) {
        celulas.push({ data: new Date(ano, mes, indice), fora: true })
      }
    }
    return celulas
  }, [mesCalendario, diaInicioSemana])

  const ordemDias = useMemo(
    () => Array.from({ length: 7 }, (_, indice) => (diaInicioSemana + indice) % 7),
    [diaInicioSemana]
  )

  // Prévia visual da repetição no mês exibido (mesma regra usada pela Agenda).
  const diasRepeticaoNoMes = useMemo(() => {
    if (quando !== 'repetir' || !frequencia || !diasSelecionados.length) return new Set()
    const [ano, mes] = mesCalendario.split('-').map(Number)
    const inicioMes = chaveData(new Date(ano, mes - 1, 1))
    const fimMes = chaveData(new Date(ano, mes, 0))
    const inicioRepeticao = diasSelecionados[0]
    const inicio = inicioMes > inicioRepeticao ? inicioMes : inicioRepeticao
    const fim = dataFimRepeticao && dataFimRepeticao < fimMes ? dataFimRepeticao : fimMes
    if (inicio > fim) return new Set()
    return new Set(diasAgendados({
      dataInicio: inicioRepeticao,
      criadaEm: 0,
      repeticao: { frequencia, intervalo: intervaloNum, ate: dataFimRepeticao || undefined, diasSemana: diasSemanaDeSelecao(diasSelecionados) },
    }, inicio, fim))
  }, [quando, frequencia, intervaloNum, dataFimRepeticao, diasSelecionados, mesCalendario])

  useEffect(() => {
    function aoTeclar(evento) {
      if (evento.key !== 'Escape' || salvando) return
      if (paginaInicial) {
        onFechar()
        return
      }
      // No passo 2, Esc volta para a escolha de tipo; no passo 1, fecha.
      if (tipo) setTipo(null)
      else onFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [onFechar, paginaInicial, salvando, tipo])

  useEffect(() => aoAlterarInicioSemana(() => setDiaInicioSemana(inicioSemana())), [])

  function alternarDia(dia) {
    setDiasSelecionados((atuais) =>
      atuais.includes(dia) ? atuais.filter((item) => item !== dia) : [...atuais, dia].sort()
    )
  }

  function alternarDiaRepeticao(dia) {
    if (frequencia === 'semanal') {
      const diaSemana = new Date(`${dia}T12:00:00`).getDay()
      setDiasSelecionados((atuais) => {
        const jaTem = atuais.some((item) => new Date(`${item}T12:00:00`).getDay() === diaSemana)
        if (jaTem) return atuais.filter((item) => new Date(`${item}T12:00:00`).getDay() !== diaSemana)
        return [...atuais, dia].sort()
      })
      return
    }
    // Para diária/mensal/anual a seleção define o dia de referência.
    setDiasSelecionados((atuais) => (atuais.length === 1 && atuais[0] === dia ? [] : [dia]))
  }

  async function enviar(evento) {
    evento.preventDefault()
    if (quando === 'dias' && !diasSelecionados.length) {
      setErro('Selecione pelo menos um dia no calendário.')
      return
    }
    if (quando === 'repetir' && !diasSelecionados.length) {
      setErro('Selecione os dias que devem se repetir no calendário.')
      return
    }
    if (horaInicio && horaFim && horaFim < horaInicio) {
      setErro('O horário final precisa ser posterior ao horário inicial.')
      return
    }
    if (quando === 'repetir' && intervaloNum < 1) {
      setErro('O intervalo de repetição precisa ser pelo menos 1.')
      return
    }
    if (quando === 'repetir' && !dataFimRepeticao) {
      setErro('Informe uma data de término para a repetição.')
      return
    }
    if (quando === 'repetir' && dataFimRepeticao < diasSelecionados[0]) {
      setErro('A data final da repetição precisa ser posterior ao início.')
      return
    }
    if (quando === 'data' && !dataPersonalizada) {
      setErro('Informe a data do post.')
      return
    }
    if (quando === 'data' && dataFimPeriodo && dataFimPeriodo < dataPersonalizada) {
      setErro('A data final precisa ser posterior à data inicial.')
      return
    }

    setErro('')
    setSalvando(true)
    if (paginaInicial) {
      try {
        await onConfirmar({
          dataInicio: quando === 'dias' || quando === 'repetir' ? diasSelecionados[0] : quando === 'hoje' ? hoje : dataPersonalizada || hoje,
          dataFim: quando === 'data' ? dataFimPeriodo || null : null,
          diasSelecionados: quando === 'dias' ? diasSelecionados : null,
          repeticao: quando === 'repetir'
            ? { frequencia, intervalo: intervaloNum, ate: dataFimRepeticao, diasSemana: diasSemanaDeSelecao(diasSelecionados) }
            : null,
          horaInicio,
          horaFim,
        })
      } catch (error) {
        setErro(error.message || 'Não foi possível atualizar o agendamento.')
        setSalvando(false)
      }
      return
    }

    const dataInicio = quando === 'dias' || quando === 'repetir'
      ? diasSelecionados[0]
      : quando === 'hoje' ? hoje : dataPersonalizada || hoje
    const tituloFinal = titulo.trim() || TIPOS_POST[tipo]?.rotulo || 'Nota'
    const dados = {
      tipo,
      titulo: tituloFinal,
      icone,
      categoria,
      horaInicio,
      horaFim,
      ...(quando === 'dias' ? { diasSelecionados } : {}),
      ...(dataInicio ? { dataInicio } : {}),
      ...(quando === 'repetir'
        ? { repeticao: { frequencia, intervalo: intervaloNum, ate: dataFimRepeticao, diasSemana: diasSemanaDeSelecao(diasSelecionados) } }
        : {}),
    }
    try {
      await onConfirmar(dados)
    } catch (error) {
      setErro(error.message || 'Não foi possível criar a nota.')
      setSalvando(false)
    }
  }

  const mesRotulo = dataDoMes(mesCalendario, 0).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  })

  const infoTipo = tipo ? TIPOS_POST[tipo] : null

  // Passo 1: escolher o tipo do post.
  if (!tipo) {
    return (
      <div className="modal-fundo nota-modal-fundo" onMouseDown={onFechar}>
        <section
          className="modal nota-modal tipo-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Escolher tipo de post"
          onMouseDown={(evento) => evento.stopPropagation()}
        >
          <header className="tipo-modal-topo">
            <h2>Novo post</h2>
            <p>Escolha o tipo de página que quer criar.</p>
          </header>
          <ul className="tipo-lista">
            {ORDEM_TIPOS.map((opcao) => {
              const info = TIPOS_POST[opcao]
              return (
                <li key={opcao}>
                  <button type="button" className="tipo-item" onClick={() => setTipo(opcao)}>
                    <span className="tipo-item-icone" aria-hidden="true">{info.icone}</span>
                    <span className="tipo-item-texto">
                      <strong>{info.rotulo}</strong>
                      <small>{info.descricao}</small>
                    </span>
                    <span className="tipo-item-seta" aria-hidden="true">›</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <footer className="nota-modal-acoes nota-modal-acoes-largas">
            <button type="button" className="btn-secundario" onClick={onFechar}>Cancelar</button>
          </footer>
        </section>
      </div>
    )
  }

  return (
    <div className="modal-fundo nota-modal-fundo" onMouseDown={() => !salvando && onFechar()}>
      <section
        className="modal nota-modal"
        role="dialog"
        aria-modal="true"
        aria-label={paginaInicial ? 'Editar data e horário' : `Criar ${infoTipo.rotulo.toLowerCase()}`}
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <form onSubmit={enviar}>
          <div className="nota-modal-corpo">
            {paginaInicial ? (
              <header className="tipo-modal-topo">
                <h2>Editar data e horário</h2>
                <p>{paginaInicial.titulo || 'Sem título'}</p>
              </header>
            ) : (
              <>
                <div className="nota-tipo-linha">
                  <button
                    type="button"
                    className="button-link nota-voltar-tipo"
                    disabled={salvando}
                    onClick={() => setTipo(null)}
                  >
                    ← Tipo
                  </button>
                  <span className="nota-tipo-atual">
                    <span aria-hidden="true">{infoTipo.icone}</span> {infoTipo.rotulo}
                  </span>
                </div>
                <div className="nota-titulo-linha">
                  <div className="nota-icone-wrap">
                    <button
                      type="button"
                      className="nota-icone"
                      aria-label="Escolher ícone"
                      aria-expanded={pickerAberto}
                      onClick={() => setPickerAberto((aberto) => !aberto)}
                    >
                      {icone || '😊'}
                    </button>
                    {pickerAberto && (
                      <EmojiPicker
                        comRemover={Boolean(icone)}
                        onEscolher={(valor) => {
                          setIcone(valor)
                          setPickerAberto(false)
                        }}
                      />
                    )}
                  </div>
                  <input
                    className="nota-titulo-input"
                    maxLength={400}
                    value={titulo}
                    placeholder={PLACEHOLDER_TIPO[tipo] ?? 'O que vai acontecer?'}
                    aria-label="Título (opcional)"
                    onChange={(evento) => setTitulo(evento.target.value)}
                  />
                </div>
              </>
            )}

            {!paginaInicial && tipo === 'valor' && (
              <label className="campo">
                Tipo de gasto
                <select
                  className="select-controle"
                  value={categoria}
                  aria-label="Tipo de gasto"
                  onChange={(evento) => setCategoria(evento.target.value)}
                >
                  {CATEGORIAS_GASTOS.map((item) => (
                    <option key={item.id} value={item.id}>{item.rotulo}</option>
                  ))}
                </select>
              </label>
            )}

            <fieldset className="nota-quando">
              <legend>Quando</legend>
              <div className="segmentado nota-opcoes-quando" role="group" aria-label="Quando vai acontecer?">
                {(paginaInicial
                  ? [['data', 'Uma data'], ['dias', 'Dias'], ['repetir', 'Repetir']]
                  : [
                  ['hoje', 'Hoje'],
                  ['dias', 'Dias'],
                  ['repetir', 'Repetir'],
                  ]).map(([valor, rotulo]) => (
                  <button
                    key={valor}
                    type="button"
                    className={quando === valor ? 'is-ativo' : ''}
                    aria-pressed={quando === valor}
                    onClick={() => {
                      setQuando(valor)
                      setErro('')
                    }}
                  >
                    {rotulo}
                  </button>
                ))}
              </div>
            </fieldset>

            {quando === 'data' && (
              <div className="nota-campos-grade">
                <label className="campo">
                  Data
                  <input
                    type="date"
                    required
                    value={dataPersonalizada}
                    onChange={(evento) => setDataPersonalizada(evento.target.value)}
                  />
                </label>
                <label className="campo">
                  Até (opcional)
                  <input
                    type="date"
                    min={dataPersonalizada}
                    value={dataFimPeriodo}
                    onChange={(evento) => setDataFimPeriodo(evento.target.value)}
                  />
                </label>
              </div>
            )}

            {quando === 'dias' && (
              <div className="nota-calendario">
                <header className="agenda-nav">
                  <button type="button" className="icon-btn" aria-label="Mês anterior" onClick={() => setMesCalendario(chaveData(dataDoMes(mesCalendario, -1)))}>‹</button>
                  <strong className="agenda-mes">{mesRotulo}</strong>
                  <button type="button" className="icon-btn" aria-label="Próximo mês" onClick={() => setMesCalendario(chaveData(dataDoMes(mesCalendario, 1)))}>›</button>
                </header>
                <div className="agenda-dias-semana" aria-hidden="true">
                  {ordemDias.map((dia) => <span key={dia}>{NOMES_DIAS_CURTOS[dia]}</span>)}
                </div>
                <div className="agenda-grade nota-calendario-grade">
                  {celulasCalendario.map((celula, indice) => {
                    const dia = chaveData(celula.data)
                    if (celula.fora) {
                      return (
                        <span key={`fora-${indice}`} className="agenda-celula is-fora" aria-hidden="true">
                          <span className="agenda-dia-numero">{celula.data.getDate()}</span>
                        </span>
                      )
                    }
                    return (
                    <button
                      type="button"
                      key={dia}
                      className={[
                        'agenda-celula',
                        'nv0',
                        diasSelecionados.includes(dia) ? 'is-selecionada' : '',
                        dia === hoje ? 'is-hoje' : '',
                      ].filter(Boolean).join(' ')}
                      aria-pressed={diasSelecionados.includes(dia)}
                      aria-label={new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { dateStyle: 'full' })}
                      onClick={() => alternarDia(dia)}
                    >
                      <span className="agenda-dia-numero">{celula.data.getDate()}</span>
                      {diasSelecionados.includes(dia) && (
                        <span className="agenda-status-linha" aria-hidden="true">
                          <span className="is-pendente" />
                        </span>
                      )}
                    </button>
                    )
                  })}
                </div>
                <p className="nota-selecao-resumo">
                  {diasSelecionados.length
                    ? `${diasSelecionados.length} ${diasSelecionados.length === 1 ? 'dia selecionado' : 'dias selecionados'}: ${diasSelecionados.map(rotuloData).join(', ')}`
                    : 'Toque nos dias em que vai acontecer.'}
                </p>
              </div>
            )}

            {quando === 'repetir' && (
              <div className="nota-repeticao">
                <div className="nota-calendario">
                  <header className="agenda-nav">
                    <button type="button" className="icon-btn" aria-label="Mês anterior" onClick={() => setMesCalendario(chaveData(dataDoMes(mesCalendario, -1)))}>‹</button>
                    <strong className="agenda-mes">{mesRotulo}</strong>
                    <button type="button" className="icon-btn" aria-label="Próximo mês" onClick={() => setMesCalendario(chaveData(dataDoMes(mesCalendario, 1)))}>›</button>
                  </header>
                  <div className="agenda-dias-semana" aria-hidden="true">
                    {ordemDias.map((dia) => <span key={dia}>{NOMES_DIAS_CURTOS[dia]}</span>)}
                  </div>
                  <div className="agenda-grade nota-calendario-grade">
                    {celulasCalendario.map((celula, indice) => {
                      const dia = chaveData(celula.data)
                      if (celula.fora) {
                        return (
                          <span key={`fora-${indice}`} className="agenda-celula is-fora" aria-hidden="true">
                            <span className="agenda-dia-numero">{celula.data.getDate()}</span>
                          </span>
                        )
                      }
                      const selecionado = diasSelecionados.includes(dia)
                      const ocorrencia = !selecionado && diasRepeticaoNoMes.has(dia)
                      return (
                        <button
                          type="button"
                          key={dia}
                          className={[
                            'agenda-celula',
                            'nv0',
                            selecionado ? 'is-selecionada' : '',
                            ocorrencia ? 'is-ocorrencia' : '',
                            dia === hoje ? 'is-hoje' : '',
                          ].filter(Boolean).join(' ')}
                          aria-pressed={selecionado}
                          aria-label={`${new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { dateStyle: 'full' })}${selecionado ? ', dia base selecionado' : ocorrencia ? ', dia gerado pela repetição' : ''}`}
                          onClick={() => alternarDiaRepeticao(dia)}
                        >
                          <span className="agenda-dia-numero">{celula.data.getDate()}</span>
                          {(selecionado || ocorrencia) && (
                            <span className="agenda-status-linha" aria-hidden="true">
                              <span className="is-pendente" />
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                  <p className="nota-selecao-resumo">
                    {diasSelecionados.length
                      ? `${diasSelecionados.length} ${diasSelecionados.length === 1 ? 'dia base selecionado' : 'dias base selecionados'}${frequencia === 'semanal' ? ` (${diasSemanaDeSelecao(diasSelecionados).map((d) => NOMES_DIAS_CURTOS[d]).join(', ')})` : ''}.`
                      : 'Selecione no calendário os dias que devem se repetir.'}
                  </p>
                </div>
                <label className="nota-repeticao-frequencia">
                  Repetir a cada
                  <input
                    type="number"
                    min="1"
                    max="99"
                    inputMode="numeric"
                    value={intervalo}
                    aria-label="Intervalo de repetição"
                    onChange={(evento) => {
                      const valor = evento.target.value
                      if (valor === '') {
                        setIntervalo('')
                        return
                      }
                      const numero = Math.floor(Number(valor))
                      if (!Number.isFinite(numero)) return
                      setIntervalo(String(Math.max(1, Math.min(99, numero))))
                    }}
                    onBlur={() => {
                      if (intervalo === '' || Number(intervalo) < 1) setIntervalo(1)
                    }}
                  />
                  <select
                    value={frequencia}
                    onChange={(evento) => {
                      const nova = evento.target.value
                      setFrequencia(nova)
                      if (nova !== 'semanal') setDiasSelecionados((atuais) => atuais.slice(0, 1))
                    }}
                    aria-label="Frequência"
                  >
                    <option value="diaria">{intervaloNum === 1 ? 'dia' : 'dias'}</option>
                    <option value="semanal">{intervaloNum === 1 ? 'semana' : 'semanas'}</option>
                    <option value="mensal">{intervaloNum === 1 ? 'mês' : 'meses'}</option>
                    <option value="anual">{intervaloNum === 1 ? 'ano' : 'anos'}</option>
                  </select>
                </label>
                <p className="nota-repeticao-dica">
                  {frequencia === 'semanal'
                    ? 'Os dias da semana selecionados serão repetidos na frequência escolhida. Os dias marcados no calendário mostram a prévia.'
                    : 'O dia selecionado é a referência da repetição. Os dias marcados no calendário mostram a prévia.'}
                </p>
                <label className="campo">
                  Data de término
                  <input
                    type="date"
                    required
                    min={diasSelecionados[0] || hoje}
                    value={dataFimRepeticao}
                    onChange={(evento) => setDataFimRepeticao(evento.target.value)}
                  />
                </label>
              </div>
            )}

            <details className="nota-detalhes" open={Boolean(paginaInicial)}>
              <summary>
                {paginaInicial || quando === 'repetir' ? 'Horário' : 'Data e horário'}
                {!paginaInicial && <span>Opcional</span>}
              </summary>
              <div className="nota-detalhes-conteudo">
                <div className="nota-campos-grade">
                  <label className="campo">
                    Horário inicial
                    <input type="time" value={horaInicio} onChange={(evento) => setHoraInicio(evento.target.value)} />
                  </label>
                  <label className="campo">
                    Horário final
                    <input type="time" value={horaFim} onChange={(evento) => setHoraFim(evento.target.value)} />
                  </label>
                </div>
              </div>
            </details>

            {erro && <p className="nota-erro" role="alert">{erro}</p>}
          </div>

          <footer className="nota-modal-acoes nota-modal-acoes-largas">
            <button type="button" className="btn-secundario" onClick={onFechar} disabled={salvando}>Cancelar</button>
            <button type="submit" className="btn-primario" disabled={salvando}>
              {salvando ? (paginaInicial ? 'Salvando...' : 'Criando...') : paginaInicial ? 'Salvar alterações' : `Criar ${infoTipo.rotulo.toLowerCase()}`}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}
