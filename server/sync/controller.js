import { aplicarPush, buscarPull } from './repository.js'

export async function push(req, res) {
  const userId = req.userId
  const operacoes = Array.isArray(req.body?.operacoes) ? req.body.operacoes : []

  try {
    const removidos = await aplicarPush(userId, operacoes)
    // Avisa o cliente quais upserts encontraram um tombstone para ele remover
    // a cópia local em vez de mantê-la "ressuscitada" no aparelho.
    res.json({ ok: true, removidos })
  } catch (error) {
    console.error(error)
    res.status(500).json({ erro: 'falha no push' })
  }
}

export async function pull(req, res) {
  const desde = Number(req.query.desde) || 0

  try {
    res.json(await buscarPull(req.userId, desde))
  } catch (error) {
    console.error(error)
    res.status(500).json({ erro: 'falha no pull' })
  }
}
