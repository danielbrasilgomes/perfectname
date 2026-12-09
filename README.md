# PerfectName

**Gerador de nomes e logos com IA, em formato de chat guiado.**
Nomes de empresa, nomes de bebê, nomes de projeto, usernames, senhas e logos — tudo numa conversa passo a passo em [perfectname.net](https://perfectname.net).

Os geradores de nome são gratuitos. O gerador de logos é pago, com créditos (tokens), checkout no Stripe e prévia com marca d'água, e pode ser ligado ou desligado pela variável `LOGO_GENERATOR_ENABLED`.

---

## O que ele faz

| Ferramenta | Como funciona | Custo para o usuário |
|---|---|---|
| Nome de empresa | Claude gera 10 nomes a partir do negócio, setor, estilo e tom. Checa se o `.com` está livre (DNS). | Grátis |
| Nome de bebê | Gênero, origem, tamanho, "vibe" e letra inicial → 10 nomes com origem e significado. | Grátis |
| Nome de projeto | App, SaaS, campanha, evento… → 10 nomes curtos e memoráveis. | Grátis |
| Username | Nicho, apelido, plataforma e estilo → 10 usernames. | Grátis |
| Senha | Gerada 100% no navegador (Web Crypto). Nada vai para o servidor. | Grátis |
| **Logo** | Claude revisa o briefing (e faz 1 pergunta se estiver vago) → Ideogram gera a imagem → prévia com marca d'água em mockups (cartão, e-mail, rede social) → o usuário paga para liberar o arquivo limpo. | 9 gerações grátis por conta, depois 1 token por geração; liberar o logo custa US$ 15 em tokens |

Depois do primeiro resultado, a conversa continua: "mais curtos", "mais divertidos", "outra linha" — cada pedido gera uma nova leva sem repetir nomes.

## Arquitetura

```mermaid
flowchart LR
  B[Navegador<br/>HTML + JS puro] -->|respostas estruturadas<br/>+ token de login| F[Netlify Functions<br/>Node 22]
  B -->|login, histórico<br/>chave pública + RLS| S[(Supabase<br/>Postgres + Auth + Storage)]
  F -->|prompt montado no servidor| C[Claude API<br/>Anthropic]
  F -->|prompt do logo| I[Ideogram API]
  F -->|checkout| P[Stripe]
  P -->|webhook assinado| F
  F -->|service role<br/>funções SQL atômicas| S
```

- **Front (`public/`)**: site estático, sem framework. O chat é dirigido por configuração (`chat.js`): cada ferramenta declara suas perguntas; o motor conduz a conversa.
- **Back (`functions/`)**: Netlify Functions. Toda regra de negócio fica aqui — prompts, preços, cotas, validação e limite de requisições.
- **Banco (`supabase/`)**: Postgres com Row Level Security. Saldo de tokens, débito e crédito são feitos por funções SQL em uma única transação.
- **Geração de logo**: uma Background Function (até 15 min) gera a imagem, guarda o arquivo limpo num bucket **privado** e grava só a prévia com marca d'água; o navegador acompanha por polling.

Detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

O blog fica em outro repositório (`perfectname-blog`, Astro + Markdown) e é publicado em [blog.perfectname.net](https://blog.perfectname.net). Os endereços antigos `/blog/...` redirecionam (301) para o artigo equivalente.

## Segurança

Principais pontos (detalhes em [docs/SEGURANCA.md](docs/SEGURANCA.md)):

- Nenhuma chave no código; tudo em variáveis de ambiente (veja `.env.example`) e uma varredura de segredos (`npm run secrets:scan`).
- O usuário é identificado pelo token de login verificado no servidor — nunca por um `userId` enviado pelo navegador.
- Webhook do Stripe com verificação de assinatura e idempotência (um pagamento nunca é creditado duas vezes).
- O navegador não monta prompts: envia só respostas validadas por lista de valores permitidos e limite de tamanho.
- Limite de requisições por IP, por usuário e um teto diário global de gasto com IA.
- RLS em todas as tabelas: o usuário só lê o que é dele e não consegue alterar saldo, jobs ou pagamentos.
- Saída da IA tratada como texto (sem HTML), cabeçalhos de segurança no site e CORS restrito ao domínio.

## Estrutura

```
public/                 site publicado (a única pasta servida ao visitante)
  index.html, chat.js     chat guiado (front)
  lang.js                 idiomas do chat e da página de preços (EN, PT-BR, ES)
  shared.js               utilitários
  i18n.js                 tradução das páginas antigas (sobre, contato, termos)
  logo-generator/         páginas de conta / preços
functions/              API (Netlify Functions)
  _lib/                   regras de negócio, auth, rate limit, validação
  generate-names.js       nomes (1ª leva)
  chat-continue.js        nomes (continuação da conversa)
  logo-brief-check.js     revisão do briefing do logo
  start-logo.js           cobra a tentativa e inicia a geração
  generate-logo-background.js  gera, aplica marca d'água, salva
  unlock-logo.js          libera o logo pago
  create-checkout.js      Stripe Checkout
  stripe-webhook.js       credita tokens após pagamento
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
npm run test:sql     # migração + RLS + funções de saldo num Postgres em memória
npm run check        # sintaxe de todos os arquivos JS
npm run secrets:scan # procura chaves no repositório
```

## Stack

HTML/CSS/JS · Netlify (hosting + Functions) · Supabase (Postgres, Auth, Storage) · Claude API (Anthropic) · Ideogram · Stripe · Jimp (marca d'água) · zod

## Deploy

Passo a passo em [docs/DEPLOY.md](docs/DEPLOY.md).
