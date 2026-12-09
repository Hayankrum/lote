import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import QRCode from 'qrcode'
import { db } from '../data/db'
import { OPCOES_INICIO, chaveInicioSemana, definirInicioSemana } from '../services/calendario'
import { observarEstadoSincronizacao } from '../services/sync'
import { observarInstalacao, instalarAplicativo } from '../services/instalacao'
import { verificarAtualizacao } from '../services/pwa'

function formatarBytes(bytes) {
  if (bytes < 1024) return `${Math.round(bytes)} B`
  const unidades = ['KB', 'MB', 'GB', 'TB']
  let valor = bytes / 1024
  let unidade = 0
  while (valor >= 1024 && unidade < unidades.length - 1) {
    valor /= 1024
    unidade += 1
  }
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${unidades[unidade]}`
}

export default function SettingsPage({
  session,
  onLogout,
  tema,
  onTema,
  atualizacaoDisponivel,
  onAtualizarApp,
  aplicandoAtualizacao,
}) {
  const [inicio, setInicio] = useState(chaveInicioSemana)
  const [qrCode, setQrCode] = useState('')
  const [erroQr, setErroQr] = useState('')
  const [armazenamento, setArmazenamento] = useState(null)
  const [erroArmazenamento, setErroArmazenamento] = useState('')
  const [armazenamentoPersistente, setArmazenamentoPersistente] = useState(null)
  const [solicitandoPersistencia, setSolicitandoPersistencia] = useState(false)
  const [erroPersistencia, setErroPersistencia] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [estadoSync, setEstadoSync] = useState({ estado: 'ocioso', erro: '' })
  const [instalacao, setInstalacao] = useState({
    instalado: false,
    podeInstalar: false,
    ios: false,
    semSuporte: false,
  })
  const [instalando, setInstalando] = useState(false)
  const [mensagemInstalacao, setMensagemInstalacao] = useState('')
  const [verificandoAtualizacao, setVerificandoAtualizacao] = useState(false)
  const [resultadoVerificacao, setResultadoVerificacao] = useState(null)
  const pendentes = useLiveQuery(() => db.outbox.count(), [])
  const ultimaSincronizacao = useLiveQuery(() => db.meta.get('ultimaSincronizacao'), [])
  const enderecoPlataforma = window.location.origin

  useEffect(() => observarEstadoSincronizacao(setEstadoSync), [])
  useEffect(() => observarInstalacao(setInstalacao), [])

  useEffect(() => {
    const aoFicarOnline = () => setOnline(navigator.onLine)
    window.addEventListener('online', aoFicarOnline)
    window.addEventListener('offline', aoFicarOnline)
    return () => {
      window.removeEventListener('online', aoFicarOnline)
      window.removeEventListener('offline', aoFicarOnline)
    }
  }, [])

  useEffect(() => {
    let ativo = true

    async function atualizarArmazenamento() {
      if (!navigator.storage?.estimate) {
        setArmazenamento({ indisponivel: true })
        return
      }

      try {
        const estimativa = await navigator.storage.estimate()
        if (!ativo) return
        if (typeof estimativa.usage !== 'number' || typeof estimativa.quota !== 'number') {
          setArmazenamento({ indisponivel: true })
          return
        }
        const persistente = navigator.storage.persisted
          ? await navigator.storage.persisted()
          : null
        if (!ativo) return
        setErroArmazenamento('')
        setArmazenamentoPersistente(persistente)
        setArmazenamento({
          uso: estimativa.usage,
          cota: estimativa.quota,
          disponivel: Math.max(0, estimativa.quota - estimativa.usage),
        })
      } catch (error) {
        console.error('Falha ao consultar o armazenamento do navegador:', error)
        if (ativo) setErroArmazenamento('Não foi possível consultar o armazenamento.')
      }
    }

    atualizarArmazenamento()
    const intervalo = window.setInterval(atualizarArmazenamento, 60_000)
    window.addEventListener('focus', atualizarArmazenamento)
    return () => {
      ativo = false
      window.clearInterval(intervalo)
      window.removeEventListener('focus', atualizarArmazenamento)
    }
  }, [])

  async function solicitarArmazenamentoPersistente() {
    if (!navigator.storage?.persist) {
      setArmazenamentoPersistente(null)
      return
    }

    setSolicitandoPersistencia(true)
    setErroPersistencia('')
    try {
      const concedido = await navigator.storage.persist()
      setArmazenamentoPersistente(concedido)
    } catch (error) {
      console.error('Falha ao solicitar armazenamento persistente:', error)
      setErroPersistencia('Não foi possível solicitar a proteção do armazenamento.')
    } finally {
      setSolicitandoPersistencia(false)
    }
  }

  const estadoVisualSync = pendentes === undefined
    ? 'Verificando sincronização...'
    : !online
      ? `Offline${pendentes ? ` · ${pendentes} alteração(ões) aguardando envio` : ''}`
      : estadoSync.estado === 'sincronizando'
        ? 'Sincronizando agora...'
        : estadoSync.estado === 'erro'
          ? `Falha na sincronização: ${estadoSync.erro}`
          : pendentes > 0
            ? `${pendentes} alteração(ões) aguardando sincronização`
            : ultimaSincronizacao?.valor
              ? `Tudo sincronizado · ${new Date(ultimaSincronizacao.valor).toLocaleString('pt-BR')}`
              : 'Aguardando a primeira sincronização'

  useEffect(() => {
    let ativo = true
    QRCode.toDataURL(enderecoPlataforma, {
      width: 192,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#37352f', light: '#ffffff' },
    }).then((dataUrl) => {
      if (ativo) setQrCode(dataUrl)
    }).catch((error) => {
      console.error('Falha ao gerar QR Code da plataforma:', error)
      if (ativo) setErroQr('Não foi possível gerar o QR Code.')
    })
    return () => { ativo = false }
  }, [enderecoPlataforma])

  async function instalarNoDispositivo() {
    setInstalando(true)
    setMensagemInstalacao('')
    try {
      const escolha = await instalarAplicativo()
      if (escolha === 'accepted') {
        setMensagemInstalacao('Aplicativo instalado. Abra pelo ícone na tela inicial.')
      } else if (escolha === 'dismissed') {
        setMensagemInstalacao('Instalação cancelada. Você pode tentar novamente pelo menu do navegador.')
      }
    } catch (error) {
      console.error('Falha ao instalar o aplicativo:', error)
      setMensagemInstalacao('Não foi possível abrir a instalação. Use o menu do navegador.')
    } finally {
      setInstalando(false)
    }
  }

  async function verificarAgora() {
    setVerificandoAtualizacao(true)
    setResultadoVerificacao(null)
    try {
      const disponivel = await verificarAtualizacao()
      setResultadoVerificacao(
        disponivel
          ? { tipo: 'disponivel', texto: 'Nova versão encontrada. Use o botão “Atualizar agora” abaixo.' }
          : { tipo: 'ok', texto: 'Você já está na versão mais recente.' }
      )
    } catch (error) {
      setResultadoVerificacao({ tipo: 'erro', texto: error.message })
    } finally {
      setVerificandoAtualizacao(false)
    }
  }

  return (
    <section className="page">
      <div className="panel">
        <h2>Conta</h2>
        <p className="painel-texto">{session.usuario.email}</p>
        <div className="panel-actions">
          <button type="button" className="btn-secundario" onClick={onLogout}>
            Sair da conta
          </button>
        </div>
      </div>

      <div className="panel">
        <h2>Aparência</h2>
        <p className="painel-texto">Escolha o tema ou acompanhe a preferência do dispositivo.</p>
        <div className="segmentado" role="group" aria-label="Tema">
          <button
            type="button"
            className={tema === 'claro' ? 'is-ativo' : ''}
            aria-pressed={tema === 'claro'}
            onClick={() => onTema('claro')}
          >
            Claro
          </button>
          <button
            type="button"
            className={tema === 'escuro' ? 'is-ativo' : ''}
            aria-pressed={tema === 'escuro'}
            onClick={() => onTema('escuro')}
          >
            Escuro
          </button>
          <button
            type="button"
            className={tema === 'sistema' ? 'is-ativo' : ''}
            aria-pressed={tema === 'sistema'}
            onClick={() => onTema('sistema')}
          >
            Sistema
          </button>
        </div>
      </div>

      <div className="panel">
        <h2>Calendário</h2>
        <p className="painel-texto">Escolha em qual dia da semana a grade da Agenda começa.</p>
        <div className="segmentado" role="group" aria-label="Primeiro dia da semana">
          {OPCOES_INICIO.map((opcao) => (
            <button
              key={opcao.valor}
              type="button"
              className={inicio === opcao.valor ? 'is-ativo' : ''}
              aria-pressed={inicio === opcao.valor}
              onClick={() => {
                definirInicioSemana(opcao.valor)
                setInicio(opcao.valor)
              }}
            >
              {opcao.rotulo}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Aplicativo</h2>
        {instalacao.instalado ? (
          <p className="painel-texto">
            O Nova já está instalado neste dispositivo. Abra pelo ícone na tela inicial ou na
            lista de aplicativos.
          </p>
        ) : instalacao.podeInstalar ? (
          <>
            <p className="painel-texto">
              Instale o Nova para abrir em tela cheia e continuar usando quando estiver offline.
            </p>
            <div className="panel-actions">
              <button
                type="button"
                className="btn-primario"
                onClick={instalarNoDispositivo}
                disabled={instalando}
              >
                {instalando ? 'Abrindo instalação...' : 'Instalar aplicativo'}
              </button>
            </div>
          </>
        ) : instalacao.ios ? (
          <p className="painel-texto">
            No Safari, toque em <strong>Compartilhar</strong> e depois em{' '}
            <strong>Adicionar à Tela de Início</strong> para instalar o Nova.
          </p>
        ) : (
          <p className="painel-texto">
            Abra o menu do navegador e procure <strong>Instalar aplicativo</strong> (ou
            <strong> Adicionar à tela inicial</strong>). A instalação exige HTTPS ou localhost.
          </p>
        )}
        {mensagemInstalacao && <p role="status">{mensagemInstalacao}</p>}
      </div>

      <div className="panel">
        <h2>Armazenamento e sincronização</h2>
        <p className="painel-texto" role="status">{estadoVisualSync}</p>
        {armazenamento?.indisponivel ? (
          <p>Este navegador não informa a estimativa de armazenamento.</p>
        ) : erroArmazenamento ? (
          <p className="error" role="alert">{erroArmazenamento}</p>
        ) : armazenamento ? (
          <>
            <div className="armazenamento-uso">
              <div className="armazenamento-uso-legenda">
                <span>Espaço usado</span>
                <strong>
                  {armazenamento.cota > 0
                    ? `${Math.min(100, Math.round((armazenamento.uso / armazenamento.cota) * 100))}%`
                    : 'Indisponível'}
                </strong>
              </div>
              <div
                className="armazenamento-barra"
                role="progressbar"
                aria-label="Espaço de armazenamento usado"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={armazenamento.cota > 0
                  ? Math.min(100, Math.round((armazenamento.uso / armazenamento.cota) * 100))
                  : 0}
              >
                <span
                  className="armazenamento-barra-uso"
                  style={{
                    width: `${armazenamento.cota > 0
                      ? Math.min(100, (armazenamento.uso / armazenamento.cota) * 100)
                      : 0}%`,
                  }}
                />
              </div>
              <ul className="config-armazenamento">
                <li>Usado: {formatarBytes(armazenamento.uso)}</li>
                <li>Disponível: {formatarBytes(armazenamento.disponivel)}</li>
                <li>Limite: {formatarBytes(armazenamento.cota)}</li>
              </ul>
            </div>
            <div className={`armazenamento-protecao ${armazenamentoPersistente ? 'is-protegido' : 'is-desprotegido'}`}>
              <strong>
                {armazenamentoPersistente === true
                  ? 'Armazenamento protegido'
                  : armazenamentoPersistente === false
                    ? 'Armazenamento não protegido'
                    : 'Proteção não verificada neste navegador'}
              </strong>
              {armazenamentoPersistente === true && (
                <p>Reduz o risco de limpeza automática; sincronize para manter uma cópia.</p>
              )}
              {armazenamentoPersistente === false && (
                <p>O navegador pode remover dados offline. Sincronize para manter uma cópia.</p>
              )}
              {armazenamentoPersistente !== true && (
                <div className="panel-actions">
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={solicitarArmazenamentoPersistente}
                    disabled={solicitandoPersistencia || !navigator.storage?.persist}
                  >
                    {solicitandoPersistencia ? 'Solicitando...' : 'Ativar proteção'}
                  </button>
                </div>
              )}
              {erroPersistencia && <p className="error" role="alert">{erroPersistencia}</p>}
            </div>
          </>
        ) : (
          <p role="status">Consultando armazenamento...</p>
        )}
        <p className="painel-texto">Estimativa do navegador para este site.</p>
      </div>

      <div className="panel">
        <h2>Atualizações</h2>
        <p className="painel-texto">
          O Nova verifica sozinho ao abrir. Você também pode conferir agora.
        </p>
        <div className="panel-actions">
          <button
            type="button"
            className="btn-secundario"
            onClick={verificarAgora}
            disabled={verificandoAtualizacao}
          >
            {verificandoAtualizacao ? 'Verificando...' : 'Verificar atualização'}
          </button>
        </div>
        {resultadoVerificacao && (
          <p
            className={resultadoVerificacao.tipo === 'erro' ? 'error' : 'painel-texto'}
            role="status"
          >
            {resultadoVerificacao.texto}
          </p>
        )}
      </div>

      {atualizacaoDisponivel && (
        <div className="panel" role="status">
          <h2>Atualização disponível</h2>
          <p>Uma nova versão do app está pronta para instalar.</p>
          <div className="panel-actions">
            <button type="button" className="btn-primario" onClick={onAtualizarApp} disabled={aplicandoAtualizacao}>
              {aplicandoAtualizacao ? 'Atualizando...' : 'Atualizar agora'}
            </button>
          </div>
        </div>
      )}

      <div className="panel">
        <h2>Acesso rápido</h2>
        <p className="painel-texto">Escaneie o QR Code para abrir a plataforma em outro dispositivo.</p>
        <div className="config-qrcode">
          {qrCode ? (
            <img src={qrCode} alt={`QR Code para abrir ${enderecoPlataforma}`} />
          ) : erroQr ? (
            <p className="error" role="alert">{erroQr}</p>
          ) : (
            <span className="config-qrcode-carregando" role="status">Gerando QR Code...</span>
          )}
          <a href={enderecoPlataforma}>{enderecoPlataforma}</a>
        </div>
      </div>
    </section>
  )
}
