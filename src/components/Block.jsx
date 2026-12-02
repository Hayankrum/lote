import { useEffect, useRef } from 'react'
import SlashMenu from './SlashMenu'
import { PLACEHOLDERS, autoCrescer } from '../lib/blocos'

export default function Block({
  bloco,
  indice,
  numero,
  menu,
  arrastando,
  sobre,
  onMudar,
  onEnter,
  onBackspace,
  onSeta,
  onAlternarCheck,
  onAdicionar,
  onMenuAbrir,
  onEscolherOpcao,
  onMenuNavegar,
  onMenuConfirmar,
  onMenuFechar,
  onIniciarArrasto,
  onFimArrasto,
  onArrastarSobre,
  onSoltar,
}) {
  const ref = useRef(null)
  const texto = bloco.texto ?? ''
  const ehDivisor = bloco.tipo === 'divisor'

  useEffect(() => {
    if (!ehDivisor) autoCrescer(ref.current)
  }, [texto, ehDivisor])

  function aoTekdown(e) {
    if (menu) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        onMenuNavegar(1)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        onMenuNavegar(-1)
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        onMenuConfirmar()
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        onMenuFechar()
        return
      }
    }

    const el = e.currentTarget
    const noInicio = el.selectionStart === 0 && el.selectionEnd === 0
    const noFim = el.selectionStart === el.value.length && el.selectionEnd === el.value.length

    if (e.key === 'Enter' && !e.shiftKey && bloco.tipo !== 'codigo') {
      e.preventDefault()
      onEnter()
      return
    }
    if (e.key === 'Backspace' && noInicio) {
      e.preventDefault()
      onBackspace()
      return
    }
    if (e.key === 'ArrowUp' && noInicio) {
      e.preventDefault()
      onSeta(-1)
      return
    }
    if (e.key === 'ArrowDown' && noFim) {
      e.preventDefault()
      onSeta(1)
    }
  }

  // Abre o menu de blocos pelo botão do gutter (sem precisar digitar "/").
  function abrirMenu() {
    // Leva o foco para o campo para navegar pelo menu com as setas.
    if (document.activeElement !== ref.current) ref.current?.focus()
    onMenuAbrir()
  }

  const arrasto = {
    draggable: arrastando || undefined,
    onDragStart: (e) => {
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', bloco.id)
      onIniciarArrasto()
    },
    onDragEnd: onFimArrasto,
    onDragOver: (e) => {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      onArrastarSobre(indice)
    },
    onDrop: (e) => {
      e.preventDefault()
      onSoltar(indice, e.clientY, e.currentTarget)
    },
  }

  const classe = `block block-${bloco.tipo}${sobre ? ' is-sobre' : ''}${arrastando ? ' is-arrastando' : ''}${
    bloco.tipo === 'tarefa' && bloco.checked ? ' is-concluida' : ''
  }${menu ? ' is-menu' : ''}`

  if (ehDivisor) {
    return (
      <div className={classe} {...arrasto}>
        <div className="block-gutter">
          <button type="button" className="gutter-btn" title="Inserir bloco abaixo" onMouseDown={(e) => e.preventDefault()} onClick={onAdicionar}>
            +
          </button>
          <button type="button" className="gutter-btn gutter-arrastar" title="Arrastar bloco" onMouseDown={onIniciarArrasto}>
            ⠿
          </button>
        </div>
        <hr className="block-linha" />
      </div>
    )
  }

  return (
    <div className={classe} {...arrasto}>
      <div className="block-gutter">
        <button type="button" className="gutter-btn" title="Inserir bloco abaixo" onMouseDown={(e) => e.preventDefault()} onClick={onAdicionar}>
          +
        </button>
        <button
          type="button"
          className="gutter-btn gutter-menu"
          title="Escolher tipo de bloco"
          aria-label="Abrir menu de blocos"
          aria-haspopup="listbox"
          aria-expanded={Boolean(menu)}
          onMouseDown={(e) => e.preventDefault()}
          onClick={abrirMenu}
        >
          /
        </button>
        <button type="button" className="gutter-btn gutter-arrastar" title="Arrastar bloco" onMouseDown={onIniciarArrasto}>
          ⠿
        </button>
      </div>

      {numero != null && <span className="block-numero">{numero}.</span>}

      {bloco.tipo === 'tarefa' && (
        <button
          type="button"
          className={`check ${bloco.checked ? 'is-checked' : ''}`}
          aria-label={bloco.checked ? 'Desmarcar tarefa' : 'Concluir tarefa'}
          aria-pressed={Boolean(bloco.checked)}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onAlternarCheck}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3.5 8.5 3 3 6-6.5" />
          </svg>
        </button>
      )}

      <textarea
        ref={ref}
        className={`block-campo block-tipo-${bloco.tipo}`}
        data-bloco={bloco.id}
        rows={1}
        value={texto}
        placeholder={PLACEHOLDERS[bloco.tipo] ?? 'Escreva'}
        spellCheck={bloco.tipo !== 'codigo'}
        aria-label="Conteúdo do bloco"
        onChange={(e) => {
          onMudar(e.target.value)
          autoCrescer(e.target)
        }}
        onKeyDown={aoTekdown}
        onBlur={onMenuFechar}
      />

      {menu && (
        <SlashMenu query={menu.query} selecionado={menu.sel} onEscolher={onEscolherOpcao} />
      )}
    </div>
  )
}
