import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import AfazeresLista from '../components/AfazeresLista'
import { chaveDia, paginaOcupaDia, statusPagina } from '../lib/datas'

function DataHoraAtual() {
  const [agora, setAgora] = useState(() => new Date())

  useEffect(() => {
    const intervalo = window.setInterval(() => setAgora(new Date()), 1000)
    return () => window.clearInterval(intervalo)
  }, [])

  return (
    <header className="home-data-hora">
      <time className="home-hora" dateTime={agora.toISOString()}>
        {agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
      </time>
      <time className="home-data" dateTime={agora.toISOString()}>
        {agora.toLocaleDateString('pt-BR', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}
      </time>
    </header>
  )
}

export default function HomePage({ dia, onAbrirPagina, onNovaPagina }) {
  const paginas = useLiveQuery(() => db.paginas.toArray(), [])
  // Enquanto o banco local responde, não mostra o estado vazio: evita o flash.
  const carregando = paginas === undefined
  const porId = new Map((paginas ?? []).map((pagina) => [pagina.id, pagina]))
  const doDia = (paginas ?? [])
    .filter((pagina) => {
      if (pagina.lixeira || !paginaOcupaDia(pagina, dia, porId)) return false
      return !pagina.parentId || !paginaOcupaDia(porId.get(pagina.parentId), dia, porId)
    })
    .sort((a, b) => b.criadaEm - a.criadaEm)

  const totalConcluidas = doDia.filter((pagina) => pagina.concluida).length
  const totalAtrasadas = doDia.filter((pagina) => statusPagina(pagina) === 'atrasada').length

  const hoje = chaveDia()
  const dataCompacta = new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
  const descricao = dia === hoje ? 'Afazeres de hoje' : `Afazeres de ${dataCompacta}`

  return (
    <section className={`page home${!carregando && doDia.length === 0 ? ' home-vazio' : ''}`}>
      <DataHoraAtual />
      {carregando ? null : doDia.length ? (
        <section className="home-secao">
          <AfazeresLista
            paginas={doDia}
            onAbrir={onAbrirPagina}
            cabecalho={(
              <h2>
                {descricao}
                {(totalConcluidas > 0 || totalAtrasadas > 0) && (
                  <span className="home-legenda">
                    {totalConcluidas > 0 && (
                      <span className="home-legenda-item is-concluida">
                        {totalConcluidas} concluída{totalConcluidas > 1 ? 's' : ''}
                      </span>
                    )}
                    {totalAtrasadas > 0 && (
                      <span className="home-legenda-item is-atrasada">
                        {totalAtrasadas} atrasada{totalAtrasadas > 1 ? 's' : ''}
                      </span>
                    )}
                  </span>
                )}
              </h2>
            )}
          />
        </section>
      ) : (
        <div className="home-vazio-conteudo">
          <span className="home-vazio-icone" aria-hidden="true">📝</span>
          <p>{dia === hoje ? 'Nenhum afazer hoje.' : 'Nenhum afazer neste dia.'}</p>
          <p className="home-dica">{dia === hoje ? 'Crie um post para começar a organizar o seu dia.' : 'Você pode criar um post para este dia.'}</p>
          <button type="button" className="btn-primario" onClick={onNovaPagina}>Criar post</button>
        </div>
      )}
    </section>
  )
}
