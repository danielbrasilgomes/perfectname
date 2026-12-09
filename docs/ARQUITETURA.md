# Arquitetura

## Visão geral

O PerfectName é um site estático com uma API serverless. Não há servidor rodando o tempo todo: cada rota da API é uma função que sobe sob demanda no Netlify.

| Camada | Tecnologia | Responsabilidade |
|---|---|---|
| Front | HTML, CSS e JavaScript puro (`public/`) | Interface do chat, exibição de resultados, login |
| API | Netlify Functions, Node 22 (`functions/`) | Regras de negócio, chamadas às IAs, pagamentos |
| Dados | Supabase: Postgres, Auth, Storage | Contas, saldo, histórico, arquivos dos logos |
| IA de texto | Claude API (Anthropic) | Nomes, continuação da conversa, revisão do briefing |
| IA de imagem | Ideogram API | Geração dos logos |
| Pagamento | Stripe Checkout + webhook | Compra de tokens |

## O chat guiado

`public/chat.js` tem duas partes:

1. **Configuração das ferramentas (`TOOLS`)**: cada ferramenta declara rótulo, ícone e uma lista de passos (`pills`, `text` ou `toggles`). Para criar uma ferramenta nova basta adicionar um objeto.
2. **Motor do chat**: percorre os passos como bolhas de conversa, guarda as respostas e, no fim, chama a API.

O front só conhece **as perguntas e os valores possíveis**. Os prompts e as regras ficam no servidor.

## Idiomas

`public/lang.js` traduz a interface para inglês, português (Brasil) e espanhol.

- O idioma vem da escolha salva no navegador (`localStorage` `pn_lang`, definida pelo seletor EN/PT/ES na barra lateral); sem escolha, de `navigator.languages`; padrão: inglês.
- As chaves do dicionário são os próprios textos em inglês. `PN_I18N.t(texto, vars)` devolve a tradução e preenche `{var}`.
- No HTML: `data-i18n` (texto), `data-i18n-html` (trechos com links), `data-i18n-ph` (placeholder), `data-i18n-aria` (aria-label) e `data-i18n-title` no `<html>`.
- As opções das ferramentas são exibidas traduzidas, mas o valor enviado ao servidor continua em inglês: a validação (zod) não muda. O idioma só define a língua das descrições geradas (`lang`).
- Termos e Privacidade continuam em inglês.

## Fluxo: nomes (grátis)

```mermaid
sequenceDiagram
  participant B as Navegador
  participant F as generate-names
  participant C as Claude
  B->>F: { tool, answers, lang }
  F->>F: valida respostas (zod), rate limit
  F->>C: system prompt + briefing montados no servidor
  C-->>F: JSON com 10 nomes
  F->>F: extrai, valida e limpa a saída
  F-->>B: { names }
  B->>F: "mais curtos" → chat-continue { answers, avoidNames, request }
```

Na continuação, o servidor recebe as respostas e a lista de nomes já mostrados — não o histórico inteiro. O custo de cada nova mensagem fica constante, por mais longa que seja a conversa. A primeira leva usa um modelo mais forte; as continuações usam um modelo mais rápido e barato (configurável por variável de ambiente).

## Fluxo: logo (pago)

```mermaid
sequenceDiagram
  participant B as Navegador
  participant BC as logo-brief-check
  participant S as start-logo
  participant DB as Postgres
  participant G as generate-logo-background
  participant I as Ideogram
  participant U as unlock-logo
  B->>BC: respostas + token de login
  BC-->>B: pronto, ou 1 pergunta de esclarecimento
  B->>S: respostas + token
  S->>DB: spend_logo_attempt() — cota grátis ou 1 token, cria o job (1 transação)
  S->>G: jobId + segredo interno
  G->>DB: marca job como "processing" (só uma vez)
  G->>I: prompt (lido do banco)
  I-->>G: imagem
  G->>DB: arquivo limpo → bucket privado; prévia com marca d'água → job
  B->>DB: polling do job (RLS: só o dono vê)
  B->>U: "liberar logo" + token
  U->>DB: unlock_logo_spend() — cobra e marca como liberado (1 transação)
  U->>DB: copia o arquivo para o bucket público, registra em logos
```

Se a geração falhar, `fail_logo_job_and_refund()` devolve a tentativa. Se a cópia do arquivo falhar depois da cobrança, `unlock_logo_refund()` devolve os tokens. Os dois estornos acontecem no máximo uma vez.

Uma função agendada (`cleanup-temp-logos`, de hora em hora) apaga prévias não compradas com mais de 6 horas e contadores antigos de rate limit.

## Fluxo: pagamento

1. `create-checkout` recebe o valor (US$ 5–300) e calcula os tokens no servidor (US$ 0,50 por token).
2. O Stripe cobra e chama `stripe-webhook`.
3. O webhook verifica a assinatura e chama `credit_tokens_from_stripe()`, que registra o evento e credita uma única vez.

## Modelo de negócio

- Ferramentas de nome e senha: grátis, sem login — atraem tráfego (SEO + blog) e capturam cadastro.
- Logo: 9 gerações grátis por conta; depois, 1 token por geração.
- Liberar o arquivo final: US$ 15 em tokens (30 tokens).
- Recarga livre ("pague quanto quiser", de US$ 5 a US$ 300), além dos planos fixos da página `/pricing`.
- Receita complementar: link de afiliado para registro de domínio nas ferramentas de nome.

Todos esses números ficam em `functions/_lib/pricing.js`.

## Banco de dados

| Tabela | Conteúdo | Quem escreve |
|---|---|---|
| `profiles` | saldo de tokens, gerações grátis usadas | só o servidor |
| `logo_jobs` | prompt, status, prévia com marca d'água | só o servidor |
| `logos` | logos liberados (URLs, validade) | só o servidor |
| `conversations` | histórico do chat | o próprio usuário |
| `transactions` | compras de tokens | só o servidor |
| `stripe_events` | eventos do Stripe já processados | só o servidor |
| `rate_limits` | contadores de requisições | só o servidor |
