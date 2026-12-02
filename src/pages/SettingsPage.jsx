import { useState } from 'react'
import { OPCOES_INICIO, chaveInicioSemana, definirInicioSemana } from '../services/calendario'

export default function SettingsPage({ session, onLogout, tema, onTema }) {
  const [inicio, setInicio] = useState(chaveInicioSemana)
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
    </section>
  )
}
