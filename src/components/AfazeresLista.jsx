import { useState } from 'react'
import HomeCard from './HomeCard'
import PageListItem from './PageListItem'

const CHAVE_VISUALIZACAO = 'home-visualizacao'

function lerVisualizacao() {
  return localStorage.getItem(CHAVE_VISUALIZACAO) === 'mosaico' ? 'mosaico' : 'lista'
}

// Lista de afazeres compartilhada entre a Home e a página de um dia.
// A preferência de visualização fica salva e vale para as duas telas.
export default function AfazeresLista({ paginas, onAbrir, cabecalho }) {
  const [visualizacao, setVisualizacao] = useState(lerVisualizacao)

  function mudarVisualizacao(modo) {
    setVisualizacao(modo)
    localStorage.setItem(CHAVE_VISUALIZACAO, modo)
  }

  return (
    <>
      <div className="home-secao-topo">
        {cabecalho}
        <div className="segmentado home-visualizacao" role="group" aria-label="Visualização dos afazeres">
          <button
            type="button"
            className={visualizacao === 'lista' ? 'is-ativo' : ''}
            aria-pressed={visualizacao === 'lista'}
            onClick={() => mudarVisualizacao('lista')}
          >
            Lista
          </button>
          <button
            type="button"
            className={visualizacao === 'mosaico' ? 'is-ativo' : ''}
            aria-pressed={visualizacao === 'mosaico'}
            onClick={() => mudarVisualizacao('mosaico')}
          >
            Quadros
          </button>
        </div>
      </div>

      {visualizacao === 'mosaico' ? (
        <ul className="home-mosaico">
          {paginas.map((pagina) => (
            <HomeCard key={pagina.id} pagina={pagina} onAbrir={onAbrir} />
          ))}
        </ul>
      ) : (
        <ul className="home-lista">
          {paginas.map((pagina) => (
            <PageListItem key={pagina.id} pagina={pagina} onAbrir={onAbrir} somenteTipo />
          ))}
        </ul>
      )}
    </>
  )
}
