# Deploy

## 1. Banco (Supabase)

1. SQL Editor → cole e rode `supabase/migrations/20261206000000_security_hardening.sql`.
   - A migração pode ser rodada mais de uma vez.
   - Ela **apaga as políticas RLS existentes** de `profiles`, `logo_jobs`, `logos`, `conversations` e `transactions` e cria novas. Se você tiver criado políticas próprias para outras finalidades nessas tabelas, revise antes.
   - Faça um backup antes (Database → Backups).
2. Authentication → URL Configuration: confira o Site URL (`https://perfectname.net`) e as Redirect URLs.
3. Storage: confira que `logos-temp` está como **privado** e `logos` como público.

## 2. Netlify

1. Conecte o repositório. Não há comando de build; o `netlify.toml` já define `publish = "public"` e `functions = "functions"`.
2. Site configuration → Environment variables: crie todas as variáveis de `.env.example`.
   - `Ideogram_API` também é aceita como nome da chave do Ideogram; prefira `IDEOGRAM_API_KEY`.
   - `INTERNAL_FUNCTION_SECRET` é obrigatória: sem ela nenhum logo é gerado.
   - `LOGO_GENERATOR_ENABLED=true` liga o gerador de logos; sem ela o site mostra "Soon…" e as compras ficam pausadas.
3. Faça o deploy.

## 3. Stripe

1. Developers → Webhooks → endpoint `https://perfectname.net/api/stripe-webhook`, evento `checkout.session.completed`.
2. Copie o *signing secret* para `STRIPE_WEBHOOK_SECRET` e faça um novo deploy.
3. Teste em modo de teste: com `sk_test_...`, compre US$ 5 com o cartão `4242 4242 4242 4242` e confira que o saldo subiu 10 tokens — e só uma vez, mesmo usando "Resend" no painel do Stripe.

## 4. Checagem pós-deploy

- [ ] Gerar nomes de empresa sem login funciona.
- [ ] "Mais curtos" continua a conversa.
- [ ] Login com Google e com magic link.
- [ ] Com `LOGO_GENERATOR_ENABLED=true`: gerar um logo (deve consumir uma geração grátis).
- [ ] Liberar um logo com saldo (deve descontar 30 tokens e aparecer em "My Logos").
- [ ] `curl -X POST https://perfectname.net/api/stripe-webhook -d '{}'` responde **400**.
- [ ] `curl -X POST https://perfectname.net/.netlify/functions/generate-logo-background -d '{}'` não gera nada (401).
- [ ] `https://perfectname.net/README.md` responde 404.

## Rodar o mockup de admin

```bash
curl -H "x-admin-secret: $ADMIN_SECRET" -o card-bg.jpg "https://perfectname.net/api/admin-generate-mockups?scene=card"
```

Salve o arquivo em `public/assets/mockups/`.
