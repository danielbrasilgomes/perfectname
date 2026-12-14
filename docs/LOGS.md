# Registros de uso e segurança

O site grava no Supabase o uso dos serviços e o tráfego suspeito. Os registros ficam no banco, sem o limite de 24 h dos logs do Netlify. A leitura é feita só no seu computador, com um usuário do banco que só consegue ler essas tabelas.

## O que é gravado

| Onde | O quê | Por quanto tempo |
|---|---|---|
| `stats_hourly` | contadores por hora: visitas por página, país, idioma do navegador, celular/computador, visitas de robôs, serviços usados (nomes por tipo, domínios, ajuda), respostas da API por rota e status, URLs antigas redirecionadas | 400 dias |
| `security_events` | cada acesso suspeito: 404, 403, 429, tentativas de achar arquivos e painéis (`/wp-admin`, `/.env`, `/.git`…), campo isca do assistente, envio rápido demais, métodos HTTP estranhos | 30 dias |
| `profiles` (já existia) | o painel lê só a contagem de cadastros por dia, nunca e-mails | — |

Nunca é gravado: o IP (só um hash com `RATE_LIMIT_SALT`, o mesmo do rate limit), e-mails, o texto das conversas ou do assistente.

Proteções contra excesso: no máximo 30 eventos detalhados por IP por hora e 3000 por hora no total. Acima disso o evento é só contado (`security-capped`). A limpeza roda de hora em hora (`functions/cleanup.js`).

## Como os dados chegam

- `netlify/edge-functions/logger.js` roda na frente de cada página e chamada de API (não em CSS, JS e imagens). Ele deixa a resposta passar sem alteração e grava depois de responder. Se o Supabase falhar, o site não é afetado.
- As funções gravam o uso de cada serviço (`functions/_lib/logs.js`).
- Cada página ou chamada de API conta como uma execução de edge function no Netlify. Acompanhe o consumo em Netlify → Usage.

## Configurar a leitura no seu computador (uma vez)

1. **Banco.** No Supabase, SQL Editor, rode `supabase/migrations/20261213000000_usage_and_security_logs.sql`. Ela pode ser rodada mais de uma vez.
2. **Senha do leitor.** Ainda no SQL Editor, rode o comando abaixo trocando o texto pela senha que você escolher (longa e só para isso). Não guarde essa senha no repositório.
   ```sql
   alter role logs_reader with login password 'SUA-SENHA-LONGA-AQUI';
   ```
3. **Endereço de conexão.** No Supabase, botão **Connect** → **Session pooler**. Copie o endereço e troque o usuário `postgres.<id-do-projeto>` por `logs_reader.<id-do-projeto>` e a senha pela do passo 2.
4. **Certificado (recomendado).** Project Settings → Database → SSL Configuration → **Download certificate**. Salve o arquivo fora da pasta do projeto.
5. **Arquivo local.** Na raiz do projeto, crie `.env.logs` (já ignorado pelo git):
   ```
   LOGS_DATABASE_URL=postgresql://logs_reader.<id-do-projeto>:<senha>@<host-do-pooler>:5432/postgres
   LOGS_DATABASE_CA=C:/caminho/para/prod-ca-2021.crt
   ```
6. `npm install` (instala o cliente do Postgres usado pelos scripts).

## Usar

```
npm run logs:report                 # resumo em texto dos últimos 7 dias
npm run logs:report -- --days 30    # outro período
npm run logs:report -- --json       # tudo em JSON
npm run logs:dashboard              # painel em http://127.0.0.1:4777
```

O painel só aceita conexões do próprio computador. A conexão é somente leitura em três camadas: o usuário `logs_reader` só tem permissão de leitura nas tabelas de registro, o papel tem `default_transaction_read_only`, e os scripts abrem a sessão como somente leitura. Consultas acima de 15 s são canceladas e o papel aceita no máximo 3 conexões.

## Se a senha vazar

No SQL Editor: `alter role logs_reader with password 'NOVA-SENHA';` (ou `alter role logs_reader nologin;` para bloquear). Quem tiver a senha consegue ler apenas contadores, hashes de IP e caminhos acessados.
