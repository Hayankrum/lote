# Nova

Aplicativo estilo **Notion** para criar páginas com blocos de conteúdo: títulos, listas, tarefas, citações, código e divisores. Funciona offline (PWA), mantém login e sincroniza com PostgreSQL.

## Funções

- **5 tipos de post**, escolhidos na criação: **nota** (blocos de texto), **valor** (um número por dia com gráfico de histórico), **tempo** (cronômetro com sessões), **lista** (checklist com progresso) e **kanban** (colunas com cartões arrastáveis).
- **Conclusão própria de cada tipo**: nota e valor com botão manual, lista sozinha quando todos os itens são marcados, kanban quando todos os cards estão na coluna que você marcar como conclusão (na criação, **Pronto** já vem marcada; botão ✓ da coluna) e tempo com o botão **✓ Concluir** (para o cronômetro e marca o post).
- **Controle de gastos opcional no tipo Valor**: registra despesas e contas com categoria (Moradia, Alimentação, Transporte, Saúde, Lazer, Contas ou Outros); Progresso mostra a distribuição dos gastos pagos nos últimos 7 dias e resume separadamente as contas próximas do vencimento.
- **Cronômetro livre e regressiva**: alternne entre contador livre e contagem regressiva com presets (5–60 min) ou minutos personalizados; ao zerar, para sozinho e toca um aviso sonoro. Só um cronômetro roda por vez no app.
- **Agendamento para qualquer tipo**: hoje, dias escolhidos ou repetição, com horário — tudo aparece na **Agenda**, no **Início** e no **Histórico**.
- **Barra lateral** com árvore de páginas (subpáginas), favoritos, busca e atalhos.
- **Editor de blocos** com menu de comandos `/`, arrastar-e-soltar, ícone emoji por página, selo de tipo, estado concluído e navegação por teclado (Enter, Backspace, setas). Links em notas (`https://...`, `www....` ou `[texto](url)`) ficam clicáveis no modo **Visualizar**.
- **Busca** global com `Ctrl/⌘+K` por título e conteúdo (blocos, itens de lista e cards de kanban).
- **Início** com os afazeres do dia em lista ou em mosaico estilo Pinterest, com cartões de altura conforme o conteúdo; **Lixeira** com restaurar/excluir e remoção automática após 3 dias; **Progresso** com posts, tarefas e sequência de dias.
- **Tema claro/escuro**, QR Code de acesso rápido nas configurações e visual inspirado no Notion.
- **Login**, **planos** (Stripe) e **sincronização** entre dispositivos, com edição local offline e envio das alterações quando a conexão voltar.
- **PWA offline-first**: os arquivos do app são pré-armazenados na instalação; após entrar online e sincronizar a conta uma vez, páginas e alterações ficam no banco local. As telas e consultas locais são aquecidas ao abrir o app para evitar carregamentos ao navegar.
- **Ajustes** mostra o uso e o espaço disponível estimados pelo navegador, informa se o armazenamento persistente foi concedido, permite solicitar essa proteção e mostra o estado da sincronização e novas versões do app, com um botão **Verificar atualização** para conferir na hora. A proteção reduz a remoção automática, mas não substitui a sincronização nem protege contra limpeza manual ou perda do aparelho.
- **Apresentação de boas-vindas** em tela cheia no primeiro acesso de cada usuário, em 3 slides diretos com botões **Anterior/Próximo** (e setas do teclado); a dispensa fica salva no navegador (`nova-apresentacao-<id>`).
- **Conquistas em tela cheia** celebram sequências de 3, 7, 30 e 100 dias ativos.
- **Informes da plataforma** em um pop-up quadrado com ícone: atualizações do app, novidades e limite do plano, sempre com uma ação rápida (atualizar, ver planos ou dispensar).

## Estrutura

- `src/app/`: bootstrap, rotas e layout.
- `src/pages/`: telas (início, editor, lixeira, agenda, progresso, planos, ajustes, login).
- `src/components/`: barra lateral, blocos, menu `/`, busca, ícones e `tipos/` (views de valor, tempo, lista e kanban).
- `src/lib/tipos.js`: catálogo dos tipos de post e utilitários (resumo, textos pesquisáveis, totais de tempo).
- `src/data/`: banco local (Dexie) e operações das páginas.
- `src/services/` e `src/hooks/`: chamadas HTTP, sincronização, tema e billing.
- `server/`: API Express (`auth`, `billing`, `sync`).

## Desenvolvimento

```sh
npm install
npm run dev
```

A API usa `server/.env` (`DATABASE_URL`, `JWT_SECRET`, `PORT`). O Vite encaminha `/auth`, `/billing` e `/sync` para a API na porta 3001. A tabela `paginas` é criada automaticamente na primeira operação de sync.

## Produção

```sh
npm run build
npm start
```

O Express serve `dist/` e a API no mesmo domínio. Defina `DATABASE_URL` e `JWT_SECRET` no ambiente.

## Deploy full-stack na Vercel

Importe o repositório na Vercel usando a raiz do projeto. O build do Vite publica o frontend e `api/index.js` encaminha `/auth`, `/billing` e `/sync` para a API Express em uma função serverless. O `vercel.json` mantém as rotas do app React funcionando ao recarregar a página.

Configure estas variáveis no projeto Vercel, para os ambientes desejados:

- `DATABASE_URL`: URL de conexão de um PostgreSQL hospedado, preferencialmente a URL com pooler fornecida pelo provedor.
- `JWT_SECRET`: segredo aleatório com pelo menos 32 caracteres.
- `APP_URL`: URL pública do deploy, sem barra final, usada nos redirecionamentos de pagamento.
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO_MONTHLY` e `STRIPE_PRICE_PRO_YEARLY`: necessários para ativar os pagamentos Pro.

Sem Stripe configurado, login e sincronização continuam disponíveis, mas a compra de planos Pro fica desativada. Para receber atualizações de assinatura, configure no Stripe o webhook `https://SEU-DOMINIO/billing/webhook` para os eventos `checkout.session.completed` e `customer.subscription.created`, `customer.subscription.updated` e `customer.subscription.deleted`. As tabelas são criadas automaticamente pelo backend na primeira utilização.

## Planos

Catálogo em `server/billing/plans.js`: Grátis (50 páginas ativas) e Pro (ilimitado, mensal ou anual). Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY` e `APP_URL` em `server/.env` (veja `server/.env.example`). O webhook fica em `/billing/webhook`.
