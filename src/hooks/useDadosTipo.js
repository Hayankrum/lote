import { useCallback, useEffect, useRef, useState } from 'react'
import { atualizarPagina } from '../data/repo'

// Estado local de um campo de dados do tipo (valor, tempo, lista, kanban)
// com salvamento em debounce. As views são montadas com key={id}, então o
// estado nasce pronto a partir da página; ao desmontar, o que estiver
// pendente é despejado antes de a tela trocar de página.
export function useDadosTipo(pagina, campo, padrao, onAviso, atraso = 500) {
  const id = pagina?.id
  const [dados, setDados] = useState(() => pagina?.[campo] ?? padrao)
  const dadosRef = useRef(dados)
  const sujoRef = useRef(false)
  const timerRef = useRef(null)
  const avisoRef = useRef(onAviso)

  // Mantém a referência da callback mais recente sem escrever em ref no render.
  useEffect(() => {
    avisoRef.current = onAviso
  })

  const gravar = useCallback(() => {
    window.clearTimeout(timerRef.current)
    if (!sujoRef.current || !id) return
    sujoRef.current = false
    atualizarPagina(id, { [campo]: dadosRef.current }).catch((error) => {
      avisoRef.current?.(error.message)
    })
  }, [id, campo])

  // imediato = true grava na hora (ações discretas como marcar ou arrastar).
  const alterar = useCallback(
    (novo, imediato = false) => {
      dadosRef.current = novo
      sujoRef.current = true
      setDados(novo)
      window.clearTimeout(timerRef.current)
      if (imediato) gravar()
      else timerRef.current = window.setTimeout(gravar, atraso)
    },
    [gravar, atraso]
  )

  // Despeja pendências ao desmontar (troca de página ou saída do app).
  useEffect(() => () => gravar(), [gravar])

  return [dados, alterar]
}
