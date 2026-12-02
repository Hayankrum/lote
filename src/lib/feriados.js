import { chaveDia } from './datas.js'

function pascoa(ano) {
  const a = ano % 19
  const b = Math.floor(ano / 100)
  const c = ano % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31)
  const dia = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(ano, mes - 1, dia)
}

function somarDias(data, quantidade) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate() + quantidade)
}

export function feriadosDoAno(ano) {
  const datas = [
    { data: new Date(ano, 0, 1), nome: 'Confraternização Universal', tipo: 'feriado' },
    { data: new Date(ano, 3, 21), nome: 'Tiradentes', tipo: 'feriado' },
    { data: new Date(ano, 4, 1), nome: 'Dia do Trabalho', tipo: 'feriado' },
    { data: new Date(ano, 8, 7), nome: 'Independência do Brasil', tipo: 'feriado' },
    { data: new Date(ano, 9, 12), nome: 'Nossa Senhora Aparecida', tipo: 'feriado' },
    { data: new Date(ano, 10, 2), nome: 'Finados', tipo: 'feriado' },
    { data: new Date(ano, 10, 15), nome: 'Proclamação da República', tipo: 'feriado' },
    { data: new Date(ano, 10, 20), nome: 'Dia Nacional de Zumbi e da Consciência Negra', tipo: 'feriado' },
    { data: new Date(ano, 11, 25), nome: 'Natal', tipo: 'feriado' },
  ]

  const domingoDePascoa = pascoa(ano)
  datas.push(
    { data: somarDias(domingoDePascoa, -48), nome: 'Carnaval', tipo: 'facultativo' },
    { data: somarDias(domingoDePascoa, -47), nome: 'Carnaval', tipo: 'facultativo' },
    { data: somarDias(domingoDePascoa, -2), nome: 'Paixão de Cristo', tipo: 'feriado' },
    { data: somarDias(domingoDePascoa, 0), nome: 'Páscoa', tipo: 'comemorativa' },
    { data: somarDias(domingoDePascoa, 60), nome: 'Corpus Christi', tipo: 'facultativo' },
  )

  return new Map(datas.map(({ data, ...feriado }) => [chaveDia(data.getTime()), feriado]))
}
