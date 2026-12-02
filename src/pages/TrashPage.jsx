import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { esvaziarLixeira, excluirDefinitivamente, restaurarPagina } from '../data/repo'
import { formatarData } from '../lib/formatos'
import { iconeDaPagina } from '../lib/tipos'
import ConfirmDialog from '../components/ConfirmDialog'

export default function TrashPage() {
  const lixeira = useLiveQuery(() => db.paginas.where('lixeira').above(0).toArray(), [])
  const [paginaExcluir, setPaginaExcluir] = useState(null)
  const [esvaziando, setEsvaziando] = useState(false)
  const [erro, setErro] = useState('')
  const lista = lixeira ?? []
  const ids = new Set(lista.map((p) => p.id))
  // Mostra só as raízes da lixeira: subpáginas aparecem junto com a página-mãe.
  const raizes = lista
    .filter((p) => !p.parentId || !ids.has(p.parentId))
    .sort((a, b) => b.lixeira - a.lixeira)

  async function restaurar(pagina) {
    setErro('')
    try {
      await restaurarPagina(pagina.id)
    } catch (error) {
      setErro(error.message)
    }
  }

  return (
    <section className="page">
      {lista.length > 0 && (
        <header className="page-header">
          <button type="button" className="button-link is-danger" onClick={() => setEsvaziando(true)}>
            Esvaziar lixeira
          </button>
        </header>
      )}
      <p className="count">Os itens são excluídos definitivamente após 3 dias na lixeira.</p>

      {erro && <p className="error" role="alert">{erro}</p>}

      {raizes.length === 0 ? (
        <p className="empty">Nada na lixeira.</p>
      ) : (
        <ul className="lixeira-lista">
          {raizes.map((pagina) => (
            <li key={pagina.id} className="lixeira-item">
              <span className="home-icone">{iconeDaPagina(pagina)}</span>
              <span className="lixeira-texto">
                <strong>{pagina.titulo || 'Sem título'}</strong>
                <small>Movida para a lixeira em {formatarData(pagina.lixeira)}</small>
              </span>
              <span className="lixeira-acoes">
                <button type="button" className="btn-secundario" onClick={() => restaurar(pagina)}>
                  Restaurar
                </button>
                <button type="button" className="button-link is-danger" onClick={() => setPaginaExcluir(pagina)}>
                  Excluir
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        aberto={Boolean(paginaExcluir)}
        titulo="Excluir definitivamente?"
        mensagem={`"${paginaExcluir?.titulo || 'Sem título'}" e suas subpáginas serão excluídas para sempre. Esta ação não pode ser desfeita.`}
        rotuloConfirmar="Excluir"
        perigo
        onConfirmar={() => {
          const alvo = paginaExcluir
          setPaginaExcluir(null)
          if (alvo) excluirDefinitivamente(alvo.id)
        }}
        onCancelar={() => setPaginaExcluir(null)}
      />

      <ConfirmDialog
        aberto={esvaziando}
        titulo="Esvaziar a lixeira?"
        mensagem="Todas as páginas da lixeira serão excluídas definitivamente. Esta ação não pode ser desfeita."
        rotuloConfirmar="Esvaziar"
        perigo
        onConfirmar={() => {
          setEsvaziando(false)
          esvaziarLixeira()
        }}
        onCancelar={() => setEsvaziando(false)}
      />
    </section>
  )
}
