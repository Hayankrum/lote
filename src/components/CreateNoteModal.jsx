import { useEffect, useMemo, useState } from 'react'
import EmojiPicker from './EmojiPicker'
import { chaveDia } from '../lib/datas'
import { aoAlterarInicioSemana, inicioSemana } from '../services/calendario'
import { ORDEM_TIPOS, TIPOS_POST } from '../lib/tipos'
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

export default function CreateNoteModal({ onFechar, onConfirmar }) {
  const hoje = chaveDia()
  const [tipo, setTipo] = useState(null)
  const [titulo, setTitulo] = useState('')
  const [icone, setIcone] = useState('')
  const [categoria, setCategoria] = useState('outros')
  const [quando, setQuando] = useState('hoje')
  const [diasSelecionados, setDiasSelecionados] = useState([])
  const [mesCalendario, setMesCalendario] = useState(hoje)
  const [diaInicioSemana, setDiaInicioSemana] = useState(inicioSemana)
  const [frequencia, setFrequencia] = useState('semanal')
  const [intervalo, setIntervalo] = useState(1)
  const [dataFimRepeticao, setDataFimRepeticao] = useState('')
  const [dataPersonalizada, setDataPersonalizada] = useState('')
  const [horaInicio, setHoraInicio] = useState('')
  const [horaFim, setHoraFim] = useState('')
  const [descricao, setDescricao] = useState('')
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

  useEffect(() => {
    function aoTeclar(evento) {
      if (evento.key !== 'Escape' || salvando) return
      // No passo 2, Esc volta para a escolha de tipo; no passo 1, fecha.
      if (tipo) setTipo(null)
      else onFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [onFechar, salvando, tipo])

  useEffect(() => aoAlterarInicioSemana(() => setDiaInicioSemana(inicioSemana())), [])

  function alternarDia(dia) {
    setDiasSelecionados((atuais) =>
      atuais.includes(dia) ? atuais.filter((item) => item !== dia) : [...atuais, dia].sort()
    )
  }

  async function enviar(evento) {
    evento.preventDefault()
    if (!titulo.trim()) {
      setErro('Informe um título para o post.')
      return
    }
    if (quando === 'dias' && !diasSelecionados.length) {
      setErro('Selecione pelo menos um dia no calendário.')
      return
    }
    if (horaInicio && horaFim && horaFim < horaInicio) {
      setErro('O horário final precisa ser posterior ao horário inicial.')
      return
    }
    if (quando === 'repetir' && !dataFimRepeticao) {
      setErro('Informe uma data de término para a repetição.')
      return
    }
    if (quando === 'repetir' && dataFimRepeticao < (dataPersonalizada || hoje)) {
      setErro('A data final da repetição precisa ser posterior ao início.')
      return
    }

    setErro('')
    setSalvando(true)
    const dataInicio = quando === 'dias'
      ? diasSelecionados[0]
      : quando === 'hoje' ? hoje : dataPersonalizada || hoje
    const dados = {
      tipo,
      titulo: titulo.trim(),
      icone,
      descricao,
      categoria,
      horaInicio,
      horaFim,
      ...(quando === 'dias' ? { diasSelecionados } : {}),
      ...(dataInicio ? { dataInicio } : {}),
      ...(quando === 'repetir'
        ? { repeticao: { frequencia, intervalo, ate: dataFimRepeticao } }
        : {}),
    }
    try {
      await onConfirmar(dados)
    } catch (error) {
      setErro(error.message || 'Não foi possível criar a nota.')
      setSalvando(false)
    }
  }

  const mesRotulo = new Date(`${mesCalendario}-01T12:00:00`).toLocaleDateString('pt-BR', {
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
        aria-label={`Criar ${infoTipo.rotulo.toLowerCase()}`}
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <form onSubmit={enviar}>
          <div className="nota-modal-corpo">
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
                autoFocus
                required
                className="nota-titulo-input"
                maxLength={400}
                value={titulo}
                placeholder={PLACEHOLDER_TIPO[tipo] ?? 'O que vai acontecer?'}
                aria-label="Título"
                onChange={(evento) => setTitulo(evento.target.value)}
              />
            </div>

            {tipo === 'valor' && (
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
                {[
                  ['hoje', 'Hoje'],
                  ['dias', 'Dias'],
                  ['repetir', 'Repetir'],
                ].map(([valor, rotulo]) => (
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
                <label className="nota-repeticao-frequencia">
                  Repetir a cada
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={intervalo}
                    aria-label="Intervalo de repetição"
                    onChange={(evento) => setIntervalo(Math.max(1, Number(evento.target.value) || 1))}
                  />
                  <select value={frequencia} onChange={(evento) => setFrequencia(evento.target.value)} aria-label="Frequência">
                    <option value="diaria">{intervalo === 1 ? 'dia' : 'dias'}</option>
                    <option value="semanal">{intervalo === 1 ? 'semana' : 'semanas'}</option>
                    <option value="mensal">{intervalo === 1 ? 'mês' : 'meses'}</option>
                    <option value="anual">{intervalo === 1 ? 'ano' : 'anos'}</option>
                  </select>
                </label>
                <p className="nota-repeticao-dica">A repetição usa a data de início como referência.</p>
                <label className="campo">
                  Data de término
                  <input
                    type="date"
                    required
                    min={dataPersonalizada || hoje}
                    value={dataFimRepeticao}
                    onChange={(evento) => setDataFimRepeticao(evento.target.value)}
                  />
                </label>
              </div>
            )}

            <details className="nota-detalhes">
              <summary>
                {tipo === 'nota' ? 'Descrição, data e horário' : 'Data e horário'} <span>Opcional</span>
              </summary>
              <div className="nota-detalhes-conteudo">
                {quando === 'repetir' && (
                  <label className="campo">
                    Data de início (opcional)
                    <input
                      type="date"
                      value={dataPersonalizada}
                      onChange={(evento) => setDataPersonalizada(evento.target.value)}
                    />
                    <small>Se deixar em branco, será usada a data de criação da nota.</small>
                  </label>
                )}
                {tipo === 'nota' && (
                  <label className="campo">
                    Descrição (opcional)
                    <textarea
                      rows={3}
                      maxLength={10000}
                      value={descricao}
                      placeholder="Adicione mais detalhes..."
                      onChange={(evento) => setDescricao(evento.target.value)}
                    />
                  </label>
                )}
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
              {salvando ? 'Criando...' : `Criar ${infoTipo.rotulo.toLowerCase()}`}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}
