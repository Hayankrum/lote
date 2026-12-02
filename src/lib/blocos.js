// Tipos de bloco disponíveis no editor e no menu de comandos "/".
export const TIPOS_BLOCO = [
  { tipo: 'texto', rotulo: 'Texto', descricao: 'Bloco de texto simples', icone: 'Aa' },
  { tipo: 'h1', rotulo: 'Título 1', descricao: 'Seção grande', icone: 'H₁' },
  { tipo: 'h2', rotulo: 'Título 2', descricao: 'Seção média', icone: 'H₂' },
  { tipo: 'h3', rotulo: 'Título 3', descricao: 'Seção pequena', icone: 'H₃' },
  { tipo: 'lista', rotulo: 'Lista com marcadores', descricao: 'Itens com marcador', icone: '•' },
  { tipo: 'numerada', rotulo: 'Lista numerada', descricao: 'Itens numerados', icone: '1.' },
  { tipo: 'tarefa', rotulo: 'Lista de tarefas', descricao: 'Caixas de seleção', icone: '☑' },
  { tipo: 'citacao', rotulo: 'Citação', descricao: 'Destaque uma frase', icone: '❝' },
  { tipo: 'codigo', rotulo: 'Bloco de código', descricao: 'Trecho monoespaçado', icone: '</>' },
  { tipo: 'divisor', rotulo: 'Divisor', descricao: 'Linha separadora', icone: '―' },
]

const TIPOS_DE_LISTA = ['lista', 'numerada', 'tarefa']

export const PLACEHOLDERS = {
  texto: 'Escreva ou clique em "/"',
  h1: 'Título 1',
  h2: 'Título 2',
  h3: 'Título 3',
  lista: 'Item',
  numerada: 'Item',
  tarefa: 'To-do',
  citacao: 'Citação',
  codigo: 'Código',
}

export function ehLista(tipo) {
  return TIPOS_DE_LISTA.includes(tipo)
}

// Posição de cada bloco em listas numeradas (null fora de uma sequência).
export function numerarBlocos(blocos) {
  let contador = 0
  return blocos.map((bloco) => {
    if (bloco.tipo === 'numerada') {
      contador += 1
      return contador
    }
    contador = 0
    return null
  })
}

export function opcoesBusca(query) {
  const busca = query.trim().toLowerCase()
  if (!busca) return TIPOS_BLOCO
  return TIPOS_BLOCO.filter(
    (opcao) =>
      opcao.rotulo.toLowerCase().includes(busca) ||
      opcao.tipo.includes(busca) ||
      opcao.descricao.toLowerCase().includes(busca)
  )
}

// Ajusta a altura de um textarea ao conteúdo.
export function autoCrescer(el) {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}
