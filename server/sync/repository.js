import { garantirTabelaPaginas, pool } from '../core/db.js'

async function comTransacao(callback) {
  const client = await pool.connect()
  try {
    await client.query('begin')
    const resultado = await callback(client)
    await client.query('commit')
    return resultado
  } catch (error) {
    try {
      await client.query('rollback')
    } catch (rollbackError) {
      console.error('Falha ao reverter a transação:', rollbackError)
    }
    throw error
  } finally {
    client?.release()
  }
}

async function bloquearUsuario(client, userId) {
  // Serializa operações do mesmo usuário para que servidor_em seja crescente.
  await client.query('select pg_advisory_xact_lock(hashtext($1)::bigint)', [userId])
}

export async function proximoRelogio(client, userId) {
  const { rows: [ultimo] } = await client.query(
    'select coalesce(max(servidor_em), 0) as valor from paginas where user_id = $1',
    [userId]
  )
  return Math.max(Date.now(), Number(ultimo.valor) + 1)
}

export async function aplicarPush(userId, operacoes) {
  await garantirTabelaPaginas()
  return comTransacao(async (client) => {
    await bloquearUsuario(client, userId)
    let relogio = await proximoRelogio(client, userId)
    const removidos = []

    for (const op of operacoes) {
      const agora = relogio++
      if (op.operacao === 'upsert' && op.dados) {
        const d = op.dados
        const criadaEm = Number(d.criadaEm) || agora
        const atualizadaEm = Number(d.atualizadaEm) || agora
        // Um tombstone de exclusão definitiva impede que um upsert antigo
        // recrie a página.
        const resultado = await client.query(
          `insert into paginas
             (id, user_id, dados, criada_em, atualizada_em, deletado_em, servidor_em)
           values ($1,$2,$3,$4,$5,null,$6)
           on conflict (id) do update set
             dados = excluded.dados,
             atualizada_em = excluded.atualizada_em,
             servidor_em = excluded.servidor_em
           where paginas.user_id = excluded.user_id
             and paginas.deletado_em is null
             and paginas.atualizada_em <= excluded.atualizada_em`,
          [d.id, userId, JSON.stringify(d), criadaEm, atualizadaEm, agora]
        )
        if (resultado.rowCount === 0) {
          const { rows } = await client.query(
            'select deletado_em from paginas where id = $1 and user_id = $2',
            [d.id, userId]
          )
          if (rows[0]?.deletado_em) removidos.push(op.id)
        }
      } else if (op.operacao === 'delete') {
        await client.query(
          `update paginas set deletado_em = $1, servidor_em = $1
           where id = $2 and user_id = $3`,
          [agora, op.id, userId]
        )
      }
    }

    return removidos
  })
}

export async function buscarPull(userId, desde) {
  await garantirTabelaPaginas()
  return comTransacao(async (client) => {
    await bloquearUsuario(client, userId)
    let relogio = await proximoRelogio(client, userId)
    const expiradas = await client.query(
      `select id from paginas
       where user_id = $1
         and deletado_em is null
         and case
           when (dados->>'lixeira') ~ '^[0-9]{1,16}$' then (dados->>'lixeira')::bigint
           else 0
         end > 0
         and case
           when (dados->>'lixeira') ~ '^[0-9]{1,16}$' then (dados->>'lixeira')::bigint
           else 0
         end <= $2`,
      [userId, Date.now() - 3 * 24 * 60 * 60 * 1000]
    )
    for (const { id } of expiradas.rows) {
      const agora = relogio++
      await client.query(
        `update paginas set deletado_em = $1, servidor_em = $1
         where id = $2 and user_id = $3 and deletado_em is null`,
        [agora, id, userId]
      )
    }

    const { rows } = await client.query(
      `select dados, deletado_em, servidor_em from paginas
       where user_id = $1 and servidor_em > $2
       order by servidor_em`,
      [userId, desde]
    )
    const registros = rows.filter((r) => !r.deletado_em).map((r) => r.dados)
    const removidos = rows.filter((r) => r.deletado_em).map((r) => r.dados.id)
    const agora = rows.length ? Number(rows[rows.length - 1].servidor_em) : desde

    return { registros, removidos, agora }
  })
}
