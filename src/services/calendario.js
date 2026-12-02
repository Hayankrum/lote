const CHAVE = 'nova-inicio-semana'
const EVENTO = 'calendario:alterado'

// Opções para o primeiro dia da semana no calendário da Agenda.
// "dia" usa a numeração do Date (0 = domingo ... 6 = sábado).
export const OPCOES_INICIO = [
  { valor: 'sabado', rotulo: 'Sábado', dia: 6 },
  { valor: 'domingo', rotulo: 'Domingo', dia: 0 },
  { valor: 'segunda', rotulo: 'Segunda-feira', dia: 1 },
]

const PADRAO = 'domingo'

export function chaveInicioSemana() {
  const valor = localStorage.getItem(CHAVE)
  return OPCOES_INICIO.some((opcao) => opcao.valor === valor) ? valor : PADRAO
}

// Número do dia em que a grade começa (0 = domingo ... 6 = sábado).
export function inicioSemana() {
  return OPCOES_INICIO.find((opcao) => opcao.valor === chaveInicioSemana()).dia
}

export function definirInicioSemana(valor) {
  if (!OPCOES_INICIO.some((opcao) => opcao.valor === valor)) return
  localStorage.setItem(CHAVE, valor)
  window.dispatchEvent(new Event(EVENTO))
}

export function aoAlterarInicioSemana(callback) {
  window.addEventListener(EVENTO, callback)
  return () => window.removeEventListener(EVENTO, callback)
}
