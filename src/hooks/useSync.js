import { useEffect } from 'react'
import { sincronizar } from '../services/sync'
import { excluirLixeiraExpirada } from '../data/repo'

export function useSync() {
  useEffect(() => {
    function sincronizarComLimpeza() {
      excluirLixeiraExpirada()
        .then(sincronizar)
        .catch((error) => console.error('Falha ao limpar a lixeira expirada:', error))
    }

    const aoFicarVisivel = () => {
      if (document.visibilityState === 'visible') sincronizarComLimpeza()
    }
    window.addEventListener('online', sincronizarComLimpeza)
    document.addEventListener('visibilitychange', aoFicarVisivel)
    const intervalo = setInterval(sincronizarComLimpeza, 30_000)
    sincronizarComLimpeza()
    return () => {
      window.removeEventListener('online', sincronizarComLimpeza)
      document.removeEventListener('visibilitychange', aoFicarVisivel)
      clearInterval(intervalo)
    }
  }, [])
}
