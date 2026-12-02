import { useEffect, useRef, useState } from 'react'
import { db } from '../../data/db'
import { atualizarPagina, marcarConcluida } from '../../data/repo'
import { totalTempoHojeMs, totalTempoMs } from '../../lib/tipos'
import { formatarCronometro, formatarData, formatarDuracao } from '../../lib/formatos'
import { useDadosTipo } from '../../hooks/useDadosTipo'

const DURACAO_PADRAO_MS = 25 * 60 * 1000
const PRESETS_MINUTOS = [5, 10, 15, 25, 30, 45, 60]

// Três bipes curtos quando a contagem regressiva termina.
function tocarAviso() {
  try {
    const Contexto = window.AudioContext || window.webkitAudioContext
    if (!Contexto) return
    const ctx = new Contexto()
    const inicio = ctx.currentTime
    for (let indice = 0; indice < 3; indice++) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.value = 880
      const comeco = inicio + indice * 0.35
      gain.gain.setValueAtTime(0.0001, comeco)
      gain.gain.exponentialRampToValueAtTime(0.3, comeco + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, comeco + 0.3)
      osc.start(comeco)
      osc.stop(comeco + 0.32)
    }
    window.setTimeout(() => ctx.close().catch(() => {}), 2500)
  } catch {
    // Sem áudio disponível: segue sem aviso.
  }
}

export default function TempoView({ pagina, onAviso }) {
  const [tempo, alterar] = useDadosTipo(
    pagina,
    'tempo',
    { acumuladoMs: 0, sessoes: [], rodandoDesde: null, modo: 'livre' },
    onAviso
  )
  const [agora, setAgora] = useState(() => Date.now())

  const rodando = Boolean(tempo.rodandoDesde)
  const emRegressiva = tempo.modo === 'regressiva'
  const duracaoMs = tempo.duracaoMs ?? DURACAO_PADRAO_MS

  // Restante no modo regressiva: `restanteMs` guarda o valor no último evento
  // (iniciar/pausar) e daí para frente desconta o tempo corrido.
  function restanteAtual(instante = agora) {
    if (tempo.restanteMs == null) return duracaoMs
    if (rodando) return Math.max(0, tempo.restanteMs - (instante - tempo.rodandoDesde))
    return Math.max(0, tempo.restanteMs)
  }

  // Regra: só um cronômetro rodando por vez no app. Ao iniciar este, qualquer
  // outro ativo em outra página é encerrado com a hora atual.
  async function iniciar() {
    try {
      const inicio = Date.now()
      const todos = await db.paginas.toArray()
      const ativos = todos.filter(
        (p) => p.id !== pagina.id && !p.lixeira && p.tempo?.rodandoDesde
      )
      for (const outra of ativos) {
        const parada = { ...outra.tempo, rodandoDesde: null }
        parada.sessoes = [
          ...(outra.tempo.sessoes ?? []),
          { inicio: outra.tempo.rodandoDesde, fim: inicio },
        ]
        await atualizarPagina(outra.id, { tempo: parada }).catch(() => {})
      }
      const novo = { ...tempo, rodandoDesde: inicio }
      if (emRegressiva) novo.restanteMs = restanteAtual(inicio)
      setAgora(inicio)
      alterar(novo, true)
    } catch (error) {
      onAviso?.(error.message)
    }
  }

  function parar(fim = Date.now()) {
    const novo = {
      ...tempo,
      acumuladoMs: (tempo.acumuladoMs ?? 0) + Math.max(0, fim - tempo.rodandoDesde),
      sessoes: [...(tempo.sessoes ?? []), { inicio: tempo.rodandoDesde, fim }],
      rodandoDesde: null,
    }
    if (emRegressiva) novo.restanteMs = restanteAtual(fim)
    setAgora(fim)
    alterar(novo, true)
  }

  // Fim da contagem regressiva: encerra a sessão, volta o contador para a
  // duração definida e toca o aviso.
  function finalizar(fim = Date.now()) {
    if (!rodando) return
    const novo = {
      ...tempo,
      acumuladoMs: (tempo.acumuladoMs ?? 0) + Math.max(0, fim - tempo.rodandoDesde),
      sessoes: [...(tempo.sessoes ?? []), { inicio: tempo.rodandoDesde, fim }],
      rodandoDesde: null,
      restanteMs: duracaoMs,
    }
    setAgora(fim)
    alterar(novo, true)
    tocarAviso()
  }

  // Livre: zera acumulado e sessões. Regressiva: só rebobina o contador,
  // preservando o histórico.
  function zerar() {
    if (emRegressiva) {
      if (rodando) {
        const fim = Date.now()
        setAgora(fim)
        alterar(
          {
            ...tempo,
            acumuladoMs: (tempo.acumuladoMs ?? 0) + Math.max(0, fim - tempo.rodandoDesde),
            sessoes: [...(tempo.sessoes ?? []), { inicio: tempo.rodandoDesde, fim }],
            rodandoDesde: null,
            restanteMs: null,
          },
          true
        )
        return
      }
      alterar({ ...tempo, restanteMs: null }, true)
      return
    }
    alterar({ ...tempo, acumuladoMs: 0, sessoes: [], rodandoDesde: null }, true)
  }

  function trocarModo(novoModo) {
    if (novoModo === tempo.modo) return
    const novo = { ...tempo, modo: novoModo, restanteMs: null }
    if (rodando) {
      const fim = Date.now()
      novo.acumuladoMs = (tempo.acumuladoMs ?? 0) + Math.max(0, fim - tempo.rodandoDesde)
      novo.sessoes = [...(tempo.sessoes ?? []), { inicio: tempo.rodandoDesde, fim }]
      novo.rodandoDesde = null
      setAgora(fim)
    }
    alterar(novo, true)
  }

  function definirDuracao(minutos) {
    const limitado = Math.min(600, Math.max(1, Math.round(minutos)))
    if (rodando) return
    alterar({ ...tempo, modo: 'regressiva', duracaoMs: limitado * 60 * 1000, restanteMs: null }, true)
  }

  // Concluir: se estiver rodando, encerra a sessão antes de marcar.
  function concluir() {
    try {
      const concluida = !pagina.concluida
      if (concluida && rodando) parar()
      marcarConcluida(pagina.id, concluida).catch((error) => onAviso?.(error.message))
    } catch (error) {
      onAviso?.(error.message)
    }
  }

  // O relógio corre enquanto o cronômetro está ativo; no regressivo o tick
  // também detecta o fim e dispara o aviso. A ref mantém `finalizar` sempre
  // atual sem recriar o interval a cada render.
  const finalizarRef = useRef(null)
  useEffect(() => {
    finalizarRef.current = finalizar
  })

  useEffect(() => {
    if (!rodando) return undefined
    const timer = window.setInterval(() => {
      const instante = Date.now()
      setAgora(instante)
      if (emRegressiva && tempo.restanteMs - (instante - tempo.rodandoDesde) <= 0) {
        finalizarRef.current?.(instante)
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [rodando, emRegressiva, tempo])

  const total = totalTempoMs(tempo, agora)
  const hoje = totalTempoHojeMs(tempo, agora)
  const sessoes = [...(tempo.sessoes ?? [])].reverse()
  const restante = restanteAtual()
  const mostrado = emRegressiva ? restante : total
  const minutosDefinidos = Math.round(duracaoMs / 60000)

  return (
    <div className="tipo-view tempo-view">
      <div className="tempo-modo" role="group" aria-label="Modo do cronômetro">
        <button
          type="button"
          className={!emRegressiva ? 'is-ativo' : ''}
          aria-pressed={!emRegressiva}
          onClick={() => trocarModo('livre')}
        >
          ▶ Livre
        </button>
        <button
          type="button"
          className={emRegressiva ? 'is-ativo' : ''}
          aria-pressed={emRegressiva}
          onClick={() => trocarModo('regressiva')}
        >
          ⏳ Regressiva
        </button>
      </div>

      <div className="tempo-display" aria-live="off">
        <span className={`tempo-ponto ${rodando ? 'is-rodando' : ''}`} aria-hidden="true" />
        <strong>{formatarCronometro(mostrado)}</strong>
        <span className="tempo-display-rotulo">
          {emRegressiva ? `restante de ${minutosDefinidos} min` : 'decorrido'}
        </span>
      </div>

      {emRegressiva && (
        <div className="tempo-duracao">
          <span className="tempo-duracao-rotulo">Duração</span>
          <div className="tempo-presets">
            {PRESETS_MINUTOS.map((minutos) => (
              <button
                key={minutos}
                type="button"
                className={`tempo-preset ${minutosDefinidos === minutos ? 'is-ativo' : ''}`}
                disabled={rodando}
                onClick={() => definirDuracao(minutos)}
              >
                {minutos} min
              </button>
            ))}
            <input
              key={duracaoMs}
              className="tempo-duracao-campo"
              type="number"
              min={1}
              max={600}
              defaultValue={minutosDefinidos}
              disabled={rodando}
              aria-label="Duração em minutos"
              title="Duração em minutos"
              onBlur={(evento) => definirDuracao(Number(evento.target.value))}
              onKeyDown={(evento) => {
                if (evento.key === 'Enter') {
                  evento.preventDefault()
                  evento.currentTarget.blur()
                }
              }}
            />
          </div>
        </div>
      )}

      <div className="tempo-acoes">
        {!rodando ? (
          <button type="button" className="btn-primario" onClick={iniciar}>
            ▶ Iniciar
          </button>
        ) : (
          <button type="button" className="btn-primario" onClick={() => parar()}>
            ⏸ Pausar
          </button>
        )}
        <button
          type="button"
          className="btn-secundario"
          onClick={zerar}
          disabled={emRegressiva ? restante === duracaoMs && !rodando && total === 0 : total === 0}
          title={
            emRegressiva
              ? 'Rebobina o contador para a duração definida'
              : 'Zera o tempo acumulado e as sessões'
          }
        >
          ↺ {emRegressiva ? 'Reiniciar' : 'Zerar'}
        </button>
        <button
          type="button"
          className={`btn-secundario tempo-concluir ${pagina.concluida ? 'is-concluida' : ''}`}
          aria-pressed={Boolean(pagina.concluida)}
          title={
            pagina.concluida
              ? 'Desmarcar como concluída'
              : 'Para o cronômetro (se estiver rodando) e marca o post como concluído'
          }
          onClick={concluir}
        >
          ✓ {pagina.concluida ? 'Concluída' : 'Concluir'}
        </button>
      </div>

      <div className="tempo-resumo">
        <div className="tempo-resumo-item">
          <span>Hoje</span>
          <strong>{formatarDuracao(hoje)}</strong>
        </div>
        <div className="tempo-resumo-item">
          <span>Total</span>
          <strong>{formatarDuracao(total)}</strong>
        </div>
        <div className="tempo-resumo-item">
          <span>Sessões</span>
          <strong>{(tempo.sessoes ?? []).length + (rodando ? 1 : 0)}</strong>
        </div>
      </div>

      <section className="tempo-secao">
        <h2>Sessões</h2>
        {sessoes.length === 0 && !rodando ? (
          <p className="tipo-vazio">Nenhuma sessão registrada ainda.</p>
        ) : (
          <ul className="tempo-lista">
            {rodando && (
              <li className="tempo-linha is-ativa">
                <span className="tempo-linha-data">{formatarData(tempo.rodandoDesde)}</span>
                <span className="tempo-linha-dur">em andamento</span>
              </li>
            )}
            {sessoes.map((sessao, indice) => (
              <li className="tempo-linha" key={`${sessao.inicio}-${indice}`}>
                <span className="tempo-linha-data">{formatarData(sessao.inicio)}</span>
                <span className="tempo-linha-dur">{formatarDuracao(sessao.fim - sessao.inicio)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
