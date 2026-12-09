import { useEffect, useRef, useState } from 'react'
import { IconeAgenda, IconeAtualizar, IconeInicio, IconeProgresso } from './Icones'
import { ORDEM_TIPOS, TIPOS_POST } from '../lib/tipos'

const RECURSOS = [
  {
    titulo: 'Notas em blocos',
    texto: 'Títulos, listas, tarefas, citações, código e links clicáveis.',
    icone: <span className="apresentacao-recurso-simbolo">Aa</span>,
  },
  {
    titulo: 'Cinco tipos de post',
    texto: 'Nota, valor, tempo, lista e kanban para cada jeito de organizar.',
    icone: <span className="apresentacao-recurso-simbolo">🗂️</span>,
  },
  {
    titulo: 'Home do seu jeito',
    texto: 'Veja o dia em lista ou em mosaico estilo Pinterest.',
    icone: <IconeInicio />,
  },
  {
    titulo: 'Agenda e histórico',
    texto: 'Navegue por dias, semanas, meses e anos com facilidade.',
    icone: <IconeAgenda />,
  },
  {
    titulo: 'Progresso real',
    texto: 'Acompanhe tarefas concluídas, sequência de dias e gastos.',
    icone: <IconeProgresso />,
  },
  {
    titulo: 'Offline e sincronizado',
    texto: 'Continue trabalhando sem internet; tudo sincroniza depois.',
    icone: <IconeAtualizar />,
  },
]

const PASSOS = [
  { titulo: 'Crie um post', texto: 'Escolha entre nota, valor, tempo, lista ou kanban.' },
  { titulo: 'Organize o dia', texto: 'Use a Home, a agenda e a página de cada dia.' },
  { titulo: 'Acompanhe', texto: 'Veja sua sequência, tarefas e gastos no Progresso.' },
]

const TOTAL_SLIDES = 4

export default function ApresentacaoProjeto({ onConcluir }) {
  const [indice, setIndice] = useState(0)
  const palcoRef = useRef(null)
  const ultimo = indice === TOTAL_SLIDES - 1

  function irPara(novoIndice) {
    setIndice(Math.min(Math.max(novoIndice, 0), TOTAL_SLIDES - 1))
  }

  function avancar() {
    if (ultimo) onConcluir()
    else irPara(indice + 1)
  }

  function voltar() {
    irPara(indice - 1)
  }

  // Ao trocar de slide, volta ao topo do conteúdo.
  useEffect(() => {
    if (palcoRef.current) palcoRef.current.scrollTop = 0
  }, [indice])

  // Navegação pelo teclado: setas e Esc.
  useEffect(() => {
    function aoTeclar(evento) {
      if (evento.key === 'ArrowRight') {
        evento.preventDefault()
        setIndice((atual) => {
          if (atual === TOTAL_SLIDES - 1) {
            onConcluir()
            return atual
          }
          return atual + 1
        })
      } else if (evento.key === 'ArrowLeft') {
        evento.preventDefault()
        setIndice((atual) => Math.max(atual - 1, 0))
      } else if (evento.key === 'Escape') {
        onConcluir()
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [onConcluir])

  return (
    <main className="apresentacao">
      <div className="apresentacao-brilho" aria-hidden="true" />

      <header className="apresentacao-topo">
        <div className="apresentacao-marca">
          <span className="apresentacao-logo" aria-hidden="true">N</span>
          <span>Nova</span>
        </div>
        <button type="button" className="button-link" onClick={onConcluir}>
          Pular apresentação
        </button>
      </header>

      <div className="apresentacao-palco" ref={palcoRef}>
        <section
          key={indice}
          className="apresentacao-slide"
          aria-live="polite"
          aria-roledescription="slide"
          aria-label={`Slide ${indice + 1} de ${TOTAL_SLIDES}`}
        >
          {indice === 0 && (
            <div className="apresentacao-corpo">
              <div className="apresentacao-hero">
                <span className="apresentacao-etiqueta">Bem-vindo ao Nova</span>
                <h1>
                  Seu dia inteiro,
                  <br />
                  <em>em um só lugar.</em>
                </h1>
                <p>
                  Notas, tarefas, metas, tempo e gastos. Simples como uma página em branco,
                  organizado do jeito que você precisa.
                </p>
                <ul className="apresentacao-selos" aria-label="Destaques do Nova">
                  <li>Funciona offline</li>
                  <li>Sincronização automática</li>
                  <li>Grátis até 50 páginas</li>
                </ul>
              </div>

              <aside className="apresentacao-preview" aria-hidden="true">
                <div className="apresentacao-mini">
                  <div className="apresentacao-mini-topo">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="apresentacao-mini-corpo">
                    <div className="apresentacao-mini-lateral">
                      <span className="is-ativo">Início</span>
                      <span>Agenda</span>
                      <span>Progresso</span>
                    </div>
                    <div className="apresentacao-mini-conteudo">
                      <div className="apresentacao-mini-titulo">
                        <strong>Hoje</strong>
                        <small>4 afazeres</small>
                      </div>
                      <div className="apresentacao-mini-card is-azul">
                        <span className="apresentacao-mini-icone">📝</span>
                        <span>
                          <strong>Planejar a semana</strong>
                          <small>Nota</small>
                        </span>
                      </div>
                      <div className="apresentacao-mini-card">
                        <span className="apresentacao-mini-icone">✅</span>
                        <span>
                          <strong>Revisar tarefas</strong>
                          <small>2 de 4 concluídas</small>
                        </span>
                      </div>
                      <div className="apresentacao-mini-card">
                        <span className="apresentacao-mini-icone">📊</span>
                        <span>
                          <strong>Meta de leitura</strong>
                          <small>+ 12 páginas</small>
                        </span>
                      </div>
                      <div className="apresentacao-mini-progresso">
                        <span />
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {indice === 1 && (
            <section className="apresentacao-secao" aria-labelledby="apresentacao-recursos-titulo">
              <header className="apresentacao-secao-topo">
                <span className="apresentacao-etiqueta">Recursos</span>
                <h2 id="apresentacao-recursos-titulo">Tudo para tirar as ideias do papel</h2>
                <p>Ferramentas conectadas, sem trocar de aplicativo o tempo todo.</p>
              </header>

              <ul className="apresentacao-recursos">
                {RECURSOS.map((recurso) => (
                  <li key={recurso.titulo} className="apresentacao-recurso">
                    <span className="apresentacao-recurso-icone">{recurso.icone}</span>
                    <strong>{recurso.titulo}</strong>
                    <p>{recurso.texto}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {indice === 2 && (
            <section className="apresentacao-secao" aria-labelledby="apresentacao-tipos-titulo">
              <header className="apresentacao-secao-topo">
                <span className="apresentacao-etiqueta">Um post para cada necessidade</span>
                <h2 id="apresentacao-tipos-titulo">Cinco formas de registrar o seu dia</h2>
                <p>Escolha o formato que combina com o que você quer acompanhar.</p>
              </header>

              <ul className="apresentacao-tipos">
                {ORDEM_TIPOS.map((tipo) => (
                  <li key={tipo} className={`apresentacao-tipo is-${tipo}`}>
                    <span className="apresentacao-tipo-icone" aria-hidden="true">
                      {TIPOS_POST[tipo].icone}
                    </span>
                    <strong>{TIPOS_POST[tipo].rotulo}</strong>
                    <small>{TIPOS_POST[tipo].descricao}</small>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {indice === 3 && (
            <div className="apresentacao-final">
              <section className="apresentacao-secao" aria-labelledby="apresentacao-passos-titulo">
                <header className="apresentacao-secao-topo">
                  <span className="apresentacao-etiqueta">Como funciona</span>
                  <h2 id="apresentacao-passos-titulo">Comece em três passos</h2>
                </header>

                <ol className="apresentacao-passos">
                  {PASSOS.map((passo, numero) => (
                    <li key={passo.titulo} className="apresentacao-passo">
                      <span className="apresentacao-passo-numero">{numero + 1}</span>
                      <span>
                        <strong>{passo.titulo}</strong>
                        <p>{passo.texto}</p>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>

              <footer className="apresentacao-rodape">
                <div>
                  <strong>Pronto para começar?</strong>
                  <p>Crie seu primeiro post e veja o Nova trabalhar por você.</p>
                </div>
                <button type="button" className="btn-primario" onClick={onConcluir}>
                  Começar agora
                </button>
              </footer>
            </div>
          )}
        </section>
      </div>

      <nav className="apresentacao-nav" aria-label="Navegação da apresentação">
        <div className="apresentacao-passos-indicador">
          {Array.from({ length: TOTAL_SLIDES }, (_, numero) => (
            <button
              key={numero}
              type="button"
              className={`apresentacao-ponto${numero === indice ? ' is-ativo' : ''}`}
              aria-label={`Ir para o passo ${numero + 1}`}
              aria-current={numero === indice ? 'step' : undefined}
              onClick={() => irPara(numero)}
            />
          ))}
          <span className="apresentacao-progresso-texto">
            {indice + 1} de {TOTAL_SLIDES}
          </span>
        </div>

        <div className="apresentacao-nav-acoes">
          <button
            type="button"
            className="btn-secundario"
            onClick={voltar}
            disabled={indice === 0}
          >
            Anterior
          </button>
          <button type="button" className="btn-primario" onClick={avancar}>
            {ultimo ? 'Começar agora' : 'Próximo'}
          </button>
        </div>
      </nav>
    </main>
  )
}
