import { useEffect, useState } from 'react'
import { usarBancoDoUsuario } from '../data/db'
import { cadastrar, encerrarSessao, entrar, obterSessaoLocal, restaurarSessao } from '../services/auth'
import ApresentacaoProjeto from '../components/ApresentacaoProjeto'
import { CAMINHOS, ROTAS, navegar, useRota } from './routes.jsx'
import '../styles/style.css'

// Apresentação de boas-vindas exibida uma vez por usuário.
function chaveApresentacao(id) {
  return `nova-apresentacao-${id}`
}

function jaViuApresentacao(id) {
  try {
    return localStorage.getItem(chaveApresentacao(id)) === 'vista'
  } catch {
    // Sem localStorage não há como garantir "uma vez"; evita repetir a tela.
    return true
  }
}

function App() {
  const [rota] = useRota()
  const [session, setSession] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [apresentacaoDispensada, setApresentacaoDispensada] = useState(null)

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

  function concluirApresentacao() {
    if (session) {
      try {
        localStorage.setItem(chaveApresentacao(session.usuario.id), 'vista')
      } catch {
        // Sem localStorage: apenas dispensa a apresentação nesta sessão.
      }
      setApresentacaoDispensada(session.usuario.id)
    }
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

  const mostrarApresentacao =
    apresentacaoDispensada !== session.usuario.id &&
    !jaViuApresentacao(session.usuario.id)

  if (mostrarApresentacao) {
    return <ApresentacaoProjeto onConcluir={concluirApresentacao} />
  }

  const Inicio = ROTAS[CAMINHOS.inicio].pagina
  return <Inicio key={session.usuario.id} session={session} onLogout={sair} />
}

export default App
