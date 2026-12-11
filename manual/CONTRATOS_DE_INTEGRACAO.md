# Contratos de integração — cadastros-gmap

Este documento registra o diagnóstico do contrato entre o Painel de Solicitações e o Shared Kernel de cadastros da GMAP.

## Estado do diagnóstico

## Edição protegida de TRIAGEM e NOVA

- O detalhe oferece edição a qualquer usuário aprovado, independentemente da Role, quando o status ainda é `TRIAGEM` ou `NOVA`.
- A interface relê o detalhe antes do envio e a RPC local `ps_editar_solicitacao(bigint, jsonb, text)` usa bloqueio de linha e status esperado para impedir edição após aprovação concorrente.
- A edição permanece no domínio próprio de Solicitações, resolve Entidades e Materiais pelo gateway somente leitura e registra a alteração em `ps_auditoria`; não há mudança no Shared Kernel.
- A migration correspondente é `supabase/migrations/20261211160000_ps_edicao_solicitacoes.sql` e ainda depende de aplicação no Supabase autorizado.

## Timeline detalhada no detalhe da solicitação

- O detalhe resumido mantém a timeline vertical com os estágios do fluxo.
- O botão `Detalhes` abre um pop-up separado com cada evento registrado, incluindo ação, usuário resolvido pelo perfil local, data/hora e observação do avanço.
- A RPC `ps_detalhe_solicitacao(bigint)` passa a retornar `timeline`, derivada de `ps_auditoria`; não foi criada tabela nova nem alterado o Shared Kernel.
- A migration responsável é `supabase/migrations/20261211140000_ps_timeline_detalhada_solicitacao.sql` e deve ser aplicada somente no Supabase próprio do Painel.

| Área | Estado | Evidência atual |
|---|---|---|
| Shared Kernel | Confirmado | Repositório [`cadastros-gmap`](https://github.com/gmap-seduc-pi/cadastros-gmap), Supabase `lqcociwpsuzgfebhkyzf` (`https://lqcociwpsuzgfebhkyzf.supabase.co`). |
| Auth do Painel de Solicitações | Em implementação | O login e `auth.users` serão próprios do projeto `yalowuzaeppcthxdvjgv`; não compartilhar identidade com o Shared Kernel. |
| Entidades canônicas | Confirmado | `public.v_entidades` expõe `id TEXT`, `nome_inep`, `nome`, `inep`, `municipio`, `gre_rotulo`, `tipologia`, `eh_escola`, `zona`, `endereco` e `ativo`. |
| Materiais canônicos | Confirmado | `public.v_materiais` expõe `codigo TEXT`, `descricao`, `classe`, `tipo_controle` e `ativo`. |
| Usuários do Shared Kernel | Fora do contrato | Usuários, perfis e autenticação do `cadastros-gmap` não são identidade do Painel de Solicitações. |
| Fonte de autorização N1/N2/N3 | Próximo slice | Será definida na estrutura local do Painel de Solicitações; não dependerá de `public.perfis` do Shared Kernel. |
| RLS e policies | Confirmado | Todas as tabelas públicas existentes consultadas têm RLS habilitada; policies do O.S. permanecem intocadas. |
| Catálogo de materiais | Confirmado | O catálogo canônico é `public.v_materiais` do `cadastros-gmap`; `public.contrato_itens` não deve ser reutilizada. |
| Storage | Em integração | Provas visuais usarão o bucket privado `ps-provas` no Supabase próprio de Solicitações; o bucket `os-assinadas` do Painel O.S. não será reutilizado. |

O fato de o Shared Kernel estar identificado não autoriza migrations remotas, alteração dos cadastros canônicos ou uso de `public.contrato_itens` como catálogo de materiais.

## Guardrail de escrita

Os agentes deste repositório têm autorização de escrita somente para o domínio de Solicitações, no projeto Supabase `yalowuzaeppcthxdvjgv` (`https://yalowuzaeppcthxdvjgv.supabase.co`):

- `public.ps_solicitacoes`;
- `public.ps_itens_solicitacao`.

O domínio de O.S. e o Shared Kernel `cadastros-gmap` permanecem somente leitura para agentes. A autorização de escrita não se estende ao projeto `lqcociwpsuzgfebhkyzf`, onde qualquer alteração depende de autorização direta do responsável pelo Shared Kernel. O agente pode preparar diagnóstico, SQL ou instruções, mas não aplicar alterações nesse projeto.

## Incremento implementado — Slice 1.1

Foi implementado o bootstrap inicial de autenticação do frontend contra o Supabase próprio de Solicitações, usando exclusivamente a chave pública `anon` fornecida em configuração local. Após autenticação, a aplicação consulta somente leitura:

- `public.ps_perfis`, para o perfil local do usuário autenticado.

O adapter de catálogos está em `docs/cadastros-gmap.mjs`, o cliente local está em `docs/supabase-client.mjs` e o leitor de perfil local está em `docs/solicitacoes-reader.mjs`. Não há escrita no Shared Kernel, não há uso de `service_role` e Entidades/Materiais aguardam gateway somente leitura compatível com os Auths independentes.

## Decisão arquitetural — Auth e auditoria por sistema

Painel O.S., `cadastros-gmap` e Painel de Solicitações possuem login, perfis, acessos e auditoria próprios em seus respectivos Supabase. O Shared Kernel fornece somente Entidades e Materiais ao Painel de Solicitações. O JWT emitido pelo Auth local não deve ser enviado diretamente ao RLS do `cadastros-gmap`; a integração de catálogos deverá usar gateway/API somente leitura ou outro mecanismo explicitamente validado.

## Incremento implementado — Slice 1.2

A migration `supabase/migrations/20261130140000_ps_duas_tabelas_solicitacoes.sql` foi revisada contra o modelo corrigido do domínio e aplicada no projeto autorizado. Ela cria somente `public.ps_solicitacoes` e `public.ps_itens_solicitacao`, mantém apenas a FK local item → solicitação, usa referências lógicas aos IDs externos e remove as colunas residuais `finalizacao_modo`, `versao`, `historico`, `legado_metadados`, `decidido_por`, `decidido_em`, `criado_em` e `atualizado_em` do item. O contrato original foi posteriormente reorganizado: `ps_solicitacoes` mantém Entidade, origem do localizador e atores/observações de workflow; `ps_itens_solicitacao` mantém Material, quantidade, prioridade, motivo, ambiente, valor do localizador, observação material e prova visual.

A primeira tentativa foi bloqueada pelo estado `INACTIVE`; após a reativação, a migration foi aplicada com `supabase db push --remote=yalowuzaeppcthxdvjgv --yes`. A verificação somente leitura confirmou as tabelas, constraints, índices, RLS habilitada, zero policies e zero colunas residuais. Nenhum projeto externo foi modificado.

## Incremento implementado — Slice 1.3

Foi aplicada a migration `supabase/migrations/20261130170000_ps_auth_local_auditoria.sql` no Supabase próprio. Ela cria `ps_perfis`, `ps_perfis_log`, `ps_acessos` e `ps_auditoria`, instala o trigger de cadastro pendente no `auth.users` local e adiciona FKs dos atores de `ps_solicitacoes` para `ps_perfis.user_id`.

O frontend agora autentica no Supabase local, lê `ps_perfis` e não consulta mais `public.perfis` nem usa o Auth do `cadastros-gmap`. O Shared Kernel permanece limitado à futura leitura de Entidades e Materiais. Como os Auths são independentes, essa leitura deverá ser mediada por gateway/API somente leitura; não foi criado acesso privilegiado no navegador.

## Incremento implementado — Slice 1.4

Foi aplicada a migration `supabase/migrations/20261130190000_ps_rbac_perfis_locais.sql`. Ela cria `ps_tem_papel` e RPCs locais protegidas para aprovar, recusar, bloquear e desbloquear perfis. Apenas um `MASTER` aprovado pode executar essas operações; não há `UPDATE` direto para `authenticated` em `ps_perfis`. Cada decisão grava uma entrada em `ps_perfis_log`.

O primeiro `MASTER` continua sendo um bootstrap administrativo manual, fora do frontend e sem mecanismo de autoelevação. Nenhum usuário ou perfil foi criado nesta etapa.

## Incremento implementado — Slice 1.5

Foi criada a primeira tela funcional de administração local de perfis. Usuários com perfil `MASTER` aprovado podem listar perfis pela leitura protegida de `ps_perfis` e acionar aprovação, recusa, bloqueio ou desbloqueio pelas RPCs do Slice 1.4. A tela não expõe `auth.users`, não permite autoalteração do `MASTER` e não altera o Shared Kernel.

## Incremento implementado — Slice 1.6

Foi criada a primeira leitura funcional do domínio de Solicitações. A RPC `ps_minhas_solicitacoes` retorna somente registros em que o usuário local aprovado participa como ator (`criado_por`, `aprovado_por`, `responsavel_por`, `delegado_para`, `executado_por` ou `finalizada_por`). A tabela permanece sem SELECT direto para `authenticated`; a tela usa exclusivamente a RPC protegida e não abre listagem global enquanto os escopos do RBAC não estiverem definidos.

Nenhum dado foi criado, importado ou consultado durante a aplicação da migration.

## Incremento implementado — Slice 1.7

Foi criada a tela inicial de `Nova solicitação` para contas locais aprovadas. O formulário valida os vocabulários fechados de motivo, ambiente e prioridade, quantidade positiva, IDs canônicos opacos de Entidade/Material e tags de localizador. A ação disponível é apenas validação de rascunho no navegador: nenhuma linha é persistida até o gateway de cadastros e a RPC transacional de criação serem definidos.

## Incremento implementado — Slice 1.8

Foi formalizado `docs/catalog-gateway.mjs` como fronteira de integração dos recursos `entities` e `materials` do `cadastros-gmap`. O contrato fixa leitura somente por gateway server-side, IDs canônicos (`id` e `codigo`) e proíbe contato direto do frontend com o Supabase compartilhado. Nenhum endpoint, token ou função no Shared Kernel foi presumido ou criado.

## Incremento implementado — Slice 1.9

Foi aplicada a migration `supabase/migrations/20261201100000_ps_detalhe_minhas_solicitacoes.sql`. A RPC `ps_detalhe_minhas_solicitacoes` retorna a solicitação e seus itens somente quando o usuário local aprovado é um dos atores do registro. A tela “Minhas solicitações” ganhou ação de abertura do detalhe e não recebeu SELECT direto nas tabelas.

## Diagnóstico da integração existente — Painel O.S. × cadastros-gmap

A inspeção dos repositórios confirmou que não existe hoje um gateway entre os dois projetos Supabase:

- o Painel O.S. usa `kwxdctyrxfkpgmkigrao` e consulta sua própria `public.entidades`; o Apps Script `Entidades.gs` importa a aba `ENTIDADES` da planilha para esse banco diariamente;
- o `cadastros-gmap` usa `lqcociwpsuzgfebhkyzf`, autenticação própria e as views `public.v_entidades`/`public.v_materiais`;
- a integração documentada atualmente é um espelho da base de Cadastros para a planilha, seguido da importação da planilha pelo Painel O.S. — não uma chamada Painel O.S. → Supabase de Cadastros;
- a própria documentação do `cadastros-gmap` recomenda, como fase futura, leitura direta de `v_entidades` pelo Apps Script com chave secreta armazenada nas propriedades do script. Essa fase não foi encontrada implementada no Painel O.S.;
- não foi encontrado endpoint HTTP, Edge Function ou API server-side existente para o Painel de Solicitações consumir.

As views do `cadastros-gmap` usam `security_invoker` e dependem do Auth/RLS daquele projeto. Portanto, o JWT local do Painel de Solicitações não pode ser reutilizado diretamente. O gateway continua bloqueado até Felipe fornecer ou autorizar um mecanismo server-side, sem expor `service_role` no frontend e sem alterar o Shared Kernel por este agente.

## Incremento implementado — Slice 1.10

Foi aplicada a migration `supabase/migrations/20261201120000_ps_criar_solicitacao_transacional.sql`. A RPC `ps_criar_solicitacao` valida o usuário local aprovado, restringe `APROV` a `TRIAGEM` e `N1/N2` a `NOVA`, valida localizadores, itens, quantidades e prioridades, grava solicitação e itens na mesma transação e registra `ps_auditoria`. As tabelas continuam sem INSERT direto para `authenticated`.

O writer `docs/solicitacoes-writer.mjs` foi preparado, mas o formulário não chama a RPC ainda: referências de Entidade e Material só poderão ser persistidas depois da validação pelo gateway canônico.

## Incremento implementado — Slice 1.11

Foi aplicada a migration `supabase/migrations/20261201140000_ps_aprovacao_granular_itens.sql`. A RPC `ps_aprovar_solicitacao` é exclusiva do papel local `APROV`, bloqueia a solicitação em `NOVA`, exige decisão de todos os itens, exige justificativa para quantidade acima da solicitada e grava a transição `ANALISADA` ou `FINALIZADA` com auditoria na mesma transação. Não há UPDATE direto para `authenticated`.

## Evidência do diagnóstico remoto

Executado em 30/11/2026 com `npx supabase db query --remote=lqcociwpsuzgfebhkyzf --read-only`, sem leitura de registros nem alteração de dados ou schema:

- PostgreSQL `17.11`; `gen_random_uuid()` disponível.
- `public.entidades.id` é `TEXT`; `public.materiais.codigo` é `TEXT`.
- As views `public.v_entidades` e `public.v_materiais` existem e são `security_invoker`.
- `public.entidades` e `public.materiais` possuem RLS habilitada; os perfis do Painel são locais.
- Entidades e materiais têm policy de leitura autenticada via `eh_usuario()`; o Painel não usa a policy de perfis do Shared Kernel.
- O contrato de usuários do Painel é `public.ps_perfis`; não expor `auth.users` diretamente no frontend.
- Não foi feita consulta de registros e nenhuma policy do Shared Kernel foi modificada.

### Consequência para a migration

A migration versionada foi aplicada no PostgreSQL próprio. Os identificadores externos usam os IDs canônicos do Shared Kernel: entidade `TEXT`, material `TEXT` e usuário `UUID` quando aplicável. Não há FKs cross-project; a validação deve ser feita por adapter/serviço autenticado.

## Projetos Supabase e decisão de fonte canônica

O repositório `cadastros-gmap` é a fonte canônica dos cadastros compartilhados:

| Projeto | Project ref | URL |
|---|---|---|
| `cadastros-gmap` — Shared Kernel ativo | `lqcociwpsuzgfebhkyzf` | `https://lqcociwpsuzgfebhkyzf.supabase.co` |
| Persistência própria de Solicitações | `yalowuzaeppcthxdvjgv` | Escrita autorizada somente em `public.ps_solicitacoes` e `public.ps_itens_solicitacao` |

A decisão atual é utilizar exclusivamente o `cadastros-gmap` como origem de Entidades e Materiais. Usuários, perfis, login e auditoria são próprios de cada sistema; o Painel O.S. e o Painel de Solicitações são consumidores independentes do Shared Kernel.

Consequências:

- `entidade_ref` usa `public.v_entidades.id` (`TEXT`);
- `material_ref` usa `public.v_materiais.codigo` (`TEXT`);
- referências de atores usam `public.ps_perfis.user_id` (`UUID`) no Auth local;
- não haverá FK entre projetos Supabase diferentes;
- o adapter do Painel de Solicitações deverá consultar somente as views/tabelas de Entidades e Materiais do `cadastros-gmap` por integração autorizada;
- o projeto `yalowuzaeppcthxdvjgv` é o destino autorizado para a persistência própria de Solicitações;
- nenhuma chave secreta foi adicionada ao repositório; o `.env.local` permanece ignorado pelo Git.

## Atualização pela SPEC v1.2

A SPEC `SPEC_MODELO_DADOS_SOLICITACOES_GMAP_v1.2.md` passa a prevalecer sobre a v1.1 exclusivamente em modelagem, persistência e localização dos bancos. A implementação foi aplicada com a migration [`supabase/migrations/20261130140000_ps_duas_tabelas_solicitacoes.sql`](../supabase/migrations/20261130140000_ps_duas_tabelas_solicitacoes.sql).

O Excel `Base Modelo Solicitações GMAP.xlsx` não foi localizado em `C:\DevFelipeGMAP` nesta etapa. Os números e mapeamentos quantitativos descritos pela SPEC v1.2 foram tratados como evidência documental fornecida, não como uma nova leitura independente do arquivo. O nome do Excel está protegido no `.gitignore`; ele não deve ser movido para o Git nem importado no Supabase.

Decisões incorporadas:

- somente as tabelas próprias do domínio — `public.ps_solicitacoes`, `public.ps_itens_solicitacao`, `public.ps_perfis`, `public.ps_perfis_log`, `public.ps_acessos` e `public.ps_auditoria` — podem ser criadas;
- referências usam os IDs canônicos de `cadastros-gmap`, com tipos `TEXT` para entidade/material; atores usam UUIDs do Auth local;
- a única FK SQL é `ps_itens_solicitacao.solicitacao_id → ps_solicitacoes.id`;
- localizadores, provas visuais e histórico do domínio permanecem em JSONB nas duas tabelas de Solicitações; a trilha de auditoria transversal usa `public.ps_auditoria`;
- RLS permanece habilitada nas tabelas próprias, com policies locais mínimas para identidade, acesso e auditoria; as policies de negócio das Solicitações ainda serão implementadas junto do RBAC;
- o `cadastros-gmap` não será modificado por este projeto.

## Referência arquitetural

O repositório [gmap-seduc-pi/painel-os-climatizacao](https://github.com/gmap-seduc-pi/painel-os-climatizacao) permanece apenas referência visual e arquitetural. Ele não é fonte de Entidades, Materiais ou Usuários deste painel.

O repositório [gmap-seduc-pi/cadastros-gmap](https://github.com/gmap-seduc-pi/cadastros-gmap) é a referência do Shared Kernel para Entidades e Materiais: views de leitura, RLS e contratos desses cadastros. O Auth, os perfis e a auditoria do Painel de Solicitações são locais.

Esses padrões serão adaptados ao novo bounded context. Regras de negócio de O.S., tabelas de contratos, medição, glosa ou faturamento não serão copiadas para Solicitações.

## Inventário necessário

O script [`supabase/scripts/diagnostico_integracao.sql`](../supabase/scripts/diagnostico_integracao.sql) contém consultas somente leitura para executar no SQL Editor do projeto correto. O resultado deve ser salvo fora do Git ou resumido neste documento sem dados operacionais ou credenciais.

O inventário precisa confirmar:

1. projeto, ambiente e versão do PostgreSQL;
2. tabelas, views, colunas e tipos efetivos no schema `public`;
3. PKs, FKs, checks e índices de `public.entidades` e `public.materiais` no `cadastros-gmap`;
4. RLS, policies e escopo de leitura das entidades;
5. funções e triggers relacionados a `novo_usuario`, perfil, gestão e equipe;
6. buckets e policies do Storage;
7. existência e contrato de `public.v_entidades` e `public.v_materiais`;
8. diferença semântica entre o catálogo canônico e objetos contratuais do O.S.

## Acesso e segurança

- A URL do projeto e a chave pública `anon` só serão necessárias quando o frontend precisar conectar ao Supabase para testes locais.
- A chave `service_role` não deve ser enviada no chat, gravada no Git ou colocada em `docs/config.js`.
- Para o inventário administrativo, usar o SQL Editor, Supabase CLI autenticado ou uma conexão temporária autorizada; registrar apenas resultados técnicos necessários.
- Se for criado um arquivo local de configuração, ele deve permanecer ignorado pelo Git e conter somente valores de desenvolvimento autorizados.

## Gate de saída do Slice 0

O Slice 0 só pode ser encerrado quando houver evidência suficiente para:

- identificar o projeto Supabase e o ambiente alvo;
- confirmar o contrato real de `public.entidades` e `public.materiais`;
- verificar as policies que atendem os papéis compartilhados;
- identificar o catálogo canônico de materiais ou registrar formalmente que ele ainda não existe;
- definir os tipos reais de todas as futuras FKs;
- documentar riscos, responsável pela validação e plano de rollback;
- demonstrar que nenhuma alteração amplia as permissões do Painel O.S.

Até esse gate, o próximo incremento deve permanecer em diagnóstico e documentação. Não criar catálogo fictício, não criar migration de domínio e não alterar tabelas do Painel O.S.

## Pendências

- [x] Registrar project ref, URL e ambiente do `cadastros-gmap`.
- [x] Executar o diagnóstico somente leitura no projeto correto.
- [x] Comparar os resultados com os contratos descritos na especificação.
- [x] Obter a definição do catálogo canônico de materiais no `cadastros-gmap`.
- [ ] Obter o contrato de autorização granular N1/N2/N3/APROV para o domínio de Solicitações.
- [x] Implementar a aprovação/gestão local de `ps_perfis` e os RPCs-base do RBAC N1/N2/N3/APROV/MASTER.
- [x] Criar a tela inicial de administração local de perfis para `MASTER`.
- [x] Criar leitura inicial e tela “Minhas solicitações” com escopo individual.
- [x] Criar formulário inicial de “Nova solicitação” com validação local e sem persistência.
- [x] Formalizar contrato testável do gateway somente leitura de Entidades e Materiais.
- [x] Exibir detalhe e itens das solicitações atribuídas por RPC protegida.
- [x] Preparar criação transacional local com auditoria, sem conectar o formulário antes do gateway.
- [x] Preparar aprovação granular por item com transição e auditoria transacionais.
- [ ] Definir e implementar o gateway somente leitura para Entidades e Materiais do `cadastros-gmap`.
- [x] Definir o Supabase de persistência própria das tabelas `ps_*`.
- [x] Registrar divergências e decisões com evidência.
- [x] Reativar o projeto `yalowuzaeppcthxdvjgv` e aplicar a migration revisada.
- [x] Preparar despacho N2 com transição e auditoria transacionais.

## Incremento implementado — Slice 1.12

Foi aplicada a migration `supabase/migrations/20261201150000_ps_despacho_solicitacao.sql`. A RPC `ps_despachar_solicitacao` é exclusiva do papel local `N2`, bloqueia a solicitação em `ANALISADA`, grava `executado_por`, `executado_em` e a observação opcional, e realiza a transição `DESPACHADA` com auditoria na mesma transação. A migration posterior `supabase/migrations/20261211120000_ps_despacho_rejeicao_total.sql` remove a exigência de quantidade liberada positiva: aprovação positiva, parcial ou rejeição total seguem pelo despacho e pela finalização. Não há UPDATE direto para `authenticated` nas tabelas do domínio.

O adapter `docs/solicitacoes-dispatch.mjs` encaminha o despacho somente pela RPC local. A verificação remota somente leitura confirmou a função no projeto `yalowuzaeppcthxdvjgv` e negou UPDATE direto para `authenticated` em `ps_solicitacoes` e `ps_itens_solicitacao`. Nenhum objeto do `cadastros-gmap` ou do Painel O.S. foi alterado.

## Incremento implementado — Slice 1.13

Foi aplicada a migration `supabase/migrations/20261201160000_ps_finalizacao_solicitacao.sql`. A RPC `ps_finalizar_solicitacao` é exclusiva do papel local `N3`, exige perfil aprovado e estado `DESPACHADA`, grava `finalizada_por`, `finalizado_em` e a observação opcional, e realiza a transição `FINALIZADA` com auditoria na mesma transação.

O adapter `docs/solicitacoes-finalization.mjs` encaminha a finalização somente pela RPC local. A verificação remota somente leitura confirmou a função no projeto `yalowuzaeppcthxdvjgv`. Nenhum objeto do `cadastros-gmap` ou do Painel O.S. foi alterado.

## Incremento implementado — Slice 1.14

As ações protegidas do fluxo foram integradas ao detalhe de “Minhas solicitações”. A tela exibe aprovação para `APROV` em `NOVA`, despacho para `N2` em `ANALISADA` e finalização para `N3` em `DESPACHADA`. A aprovação mostra quantidade liberada por item e exige justificativa local quando o valor excede a quantidade solicitada; despacho e finalização aceitam observação opcional.

As ações continuam sendo encaminhadas exclusivamente pelos adapters e RPCs locais. Foi adicionada a política testável `docs/solicitacoes-flow.mjs`; não há acesso de escrita ao Shared Kernel ou ao Painel O.S.

## Incremento implementado — Slice 1.15

Foi aplicada a migration `supabase/migrations/20261201170000_ps_fila_trabalho_solicitacoes.sql`. A RPC `ps_fila_solicitacoes` retorna somente a fila compatível com o papel local aprovado: `NOVA` para `APROV`, `ANALISADA` para `N2` e `DESPACHADA` para `N3`, com paginação limitada.

O detalhe `ps_detalhe_minhas_solicitacoes` passou a aceitar, além dos atores do registro, o acesso do papel correspondente à fila e ao estado atual. A tela combina os registros individuais com a fila de trabalho e mantém as ações protegidas pelas RPCs de negócio. SELECT direto em `ps_solicitacoes` e `ps_itens_solicitacao` permanece negado para `authenticated`.

## Incremento implementado — leitura global das Solicitações

Para que todos os usuários aprovados acompanhem o mesmo conjunto de solicitações, a migration `supabase/migrations/20261207120000_ps_leitura_global_solicitacoes.sql` cria as RPCs locais `ps_todas_solicitacoes` e `ps_detalhe_solicitacao`. Elas permitem leitura global somente a usuários aprovados, sem liberar SELECT direto nas tabelas. A interface usa essas RPCs para a lista, os contadores e o detalhe; as ações continuam condicionadas à Role, ao status e às RPCs protegidas de aprovação, despacho e finalização.

## Incremento implementado — pesquisa e paginação

A migration `supabase/migrations/20261207140000_ps_pesquisa_solicitacoes.sql` cria a RPC local `ps_pesquisar_solicitacoes`, que retorna uma página, o total filtrado e os contadores globais por status. O filtro de código e status é executado no Supabase próprio. O campo Nome/INEP consulta o gateway somente leitura do `cadastros-gmap`, resolve os IDs canônicos das entidades e envia apenas `entidade_ref` para a RPC local. A interface oferece página anterior/próxima e mantém as ações condicionadas à Role/status.

O filtro de Material usa a RPC local `ps_pesquisar_solicitacoes_com_material`: código/descrição são resolvidos no gateway e a RPC verifica a existência de um item correspondente em `ps_itens_solicitacao`, sem duplicar a solicitação na página.

## Incremento implementado — Slice 1.16

O gateway recebeu resolução canônica de Entidade e Material, e o serviço `docs/solicitacoes-creation.mjs` passou a validar o formulário, resolver a Entidade e todos os Materiais no gateway e somente depois chamar o writer local `ps_criar_solicitacao`. Se qualquer referência não for encontrada, nenhuma persistência é realizada.

O transporte server-side real ainda não foi criado nem presumido. Portanto, o frontend continua sem conectar o formulário à RPC até que um endpoint/gateway autorizado seja fornecido; não houve alteração no `cadastros-gmap`, no Painel O.S. ou em banco remoto neste slice.

## Incremento implementado — Slice 1.17

Foi preparado o teste por GitHub Pages com o workflow `.github/workflows/pages.yml`. A publicação usa somente o conteúdo estático de `docs/` e gera `docs/config.js` durante o job a partir do secret público `SUPABASE_SOLICITACOES_ANON_KEY`. O arquivo runtime é ignorado pelo Git.

O guia `manual/GITHUB_PAGES.md` documenta a configuração, o escopo testável e os limites atuais. O Pages pode validar Auth, perfis, fila, detalhe e RPCs locais; não acessará diretamente o Shared Kernel e não habilitará a criação de solicitações até o gateway server-side existir.

## Exibição de solicitações e detalhe

- A listagem apresenta o `id` incremental, Nome/INEP da entidade, `status`, `localizador_origem` e `criado_em`.
- A tela de detalhe resolve `entidade_ref` e `material_ref` pelo `catalog-gateway`, exclusivamente em leitura, para mostrar o Nome/INEP e a descrição do material.
- A timeline resumida continua usando os campos de fluxo já retornados pela leitura local; o pop-up detalhado usa os eventos de `ps_auditoria` para mostrar ator, data/hora e observação de cada avanço.
- Nenhuma migration ou alteração no Shared Kernel é necessária para este incremento.
