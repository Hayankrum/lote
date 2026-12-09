const traco = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export function IconeMenu() {
  return (
    <svg {...traco}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

export function IconeBusca() {
  return (
    <svg {...traco}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  )
}

export function IconeEstrela({ preenchida = false }) {
  return (
    <svg {...traco} fill={preenchida ? 'currentColor' : 'none'}>
      <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z" />
    </svg>
  )
}

export function IconeSol() {
  return (
    <svg {...traco}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19" />
    </svg>
  )
}

export function IconeLua() {
  return (
    <svg {...traco}>
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />
    </svg>
  )
}

export function IconeLixeira() {
  return (
    <svg {...traco}>
      <path d="M4 7h16M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7M6.5 7l.9 12a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9l.9-12M10.5 11v5.5M13.5 11v5.5" />
    </svg>
  )
}

export function IconeAjustes() {
  return (
    <svg {...traco}>
      <path d="M4 8h8M16.5 8H20M4 16h3.5M12 16h8" />
      <circle cx="14.2" cy="8" r="2.2" />
      <circle cx="9.7" cy="16" r="2.2" />
    </svg>
  )
}

export function IconePlano() {
  return (
    <svg {...traco}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M3.5 10h17" />
    </svg>
  )
}

export function IconeChevron({ aberto = false }) {
  return (
    <svg {...traco} style={{ transform: aberto ? 'rotate(90deg)' : 'none', transition: 'transform .12s' }}>
      <path d="m9.5 6 6 6-6 6" />
    </svg>
  )
}

export function IconeMais() {
  return (
    <svg {...traco}>
      <path d="M12 5.5v13M5.5 12h13" />
    </svg>
  )
}

export function IconeConcluida() {
  return (
    <svg {...traco}>
      <path d="m5 12.5 4.2 4.2L19 7" />
    </svg>
  )
}

export function IconeAgenda() {
  return (
    <svg {...traco}>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
    </svg>
  )
}

export function IconeProgresso() {
  return (
    <svg {...traco}>
      <path d="M4 19.5h16M6.5 16v-4M12 16V6M17.5 16V9" />
    </svg>
  )
}

export function IconeInicio() {
  return (
    <svg {...traco}>
      <path d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" />
      <path d="M9.5 20.5v-6h5v6" />
    </svg>
  )
}

export function IconeAtualizar() {
  return (
    <svg {...traco}>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 4.5V9h-4.5" />
    </svg>
  )
}

export function IconeNovidade() {
  return (
    <svg {...traco}>
      <path d="m12 3.5 1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" />
      <path d="m18.5 15.5.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </svg>
  )
}
