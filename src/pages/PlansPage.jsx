import { useEffect, useState } from 'react'
import { abrirPortalAssinatura, criarCheckout } from '../services/billing'

const ROTULOS_STATUS = {
  active: 'Ativa',
  trialing: 'Em período de teste',
  past_due: 'Pagamento pendente',
  canceled: 'Cancelada',
  unpaid: 'Não paga',
  incomplete: 'Incompleta',
  incomplete_expired: 'Expirada',
  paused: 'Pausada',
}

function formatarPreco(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatarData(valor) {
  return new Date(valor).toLocaleDateString('pt-BR')
}

function mensagemInicialCheckout() {
  const checkout = new URLSearchParams(window.location.search).get('checkout')
  if (checkout === 'sucesso') return 'Pagamento concluído. A confirmação pode levar alguns segundos.'
  if (checkout === 'cancelado') return 'Checkout cancelado. Nenhuma cobrança foi realizada.'
  if (checkout === 'portal') return 'Assinatura atualizada.'
  return ''
}

export default function PlansPage({ billing, carregando, erro, onAtualizar }) {
  const [intervalo, setIntervalo] = useState('mes')
  const [processando, setProcessando] = useState(false)
  const [erroAcao, setErroAcao] = useState('')
  const [aviso] = useState(mensagemInicialCheckout)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!params.has('checkout')) return
    params.delete('checkout')
    const busca = params.toString()
    window.history.replaceState({}, '', `${window.location.pathname}${busca ? `?${busca}` : ''}`)
  }, [])

  const assinatura = billing?.assinatura
  const planoAtual = assinatura?.planoEfetivo ?? 'free'
  const limite = billing?.limites?.paginas ?? null
  const uso = billing?.uso?.paginasAtivas ?? 0
  const planos = billing?.planos ?? []
  const mensagemErro = erroAcao || erro

  async function redirecionar(acao) {
    setErroAcao('')
    setProcessando(true)
    try {
      const { url } = acao === 'checkout'
        ? await criarCheckout(intervalo)
        : await abrirPortalAssinatura()
      if (!url) throw new Error('O provedor não retornou uma URL.')
      window.location.href = url
    } catch (error) {
      setErroAcao(error.message)
      setProcessando(false)
    }
  }

  return (
    <section className="page">
      <header className="page-header">
        <span className="count">
          Plano atual: {planoAtual === 'pro' ? 'Pro' : 'Grátis'}
          {' · '}
          {limite ? `${uso}/${limite} páginas` : `${uso} páginas`}
        </span>
      </header>

      {aviso && <p className="notice" role="status">{aviso}</p>}
      {mensagemErro && <p className="error" role="alert">{mensagemErro}</p>}

      {carregando && !billing ? (
        <p className="empty">Carregando planos...</p>
      ) : (
        <>
          <div className="interval-options">
            <button
              className={intervalo === 'mes' ? 'is-active' : ''}
              type="button"
              aria-pressed={intervalo === 'mes'}
              onClick={() => setIntervalo('mes')}
            >
              Mensal
            </button>
            <button
              className={intervalo === 'ano' ? 'is-active' : ''}
              type="button"
              aria-pressed={intervalo === 'ano'}
              onClick={() => setIntervalo('ano')}
            >
              Anual
            </button>
          </div>

          <div className="plan-list">
            {planos.map((plano) => {
              const preco = plano.precos[intervalo]
              const pro = plano.id === 'pro'
              return (
                <div className="panel plan-card" key={plano.id}>
                  <h2>{plano.nome}</h2>
                  <p className="plan-price">
                    {preco === 0 ? 'Grátis' : `${formatarPreco(preco)}/${intervalo === 'mes' ? 'mês' : 'ano'}`}
                  </p>
                  <ul>
                    {plano.recursos.map((recurso) => <li key={recurso}>{recurso}</li>)}
                  </ul>
                  {pro ? (
                    planoAtual === 'pro' ? (
                      <button
                        type="button"
                        className="button-secondary"
                        disabled={processando}
                        onClick={() => redirecionar('portal')}
                      >
                        Gerenciar assinatura
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-primario"
                        disabled={processando || !billing?.pagamentosConfigurados}
                        onClick={() => redirecionar('checkout')}
                      >
                        Assinar Pro
                      </button>
                    )
                  ) : (
                    <button type="button" className="btn-secundario" disabled>Plano atual</button>
                  )}
                </div>
              )
            })}
          </div>

          <div className="panel">
            <h2>Assinatura</h2>
            <p>
              Status: {assinatura?.plano === 'pro'
                ? assinatura.cancelamentoAgendado
                  ? 'Cancelamento agendado'
                  : ROTULOS_STATUS[assinatura.status] ?? 'Não assinante'
                : 'Não assinante'}
              {assinatura?.plano === 'pro' && assinatura.periodoFim && ` · ${formatarData(assinatura.periodoFim)}`}
            </p>
            <div className="panel-actions">
              <button type="button" className="button-secondary" onClick={onAtualizar} disabled={carregando}>
                Atualizar status
              </button>
              {assinatura?.plano === 'pro' && (
                <button type="button" className="button-secondary" disabled={processando} onClick={() => redirecionar('portal')}>
                  Gerenciar assinatura
                </button>
              )}
            </div>
          </div>

          {!billing?.pagamentosConfigurados && (
            <p className="notice">Pagamentos não configurados neste servidor.</p>
          )}
        </>
      )}
    </section>
  )
}
