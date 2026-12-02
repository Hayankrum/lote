import { useState } from 'react'

export default function LoginPage({ onAuthenticate }) {
  const [modo, setModo] = useState('login')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const cadastro = modo === 'cadastro'

  async function enviar(event) {
    event.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await onAuthenticate(modo, email.trim(), senha)
    } catch (error) {
      setErro(error.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={enviar}>
        <div className="auth-logo" aria-hidden="true">N</div>
        <h1>{cadastro ? 'Criar conta' : 'Bem-vindo de volta'}</h1>
        <p className="auth-subtitulo">Entre para continuar no Nova.</p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!cadastro}
            className={!cadastro ? 'is-active' : ''}
            onClick={() => { setModo('login'); setErro('') }}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cadastro}
            className={cadastro ? 'is-active' : ''}
            onClick={() => { setModo('cadastro'); setErro('') }}
          >
            Criar conta
          </button>
        </div>

        <label className="campo" htmlFor="auth-email">
          E-mail
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <label className="campo" htmlFor="auth-password">
          Senha
          <input
            id="auth-password"
            type={mostrarSenha ? 'text' : 'password'}
            autoComplete={cadastro ? 'new-password' : 'current-password'}
            required
            minLength={cadastro ? 8 : undefined}
            maxLength={128}
            value={senha}
            onChange={(event) => setSenha(event.target.value)}
          />
        </label>

        <label className="checkbox-line">
          <input
            type="checkbox"
            checked={mostrarSenha}
            onChange={(event) => setMostrarSenha(event.target.checked)}
          />
          Mostrar senha
        </label>

        {erro && <p className="error" role="alert">{erro}</p>}

        <button type="submit" className="btn-primario auth-enviar" disabled={enviando}>
          {enviando ? 'Aguarde...' : cadastro ? 'Criar conta' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}
