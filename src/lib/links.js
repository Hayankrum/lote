// Reconhece links em blocos de nota: [texto](url) e URLs simples.
const PADRAO_LINK = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|((?:https?:\/\/|www\.)[^\s<>"']+)/gi

function normalizarUrl(url) {
  return /^www\./i.test(url) ? `https://${url}` : url
}

// Remove pontuação que costuma acompanhar a URL no texto (ex.: ponto final).
// Parênteses só saem quando não fazem parte do endereço.
function separarPontuacao(url) {
  let limpa = url.replace(/[.,;:!?]+$/, '')
  const abertos = (limpa.match(/\(/g) ?? []).length
  let fechados = (limpa.match(/\)/g) ?? []).length
  while (fechados > abertos && limpa.endsWith(')')) {
    limpa = limpa.slice(0, -1)
    fechados -= 1
  }
  return { limpa, pontuacao: url.slice(limpa.length) }
}

// Divide o texto em partes normais e links, preservando a ordem original.
export function analisarTexto(texto) {
  const partes = []
  const regex = new RegExp(PADRAO_LINK.source, 'gi')
  let ultimo = 0
  let encontrado

  while ((encontrado = regex.exec(texto))) {
    const [completo, rotuloMarkdown, urlMarkdown, urlSimples] = encontrado
    const inicio = encontrado.index

    if (inicio > ultimo) {
      partes.push({ tipo: 'texto', texto: texto.slice(ultimo, inicio) })
    }

    if (urlMarkdown) {
      partes.push({ tipo: 'link', rotulo: rotuloMarkdown, url: urlMarkdown })
    } else {
      const { limpa, pontuacao } = separarPontuacao(urlSimples)
      partes.push({ tipo: 'link', rotulo: limpa, url: normalizarUrl(limpa) })
      if (pontuacao) partes.push({ tipo: 'texto', texto: pontuacao })
    }

    ultimo = inicio + completo.length
  }

  if (ultimo < texto.length) {
    partes.push({ tipo: 'texto', texto: texto.slice(ultimo) })
  }

  return partes
}
