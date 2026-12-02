import { useLiveQuery } from 'dexie-react-hooks'
import PageListItem from '../components/PageListItem'
import { db } from '../data/db'
import { paginaOcupaDia, rotuloDia } from '../lib/datas'

export default function DiaPage({ dia, onAbrirPagina, onIrInicio }) {
  const paginas = useLiveQuery(() => db.paginas.toArray(), [dia])
  const porId = new Map((paginas ?? []).map((pagina) => [pagina.id, pagina]))
  const notas = (paginas ?? [])
    .filter((pagina) => {
      if (pagina.lixeira || !paginaOcupaDia(pagina, dia, porId)) return false
      return !pagina.parentId || !paginaOcupaDia(porId.get(pagina.parentId), dia, porId)
    })
    .sort((a, b) => b.criadaEm - a.criadaEm)

  return (
    <section className={`page home${notas.length ? '' : ' home-vazio'}`}>
      <header className="page-header">
        <h1>{rotuloDia(dia)}</h1>
        <button type="button" className="btn-secundario" onClick={onIrInicio}>
          Voltar para o início
        </button>
      </header>

      {notas.length ? (
        <section className="home-secao">
          <h2>Posts deste dia</h2>
          <ul className="home-lista">
            {notas.map((pagina) => (
              <PageListItem key={pagina.id} pagina={pagina} onAbrir={onAbrirPagina} somenteTipo />
            ))}
          </ul>
        </section>
      ) : (
        <div className="home-vazio-conteudo">
          <p>Nenhum post registrado neste dia.</p>
        </div>
      )}
    </section>
  )
}
