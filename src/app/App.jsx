import { useEffect, useState } from 'react'
import { usarBancoDoUsuario } from '../data/db'
import { cadastrar, encerrarSessao, entrar, obterSessaoLocal, restaurarSessao } from '../services/auth'
import { CAMINHOS, ROTAS, navegar, useRota } from './routes.jsx'
import '../styles/style.css'

function App() {
  const [rota] = useRota()
  const [session, setSession] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let ativo = true
    const sessaoLocal = obterSessaoLocal()
    const restauracao = sessaoLocal
      ? usarBancoDoUsuario(sessaoLocal.usuario.id).then(() => {
        if (ativo) {
          setSession(sessaoLocal)
          setCarregando(false)
        }
        return restaurarSessao().then((sessao) => {
          if (ativo) setSession(sessao)
        })
      })
      : restaurarSessao().then(async (sessao) => {
        if (sessao) await usarBancoDoUsuario(sessao.usuario.id)
        if (ativo) setSession(sessao)
      })
    restauracao
      .catch((error) => {
        console.error('Não foi possível restaurar a sessão:', error)
        if (ativo) setSession(null)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => { ativo = false }
  }, [])

  useEffect(() => {
    function expirarSessao() {
      encerrarSessao()
      setSession(null)
    }
    window.addEventListener('auth:expired', expirarSessao)
    return () => window.removeEventListener('auth:expired', expirarSessao)
  }, [])

  useEffect(() => {
    if (carregando) return
    if (!session && rota !== CAMINHOS.entrar) {
      navegar(CAMINHOS.entrar, { substituir: true })
    } else if (session && rota === CAMINHOS.entrar) {
      navegar(CAMINHOS.inicio, { substituir: true })
    }
  }, [carregando, session, rota])

  async function autenticar(modo, email, senha) {
    const sessao = modo === 'cadastro'
      ? await cadastrar(email, senha)
      : await entrar(email, senha)
    await usarBancoDoUsuario(sessao.usuario.id)
    setSession(sessao)
  }

  function sair() {
    encerrarSessao()
    setSession(null)
  }

  if (carregando) return <main className="auth-page"><p>Carregando...</p></main>

  if (!session) {
    const Login = ROTAS[CAMINHOS.entrar].pagina
    return <Login onAuthenticate={autenticar} />
  }

  const Inicio = ROTAS[CAMINHOS.inicio].pagina
  return <Inicio key={session.usuario.id} session={session} onLogout={sair} />
}

export default App
