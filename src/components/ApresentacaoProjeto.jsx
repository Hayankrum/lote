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

export default function ApresentacaoProjeto({ onConcluir }) {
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

      <div className="apresentacao-corpo">
        <section className="apresentacao-hero">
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
          <div className="apresentacao-hero-acoes">
            <button type="button" className="btn-primario" onClick={onConcluir}>
              Começar a organizar
            </button>
            <span>Leva menos de um minuto.</span>
          </div>
          <ul className="apresentacao-selos" aria-label="Destaques do Nova">
            <li>Funciona offline</li>
            <li>Sincronização automática</li>
            <li>Grátis até 50 páginas</li>
          </ul>
        </section>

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

      <section className="apresentacao-secao" aria-labelledby="apresentacao-tipos-titulo">
        <header className="apresentacao-secao-topo">
          <span className="apresentacao-etiqueta">Um post para cada necessidade</span>
          <h2 id="apresentacao-tipos-titulo">Cinco formas de registrar o seu dia</h2>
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

      <section className="apresentacao-secao" aria-labelledby="apresentacao-passos-titulo">
        <header className="apresentacao-secao-topo">
          <span className="apresentacao-etiqueta">Como funciona</span>
          <h2 id="apresentacao-passos-titulo">Comece em três passos</h2>
        </header>

        <ol className="apresentacao-passos">
          {PASSOS.map((passo, indice) => (
            <li key={passo.titulo} className="apresentacao-passo">
              <span className="apresentacao-passo-numero">{indice + 1}</span>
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
    </main>
  )
}
