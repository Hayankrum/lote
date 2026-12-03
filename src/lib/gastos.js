export const CATEGORIAS_GASTOS = [
  { id: 'moradia', rotulo: 'Moradia', cor: '#a855f7' },
  { id: 'alimentacao', rotulo: 'Alimentação', cor: '#ec4899' },
  { id: 'transporte', rotulo: 'Transporte', cor: '#6366f1' },
  { id: 'saude', rotulo: 'Saúde', cor: '#14b8a6' },
  { id: 'lazer', rotulo: 'Lazer', cor: '#f59e0b' },
  { id: 'contas', rotulo: 'Contas', cor: '#f97316' },
  { id: 'outros', rotulo: 'Outros', cor: '#737373' },
]

export function categoriaGasto(id) {
  return CATEGORIAS_GASTOS.find((categoria) => categoria.id === id)
    ?? CATEGORIAS_GASTOS[CATEGORIAS_GASTOS.length - 1]
}
