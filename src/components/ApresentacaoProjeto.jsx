import { useEffect, useRef, useState } from 'react'
import { IconeAgenda, IconeAtualizar, IconeInicio, IconeProgresso } from './Icones'
import { ORDEM_TIPOS, TIPOS_POST } from '../lib/tipos'

const EXTRAS = [
  { titulo: 'Home em lista ou quadros', icone: <IconeInicio /> },
  { titulo: 'Agenda e histórico', icone: <IconeAgenda /> },
  { titulo: 'Progresso e dias ativos', icone: <IconeProgresso /> },
  { titulo: 'Offline com sincronização', icone: <IconeAtualizar /> },
]

const TOTAL_SLIDES = 3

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
          Pular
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
                <p>Notas, tarefas e metas, sem complicação.</p>
                <ul className="apresentacao-selos" aria-label="Destaques do Nova">
                  <li>Offline</li>
                  <li>Sincronizado</li>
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
                <span className="apresentacao-etiqueta">O essencial</span>
                <h2 id="apresentacao-recursos-titulo">Simples de usar, completo no dia a dia</h2>
              </header>

              <div className="apresentacao-compacto">
                <div className="apresentacao-bloco">
                  <h3>5 tipos de post</h3>
                  <ul className="apresentacao-tipos-compactos">
                    {ORDEM_TIPOS.map((tipo) => (
                      <li key={tipo} className={`apresentacao-tipo-chip is-${tipo}`}>
                        <span aria-hidden="true">{TIPOS_POST[tipo].icone}</span>
                        {TIPOS_POST[tipo].rotulo}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="apresentacao-bloco">
                  <h3>E mais</h3>
                  <ul className="apresentacao-extras">
                    {EXTRAS.map((extra) => (
                      <li key={extra.titulo}>
                        <span className="apresentacao-extra-icone" aria-hidden="true">
                          {extra.icone}
                        </span>
                        {extra.titulo}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {indice === 2 && (
            <div className="apresentacao-conclusao">
              <span className="apresentacao-etiqueta">Pronto</span>
              <h2>
                Comece pelo
                <br />
                <em>que importa.</em>
              </h2>
              <p>Crie seu primeiro post em menos de um minuto.</p>

              <ol className="apresentacao-resumo">
                <li><strong>1</strong> Crie</li>
                <li><strong>2</strong> Organize</li>
                <li><strong>3</strong> Acompanhe</li>
              </ol>

              <button type="button" className="btn-primario" onClick={onConcluir}>
                Começar agora
              </button>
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
              aria-label={`Ir para o slide ${numero + 1}`}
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
            onClick={() => irPara(indice - 1)}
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
