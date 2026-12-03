import { useState } from 'react'
import { chaveDia, ehChaveDia } from '../../lib/datas'
import { entradasOrdenadas } from '../../lib/tipos'
import { formatarNumero } from '../../lib/formatos'
import { useDadosTipo } from '../../hooks/useDadosTipo'
import { CATEGORIAS_GASTOS, categoriaGasto } from '../../lib/gastos'

const MAX_ENTRADAS = 60

export default function ValorView({ pagina, onAviso }) {
  const [valor, alterar] = useDadosTipo(pagina, 'valor', { unidade: '', entradas: [] }, onAviso)
  const [entrada, setEntrada] = useState('')
  const [erro, setErro] = useState('')
  const [tipoLancamento, setTipoLancamento] = useState('gasto')
  const [descricaoLancamento, setDescricaoLancamento] = useState('')
  const [valorLancamento, setValorLancamento] = useState('')
  const [dataLancamento, setDataLancamento] = useState(chaveDia())
  const [categoriaLancamento, setCategoriaLancamento] = useState(valor.categoria ?? 'outros')
  const [erroGasto, setErroGasto] = useState('')

  const entradas = entradasOrdenadas(valor)
  const lancamentos = Array.isArray(valor.lancamentos) ? valor.lancamentos : []
  const modo = valor.modo === 'gastos' ? 'gastos' : 'indicador'
  const atual = entradas[entradas.length - 1]
  const anterior = entradas[entradas.length - 2]
  const variacao = atual && anterior ? atual.valor - anterior.valor : null
  const unidade = valor.unidade ?? ''

  function parseNumero(texto) {
    const limpo = texto.trim().replace(/\./g, '').replace(',', '.')
    if (!limpo || !/^-?\d*\.?\d+$/.test(limpo)) return null
    const numero = Number(limpo)
    return Number.isFinite(numero) ? numero : null
  }

  function parseMoeda(texto) {
    const limpo = texto.trim().replace(/\s/g, '')
    const normalizado = limpo.includes(',')
      ? limpo.replace(/\./g, '').replace(',', '.')
      : limpo
    if (!/^\d*\.?\d+$/.test(normalizado)) return null
    const numero = Number(normalizado)
    return Number.isFinite(numero) ? numero : null
  }

  function registrar(evento) {
    evento.preventDefault()
    const numero = parseNumero(entrada)
    if (numero == null) {
      setErro('Informe um número válido, ex.: 72,5')
      return
    }
    const dia = chaveDia()
    const entradasNovas = entradas.filter((item) => item.dia !== dia)
    entradasNovas.push({ dia, valor: numero })
    entradasNovas.sort((a, b) => a.dia.localeCompare(b.dia))
    // Mantém só as mais recentes para o registro não crescer sem limite.
    alterar({ ...valor, entradas: entradasNovas.slice(-MAX_ENTRADAS) }, true)
    setEntrada('')
    setErro('')
  }

  function excluirEntrada(dia) {
    alterar({ ...valor, entradas: entradas.filter((item) => item.dia !== dia) }, true)
  }

  function definirModo(novoModo) {
    alterar({ ...valor, modo: novoModo }, true)
  }

  function registrarLancamento(evento) {
    evento.preventDefault()
    const numero = parseMoeda(valorLancamento)
    if (!descricaoLancamento.trim()) {
      setErroGasto('Informe uma descrição.')
      return
    }
    if (numero == null || numero <= 0) {
      setErroGasto('Informe um valor maior que zero.')
      return
    }
    if (!ehChaveDia(dataLancamento)) {
      setErroGasto('Informe uma data válida.')
      return
    }

    const lancamento = {
      id: crypto.randomUUID(),
      tipo: tipoLancamento,
      categoria: categoriaLancamento,
      descricao: descricaoLancamento.trim(),
      valor: Math.round(numero * 100) / 100,
      data: dataLancamento,
      pagoEm: tipoLancamento === 'gasto' ? dataLancamento : null,
    }
    alterar({ ...valor, modo: 'gastos', lancamentos: [...lancamentos, lancamento] }, true)
    setDescricaoLancamento('')
    setValorLancamento('')
    setDataLancamento(chaveDia())
    setErroGasto('')
  }

  function alternarPagamento(lancamento) {
    const pagoEm = lancamento.pagoEm ? null : chaveDia()
    alterar({
      ...valor,
      lancamentos: lancamentos.map((item) =>
        item.id === lancamento.id ? { ...item, pagoEm } : item
      ),
    }, true)
  }

  function excluirLancamento(id) {
    alterar({ ...valor, lancamentos: lancamentos.filter((item) => item.id !== id) }, true)
  }

  // Gráfico: maior e menor valor definem a escala das barras.
  const ultimas = entradas.slice(-14)
  const maximo = Math.max(...ultimas.map((item) => item.valor))
  const minimo = Math.min(...ultimas.map((item) => item.valor))
  const faixa = maximo - minimo

  return (
    <div className="tipo-view valor-view">
      <div className="segmentado valor-modos" role="group" aria-label="Modo de registro">
        <button
          type="button"
          className={modo === 'indicador' ? 'is-ativo' : ''}
          aria-pressed={modo === 'indicador'}
          onClick={() => definirModo('indicador')}
        >
          Indicador
        </button>
        <button
          type="button"
          className={modo === 'gastos' ? 'is-ativo' : ''}
          aria-pressed={modo === 'gastos'}
          onClick={() => definirModo('gastos')}
        >
          Gastos
        </button>
      </div>

      {modo === 'gastos' ? (
        <div className="gastos-view">
          <form className="gastos-form" onSubmit={registrarLancamento}>
            <h2>Registrar gasto ou conta</h2>
            <div className="segmentado" role="group" aria-label="Tipo de lançamento">
              <button
                type="button"
                className={tipoLancamento === 'gasto' ? 'is-ativo' : ''}
                aria-pressed={tipoLancamento === 'gasto'}
                onClick={() => setTipoLancamento('gasto')}
              >
                Gasto pago
              </button>
              <button
                type="button"
                className={tipoLancamento === 'conta' ? 'is-ativo' : ''}
                aria-pressed={tipoLancamento === 'conta'}
                onClick={() => setTipoLancamento('conta')}
              >
                Conta a pagar
              </button>
            </div>
            <label className="campo">
              Descrição
              <input
                value={descricaoLancamento}
                maxLength={120}
                placeholder={tipoLancamento === 'conta' ? 'Ex.: Energia' : 'Ex.: Mercado'}
                onChange={(evento) => {
                  setDescricaoLancamento(evento.target.value)
                  setErroGasto('')
                }}
              />
            </label>
            <div className="gastos-form-linha">
              <label className="campo">
                Tipo de gasto
                <select
                  className="select-controle"
                  value={categoriaLancamento}
                  onChange={(evento) => setCategoriaLancamento(evento.target.value)}
                >
                  {CATEGORIAS_GASTOS.map((item) => (
                    <option key={item.id} value={item.id}>{item.rotulo}</option>
                  ))}
                </select>
              </label>
              <label className="campo">
                Valor (R$)
                <input
                  value={valorLancamento}
                  inputMode="decimal"
                  placeholder="0,00"
                  onChange={(evento) => {
                    setValorLancamento(evento.target.value)
                    setErroGasto('')
                  }}
                />
              </label>
              <label className="campo">
                {tipoLancamento === 'conta' ? 'Vencimento' : 'Data'}
                <input
                  type="date"
                  value={dataLancamento}
                  onChange={(evento) => setDataLancamento(evento.target.value)}
                />
              </label>
            </div>
            {erroGasto && <p className="tipo-erro" role="alert">{erroGasto}</p>}
            <button type="submit" className="btn-primario">
              {tipoLancamento === 'conta' ? 'Adicionar conta' : 'Registrar gasto'}
            </button>
          </form>

          <section className="valor-secao">
            <h2>Lançamentos</h2>
            {lancamentos.length === 0 ? (
              <p className="tipo-vazio">Nenhum gasto ou conta registrado.</p>
            ) : (
              <ul className="valor-lista">
                {[...lancamentos].sort((a, b) => b.data.localeCompare(a.data)).map((item) => (
                  <li key={item.id} className="gastos-linha">
                    <span className="valor-linha-data">
                      <strong>{item.descricao}</strong>
                      <small>
                        {categoriaGasto(item.categoria ?? valor.categoria).rotulo} ·{' '}
                        {item.tipo === 'conta' ? 'Vence' : 'Gasto'}{' '}
                        {item.data.split('-').reverse().join('/')}
                        {item.pagoEm && item.tipo === 'conta'
                          ? ` · Pago ${item.pagoEm.split('-').reverse().join('/')}`
                          : ''}
                      </small>
                    </span>
                    <span className="valor-linha-valor">
                      {formatarNumero(item.valor, 2)} <small>R$</small>
                    </span>
                    {item.tipo === 'conta' && (
                      <button
                        type="button"
                        className="btn-secundario gastos-pagamento"
                        aria-pressed={Boolean(item.pagoEm)}
                        onClick={() => alternarPagamento(item)}
                      >
                        {item.pagoEm ? 'Marcar pendente' : 'Marcar paga'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="mini-btn"
                      title="Excluir lançamento"
                      aria-label={`Excluir ${item.descricao}`}
                      onClick={() => excluirLancamento(item.id)}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <>
      <div className="valor-topo">
        <div className="valor-atual">
          <span className="valor-rotulo">Atual</span>
          <strong>
            {atual ? formatarNumero(atual.valor) : '—'}
            {unidade && <small> {unidade}</small>}
          </strong>
          {variacao != null && (
            <span className={`valor-variacao ${variacao > 0 ? 'is-subiu' : variacao < 0 ? 'is-desceu' : ''}`}>
              {variacao > 0 ? '▲' : variacao < 0 ? '▼' : '•'} {formatarNumero(Math.abs(variacao))}
            </span>
          )}
        </div>

        <form className="valor-registrar" onSubmit={registrar}>
          <input
            value={entrada}
            inputMode="decimal"
            placeholder={unidade ? `Novo valor (${unidade})` : 'Novo valor'}
            aria-label="Registrar valor de hoje"
            onChange={(evento) => {
              setEntrada(evento.target.value)
              setErro('')
            }}
          />
          <button type="submit" className="btn-primario" disabled={!entrada.trim()}>
            Registrar hoje
          </button>
        </form>
      </div>

      {erro && <p className="tipo-erro" role="alert">{erro}</p>}

      <div className="valor-unidade">
        <label className="campo">
          Tipo
          <select
            className="select-controle"
            value={valor.categoria ?? 'outros'}
            onChange={(evento) => {
              const categoria = evento.target.value
              setCategoriaLancamento(categoria)
              alterar({ ...valor, categoria }, true)
            }}
          >
            {CATEGORIAS_GASTOS.map((item) => (
              <option key={item.id} value={item.id}>{item.rotulo}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          Registro do dia
          <span className="valor-data-hoje">{chaveDia().split('-').reverse().join('/')}</span>
        </label>
      </div>

      {ultimas.length > 0 && (
        <section className="valor-secao">
          <h2>Histórico</h2>
          <div className="valor-grafico" role="img" aria-label={`Gráfico dos últimos ${ultimas.length} registros`}>
            {ultimas.map((item) => {
              const altura = faixa > 0 ? 15 + ((item.valor - minimo) / faixa) * 85 : 60
              const titulo = `${item.dia.split('-').reverse().join('/')}: ${formatarNumero(item.valor)}${unidade ? ` ${unidade}` : ''}`
              return (
                <div className="valor-barra-area" key={item.dia} title={titulo}>
                  <span className="valor-barra" style={{ height: `${altura}%` }} />
                  <span className="valor-barra-valor">{formatarNumero(item.valor, 1)}</span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="valor-secao">
        <h2>Registros</h2>
        {entradas.length === 0 ? (
          <p className="tipo-vazio">Nenhum valor registrado ainda.</p>
        ) : (
          <ul className="valor-lista">
            {[...entradas].reverse().map((item) => (
              <li key={item.dia} className="valor-linha">
                <span className="valor-linha-data">{item.dia.split('-').reverse().join('/')}</span>
                <span className="valor-linha-valor">
                  {formatarNumero(item.valor)}
                  {unidade && <small> {unidade}</small>}
                </span>
                <button
                  type="button"
                  className="mini-btn"
                  title="Excluir registro"
                  aria-label={`Excluir registro de ${item.dia}`}
                  onClick={() => excluirEntrada(item.dia)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
        </>
      )}
    </div>
  )
}
