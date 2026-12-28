# Staged para indexação no ai-memory

Data: 2026-12-03  
Repositório: `painel-solicitacao-materiais`  
Branch: `main`

## Contexto

## Incremento: Nova Acao e triagens em lote

- A acao unica `Nova Acao` substitui os botoes visiveis separados de nova triagem e nova solicitacao; as opcoes sao renderizadas conforme a Role e a situacao aprovada do usuario.
- Para APROV, a opcao `Triagens em lote` permite selecionar multiplas Entidades e Materiais. Cada Entidade selecionada gera uma solicitacao independente em `TRIAGEM`, contendo todos os Materiais selecionados.
- O pop-up de triagens em lote possui busca independente por Nome/INEP de Entidade e por codigo/descricao de Material. A filtragem preserva as selecoes ja realizadas.
- O carregamento inicial do catalogo agora percorre paginas de 100 registros via `offset` do gateway, mantendo uma colecao completa separada para o pop-up; a busca autocomplete comum nao reduz mais a lista disponivel para triagens em lote.
- A gravacao e transacional na RPC local `ps_criar_triagens_lote(jsonb)`, restrita a usuarios APROV aprovados, com uma entrada de `ps_auditoria` por triagem criada. Nenhum cadastro compartilhado e alterado.
- O menu ja reserva as proximas acoes (`Solicitacoes em lote`, `Liberacao em lote` e `Delegacoes em lote`) como incrementos futuros, sem habilitar fluxos ainda nao implementados.
- Migration preparada e ainda nao aplicada: `supabase/migrations/20261214100000_ps_criar_triagens_lote.sql`. Ela deve ser aplicada somente no projeto de Solicitacoes `yalowuzaeppcthxdvjgv`, apos revisao e commit do responsavel.

## Incremento: solicitações em lote para N1/N2

- O menu `Nova Ação` passou a habilitar `Solicitações em lote` para usuários N1 e N2 aprovados.
- O novo formulário seleciona múltiplas Entidades e Materiais, mantém origem do localizador e observação comuns, e monta uma matriz entidade × material com quantidade, prioridade, motivo, ambiente, localizador, observação e prova visual por item.
- Cada Entidade gera uma solicitação `NOVA` independente. A RPC local `ps_criar_solicitacoes_lote(jsonb)` delega cada criação à RPC transacional canônica, preservando validações, regra de localizador e auditoria.
- Migration preparada e ainda não aplicada: `supabase/migrations/20261214120000_ps_criar_solicitacoes_lote.sql`.

## Incremento: liberação em lote para APROV

- O menu `Nova Ação` passou a habilitar `Liberação em lote` somente para APROV aprovado.
- O pop-up consulta solicitações `NOVA`, permite selecionar várias, carrega os detalhes dos itens e exibe uma interface consolidada para informar quantidade liberada e justificativa por item.
- A RPC local `ps_aprovar_solicitacoes_lote(jsonb, text)` delega as decisões à RPC de aprovação granular dentro da mesma transação, preservando bloqueio concorrente, validação de excedente, auditoria e transição de status.
- Migration preparada e ainda não aplicada: `supabase/migrations/20261214140000_ps_aprovar_solicitacoes_lote.sql`.

## Ajuste visual: seleção de solicitações na liberação em lote

- Cada `bulk-approval-choice` passou a usar um cartão em três áreas: checkbox, identificação da solicitação/entidade e metadados de status/localizadores.
- A opção `NOVA` deixou de concentrar todas as informações em uma linha; o layout possui comportamento responsivo para telas estreitas.

## Incremento: delegações em lote para N2

- O menu `Nova Ação` passou a habilitar `Delegações em lote` somente para N2 aprovado.
- O formulário lista solicitações `ANALISADA`, permite selecionar várias e escolher outro usuário N2 aprovado como destino; a operação mantém o status `ANALISADA`.
- A RPC `ps_delegar_solicitacoes_lote(bigint[], uuid)` bloqueia as solicitações, valida o destino e grava `delegado_para` com auditoria por registro.
- A listagem ganhou o filtro `Delegado para`, alimentado por uma RPC local de leitura dos N2 aprovados.
- Migration preparada e ainda não aplicada: `supabase/migrations/20261214160000_ps_delegar_solicitacoes_lote.sql`.

## Correção: ambiguidade na função de pesquisa com filtro de delegado

- A aplicação da migration de delegação manteve a função antiga de pesquisa com 7 parâmetros e criou a nova com 8 parâmetros, cujo último possui valor padrão.
- O PostgREST passou a reportar duas candidatas compatíveis ao listar solicitações.
- Migration corretiva preparada: `supabase/migrations/20261214161000_ps_corrigir_ambiguidade_filtro_delegado.sql`, removendo apenas a assinatura antiga de 7 parâmetros.

## Correção visual: ação de delegação habilitada para N2

- O item `Delegações em lote` ainda carregava `disabled` e a classe visual do placeholder de próximo incremento, embora a lógica de Role já o habilitasse para N2.
- O HTML foi corrigido para deixar o estado controlado exclusivamente por `setNewActionMenu`.

## Incremento: BI protegido e relatórios PDF

- A seção `Indicadores de solicitações` aparece somente para usuários APROV aprovados e MASTER.
- O BI possui filtros por período de criação, status, tipologia, município e GRE. Os atributos de Entidade continuam vindo do catálogo canônico somente leitura; a RPC local recebe apenas os `entity_refs` filtrados.
- A RPC `ps_bi_resumo_solicitacoes(date, date, text[], text[])` retorna KPIs, distribuição de status, rankings de materiais/entidades, idade por status e tempos médios do fluxo. Delegações não entram nos cálculos.
- Foi preparada exportação de dois relatórios distintos em formato imprimível para `Salvar como PDF`: resumo BI filtrado e detalhe completo da solicitação, incluindo itens, timeline e provas visuais disponíveis.
- Migration preparada e ainda não aplicada: `supabase/migrations/20261214180000_ps_bi_solicitacoes.sql`.

## Incremento: edição protegida de triagens e solicitações

- Qualquer usuário aprovado, independentemente da Role, pode abrir a edição de solicitações em `TRIAGEM` ou `NOVA`; a interface não oferece edição em `ANALISADA`, `DESPACHADA` ou `FINALIZADA`.
- O mesmo formulário de solicitação é reutilizado em modo edição: triagens aceitam campos ainda incompletos, enquanto solicitações `NOVA` exigem quantidade, motivo e ambiente.
- Antes de salvar, a interface relê o detalhe para confirmar o status atual; a RPC `ps_editar_solicitacao(bigint, jsonb, text)` bloqueia a linha e valida novamente o status, recusando edição se uma aprovação concorrente já tiver levado a solicitação para `ANALISADA`.
- A edição resolve novamente Entidade e Materiais pelo gateway somente leitura, mantém a auditoria local e não altera o Shared Kernel. Migration preparada: `supabase/migrations/20261211160000_ps_edicao_solicitacoes.sql`.

## Incremento: zoom da prova visual em destaque

- A galeria existente foi preservada, incluindo a legenda atual com Localizador e Material.
- A prova em destaque agora possui um botão `Zoom`; o botão só aparece quando há imagem disponível.
- O novo pop-up amplia a imagem e mostra Localizador, Material e Observação do Material, sem alterar o layout das miniaturas.

## Ajuste visual: labels opcionais inline

- Os marcadores `(opcional)` dos formulários foram agrupados com o título do campo e passaram a ocupar a mesma linha, evitando altura extra nos componentes.

## Incremento: observação do N1 na nova solicitação

- O cabeçalho do pop-up de nova solicitação passou a exibir uma textarea compacta para `observacao_n1`, posicionada abaixo de Entidade.
- O valor é normalizado no formulário e enviado à RPC `ps_criar_solicitacao` junto do cabeçalho; não houve alteração de schema.

## Incremento: timeline detalhada da solicitação

- A timeline resumida permanece no detalhe, com um botão `Detalhes`.
- O botão abre um pop-up com cada avanço registrado, exibindo estágio, ação, usuário, data/hora e observação.
- O pop-up detalhado exibe somente os estágios já percorridos; etapas futuras não aparecem como mensagens genéricas.
- A leitura detalhada passou a retornar `timeline`, derivada dos registros de `ps_auditoria` e dos perfis locais; nenhuma tabela nova foi criada.
- Foi preparada a migration `supabase/migrations/20261211140000_ps_timeline_detalhada_solicitacao.sql`, restrita ao Supabase próprio. Ela ainda depende de aplicação e revisão pelo responsável.

## Correção de regra: despacho após rejeição total

- Foi identificado que a RPC `ps_despachar_solicitacao` ainda exigia pelo menos um item com `quantidade_liberada > 0`.
- A regra correta é: toda decisão de APROV, positiva, parcial ou totalmente rejeitada (`quantidade_liberada = 0`), permanece `ANALISADA` e deve seguir `ANALISADA → DESPACHADA → FINALIZADA`.
- Foi criada a migration `supabase/migrations/20261211120000_ps_despacho_rejeicao_total.sql`, restrita ao Supabase próprio do Painel, removendo somente essa exigência da RPC e mantendo N2, auditoria e timestamps.
- A migration ainda precisa ser aplicada pelo responsável no projeto `yalowuzaeppcthxdvjgv`; nenhum banco remoto ou Shared Kernel foi alterado por esta etapa.

## Ajuste visual: ordem dos botões da execução de triagem

- No pop-up `Executar triagem`, `Enviar para análise` agora aparece antes de `Cancelar`.
- Nenhuma regra de validação, submissão ou cancelamento foi alterada.

## Ajuste visual: execução de triagem no cabeçalho do detalhe

- O botão `Executar triagem` foi movido para o cabeçalho do pop-up de detalhe, ao lado de `Fechar detalhe`.
- O bloco inferior de ações não exibe mais o campo de observação para a triagem.
- A observação permanece somente no pop-up de execução/complementação da triagem, evitando duplicidade de campos.
- A ação continua visível apenas quando o usuário N1 pode executar uma solicitação em status `TRIAGEM`.

## Ajuste visual: ação de liberação após os itens

- O componente de ações do detalhe foi movido para depois da tabela de itens.
- Para APROV liberando uma solicitação `NOVA`, os campos de quantidade liberada, justificativas, observação e o botão `Realizar liberação` aparecem após a listagem dos materiais.
- A mudança é apenas de ordem visual; as regras de permissão, os seletores `data-*` e a execução da RPC permanecem inalterados.

## Ajuste visual: formulário compacto de nova solicitação

- Removida do pop-up a label técnica `1 ou mais registros em ps_itens_solicitacao`.
- O bloco de cada item da nova solicitação foi compactado, com espaçamento e padding menores.
- Material ganhou duas colunas; os campos operacionais foram distribuídos em quatro colunas; `Prova visual` e `Observação do material` passaram a compartilhar a mesma linha em telas amplas.
- A observação foi reduzida para duas linhas iniciais e permanece redimensionável; os ajustes responsivos mantêm a leitura em duas ou uma coluna conforme a largura da tela.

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
- A criação de Solicitação completa fica disponível para perfis aprovados `N1` e `N2`; o perfil `APROV` usa o fluxo separado de Nova Triagem.
- O retorno da RPC é exibido na tela e a fila local é recarregada após o sucesso.

A Edge Function `catalog-gateway/index.ts` também passou a aceitar listagem de ativos com `search` e `limit`, além da resolução exata por `ids`/`codes`. A função publicada no Dashboard precisa ser atualizada com essa versão antes do teste do autocomplete.

Como Node.js/npm/Deno não estão instalados nesta máquina, a validação local foi estática (`git diff --check`). Executar a suíte `npm test` na outra máquina e fazer novo deploy da Edge Function antes do workflow do GitHub Pages.

## Incremento seguinte: perfis dos usuários de teste

No projeto autorizado `yalowuzaeppcthxdvjgv`, foram associados os perfis locais aos usuários já criados:

- `n1@gmap.com` → `N1` → `aprovado`;
- `n2@gmap.com` → `N2` → `aprovado`;
- `n3@gmap.com` → `N3` → `aprovado`;
- `aprov@gmap.com` → `APROV` → `aprovado`.

A operação foi executada no SQL Editor com o usuário MASTER responsável, atualizando somente `public.ps_perfis` e registrando cada decisão em `public.ps_perfis_log`. As senhas não foram registradas neste repositório nem no ai-memory.

## Incremento seguinte: botão superior de nova solicitação

Foi identificado que o botão `Nova solicitação` no cabeçalho de `docs/index.html` permanecia com `disabled` fixo e sem listener, mesmo quando o usuário estava aprovado.

Correção em `docs/app.mjs` e `docs/index.html`:

- o botão recebe `data-new-solicitation-trigger`;
- continua desabilitado enquanto login, perfil aprovado e catálogo não estiverem prontos;
- é habilitado para `N1`, `N2` e `APROV` quando o gateway carrega os catálogos;
- ao clicar, rola até o formulário e foca a busca de Entidade.

Esta correção ainda precisa ser commitada, publicada no GitHub Pages e testada com `n1@gmap.com`.

## Levantamento de requisitos pendentes para a primeira inserção

Auditoria realizada em 2026-12-04 no fluxo local de criação de Solicitações. O código de interface, validação, resolução pelo gateway e chamada da RPC já existe, mas a primeira inserção depende dos seguintes itens:

### Bloqueios imediatos

- Configurar o `docs/config.js` local com a URL e a chave `anon` do Supabase próprio de Solicitações e, principalmente, `catalogGatewayUrl` apontando para a Edge Function `catalog-gateway`. O arquivo `docs/config.example.js` deixa essa URL vazia; sem ela `catalogGateway` e `solicitacoesCreation` não são inicializados e o botão permanece desabilitado.
- Publicar/atualizar a Edge Function no projeto `yalowuzaeppcthxdvjgv` com o código que aceita listagem (`search`/`limit`) e resolução exata (`ids`/`codes`). O secret server-side deve existir exatamente como `CADASTROS_GMAP_READ_KEY`, com permissão de leitura nas views canônicas do `cadastros-gmap`.
- Confirmar que `v_entidades` e `v_materiais` respondem ao gateway com os campos usados pelo frontend (`id`, `nome`, `municipio`, `codigo`, `descricao`, `ativo`). O frontend só habilita a criação depois de carregar as duas listas.
- Confirmar que as migrations do domínio foram aplicadas em ordem no projeto autorizado, pelo menos até `20261201120000_ps_criar_solicitacao_transacional.sql`: tabelas locais, Auth/RBAC/auditoria e a RPC `ps_criar_solicitacao(jsonb)`. A RPC precisa estar concedida a `authenticated`.
- Usar servidor HTTP local para testar a aplicação; abrir `docs/index.html` diretamente como `file://` não é um teste válido para módulos ES e chamadas ao gateway.

### Lacunas de produção, sem impedir necessariamente o primeiro teste

- A RPC local valida o papel e o payload, mas não consulta o cadastro canônico. A validação de Entidade/Material hoje ocorre no frontend antes da RPC; é necessário definir uma garantia server-side adicional antes de considerar a gravação pronta para produção.
- O formulário atual cria somente um item por solicitação; a especificação prevê criação com múltiplos itens.
- O modelo atual não persiste snapshots completos da Entidade nem implementa fotos/Storage.
- A RPC ainda não recebe `operation_key`/idempotência para impedir duplicação em repetição de chamadas.
- O histórico operacional detalhado por eventos (`ps_eventos`) e a compatibilidade do papel local com o perfil-base corporativo ainda não estão implementados.

### Validação desta auditoria

- Os testes automatizados foram acionados com `npm.cmd test`, mas o ambiente Windows bloqueou a criação dos processos do test runner com `spawn EPERM`; portanto o resultado não comprova aprovação nem reprovação das regras.
- Existem alterações locais ainda não commitadas em `docs/app.mjs`, `docs/index.html` e neste arquivo staged. `package-lock.json` também está modificado e deve ser revisado separadamente.

Ordem recomendada: configurar `docs/config.js` → testar o gateway autenticado → confirmar migrations/RPC no Supabase próprio → testar preenchimento dos dropdowns/autocomplete → executar a inserção com N1 → registrar o retorno da RPC e só então publicar o frontend.

## Diagnóstico adicional: `Failed to fetch` no teste local

O teste local foi executado em `http://localhost:8080`, mas a lista de origens permitidas da Edge Function não incluía `localhost:8080` nem `127.0.0.1:8080`. Assim, o navegador bloqueava a resposta por CORS e o frontend exibia apenas `Failed to fetch`, ocultando o erro HTTP real (atualmente `503` por ausência de secret personalizado).

Correção local preparada em `supabase/functions/catalog-gateway/index.ts`: inclusão das duas origens HTTP na allowlist de CORS. A função precisa ser republicada depois dessa alteração. O secret `CADASTROS_GMAP_READ_KEY` ainda precisa ser cadastrado no projeto `yalowuzaeppcthxdvjgv`.

## Diagnóstico do `Erro interno do gateway` com N1

Após o cadastro do secret e a republicação, os logs da Edge Function mostraram `401` no acesso do gateway às views `v_entidades` e `v_materiais` do Shared Kernel. A função convertia essa resposta em HTTP `500` (`Erro interno do gateway`).

Correção local preparada: as chamadas REST ao Shared Kernel passam a enviar `apikey` e `Authorization: Bearer <chave>` em conjunto, como o cliente Supabase faz. O valor de `CADASTROS_GMAP_READ_KEY` deve ser uma chave válida do projeto `lqcociwpsuzgfebhkyzf` (`cadastros-gmap`) com leitura autorizada nas views, nunca a chave do projeto `yalowuzaeppcthxdvjgv`. Republicar a Edge Function e repetir o teste com `n1@gmap.com`.

## Validação manual com usuário N1

No teste em `http://localhost:8080`, o login com `n1@gmap.com` foi autenticado com sucesso e o painel exibiu `N1 · aprovado`. O gateway permaneceu em `Erro interno do gateway`, mantendo `Nova solicitação` desabilitado. A evidência confirma que Auth/RBAC local funcionam; falta republicar a versão da Edge Function com o header `Authorization` e validar a chave/read access do Shared Kernel.

## Diagnóstico ponta a ponta: bloqueio atual no Shared Kernel

Investigação manual realizada em 2026-12-04 nos dois projetos Supabase, sem alterar o `cadastros-gmap`:

- No projeto `lqcociwpsuzgfebhkyzf`, a auditoria somente leitura confirmou `has_schema_privilege('anon', 'public', 'USAGE') = true`, `has_table_privilege('anon', 'public.v_entidades', 'SELECT') = true` e o mesmo para `v_materiais`. O retorno “Success. No rows returned” do `GRANT` é normal.
- As views `public.v_entidades` e `public.v_materiais` estão configuradas com `security_invoker=true`. Elas dependem, respectivamente, das tabelas `entidades`, `tipologias`, `municipios`, `gres`, `territorios`, `zonas` e `materiais`, `classes_material`.
- A auditoria das tabelas-base confirmou `anon_select=false` em todas, RLS ativo e políticas de leitura existentes apenas para `{authenticated}`. Portanto, conceder SELECT somente nas views não permite que o papel `anon` atravesse essas views invoker; esse é o bloqueio efetivo.
- No projeto `yalowuzaeppcthxdvjgv`, o código publicado de `catalog-gateway` foi conferido visualmente e já envia `apikey` e `Authorization: Bearer <CADASTROS_GMAP_READ_KEY>` nas duas consultas REST. Os logs posteriores continuam registrando HTTP 500 para `/entities` e `/materials`, coerente com a falha ao consultar as views-base.
- O teste local com `n1@gmap.com` confirma login, perfil `N1 · aprovado` e CORS funcionando. O painel mostra “Gateway conectado”, mas `Nova solicitação` continua disabled porque a criação só é liberada após as duas listas do gateway concluírem; o texto de status é prematuro, pois indica que o objeto gateway existe antes de confirmar a carga das listas.

### Ação pendente de autorização

Para concluir sem expor as tabelas-base, o responsável precisa autorizar uma mudança no `cadastros-gmap`. A opção de menor superfície é ajustar as duas views de contrato para não serem invoker (`security_invoker=false`, comportamento padrão de view) e manter SELECT apenas nas views. Alternativas são uma RPC SECURITY DEFINER dedicada ou políticas/SELECT para `anon` nas tabelas-base, que ampliam a superfície e não são recomendadas. Nenhuma dessas alterações foi executada.

## Inventário de consumidores do `cadastros-gmap`

Verificação somente leitura realizada em 2026-12-04:

- A organização GitHub `gmap-seduc-pi` possui seis repositórios: `painel-solicitacao-materiais` (público), `painel-os-climatizacao` (público), `kanban-gmap` (público), `cadastros-gmap` (público), `portal-links-gmap` (público) e `manualgmap` (privado).
- A busca de código da organização não encontrou referências a `lqcociwpsuzgfebhkyzf`, `cadastros-gmap`, `v_entidades` ou `v_materiais` nos repositórios pesquisáveis. A busca por `supabase.co` retornou quatro arquivos do `painel-os-climatizacao`, mas eles apontam para outro projeto Supabase (`kwxdctyrxfkpgmkigrao`) ou usam placeholders; não são consumidores identificados do Shared Kernel.
- Nos logs do projeto `lqcociwpsuzgfebhkyzf`, no intervalo recente, as requisições às views foram repetidas chamadas `GET /rest/v1/v_entidades` e `GET /rest/v1/v_materiais`, todas com HTTP 401 e erros PostgreSQL 42501. O padrão coincide com os testes do gateway deste painel; os logs não expõem nome do repositório/aplicação consumidor.

Conclusão: não há evidência, nos repositórios acessíveis e nos logs recentes, de outro projeto consumindo atualmente as views do `cadastros-gmap`. Isso não prova inexistência de consumidores privados, externos ou sem código publicado. Antes de alterar as views, deve-se confirmar com os responsáveis de eventuais clientes fora da organização.

## Autorização recebida, execução bloqueada pelo guardrail

Em 2026-12-04, Felipe autorizou a alteração das views do `cadastros-gmap` para destravar o gateway. O `AGENTS.md` deste repositório determina que o agente não execute exceções nem aplique mudanças no Shared Kernel, mesmo após autorização; portanto nenhuma alteração remota foi realizada.

SQL preparado para execução manual pelo responsável do `cadastros-gmap`, após revisão do impacto:

```sql
alter view public.v_entidades set (security_invoker = false);
alter view public.v_materiais set (security_invoker = false);
```

Após a execução, validar o gateway e registrar a evidência. Se o comportamento padrão de view não for aceito pelo responsável, a alternativa deve ser uma RPC `SECURITY DEFINER` dedicada, sem ampliar SELECT nas tabelas-base.

## Validação após ajuste das views

Em 2026-12-04, o responsável executou o SQL no projeto `lqcociwpsuzgfebhkyzf`. A consulta de confirmação retornou:

- `v_entidades` → `security_invoker=false`;
- `v_materiais` → `security_invoker=false`.

Teste manual em `http://localhost:8080` com `n1@gmap.com`:

- login autenticado e perfil `N1 · aprovado`;
- gateway conectado;
- botão `Nova solicitação` ativo;
- campos de Entidade e Material disponíveis para seleção/autocomplete.

O bloqueio de leitura do Shared Kernel foi resolvido. Ainda não foi submetida uma gravação de solicitação; o próximo teste deve preencher os campos obrigatórios e validar a persistência nas tabelas próprias `ps_solicitacoes` e `ps_itens_solicitacao`.

## Incremento: nova solicitação com cabeçalho e itens

Em 2026-12-04, o componente `aria-labelledby="new-solicitation-title"` foi reorganizado para refletir o modelo relacional da solicitação:

- O cabeçalho registra uma linha em `ps_solicitacoes`, contendo Entidade e Origem do localizador.
- A seção de itens começa com um item e o botão `Adicionar Item` cria novos conjuntos independentes de Material, Quantidade solicitada, Prioridade, Motivo da Solicitação, Ambiente, Valor do localizador, Observação do material e Prova visual.
- Cada item é validado e enviado como uma linha em `ps_itens_solicitacao`; o usuário pode remover itens, mantendo sempre pelo menos um.
- O componente deixou de manter um formulário legado oculto, evitando seletores e campos duplicados.
- A especificação v1.2, o validador local, a RPC e os testes foram alinhados ao contrato cabeçalho + N itens.

### Schema e implantação

- Foram preparados `supabase/migrations/20261204130000_ps_cabecalho_itens_solicitacao.sql` e `20261204131000_ps_criar_solicitacao_cabecalho_itens.sql` somente para `yalowuzaeppcthxdvjgv`.
- O schema move Motivo e Ambiente para `ps_itens_solicitacao`, cria `localizador_origem` em `ps_solicitacoes` e `localizador_valor` em cada item; nenhum arquivo altera `cadastros-gmap`.
- A migration interrompe se já houver dados nativos, para impedir conversão destrutiva implícita. A aplicação remota ainda depende de revisão e execução pelo responsável.
- A Prova visual está presente no layout, mas o envio é bloqueado enquanto o Storage de anexos não estiver integrado; não são persistidas referências fictícias.

### Validação

- `node --check` passou em `docs/app.mjs`, `docs/solicitacao-form.mjs` e `docs/solicitacoes-creation.mjs`.
- A validação direta de um payload com dois itens passou.
- O test runner automatizado continua bloqueado pelo ambiente Windows com `spawn EPERM`; isso não foi tratado como aprovação dos testes.

## Diagnóstico: bloqueio ao anexar prova visual

Quando um arquivo é selecionado no campo `Prova visual`, o frontend interrompe a gravação com uma mensagem explícita porque ainda não existe bucket/policy de Storage de Solicitações autorizado. A prova visual permanece opcional: sem arquivo selecionado, `provas_visuais=[]` e a solicitação pode ser criada. Nenhum Storage foi alterado remotamente.

## Incremento: integração inicial do Storage de provas visuais

- Foi criado o adapter `docs/solicitacoes-storage.mjs`, que envia imagens JPG, PNG ou WebP para o bucket privado `ps-provas`, com limite de 5 MiB por arquivo.
- Os caminhos seguem `solicitacoes/{user_id}/{solicitacao_id}/{item_id}/...`; o JSONB `provas_visuais` armazena somente bucket, caminho e metadados do arquivo.
- O frontend gera UUIDs da solicitação e dos itens, faz upload antes da RPC e remove os objetos se a persistência transacional falhar.
- A migration `supabase/migrations/20261209100000_ps_storage_provas_visuais.sql` cria o bucket privado e policies de upload/leitura/remoção para usuários aprovados, somente no projeto `yalowuzaeppcthxdvjgv`.
- A migration `supabase/migrations/20261209101000_ps_criar_solicitacao_ids_storage.sql` atualiza a RPC local para preservar os IDs client-side e validar referências de prova visual.
- As migrations ainda precisam ser aplicadas no Supabase próprio antes do teste com anexos; nenhuma alteração foi feita no Shared Kernel.

## Diagnóstico: RPC remota ainda está no contrato antigo

Ao tentar abrir uma solicitação em 2026-12-04, o frontend recebeu `motivo_solicitacao e ambiente são obrigatórios.`. Essa mensagem existe na migration antiga `20261201120000_ps_criar_solicitacao_transacional.sql` e confirma que a função `public.ps_criar_solicitacao(jsonb)` ainda publicada no Supabase `yalowuzaeppcthxdvjgv` espera Motivo e Ambiente no cabeçalho.

O contrato atual do frontend envia esses campos dentro de cada item. É necessário aplicar primeiro `20261204130000_ps_cabecalho_itens_solicitacao.sql` e depois `20261204131000_ps_criar_solicitacao_cabecalho_itens.sql` no projeto próprio de Solicitações. Não aplicar em `cadastros-gmap`; as migrations abortam se já existirem dados nativos para evitar conversão destrutiva implícita.

## Incremento: fechamento do formulário após criação

Após a criação bem-sucedida e a atualização da lista, o painel de Nova solicitação é fechado automaticamente, os campos são limpos e o foco retorna ao botão `Nova solicitação`. O botão permanece disponível para uma nova abertura.

O painel também permanece oculto no carregamento e após a autenticação; ele só fica visível quando o usuário clica em `Nova solicitação`.

Foi incluído o botão `Cancelar`, que fecha o formulário sem persistir dados, limpa os campos e retorna o foco ao botão de abertura.

## Ajuste visual: simplificação do formulário

Removidos do componente de Nova solicitação o texto explicativo sobre validação no gateway e o rótulo técnico `1 registro em ps_solicitacoes`. Nenhuma regra funcional foi alterada.

## Controle de visibilidade por perfil

As seções `Integração em validação`, `Shared Kernel` e `Próximo incremento` passaram a ser exclusivas de usuários `MASTER` com situação `aprovado`. Elas iniciam ocultas, permanecem ocultas para os demais perfis e são ocultadas novamente no logout.

Correção complementar: a regra CSS `.notice { display: flex; }` sobrescrevia o atributo HTML `hidden`. Foi adicionada a regra global `[hidden] { display: none !important; }` para garantir a ocultação efetiva das seções restritas e dos demais controles ocultáveis.

Removida a tag visual `environment-badge` do cabeçalho do painel.

## Incremento: contadores do fluxo de solicitações

- Os cards da visão geral agora exibem os cinco status do domínio: `TRIAGEM`, `NOVA`, `ANALISADA`, `DESPACHADA` e `FINALIZADA`.
- As contagens são calculadas a partir dos registros retornados para a conta autenticada, incluindo a fila de trabalho aplicável a APROV, N2 e N3.
- Os contadores são zerados ao limpar a lista de solicitações, inclusive no logout.
- A grade visual foi ajustada para acomodar os cinco cards em telas largas, preservando os breakpoints responsivos existentes.

## Incremento: visibilidade global das solicitações

- A lista e os contadores agora usam a RPC local `ps_todas_solicitacoes`, disponível para qualquer usuário local aprovado, com paginação automática até carregar todos os registros.
- O detalhe usa `ps_detalhe_solicitacao`, também com leitura global para usuários aprovados.
- A visibilidade foi separada da autorização: aprovação, despacho e finalização continuam aparecendo somente quando a Role e o status da solicitação permitem, e continuam protegidas pelas RPCs de negócio.
- Migration pendente de aplicação no Supabase próprio: `supabase/migrations/20261207120000_ps_leitura_global_solicitacoes.sql`.

## Diagnóstico: lista sem solicitações após leitura global

- A interface estava chamando `ps_todas_solicitacoes`, mas, se a migration ainda não tivesse sido aplicada remotamente, `loadLocalProfile()` abortava e deixava a área em “Carregando…”, sem exibir a causa.
- O carregamento agora captura o erro da RPC, limpa os contadores e mostra a mensagem retornada pelo Supabase no próprio bloco de solicitações.
- A correção definitiva continua sendo aplicar a migration global no projeto `yalowuzaeppcthxdvjgv` antes de validar a listagem entre Roles.

## Incremento: paginação e filtros das solicitações

- A lista passou a usar a RPC local `ps_pesquisar_solicitacoes`, com página de 10 registros, total filtrado e navegação anterior/próxima.
- Foram adicionados filtros por código da solicitação e status, executados no banco próprio.
- O filtro Nome/INEP resolve entidades pelo gateway canônico e filtra pelos IDs `entidade_ref`, sem criar cópia ou alterar o Shared Kernel.
- Os contadores continuam globais por status, independentes da página ou filtro atual.
- O gateway passou a pesquisar entidades por `nome` ou `inep` e materiais por `descricao` ou `codigo`.
- Migration pendente de aplicação no Supabase próprio: `supabase/migrations/20261207140000_ps_pesquisa_solicitacoes.sql`.

## Incremento: filtro por material

- Adicionado o campo Material aos filtros da listagem.
- Código ou descrição são resolvidos pelo gateway canônico; a consulta local filtra solicitações que possuem ao menos um item com o material resolvido.
- A paginação permanece por solicitação, sem repetir uma solicitação que contenha vários itens correspondentes.
- Migration pendente de aplicação no Supabase próprio: `supabase/migrations/20261207150000_ps_filtro_material_solicitacoes.sql`.

## Ajuste visual: paginação após a listagem

- O bloco `.pagination-controls` foi movido para abaixo da tabela de solicitações, após a listagem, mantendo os filtros no topo.

## Incremento: reorganização da listagem, detalhe e timeline

- A listagem agora exibe código da solicitação, Nome/INEP da entidade, status, origem do localizador e data de criação; a entidade é resolvida pelo gateway canônico somente leitura.
- O detalhe substitui o código bruto da entidade pelo Nome/INEP e mantém código, status e origem do localizador no cabeçalho.
- Os materiais do detalhe são exibidos por descrição, resolvidos pelo gateway canônico, sem expor o código do cadastro; quando a resolução não está disponível, a interface informa `Cadastro não resolvido`.
- Os itens do detalhe foram reorganizados para: descrição do material, prioridade, motivo, ambiente, localizador, quantidade solicitada e quantidade liberada.
- Foi adicionada uma timeline visual derivada dos timestamps e status já existentes em `ps_solicitacoes` (`criado_em`, `aprovado_em`, `executado_em`, `finalizado_em`); não houve alteração de schema nem escrita no Shared Kernel.

## Incremento: filtro por localizador

- Adicionado o campo Localizador à filtragem da listagem.
- A RPC local `ps_pesquisar_solicitacoes_com_material_localizador` verifica `localizador_valor` em qualquer item da solicitação, com busca parcial e sem duplicar registros.
- O incremento altera somente o domínio próprio de Solicitações; a migration `supabase/migrations/20261207160000_ps_filtro_localizador_solicitacoes.sql` ainda precisa ser aplicada no projeto `yalowuzaeppcthxdvjgv`.

## Ajuste: localizadores visíveis na listagem

- A listagem passou a exibir uma coluna `Localizadores` com os valores distintos de todos os itens da solicitação.
- A RPC retorna essa lista agregada junto com cada registro, evitando chamadas individuais ao detalhe.

## Ajuste: uso do campo canônico `nome_inep`

- O `catalog-gateway` passou a retornar `v_entidades.nome_inep`.
- A listagem e o detalhe exibem diretamente `nome_inep`, sem concatenar `nome` e `inep`.
- O autocomplete/dropdown de Entidade da Nova Solicitação usa `nome_inep` como valor visível e mantém apenas o `id` no campo oculto de referência.

## Ajuste visual: detalhe e timeline vertical

- Os campos do cabeçalho do detalhe passaram a ser agrupados em cartões individuais, evitando o desalinhamento entre `dt` e `dd`.
- A timeline permanece vertical, com etapas concluídas, etapa atual e etapas pendentes em uma trilha de pontos.
- A tabela de itens recebeu largura mínima própria para manter a leitura dos campos longos sem alterar o contrato de dados.

## Ajuste visual: visão geral lado a lado

- O `detail-grid` e a timeline agora ficam lado a lado em uma área de visão geral do detalhe.
- Em larguras menores, os blocos voltam a ficar empilhados e a timeline preserva o eixo vertical.

## Ajuste visual: remoção de labels técnicas

- Removido o texto explicativo sobre visibilidade por usuário e Role da listagem.
- Removida a mensagem de sucesso técnica `Detalhe carregado pela RPC protegida.`.
- O feedback da listagem foi movido para o canto inferior esquerdo, ao lado dos controles de paginação.

## Ajuste visual: tabela de itens sem rolagem lateral

- A tabela de itens do detalhe passou a ocupar 100% da largura disponível, com layout fixo e quebra de conteúdo nas células.
- Removida a largura mínima que provocava rolagem lateral no `table-wrap` dos materiais.

## Ajuste visual: estados de carregamento com skeleton

- A abertura de Nova Solicitação exibe um skeleton breve antes de revelar o formulário.
- A abertura do detalhe exibe skeleton nos campos, timeline e itens enquanto a RPC e o gateway carregam os dados.
- A atualização da listagem após inserir uma solicitação exibe linhas skeleton e bloqueia filtros/paginação durante o carregamento.
- Os estados usam `aria-busy` e respeitam `prefers-reduced-motion`.

## Ajuste visual: formulários em modal

- Nova Solicitação e Detalhe passaram a usar elementos nativos `<dialog>` com overlay, foco modal e fechamento por Escape.
- O conteúdo e os skeletons existentes foram preservados dentro dos pop-ups, com tamanhos responsivos e rolagem interna quando necessário.

## Incremento: galeria de provas visuais no detalhe

- O detalhe agora possui uma seção de galeria condicional: ela só aparece quando algum item possui pelo menos uma prova visual.
- A visão geral usa a proporção 40% cabeçalho, 20% timeline e 40% galeria em telas largas.
- A primeira prova fica em destaque; as demais aparecem como miniaturas com navegação anterior/próxima.
- Cada imagem recebe a legenda `Localizador X * Material Y`.
- As imagens são carregadas por URLs assinadas temporárias do bucket privado `ps-provas`; a migration `20261209110000_ps_storage_leitura_provas.sql` atualiza a policy para leitura autorizada por usuários aprovados.
- O skeleton do detalhe limpa a galeria anterior durante a troca de solicitação; o teste do adapter cobre a criação de URL assinada.

## Incremento: regra de localizador entre solicitações

- Itens diferentes da mesma solicitação podem referenciar o mesmo par `(localizador_origem, localizador_valor)`.
- Uma nova solicitação é bloqueada quando algum item reutiliza esse par em uma solicitação já existente.
- A regra é aplicada na RPC transacional `ps_criar_solicitacao`, com lock transacional por chave para evitar colisões concorrentes.
- A migration `supabase/migrations/20261209120000_ps_regra_localizador_unico_entre_solicitacoes.sql` atua somente no Supabase próprio de Solicitações; a documentação e o normalizador local foram alinhados.

## Ajuste visual: galeria condicional e skeleton

- Sem provas visuais, o detalhe usa somente as colunas de cabeçalho e timeline; a coluna reservada à galeria deixa de existir no grid.
- Durante o carregamento do detalhe, a galeria exibe skeleton próprio e ocupa temporariamente a terceira coluna; após a resposta, ela é exibida somente quando houver provas.

## Ajuste: vocabulários do formulário de nova solicitação

- A opção `Furto` foi substituída por `Extravio/Furto` no motivo por item.
- A origem `DELIBERACAO` foi removida do cabeçalho; registros legados desse valor devem ser tratados como `GMAP`.
- O validador, o domínio legado, a especificação v1.2 e os testes foram alinhados.
- Foi preparada a migration `supabase/migrations/20261210100000_ps_ajuste_vocabularios_solicitacao.sql`, restrita ao Supabase próprio de Solicitações, para converter valores existentes e atualizar as constraints. Ela ainda depende de revisão e aplicação pelo responsável.

## Ajuste visual: ações no cabeçalho de Nova Solicitação

- Removida a label técnica `Gateway canônico · gravação protegida`.
- Os botões `Cancelar` e `Abrir solicitação` foram movidos para a direita do cabeçalho do pop-up; o formulário continua sendo submetido pelo botão externo associado ao formulário por `form`.

## Diagnóstico: recarregamento visual repetido

- A causa identificada foi o listener global `onAuthStateChange` chamando `renderSession()` também para renovações silenciosas de token e eventos repetidos do mesmo usuário.
- O listener agora ignora `TOKEN_REFRESHED` e sessões cujo `user_id` já está renderizado, evitando reiniciar skeleton, listagem e catálogos sem uma mudança real de sessão.

## Auditoria de casos de uso: fluxo de Solicitações

- Criar Solicitação completa: na auditoria inicial, a RPC atendia N1/N2, mas o frontend ainda incluía APROV na habilitação do botão de Nova Solicitação; a implementação subsequente separou Nova Solicitação de Nova Triagem.
- Aprovar/Rejeitar: APROV e `NOVA` estão protegidos no frontend e na RPC. A implementação inicial finalizava rejeição total; a migration posterior corrigiu o fluxo para `NOVA → ANALISADA` em qualquer decisão.
- Despachar: N2 e status `ANALISADA` estão protegidos no frontend/RPC; a transição implementada é `ANALISADA → DESPACHADA` e aceita inclusive rejeição total, sem item com quantidade liberada positiva.
- Finalizar: N3 e status `DESPACHADA` estão protegidos no frontend/RPC; a transição implementada é `DESPACHADA → FINALIZADA`.
- Buscar/consultar: a leitura global e o detalhe estão liberados para usuários aprovados, sem restringir a autoria da solicitação.
- Criar Triagem/Completar Triagem: na auditoria inicial ainda não existiam componente próprio, adapter ou RPC de complementação; a implementação posterior adicionou o fluxo `TRIAGEM → NOVA` por N1.
- Regra confirmada posteriormente: mesmo a rejeição total permanece em `ANALISADA`; não há finalização automática na etapa de APROV.

## Decisão confirmada: liberação sempre produz ANALISADA

- APROV realiza a liberação dos itens; o botão passou a se chamar `Realizar liberação`.
- Liberação positiva, parcial ou rejeição total sempre fazem `NOVA → ANALISADA`.
- N2 é o único responsável por `ANALISADA → DESPACHADA`; N3 é o único responsável por `DESPACHADA → FINALIZADA`.
- A migration `20261210110000_ps_liberacao_sempre_analisada.sql` remove a finalização automática por rejeição total.

## Incremento: fluxo de Triagem

- APROV vê `Nova triagem`; N1/N2 não veem essa ação. A ação `Nova solicitação` completa ficou restrita a N1/N2.
- A triagem registra a entidade e um ou mais materiais conhecidos, sem exigir inicialmente quantidade, prioridade, motivo, ambiente, localizador ou prova visual.
- N1 vê `Executar triagem` somente no detalhe de solicitações `TRIAGEM`; o formulário completa os itens e envia para `NOVA`, com provas visuais opcionais.
- Foram adicionados os adapters `docs/solicitacoes-triage.mjs`, as RPCs `ps_criar_triagem`/`ps_completar_triagem` e a migration `supabase/migrations/20261210120000_ps_triagem_solicitacoes.sql`.

## Correção: ações permaneciam desabilitadas após avanço

- Após uma ação de APROV, N2 ou N3, o detalhe era renderizado novamente, mas os botões mantinham `disabled=true` porque somente o atributo `hidden` era recalculado.
- O render do detalhe agora restaura `disabled=false` para a ação vigente; o botão volta a funcionar sem exigir atualização da página.

## Operação: higienização do ambiente de teste (2026-12-10)

- Após confirmação do responsável, foram excluídos 8 registros de `public.ps_itens_solicitacao` e 6 registros de `public.ps_solicitacoes`, nessa ordem para respeitar a dependência entre itens e solicitações.
- Foi excluído o arquivo de prova visual existente no bucket `ps-provas/solicitacoes`; a raiz do bucket foi verificada sem arquivos.
- `ps_auditoria`, perfis, acessos, autenticação, schema e o Shared Kernel não foram alterados.
- O responsável informou que as migrations locais não commitadas já haviam sido aplicadas antes da higienização remota.

## Incremento: ID incremental e identificação legada

- Como o ambiente de testes estava sem registros, `ps_solicitacoes.id` será convertido de UUID para `BIGINT` incremental por sequence; `ps_itens_solicitacao.solicitacao_id` acompanhará a alteração.
- `ps_solicitacoes.legado_id` será convertido para `TEXT` e os valores legados serão gravados como `#<ID antigo>`.
- O filtro de código consultará tanto `ps_solicitacoes.id` quanto `ps_solicitacoes.legado_id`.
- A criação passa a receber o ID da sequence depois da inserção; provas visuais são carregadas em seguida e vinculadas pela nova RPC `ps_anexar_provas_solicitacao`.
- Migration pendente de aplicação somente no Supabase próprio: `supabase/migrations/20261210130000_ps_id_incremental_legado.sql`.
- Se a criação retornar UUID antes da aplicação da migration, o frontend interrompe o fluxo com mensagem orientando a aplicação da migration, evitando iniciar o upload com contrato incompatível.
- A primeira execução da migration falhou ao tentar conceder `EXECUTE` para `ps_aprovar_solicitacao(bigint, jsonb, text)` antes de a função ter sido recriada. A conversão das RPCs foi corrigida para criar a nova assinatura via `regexp_replace` antes de remover a assinatura UUID.
- A segunda execução confirmou que a filtragem por assinatura também era frágil; a migration agora identifica o primeiro argumento por `pg_proc.proargtypes[0]`, cria e verifica a assinatura `BIGINT` antes de remover a antiga.

## Operação: vinculação do usuário de teste N2 (2026-12-14)

- A conta `n22@gmap.com` foi criada pelo responsável no Auth do Supabase próprio de Solicitações.
- Foi inserido o perfil correspondente em `public.ps_perfis`, com `nome = Usuário de teste N2`, `perfil = N2` e `situacao = aprovado`.
- O registro foi associado ao UUID de Auth `c5e6af00-f2db-46d4-b484-5847c766fd61`; nenhum projeto compartilhado foi alterado.

## Correcao: exportacao do BI em PDF (2026-12-14)

- A exportacao do BI abre um relatorio pronto para impressao e salvamento como PDF pelo navegador.
- A janela era aberta com `noopener,noreferrer`, o que impedia o frontend de escrever o HTML do relatorio e deixava a nova aba em branco.
- A abertura foi ajustada para manter a referencia da nova janela, permitindo renderizar o relatorio e acionar a impressao.

## Ajuste visual: controles do BI (2026-12-14)

- `Aplicar filtros` e `Limpar` foram movidos para o cabeçalho da seção, antes de `Exportar BI em PDF`.
- O formulário de filtros permanece funcional por associação explícita ao botão de submissão.
- Foi adicionado espaçamento inferior entre o cartão de BI e a seção `Visão geral`.

## Ajuste de navegação: BI em pop-up (2026-12-15)

- A seção de BI passou a ser um `dialog` de relatórios, aberto pelo botão `Relatórios`.
- O botão aparece somente para perfis APROV e MASTER aprovados e fica à esquerda de `Nova Ação`.
- Filtros, gráficos, exportação e fechamento permanecem dentro do pop-up.

## Ajuste visual: compactação do BI (2026-12-15)

- O pop-up de relatórios teve seus espaçamentos, alturas dos filtros, cartões KPI e painéis reduzidos para aproveitar melhor a área vertical.
- O conteúdo, os filtros e as permissões permaneceram inalterados.

## Incremento: gráficos na exportação do BI (2026-12-15)

- O relatório de BI passou a gerar gráficos próprios para impressão: donut de distribuição por status e barras para materiais solicitados, materiais liberados e entidades solicitantes.
- KPIs, idade média por status e tempos médios do fluxo continuam disponíveis como informações tabulares de apoio.
- Os gráficos são HTML/CSS no relatório, preservando nitidez e evitando captura rasterizada da tela.

## Ajuste: filtros identificados no PDF do BI (2026-12-15)

- O subtítulo do relatório passou a ser `Filtro de Período`.
- Status, GRE, Tipologia e Município selecionados são exibidos como tags logo abaixo do período.

## Ajuste de carregamento: ações do cabeçalho (2026-12-15)

- A área `page-heading-actions` agora exibe skeletons enquanto perfil, permissões, catálogos e filtros do BI são carregados.
- Os botões `Relatórios` e `Nova Ação` só ficam disponíveis após a conclusão desse carregamento; o estado vale para todos os perfis.
- Isso impede abrir Relatórios antes da renderização dos filtros de catálogo e das ações disponíveis.

## Incremento de UX/UI: hierarquia e confirmação de ações (2026-12-28)

- A convenção visual passou a separar botões principais azuis, auxiliares em azul-claro, confirmações em verde e rejeições/cancelamentos em vermelho.
- Ações que alteram dados agora solicitam confirmação dinâmica antes da persistência, incluindo abertura, edição, liberação, despacho, finalização, triagem, delegação e administração de perfis.
- Cancelamentos de formulários com dados de operação solicitam confirmação de descarte; fechamentos sem alteração pendente continuam diretos.
- O modal de confirmação é reutilizável e aplica-se a qualquer Role autorizada para a ação.

## Ajuste de nomenclatura: timeline (2026-12-15)

- O estágio `ANALISADA` passou a ser exibido como `Analisada` no detalhe da solicitação, substituindo `Em análise`.
