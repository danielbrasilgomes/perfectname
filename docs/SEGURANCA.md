# Segurança

## 1. Controles

| Área | Como funciona |
|---|---|
| Chaves | Nenhuma chave no código. Tudo em variáveis de ambiente (modelo em `.env.example`) e `npm run secrets:scan` antes de cada push. Rotacione qualquer chave que for exposta. |
| Identidade | O usuário vem do token de login verificado pelo Supabase (`_lib/auth.js`). O navegador não envia `userId`. |
| IA | O navegador envia só respostas estruturadas, validadas por lista de valores e limite de tamanho. Prompts e cotas ficam em `functions/_lib/`. |
| Abuso | Rate limit no Postgres por IP (com hash) e teto diário global (`AI_GLOBAL_DAILY_CAP`). |
| Erros | Mensagens genéricas para o usuário; detalhes só no log, com um código de referência. |
| XSS | Saída da IA higienizada no servidor e escapada no front; handlers sem texto do usuário. |
| Privacidade | Idioma sugerido pelo cabeçalho `x-country` do Netlify; o IP do visitante não sai da plataforma. |
| CORS | Lista de origens permitidas (`ALLOWED_ORIGINS`). |
| Publicação | O Netlify publica só `public/`; documentação, SQL e funções não são servidos. |

## 2. Banco de dados (RLS)

A migração `supabase/migrations/20261206000000_security_hardening.sql`:

- habilita RLS em todas as tabelas e **apaga todas as políticas existentes** dessas tabelas antes de criar as suas;
- o usuário logado só **lê** o próprio perfil;
- o único dado que o navegador **grava** é o histórico de conversas (`conversations`), e só o dele;
- as tabelas do antigo gerador de logos (jobs, logos, transações, eventos do Stripe) continuam fechadas: só o servidor as altera.

`npm run test:sql` roda a migração num Postgres em memória e confere 29 regras (ex.: "usuário não consegue alterar o próprio saldo", "pagamento duplicado não é creditado").

## 3. Limites atuais (ajustáveis)

| Rota | Limite |
|---|---|
| `generate-names` | 15 / 10 min e 80 / dia por IP |
| `chat-continue` | 20 / 10 min e 120 / dia por IP |
| IA (todas as rotas grátis) | teto global de `AI_GLOBAL_DAILY_CAP` chamadas/dia |

Login (magic link / Google) é feito pelo Supabase Auth, que já tem rate limit próprio (Authentication → Rate Limits).

## 4. Recomendações operacionais

- Ativar **limite de gasto** no Console da Anthropic.
- No Supabase, ativar **CAPTCHA** no login (Authentication → Attack Protection) se aparecer abuso de cadastro.
- Fixar a versão do `@supabase/supabase-js` carregado via CDN nas páginas e, se possível, servir o arquivo localmente.
- Revisar os logs das funções no Netlify após cada deploy.
