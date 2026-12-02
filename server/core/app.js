import cors from 'cors'
import express from 'express'
import authRouter from '../auth/routes.js'
import billingRouter from '../billing/routes.js'
import { billingWebhook } from '../billing/services/webhook.js'
import syncRouter from '../sync/routes.js'

export const app = express()

app.use(cors())

// O Stripe exige o corpo bruto para validar a assinatura do webhook.
app.post('/billing/webhook', express.raw({ type: 'application/json' }), billingWebhook)

app.use(express.json())

app.use('/auth', authRouter)
app.use('/billing', billingRouter)
app.use('/sync', syncRouter)
