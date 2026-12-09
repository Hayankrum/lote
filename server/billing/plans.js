export const LIMITE_PAGINAS_GRATIS = 50

export const PLANOS = [
  {
    id: 'free',
    nome: 'Grátis',
    descricao: 'Para organizar o dia a dia.',
    limitePaginas: LIMITE_PAGINAS_GRATIS,
    precos: { mes: 0, ano: 0 },
    recursos: [
      `Até ${LIMITE_PAGINAS_GRATIS} páginas ativas`,
      'Sincronização entre dispositivos',
    ],
  },
  {
    id: 'pro',
    nome: 'Pro',
    descricao: 'Para quem precisa de espaço sem limites.',
    limitePaginas: null,
    precos: { mes: 19.9, ano: 199 },
    recursos: [
      'Páginas ilimitadas',
      'Sincronização entre dispositivos',
    ],
  },
]

export const PLANO_PADRAO = 'free'

export function obterPlano(id) {
  return PLANOS.find((plano) => plano.id === id) ?? PLANOS[0]
}

export function limiteDoPlano(id) {
  return obterPlano(id).limitePaginas
}
