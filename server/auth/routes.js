import { Router } from 'express'
import { entrar, eu, registrar } from './controller.js'
import { exigirAutenticacao } from './middleware.js'

const router = Router()

router.post('/register', registrar)
router.post('/login', entrar)
router.get('/me', exigirAutenticacao, eu)

export default router
