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

## Incremento seguinte: Edge Function `catalog-gateway`

Para permitir a abertura de solicitações sem expor uma credencial de leitura do Shared Kernel no GitHub Pages, foi preparada a função server-side:

- `supabase/functions/catalog-gateway/index.ts`: valida o JWT da sessão no Supabase de Solicitações, exige perfil local aprovado e consulta somente `v_entidades` e `v_materiais` do projeto `cadastros-gmap`.
- Rotas previstas: `GET /health`, `GET /entities?ids=...` e `GET /materials?codes=...`.
- `supabase/functions/.env.example`: documenta os nomes dos parâmetros locais sem valores reais.
- `supabase/config.toml`: registra `verify_jwt = true` para a função.
- `.gitignore`: impede o commit de arquivos `.env` das funções.

Secrets necessários no projeto de Solicitações:

- `CADASTROS_GMAP_URL` (opcional; o código usa a URL canônica por padrão).
- `CADASTROS_GMAP_READ_KEY` (obrigatório; credencial server-side autorizada para leitura das views canônicas).

Não colocar a chave real neste repositório, no GitHub Pages ou no chat. O owner deve cadastrar o secret no Supabase Edge Functions. A credencial precisa ter permissão de leitura nas views do Shared Kernel; se as views `security_invoker` exigirem uma credencial específica, esse ponto deve ser validado pelo responsável do projeto sem alterar o Shared Kernel.

Próximo passo: publicar a função no projeto `yalowuzaeppcthxdvjgv`, configurar o secret, testar `/health` e depois conectar `config.catalogGatewayUrl` no frontend. Ainda não executar alterações no projeto `lqcociwpsuzgfebhkyzf`.

## Incremento seguinte: conexão do frontend ao gateway e autocomplete

Após a publicação inicial do gateway, o frontend foi conectado à URL `config.catalogGatewayUrl`:

- `docs/catalog-gateway-client.mjs`: transporta somente `GET` para a Edge Function e envia o access token da sessão local no header `Authorization`.
- `docs/app.mjs`: cria o gateway e o writer local após o login, valida Entidade/Material pelo gateway e chama a RPC `ps_criar_solicitacao` somente depois das resoluções canônicas.
- `docs/index.html`: substitui os campos livres de Entidade e Material por inputs com `datalist`/autocomplete e campos ocultos que carregam os valores canônicos selecionados.
- A criação fica disponível somente para perfis aprovados `APROV`, `N1` e `N2`, que são os papéis aceitos pela RPC transacional.
- O retorno da RPC é exibido na tela e a fila local é recarregada após o sucesso.

A Edge Function `catalog-gateway/index.ts` também passou a aceitar listagem de ativos com `search` e `limit`, além da resolução exata por `ids`/`codes`. A função publicada no Dashboard precisa ser atualizada com essa versão antes do teste do autocomplete.

Como Node.js/npm/Deno não estão instalados nesta máquina, a validação local foi estática (`git diff --check`). Executar a suíte `npm test` na outra máquina e fazer novo deploy da Edge Function antes do workflow do GitHub Pages.
