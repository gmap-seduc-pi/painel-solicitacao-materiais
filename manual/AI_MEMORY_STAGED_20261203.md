# Staged para indexação no ai-memory

Data: 2026-12-03  
Repositório: `painel-solicitacao-materiais`  
Branch: `main`

## Contexto

Retomada do trabalho em outra máquina, sem Docker disponível para executar o ai-memory. O objetivo desta etapa foi publicar e testar o frontend pelo GitHub Pages.

## Estado remoto verificado

- GitHub Pages publicado em: <https://gmap-seduc-pi.github.io/painel-solicitacao-materiais/>.
- O workflow `.github/workflows/pages.yml` executou com sucesso em runs manuais recentes.
- `index.html` e `config.js` publicados responderam HTTP 200.
- O `config.js` passou a servir a chave pública `anon` legada do Supabase próprio, sem registrar o valor da chave neste arquivo.
- Uma chamada anônima direta a `public.ps_perfis` retorna erro de privilégio para o papel `anon`; isso é esperado porque a migration concede leitura a `authenticated` e a aplicação deve consultar o perfil depois do login.

## Diagnóstico e correção implementada

Sintoma observado no login online: `missing email or phone`, embora o navegador exibisse e-mail e senha preenchidos.

Causa: em `docs/app.mjs`, o listener de `submit` chamava `setAuthFormEnabled(false)` antes de construir `new FormData(loginForm)`. Campos HTML desabilitados são excluídos do `FormData`, portanto `email` e `password` eram enviados vazios para `signInWithPassword`.

Correção aplicada em `docs/app.mjs`: construir o `FormData` antes de desabilitar os campos e só então iniciar o estado de autenticação.

Arquivo alterado:

- `docs/app.mjs`

## Verificação pendente

- Node.js/npm não estão instalados nesta máquina; `npm test` não pôde ser executado aqui.
- Docker não está disponível; este registro deve ser indexado no ai-memory na outra máquina.
- Após o commit/push desta correção, executar o workflow do GitHub Pages novamente.
- Repetir o login com uma conta local aprovada e confirmar que o perfil aparece e que a tela não mostra mais `missing email or phone`.
- Não alterar o Shared Kernel `cadastros-gmap` nem usar `service_role`/`sb_secret`.

## Incremento seguinte: tela inicial de login

Solicitação: exibir inicialmente somente uma tela de login com e-mail e senha, inspirada no painel de referência `painel-os-climatizacao`, e revelar o painel somente após a sessão local ser autenticada.

Implementação local:

- `docs/index.html`: criou `data-auth-screen` com cartão central de login e moveu o painel completo para `data-app-shell hidden`.
- `docs/index.html`: moveu o botão `Sair` para a barra superior do painel e adicionou a identificação da sessão atual.
- `docs/style.css`: adicionou o layout centralizado do cartão de login, campos, estado de foco e ações da sessão.
- `docs/app.mjs`: `renderSession(null)` exibe somente o login; `renderSession(session)` oculta o login e revela o painel.

O cliente Supabase, o Auth local, o carregamento de `ps_perfis` e as regras de aprovação permanecem inalterados. Nenhuma integração foi criada no Shared Kernel.
