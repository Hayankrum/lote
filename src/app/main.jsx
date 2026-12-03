import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { aplicarTema } from '../services/tema'
import { registrarPwa } from '../services/pwa'
import '../services/instalacao'

aplicarTema()
registrarPwa()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)