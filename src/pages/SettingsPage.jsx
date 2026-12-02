import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { OPCOES_INICIO, chaveInicioSemana, definirInicioSemana } from '../services/calendario'

export default function SettingsPage({ session, onLogout, tema, onTema }) {
  const [inicio, setInicio] = useState(chaveInicioSemana)
  const [qrCode, setQrCode] = useState('')
  const [erroQr, setErroQr] = useState('')
  const enderecoPlataforma = window.location.origin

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
        <p className="painel-texto">Escolha entre o tema claro ou escuro.</p>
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
