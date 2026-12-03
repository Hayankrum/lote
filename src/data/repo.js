import { db } from './db'
import { sincronizar } from '../services/sync'
import { colunasPadrao } from '../lib/tipos'

const TRES_DIAS = 3 * 24 * 60 * 60 * 1000

export function novoBloco(tipo = 'texto', texto = '') {
  return { id: crypto.randomUUID(), tipo, texto, checked: false }
}

// Estrutura inicial dos dados próprios de cada tipo de post.
export function dadosIniciais(tipo, { descricao = '', unidade = '', categoria = 'outros' } = {}) {
  switch (tipo) {
    case 'valor':
      return { valor: { unidade, categoria, entradas: [] } }
    case 'tempo':
      return { tempo: { acumuladoMs: 0, sessoes: [], rodandoDesde: null } }
    case 'lista':
      return { lista: { itens: [] } }
    case 'kanban':
      return { kanban: { colunas: colunasPadrao() } }
    default:
      return { blocos: [novoBloco('texto', descricao)] }
  }
}

async function gravar(registro) {
  await db.transaction('rw', db.paginas, db.outbox, async () => {
    await db.paginas.put(registro)
    await db.outbox.add({ operacao: 'upsert', registroId: registro.id })
  })
  sincronizar()
}

async function contarAtivas() {
  const total = await db.paginas.count()
  const naLixeira = await db.paginas.where('lixeira').above(0).count()
  return total - naLixeira
}

export async function criarPagina({
  parentId = '',
  tipo = 'nota',
  titulo = '',
  icone = '',
  dia,
  dataInicio,
  dataFim,
  diasSelecionados,
  repeticao,
  horaInicio = '',
  horaFim = '',
  descricao = '',
  unidade = '',
  categoria = 'outros',
  limite = null,
} = {}) {
  if (limite != null && (await contarAtivas()) >= limite) {
    throw new Error('Você atingiu o limite de páginas do seu plano.')
  }
  const agora = Date.now()
  const registro = {
    id: crypto.randomUUID(),
    parentId,
    tipo,
    titulo,
    icone,
    ...(dia ? { dia } : {}),
    ...(dataInicio ? { dataInicio } : {}),
    ...(dataFim ? { dataFim } : {}),
    ...(diasSelecionados ? { diasSelecionados } : {}),
    ...(repeticao ? { repeticao } : {}),
    ...(horaInicio ? { horaInicio } : {}),
    ...(horaFim ? { horaFim } : {}),
    ...dadosIniciais(tipo, { descricao, unidade, categoria }),
    favorita: false,
    lixeira: 0,
    criadaEm: agora,
    atualizadaEm: agora,
  }
  await gravar(registro)
  return registro.id
}

export async function atualizarPagina(id, mudancas) {
  await db.transaction('rw', db.paginas, db.outbox, async () => {
    await db.paginas.update(id, { ...mudancas, atualizadaEm: Date.now() })
    await db.outbox.add({ operacao: 'upsert', registroId: id })
  })
  sincronizar()
}

// Marca/desmarca conclusão guardando o momento exato, usado nos registros
// de atividades concluídas da página de Progresso.
export async function marcarConcluida(id, concluida) {
  await atualizarPagina(
    id,
    concluida
      ? { concluida: true, concluidaEm: Date.now() }
      : { concluida: false, concluidaEm: null }
  )
}

export async function alternarFavorito(pagina) {
  await atualizarPagina(pagina.id, { favorita: !pagina.favorita })
}

async function coletarDescendentes(id) {
  const resultado = []
  let fila = [id]
  while (fila.length) {
    const filhos = await db.paginas.where('parentId').anyOf(fila).toArray()
    fila = filhos.map((filho) => filho.id)
    resultado.push(...filhos)
  }
  return resultado
}

export async function moverParaLixeira(id) {
  const pagina = await db.paginas.get(id)
  if (!pagina) return
  const agora = Date.now()
  const alvos = [id, ...(await coletarDescendentes(id)).map((p) => p.id)]
  await db.transaction('rw', db.paginas, db.outbox, async () => {
    for (const alvo of alvos) {
      await db.paginas.update(alvo, { lixeira: agora, atualizadaEm: agora })
      await db.outbox.add({ operacao: 'upsert', registroId: alvo })
    }
  })
  sincronizar()
}

export async function restaurarPagina(id) {
  const pagina = await db.paginas.get(id)
  if (!pagina || !pagina.lixeira) return
  // Só restaura os descendentes que foram movidos junto com esta página.
  const juntas = (await coletarDescendentes(id)).filter((d) => d.lixeira === pagina.lixeira)
  await db.transaction('rw', db.paginas, db.outbox, async () => {
    for (const alvo of [pagina, ...juntas]) {
      await db.paginas.update(alvo.id, { lixeira: 0, atualizadaEm: Date.now() })
      await db.outbox.add({ operacao: 'upsert', registroId: alvo.id })
    }
  })
  sincronizar()
}

export async function excluirDefinitivamente(id) {
  const alvos = [id, ...(await coletarDescendentes(id)).map((p) => p.id)]
  await db.transaction('rw', db.paginas, db.outbox, async () => {
    await db.paginas.bulkDelete(alvos)
    for (const alvo of alvos) {
      await db.outbox.add({ operacao: 'delete', registroId: alvo })
    }
  })
  sincronizar()
}

export async function esvaziarLixeira() {
  const alvos = await db.paginas.where('lixeira').above(0).primaryKeys()
  if (!alvos.length) return
  await db.transaction('rw', db.paginas, db.outbox, async () => {
    await db.paginas.bulkDelete(alvos)
    for (const alvo of alvos) {
      await db.outbox.add({ operacao: 'delete', registroId: alvo })
    }
  })
  sincronizar()
}

export async function excluirLixeiraExpirada(agora = Date.now()) {
  const expiradas = await db.paginas
    .where('lixeira')
    .above(0)
    .and((pagina) => pagina.lixeira <= agora - TRES_DIAS)
    .primaryKeys()

  if (!expiradas.length) return 0

  await db.transaction('rw', db.paginas, db.outbox, async () => {
    await db.paginas.bulkDelete(expiradas)
    for (const id of expiradas) {
      await db.outbox.add({ operacao: 'delete', registroId: id })
    }
  })

  return expiradas.length
}
