import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { atualizarPagina, excluirDefinitivamente, marcarConcluida, novoBloco, restaurarPagina } from '../data/repo'
import { CAMINHOS, navegar } from '../app/routes.jsx'
import { ehLista, numerarBlocos, opcoesBusca, autoCrescer } from '../lib/blocos'
import { TIPOS_POST, tipoDaPagina } from '../lib/tipos'
import Block from '../components/Block'
import BlocoLeitura from '../components/BlocoLeitura'
import ConfirmDialog from '../components/ConfirmDialog'
import EmojiPicker from '../components/EmojiPicker'
import ValorView from '../components/tipos/ValorView'
import TempoView from '../components/tipos/TempoView'
import ListaView from '../components/tipos/ListaView'
import KanbanView from '../components/tipos/KanbanView'
import { IconeConcluida } from '../components/Icones'
import { rotuloPeriodo } from '../lib/datas'
import CreateNoteModal from '../components/CreateNoteModal'

const TITULO_TITULO = '__titulo__'

export default function EditorPage({ id, onAviso }) {
  const paginaDb = useLiveQuery(
    () => (id ? db.paginas.get(id) : Promise.resolve(undefined)),
    [id]
  )
  const [titulo, setTitulo] = useState('')
  const [icone, setIcone] = useState('')
  const [blocos, setBlocos] = useState(null)
  const [foco, setFoco] = useState(null)
  const [menu, setMenu] = useState(null)
  const [picker, setPicker] = useState(false)
  const [encontrada, setEncontrada] = useState(null)
  const [arrastandoId, setArrastandoId] = useState(null)
  const [sobre, setSobre] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const [editandoAgendamento, setEditandoAgendamento] = useState(false)
  const [modoLeitura, setModoLeitura] = useState(false)

  const inicializadoRef = useRef(null)
  const valoresRef = useRef({ titulo: '', icone: '', blocos: null })
  const sujoRef = useRef(false)
  const timerRef = useRef(null)

  // Ao trocar de página, descarta o conteúdo anterior (ajuste durante a renderização).
  const [idAnterior, setIdAnterior] = useState(id)
  if (idAnterior !== id) {
    setIdAnterior(id)
    setBlocos(null)
    setMenu(null)
    setPicker(false)
    setEncontrada(null)
    setArrastandoId(null)
    setSobre(null)
    setModoLeitura(false)
  }

  // Verifica se a página existe.
  useEffect(() => {
    if (!id) return undefined

    let ativo = true
    db.paginas.get(id).then((p) => {
      if (ativo) setEncontrada({ id, existe: Boolean(p) })
    })
    return () => {
      ativo = false
    }
  }, [id])

  // Carrega o conteúdo uma única vez por página.
  useLayoutEffect(() => {
    if (!paginaDb || paginaDb.id !== id || inicializadoRef.current === id) return
    inicializadoRef.current = id
    const tipo = tipoDaPagina(paginaDb)
    const blocosIniciais =
      tipo === 'nota' ? (paginaDb.blocos?.length ? paginaDb.blocos : [novoBloco()]) : []
    valoresRef.current =
      tipo === 'nota'
        ? { titulo: paginaDb.titulo ?? '', icone: paginaDb.icone ?? '', blocos: blocosIniciais }
        : { titulo: paginaDb.titulo ?? '', icone: paginaDb.icone ?? '' }
    setTitulo(paginaDb.titulo ?? '')
    setIcone(paginaDb.icone ?? '')
    setBlocos(blocosIniciais)
  }, [paginaDb, id])

  function salvarConteudo() {
    if (!sujoRef.current || !inicializadoRef.current) return
    sujoRef.current = false
    atualizarPagina(inicializadoRef.current, { ...valoresRef.current }).catch((error) => {
      onAviso?.(error.message)
    })
  }

  function marcarSujo() {
    sujoRef.current = true
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(salvarConteudo, 500)
  }

  // Salva o que estiver pendente ao sair da página ou desmontar.
  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current)
      if (sujoRef.current && inicializadoRef.current) {
        sujoRef.current = false
        atualizarPagina(inicializadoRef.current, { ...valoresRef.current }).catch(() => {})
      }
    }
  }, [id])

  // Aplica o foco solicitado após a renderização.
  useEffect(() => {
    if (!foco) return
    const el = document.querySelector(`[data-bloco="${foco.id}"]`)
    if (el) {
      el.focus()
      const pos = foco.pos ?? el.value.length
      el.setSelectionRange(pos, pos)
    }
  }, [foco])

  useEffect(() => {
    const el = document.querySelector('.pagina-titulo')
    autoCrescer(el)
  }, [titulo])

  function definirTitulo(valor) {
    setTitulo(valor)
    valoresRef.current.titulo = valor
    marcarSujo()
  }

  function definirIcone(valor) {
    setIcone(valor)
    valoresRef.current.icone = valor
    marcarSujo()
  }

  function definirBlocos(novo) {
    setBlocos(novo)
    valoresRef.current.blocos = novo
    marcarSujo()
  }

  // ---------- Comandos de bloco ----------

  function mudarTexto(idx, texto) {
    const idBloco = blocos[idx].id
    definirBlocos(blocos.map((b, i) => (i === idx ? { ...b, texto } : b)))
    if (texto.startsWith('/')) {
      setMenu({ blocoId: idBloco, query: texto.slice(1), sel: 0, origem: 'slash' })
      return
    }
    setMenu((m) => {
      if (!m || m.blocoId !== idBloco) return m
      if (m.origem !== 'botao') return null
      // Menu aberto pelo botão: o que for digitado vira filtro da busca.
      const base = m.textoBase ?? ''
      const resto = texto.startsWith(base) ? texto.slice(base.length) : texto
      return { ...m, query: resto, sel: 0 }
    })
  }

  // Abre/fecha o menu de blocos pelo botão no início da linha.
  function abrirMenu(idx) {
    const idBloco = blocos[idx].id
    setMenu((m) =>
      m?.blocoId === idBloco
        ? null
        : { blocoId: idBloco, query: '', sel: 0, origem: 'botao', textoBase: blocos[idx].texto ?? '' }
    )
  }

  function inserirApos(idx, tipo = 'texto') {
    const novo = novoBloco(tipo)
    const copia = [...blocos]
    copia.splice(idx + 1, 0, novo)
    definirBlocos(copia)
    setFoco({ id: novo.id, pos: 0 })
    return novo
  }

  function aoEnter(idx) {
    const atual = blocos[idx]
    // Enter em item vazio de lista sai da lista.
    if (ehLista(atual.tipo) && !atual.texto.trim()) {
      definirBlocos(blocos.map((b, i) => (i === idx ? { ...b, tipo: 'texto' } : b)))
      return
    }
    inserirApos(idx, ehLista(atual.tipo) ? atual.tipo : 'texto')
  }

  function aoBackspace(idx) {
    const atual = blocos[idx]
    // Primeiro backspace em bloco com estilo converte para texto simples.
    if (atual.tipo !== 'texto') {
      definirBlocos(blocos.map((b, i) => (i === idx ? { ...b, tipo: 'texto' } : b)))
      return
    }
    if (idx === 0) {
      if (!atual.texto) setFoco({ id: TITULO_TITULO })
      return
    }
    const anterior = blocos[idx - 1]
    if (anterior.tipo === 'divisor') {
      definirBlocos(blocos.filter((_, i) => i !== idx - 1))
      setFoco({ id: atual.id, pos: 0 })
      return
    }
    const pos = anterior.texto.length
    const copia = blocos.filter((_, i) => i !== idx)
    copia[idx - 1] = { ...anterior, texto: anterior.texto + atual.texto }
    definirBlocos(copia)
    setFoco({ id: anterior.id, pos })
  }

  function aoSeta(idx, dir) {
    let alvoIdx = idx + dir
    while (blocos[alvoIdx] && blocos[alvoIdx].tipo === 'divisor') {
      alvoIdx += dir
    }
    const alvo = blocos[alvoIdx]
    if (!alvo) {
      if (dir < 0 && idx === 0) setFoco({ id: TITULO_TITULO })
      return
    }
    setFoco({ id: alvo.id, pos: dir < 0 ? alvo.texto.length : 0 })
  }

  function alternarCheck(idx) {
    definirBlocos(blocos.map((b, i) => (i === idx ? { ...b, checked: !b.checked } : b)))
  }

  // ---------- Menu "/" ----------

  const opcoes = menu ? opcoesBusca(menu.query) : []

  function navegarMenu(delta) {
    if (!menu || !opcoes.length) return
    setMenu({ ...menu, sel: (menu.sel + delta + opcoes.length) % opcoes.length })
  }

  function confirmarMenu() {
    if (!menu || !opcoes.length) return
    escolherOpcao(opcoes[menu.sel] ?? opcoes[0])
  }

  function escolherOpcao(opcao) {
    if (!menu) return
    const idx = blocos.findIndex((b) => b.id === menu.blocoId)
    setMenu(null)
    if (idx < 0) return

    // No menu aberto pelo botão, mantém o texto que já estava no bloco
    // (a menos que ele tenha sido usado como termo de busca).
    const textoAtual = blocos[idx].texto ?? ''
    const preservar = menu.origem === 'botao' && textoAtual === (menu.textoBase ?? '')
    const textoFinal = preservar ? textoAtual : ''

    if (opcao.tipo === 'divisor') {
      const copia = [...blocos]
      copia[idx] = { ...copia[idx], tipo: 'divisor', texto: '' }
      const novo = novoBloco('texto', textoFinal)
      copia.splice(idx + 1, 0, novo)
      definirBlocos(copia)
      setFoco({ id: novo.id, pos: 0 })
      return
    }
    definirBlocos(blocos.map((b, i) => (i === idx ? { ...b, tipo: opcao.tipo, texto: textoFinal } : b)))
    setFoco({ id: menu.blocoId, pos: textoFinal.length })
  }

  // ---------- Arrastar e soltar ----------

  function soltar(sobreIdx, clientY, el) {
    if (!arrastandoId) return
    const de = blocos.findIndex((b) => b.id === arrastandoId)
    const retangulo = el.getBoundingClientRect()
    const depois = clientY > retangulo.top + retangulo.height / 2
    setArrastandoId(null)
    setSobre(null)
    if (de < 0) return
    const copia = [...blocos]
    const [movido] = copia.splice(de, 1)
    const destino = Math.max(0, Math.min(sobreIdx - (de < sobreIdx ? 1 : 0) + (depois ? 1 : 0), copia.length))
    copia.splice(destino, 0, movido)
    definirBlocos(copia)
  }

  function aoTekdownTitulo(e) {
    if (e.key !== 'Enter' || e.shiftKey) return
    e.preventDefault()
    if (tipoAtual !== 'nota') {
      // Noutros tipos, Enter vai para o primeiro campo da view.
      document.querySelector('.tipo-view input, .tipo-view textarea')?.focus()
      return
    }
    if (blocos?.length) {
      const primeiro = blocos[0]
      setFoco({ id: primeiro.id, pos: primeiro.texto.length })
    } else {
      const novo = novoBloco()
      definirBlocos([novo])
      setFoco({ id: novo.id, pos: 0 })
    }
  }

  // ---------- Estados ----------

  if (encontrada?.id === id && !encontrada.existe) {
    return (
      <section className="page">
        <p className="empty">Página não encontrada.</p>
        <div className="panel-acoes">
          <button type="button" className="btn-primario" onClick={() => navegar(CAMINHOS.inicio)}>
            Ir para o início
          </button>
        </div>
      </section>
    )
  }

  if (paginaDb?.lixeira) {
    return (
      <section className="page">
        <div className="notice">
          Esta página está na lixeira.
          <button type="button" className="button-link" onClick={() => restaurarPagina(id).catch((e) => onAviso?.(e.message))}>
            Restaurar
          </button>
          <button type="button" className="button-link is-danger" onClick={() => setExcluindo(true)}>
            Excluir
          </button>
        </div>

        <ConfirmDialog
          aberto={excluindo}
          titulo="Excluir definitivamente?"
          mensagem={`"${paginaDb.titulo || 'Sem título'}" e suas subpáginas serão excluídas para sempre. Esta ação não pode ser desfeita.`}
          rotuloConfirmar="Excluir"
          perigo
          onConfirmar={() => {
            setExcluindo(false)
            excluirDefinitivamente(id)
            navegar(CAMINHOS.inicio)
          }}
          onCancelar={() => setExcluindo(false)}
        />
      </section>
    )
  }

  if (blocos === null) {
    return (
      <section className="page">
        <p className="empty">Carregando...</p>
      </section>
    )
  }

  const numeros = numerarBlocos(blocos)
  const periodo = rotuloPeriodo(paginaDb)
  const tipoAtual = tipoDaPagina(paginaDb)
  const infoTipo = TIPOS_POST[tipoAtual]

  return (
    <section className="page-editor">
      <div className="pagina-topo">
        <div className="pagina-icone-wrap">
          <button type="button" className="pagina-icone" title="Alterar ícone" onClick={() => setPicker((v) => !v)}>
            {icone || <span className="icone-hint">{infoTipo.icone}</span>}
          </button>
          {picker && (
            <EmojiPicker
              comRemover={Boolean(icone)}
              onEscolher={(valor) => {
                definirIcone(valor)
                setPicker(false)
              }}
            />
          )}
        </div>
        <textarea
          className="pagina-titulo"
          data-bloco={TITULO_TITULO}
          rows={1}
          value={titulo}
          maxLength={400}
          placeholder="Sem título"
          aria-label="Título da página"
          onChange={(e) => {
            definirTitulo(e.target.value)
            autoCrescer(e.target)
          }}
          onKeyDown={aoTekdownTitulo}
        />
        <div className="pagina-status-linha">
          <span className="pagina-tipo-badge" title={`Tipo: ${infoTipo.rotulo}`}>
            <span aria-hidden="true">{infoTipo.icone}</span> {infoTipo.rotulo}
          </span>
          {/* Nota e valor são marcadas manualmente. */}
          {(tipoAtual === 'nota' || tipoAtual === 'valor') && (
            <button
              type="button"
              className={`pagina-conclusao ${paginaDb?.concluida ? 'is-concluida' : ''}`}
              aria-pressed={Boolean(paginaDb?.concluida)}
              onClick={() =>
                marcarConcluida(id, !paginaDb?.concluida).catch((error) => onAviso?.(error.message))
              }
            >
              <IconeConcluida />
              {paginaDb?.concluida ? 'Concluída' : 'Marcar como concluída'}
            </button>
          )}

          {/* Lista e kanban são concluídos sozinhos (itens todos marcados ou
              cards todos na coluna de conclusão). */}
          {(tipoAtual === 'lista' || tipoAtual === 'kanban') && Boolean(paginaDb?.concluida) && (
            <span
              className="pagina-conclusao is-concluida is-estatica"
              title="Concluída automaticamente"
            >
              <IconeConcluida />
              Concluída
            </span>
          )}
        </div>
      </div>

      <div className="pagina-periodo-linha">
        <p className="pagina-periodo">{periodo || 'Sem data agendada'}</p>
        {tipoAtual === 'nota' && (
          <button
            type="button"
            className="button-link"
            aria-pressed={modoLeitura}
            onClick={() => setModoLeitura((valor) => !valor)}
          >
            {modoLeitura ? 'Editar' : 'Visualizar'}
          </button>
        )}
        <button type="button" className="button-link" onClick={() => setEditandoAgendamento(true)}>
          Editar data e horário
        </button>
      </div>

      {tipoAtual === 'nota' ? (
        modoLeitura ? (
          <div className="pagina-blocos is-leitura">
            {blocos.map((bloco, idx) => (
              <BlocoLeitura
                key={bloco.id}
                bloco={bloco}
                numero={numeros[idx]}
                onAlternarCheck={() => alternarCheck(idx)}
                onEditar={() => {
                  setModoLeitura(false)
                  setFoco({ id: bloco.id, pos: (bloco.texto ?? '').length })
                }}
              />
            ))}
          </div>
        ) : (
          <div className="pagina-blocos">
            {blocos.map((bloco, idx) => {
              return (
                <Block
                  key={bloco.id}
                  bloco={bloco}
                  indice={idx}
                  numero={numeros[idx]}
                  menu={menu?.blocoId === bloco.id ? menu : null}
                  arrastando={arrastandoId === bloco.id}
                  sobre={Boolean(sobre === idx && arrastandoId && arrastandoId !== bloco.id)}
                  onMudar={(texto) => mudarTexto(idx, texto)}
                  onEnter={() => aoEnter(idx)}
                  onBackspace={() => aoBackspace(idx)}
                  onSeta={(dir) => aoSeta(idx, dir)}
                  onAlternarCheck={() => alternarCheck(idx)}
                  onAdicionar={() => inserirApos(idx)}
                  onMenuAbrir={() => abrirMenu(idx)}
                  onEscolherOpcao={escolherOpcao}
                  onMenuNavegar={navegarMenu}
                  onMenuConfirmar={confirmarMenu}
                  onMenuFechar={() => setMenu(null)}
                  onIniciarArrasto={() => setArrastandoId(bloco.id)}
                  onFimArrasto={() => {
                    setArrastandoId(null)
                    setSobre(null)
                  }}
                  onArrastarSobre={(i) => setSobre(i)}
                  onSoltar={soltar}
                />
              )
            })}

            <button type="button" className="add-final" onClick={() => inserirApos(blocos.length - 1)}>
              <span aria-hidden="true">+</span>
              <span>Novo bloco</span>
            </button>
          </div>
        )
      ) : (
        <div key={id} className="pagina-conteudo-tipo">
          {tipoAtual === 'valor' && <ValorView pagina={paginaDb} onAviso={onAviso} />}
          {tipoAtual === 'tempo' && <TempoView pagina={paginaDb} onAviso={onAviso} />}
          {tipoAtual === 'lista' && <ListaView pagina={paginaDb} onAviso={onAviso} />}
          {tipoAtual === 'kanban' && <KanbanView pagina={paginaDb} onAviso={onAviso} />}
        </div>
      )}

      {editandoAgendamento && (
        <CreateNoteModal
          paginaInicial={paginaDb}
          onFechar={() => setEditandoAgendamento(false)}
          onConfirmar={async (agendamento) => {
            await atualizarPagina(id, agendamento)
            setEditandoAgendamento(false)
          }}
        />
      )}
    </section>
  )
}
