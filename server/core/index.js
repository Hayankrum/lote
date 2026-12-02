import express from 'express'
import { resolve } from 'node:path'
import { app } from './app.js'
import { port, serverDir } from './config.js'

const distPath = resolve(serverDir, '../dist')

app.use(express.static(distPath))
app.use((req, res, next) => {
  if (req.method !== 'GET' || !req.accepts('html')) return next()
  res.sendFile(resolve(distPath, 'index.html'))
})

app.listen(port, () => console.log('Aplicação e API rodando'))
