import { Router } from 'express'
import { exigirAutenticacao } from '../auth/middleware.js'
import { pull, push } from './controller.js'

const router = Router()

router.post('/push', exigirAutenticacao, push)
router.get('/pull', exigirAutenticacao, pull)

router.use((_req, res) => {
  res.status(404).json({ erro: 'rota não encontrada' })
})

export default router
