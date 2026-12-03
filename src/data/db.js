import Dexie from 'dexie'

function criarBanco(nome) {
  const banco = new Dexie(nome)

  banco.version(1).stores({
    tarefas: 'id, criadaEm, atualizadaEm',
    outbox: '++seq',
    meta: 'chave',
  })

  banco.version(2).stores({
    outbox: '++seq, registroId',
  })

  // v3: as tarefas dão lugar a páginas estilo Notion (título, ícone e blocos).
  // "tarefas: null" apaga a tabela antiga durante a migração.
  banco.version(3).stores({
    tarefas: null,
    paginas: 'id, parentId, atualizadaEm, criadaEm, lixeira',
  })

  // v4 stays registered so databases opened by earlier builds are not downgraded.
  banco.version(4).stores({
    modelos: 'id, nome, atualizadaEm',
  })

  return banco
}

export let db = criarBanco('MeuBancoV2')

export async function usarBancoDoUsuario(userId) {
  db.close()
  db = criarBanco(`MeuBancoV2-${userId}`)
  await db.open()
}
