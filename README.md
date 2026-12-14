# PerfectName

**Gerador de nomes com IA, em formato de chat guiado.**
Nomes de empresa, nomes de bebê, nomes de projeto, usernames e senhas — tudo numa conversa passo a passo em [perfectname.net](https://perfectname.net).

Todas as ferramentas são gratuitas e funcionam sem login. A conta (Google ou link por e-mail) serve para guardar as conversas.

---

## O que ele faz

| Ferramenta | Como funciona | Custo para o usuário |
|---|---|---|
| Nome de empresa | Claude gera 10 nomes a partir do negócio, setor, estilo e tom. Checa se o `.com` está livre (DNS). | Grátis |
| Nome de bebê | Gênero, origem, tamanho, "vibe" e letra inicial → 10 nomes com origem e significado. | Grátis |
| Nome de projeto | App, SaaS, campanha, evento… → 10 nomes curtos e memoráveis. | Grátis |
| Username | Nicho, apelido, plataforma e estilo → 10 usernames. | Grátis |
| Senha | Gerada 100% no navegador (Web Crypto). Nada vai para o servidor. | Grátis |

Depois do primeiro resultado, a conversa continua: "mais curtos", "mais divertidos", "outra linha" — cada pedido gera uma nova leva sem repetir nomes.

## Arquitetura

```mermaid
flowchart LR
  B[Navegador<br/>HTML + JS puro] -->|respostas estruturadas| F[Netlify Functions<br/>Node 22]
  B -->|login, histórico<br/>chave pública + RLS| S[(Supabase<br/>Postgres + Auth)]
  F -->|prompt montado no servidor| C[Claude API<br/>Anthropic]
  F -->|service role<br/>rate limit| S
```

- **Front (`public/`)**: site estático, sem framework. O chat é dirigido por configuração (`chat.js`): cada ferramenta declara suas perguntas; o motor conduz a conversa.
- **Back (`functions/`)**: Netlify Functions. Toda regra de negócio fica aqui — prompts, validação e limite de requisições.
- **Banco (`supabase/`)**: Postgres com Row Level Security. Guarda contas, histórico de conversas e os contadores de limite de requisições.

Detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

O blog fica em outro repositório (`perfectname-blog`, Astro + Markdown) e é publicado em [blog.perfectname.net](https://blog.perfectname.net). Os endereços antigos `/blog/...` redirecionam (301) para o artigo equivalente.

## Segurança

Principais pontos (detalhes em [docs/SEGURANCA.md](docs/SEGURANCA.md)):

- Nenhuma chave no código; tudo em variáveis de ambiente (veja `.env.example`) e uma varredura de segredos (`npm run secrets:scan`).
- O usuário é identificado pelo token de login verificado no servidor — nunca por um `userId` enviado pelo navegador.
- O navegador não monta prompts: envia só respostas validadas por lista de valores permitidos e limite de tamanho.
- Limite de requisições por IP, por usuário e um teto diário global de gasto com IA.
- RLS em todas as tabelas: o usuário só lê e grava o que é dele.
- Saída da IA tratada como texto (sem HTML), cabeçalhos de segurança no site e CORS restrito ao domínio.

## Estrutura

```
public/                 site publicado (a única pasta servida ao visitante)
  index.html, chat.js     chat guiado (front)
  lang.js                 idiomas do chat (EN, PT-BR, ES)
  shared.js               utilitários
  i18n.js                 tradução das páginas antigas (sobre, contato, termos)
functions/              API (Netlify Functions)
  _lib/                   regras de negócio, auth, rate limit, validação
  generate-names.js       nomes (1ª leva)
  chat-continue.js        nomes (continuação da conversa)
  help-chat.js            assistente do FAQ (Claude Haiku 5.5), responde só com public/faq-data.js
  check-domain.js         .com / .com.br nos registros oficiais (RDAP: Verisign e Registro.br)
  check-username.js       disponibilidade de username (GitHub)
  cleanup.js              limpeza agendada (rate limit e registros antigos)
netlify/edge-functions/ logger.js: registra visitas e acessos suspeitos no Supabase
scripts/logs/           relatório e painel dos registros, só no seu computador (docs/LOGS.md)
supabase/migrations/    esquema, RLS e funções SQL
tests/                  testes de segurança (Node) e do banco (PGlite)
docs/                   arquitetura, segurança e deploy
```

## Rodando localmente

Pré-requisitos: Node 22+, [Netlify CLI](https://docs.netlify.com/cli/get-started/) e um projeto Supabase.

```bash
npm install                      # dependências de teste
npm install --prefix functions   # dependências das funções
cp .env.example .env             # preencha com chaves de TESTE
netlify dev                      # http://localhost:8888
```

Aplique `supabase/migrations/*.sql` no seu projeto Supabase (SQL Editor ou `supabase db push`).

## Testes

```bash
npm test             # regras de segurança das funções
npm run test:sql     # migração + RLS num Postgres em memória
npm run check        # sintaxe de todos os arquivos JS
npm run secrets:scan # procura chaves no repositório
```

## Stack

HTML/CSS/JS · Netlify (hosting + Functions) · Supabase (Postgres, Auth) · Claude API (Anthropic) · zod

## Deploy

Passo a passo em [docs/DEPLOY.md](docs/DEPLOY.md).
