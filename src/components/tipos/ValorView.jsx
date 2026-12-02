import { useState } from 'react'
import { chaveDia } from '../../lib/datas'
import { entradasOrdenadas } from '../../lib/tipos'
import { formatarNumero } from '../../lib/formatos'
import { useDadosTipo } from '../../hooks/useDadosTipo'

const MAX_ENTRADAS = 60

export default function ValorView({ pagina, onAviso }) {
  const [valor, alterar] = useDadosTipo(pagina, 'valor', { unidade: '', entradas: [] }, onAviso)
  const [entrada, setEntrada] = useState('')
  const [erro, setErro] = useState('')

  const entradas = entradasOrdenadas(valor)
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

  function definirUnidade(texto) {
    alterar({ ...valor, unidade: texto })
  }

  // Gráfico: maior e menor valor definem a escala das barras.
  const ultimas = entradas.slice(-14)
  const maximo = Math.max(...ultimas.map((item) => item.valor))
  const minimo = Math.min(...ultimas.map((item) => item.valor))
  const faixa = maximo - minimo

  return (
    <div className="tipo-view valor-view">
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
          Unidade
          <input
            value={unidade}
            maxLength={20}
            placeholder="kg, R$, pontos..."
            aria-label="Unidade"
            onChange={(evento) => definirUnidade(evento.target.value)}
          />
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
    </div>
  )
}
