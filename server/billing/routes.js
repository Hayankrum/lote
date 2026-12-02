import { Router } from 'express'
import { exigirAutenticacao } from '../auth/middleware.js'
import { abrirPortal, criarCheckout, obterBilling } from './controller.js'

const router = Router()

router.get('/', exigirAutenticacao, obterBilling)
router.post('/checkout', exigirAutenticacao, criarCheckout)
router.post('/portal', exigirAutenticacao, abrirPortal)

export default router
