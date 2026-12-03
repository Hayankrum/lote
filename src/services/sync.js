import { obterToken } from './auth'
import { db } from '../data/db'

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const TEMPO_LIMITE_REQUISICAO = 8000
let rodando = false
let estadoSincronizacao = { estado: 'ocioso', erro: '' }

function publicarEstado(estado, erro = '') {
  estadoSincronizacao = { estado, erro }
  window.dispatchEvent(new CustomEvent('sync:status', { detail: estadoSincronizacao }))
}

export function observarEstadoSincronizacao(ouvinte) {
  ouvinte(estadoSincronizacao)
  const aoAlterar = (evento) => ouvinte(evento.detail)
  window.addEventListener('sync:status', aoAlterar)
  return () => window.removeEventListener('sync:status', aoAlterar)
}

async function requisitar(url, opcoes) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), TEMPO_LIMITE_REQUISICAO)
  try {
    return await fetch(url, { ...opcoes, signal: controller.signal })
  } finally {
    window.clearTimeout(timeout)
  }
}

export async function sincronizar() {
  const token = obterToken()
  if (rodando || !token) return
  rodando = true
  const falhas = []
  try {
    if (!navigator.onLine) {
      publicarEstado('offline')
      return
    }

    publicarEstado('sincronizando')
    // Primeiro busca o que mudou na nuvem. Assim, exclusões definitivas
    // chegam antes de qualquer alteração local antiga ser enviada.
    try {
      await pull()
    } catch (e) {
      falhas.push(e)
    }
    try {
      await push()
    } catch (e) {
      falhas.push(e)
    }

    if (falhas.length) {
      console.warn('Sync falhou, tentará de novo:', falhas[0].message)
      publicarEstado('erro', falhas[0].message)
      return
    }

    await db.meta.put({ chave: 'ultimaSincronizacao', valor: Date.now() })
    publicarEstado('sincronizado')
  } finally {
    rodando = false
  }
}

async function removerDaFila(ids) {
  if (!ids.length) return
  const chaves = await db.outbox.where('registroId').anyOf(ids).primaryKeys()
  if (chaves.length) await db.outbox.bulkDelete(chaves)
}

async function push() {
  const pendentes = await db.outbox.orderBy('seq').toArray()
  if (!pendentes.length) return

  const operacoes = []
  for (const op of pendentes) {
    if (op.operacao === 'upsert') {
      const dados = await db.paginas.get(op.registroId)
      // Se o registro sumiu localmente, a intenção é excluir. Enviar um upsert
      // sem dados faria o servidor ignorar e a página voltaria no próximo pull.
      operacoes.push(
        dados
          ? { operacao: 'upsert', id: op.registroId, dados }
          : { operacao: 'delete', id: op.registroId, dados: null }
      )
    } else if (op.operacao === 'delete') {
      operacoes.push({ operacao: 'delete', id: op.registroId, dados: null })
    }
  }

  const res = await requisitar(`${API}/sync/push`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${obterToken()}`,
    },
    body: JSON.stringify({ operacoes }),
  })
  if (res.status === 401) window.dispatchEvent(new Event('auth:expired'))
  if (!res.ok) throw new Error('push falhou')
  const { removidos = [] } = await res.json()

  await db.transaction('rw', db.paginas, db.outbox, async () => {
    // só limpa a fila depois do servidor confirmar
    await db.outbox.bulkDelete(pendentes.map((p) => p.seq))
    if (removidos.length) {
      const ids = [...new Set(removidos)]
      // Exclusão definitiva vence: remove a cópia local e qualquer alteração
      // pendente que ainda tentaria recriá-la.
      await db.paginas.bulkDelete(ids)
      await removerDaFila(ids)
    }
  })
}

async function pull() {
  const meta = await db.meta.get('ultimoSync')
  const desde = meta?.valor ?? 0

  const res = await requisitar(`${API}/sync/pull?desde=${desde}`, {
    headers: { Authorization: `Bearer ${obterToken()}` },
  })
  if (res.status === 401) window.dispatchEvent(new Event('auth:expired'))
  if (!res.ok) throw new Error('pull falhou')
  const { registros = [], removidos = [], agora = desde } = await res.json()

  await db.transaction('rw', db.paginas, db.outbox, db.meta, async () => {
    // Exclusão permanente é definitiva: apaga mesmo com alteração local
    // pendente, senão um upsert antigo pode ressuscitar a página.
    const idsRemovidos = [...new Set(removidos)]
    if (idsRemovidos.length) {
      await db.paginas.bulkDelete(idsRemovidos)
      await removerDaFila(idsRemovidos)
    }

    // não sobrescreve o que ainda tem alteração local pendente
    const pendentes = new Set((await db.outbox.toArray()).map((o) => o.registroId))
    let adiados = false

    for (const r of registros) {
      if (pendentes.has(r.id)) {
        adiados = true
        continue
      }
      const local = await db.paginas.get(r.id)
      if (!local || r.atualizadaEm > local.atualizadaEm) {
        await db.paginas.put(r)
      }
    }

    // Se algum registro foi adiado, não avança o cursor: a alteração precisa
    // ser buscada de novo depois que a fila local for enviada.
    await db.meta.put({ chave: 'ultimoSync', valor: adiados ? desde : agora })
  })
}
