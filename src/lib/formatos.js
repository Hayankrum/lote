export function tempoRelativo(ts) {
  const minutos = Math.floor((Date.now() - ts) / 60_000)
  if (minutos < 1) return 'agora'
  if (minutos < 60) return `há ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `há ${horas} h`
  const dias = Math.floor(horas / 24)
  if (dias === 1) return 'ontem'
  if (dias < 7) return `há ${dias} dias`
  return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

export function formatarData(ts) {
  return new Date(ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

// "1h20min", "45s", "2h5min" — duração curta para resumos.
export function formatarDuracao(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const horas = Math.floor(total / 3600)
  const minutos = Math.floor((total % 3600) / 60)
  const segundos = total % 60
  if (horas) return minutos ? `${horas}h${minutos}min` : `${horas}h`
  if (minutos) return segundos ? `${minutos}min${segundos}s` : `${minutos}min`
  return `${segundos}s`
}

// "01:23:45" — display do cronômetro.
export function formatarCronometro(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const horas = Math.floor(total / 3600)
  const minutos = Math.floor((total % 3600) / 60)
  const segundos = total % 60
  return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`
}

// Número no padrão pt-BR com até 2 casas decimais.
export function formatarNumero(numero, casas = 2) {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas }).format(numero)
}
