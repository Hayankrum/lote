import { app } from '../server/core/app.js'

const ROTAS_API = /^\/(auth|billing|sync)(\/|$)/

export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost')
  const rota = url.searchParams.get('route')

  if (!rota || !ROTAS_API.test(rota)) {
    return res.status(404).json({ erro: 'rota não encontrada' })
  }

  url.searchParams.delete('route')
  req.url = `${rota}${url.search}`
  return app(req, res)
}




