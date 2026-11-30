# BananaPrice: Segurança, Autenticação, Responsividade e Melhorias de Catálogo

Este documento resume todas as correções e melhorias aplicadas no **BananaPrice** após os testes em produção (Contabo), feedback de testadores (desktop e celular) e auditoria de segurança.

---

## 🔐 Segurança & Banco de Dados (Supabase)

* **Row Level Security (RLS) revisado no Supabase**:
  * Tabelas de catálogo público (`jogo`, `loja`, `preco_jogo`, `preco_historico`) com RLS ativado e política somente de leitura (`SELECT`) para `anon` e `authenticated`.
  * Tabelas pessoais (`usuario`, `conta_steam`, `lista_desejo`, `lista_jogo`, `notificacao`, `pagamento_turbo`) com RLS ativado e políticas restritas a `authenticated` vinculadas a `usuario.auth_id = (select auth.uid())`.
* **Headers de Segurança (`next.config.mjs`)**:
  * `poweredByHeader: false` para remover o header `X-Powered-By`.
  * Adicionados `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` e `Content-Security-Policy-Report-Only` liberando as origens necessárias (Supabase, ITAD e Steam).
* **Porta `3000` restrita a `127.0.0.1`**:
  * `package.json` atualizado para `next start -H 127.0.0.1`.
  * `docker-compose.yml` atualizado para `127.0.0.1:3000:3000`.
  * Firewall (`ufw`) na VPS bloqueando acesso externo direto à porta `3000` e mantendo o tráfego atrás do nginx (`80` / `8080`), além da remoção do vhost `default` do nginx.

---

## ✉️ Autenticação, Confirmação de E-mail e Login Steam

* **Correção de redirecionamentos para `localhost`**:
  * Criado o helper `obterOriginPublico(request)` em `src/lib/util.ts/index.ts`, priorizando `NEXT_PUBLIC_SITE_URL` e os headers de proxy (`x-forwarded-host`, `x-forwarded-proto`, `host`).
  * Aplicado em `/api/v1/auth/register`, `/api/v1/auth/confirm`, `/api/v1/auth/resend`, `/api/v1/auth/steam`, `/api/v1/auth/steam/callback`, `/api/v1/conta`, `/completar-cadastro` e `src/proxy.ts`.
* **Confirmação de e-mail compatível com qualquer navegador/celular**:
  * Cadastro e reenvio no servidor configurados com `flowType: "implicit"` (`src/lib/supabase.ts/server.ts`) e suporte a `token_hash` + `type` (`verifyOtp`) em `/api/v1/auth/confirm`.
  * Tratamento específico para erros (`expirado`, `outro_dispositivo`, `invalido`) redirecionando para a tela dedicada `/confirmar-email` com opção de reenviar e-mail e ir para o login.
  * Templates de e-mail do Supabase (*Confirm signup*, *Change Email Address* e *Reset Password*) atualizados para `{{ .SiteURL }}/api/v1/auth/confirm?token_hash={{ .TokenHash }}&type=...`.
  * Página `/conta` exibe aviso de sucesso quando `?email=confirmado`.
* **Tela "Confirme seu e-mail" e mensagens de erro visíveis**:
  * Em `/cadastro`, após criar conta com confirmação pendente, exibe tela dedicada com o e-mail informado, lembrete de spam, botão **Reenviar e-mail** (`/api/v1/auth/resend`) e **Ir para o login**.
  * Corrigida a exibição de erros de formulário em `/cadastro` e `/login` (incluindo aviso específico em `/api/v1/auth/login` quando o e-mail ainda não foi confirmado).
* **Cabeçalho para visitantes (`Nav.tsx`)**:
  * Removida a prop `logado` fixa das páginas públicas; o `Nav` agora sincroniza a sessão real via `supabase.auth.getUser()` e `onAuthStateChange`, exibindo apenas **Login / Cadastrar** para visitantes.
  * `Nav` envolvido em `<Suspense>` para compatibilidade com prerender estático no `next build`.

---

## 📱 Layout Mobile, Cards e Imagens

* **Página do jogo no celular (`/jogos/[id]` — `DetalhesJogoClient.tsx`)**:
  * Adicionados `min-w-0`, `overflow-x-hidden` e `[overflow-wrap:anywhere]` em títulos, tags/gêneros e nomes de loja para evitar rolagem horizontal em telas de `320px`, `375px` e `414px`.
  * Capa com `aspect-[16/9]` e `max-w-full`; linha de ofertas e tabela de histórico reorganizadas para telas pequenas.
* **Cards menores e qualidade das imagens (`GameCard.tsx`, `itad.ts`)**:
  * Cards compactados (padding, fontes e badges) com proporção `aspect-[16/10]` compatível com banners horizontais e grid ampliado para até `6` colunas no desktop (`2` no celular, `3` no tablet, `4–6` no desktop).
  * `urlCapaItad` atualizado para `banner400` por padrão nos cards e `banner600` na página de detalhes do jogo.
* **Seletor de idioma (`Nav.tsx`)**:
  * Versão mobile substituída pela barra `🇧🇷 PT` | `🇺🇸 EN` destacando o idioma **selecionado**, igual ao padrão do desktop.

---

## 🎮 Catálogo, Filtros e "Surpreenda-me"

* **Paginação completa e preservação de estado (`/jogos` e `catalogo.ts`)**:
  * `PER_PAGE` ajustado para `24` (múltiplo de `2`, `3`, `4` e `6` colunas), com margem na consulta de `catalogo.ts` quando consoles/gift cards estão ocultos para evitar buracos na grade.
  * Mantidos os botões de página anterior / próxima página, sincronizando página e filtros na URL e restaurando a posição de rolagem (`sessionStorage`) ao voltar da página de um jogo.
* **Botão "Limpar filtros"**:
  * Exibido no painel de filtros apenas quando há algum filtro ativo, redefinindo todos de uma vez.
* **Botão "Surpreenda-me"**:
  * Adicionado na barra de busca (`Nav.tsx`) e conectado ao endpoint `/api/v1/games/random`, que sorteia um jogo com capa (`itad_id`) e preço disponível via contagem + offset aleatório (sem `ORDER BY random()`).

---

## 🚀 Como Rodar o Projeto

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Configure o arquivo `.env.local` na raiz:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   NEXT_PUBLIC_SITE_URL=http://localhost:3000

   STEAM_API_KEY=
   ITAD_API_KEY=
   CRON_SECRET=
   ```

3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

Acesse em [http://localhost:3000](http://localhost:3000).
