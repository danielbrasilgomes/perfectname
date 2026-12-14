# Deploy

## 1. Banco (Supabase)

1. SQL Editor → cole e rode `supabase/migrations/20261206000000_security_hardening.sql`.
   - A migração pode ser rodada mais de uma vez.
   - Ela **apaga as políticas RLS existentes** de `profiles`, `logo_jobs`, `logos`, `conversations` e `transactions` e cria novas. Se você tiver criado políticas próprias para outras finalidades nessas tabelas, revise antes.
   - Faça um backup antes (Database → Backups).
2. Rode também `supabase/migrations/20261213000000_usage_and_security_logs.sql` (registros; ver `docs/LOGS.md`).
3. Authentication → URL Configuration: confira o Site URL (`https://perfectname.net`) e as Redirect URLs.

## 2. Netlify

1. Conecte o repositório. Não há comando de build; o `netlify.toml` já define `publish = "public"` e `functions = "functions"`.
2. Site configuration → Environment variables: crie todas as variáveis de `.env.example`.
3. Faça o deploy.

## 3. Checagem pós-deploy

- [ ] Gerar nomes de empresa sem login funciona.
- [ ] "Mais curtos" continua a conversa.
- [ ] Login com Google e com magic link.
- [ ] `https://perfectname.net/logo-generator/pricing/` e `/pricing` redirecionam (301) para a página inicial.
- [ ] `https://perfectname.net/README.md` responde 404.
