# Arquitetura

## Visão geral

O PerfectName é um site estático com uma API serverless. Não há servidor rodando o tempo todo: cada rota da API é uma função que sobe sob demanda no Netlify.

| Camada | Tecnologia | Responsabilidade |
|---|---|---|
| Front | HTML, CSS e JavaScript puro (`public/`) | Interface do chat, exibição de resultados, login |
| API | Netlify Functions, Node 22 (`functions/`) | Regras de negócio, chamadas à IA, limite de requisições |
| Dados | Supabase: Postgres, Auth | Contas, histórico de conversas, contadores de rate limit |
| IA | Claude API (Anthropic) | Nomes e continuação da conversa |

## O chat guiado

`public/chat.js` tem duas partes:

1. **Configuração das ferramentas (`TOOLS`)**: cada ferramenta declara rótulo, ícone e uma lista de passos (`pills`, `text` ou `toggles`). Para criar uma ferramenta nova basta adicionar um objeto.
2. **Motor do chat**: percorre os passos como bolhas de conversa, guarda as respostas e, no fim, chama a API.

O front só conhece **as perguntas e os valores possíveis**. Os prompts e as regras ficam no servidor.

## Idiomas

`public/lang.js` traduz a interface para inglês, português (Brasil) e espanhol.

- O idioma vem do navegador / dispositivo (`navigator.languages`): o primeiro entre inglês, português e espanhol; padrão: inglês. Não há seletor manual.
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

Na continuação, o servidor recebe as respostas e a lista de nomes já mostrados — não o histórico inteiro. O custo de cada nova mensagem fica constante, por mais longa que seja a conversa. As duas rotas usam o Claude Sonnet 4.6, definido no código (`functions/_lib/anthropic.js`). A resposta segue um esquema JSON (structured outputs) com uma frase de abertura (`intro`) e a lista de nomes. Nos nomes de bebê, o servidor descarta qualquer nome cujo gênero não bata com o pedido.

Uma função agendada (`cleanup`, de hora em hora) apaga contadores antigos de rate limit.

## Modelo de negócio

- Todas as ferramentas são grátis e funcionam sem login; atraem tráfego (SEO + blog).
- A conta é opcional e serve para guardar as conversas; os cadastros formam a base de contatos.
- Receita: anúncios e links de afiliado para registro de domínio nas ferramentas de nome.

## Banco de dados

| Tabela | Conteúdo | Quem escreve |
|---|---|---|
| `profiles` | perfil da conta | só o servidor |
| `conversations` | histórico do chat | o próprio usuário |
| `rate_limits` | contadores de requisições | só o servidor |
| `stats_hourly` | contadores de uso por hora | só o servidor |
| `security_events` | acessos suspeitos, IP em hash, 30 dias | só o servidor |

As tabelas `logo_jobs`, `logos`, `transactions` e `stripe_events` e as funções SQL de saldo vêm do antigo gerador de logos pago. O site não as usa mais; continuam no banco com RLS até serem removidas por uma migração.

## Domínios e parceiros

`/api/check-domain` consulta os registros oficiais por RDAP: Verisign para .com e Registro.br para .com.br. A resposta tem três estados: livre, com dono ou "não deu para verificar" (timeout, limite ou falha do registro). Nada é adivinhado. Os botões de compra vêm de `public/partners.js`, o único lugar onde ficam os parceiros e os links de afiliado; parceiro sem link de afiliado não aparece. Sempre que há botão de parceiro, a tela mostra o aviso de comissão.

## Registros

Uso e tráfego suspeito vão para `stats_hourly` e `security_events`. Quem lê é o papel `logs_reader`, só leitura, usado pelo relatório e pelo painel no computador do dono. Detalhes em `docs/LOGS.md`.

## FAQ e assistente de ajuda

O texto das perguntas frequentes fica em `public/faq-data.js`, nos três idiomas, e é a única fonte da página `/faq` e do assistente (`/api/help-chat`). O assistente usa o Claude Haiku 5.5, responde só com esse texto e devolve os ids das perguntas que embasam a resposta. Proteções: campo isca (honeypot) e tempo mínimo de envio (robôs recebem uma resposta pronta com status 200, sem chamada de IA), perguntas de até 300 caracteres, no máximo 6 perguntas por conversa, limite por IP (8 a cada 10 min, 30 por dia) e teto diário global (`HELP_GLOBAL_DAILY_CAP`, padrão 1500).
